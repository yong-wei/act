import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getServerSession } from 'next-auth';

import {
  authorizeClassroomSessionAccess,
  isClassroomTeacherOrAdmin,
} from '@/features/classroom/session/access-policy';
import { readLatestTeacherSync } from '@/features/classroom/session/adapters/prisma-state-runtime';
import { normalizeTeacherSyncPayload } from '@/features/interactive/classroom-runtime/types';
import { authOptions } from '@/lib/auth';
import {
  resolveFullHandoutSecurity,
  type FullHandoutSecurityResult,
} from '@/lib/interactive-handout/sanitize-student-handout';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { HANDOUT_LESSON_META } from '@/lib/interactive-handout/volumes';
import { readActiveRuntimeReleaseManifest } from '@/lib/runtime-active-release';
import { prisma } from '@/lib/prisma';
import { loadSessionBoundManifest } from '@/lib/session-bound-manifest';
import { buildAuthorizedSessionRevealPayload } from '@/lib/session-reveal';

export interface ServerHandoutPageSecurityOutput extends FullHandoutSecurityResult {
  sessionId?: string;
}

export interface ServerHandoutAccessResult {
  allowed: boolean;
  actorRole?: unknown;
  sessionId?: string;
  sessionBoundAuthorized?: boolean;
  exercisesUnlocked?: boolean;
  hasExplicitSession: boolean;
}

const INTERNAL_EXPORT_SECRET = randomBytes(32);
const INTERNAL_TOKEN_TTL_MS = 120_000;
const ISSUED_INTERNAL_TOKENS = new Map<string, number>();
const PURE_ONLINE_EXT_LESSON_IDS = new Set(
  HANDOUT_LESSON_META.filter((item) => item.volumeId === 'vol-ext').map((item) => item.lessonId),
);

function pruneExpiredInternalTokens(nowMs: number) {
  for (const [nonce, exp] of ISSUED_INTERNAL_TOKENS.entries()) {
    if (exp < nowMs) ISSUED_INTERNAL_TOKENS.delete(nonce);
  }
}

/**
 * Generates an ephemeral single-use time-bounded HMAC token used exclusively by
 * server-side Playwright PDF export (`generateLessonHandoutPdf`) when rendering `handout-print`.
 */
export function createInternalHandoutPrintToken(lessonId: string): string {
  const nowMs = Date.now();
  pruneExpiredInternalTokens(nowMs);
  const expiresAtMs = nowMs + INTERNAL_TOKEN_TTL_MS;
  const nonce = randomBytes(16).toString('hex');
  ISSUED_INTERNAL_TOKENS.set(nonce, expiresAtMs);
  const sig = createHmac('sha256', INTERNAL_EXPORT_SECRET)
    .update(`${lessonId}:${expiresAtMs}:${nonce}`)
    .digest('hex');
  return `${expiresAtMs}.${nonce}.${sig}`;
}

export function verifyInternalHandoutPrintToken(
  lessonId: string,
  token?: string | null,
): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  if (!expStr || !nonce || !sig) return false;
  const expiresAtMs = Number(expStr);
  if (!Number.isSafeInteger(expiresAtMs)) return false;

  const nowMs = Date.now();
  pruneExpiredInternalTokens(nowMs);
  const recordedExp = ISSUED_INTERNAL_TOKENS.get(nonce);
  if (recordedExp !== expiresAtMs || nowMs > expiresAtMs) {
    ISSUED_INTERNAL_TOKENS.delete(nonce);
    return false;
  }

  const expectedSig = createHmac('sha256', INTERNAL_EXPORT_SECRET)
    .update(`${lessonId}:${expiresAtMs}:${nonce}`)
    .digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return false;
  }
  ISSUED_INTERNAL_TOKENS.delete(nonce);
  return true;
}

export type ProtectedRuntimeArtifactKind =
  | 'handout-pdf'
  | 'handout-md'
  | 'interactive-manifest'
  | 'interactive-handout'
  | 'teacher-only';

export interface ProtectedRuntimeArtifactMatch {
  lessonId: string;
  kind: ProtectedRuntimeArtifactKind;
}

const INTERACTIVE_MANIFEST_PATH_RE = /^lessons\/([^/]+)\/interactive-manifest\.json$/i;
const INTERACTIVE_HANDOUT_PATH_RE = /^lessons\/([^/]+)\/interactive-handout\.json$/i;
const TEACHER_ONLY_PATH_RE = /^lessons\/([^/]+)\/(?:review\/.+|media\/[^/]+-media\.md)$/i;
const HANDOUT_PDF_PATH_RE = /^lessons\/([^/]+)\/(?:[^/]+-handout|handout)\.pdf$/i;
const HANDOUT_MD_PATH_RE = /^lessons\/([^/]+)\/(?:[^/]+-handout|handout)\.md$/i;

function classifyProtectedRuntimePath(filePath: string): ProtectedRuntimeArtifactMatch | null {
  let match = filePath.match(INTERACTIVE_MANIFEST_PATH_RE);
  if (match?.[1]) return { lessonId: match[1], kind: 'interactive-manifest' };

  match = filePath.match(INTERACTIVE_HANDOUT_PATH_RE);
  if (match?.[1]) return { lessonId: match[1], kind: 'interactive-handout' };

  match = filePath.match(TEACHER_ONLY_PATH_RE);
  if (match?.[1]) return { lessonId: match[1], kind: 'teacher-only' };

  match = filePath.match(HANDOUT_PDF_PATH_RE);
  if (match?.[1]) return { lessonId: match[1], kind: 'handout-pdf' };

  match = filePath.match(HANDOUT_MD_PATH_RE);
  if (match?.[1]) return { lessonId: match[1], kind: 'handout-md' };

  return null;
}

function isTeacherOnlyArtifactKind(kind: ProtectedRuntimeArtifactKind): boolean {
  return (
    kind === 'interactive-manifest'
    || kind === 'interactive-handout'
    || kind === 'teacher-only'
  );
}

/**
 * Classifies whether a captured SHA-256 content digest corresponds to a protected
 * runtime artifact (teacher-only manifest/review/media index or gated handout PDF/MD)
 * in the active release or a historical CourseBundleRevision.
 */
export async function findProtectedRuntimeArtifactByDigest(
  sha256: string,
): Promise<ProtectedRuntimeArtifactMatch | null> {
  const normalized = sha256.trim().toLowerCase();
  const activeRelease = await readActiveRuntimeReleaseManifest();
  if (activeRelease) {
    const matches = activeRelease.files
      .filter((f) => f.sha256 === normalized)
      .map((f) => classifyProtectedRuntimePath(f.path))
      .filter((hit): hit is ProtectedRuntimeArtifactMatch => hit !== null);
    if (matches.length > 0) {
      const teacherMatch = matches.find((m) => isTeacherOnlyArtifactKind(m.kind));
      return teacherMatch ?? matches[0]!;
    }
  }

  if (typeof prisma.courseBundleRevision?.findFirst === 'function') {
    const rev = await prisma.courseBundleRevision.findFirst({
      where: {
        OR: [
          { resourceHashes: { path: ['interactiveManifest'], equals: normalized } },
          { resourceHashes: { path: ['mediaIndex'], equals: normalized } },
          { resourceHashes: { path: ['handoutPdf'], equals: normalized } },
          { resourceHashes: { path: ['handoutMarkdown'], equals: normalized } },
        ],
      },
      select: { canonicalLessonId: true, resourceHashes: true },
    });
    if (rev?.canonicalLessonId) {
      const hashes =
        rev.resourceHashes && typeof rev.resourceHashes === 'object' && !Array.isArray(rev.resourceHashes)
          ? (rev.resourceHashes as Record<string, unknown>)
          : {};
      if (hashes.interactiveManifest === normalized) {
        return { lessonId: rev.canonicalLessonId, kind: 'interactive-manifest' };
      }
      if (hashes.mediaIndex === normalized) {
        return { lessonId: rev.canonicalLessonId, kind: 'teacher-only' };
      }
      if (hashes.handoutPdf === normalized) {
        return { lessonId: rev.canonicalLessonId, kind: 'handout-pdf' };
      }
      if (hashes.handoutMarkdown === normalized) {
        return { lessonId: rev.canonicalLessonId, kind: 'handout-md' };
      }
      return { lessonId: rev.canonicalLessonId, kind: 'teacher-only' };
    }
  }

  return null;
}

/**
 * Checks whether a captured SHA-256 content digest corresponds to a protected
 * lesson artifact in the active release or a historical CourseBundleRevision.
 */
export async function findProtectedHandoutPdfLessonByDigest(sha256: string): Promise<string | null> {
  const match = await findProtectedRuntimeArtifactByDigest(sha256);
  return match?.lessonId ?? null;
}

/**
 * Resolves whether the current HTTP caller is authorized to view complete
 * exercise answers, PDF downloads, and printable sheets for a lesson handout.
 */
export async function resolveServerHandoutAccess(input: {
  lessonId: string;
  sessionId?: string;
}): Promise<ServerHandoutAccessResult> {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;
  const requestedSessionId =
    input.sessionId && input.sessionId !== 'demo' ? input.sessionId : undefined;

  if (isClassroomTeacherOrAdmin(role)) {
    return {
      allowed: true,
      actorRole: role,
      sessionId: requestedSessionId,
      hasExplicitSession: Boolean(requestedSessionId),
      exercisesUnlocked: true,
    };
  }

  // Pure online extension handouts have no classroom session manifest or live quiz gate.
  if (!requestedSessionId && PURE_ONLINE_EXT_LESSON_IDS.has(input.lessonId)) {
    return {
      allowed: true,
      actorRole: role,
      hasExplicitSession: false,
      exercisesUnlocked: true,
    };
  }

  if (!session?.user?.id) {
    return {
      allowed: false,
      hasExplicitSession: false,
      exercisesUnlocked: false,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      role: true,
      profile: { select: { classId: true } },
    },
  });
  const actor = {
    id: session.user.id,
    role: user?.role ?? role,
    profile: user?.profile ?? null,
  };

  if (requestedSessionId) {
    const [classSession, teacherSyncRow, bound] = await Promise.all([
      prisma.classSession.findUnique({
        where: { id: requestedSessionId },
        select: {
          id: true,
          teacherId: true,
          classId: true,
          status: true,
          currentItemId: true,
        },
      }),
      readLatestTeacherSync(requestedSessionId),
      loadSessionBoundManifest(requestedSessionId, null, { strictBinding: true }),
    ]);

    if (
      !classSession
      || bound.manifestHashMismatch
      || bound.strictBindingFailed
      || !bound.manifest
      || bound.manifest.lessonId !== input.lessonId
    ) {
      return {
        allowed: false,
        actorRole: actor.role,
        sessionId: requestedSessionId,
        hasExplicitSession: true,
        sessionBoundAuthorized: false,
        exercisesUnlocked: false,
      };
    }

    const access = authorizeClassroomSessionAccess({
      session: { teacherId: classSession.teacherId, classId: classSession.classId },
      actor,
      operation: 'read',
    });
    if (!access.allowed) {
      return {
        allowed: false,
        actorRole: actor.role,
        sessionId: requestedSessionId,
        hasExplicitSession: true,
        sessionBoundAuthorized: false,
        exercisesUnlocked: false,
      };
    }

    const firstStepId = bound.manifest.steps[0]?.id ?? classSession.currentItemId ?? 'step-01';
    const teacherSync = normalizeTeacherSyncPayload(teacherSyncRow?.data, firstStepId);
    const reveal = buildAuthorizedSessionRevealPayload({
      sessionId: classSession.id,
      sessionStatus: classSession.status,
      actorRole: actor.role,
      manifest: bound.manifest,
      manifestHash: bound.boundManifestHash ?? bound.manifestHash,
      teacherSync,
    });

    return {
      allowed: reveal.exercisesUnlocked,
      actorRole: actor.role,
      sessionId: requestedSessionId,
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: reveal.exercisesUnlocked,
    };
  }

  // Authenticated student without explicit `?sessionId=`: check class sessions for blocking ACTIVE or unlocked FINISHED
  const classId = actor.profile?.classId ?? null;
  let exercisesUnlocked = false;
  if (classId) {
    const classSessions = await prisma.classSession.findMany({
      where: {
        classId,
        status: { in: ['ACTIVE', 'PAUSED', 'FINISHED'] },
      },
      orderBy: { startTime: 'desc' },
      take: 20,
      select: { id: true, status: true },
    });

    let hasActiveForLesson = false;
    let hasFinishedForLesson = false;
    for (const row of classSessions) {
      const bound = await loadSessionBoundManifest(row.id, null, { strictBinding: true });
      if (bound.manifestHashMismatch || bound.strictBindingFailed || bound.manifest?.lessonId !== input.lessonId) {
        continue;
      }
      if (row.status === 'ACTIVE' || row.status === 'PAUSED') {
        hasActiveForLesson = true;
        break;
      }
      if (row.status === 'FINISHED') {
        hasFinishedForLesson = true;
      }
    }
    exercisesUnlocked = !hasActiveForLesson && hasFinishedForLesson;
  }

  return {
    allowed: exercisesUnlocked,
    actorRole: actor.role,
    hasExplicitSession: false,
    exercisesUnlocked,
  };
}

/**
 * Resolves server-side anti-spoiler projection and reveal lock state for the
 * full-screen handout reader route `/interactive-learning/handouts/[lessonId]`.
 */
export async function resolveServerHandoutPageProps(input: {
  lessonId: string;
  doc: InteractiveHandoutDocument;
  sessionId?: string;
}): Promise<ServerHandoutPageSecurityOutput> {
  const access = await resolveServerHandoutAccess({
    lessonId: input.lessonId,
    sessionId: input.sessionId,
  });

  return {
    ...resolveFullHandoutSecurity({
      doc: input.doc,
      actorRole: access.actorRole,
      hasExplicitSession: access.hasExplicitSession,
      sessionBoundAuthorized: access.sessionBoundAuthorized,
      exercisesUnlocked: access.exercisesUnlocked,
    }),
    sessionId: access.sessionId,
  };
}
