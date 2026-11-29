import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { NextResponse } from 'next/server';

import { loadLessonRuntimeEntry } from '@/lib/course-bundle';
import { generateLessonHandoutPdf } from '@/lib/handout-pdf-export';
import { buildLessonHandoutPdfFilename } from '@/lib/lesson-artifact-names';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, props: { params: Promise<{ lessonId: string }> }) {
  const params = await props.params;
  try {
    const runtime = await loadLessonRuntimeEntry(params.lessonId);
    const asciiFilename = buildLessonHandoutPdfFilename(params.lessonId);
    const utf8Filename = encodeURIComponent(`${params.lessonId}-${runtime.lesson.title}-讲义.pdf`);
    const prebuiltPath = join(
      process.cwd(),
      'course-content',
      'runtime',
      'lessons',
      params.lessonId,
      asciiFilename,
    );

    let pdfBuffer: Uint8Array | Buffer | null = null;
    try {
      pdfBuffer = await readFile(prebuiltPath);
    } catch {
      pdfBuffer = null;
    }

    if (!pdfBuffer) {
      const origin = new URL(request.url).origin;
      const generated = await generateLessonHandoutPdf({
        origin,
        lessonId: params.lessonId,
      });
      pdfBuffer = generated.pdf;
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
