import type Redis from 'ioredis';

import { prisma } from '@/lib/prisma';
import { redisClient } from '@/lib/redis-client';
import type {
  ClassroomHotspotBucket,
  ClassroomOptionBucket,
  ClassroomParamScatterPoint,
  ClassroomRosterMember,
  ClassroomTelemetrySnapshot,
} from '@/features/interactive/classroom-runtime/types';

import { CLASSROOM_STREAM_HEARTBEAT_MS } from '../application/stream-policy';
import { readLatestTeacherSync } from './prisma-state-runtime';
import { isClassroomStreamEnabled } from './shared-classroom-reads';
import { readClassroomPulseSummary, teacherTelemetryChannel } from './pulse-window';

export const TEACHER_TELEMETRY_COALESCE_MS = 500;

interface TeacherHubRoom {
  listeners: Set<(payload: Uint8Array | null) => void>;
  lastPayload?: Uint8Array;
  timer: ReturnType<typeof setTimeout> | null;
  reading: boolean;
  dirty: boolean;
  ready: Promise<unknown>;
}

interface TeacherHub {
  subscriber: Redis;
  rooms: Map<string, TeacherHubRoom>;
}

const TEACHER_HUB_KEY = Symbol.for('act.classroom-teacher-telemetry-hub');
const globalHub = globalThis as typeof globalThis & { [TEACHER_HUB_KEY]?: TeacherHub };
const encoder = new TextEncoder();
const heartbeat = encoder.encode('event: heartbeat\ndata: ok\n\n');

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/**
 * Pure aggregator converting durable step responses + roster + sliding-window pulse
 * into a unified ClassroomTelemetrySnapshot for the teacher console & anonymized projection.
 */
export function aggregateTeacherTelemetry(input: {
  sessionId: string;
  status: string;
  joinCode?: string;
  activeStepId: string;
  rosterUsers: Array<{ id: string; name: string | null }>;
  responses: Array<{
    userId: string;
    stepId: string;
    cardId: string;
    responseKind: string;
    answerPayload: unknown;
    submittedAt: Date;
    user?: { id: string; name: string | null } | null;
  }>;
  pulse: ClassroomTelemetrySnapshot['pulse'];
}): ClassroomTelemetrySnapshot {
  const rosterMap = new Map<string, ClassroomRosterMember>();
  for (const user of input.rosterUsers) {
    rosterMap.set(user.id, {
      userId: user.id,
      name: user.name?.trim() || '未命名学生',
      submittedStepIds: [],
      lastActiveAt: null,
    });
  }

  // Keep latest submission per (userId, stepId, cardId)
  const latestByUserStep = new Map<string, (typeof input.responses)[number]>();
  for (const row of input.responses) {
    const member = rosterMap.get(row.userId) ?? {
      userId: row.userId,
      name: row.user?.name?.trim() || '课堂成员',
      submittedStepIds: [],
      lastActiveAt: null,
    };
    if (!member.submittedStepIds.includes(row.stepId)) {
      member.submittedStepIds.push(row.stepId);
    }
    const iso = row.submittedAt.toISOString();
    if (!member.lastActiveAt || iso > member.lastActiveAt) {
      member.lastActiveAt = iso;
    }
    rosterMap.set(row.userId, member);

    if (row.stepId === input.activeStepId) {
      const k = `${row.userId}::${row.cardId}`;
      const prev = latestByUserStep.get(k);
      if (!prev || row.submittedAt >= prev.submittedAt) {
        latestByUserStep.set(k, row);
      }
    }
  }

  const submittedUsersForStep = new Set<string>();
  const optionCounts = new Map<string, number>();
  const hotspotGrid = new Map<string, ClassroomHotspotBucket>();
  const scatterPoints: ClassroomParamScatterPoint[] = [];

  for (const row of latestByUserStep.values()) {
    submittedUsersForStep.add(row.userId);
    const payload = asRecord(row.answerPayload);
    const answers = asRecord(payload.answers ?? payload);
    const memberName = rosterMap.get(row.userId)?.name;

    // 1. Choice/poll answer buckets
    const selected =
      typeof payload.value === 'string'
        ? payload.value
        : typeof payload.selected === 'string'
          ? payload.selected
          : typeof answers[row.cardId] === 'string'
            ? String(answers[row.cardId])
            : Object.values(answers).find((v) => typeof v === 'string' && v.length <= 24) as string | undefined;

    if (selected && !answers.hotspot_x && !answers.zeta) {
      optionCounts.set(selected, (optionCounts.get(selected) ?? 0) + 1);
      const member = rosterMap.get(row.userId);
      if (member) member.latestAnswerSummary = selected;
    }

    // 2. Curve hotspot heatmap buckets
    const hx = Number(answers.hotspot_x ?? payload.hotspot_x);
    const hy = Number(answers.hotspot_y ?? payload.hotspot_y);
    const hRegion = typeof (answers.hotspot_region ?? payload.hotspot_region) === 'string'
      ? String(answers.hotspot_region ?? payload.hotspot_region)
      : 'point';
    if (Number.isFinite(hx) && Number.isFinite(hy)) {
      const bucketKey = `${hRegion}:${Math.round(hx * 4) / 4}:${Math.round(hy * 4) / 4}`;
      const existing = hotspotGrid.get(bucketKey);
      if (existing) {
        existing.count += 1;
      } else {
        hotspotGrid.set(bucketKey, {
          regionId: hRegion,
          x: Math.round(hx * 4) / 4,
          y: Math.round(hy * 4) / 4,
          count: 1,
        });
      }
      const member = rosterMap.get(row.userId);
      if (member) member.latestAnswerSummary = `热区 (${hx.toFixed(1)}s, ${hy.toFixed(2)})`;
    }

    // 3. Feasible region (zeta, wn) scatter points
    const zeta = Number(answers.zeta ?? payload.zeta);
    const wn = Number(answers.wn ?? payload.wn);
    if (Number.isFinite(zeta) && Number.isFinite(wn) && wn > 0) {
      const satisfied =
        String(answers.feasible_satisfied ?? payload.feasible_satisfied) === 'true'
        || (zeta >= 0.5 && zeta * wn >= 2.0);
      scatterPoints.push({
        zeta,
        wn,
        satisfied,
        studentName: memberName,
      });
      const member = rosterMap.get(row.userId);
      if (member) member.latestAnswerSummary = `ζ=${zeta.toFixed(2)}, ωn=${wn.toFixed(1)}`;
    }
  }

  const totalOptionVotes = Array.from(optionCounts.values()).reduce((sum, c) => sum + c, 0);
  const optionBuckets: ClassroomOptionBucket[] = Array.from(optionCounts.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, count]) => ({
      value,
      label: value,
      count,
      percentage: totalOptionVotes > 0 ? Math.round((count / totalOptionVotes) * 100) : 0,
    }));

  return {
    sessionId: input.sessionId,
    status: input.status,
    joinCode: input.joinCode,
    totalJoined: rosterMap.size,
    activeStepId: input.activeStepId,
    submittedCountForStep: submittedUsersForStep.size,
    optionBuckets,
    hotspotBuckets: Array.from(hotspotGrid.values()),
    scatterPoints,
    pulse: input.pulse,
    roster: Array.from(rosterMap.values()),
    updatedAt: Date.now(),
  };
}

export async function buildTeacherTelemetrySnapshot(
  sessionId: string,
  explicitStepId?: string | null,
): Promise<ClassroomTelemetrySnapshot | null> {
  const [session, teacherSync, pulse, responses] = await Promise.all([
    prisma.classSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        status: true,
        joinCode: true,
        currentItemId: true,
        class: {
          select: {
            students: {
              select: {
                user: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    }),
    readLatestTeacherSync(sessionId),
    readClassroomPulseSummary(sessionId, 60),
    prisma.studentStepResponse.findMany({
      where: { sessionId },
      select: {
        userId: true,
        stepId: true,
        responseData: true,
        submittedAt: true,
        user: { select: { id: true, name: true } },
      },
      orderBy: { submittedAt: 'asc' },
    }),
  ]);

  if (!session) return null;

  const syncData = asRecord(teacherSync?.data);
  const activeStepId =
    explicitStepId?.trim()
    || (typeof syncData.activeStepId === 'string' && syncData.activeStepId.trim())
    || (typeof syncData.currentStepId === 'string' && syncData.currentStepId.trim())
    || session.currentItemId
    || 'step-01';

  const rosterUsers = session.class?.students.map((s) => s.user) ?? [];
  const normalizedResponses = responses.map((row) => {
    const data = asRecord(row.responseData);
    const cardId = typeof data.cardId === 'string' ? data.cardId : row.stepId;
    const responseKind = typeof data.responseKind === 'string' ? data.responseKind : 'unknown';
    return {
      userId: row.userId,
      stepId: row.stepId,
      cardId,
      responseKind,
      answerPayload: row.responseData,
      submittedAt: row.submittedAt,
      user: row.user,
    };
  });

  return aggregateTeacherTelemetry({
    sessionId: session.id,
    status: session.status,
    joinCode: session.joinCode,
    activeStepId,
    rosterUsers,
    responses: normalizedResponses,
    pulse,
  });
}

function getTeacherHub(redis: Redis): TeacherHub {
  if (globalHub[TEACHER_HUB_KEY]) return globalHub[TEACHER_HUB_KEY];
  const subscriber = redis.duplicate({
    maxRetriesPerRequest: 0,
    enableOfflineQueue: true,
    commandTimeout: 3000,
  });
  const hub: TeacherHub = { subscriber, rooms: new Map() };
  globalHub[TEACHER_HUB_KEY] = hub;

  subscriber.on('message', (channel: string) => {
    const sessionId = channel
      .replace(/^channel:session:/, '')
      .replace(/:teacher$/, '');
    const room = hub.rooms.get(sessionId);
    if (room) scheduleCoalescedRefresh(hub, sessionId, room);
  });

  subscriber.on('close', () => {
    if (globalHub[TEACHER_HUB_KEY] === hub) delete globalHub[TEACHER_HUB_KEY];
    for (const room of hub.rooms.values()) {
      if (room.timer) clearTimeout(room.timer);
      for (const listener of room.listeners) listener(null);
    }
    hub.rooms.clear();
    subscriber.disconnect();
  });

  subscriber.on('error', () => {
    // Clients automatically fall back to HTTP polling
  });

  return hub;
}

function scheduleCoalescedRefresh(hub: TeacherHub, sessionId: string, room: TeacherHubRoom) {
  room.dirty = true;
  if (room.timer) return;
  room.timer = setTimeout(() => {
    room.timer = null;
    void flushRoom(hub, sessionId, room);
  }, TEACHER_TELEMETRY_COALESCE_MS);
}

async function flushRoom(hub: TeacherHub, sessionId: string, room: TeacherHubRoom) {
  if (room.reading) return;
  room.reading = true;
  try {
    while (room.dirty && hub.rooms.get(sessionId) === room) {
      room.dirty = false;
      const snapshot = await buildTeacherTelemetrySnapshot(sessionId);
      if (hub.rooms.get(sessionId) !== room) return;
      if (!snapshot) {
        for (const listener of room.listeners) listener(null);
        return;
      }
      const frame = encoder.encode(`data: ${JSON.stringify({ type: 'telemetry', data: snapshot })}\n\n`);
      room.lastPayload = frame;
      for (const listener of room.listeners) listener(frame);
    }
  } catch (error) {
    console.warn('[Teacher telemetry stream] refresh failed', error);
    for (const listener of room.listeners) listener(null);
  } finally {
    room.reading = false;
  }
}

/**
 * 500ms trailing-coalescing SSE stream exclusively for authenticated teachers/admins.
 * Merges burst submissions from 60+ students into at most 2 snapshots/sec per session.
 */
export function openTeacherTelemetryStreamAdapter(request: Request, sessionId: string) {
  const redis = redisClient.getClient();
  if (!isClassroomStreamEnabled() || redis?.status !== 'ready') {
    return new Response('Teacher telemetry stream unavailable', { status: 503 });
  }

  const hub = getTeacherHub(redis);
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const baseChannel = `channel:session:${sessionId}`;
      const teacherChannel = teacherTelemetryChannel(sessionId);

      let room = hub.rooms.get(sessionId);
      if (!room) {
        const next: TeacherHubRoom = {
          listeners: new Set(),
          timer: null,
          reading: false,
          dirty: true,
          ready: Promise.all([
            hub.subscriber.subscribe(baseChannel),
            hub.subscriber.subscribe(teacherChannel),
          ]),
        };
        hub.rooms.set(sessionId, next);
        void next.ready
          .then(() => flushRoom(hub, sessionId, next))
          .catch(() => {
            for (const fn of next.listeners) fn(null);
          });
        room = next;
      }

      const listener = (frame: Uint8Array | null) => {
        if (closed) return;
        if (!frame) {
          close();
          return;
        }
        if ((controller.desiredSize ?? 0) > 0) {
          controller.enqueue(frame);
        }
      };

      const interval = setInterval(() => {
        if (!closed && (controller.desiredSize ?? 0) > 0) {
          controller.enqueue(heartbeat);
        }
      }, CLASSROOM_STREAM_HEARTBEAT_MS);

      const detach = () => {
        if (closed) return;
        closed = true;
        clearInterval(interval);
        request.signal.removeEventListener('abort', close);
        room?.listeners.delete(listener);
        if (room && room.listeners.size === 0 && hub.rooms.get(sessionId) === room) {
          if (room.timer) clearTimeout(room.timer);
          hub.rooms.delete(sessionId);
          void hub.subscriber.unsubscribe(baseChannel, teacherChannel).catch(() => undefined);
        }
      };

      const close = () => {
        if (closed) return;
        detach();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      cleanup = detach;
      request.signal.addEventListener('abort', close, { once: true });
      if (request.signal.aborted) {
        close();
        return;
      }

      room.listeners.add(listener);
      if (room.lastPayload) {
        listener(room.lastPayload);
      }
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'private, no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
