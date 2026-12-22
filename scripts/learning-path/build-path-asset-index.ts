import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import type {
  InlineQuickCheckItem,
  PathAssetEntry,
  PathAssetIndex,
  PedagogicalBackboneGraph,
  ReferenceAidItem,
} from '../../src/features/learning-path-v2/types';
import { HANDOUT_LESSON_META } from '../../src/lib/interactive-handout/volumes';

const REPO_ROOT = path.resolve(__dirname, '../..');
const ACTIVE_HANDOUT_LESSON_IDS = new Set(HANDOUT_LESSON_META.map((item) => item.lessonId));
const RUNTIME_DIR = path.join(REPO_ROOT, 'course-content/runtime');
const PBG_PATH = path.join(RUNTIME_DIR, 'learning-path/pedagogical-backbone-graph.v1.json');
const BINDINGS_PATH = path.join(
  REPO_ROOT,
  'course-content/authoring/learning-path/resource-semantic-bindings.v1.json',
);
const INDEX_OUT_PATH = path.join(RUNTIME_DIR, 'learning-path/asset-index.v2.json');

interface HandoutBlock {
  id: string;
  type: string;
  cardId?: string;
  title?: string;
  prompt?: string;
  options?: Array<{ value: string; label: string }>;
  referenceAnswer?: string;
  explanation?: string;
}

interface HandoutSection {
  anchorId: string;
  title: string;
  blocks?: HandoutBlock[];
}

interface RawHandoutDoc {
  lessonId: string;
  volumeId?: string;
  title: string;
  estimatedMinutes?: number;
  sections: HandoutSection[];
}

interface RawCourseManifest {
  lesson_id: string;
  course_title: string;
  course_route_segment: string;
  steps?: Array<{ id?: string; title?: string }>;
}

interface ResourceSemanticBindingsConfig {
  schemaVersion: string;
  interactiveCourseOverrides: Record<string, string[]>;
  interactiveTools: Array<{
    id: string;
    kind: 'interactive_tool' | 'adaptive_quiz';
    title: string;
    subtitle?: string;
    href: string;
    estimatedMinutes: number;
    skillUnitIds: string[];
  }>;
  handoutSectionOverrides: Record<string, string[]>;
}

function cleanReadableMathTitle(raw: string): string {
  return raw
    .replace(/\$\\mathcal\{([A-Za-z]+)\}\$/g, '$1')
    .replace(/\$s\s*=\s*j\\omega\$/g, 's = jω')
    .replace(/\$\\Delta_k\$/g, 'Δ_k')
    .replace(/\$K_\{?\\text\{cr\}\}?\s*=\s*([0-9.]+)\$/g, 'K_cr = $1')
    .replace(/\$([A-Za-z0-9_]+)\$/g, '$1')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\\omega/g, 'ω')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .trim();
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

export function assertValidSkillUnitBindings(
  resourceId: string,
  skillUnitIds: string[] | undefined,
  validSkillIds: Set<string>,
): string[] {
  if (!skillUnitIds || skillUnitIds.length === 0) {
    throw new Error(
      `Semantic binding gate failed: resource "${resourceId}" has no PBG skillUnitIds. Bind it before publishing.`,
    );
  }
  const invalid = skillUnitIds.filter((id) => !validSkillIds.has(id));
  if (invalid.length > 0) {
    throw new Error(
      `Semantic binding gate failed: resource "${resourceId}" references unknown PBG skillUnitIds: ${invalid.join(', ')}`,
    );
  }
  return [...new Set(skillUnitIds)];
}

function collectReferenceAids(
  pbg: PedagogicalBackboneGraph,
): Record<string, ReferenceAidItem[]> {
  const bySkill: Record<string, ReferenceAidItem[]> = {};
  for (const unit of pbg.skillUnits) {
    bySkill[unit.id] = [];
  }

  const seenPerSkill = new Map<string, Set<string>>();
  const pushAid = (skillUnitId: string, aid: ReferenceAidItem) => {
    const bucket = bySkill[skillUnitId];
    if (!bucket) return;
    let seen = seenPerSkill.get(skillUnitId);
    if (!seen) {
      seen = new Set<string>();
      seenPerSkill.set(skillUnitId, seen);
    }
    if (seen.has(aid.id) || bucket.length >= 16) return;
    seen.add(aid.id);
    bucket.push(aid);
  };

  const projCurrent = readJson<{ projectionId: string }>(
    path.join(RUNTIME_DIR, 'knowledge/projection/current.json'),
  );
  const projDir = path.join(
    RUNTIME_DIR,
    'knowledge/projection/releases',
    projCurrent.projectionId,
  );
  const cardsIndex = readJson<{
    cards: Array<{ cardId: string; resourceId: string; canonicalId: string; title: string }>;
  }>(path.join(projDir, 'cards-index.json')).cards;

  for (const card of cardsIndex) {
    const skillUnitId = pbg.actkgFolding[card.canonicalId];
    if (!skillUnitId) continue;
    pushAid(skillUnitId, {
      id: `card:${card.canonicalId}`,
      kind: 'knowledge_card',
      title: card.title,
      canonicalId: card.canonicalId,
      href: `/knowledge?node=${encodeURIComponent(card.canonicalId)}`,
    });
  }

  const resMeta = new Map<string, { title: string; resourceType: string }>();
  const resourcesRaw = fs.readFileSync(path.join(projDir, 'resources.jsonl'), 'utf8');
  for (const line of resourcesRaw.split('\n')) {
    if (!line.trim()) continue;
    const item = JSON.parse(line) as { resourceId: string; resourceType: string; title?: string };
    if (item.resourceType === 'infographic' || item.resourceType === 'textbook-section') {
      resMeta.set(item.resourceId, {
        title: item.title ?? item.resourceId,
        resourceType: item.resourceType,
      });
    }
  }

  const bindingsRaw = fs.readFileSync(path.join(projDir, 'bindings.jsonl'), 'utf8');
  for (const line of bindingsRaw.split('\n')) {
    if (!line.trim()) continue;
    const binding = JSON.parse(line) as { resourceId: string; canonicalId: string };
    const meta = resMeta.get(binding.resourceId);
    if (!meta) continue;
    const skillUnitId = pbg.actkgFolding[binding.canonicalId];
    if (!skillUnitId) continue;
    const kind =
      meta.resourceType === 'infographic' ? 'infographic' : 'textbook_section';
    const cleanTitle =
      kind === 'textbook_section' && meta.title.startsWith('cts:')
        ? '关联教材拓展章节'
        : meta.title;
    pushAid(skillUnitId, {
      id: `${kind}:${binding.resourceId}`,
      kind,
      title: cleanTitle,
      canonicalId: binding.canonicalId,
      href: `/learning-resources/${encodeURIComponent(binding.resourceId)}`,
    });
  }

  return bySkill;
}

export function compileAndValidatePathAssetIndex(options?: {
  write?: boolean;
  validateOnly?: boolean;
  extraAssets?: PathAssetEntry[];
}): PathAssetIndex {
  const write = options?.write ?? false;
  const validateOnly = options?.validateOnly ?? false;
  const pbgRaw = fs.readFileSync(PBG_PATH, 'utf8');
  const pbg = JSON.parse(pbgRaw) as PedagogicalBackboneGraph;
  const pbgHash = crypto.createHash('sha256').update(pbgRaw).digest('hex').slice(0, 16);
  const bindings = readJson<ResourceSemanticBindingsConfig>(BINDINGS_PATH);
  const validSkillIds = new Set(pbg.skillUnits.map((unit) => unit.id));

  // Reverse lookup from lesson#anchor -> skillUnitIds
  const anchorToSkillIds = new Map<string, string[]>();
  const lessonToSkillIds = new Map<string, string[]>();
  for (const unit of pbg.skillUnits) {
    for (const anchor of unit.sectionAnchors) {
      const list = anchorToSkillIds.get(anchor) ?? [];
      list.push(unit.id);
      anchorToSkillIds.set(anchor, list);
    }
    for (const lessonId of unit.lessonIds) {
      const list = lessonToSkillIds.get(lessonId) ?? [];
      list.push(unit.id);
      lessonToSkillIds.set(lessonId, list);
    }
  }

  const assets: PathAssetEntry[] = [];
  const lessonsDir = path.join(RUNTIME_DIR, 'lessons');
  const lessonDirs = fs.readdirSync(lessonsDir).sort();

  let handoutSectionsCount = 0;
  let interactiveCoursesCount = 0;

  for (const dirName of lessonDirs) {
    const handoutPath = path.join(lessonsDir, dirName, 'interactive-handout.json');
    if (ACTIVE_HANDOUT_LESSON_IDS.has(dirName) && fs.existsSync(handoutPath)) {
      const doc = readJson<RawHandoutDoc>(handoutPath);
      const sectionTotal = Math.max(1, doc.sections.length);
      const perSectionMin = Math.max(
        4,
        Math.round((doc.estimatedMinutes ?? 20) / sectionTotal),
      );
      for (const section of doc.sections) {
        const key = `${doc.lessonId}#${section.anchorId}`;
        const boundIds = assertValidSkillUnitBindings(
          `handout:${key}`,
          bindings.handoutSectionOverrides[key] ?? anchorToSkillIds.get(key),
          validSkillIds,
        );
        const blocks = section.blocks ?? [];
        const hasLab = blocks.some((block) => block.type === 'lab');
        const hasDerivation = blocks.some((block) => block.type === 'derivation');
        const quickChecks: InlineQuickCheckItem[] = blocks
          .filter((block) => block.type === 'quickcheck' && block.prompt && block.options?.length)
          .map((block) => ({
            id: block.cardId ?? block.id,
            prompt: block.prompt!,
            options: (block.options ?? []).map((opt) => ({
              id: opt.value,
              label: opt.value,
              text: opt.label,
            })),
            correctOptionId: block.referenceAnswer ?? block.options![0]?.value ?? 'A',
            explanation: block.explanation,
          }));

        assets.push({
          id: `handout:${key}`,
          kind: 'handout_section',
          title: cleanReadableMathTitle(`${doc.lessonId} · ${section.title}`),
          subtitle: cleanReadableMathTitle(doc.title),
          href: `/interactive-learning/handouts/${doc.lessonId}#${section.anchorId}`,
          estimatedMinutes: perSectionMin + (hasLab ? 4 : 0),
          skillUnitIds: boundIds,
          volumeId: doc.volumeId,
          lessonId: doc.lessonId,
          sectionAnchor: section.anchorId,
          hasLab,
          hasDerivation,
          quickChecks: quickChecks.length > 0 ? quickChecks : undefined,
        });
        handoutSectionsCount += 1;
      }
    }

    const coursePath = path.join(lessonsDir, dirName, 'interactive-manifest.json');
    if (fs.existsSync(coursePath)) {
      const manifest = readJson<RawCourseManifest>(coursePath);
      if (
        !ACTIVE_HANDOUT_LESSON_IDS.has(dirName) &&
        !bindings.interactiveCourseOverrides[manifest.course_route_segment]
      ) {
        continue;
      }
      const courseSkillIds = assertValidSkillUnitBindings(
        `course:${manifest.course_route_segment}`,
        bindings.interactiveCourseOverrides[manifest.course_route_segment] ??
          lessonToSkillIds.get(manifest.lesson_id),
        validSkillIds,
      );
      assets.push({
        id: `course:${manifest.course_route_segment}`,
        kind: 'interactive_course',
        title: `互动课程 · ${manifest.course_title}`,
        subtitle: `BOPPPS ${manifest.steps?.length ?? 12} 步课堂探险`,
        href: `/interactive-learning/courses/${manifest.course_route_segment}`,
        estimatedMinutes: 25,
        skillUnitIds: courseSkillIds,
        lessonId: manifest.lesson_id,
      });
      interactiveCoursesCount += 1;
    }
  }

  for (const step of pbg.vesselSteps) {
    const track = pbg.vesselTracks.find((t) => t.vesselKey === step.vesselKey)!;
    const boundIds = assertValidSkillUnitBindings(step.id, step.skillUnitIds, validSkillIds);
    assets.push({
      id: step.id,
      kind: 'simulation_step',
      title: `${track.shortTitle} Step ${step.sequence} · ${step.title}`,
      subtitle: `${step.stageTitle} · ${step.condition}`,
      href: `${track.routeHref}?step=${step.sequence}`,
      estimatedMinutes: step.estimatedMinutes,
      skillUnitIds: boundIds,
      vesselKey: step.vesselKey,
      experimentId: step.experimentId,
      stepSequence: step.sequence,
      stepKey: step.stepKey,
      vesselTier: track.tier,
      stageId: step.stageId,
      stageTitle: step.stageTitle,
      volumeId: step.recommendedVolumes[0],
      interactionHint: step.interaction,
      evidenceHint: step.evidence,
    });
  }

  for (const tool of bindings.interactiveTools) {
    const boundIds = assertValidSkillUnitBindings(tool.id, tool.skillUnitIds, validSkillIds);
    assets.push({
      id: tool.id,
      kind: tool.kind,
      title: tool.title,
      subtitle: tool.subtitle,
      href: tool.href,
      estimatedMinutes: tool.estimatedMinutes,
      skillUnitIds: boundIds,
    });
  }

  for (const extra of options?.extraAssets ?? []) {
    assertValidSkillUnitBindings(extra.id, extra.skillUnitIds, validSkillIds);
    assets.push(extra);
  }

  const referenceAidsBySkillUnit = collectReferenceAids(pbg);
  const referenceAidLinks = Object.values(referenceAidsBySkillUnit).reduce(
    (sum, items) => sum + items.length,
    0,
  );

  const compiled: PathAssetIndex = validateOnly
    ? readJson<PathAssetIndex>(INDEX_OUT_PATH)
    : {
        schemaVersion: 'path-asset-index.v2',
        generatedAt: new Date().toISOString(),
        pbgHash,
        stats: {
          handoutSections: handoutSectionsCount,
          interactiveCourses: interactiveCoursesCount,
          simulationSteps: pbg.vesselSteps.length,
          interactiveTools: bindings.interactiveTools.length,
          referenceAidLinks,
        },
        volumes: pbg.volumes,
        vesselTracks: pbg.vesselTracks,
        skillUnits: pbg.skillUnits,
        assets,
        referenceAidsBySkillUnit,
      };

  // Validate compiled/loaded asset index strictly
  if (compiled.schemaVersion !== 'path-asset-index.v2') {
    throw new Error(`Invalid asset index schemaVersion: ${compiled.schemaVersion}`);
  }
  if (compiled.pbgHash !== pbgHash) {
    throw new Error(
      `Stale path asset index: pbgHash=${compiled.pbgHash} does not match current PBG (${pbgHash}). Run path-index:build.`,
    );
  }
  for (const asset of compiled.assets) {
    assertValidSkillUnitBindings(asset.id, asset.skillUnitIds, validSkillIds);
  }

  if (write && !validateOnly) {
    fs.mkdirSync(path.dirname(INDEX_OUT_PATH), { recursive: true });
    fs.writeFileSync(INDEX_OUT_PATH, JSON.stringify(compiled, null, 2) + '\n', 'utf8');
  }

  return compiled;
}

if (require.main === module) {
  const validateOnly = process.argv.includes('--validate');
  const index = compileAndValidatePathAssetIndex({
    write: !validateOnly,
    validateOnly,
  });
  console.log(
    JSON.stringify(
      {
        schemaVersion: index.schemaVersion,
        pbgHash: index.pbgHash,
        totalAssets: index.assets.length,
        stats: index.stats,
      },
      null,
      2,
    ),
  );
}
