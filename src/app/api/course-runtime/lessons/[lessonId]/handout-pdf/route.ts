import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { NextResponse } from 'next/server';

import { isClassroomTeacherOrAdmin } from '@/features/classroom/session/access-policy';
import {
  loadLessonRuntimeEntry,
  loadSessionBoundLessonRuntime,
  readBoundResourceBytes,
  sessionBundleBindingFromRevision,
} from '@/lib/course-bundle';
import { generateLessonHandoutPdf } from '@/lib/handout-pdf-export';
import {
  createInternalHandoutPrintToken,
  resolveServerHandoutAccess,
} from '@/lib/interactive-handout/handout-page-security';
import { buildLessonHandoutPdfFilename } from '@/lib/lesson-artifact-names';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, props: { params: Promise<{ lessonId: string }> }) {
  const params = await props.params;
  try {
    const sessionId = new URL(request.url).searchParams.get('sessionId')?.trim() || undefined;
    const access = await resolveServerHandoutAccess({
      lessonId: params.lessonId,
      sessionId,
    });
    if (!access.allowed) {
      return NextResponse.json(
        { error: '课堂防剧透保护中，待教师揭晓或结课后开放讲义 PDF 下载。' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const effectiveSessionId = sessionId && sessionId !== 'demo' ? sessionId : undefined;
    const asciiFilename = buildLessonHandoutPdfFilename(params.lessonId);
    let lessonTitle: string;
    let pdfBuffer: Uint8Array | Buffer | null = null;

    if (effectiveSessionId) {
      const boundResult = await loadSessionBoundLessonRuntime({
        sessionId: effectiveSessionId,
        expectedCanonicalId: params.lessonId,
        role: isClassroomTeacherOrAdmin(access.actorRole) ? 'teacher' : 'student',
      });
      if (boundResult.status === 'drift' || boundResult.status === 'route-mismatch') {
        return NextResponse.json(
          {
            error: '课堂绑定的讲义 PDF 版本发生漂移或课程不匹配，已拒绝返回非绑定版本。',
            code: boundResult.status === 'drift' ? boundResult.code : 'route-mismatch',
          },
          { status: 409, headers: { 'Cache-Control': 'no-store' } },
        );
      }
      if (boundResult.status === 'bound') {
        const binding = sessionBundleBindingFromRevision(boundResult.revision);
        const expectedPdfSha = binding.resourceHashes.handoutPdf;
        if (expectedPdfSha === undefined) {
          return NextResponse.json(
            { error: '当前课堂绑定版本未包含讲义 PDF。', code: 'bound-handout-pdf-absent' },
            { status: 404, headers: { 'Cache-Control': 'no-store' } },
          );
        }
        const candidatePaths = [
          boundResult.lessonRuntime.lesson.handout_pdf_source_path,
          `course-content/runtime/lessons/${params.lessonId}/${asciiFilename}`,
          `course-content/runtime/lessons/${params.lessonId}/handout.pdf`,
        ].filter((c): c is string => typeof c === 'string' && c.length > 0);
        const pdfBound = await readBoundResourceBytes({
          candidatePaths,
          expectedSha256: expectedPdfSha,
        });
        if (!pdfBound) {
          return NextResponse.json(
            { error: '课堂绑定的历史讲义 PDF 资源不可用（资源版本漂移）。', code: 'resource-hash-drift' },
            { status: 409, headers: { 'Cache-Control': 'no-store' } },
          );
        }
        lessonTitle = boundResult.lessonRuntime.lesson.title;
        pdfBuffer = pdfBound.bytes;
      } else {
        lessonTitle = boundResult.lessonRuntime.lesson.title;
      }
    } else {
      const runtime = await loadLessonRuntimeEntry(params.lessonId);
      lessonTitle = runtime.lesson.title;
    }

    const utf8Filename = encodeURIComponent(`${params.lessonId}-${lessonTitle}-讲义.pdf`);
    if (!pdfBuffer) {
      const prebuiltPath = join(
        /*turbopackIgnore: true*/ process.cwd(),
        'course-content',
        'runtime',
        'lessons',
        params.lessonId,
        asciiFilename,
      );

      try {
        pdfBuffer = await readFile(/*turbopackIgnore: true*/ prebuiltPath);
      } catch {
        pdfBuffer = null;
      }

      if (!pdfBuffer) {
        const origin = new URL(request.url).origin;
        const generated = await generateLessonHandoutPdf({
          origin,
          lessonId: params.lessonId,
          internalToken: createInternalHandoutPrintToken(params.lessonId),
        });
        pdfBuffer = generated.pdf;
      }
    }

    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Length': String(pdfBuffer.byteLength),
        'Content-Disposition': `attachment; filename="${asciiFilename}"; filename*=UTF-8''${utf8Filename}`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    console.error('Failed to export lesson handout pdf:', error);
    return NextResponse.json(
      { error: '讲义 PDF 导出失败，请稍后重试。' },
      { status: 500 },
    );
  }
}
