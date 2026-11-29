import { redirect } from 'next/navigation';

import { prisma } from '@/lib/prisma';

export async function redirectInactiveStudentSessionToLessonEntry(
  sessionId: string,
  lessonEntryPath: string,
) {
  if (sessionId === 'demo') {
    return;
  }

  const classSession = await prisma.classSession.findUnique({
    where: { id: sessionId },
    select: { status: true },
  });

  if (!classSession || classSession.status === 'FINISHED') {
    redirect(lessonEntryPath);
  }
}

export interface PilotStudentReplayContext {
  status: string;
  submittedAnswers: Record<string, Record<string, string>>;
}

export async function readPilotStudentReplayContext(
  sessionId: string,
  userId: string,
  knownStatus?: string,
): Promise<PilotStudentReplayContext | null> {
  if (sessionId === 'demo') {
    return { status: 'DEMO', submittedAnswers: {} };
  }

  let status = knownStatus;
  if (!status) {
    const classSession = await prisma.classSession.findUnique({
      where: { id: sessionId },
      select: { status: true },
    });
    if (!classSession) return null;
    status = classSession.status;
  }

  if (status !== 'FINISHED') {
    return { status, submittedAnswers: {} };
  }

  const savedRows = await prisma.studentStepResponse.findMany({
    where: { sessionId, userId },
    select: { stepId: true, responseData: true },
    orderBy: { submittedAt: 'asc' },
  });

  const submittedAnswers: Record<string, Record<string, string>> = {};
  for (const row of savedRows) {
    const payload = row.responseData && typeof row.responseData === 'object' && !Array.isArray(row.responseData)
      ? (row.responseData as Record<string, unknown>)
      : {};
    const nested = payload.answers && typeof payload.answers === 'object' && !Array.isArray(payload.answers)
      ? (payload.answers as Record<string, unknown>)
      : payload.answerDigest && typeof payload.answerDigest === 'object' && !Array.isArray(payload.answerDigest)
        ? (payload.answerDigest as Record<string, unknown>)
        : null;
    if (!submittedAnswers[row.stepId]) submittedAnswers[row.stepId] = {};
    if (nested) {
      for (const [k, v] of Object.entries(nested)) {
        submittedAnswers[row.stepId]![k] = String(v ?? '');
      }
    } else if (typeof payload.value === 'string') {
      const cardId = typeof payload.cardId === 'string' ? payload.cardId : row.stepId;
      submittedAnswers[row.stepId]![cardId] = payload.value;
    }
  }

  return { status, submittedAnswers };
}
