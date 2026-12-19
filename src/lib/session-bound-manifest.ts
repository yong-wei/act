import { createHash } from 'node:crypto';
import { resolveSessionRouteFromPlanTitle } from '@/lib/classroom-session-route';
import {
  normalizeInteractiveRuntimeManifest,
  type InteractiveRuntimeManifest,
} from '@/lib/interactive-lesson-manifest';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import { resolvePlanRuntimeBindings } from '@/lib/lesson-plan-runtime-binding';
import { prisma } from '@/lib/prisma';
import {
  loadRuntimeLessonManifestSnapshot,
  resolveRuntimeLessonKeyFromRouteSegment,
} from '@/lib/session-lesson-snapshot';

export interface SessionBoundManifestResult {
  manifest: InteractiveRuntimeManifest | null;
  manifestHash: string | null;
  boundManifestHash: string | null;
  manifestHashMismatch: boolean;
  runtimeLessonDir: string | null;
  sessionStatus: string | null;
  strictBindingFailed?: boolean;
}

export async function loadSessionBoundManifest(
  sessionId: string,
  lessonKeyHint?: string | null,
  options?: {
    strictBinding?: boolean;
    readCapturedBlob?: (sha256: string) => Promise<Buffer | null>;
  },
): Promise<SessionBoundManifestResult> {
  const strict = options?.strictBinding === true;
  if (typeof prisma.classSession?.findUnique !== 'function') {
    return {
      manifest: null,
      manifestHash: null,
      boundManifestHash: null,
      manifestHashMismatch: false,
      runtimeLessonDir: null,
      sessionStatus: null,
    };
  }

  const sessionRecord = await prisma.classSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      status: true,
      manifestHash: true,
      courseBundleRevision: {
        select: {
          canonicalLessonId: true,
          manifestHash: true,
        },
      },
      plan: {
        select: {
          title: true,
          items: {
            select: {
              overrideConfig: true,
              resource: { select: { registryId: true } },
            },
          },
        },
      },
    },
  });

  if (!sessionRecord) {
    return {
      manifest: null,
      manifestHash: null,
      boundManifestHash: null,
      manifestHashMismatch: false,
      runtimeLessonDir: null,
      sessionStatus: null,
    };
  }

  let runtimeLessonDir: string | null = null;
  const planBindings = sessionRecord.plan?.items
    ? resolvePlanRuntimeBindings(sessionRecord.plan.items)
    : { state: 'absent' as const };
  if (planBindings.state === 'valid') {
    runtimeLessonDir = planBindings.runtimeLessonId;
  }

  if (!strict && !runtimeLessonDir && lessonKeyHint?.trim()) {
    const resolved = resolveInteractiveLessonIdentity(lessonKeyHint.trim());
    if (resolved.status === 'resolved') {
      runtimeLessonDir = resolved.record.runtimeLessonDir;
    }
  }

  if (!runtimeLessonDir && sessionRecord.plan?.title) {
    const { routeSegment } = resolveSessionRouteFromPlanTitle(sessionRecord.plan.title);
    runtimeLessonDir = resolveRuntimeLessonKeyFromRouteSegment(routeSegment);
  }

  if (!runtimeLessonDir && sessionRecord.courseBundleRevision?.canonicalLessonId) {
    runtimeLessonDir = sessionRecord.courseBundleRevision.canonicalLessonId;
  }

  const boundManifestHash =
    sessionRecord.manifestHash?.trim()
    || sessionRecord.courseBundleRevision?.manifestHash?.trim()
    || null;

  const tryLoadCapturedManifestFromBlob = async (): Promise<SessionBoundManifestResult | null> => {
    if (!boundManifestHash || !/^[0-9a-f]{64}$/i.test(boundManifestHash)) {
      return null;
    }
    try {
      const normalizedSha = boundManifestHash.toLowerCase();
      const readBlob =
        options?.readCapturedBlob
        ?? (async (sha: string) => {
          const { readRuntimeBlobBySha256 } = await import('@/lib/course-bundle');
          return readRuntimeBlobBySha256(sha);
        });
      const blobBytes = await readBlob(normalizedSha);
      if (!blobBytes) return null;
      if (createHash('sha256').update(blobBytes).digest('hex') !== normalizedSha) {
        return null;
      }
      const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(blobBytes.toString('utf8')));
      if (!manifest) return null;
      return {
        manifest,
        manifestHash: boundManifestHash,
        boundManifestHash,
        manifestHashMismatch: false,
        runtimeLessonDir: runtimeLessonDir ?? (manifest.lessonId || null),
        sessionStatus: sessionRecord.status ?? null,
      };
    } catch {
      return null;
    }
  };

  if (!runtimeLessonDir) {
    const captured = await tryLoadCapturedManifestFromBlob();
    if (captured) return captured;
    return {
      manifest: null,
      manifestHash: null,
      boundManifestHash,
      manifestHashMismatch: Boolean(strict && boundManifestHash),
      runtimeLessonDir: null,
      sessionStatus: sessionRecord.status ?? null,
      ...(strict ? { strictBindingFailed: true } : {}),
    };
  }

  const runtimeSnapshot = loadRuntimeLessonManifestSnapshot(runtimeLessonDir);
  if (!runtimeSnapshot) {
    const captured = await tryLoadCapturedManifestFromBlob();
    if (captured) return captured;
    return {
      manifest: null,
      manifestHash: null,
      boundManifestHash,
      manifestHashMismatch: Boolean(strict || boundManifestHash),
      runtimeLessonDir,
      sessionStatus: sessionRecord.status ?? null,
      ...(strict ? { strictBindingFailed: true } : {}),
    };
  }

  const runtimeHash = runtimeSnapshot.snapshot.manifestHash?.trim() || null;
  const hashMismatch = Boolean(boundManifestHash && runtimeHash && boundManifestHash !== runtimeHash)
    || Boolean(boundManifestHash && !runtimeHash);
  if (hashMismatch || (strict && (!boundManifestHash || !runtimeHash))) {
    const captured = await tryLoadCapturedManifestFromBlob();
    if (captured) return captured;
    return {
      manifest: null,
      manifestHash: runtimeHash,
      boundManifestHash,
      manifestHashMismatch: true,
      runtimeLessonDir,
      sessionStatus: sessionRecord.status ?? null,
      strictBindingFailed: true,
    };
  }

  return {
    manifest: normalizeInteractiveRuntimeManifest(runtimeSnapshot.manifest),
    manifestHash: runtimeHash,
    boundManifestHash,
    manifestHashMismatch: false,
    runtimeLessonDir,
    sessionStatus: sessionRecord.status ?? null,
  };
}
