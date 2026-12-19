import { NextResponse } from 'next/server';
import { resolveServerHandoutAccess } from '@/lib/interactive-handout/handout-page-security';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import {
  isInvalidContentPathError,
  readReadableContentText,
  resolveReadableContentPath,
} from '@/lib/runtime-content-path';

export const dynamic = 'force-dynamic';

const PRIVATE_MDX_PATH_RE = /^(?:resource-governance(?:\/|$)|lessons\/[^/]+\/(?:review|media)\/)/u;
const LESSON_MDX_PATH_RE = /^lessons\/([^/]+)\//u;
const PROTECTED_MDX_LESSON_IDS = new Set(['1-1']);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawPath = searchParams.get('path');
    const sessionId = searchParams.get('sessionId')?.trim() || undefined;

    if (!rawPath) {
      return NextResponse.json({ error: 'Missing path' }, { status: 400 });
    }

    const resolvedPath = resolveReadableContentPath(rawPath);

    if (!resolvedPath.projectPath.endsWith('.md')) {
      return NextResponse.json({ error: 'Only Markdown files are supported' }, { status: 400 });
    }

    const normalizedRuntime = resolvedPath.runtimePath.replace(/\\/g, '/').toLowerCase();
    if (PRIVATE_MDX_PATH_RE.test(normalizedRuntime)) {
      return NextResponse.json(
        { error: 'Content not found' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const lessonMatch = normalizedRuntime.match(LESSON_MDX_PATH_RE);
    if (lessonMatch?.[1] && (PROTECTED_MDX_LESSON_IDS.has(lessonMatch[1]) || Boolean(sessionId))) {
      const access = await resolveServerHandoutAccess({
        lessonId: lessonMatch[1],
        sessionId,
      });
      if (!access.allowed) {
        return NextResponse.json(
          { error: '课堂防剧透保护中，待教师揭晓或结课后开放讲义正文读取。' },
          { status: 403, headers: { 'Cache-Control': 'no-store' } },
        );
      }
    }

    const content = await readReadableContentText(resolvedPath.projectPath);
    return NextResponse.json({ content });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    if (isInvalidContentPathError(error)) {
      return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
    }
    console.error('Failed to load MDX content:', error);
    return NextResponse.json({ error: 'Failed to load MDX content' }, { status: 500 });
  }
}
