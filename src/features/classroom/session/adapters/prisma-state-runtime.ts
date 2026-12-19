import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { redisClient } from '@/lib/redis-client';
import { logClassroomEvent } from '@/lib/classroom-observability';
import { buildClassroomIdentityPayload } from '@/lib/classroom-lifecycle-contract';
import type { ClassroomStateRuntime } from '../application/state';
import { invalidateSharedClassroomRead, loadSharedClassroomRead } from './shared-classroom-reads';

const courseStateKey = 'course';
const teacherStateKey = 'teacher-sync';

const userSelect = {
  id: true,
  name: true,
  email: true,
} as const;

export function readLatestTeacherSync(sessionId: string) {
  return prisma.studentState.findFirst({
    where: { sessionId, stateKey: teacherStateKey, itemId: 'teacher:course-sync' },
    orderBy: { submittedAt: 'desc' },
    select: { itemId: true, stateKey: true, lessonKey: true, submittedAt: true, data: true },
  });
}

export function loadSharedTeacherSync(sessionId: string) {
  return loadSharedClassroomRead(`teacher-sync:${sessionId}`, () => readLatestTeacherSync(sessionId));
}

function readSyncUpdatedAt(data: unknown): number | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return null;
  }
  const updatedAt = (data as Record<string, unknown>).updatedAt;
  return typeof updatedAt === 'number' && Number.isFinite(updatedAt) ? updatedAt : null;
}

type StateUpsertClient = Pick<typeof prisma, 'studentState'> & {
  $executeRaw?: typeof prisma.$executeRaw;
};

async function upsertStateRecord(
  db: StateUpsertClient,
  input: {
    sessionId: string;
    userId: string;
    stateKey: string;
    lessonKey: string | null;
    itemId: string | null | undefined;
    data: unknown;
    lastClientEventAt: Date | null;
  },
) {
  return db.studentState.upsert({
    where: {
      sessionId_userId_stateKey: {
        sessionId: input.sessionId,
        userId: input.userId,
        stateKey: input.stateKey,
      },
    },
    update: {
      stateKey: input.stateKey,
      lessonKey: input.lessonKey,
      itemId: input.itemId,
      data: input.data as Prisma.InputJsonValue,
      submittedAt: new Date(),
      lastClientEventAt: input.lastClientEventAt,
    },
    create: {
      sessionId: input.sessionId,
      userId: input.userId,
      stateKey: input.stateKey,
      lessonKey: input.lessonKey,
      itemId: input.itemId,
      data: input.data as Prisma.InputJsonValue,
      lastClientEventAt: input.lastClientEventAt,
    },
  });
}

export function createPrismaClassroomStateRuntime(): ClassroomStateRuntime {
  return {
    loadUser: async (id) => prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
        profile: { select: { classId: true } },
      },
    }),
    loadSessionAccess: async (sessionId) => prisma.classSession.findUnique({
      where: { id: sessionId },
      select: { teacherId: true, classId: true, status: true },
    }),
    loadTeacherViewSession: async (sessionId) => prisma.classSession.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        teacherId: true,
        joinCode: true,
        status: true,
        classId: true,
        currentItemId: true,
        currentStage: true,
        plan: { select: { title: true } },
        class: {
          select: {
            name: true,
            students: {
              select: {
                user: {
                  select: userSelect,
                },
              },
            },
          },
        },
      },
    }),
    listCourseStates: async (sessionId) => prisma.studentState.findMany({
      where: { sessionId, stateKey: courseStateKey },
      include: { user: { select: userSelect } },
      orderBy: { submittedAt: 'desc' },
    }),
    listTeacherStates: async (sessionId) => prisma.studentState.findMany({
      where: { sessionId, stateKey: teacherStateKey },
      include: { user: { select: userSelect } },
      orderBy: { submittedAt: 'desc' },
    }),
    loadSelfState: async (sessionId, userId) => prisma.studentState.findUnique({
      where: {
        sessionId_userId_stateKey: {
          sessionId,
          userId,
          stateKey: courseStateKey,
        },
      },
      include: { user: { select: userSelect } },
    }),
    loadLatestTeacherSync: loadSharedTeacherSync,
    loadAuthoritativeTeacherSync: readLatestTeacherSync,
    upsertTeacherSyncAtomic: async (input) => {
      const runInsideLock = async (tx: StateUpsertClient) => {
        if (typeof tx.$executeRaw === 'function') {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`teacher-sync:${input.sessionId}`}))`;
        }
        const existing = await tx.studentState.findFirst({
          where: { sessionId: input.sessionId, stateKey: teacherStateKey, itemId: 'teacher:course-sync' },
          orderBy: { submittedAt: 'desc' },
          select: { itemId: true, stateKey: true, lessonKey: true, submittedAt: true, data: true },
        });
        const existingUpdatedAt = readSyncUpdatedAt(existing?.data);
        if (
          existingUpdatedAt !== null
          && (
            (input.expectedUpdatedAt !== null && existingUpdatedAt > input.expectedUpdatedAt)
            || (input.incomingUpdatedAt !== null && input.incomingUpdatedAt < existingUpdatedAt)
          )
        ) {
          return {
            status: 'conflict' as const,
            serverUpdatedAt: existingUpdatedAt,
            teacherSync: existing,
          };
        }
        const saved = await upsertStateRecord(tx, input);
        return {
          status: 'ok' as const,
          state: saved,
        };
      };

      const result = typeof prisma.$transaction === 'function'
        ? await prisma.$transaction((tx) => runInsideLock(tx))
        : await runInsideLock(prisma);

      if (result.status === 'ok') {
        invalidateSharedClassroomRead(`teacher-sync:${input.sessionId}`);
        void redisClient.publishStateChange(input.sessionId, { type: 'teacher-sync', data: null, timestamp: Date.now() });
      }
      return result;
    },
    upsertStudentState: async (input) => {
      const saved = await upsertStateRecord(prisma, input);
      if (input.stateKey === teacherStateKey) {
        invalidateSharedClassroomRead(`teacher-sync:${input.sessionId}`);
        void redisClient.publishStateChange(input.sessionId, { type: 'teacher-sync', data: null, timestamp: Date.now() });
      }
      return saved;
    },
    buildIdentity: (session) => buildClassroomIdentityPayload(session),
    logState: (payload) => {
      logClassroomEvent('session_state_post', payload);
    },
  };
}
