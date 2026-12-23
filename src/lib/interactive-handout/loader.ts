import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

import { parseInteractiveHandoutMarkdown } from './parser';
import type {
  InteractiveHandoutBookIndex,
  InteractiveHandoutDocument,
} from './types';
import { getHandoutLessonMeta, HANDOUT_BOOK_VOLUMES, HANDOUT_LESSON_META } from './volumes';

const RUNTIME_ROOT = path.join(/*turbopackIgnore: true*/ process.cwd(), 'course-content', 'runtime');
const AUTHORING_LESSONS_ROOT = path.join(/*turbopackIgnore: true*/ process.cwd(), 'course-content', 'authoring', 'lessons');

const TRANSIENT_OR_STORAGE_ERROR_CODES = new Set([
  'EACCES',
  'EPERM',
  'EIO',
  'ESTALE',
  'ENOTCONN',
]);

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === 'object'
    && error !== null
    && 'code' in error
    && (error as NodeJS.ErrnoException).code === 'ENOENT'
  );
}

function handleReadFailure(filePath: string, error: unknown): null {
  if (isMissingFileError(error)) {
    return null;
  }
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as NodeJS.ErrnoException).code ?? '')
      : '';
  if (TRANSIENT_OR_STORAGE_ERROR_CODES.has(code)) {
    console.error(`[interactive-handout] storage read failed (${code}): ${filePath}`, error);
    throw error;
  }
  throw error;
}

async function readJsonIfExists<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch (error) {
    return handleReadFailure(filePath, error);
  }
}

async function readTextIfExists(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch (error) {
    return handleReadFailure(filePath, error);
  }
}

export async function loadInteractiveHandoutBookIndex(): Promise<InteractiveHandoutBookIndex> {
  const indexPath = path.join(RUNTIME_ROOT, 'handout-book-index.json');
  const compiled = await readJsonIfExists<InteractiveHandoutBookIndex>(indexPath);
  if (compiled) {
    return compiled;
  }

  return {
    schemaVersion: 'interactive-handout-book-index.v1',
    generatedAt: new Date().toISOString(),
    totalLessons: HANDOUT_LESSON_META.length,
    interactiveCount: 0,
    compatCount: HANDOUT_LESSON_META.length,
    volumes: [...HANDOUT_BOOK_VOLUMES],
    lessons: HANDOUT_LESSON_META.map((meta) => ({
      lessonId: meta.lessonId,
      routeSegment: meta.routeSegment,
      volumeId: meta.volumeId,
      volumeTitle: meta.volumeId,
      title: meta.defaultTitle,
      summary: '',
      edition: 'compat',
      estimatedMinutes: 15,
      charCount: 0,
      keywords: [...meta.keywords],
      stats: {
        sectionCount: 0,
        labCount: 0,
        quickCheckCount: 0,
        tipCount: 0,
        deepDiveCount: 0,
      },
      sections: [],
    })),
  };
}

export async function loadInteractiveHandoutDocument(
  lessonIdOrRouteSegment: string,
): Promise<InteractiveHandoutDocument | null> {
  const trimmed = lessonIdOrRouteSegment.trim();
  const byMeta =
    getHandoutLessonMeta(trimmed) ??
    HANDOUT_LESSON_META.find((item) => item.routeSegment === trimmed) ??
    null;
  const lessonId = byMeta?.lessonId ?? trimmed;

  const compiledPath = path.join(RUNTIME_ROOT, 'lessons', lessonId, 'interactive-handout.json');
  const compiled = await readJsonIfExists<InteractiveHandoutDocument>(compiledPath);
  if (compiled) {
    return compiled;
  }

  const runtimeMdPath = path.join(RUNTIME_ROOT, 'lessons', lessonId, `${lessonId}-handout.md`);
  const authoringMdPath = path.join(AUTHORING_LESSONS_ROOT, lessonId, 'design', `${lessonId}-handout.md`);
  const markdown = (await readTextIfExists(runtimeMdPath)) ?? (await readTextIfExists(authoringMdPath));
  if (!markdown) {
    return null;
  }

  return parseInteractiveHandoutMarkdown({
    lessonId,
    markdown,
  });
}
