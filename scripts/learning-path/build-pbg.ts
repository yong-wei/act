import fs from 'node:fs';
import path from 'node:path';

import type {
  PedagogicalBackboneGraph,
  PbgEdge,
  PbgSkillUnit,
  PbgVesselStepNode,
  VesselKey,
} from '../../src/features/learning-path-v2/types';
import { HANDOUT_LESSON_META } from '../../src/lib/interactive-handout/volumes';
import {
  ALL_SKILL_UNIT_DEFS,
  CROSS_UNIT_EDGES,
  PBG_VOLUMES,
  type RawSkillUnitDef,
} from './pbg-skill-definitions';
import {
  PBG_VESSEL_TRACKS,
  resolveVesselStepSkillUnits,
} from './pbg-vessel-definitions';

const REPO_ROOT = path.resolve(__dirname, '../..');
const ACTIVE_HANDOUT_LESSON_IDS = new Set(HANDOUT_LESSON_META.map((item) => item.lessonId));
const RUNTIME_DIR = path.join(REPO_ROOT, 'course-content/runtime');
const AUTHORING_OUT = path.join(
  REPO_ROOT,
  'course-content/authoring/learning-path/pedagogical-backbone-graph.v1.json',
);
const RUNTIME_OUT = path.join(
  RUNTIME_DIR,
  'learning-path/pedagogical-backbone-graph.v1.json',
);

interface RawHandout {
  lessonId: string;
  sections: Array<{ anchorId: string; title: string }>;
}

interface RawVesselCatalogStep {
  sequence: number;
  title: string;
  condition: string;
  interaction: string;
  evidence: string;
}

interface CoreNodeItem {
  canonicalId: string;
  moduleId?: string | null;
  rationale?: string;
}

interface CardIndexItem {
  canonicalId: string;
  title: string;
}

interface CatalogMembership {
  canonicalId: string;
  preferredDomainId?: string;
  domainIds?: string[];
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function resolveSectionSkillUnit(
  lessonId: string,
  anchorId: string,
  title: string,
): string {
  const candidates = ALL_SKILL_UNIT_DEFS.filter((unit) => unit.lessonIds.includes(lessonId));
  const combinedText = `${anchorId} ${title}`;
  for (const candidate of candidates) {
    if (
      !candidate.isLessonDefault &&
      candidate.sectionMatchers?.some((regex) => regex.test(combinedText))
    ) {
      return candidate.id;
    }
  }
  const matchedExplicit = candidates.find(
    (candidate) =>
      candidate.isLessonDefault &&
      candidate.sectionMatchers?.some((regex) => regex.test(combinedText)),
  );
  if (matchedExplicit) return matchedExplicit.id;
  const fallback = candidates.find((candidate) => candidate.isLessonDefault) ?? candidates[0];
  if (!fallback) {
    throw new Error(`No skill unit candidate found for lesson ${lessonId}`);
  }
  return fallback.id;
}

function buildActkgFolding(skillUnits: PbgSkillUnit[]): {
  actkgFolding: Record<string, string>;
  coreProjectedCoveredCount: number;
  coreProjectedTotalCount: number;
} {
  const manifest = readJson<{ nodes: Array<{ canonicalId: string }> }>(
    path.join(RUNTIME_DIR, 'knowledge/authority-learning-content-manifest.json'),
  );
  const projectionCurrent = readJson<{ projectionId: string }>(
    path.join(RUNTIME_DIR, 'knowledge/projection/current.json'),
  );
  const projDir = path.join(
    RUNTIME_DIR,
    'knowledge/projection/releases',
    projectionCurrent.projectionId,
  );
  const coreNodes = readJson<{ nodes: CoreNodeItem[] }>(path.join(projDir, 'core-nodes.json')).nodes;
  const cardsIndex = readJson<{ cards: CardIndexItem[] }>(path.join(projDir, 'cards-index.json')).cards;
  const domainCatalog = readJson<{ memberships: CatalogMembership[] }>(
    path.join(RUNTIME_DIR, 'knowledge/authority-domain-catalog/catalog.json'),
  );

  const titleByCanonical = new Map<string, string>();
  for (const card of cardsIndex) {
    if (card.canonicalId && card.title) {
      titleByCanonical.set(card.canonicalId, card.title);
    }
  }
  const coreMetaByCanonical = new Map<string, CoreNodeItem>();
  for (const node of coreNodes) {
    coreMetaByCanonical.set(node.canonicalId, node);
  }
  const domainByCanonical = new Map<string, CatalogMembership>();
  for (const membership of domainCatalog.memberships) {
    domainByCanonical.set(membership.canonicalId, membership);
  }

  const moduleDefaults: Record<string, string> = {
    'module-1': 'su-1-2-modeling-poles',
    'module-2': 'su-2-1-laplace-blocks',
    'module-3': 'su-3-5-lhp-zero-pd-lead',
    'module-4': 'su-4-3-composite-architecture-antiwindup',
    'module-5': 'su-5-1-linear-boundary-nonlinearities',
  };

  const domainDefaults: Record<string, string> = {
    'system-modeling': 'su-2-1-laplace-blocks',
    'time-domain-analysis': 'su-2-2-time-domain-metrics',
    'stability-analysis': 'su-3-2-routh-criterion',
    'root-locus': 'su-3-3-rl-conditions-rules',
    'frequency-domain-analysis': 'su-2-3-freq-bode-basics',
    'classical-control-design': 'su-3-9-compensation-selection',
    'discrete-time-control-analysis': 'su-4-7-hifi-identification-robust-loop',
    'discrete-time-control-design': 'su-4-7-discrete-implementation-validation',
    'robustness-sensitivity-analysis': 'su-3-8-nyquist-bode-stability',
    'optimal-control-foundations-and-linear-quadratic-design': 'su-4-4-multiobjective-pareto',
    'robust-control-analysis-and-design': 'su-4-6-scenario-transfer-structure-encoding',
    'state-space-control-analysis-and-design': 'su-ext-state-space-mimo-dp',
    'nonlinear-system-analysis': 'su-5-1-linear-boundary-nonlinearities',
    'lyapunov-stability': 'su-5-2-phase-plane-lyapunov-df',
    'nonlinear-control-design': 'su-5-5-policy-learning-safety',
  };

  const keywordRules: Array<{ regex: RegExp; skillUnitId: string }> = [
    { regex: /梅森|信号流|前向通路|回路增益|余子式|方框图|结构图/, skillUnitId: 'su-2-1-block-mason' },
    { regex: /劳斯|赫尔维茨|特殊情况|全零行|辅助方程/, skillUnitId: 'su-3-2-routh-criterion' },
    { regex: /出射角|入射角|根之和/, skillUnitId: 'su-3-3-rl-angles-root-sum' },
    { regex: /广义根轨迹|零度根轨迹/, skillUnitId: 'su-3-4-generalized-rl' },
    { regex: /根轨迹|渐近线|分离点|会合点/, skillUnitId: 'su-3-3-rl-conditions-rules' },
    { regex: /右半平面零点|非最小相位|逆响应/, skillUnitId: 'su-3-5-nonminimum-phase-rhp' },
    { regex: /测速反馈|微分作用|pd|超前校正/i, skillUnitId: 'su-3-5-lhp-zero-pd-lead' },
    { regex: /稳态误差|终值定理|静态误差|型别|0型|i型|ii型/i, skillUnitId: 'su-3-7-system-type-steady-error' },
    { regex: /滞后校正|pi控制|积分校正/i, skillUnitId: 'su-3-7-pi-lag-compensation' },
    { regex: /相角裕度|相位裕度|幅值裕度|增益裕度|谐振峰值|穿越频率/, skillUnitId: 'su-2-4-freq-margins-entry' },
    { regex: /nyquist|幅相|乃奎斯特|辐角原理|幅角原理/i, skillUnitId: 'su-3-8-nyquist-bode-stability' },
    { regex: /bode|伯德|对数幅频|转折频率|频域/i, skillUnitId: 'su-2-3-freq-bode-basics' },
    { regex: /主导极点|附加极点|低阶近似/, skillUnitId: 'su-3-1-dominant-pole-approx' },
    { regex: /超调|阻尼比|固有频率|自然频率|调节时间|上升时间|峰值时间|二阶/, skillUnitId: 'su-2-2-time-domain-metrics' },
    { regex: /拉普拉斯|拉氏|传递函数|典型环节|脉冲响应/, skillUnitId: 'su-2-1-laplace-blocks' },
    { regex: /抗饱和|反算|前馈|二自由度|给定滤波/, skillUnitId: 'su-4-3-composite-architecture-antiwindup' },
    { regex: /pareto|多目标|目标函数|iae|itae|ise/i, skillUnitId: 'su-4-4-multiobjective-pareto' },
    { regex: /约束优化|罚函数|可行域/, skillUnitId: 'su-4-5-constrained-optimization' },
    { regex: /z变换|采样|保持器|离散|tustin|双线性/i, skillUnitId: 'su-4-7-discrete-implementation-validation' },
    { regex: /灵敏度|鲁棒|干扰抑制/, skillUnitId: 'su-4-7-hifi-identification-robust-loop' },
    { regex: /状态空间|能控|能观|观测器|状态反馈|极点配置|解耦/, skillUnitId: 'su-ext-state-space-mimo-dp' },
    { regex: /相平面|极限环|描述函数|平衡点|李雅普诺夫|雅可比/, skillUnitId: 'su-5-2-phase-plane-lyapunov-df' },
    { regex: /饱和|死区|滞回|非线性/, skillUnitId: 'su-5-1-linear-boundary-nonlinearities' },
    { regex: /预测控制|mpc|数据驱动|lqr/i, skillUnitId: 'su-5-4-mpc-data-driven' },
    { regex: /强化学习|策略学习|安全外壳/, skillUnitId: 'su-5-5-policy-learning-safety' },
    { regex: /辨识|模型拟合|rmse/i, skillUnitId: 'su-core-vessel-channel-id' },
    { regex: /带宽|滤波|高频噪声/, skillUnitId: 'su-2-3-filtering-tradeoff' },
  ];

  const validSkillIds = new Set(skillUnits.map((unit) => unit.id));
  const actkgFolding: Record<string, string> = {};

  const allCanonicalIds = new Set<string>();
  for (const node of manifest.nodes) allCanonicalIds.add(node.canonicalId);
  for (const node of coreNodes) allCanonicalIds.add(node.canonicalId);
  for (const card of cardsIndex) allCanonicalIds.add(card.canonicalId);

  for (const canonicalId of [...allCanonicalIds].sort()) {
    const cardTitle = titleByCanonical.get(canonicalId) ?? '';
    const coreNode = coreMetaByCanonical.get(canonicalId);
    const membership = domainByCanonical.get(canonicalId);
    const text = `${cardTitle} ${coreNode?.rationale ?? ''}`.trim();

    let resolved: string | undefined;
    for (const rule of keywordRules) {
      if (rule.regex.test(text) && validSkillIds.has(rule.skillUnitId)) {
        resolved = rule.skillUnitId;
        break;
      }
    }
    if (!resolved && membership?.preferredDomainId) {
      resolved = domainDefaults[membership.preferredDomainId];
    }
    if (!resolved && membership?.domainIds?.[0]) {
      resolved = domainDefaults[membership.domainIds[0]];
    }
    if (!resolved && coreNode?.moduleId) {
      resolved = moduleDefaults[coreNode.moduleId];
    }
    if (!resolved || !validSkillIds.has(resolved)) {
      resolved = 'su-1-1-feedback-panorama';
    }
    actkgFolding[canonicalId] = resolved;
  }

  const coreProjectedCoveredCount = coreNodes.filter(
    (node) => typeof actkgFolding[node.canonicalId] === 'string' && validSkillIds.has(actkgFolding[node.canonicalId]),
  ).length;

  return {
    actkgFolding,
    coreProjectedCoveredCount,
    coreProjectedTotalCount: coreNodes.length,
  };
}

export function buildAndValidatePbg(options?: { write?: boolean; validateOnly?: boolean }): PedagogicalBackboneGraph {
  const writeFiles = options?.write ?? false;
  const validateOnly = options?.validateOnly ?? false;

  const lessonDir = path.join(RUNTIME_DIR, 'lessons');
  const lessonIds = fs
    .readdirSync(lessonDir)
    .filter(
      (entry) =>
        ACTIVE_HANDOUT_LESSON_IDS.has(entry) &&
        fs.existsSync(path.join(lessonDir, entry, 'interactive-handout.json')),
    )
    .sort();

  const anchorsBySkill = new Map<string, string[]>();
  for (const def of ALL_SKILL_UNIT_DEFS) {
    anchorsBySkill.set(def.id, []);
  }

  let totalHandoutSections = 0;
  for (const lessonId of lessonIds) {
    const handout = readJson<RawHandout>(path.join(lessonDir, lessonId, 'interactive-handout.json'));
    for (const section of handout.sections) {
      totalHandoutSections += 1;
      const skillId = resolveSectionSkillUnit(handout.lessonId, section.anchorId, section.title);
      const bucket = anchorsBySkill.get(skillId)!;
      bucket.push(`${handout.lessonId}#${section.anchorId}`);
    }
  }

  const skillUnits: PbgSkillUnit[] = ALL_SKILL_UNIT_DEFS.map((def) => {
    const {
      prerequisites: _p,
      deepens: _d,
      remediatesFrom: _r,
      sectionMatchers: _s,
      isLessonDefault: _l,
      ...rest
    } = def;
    return {
      ...rest,
      sectionAnchors: anchorsBySkill.get(def.id) ?? [],
    };
  });

  const vesselSteps: PbgVesselStepNode[] = [];
  for (const track of PBG_VESSEL_TRACKS) {
    const catalog = readJson<{ steps: RawVesselCatalogStep[] }>(
      path.join(REPO_ROOT, `src/resources/simulations/experiments/catalog/${track.vesselKey}.json`),
    );
    for (const rawStep of catalog.steps) {
      const stage =
        track.stages.find(
          (candidate) =>
            rawStep.sequence >= candidate.stepRange[0] && rawStep.sequence <= candidate.stepRange[1],
        ) ?? track.stages[0];
      const stepKey = `step-${String(rawStep.sequence).padStart(2, '0')}`;
      const nodeId = `sim:${track.vesselKey}:${stepKey}`;
      const prerequisiteStepIds: string[] = [];
      if (rawStep.sequence > 1) {
        prerequisiteStepIds.push(
          `sim:${track.vesselKey}:step-${String(rawStep.sequence - 1).padStart(2, '0')}`,
        );
      }
      vesselSteps.push({
        id: nodeId,
        vesselKey: track.vesselKey,
        experimentId: track.experimentId,
        sequence: rawStep.sequence,
        stepKey,
        title: rawStep.title,
        stageId: stage.stageId,
        stageTitle: stage.title,
        condition: rawStep.condition,
        interaction: rawStep.interaction,
        evidence: rawStep.evidence,
        skillUnitIds: resolveVesselStepSkillUnits(track.vesselKey as VesselKey, rawStep.sequence),
        prerequisiteStepIds,
        recommendedVolumes: stage.recommendedVolumes,
        estimatedMinutes: rawStep.sequence === 20 ? 15 : 8,
      });
    }
  }

  const edges: PbgEdge[] = [];
  const edgeKeys = new Set<string>();
  const addEdge = (edge: PbgEdge) => {
    const key = `${edge.from}|${edge.to}|${edge.type}`;
    if (!edgeKeys.has(key)) {
      edgeKeys.add(key);
      edges.push(edge);
    }
  };

  for (const def of ALL_SKILL_UNIT_DEFS) {
    for (const prereq of def.prerequisites ?? []) {
      addEdge({ from: prereq, to: def.id, type: 'PREREQUISITE', reason: `先修基础 ${prereq} 支撑 ${def.id}` });
    }
  }
  for (const step of vesselSteps) {
    for (const prevStepId of step.prerequisiteStepIds) {
      addEdge({ from: prevStepId, to: step.id, type: 'PREREQUISITE', reason: `${step.vesselKey} 步进先修约束` });
    }
    for (const unitId of step.skillUnitIds) {
      addEdge({ from: unitId, to: step.id, type: 'APPLIES_IN', reason: `能力单元迁移至船舶仿真 ${step.stepKey}` });
    }
  }
  for (const extra of CROSS_UNIT_EDGES) {
    addEdge(extra);
  }

  const { actkgFolding, coreProjectedCoveredCount, coreProjectedTotalCount } = buildActkgFolding(skillUnits);
  const uniqueTargets = new Set(Object.values(actkgFolding)).size;

  const pbg: PedagogicalBackboneGraph = validateOnly
    ? readJson<PedagogicalBackboneGraph>(RUNTIME_OUT)
    : {
        schemaVersion: 'pbg.v1',
        generatedAt: new Date().toISOString(),
        volumes: PBG_VOLUMES,
        skillUnits,
        vesselTracks: PBG_VESSEL_TRACKS,
        vesselSteps,
        edges,
        actkgFolding,
        foldingSummary: {
          totalMappedCanonicalIds: Object.keys(actkgFolding).length,
          coreProjectedCoveredCount,
          coreProjectedTotalCount,
          uniqueTargetSkillUnits: uniqueTargets,
        },
      };

  validatePbgInvariants(pbg, lessonIds.length, totalHandoutSections);

  if (writeFiles && !validateOnly) {
    fs.mkdirSync(path.dirname(AUTHORING_OUT), { recursive: true });
    fs.mkdirSync(path.dirname(RUNTIME_OUT), { recursive: true });
    const serialized = JSON.stringify(pbg, null, 2) + '\n';
    fs.writeFileSync(AUTHORING_OUT, serialized, 'utf8');
    fs.writeFileSync(RUNTIME_OUT, serialized, 'utf8');
  }

  return pbg;
}

export function validatePbgInvariants(
  pbg: PedagogicalBackboneGraph,
  expectedLessonCount: number,
  expectedSectionCount: number,
): void {
  if (pbg.skillUnits.length < 60 || pbg.skillUnits.length > 90) {
    throw new Error(`PBG skillUnits count must be 60..90, got ${pbg.skillUnits.length}`);
  }
  if (pbg.vesselTracks.length !== 7 || pbg.vesselSteps.length !== 140) {
    throw new Error(
      `Expected 7 vessel tracks and 140 atomic steps, got ${pbg.vesselTracks.length} / ${pbg.vesselSteps.length}`,
    );
  }
  const coreTracks = pbg.vesselTracks.filter((track) => track.tier === 'core');
  const extTracks = pbg.vesselTracks.filter((track) => track.tier === 'extended');
  if (coreTracks.length !== 4 || extTracks.length !== 3) {
    throw new Error(`Expected 4 core & 3 extended tracks, got ${coreTracks.length} / ${extTracks.length}`);
  }

  const allNodeIds = new Set<string>([
    ...pbg.skillUnits.map((unit) => unit.id),
    ...pbg.vesselSteps.map((step) => step.id),
  ]);
  const skillIdSet = new Set(pbg.skillUnits.map((unit) => unit.id));

  // Degree & cycle check
  const degree = new Map<string, number>();
  const prereqAdj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  for (const id of allNodeIds) {
    degree.set(id, 0);
    prereqAdj.set(id, []);
    inDegree.set(id, 0);
  }

  for (const edge of pbg.edges) {
    if (!allNodeIds.has(edge.from) || !allNodeIds.has(edge.to)) {
      throw new Error(`Dangling PBG edge: ${edge.from} -> ${edge.to}`);
    }
    degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1);
    degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1);
    if (edge.type === 'PREREQUISITE') {
      prereqAdj.get(edge.from)!.push(edge.to);
      inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
    }
  }

  // Topological sort on PREREQUISITE subgraph
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  let visited = 0;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    visited += 1;
    for (const next of prereqAdj.get(cur) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }
  if (visited !== allNodeIds.size) {
    throw new Error(`Cycle detected in PBG PREREQUISITE graph (visited ${visited} / ${allNodeIds.size})`);
  }

  // Zero isolated core capability units
  const isolatedCore = pbg.skillUnits.filter(
    (unit) => unit.coreTier === 'core' && (degree.get(unit.id) ?? 0) === 0,
  );
  if (isolatedCore.length > 0) {
    throw new Error(`Isolated core skill units detected: ${isolatedCore.map((u) => u.id).join(', ')}`);
  }

  // 100% handout lesson & section coverage
  const coveredLessons = new Set<string>();
  const coveredSections = new Set<string>();
  for (const unit of pbg.skillUnits) {
    for (const l of unit.lessonIds) coveredLessons.add(l);
    for (const s of unit.sectionAnchors) coveredSections.add(s);
  }
  if (coveredLessons.size !== expectedLessonCount) {
    throw new Error(`Expected ${expectedLessonCount} covered lessons, got ${coveredLessons.size}`);
  }
  if (coveredSections.size !== expectedSectionCount) {
    throw new Error(`Expected ${expectedSectionCount} covered sections, got ${coveredSections.size}`);
  }

  // Vessel steps reference valid skill units
  for (const step of pbg.vesselSteps) {
    if (step.skillUnitIds.length === 0 || step.skillUnitIds.some((id) => !skillIdSet.has(id))) {
      throw new Error(`Invalid skillUnitIds on vessel step ${step.id}`);
    }
  }

  // Folding checks
  for (const [canonicalId, targetId] of Object.entries(pbg.actkgFolding)) {
    if (!skillIdSet.has(targetId)) {
      throw new Error(`actkgFolding target ${targetId} for ${canonicalId} is not in PBG skillUnits`);
    }
  }
  if (pbg.foldingSummary.coreProjectedCoveredCount !== pbg.foldingSummary.coreProjectedTotalCount) {
    throw new Error(
      `Core ActKG projected coverage incomplete: ${pbg.foldingSummary.coreProjectedCoveredCount}/${pbg.foldingSummary.coreProjectedTotalCount}`,
    );
  }
}

if (require.main === module) {
  const validateOnly = process.argv.includes('--validate');
  const pbg = buildAndValidatePbg({ write: !validateOnly, validateOnly });
  console.log(
    JSON.stringify(
      {
        schemaVersion: pbg.schemaVersion,
        skillUnits: pbg.skillUnits.length,
        coreSkillUnits: pbg.skillUnits.filter((u) => u.coreTier === 'core').length,
        extendedSkillUnits: pbg.skillUnits.filter((u) => u.coreTier === 'extended').length,
        vesselTracks: pbg.vesselTracks.length,
        vesselSteps: pbg.vesselSteps.length,
        edges: pbg.edges.length,
        foldingSummary: pbg.foldingSummary,
      },
      null,
      2,
    ),
  );
}
