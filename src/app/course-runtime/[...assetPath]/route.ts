import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, posix } from 'node:path';
import { Readable } from 'node:stream';

import { NextResponse } from 'next/server';

import { RUNTIME_BLOB_HELPER_NAME } from '@/lib/runtime-content-path';
import { publicTeachingMediaUrlForPath } from '@/lib/public-teaching-media';
import { publicImageDeliveryRedirect } from '@/lib/public-image-delivery';
import { resolveBoundMediaByteRange } from '@/lib/runtime-bound-object-read';

const RUNTIME_ROOT = join(/*turbopackIgnore: true*/ process.cwd(), 'course-content', 'runtime');

const CONTENT_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.srt': 'text/plain; charset=utf-8',
  '.vtt': 'text/vtt; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mdx': 'text/markdown; charset=utf-8',
};

function isPrivateRuntimeGovernancePath(relativePath: string) {
  const normalizedPath = relativePath.replace(/\\/g, '/').toLowerCase();
  const textbookAssetPath =
    /^resources\/textbooks\/[a-z0-9][a-z0-9-]{0,95}\/assets\/[^/]+\/[^/]+$/u;
  const lessonMediaAssetPath = /^lessons\/[^/]+\/media\/.+$/u;
  const lessonMediaIndexPath = /^lessons\/[^/]+\/media\/[^/]+-media\.md$/u;
  const privateLessonArtifact =
    normalizedPath.startsWith('lessons/')
    && (!lessonMediaAssetPath.test(normalizedPath) || lessonMediaIndexPath.test(normalizedPath));
  return normalizedPath === 'resource-governance'
    || normalizedPath.startsWith('resource-governance/')
    || normalizedPath === 'resources/textbooks-v2'
    || normalizedPath.startsWith('resources/textbooks-v2/')
    || normalizedPath === 'resources/textbook-retrieval'
    || normalizedPath.startsWith('resources/textbook-retrieval/')
    || normalizedPath === 'resources/textbook-hybrid-retrieval'
    || normalizedPath.startsWith('resources/textbook-hybrid-retrieval/')
    || privateLessonArtifact
    || (
      (
        normalizedPath === 'resources/textbooks'
        || normalizedPath.startsWith('resources/textbooks/')
      )
      && !textbookAssetPath.test(normalizedPath)
    );
}

export async function GET(request: Request, props: { params: Promise<{ assetPath: string[] }> }) {
  const params = await props.params;
  const segments = params.assetPath ?? [];
  if (!segments.length) {
    return NextResponse.json({ error: 'Missing asset path' }, { status: 400 });
  }

  const relativePath = posix.normalize(segments.join('/').replaceAll('\\', '/').replace(/^\/+/, ''));
  const firstSegment = relativePath.split('/')[0];
  if (
    !relativePath
    || relativePath === '.'
    || relativePath === '..'
    || relativePath.startsWith('../')
    || firstSegment === RUNTIME_BLOB_HELPER_NAME
    || isPrivateRuntimeGovernancePath(relativePath)
  ) {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
  }

  const absolutePath = join(/*turbopackIgnore: true*/ RUNTIME_ROOT, relativePath);

  if (!absolutePath.startsWith(RUNTIME_ROOT)) {
    return NextResponse.json({ error: 'Invalid asset path' }, { status: 400 });
  }

  const publicUrl = await publicTeachingMediaUrlForPath(relativePath);
  if (publicUrl) return publicImageDeliveryRedirect(request, publicUrl);

  try {
    const info = await stat(/*turbopackIgnore: true*/ absolutePath);
    if (!info.isFile()) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }
    const size = info.size;
    const range = resolveBoundMediaByteRange(request.headers.get('Range'), size);
    const headers: Record<string, string> = {
      'Content-Type': CONTENT_TYPES[extname(absolutePath).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'public, max-age=3600',
      'Accept-Ranges': 'bytes',
    };
    if (range.kind === 'unsatisfiable') {
      return new NextResponse(null, {
        status: 416,
        headers: { ...headers, 'Content-Range': `bytes */${size}` },
      });
    }
    const start = range.kind === 'partial' ? range.start : 0;
    const end = range.kind === 'partial' ? range.end : Math.max(size - 1, 0);
    if (range.kind === 'partial') {
      headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    }
    headers['Content-Length'] = String(size === 0 ? 0 : end - start + 1);
    const stream = createReadStream(
      /*turbopackIgnore: true*/ absolutePath,
      size === 0 ? undefined : { start, end },
    );
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
      status: range.kind === 'partial' ? 206 : 200,
      headers,
    });
  } catch {
    return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
  }
}
