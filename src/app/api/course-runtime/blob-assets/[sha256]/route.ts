import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { isClassroomTeacherOrAdmin } from '@/features/classroom/session/access-policy';
import { authOptions } from '@/lib/auth';
import {
  findProtectedRuntimeArtifactByDigest,
  resolveServerHandoutAccess,
  type ProtectedRuntimeArtifactMatch,
} from '@/lib/interactive-handout/handout-page-security';
import { runtimeBlobObjectKey } from '@/lib/runtime-release';
import { createEcsRamRoleOssClient } from '@/lib/runtime-release-store';
import { publicTeachingMediaUrlForDigest } from '@/lib/public-teaching-media';

export const dynamic = 'force-dynamic';

const DEFAULT_BUCKET = 'act-course-assets';
const DEFAULT_REGION = 'oss-cn-hangzhou';
const SHA256_PATTERN = /^[0-9a-f]{64}$/;

/**
 * Content-addressed blob delivery for session-bound resources whose bytes no
 * longer match the mounted release (e.g. a captured handout PDF after an
 * active-release switch). The object key is derived from the captured sha256,
 * so the served bytes are exactly the captured bytes.
 */
export async function GET(
  request: Request,
  props: { params: Promise<{ sha256: string }> },
) {
  const { sha256 } = await props.params;
  const normalized = sha256.trim().toLowerCase();
  if (!SHA256_PATTERN.test(normalized)) {
    return NextResponse.json({ error: 'Runtime blob asset was not found.' }, { status: 404 });
  }

  let artifact: ProtectedRuntimeArtifactMatch | null = null;
  try {
    artifact = await findProtectedRuntimeArtifactByDigest(normalized);
    if (artifact) {
      const sessionId = new URL(request.url).searchParams.get('sessionId')?.trim() || undefined;
      const access = await resolveServerHandoutAccess({
        lessonId: artifact.lessonId,
        sessionId,
      });
      const isTeacherOnlyArtifact =
        artifact.kind === 'interactive-manifest'
        || artifact.kind === 'interactive-handout'
        || artifact.kind === 'teacher-only';
      const authorized = isTeacherOnlyArtifact
        ? isClassroomTeacherOrAdmin(access.actorRole)
        : access.allowed;
      if (!authorized) {
        return NextResponse.json(
          { error: '课堂防剧透保护中，当前身份无权下载该受保护教学资源。' },
          { status: 403, headers: { 'Cache-Control': 'no-store' } },
        );
      }
    }
  } catch {
    return NextResponse.json(
      { error: 'Runtime blob authorization check failed.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const publicUrl = await publicTeachingMediaUrlForDigest(normalized);
  if (publicUrl) return NextResponse.redirect(publicUrl, { status: 307, headers: { 'Cache-Control': 'no-store' } });

  if (!artifact) {
    try {
      const session = await getServerSession(authOptions);
      if (!isClassroomTeacherOrAdmin(session?.user?.role)) {
        return NextResponse.json(
          { error: '未公开的受保护课程资源，仅限教师或管理员访问。' },
          { status: 403, headers: { 'Cache-Control': 'no-store' } },
        );
      }
    } catch {
      return NextResponse.json(
        { error: 'Runtime blob authorization check failed.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  }

  const ramRole = process.env.ACT_RUNTIME_OSS_RAM_ROLE?.trim();
  if (!ramRole) {
    return NextResponse.json({ error: 'Runtime blob asset was not found.' }, { status: 404 });
  }
  try {
    const client = createEcsRamRoleOssClient({
      bucket: process.env.ACT_RUNTIME_OSS_BUCKET?.trim() || DEFAULT_BUCKET,
      region: process.env.ACT_RUNTIME_OSS_REGION?.trim() || DEFAULT_REGION,
      roleName: ramRole,
    });
    const signedUrl = await client.asyncSignatureUrl(runtimeBlobObjectKey(normalized), {
      expires: 300,
      method: 'GET',
    });
    return NextResponse.redirect(signedUrl, {
      status: 307,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ error: 'Runtime blob delivery is unavailable.' }, { status: 503 });
  }
}
