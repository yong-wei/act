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

async function readJsonIfExists<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function readTextIfExists(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return null;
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
