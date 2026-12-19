import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SessionProvider } from 'next-auth/react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import {
  ClassroomHandoutCompanion,
  selectCompanionHandoutSections,
} from '@/features/interactive/handout-reader/classroom-handout-companion';
import { COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY } from '@/features/interactive/course-submission-gate-inventory';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_EVIDENCE_SPEC_OVERRIDES } from '@/lib/data-governance/course-evidence-specs';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import {
  UNIT_3_6_STEP_AI_CONTEXTS,
  getUNIT_3_6StepAIContext,
  getUNIT_3_6StepQuickQuestions,
} from '@/lib/unit-3-6-ai-contexts';
import {
  UNIT_3_6_LESSON_STEPS,
  UNIT_3_6_PAGE_CONTRACTS,
  getUNIT_3_6MediaSrc,
  isUNIT_3_6AiPageType,
} from '@/lib/unit-3-6-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/3-6/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/3-6/design/3-6-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/3-6/design/3-6-handout.md');
const interactivePagePath = join(repoRoot, 'course-content/authoring/lessons/3-6/design/3-6-interactive-page.md');

const FORBIDDEN_FUTURE_TERMS = [
  '三频段',
  '期望对数',
  '滞后校正',
  '超前校正',
  '滞后-超前',
  'PID解析',
  '饱和',
  '死区',
  '描述函数',
  '极限环',
  '相平面',
  'ZOH',
  '零阶保持器',
];

const ABS_WORDS = [
  '一定', '必然', '完全', '永不', '绝不', '必定', '所有', '任何', '无论', '不论',
  '只要', '只有', '必将', '均', '无条件', '彻底', '无需', '恰好', '维持不变',
  '都不再', '不受影响', '任意', '不会再', '可直接',
  '全部', '各频点', '不会带来改变', '可跳过', '保持原状', '永远', '绝对',
  '忽略', '忽视', '误计', '跳过',
];

const KG_IDS = ['KP-130', 'KP-137', 'KP-138', 'KP-139', 'KP-140', 'KP-141', 'KP-142', 'KP-143', 'KP-144'];

function stripMathAndWs(text: string): string {
  return text
    .replace(/[$\\{}]|\\text\{|\\mathrm\{|\\sqrt|\\cos|\\sin|\\angle|\\circ|\\cdot|\\,/g, '')
    .replace(/\s+/g, '');
}

describe('unit 3-6 Nyquist, Bode Criterion & Stability Margins (Classroom 2.0)', () => {
  it('registers 3-6 identity aliases, AI context entry, media isolation, and Classroom 2.0 route', () => {
    expect(isClassroom2MigratedRoute('unit-3-6-zero-design-workshop')).toBe(true);
    const resolved = resolveInteractiveLessonIdentity({ kind: 'canonicalId', value: '3-6' });
    expect(resolved.status).toBe('resolved');
    if (resolved.status === 'resolved') {
      expect(resolved.record.routeSegments).toContain('unit-3-6-zero-design-workshop');
      expect(resolved.record.presetKeys).toContain('unit-3-6-zero-design-workshop-v1');
    }

    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-3-6-zero-design-workshop-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('奈奎斯特');
    expect(Object.keys(UNIT_3_6_STEP_AI_CONTEXTS)).toHaveLength(13);
    for (const step of UNIT_3_6_LESSON_STEPS) {
      expect(registry.getStepContext(step.id)).toBeDefined();
      expect(getUNIT_3_6StepAIContext(step.id)).toEqual(registry.getStepContext(step.id));
      expect(registry.getQuickQuestions(step.id).length).toBeGreaterThan(0);
      expect(getUNIT_3_6StepQuickQuestions(step.id)).toEqual(registry.getQuickQuestions(step.id));
    }

    expect(COURSE_RESPONSE_PRODUCING_LESSON_INVENTORY.find((i) => i.lessonId === '3-6')).toBeDefined();
    expect(COURSE_EVIDENCE_SPEC_OVERRIDES.find((i) => i.lessonId === '3-6')).toBeDefined();

    expect(isUNIT_3_6AiPageType('display')).toBe(false);
    expect(UNIT_3_6_PAGE_CONTRACTS['step-01']?.teacherControls?.teacherStepReveal).toBe('teacher_only');
    expect(UNIT_3_6_PAGE_CONTRACTS['step-03']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_6_PAGE_CONTRACTS['step-06']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(UNIT_3_6_PAGE_CONTRACTS['step-12']?.teacherControls?.teacherStepReveal).toBe('not_applicable');
    expect(getUNIT_3_6MediaSrc('step-05')).toContain('3-6-fig-01-nyquist-contour-and-margins.webp');
    expect(getUNIT_3_6MediaSrc('step-09')).toContain('3-6-fig-02-bode-criterion-and-dual-margins.webp');
    expect(getUNIT_3_6MediaSrc('step-13')).toBeNull();
  });

  it('aligns contract, runtime manifest, 13 steps, bode_nyquist_lab WASM presets, and anti-spoiler projection', () => {
    const rawManifest = readFileSync(manifestPath, 'utf-8');
    const rawContract = readFileSync(contractPath, 'utf-8');
    const interactivePage = readFileSync(interactivePagePath, 'utf-8');
    expect(rawManifest).toBe(rawContract);
    expect(interactivePage).toContain('### 1.1 开环概略奈氏曲线起止象限与交点');
    expect(interactivePage).toContain('### 1.2 复变辐角原理与奈奎斯特围线映射');

    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(rawManifest, `manifest forbidden term: ${term}`).not.toContain(term);
      expect(interactivePage, `interactive-page forbidden term: ${term}`).not.toContain(term);
      expect(JSON.stringify(UNIT_3_6_STEP_AI_CONTEXTS), `AI forbidden term: ${term}`).not.toContain(term);
    }

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0)).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toContain('3-6-info.png');
    expect(studentJson).not.toContain('3-6-pd-design.png');
    expect(studentJson).not.toContain('referenceAnswer');

    const presets = [
      { k: 2, stable: true, pm: 35.79, gmDb: 10.88 },
      { k: 4, stable: true, pm: 15.27, gmDb: 4.86 },
      { k: 7, stable: false, pm: 0.0, gmDb: 0.0 },
      { k: 9, stable: false, pm: -6.33, gmDb: -2.18 },
    ];
    for (const p of presets) {
      const res = computeControlAnalysisServer({
        runtimeMode: 'analysis',
        caseId: 'classroom-bode-nyquist-lab',
        plant: { numerator: [1], denominator: [0.1, 0.7, 1, 0], coefficientOrder: 'descending' },
        structures: [{ kind: 'gain', enabled: true, params: { k: p.k }, label: 'K' }],
        outputs: ['step_response', 'magnitude', 'phase', 'nyquist', 'root_locus'],
        feedbackMode: 'unity_feedback',
        includeTeachingAnnotations: true,
        timeRange: { start: 0, end: 14, samples: 351 },
        frequencyRange: { min: 0.05, max: 50, samples: 160 },
        nyquist: { mode: 'full', samplingMode: 'adaptive' },
        rootLocus: { minGain: 0.05, maxGain: 14, samples: 80, currentGain: p.k },
      });
      expect(res.metrics?.closedLoopStable).toBe(p.stable);
      expect(res.metrics?.phaseMarginDeg).toBeCloseTo(p.pm, 1);
      expect(res.metrics?.gainMarginDb).toBeCloseTo(p.gmDb, 1);
    }

    const parsedManifest = JSON.parse(rawManifest) as {
      steps: Record<string, {
        interaction_spec?: {
          activity_cards?: Array<{
            id: string;
            title: string;
            prompt: string;
            reference_answer: string;
            options: Array<{ value: string; label: string }>;
          }>;
        };
      }>;
    };
    let formalLongest = 0;
    let formalShortest = 0;
    for (const [sid, stepObj] of Object.entries(parsedManifest.steps)) {
      for (const card of stepObj.interaction_spec?.activity_cards ?? []) {
        const ansOpt = card.options.find((o) => o.value === card.reference_answer);
        expect(ansOpt, `${sid}/${card.id}`).toBeDefined();
        const rawLens = card.options.map((o) => o.label.length);
        const wsLens = card.options.map((o) => stripMathAndWs(o.label).length);
        const ansRaw = ansOpt!.label.length;
        const ansWs = stripMathAndWs(ansOpt!.label).length;
        if (ansRaw >= Math.max(...rawLens) || ansWs >= Math.max(...wsLens)) formalLongest += 1;
        if (ansRaw <= Math.min(...rawLens) || ansWs <= Math.min(...wsLens)) formalShortest += 1;
        for (const field of [card.title, card.prompt, ...card.options.map((o) => o.label)]) {
          for (const w of ABS_WORDS) {
            expect(field, `${card.id} abs word ${w}`).not.toContain(w);
          }
        }
      }
    }
    expect(formalLongest).toBe(0);
    expect(formalShortest).toBeLessThanOrEqual(1);

    const step11 = manifest!.steps.find((s) => s.id === 'step-11')!;
    const codeSrc = String(step11.modules.find((m) => m.id === 's11-code')?.payload?.source ?? '');
    expect(codeSrc).toContain('OCTAVE_VERSION');
    expect(codeSrc).toContain('pkg load control');
    expect(codeSrc).toContain('fprintf(');
    expect(readFileSync(handoutPath, 'utf-8')).toContain(codeSrc);

    for (const kpId of KG_IDS) {
      const card = readFileSync(join(repoRoot, `course-content/runtime/knowledge/cards/nodes/${kpId}.md`), 'utf-8');
      for (const term of FORBIDDEN_FUTURE_TERMS) {
        expect(card, `${kpId} forbidden ${term}`).not.toContain(term);
      }
    }
  });

  it('parses 3-6 authoring handout and runtime interactive-handout.json with neutral quiz drawers and debiased quickchecks', () => {
    const markdown = readFileSync(handoutPath, 'utf-8');
    for (const term of FORBIDDEN_FUTURE_TERMS) {
      expect(markdown, `handout forbidden term: ${term}`).not.toContain(term);
    }

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '3-6', markdown });
    const compiled = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/3-6/interactive-handout.json'), 'utf-8'),
    ) as {
      sections: Array<{ anchorId: string; plainText?: string; blocks: Array<{ type: string; src?: string }>; stepIds?: string[] }>;
      stepMap: Record<string, { anchorId: string }>;
    };

    const allPlain = compiled.sections.map((s) => s.plainText ?? '').join(' ');
    expect(allPlain).toContain('-180°');
    expect(allPlain).toContain('-270°');
    expect(allPlain).toContain('-0.7K');
    expect(allPlain).toContain('L(ω) > 0 dB');
    expect(allPlain).toContain('γ > 0');
    expect(allPlain).toContain('τ > 0');

    const step10Sections = compiled.sections.filter((s) => s.stepIds?.includes('step-10'));
    expect(JSON.stringify(step10Sections)).not.toContain('qc-3-6-postclass-delay');
    const step13Sections = compiled.sections.filter((s) => s.stepIds?.includes('step-13'));
    expect(JSON.stringify(step13Sections)).toContain('qc-3-6-postclass-delay');

    const figureSrcs = compiled.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'figure').map((b) => b.src);
    expect(figureSrcs).toEqual([
      '/course-runtime/lessons/3-6/media/3-6-fig-01-nyquist-contour-and-margins.webp',
      '/course-runtime/lessons/3-6/media/3-6-fig-02-bode-criterion-and-dual-margins.webp',
    ]);

    for (const qId of ['step-03', 'step-06', 'step-12']) {
      const qSections = compiled.sections.filter((s) => s.stepIds?.includes(qId));
      expect(qSections, `${qId} neutral drawer`).toHaveLength(1);
      expect(JSON.stringify(qSections)).not.toMatch(/0\.4103|6\.021|1\.414|0<K<20/);
      expect(
        selectCompanionHandoutSections({
          interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
          currentStepId: qId,
          mappedSection: qSections[0] as unknown as InteractiveHandoutDocument['sections'][number],
          followStep: false,
          isDrawer: true,
          antiSpoiler: true,
        }),
      ).toHaveLength(1);

      const companionHtml = renderToStaticMarkup(
        createElement(SessionProvider, {
          session: null },
          createElement(ClassroomHandoutCompanion, {
            lessonId: '3-6',
            routeSegment: 'unit-3-6-zero-design-workshop',
            currentStepId: qId,
            stepTitle: `Quiz ${qId}`,
            interactiveHandout: compiled as unknown as InteractiveHandoutDocument,
            sessionId: 'demo',
            antiSpoiler: true,
            lockToCurrentStep: true,
            deepDiveLocked: false,
            isDrawer: true,
          }),
        ),
      );
      expect(companionHtml).toContain('data-testid="handout-antispoiler-lock"');
      expect(companionHtml).not.toContain('data-testid="handout-fullscreen-link"');
    }

    const quickchecks = parsed.sections.flatMap((sec) => sec.blocks).filter((b) => b.type === 'quickcheck');
    expect(quickchecks).toHaveLength(2);
    for (const qc of quickchecks) {
      const opts = qc.options ?? [];
      const ansIdx = opts.findIndex((o) => o.value === qc.referenceAnswer);
      const rawLens = opts.map((o) => o.label.length);
      const wsLens = opts.map((o) => stripMathAndWs(o.label).length);
      expect(rawLens[ansIdx], `${qc.cardId} raw not longest`).toBeLessThan(Math.max(...rawLens));
      expect(rawLens[ansIdx], `${qc.cardId} raw not shortest`).toBeGreaterThan(Math.min(...rawLens));
      expect(wsLens[ansIdx], `${qc.cardId} ws not longest`).toBeLessThan(Math.max(...wsLens));
      expect(wsLens[ansIdx], `${qc.cardId} ws not shortest`).toBeGreaterThan(Math.min(...wsLens));
      for (const field of [qc.prompt ?? '', ...opts.map((o) => o.label)]) {
        for (const w of ABS_WORDS) {
          expect(field, `${qc.cardId} abs word ${w}`).not.toContain(w);
        }
      }
    }
  });
});
