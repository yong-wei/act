import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import { NextResponse } from 'next/server';

import {
  srtToWebVtt,
  transcriptCuesToWebVtt,
} from '@/lib/course-media-captions';

export const dynamic = 'force-dynamic';

const SAFE_LESSON_ID = /^(?:ext-)?\d+-\d+$/u;
const ALLOWED_MEDIA_KINDS = new Set(['intro-video', 'course', 'audio']);
const RUNTIME_LESSONS_ROOT = path.join(
  /*turbopackIgnore: true*/ process.cwd(),
  'course-content',
  'runtime',
  'lessons',
);

async function sha256File(absPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(absPath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

async function fileExists(absPath: string): Promise<boolean> {
  try {
    const s = await stat(absPath);
    return s.isFile();
  } catch {
    return false;
  }
}

export async function GET(
  _request: Request,
  props: { params: Promise<{ lessonId: string; mediaKind: string }> },
) {
  const { lessonId, mediaKind } = await props.params;
  if (!SAFE_LESSON_ID.test(lessonId) || !ALLOWED_MEDIA_KINDS.has(mediaKind)) {
    return NextResponse.json({ error: 'Captions not found' }, { status: 404 });
  }

  const mediaDir = path.join(/*turbopackIgnore: true*/ RUNTIME_LESSONS_ROOT, lessonId, 'media');
  const resolvedMediaDir = path.resolve(/*turbopackIgnore: true*/ mediaDir);
  if (!resolvedMediaDir.startsWith(`${path.resolve(/*turbopackIgnore: true*/ RUNTIME_LESSONS_ROOT)}${path.sep}`)) {
    return NextResponse.json({ error: 'Invalid lesson path' }, { status: 400 });
  }

  const srtPath = path.join(/*turbopackIgnore: true*/ resolvedMediaDir, `${lessonId}-${mediaKind}.srt`);
  if (await fileExists(srtPath)) {
    const rawSrt = await readFile(srtPath, 'utf8');
    const vtt = srtToWebVtt(rawSrt);
    return new NextResponse(vtt, {
      status: 200,
      headers: {
        'Content-Type': 'text/vtt; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  const mediaExt = mediaKind === 'audio' ? '.m4a' : '.mp4';
  const mediaPath = path.join(/*turbopackIgnore: true*/ resolvedMediaDir, `${lessonId}-${mediaKind}${mediaExt}`);
  const transcriptPath = path.join(/*turbopackIgnore: true*/ resolvedMediaDir, `${lessonId}-${mediaKind}.transcript.json`);
  if (await fileExists(transcriptPath)) {
    try {
      const rawJson = await readFile(transcriptPath, 'utf8');
      const payload = JSON.parse(rawJson) as {
        sha256?: string;
        cues?: Array<{ start?: number; end?: number; text?: string }>;
        segments?: Array<{ startSeconds?: number; endSeconds?: number; text?: string }>;
      };
      if (payload.sha256 && await fileExists(mediaPath)) {
        const actualSha = await sha256File(mediaPath);
        if (actualSha !== payload.sha256) {
          return NextResponse.json({ error: 'Captions out of sync with media' }, { status: 404 });
        }
      }
      const cues = Array.isArray(payload.cues) && payload.cues.length > 0
        ? payload.cues
          .filter((c) => typeof c.start === 'number' && typeof c.end === 'number' && typeof c.text === 'string' && c.text.trim())
          .map((c) => ({ start: c.start as number, end: c.end as number, text: (c.text as string).trim() }))
        : Array.isArray(payload.segments) && payload.segments.length > 0
          ? payload.segments
            .filter((s) => typeof s.startSeconds === 'number' && typeof s.endSeconds === 'number' && typeof s.text === 'string' && s.text.trim())
            .map((s) => ({
              start: s.startSeconds as number,
              end: s.endSeconds as number,
              text: (s.text as string).trim(),
            }))
          : [];
      if (cues.length > 0) {
        const vtt = transcriptCuesToWebVtt(cues);
        return new NextResponse(vtt, {
          status: 200,
          headers: {
            'Content-Type': 'text/vtt; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
    } catch {
      return NextResponse.json({ error: 'Captions unavailable' }, { status: 404 });
    }
  }

  return NextResponse.json({ error: 'Captions not found' }, { status: 404 });
}
