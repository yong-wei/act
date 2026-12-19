import { redisClient } from '@/lib/redis-client';
import type { ClassroomConfusionPulseSummary } from '@/features/interactive/classroom-runtime/types';

export type ClassroomPulseKind = 'understood' | 'confused';

interface MemoryPulseEntry {
  kind: ClassroomPulseKind;
  at: number;
  stepId?: string;
}

const MEMORY_KEY = Symbol.for('act.classroom-pulse-memory');
const globalStore = globalThis as typeof globalThis & {
  [MEMORY_KEY]?: Map<string, Map<string, MemoryPulseEntry>>;
};

function getMemoryStore(): Map<string, Map<string, MemoryPulseEntry>> {
  if (!globalStore[MEMORY_KEY]) {
    globalStore[MEMORY_KEY] = new Map();
  }
  return globalStore[MEMORY_KEY];
}

function normalizeStepId(stepId?: string | null): string | undefined {
  const trimmed = stepId?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

function pulseRedisKey(sessionId: string, stepId?: string): string {
  return stepId ? `classroom:pulse:${sessionId}:step:${stepId}` : `classroom:pulse:${sessionId}`;
}

function pulseMemoryKey(sessionId: string, stepId?: string): string {
  return stepId ? `${sessionId}::${stepId}` : sessionId;
}

export function teacherTelemetryChannel(sessionId: string): string {
  return `channel:session:${sessionId}:teacher`;
}

/**
 * Record an ephemeral 1-tap understanding / confusion pulse in a sliding window.
 * Scoped by sessionId + stepId when provided. Strictly writes ONLY to Redis (or
 * ephemeral in-memory fallback when Redis is unavailable); NEVER persists to
 * PostgreSQL StudentStepResponse, InteractionLog, or LearningFact.
 */
export async function recordClassroomPulse(input: {
  sessionId: string;
  userId: string;
  kind: ClassroomPulseKind;
  stepId?: string | null;
  nowMs?: number;
}): Promise<ClassroomConfusionPulseSummary> {
  const now = input.nowMs ?? Date.now();
  const normalizedStepId = normalizeStepId(input.stepId);
  const redis = redisClient.getClient();
  const key = pulseRedisKey(input.sessionId, normalizedStepId);

  if (redis && redis.status === 'ready') {
    try {
      await redis.hset(
        key,
        input.userId,
        JSON.stringify({ kind: input.kind, at: now, ...(normalizedStepId ? { stepId: normalizedStepId } : {}) }),
      );
      await redis.expire(key, 180);
      await redis.publish(teacherTelemetryChannel(input.sessionId), String(now)).catch(() => undefined);
    } catch {
      // Fallback to in-memory sliding window below
    }
  }

  const store = getMemoryStore();
  const memKey = pulseMemoryKey(input.sessionId, normalizedStepId);
  let bucket = store.get(memKey);
  if (!bucket) {
    bucket = new Map();
    store.set(memKey, bucket);
  }
  bucket.set(input.userId, {
    kind: input.kind,
    at: now,
    ...(normalizedStepId ? { stepId: normalizedStepId } : {}),
  });

  return readClassroomPulseSummary(input.sessionId, 60, now, normalizedStepId);
}

/**
 * Aggregate sliding-window understood / confused pulse counts for the teacher console.
 */
export async function readClassroomPulseSummary(
  sessionId: string,
  windowSec = 60,
  nowMs?: number,
  stepId?: string | null,
): Promise<ClassroomConfusionPulseSummary> {
  const now = nowMs ?? Date.now();
  const normalizedStepId = normalizeStepId(stepId);
  const cutoff = now - windowSec * 1000;
  const redis = redisClient.getClient();
  const key = pulseRedisKey(sessionId, normalizedStepId);

  let entries: MemoryPulseEntry[] = [];
  let loadedFromRedis = false;

  if (redis && redis.status === 'ready') {
    try {
      const all = await redis.hgetall(key);
      if (all && typeof all === 'object') {
        loadedFromRedis = true;
        const expiredFields: string[] = [];
        for (const [uid, raw] of Object.entries(all)) {
          try {
            const parsed = JSON.parse(raw) as MemoryPulseEntry;
            if (parsed && typeof parsed.at === 'number' && parsed.at >= cutoff) {
              entries.push(parsed);
            } else {
              expiredFields.push(uid);
            }
          } catch {
            expiredFields.push(uid);
          }
        }
        if (expiredFields.length > 0) {
          void redis.hdel(key, ...expiredFields).catch(() => undefined);
        }
      }
    } catch {
      loadedFromRedis = false;
    }
  }

  if (!loadedFromRedis) {
    const bucket = getMemoryStore().get(pulseMemoryKey(sessionId, normalizedStepId));
    if (bucket) {
      for (const [uid, entry] of bucket.entries()) {
        if (entry.at >= cutoff) {
          entries.push(entry);
        } else {
          bucket.delete(uid);
        }
      }
    }
  }

  let understoodCount = 0;
  let confusedCount = 0;
  for (const e of entries) {
    if (e.kind === 'confused') confusedCount += 1;
    else understoodCount += 1;
  }
  const total = understoodCount + confusedCount;
  const confusedRatio = total > 0 ? Number((confusedCount / total).toFixed(3)) : 0;
  const suggestSlowDown = total >= 5 && confusedCount * 10 >= total * 3;
  return {
    windowSec,
    ...(normalizedStepId ? { stepId: normalizedStepId } : {}),
    understoodCount,
    confusedCount,
    totalCount: total,
    confusedRatio,
    suggestSlowDown,
    updatedAt: now,
  };
}

export function resetClassroomPulseMemoryForTests() {
  getMemoryStore().clear();
}
