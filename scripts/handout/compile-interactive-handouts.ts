import fs from 'node:fs/promises';
import path from 'node:path';

import {
  defaultNormalizeHandoutMediaHref,
  parseInteractiveHandoutMarkdown,
} from '../../src/lib/interactive-handout/parser';
import type {
  HandoutBookIndexLessonEntry,
  InteractiveHandoutBookIndex,
} from '../../src/lib/interactive-handout/types';
import {
  getHandoutVolumeMeta,
  HANDOUT_BOOK_VOLUMES,
  HANDOUT_LESSON_META,
} from '../../src/lib/interactive-handout/volumes';

const ROOT = process.cwd();
const AUTHORING_LESSONS = path.join(ROOT, 'course-content', 'authoring', 'lessons');
const RUNTIME_ROOT = path.join(ROOT, 'course-content', 'runtime');
const RUNTIME_LESSONS = path.join(RUNTIME_ROOT, 'lessons');

async function readIfExists(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return null;
  }
}

async function readManifestStepMetadata(
  lessonId: string,
): Promise<Map<string, { title?: string; bopppsStage?: string }>> {
  const map = new Map<string, { title?: string; bopppsStage?: string }>();
  const manifestPath = path.join(RUNTIME_LESSONS, lessonId, 'interactive-manifest.json');
  const raw = await readIfExists(manifestPath);
  if (!raw) return map;

  try {
    const parsed = JSON.parse(raw) as {
      steps?: Record<string, { id?: string; title?: string; boppps_stage?: string }> | Array<{ id?: string; title?: string; boppps_stage?: string }>;
    };
    const steps = parsed.steps;
    if (Array.isArray(steps)) {
      for (const s of steps) {
        if (s?.id) map.set(s.id, { title: s.title, bopppsStage: s.boppps_stage });
      }
    } else if (steps && typeof steps === 'object') {
      for (const [id, s] of Object.entries(steps)) {
        map.set(id, { title: s?.title, bopppsStage: s?.boppps_stage });
      }
    }
  } catch {
    // Ignore malformed manifest here; validator will check strictly.
  }
  return map;
}

function normalizeAuthoringToRuntimeMarkdown(raw: string, lessonId: string): string {
  return raw
    .replace(/\(\.\.\/media\/processed\//gu, `(/course-runtime/lessons/${lessonId}/media/`)
    .replace(/\(\.\/media\//gu, `(/course-runtime/lessons/${lessonId}/media/`);
}

async function main() {
  const syncAll = process.argv.includes('--sync-all');
  const indexLessons: HandoutBookIndexLessonEntry[] = [];
  let interactiveCount = 0;
  let compatCount = 0;

  for (const meta of HANDOUT_LESSON_META) {
    const { lessonId } = meta;
    const authoringMdPath = path.join(AUTHORING_LESSONS, lessonId, 'design', `${lessonId}-handout.md`);
    const runtimeLessonDir = path.join(RUNTIME_LESSONS, lessonId);
    const runtimeMdPath = path.join(runtimeLessonDir, `${lessonId}-handout.md`);
    const runtimeJsonPath = path.join(runtimeLessonDir, 'interactive-handout.json');

    const authoringRaw = await readIfExists(authoringMdPath);
    const runtimeRaw = await readIfExists(runtimeMdPath);
    const sourceMarkdown = authoringRaw ?? runtimeRaw;

    if (!sourceMarkdown) {
      throw new Error(`Missing handout markdown for lesson ${lessonId}`);
    }

    const stepMetadata = await readManifestStepMetadata(lessonId);
    const doc = parseInteractiveHandoutMarkdown({
      lessonId,
      markdown: sourceMarkdown,
      stepMetadata,
      normalizeMediaHref: defaultNormalizeHandoutMediaHref,
    });

    if (doc.edition === 'interactive') {
      interactiveCount += 1;
    } else {
      compatCount += 1;
    }

    await fs.mkdir(runtimeLessonDir, { recursive: true });
    await fs.writeFile(runtimeJsonPath, `${JSON.stringify(doc, null, 2)}\n`, 'utf8');

    if (authoringRaw && (doc.edition === 'interactive' || syncAll)) {
      const normalized = normalizeAuthoringToRuntimeMarkdown(authoringRaw, lessonId);
      await fs.writeFile(runtimeMdPath, normalized, 'utf8');
    }

    const vol = getHandoutVolumeMeta(meta.volumeId);
    indexLessons.push({
      lessonId: doc.lessonId,
      routeSegment: doc.routeSegment,
      volumeId: doc.volumeId,
      volumeTitle: vol ? `${vol.volumeNumber} · ${vol.title}` : doc.volumeTitle,
      title: doc.title,
      summary: doc.summary,
      edition: doc.edition,
      estimatedMinutes: doc.estimatedMinutes,
      charCount: doc.charCount,
      keywords: [...meta.keywords],
      stats: doc.stats,
      sections: doc.sections.map((sec) => ({
        anchorId: sec.anchorId,
        order: sec.order,
        level: sec.level,
        title: sec.title,
        stepIds: sec.stepIds,
        excerpt: sec.plainText.slice(0, 180),
        searchText: sec.plainText.slice(0, 1400),
      })),
    });
  }

  const bookIndex: InteractiveHandoutBookIndex = {
    schemaVersion: 'interactive-handout-book-index.v1',
    generatedAt: new Date().toISOString(),
    totalLessons: indexLessons.length,
    interactiveCount,
    compatCount,
    volumes: [...HANDOUT_BOOK_VOLUMES],
    lessons: indexLessons,
  };

  await fs.writeFile(
    path.join(RUNTIME_ROOT, 'handout-book-index.json'),
    `${JSON.stringify(bookIndex, null, 2)}\n`,
    'utf8',
  );

  console.log(
    `Compiled ${indexLessons.length} interactive handouts (${interactiveCount} interactive, ${compatCount} compat).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
