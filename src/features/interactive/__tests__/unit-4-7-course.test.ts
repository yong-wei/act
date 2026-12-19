import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { getUnit47StepAIContext } from '@/lib/unit-4-7-ai-contexts';
import {
  UNIT_4_7_COURSE_DESCRIPTION,
  UNIT_4_7_LESSON_STEPS,
  UNIT_4_7_PAGE_CONTRACTS,
  getUNIT_4_7PageContractFromManifest,
} from '@/lib/unit-4-7-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/4-7/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/4-7/design/4-7-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/4-7/design/4-7-handout.md');

describe('unit 4-7 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, 23 modules, exact stepMap, and debiased quizzes', async () => {
    expect(isClassroom2MigratedRoute('unit-4-7-destroyer-hifi-design-closure')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-4-7-destroyer-hifi-design-closure-v1']).toBeDefined();
    expect(UNIT_4_7_LESSON_STEPS).toHaveLength(13);
    expect(Object.keys(UNIT_4_7_PAGE_CONTRACTS)).toHaveLength(13);

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const rawContractJson = JSON.parse(rawContract) as {
      steps: Record<string, { ai_context_spec: { page_type: string } }>;
    };
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((acc, s) => acc + (s.stageDurationSec ?? 0), 0)).toBe(5400);
    expect(manifest!.steps.reduce((acc, s) => acc + s.modules.length, 0)).toBe(23);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);

      const aiCtx = getUnit47StepAIContext(step.id);
      expect(aiCtx, step.id).not.toBeNull();
      expect(aiCtx!.pageType, `${step.id} ai pageType`).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
      expect(aiCtx!.tools).toEqual(step.aiContextSpec.tools);

      const staticContract = UNIT_4_7_PAGE_CONTRACTS[step.id]!;
      const dynamicContract = getUNIT_4_7PageContractFromManifest(manifest!, step.id);
      expect(step.aiContextSpec.deliveryMode).toBe('hidden_page_context');
      expect(staticContract.layout.template, `${step.id} template`).toBe(dynamicContract.layout.template);
      expect(staticContract.interactionKind, `${step.id} interactionKind`).toBe(dynamicContract.interactionKind);
      expect(staticContract.teacherInsightWidgets, `${step.id} widgets`).toEqual(dynamicContract.teacherInsightWidgets);
      expect(staticContract.telemetrySummaryFields, `${step.id} telemetry`).toEqual(dynamicContract.telemetrySummaryFields);
    }

    // Figure separation & pre-lock order: fig-01 in step-04 (pre-lock), step-05 pre-lock dual-compare, step-07 post-unlock formula, fig-02 in step-09 only
    const step04Fig = manifest!.steps.find((s) => s.id === 'step-04')!.modules.find((m) => m.kind === 'content.figure')!;
    const step09Fig = manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')!;
    expect(step04Fig.payload?.imageSrc).toBe('4-7-fig-01-assessment5-gate-and-arch.webp');
    expect(step09Fig.payload?.imageSrc).toBe('4-7-fig-02-handcalc-baseline-and-ai-iter.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-04')!.stageLayout).toBe('split-visual-explain');
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.stageLayout).toBe('dual-compare-stage');
    expect(manifest!.steps.find((s) => s.id === 'step-06')!.stageLayout).toBe('live-poll-arena');
    expect(manifest!.steps.find((s) => s.id === 'step-07')!.stageLayout).toBe('formula-assembly-theater');
    expect(manifest!.steps.every((s) => s.teacherControls.openBrowse === 'teacher_toggle')).toBe(true);

    // Pre-lock anti-spoiler content check on step-04/05/06
    for (const sid of ['step-04', 'step-05', 'step-06']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const pubText = JSON.stringify({
        title: st.title,
        subtitle: st.subtitle,
        beats: st.beats,
        modules: st.modules,
        drawer: st.handoutDrawer,
      });
      expect(pubText, `${sid} leaks angle/solution`).not.toMatch(/153\.43|C_A|2\.7951|3√2|10\/9|2\.357/);
    }

    // Handout stepMap & no KP- / ext-4-7 leaks
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '4-7', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout.replace(/<!--[\s\S]*?-->/g, '')).not.toMatch(/step-0\d|step-1\d/);
    expect(rawHandout).not.toMatch(/KP-\d+/);
    expect(rawHandout).not.toContain('ext-4-7');

    // Quiz bias & banned absolute words audit (7 activityCards)
    const absWords = ['恒', '均', '完全', '一定', '全部', '任意', '恰好', '必然', '绝对', '总是', '永远', '唯一', '所有', '根本', '必须', '只能', '只要', '立即', '便严格', '即可', '皆能', '都构成', '各个'];
    let longestCorrect = 0;
    let shortestCorrect = 0;
    let totalQuizCards = 0;
    for (const step of manifest!.steps) {
      for (const card of step.interactionSpec.activityCards ?? []) {
        totalQuizCards += 1;
        const opts = card.options ?? [];
        const labels = opts.map((o) => o.label);
        for (const txt of [card.prompt, ...labels]) {
          for (const w of absWords) {
            expect(txt, `${card.id} banned ${w}`).not.toContain(w);
          }
        }
        const idx = opts.findIndex((o) => o.value === card.referenceAnswer);
        expect(idx, card.id).toBeGreaterThanOrEqual(0);
        for (const lens of [labels.map((t) => t.length), labels.map((t) => t.replace(/\s+/g, '').length)]) {
          const mx = Math.max(...lens);
          const mn = Math.min(...lens);
          if (lens[idx] === mx && lens.filter((l) => l === mx).length === 1) longestCorrect += 1;
          if (lens[idx] === mn && lens.filter((l) => l === mn).length === 1) shortestCorrect += 1;
        }
      }
    }
    expect(totalQuizCards).toBe(7);
    expect(longestCorrect).toBe(0);
    expect(shortestCorrect).toBe(0);

    // Real WASM verification for step-08 G_cruise(s)=0.4k/[s(4s+1)] (4 beats, step 0.1 grid)
    const expectedBeats = [
      { k: 1.0, wc: 0.2711, pm: 42.68, mp: 25.87 },
      { k: 2.0, wc: 0.4137, pm: 31.14, mp: 40.07 },
      { k: 2.8, wc: 0.5005, pm: 26.54, mp: 46.59 },
      { k: 4.0, wc: 0.6083, pm: 22.34, mp: 53.08 },
    ];
    for (const b of expectedBeats) {
      const req = buildControlStageLabRequest(
        'bode_nyquist_lab',
        { gain: b.k, T: 4.0, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
        undefined,
        {
          plantNumerator: [0.4],
          plantDenominator: [4, 1, 0],
          plantTemplate: 'integrator_first_order',
          gainRange: [0.5, 5.0, 0.1],
          timeHorizonSec: 25,
        },
      );
      const res = await computeAnalysisServer(req);
      const m = res.result.metrics;
      expect(m.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(m.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 2);
      expect(m.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 1);
      expect(m.overshootPct, `k=${b.k} mp`).toBeCloseTo(b.mp, 1);
      expect((res.result.stepResponse?.points ?? []).every((p) => Number.isFinite(p.y)), `k=${b.k}`).toBe(true);
    }

    // Metadata & KG source alignment check (including runtime graph-overlay exact links set)
    expect(UNIT_4_7_COURSE_DESCRIPTION).toContain('考核 5');
    expect(UNIT_4_7_COURSE_DESCRIPTION).not.toContain('服务端强时序');
    const kp158 = readFileSync(join(process.cwd(), 'course-content/authoring/knowledge/cards/nodes/KP-158.md'), 'utf8');
    expect(kp158).toContain('0型对象');
    expect(kp158).toContain('I型对象');
    const overlay = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/4-7/graph-overlay.json'), 'utf8')) as {
      links: Array<{ sourceId: string; targetId: string; relationType: string }>;
    };
    expect(overlay.links.map((l) => `${l.sourceId}->${l.targetId}:${l.relationType}`)).toEqual([
      'KP-180->KP-181:prerequisite',
    ]);

    // Dual-compare modules MUST expose left/right objects (not columns array)
    for (const sid of ['step-05', 'step-10']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const cmp = st.modules.find((m) => m.payload?.left && m.payload?.right);
      expect(cmp, `${sid} must use payload.left/right`).toBeDefined();
      expect(cmp?.payload?.columns).toBeUndefined();
    }

    // Student projection cleanliness
    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    expect(studentProjection.steps.every((s) => s.speakerNotes === undefined)).toBe(true);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toContain('referenceAnswer');
    expect(studentJson).not.toContain('reference_answer');
    expect(studentJson).not.toContain('"explanation"');
    expect(studentJson).not.toMatch(/KP-\d+/);
    expect(studentJson).not.toMatch(/Rust|WASM|RK4/);
  }, 30000);
});
