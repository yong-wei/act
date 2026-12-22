import fs from 'node:fs/promises';
import path from 'node:path';

import { validateAllHandoutPublishingGates } from '../../src/lib/interactive-handout/publishing-gate';
import { getLiveDiagramSpec } from '../../src/lib/interactive-handout/diagrams';
import type {
  InteractiveHandoutBookIndex,
  InteractiveHandoutDocument,
} from '../../src/lib/interactive-handout/types';
import { HANDOUT_LESSON_META } from '../../src/lib/interactive-handout/volumes';

const ROOT = process.cwd();
const AUTHORING_LESSONS = path.join(ROOT, 'course-content', 'authoring', 'lessons');
const RUNTIME_ROOT = path.join(ROOT, 'course-content', 'runtime');
const RUNTIME_LESSONS = path.join(RUNTIME_ROOT, 'lessons');

const ALLOWED_LAB_SCENES = new Set([
  'first_order_anchor',
  'second_order_spectrum',
  'feasible_region_challenge',
  'three_domain_ship',
  'curve_hotspot_quiz',
  'pole_zero_explorer',
  'bode_nyquist_lab',
  'routh_stability_lab',
  'root_locus_lab',
  'compensator_design_lab',
  'ship_cruise_static_lab',
]);

function stripFencedCodeAndMath(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/gu, '')
    .replace(/\$\$[\s\S]*?\$\$/gu, '')
    .replace(/\$[^$\n]+\$/gu, '');
}

function normalizeAuthoringToRuntimeMarkdown(raw: string, lessonId: string): string {
  return raw
    .replace(/\(\.\.\/media\/processed\//gu, `(/course-runtime/lessons/${lessonId}/media/`)
    .replace(/\(\.\/media\//gu, `(/course-runtime/lessons/${lessonId}/media/`);
}

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await fs.readFile(filePath, 'utf8')) as T;
}

async function main() {
  const errors: string[] = [];

  const indexPath = path.join(RUNTIME_ROOT, 'handout-book-index.json');
  let bookIndex: InteractiveHandoutBookIndex;
  try {
    bookIndex = await readJson<InteractiveHandoutBookIndex>(indexPath);
  } catch (err) {
    throw new Error(`Missing or invalid handout-book-index.json: ${String(err)}`);
  }

  if (bookIndex.lessons.length !== HANDOUT_LESSON_META.length) {
    errors.push(
      `handout-book-index.json expects ${HANDOUT_LESSON_META.length} lessons, got ${bookIndex.lessons.length}`,
    );
  }

  for (const meta of HANDOUT_LESSON_META) {
    const { lessonId } = meta;
    const jsonPath = path.join(RUNTIME_LESSONS, lessonId, 'interactive-handout.json');
    const doc = await readJson<InteractiveHandoutDocument>(jsonPath).catch(() => null);
    if (!doc) {
      errors.push(`[${lessonId}] Missing runtime interactive-handout.json`);
      continue;
    }

    if (doc.sections.length === 0) {
      errors.push(`[${lessonId}] Compiled interactive-handout.json has 0 sections`);
    }

    if (doc.edition !== 'interactive') {
      continue;
    }

    const authoringPath = path.join(AUTHORING_LESSONS, lessonId, 'design', `${lessonId}-handout.md`);
    const runtimeMdPath = path.join(RUNTIME_LESSONS, lessonId, `${lessonId}-handout.md`);
    const manifestPath = path.join(RUNTIME_LESSONS, lessonId, 'interactive-manifest.json');

    const authoringRaw = await fs.readFile(authoringPath, 'utf8');
    const runtimeRaw = await fs.readFile(runtimeMdPath, 'utf8');

    if (normalizeAuthoringToRuntimeMarkdown(authoringRaw, lessonId) !== runtimeRaw) {
      errors.push(`[${lessonId}] Authoring and runtime handout markdown are out of sync`);
    }

    const proseOnly = stripFencedCodeAndMath(authoringRaw);

    if (/(^|\n)\s*[-*]?\s*(层次：|知识类型：|讲义定位：|证据单元[一二三四五])/u.test(proseOnly)) {
      errors.push(`[${lessonId}] Contains forbidden curriculum-design metadata template header`);
    }

    if (/\{width=|\{fig-pos=|<p\s+align=["']center["']/u.test(authoringRaw)) {
      errors.push(`[${lessonId}] Contains Pandoc width/fig-pos or raw <p align="center"> tag`);
    }

    const bannedJargonMatches = proseOnly.match(/(回收上一课|把边界写实|写进模型本体|可交付|补上的动作)/gu) ?? [];
    if (bannedJargonMatches.length > 0) {
      errors.push(`[${lessonId}] Contains banned workflow jargon: ${bannedJargonMatches.join(', ')}`);
    }

    const defensiveMatches = proseOnly.match(/不是[^。！？\n]{1,36}而是/gu) ?? [];
    if (defensiveMatches.length > 3) {
      errors.push(`[${lessonId}] Too many "不是……而是……" defensive loops (${defensiveMatches.length} > 3)`);
    }

    const metaNarrationMatches =
      proseOnly.match(/(上一课[^。！？\n]{0,16}|本课真正要|这一讲要回答的问题|本讲核心追问)/gu) ?? [];
    if (metaNarrationMatches.length > 2) {
      errors.push(`[${lessonId}] Too much meta-narration (${metaNarrationMatches.length} > 2)`);
    }

    const badBackticks = Array.from(proseOnly.matchAll(/`([^`\n]+)`/gu))
      .map((m) => m[1])
      .filter((tok) => /[\u4e00-\u9fa5]/u.test(tok) || /^\d+-\d+$/u.test(tok) || /^(PID|ITAE)$/u.test(tok));
    if (badBackticks.length > 0) {
      errors.push(`[${lessonId}] Prose contains banned non-code backticks: ${badBackticks.slice(0, 6).join(', ')}`);
    }

    // Check manifest stepIds binding when lesson has an interactive manifest & declares step-sync markers
    const manifest = await readJson<{ steps?: Record<string, unknown> }>(manifestPath).catch(() => null);
    const validStepIds = new Set(Object.keys(manifest?.steps ?? {}));
    const referencedSteps = new Set<string>();
    const hasStepSyncMarkers = doc.sections.some((sec) => sec.stepIds.length > 0);

    for (const sec of doc.sections) {
      if (validStepIds.size > 0 && hasStepSyncMarkers) {
        for (const sid of sec.stepIds) {
          if (!validStepIds.has(sid)) {
            errors.push(`[${lessonId}] Section "${sec.title}" binds unknown stepId "${sid}"`);
          }
          referencedSteps.add(sid);
        }
      }
      for (const blk of sec.blocks) {
        if (blk.type === 'lab' && !ALLOWED_LAB_SCENES.has(blk.scene)) {
          errors.push(`[${lessonId}] Lab "${blk.widgetId}" uses unknown scene "${blk.scene}"`);
        }
        if (blk.type === 'diagram') {
          if (!getLiveDiagramSpec(blk.diagramRef)) {
            errors.push(`[${lessonId}] Diagram "${blk.diagramRef}" has no registered LiveDiagramSpec`);
          } else {
            const pdfAssetPath = path.join(
              RUNTIME_LESSONS,
              lessonId,
              'media',
              'rendered',
              `${blk.diagramRef}.pdf`,
            );
            const stat = await fs.stat(pdfAssetPath).catch(() => null);
            if (!stat || stat.size === 0) {
              errors.push(`[${lessonId}] Missing vector PDF export for live diagram "${blk.diagramRef}" at ${pdfAssetPath}`);
            }
          }
        }
        if (blk.type === 'quickcheck') {
          if (!blk.prompt || blk.options.length < 2 || !blk.referenceAnswer) {
            errors.push(`[${lessonId}] QuickCheck "${blk.cardId}" is missing prompt, options, or answer`);
          }
        }
      }
    }

    if (validStepIds.size > 0 && hasStepSyncMarkers && referencedSteps.size === 0) {
      errors.push(`[${lessonId}] Interactive handout must bind at least one stepId`);
    }

    // Substantive interactive edition quality floor (prevents hollow "全互动精装" badges)
    const paramMatches = authoringRaw.match(/\{\{param\|/gu) ?? [];
    let derivationCount = 0;
    for (const sec of doc.sections) {
      for (const blk of sec.blocks) {
        if (blk.type === 'derivation') derivationCount += 1;
      }
    }
    if (doc.stats.labCount < 1) {
      errors.push(`[${lessonId}] Interactive edition requires at least 1 real-time lab/compare-loop block (got ${doc.stats.labCount})`);
    }
    if (paramMatches.length < 2) {
      errors.push(`[${lessonId}] Interactive edition requires at least 2 inline {{param|...}} triggers (got ${paramMatches.length})`);
    }
    if (derivationCount < 1) {
      errors.push(`[${lessonId}] Interactive edition requires at least 1 :::derivation block (got ${derivationCount})`);
    }
    if (doc.stats.tipCount < 3) {
      errors.push(`[${lessonId}] Interactive edition requires at least 3 inline {{tip|...}} glossary tooltips (got ${doc.stats.tipCount})`);
    }
    if (doc.stats.quickCheckCount < 2) {
      errors.push(`[${lessonId}] Interactive edition requires at least 2 :::quickcheck blocks (got ${doc.stats.quickCheckCount})`);
    }
    if (doc.stats.deepDiveCount < 1) {
      errors.push(`[${lessonId}] Interactive edition requires at least 1 :::deepdive block (got ${doc.stats.deepDiveCount})`);
    }
  }

  const gateResult = await validateAllHandoutPublishingGates({
    rootDir: ROOT,
    checkPdf: true,
  });
  errors.push(...gateResult.errors);

  if (errors.length > 0) {
    console.error('Interactive handout validation failed:\n' + errors.map((e) => ` - ${e}`).join('\n'));
    process.exit(1);
  }

  console.log(
    `Interactive handout validation passed (${bookIndex.totalLessons} lessons, ${bookIndex.interactiveCount} interactive edition, publishing gate checked ${gateResult.checkedLessons} lessons).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
