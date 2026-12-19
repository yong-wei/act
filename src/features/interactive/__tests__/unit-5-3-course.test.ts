import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { extractLabConfig } from '@/features/interactive/classroom-runtime/stage-layouts';
import { isQuizSpoilerProtectedStep } from '@/features/interactive/classroom-runtime/student-stage';
import { selectCompanionHandoutSections } from '@/features/interactive/handout-reader/classroom-handout-companion';
import { computeAnalysisServer } from '@/lib/control-engine/server';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import { resolveInteractiveLessonIdentity } from '@/lib/interactive-lesson-identity';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_5_3_COURSE_META, getUnit53StepAIContext } from '@/lib/unit-5-3-ai-contexts';
import {
  UNIT_5_3_LESSON_STEPS,
  getUNIT_5_3Step,
  isUNIT_5_3InteractivePageType,
} from '@/lib/unit-5-3-course';

const manifestPath = join(process.cwd(), 'course-content/runtime/lessons/5-3/interactive-manifest.json');
const contractPath = join(process.cwd(), 'course-content/authoring/lessons/5-3/design/5-3-interactive-contract.yaml');
const handoutPath = join(process.cwd(), 'course-content/authoring/lessons/5-3/design/5-3-handout.md');

describe('unit 5-3 interactive course (Classroom 2.0, 2026)', () => {
  it('uses Classroom 2.0 Manifest v2 with 13 steps, 5400s, verified WASM Nomoto curves, anti-spoiler lock, aliases, and 5-node KG', async () => {
    expect(isClassroom2MigratedRoute('unit-5-3-mass-coordination-chain')).toBe(true);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-5-3-mass-coordination-chain-v1']).toBeDefined();
    expect(UNIT_5_3_LESSON_STEPS).toHaveLength(13);
    expect(getUNIT_5_3Step('step-01').id).toBe('step-01');
    expect(isUNIT_5_3InteractivePageType('parameter_slider')).toBe(true);

    // Planned v2026 aliases resolve cleanly to canonical 5-3
    expect(resolveInteractiveLessonIdentity('5-3-v2026')).toMatchObject({
      status: 'resolved',
      record: { canonicalId: '5-3' },
    });
    expect(resolveInteractiveLessonIdentity('unit-5-3-mass-migration-conditions-2026')).toMatchObject({
      status: 'resolved',
      record: { canonicalId: '5-3' },
    });

    const rawManifest = readFileSync(manifestPath, 'utf8');
    const rawContract = readFileSync(contractPath, 'utf8');
    const rawHandout = readFileSync(handoutPath, 'utf8');
    expect(rawManifest).toBe(rawContract);

    const rawContractJson = JSON.parse(rawContract) as { steps: Record<string, { ai_context_spec: { page_type: string } }> };
    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(rawManifest));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps.reduce((a, s) => a + (s.stageDurationSec ?? 0), 0)).toBe(5400);
    expect(manifest!.steps.every((s) => s.teacherControls.openBrowse === 'teacher_toggle')).toBe(true);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      const aiCtx = getUnit53StepAIContext(step.id);
      expect(aiCtx?.pageType, step.id).toBe(rawContractJson.steps[step.id]!.ai_context_spec.page_type);
    }

    // Approved figures
    expect(manifest!.steps.find((s) => s.id === 'step-05')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-3-fig-01-mpc-and-rl-entry-map.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-07')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-3-fig-02-ship-heading-antiwindup.webp');
    expect(manifest!.steps.find((s) => s.id === 'step-09')!.modules.find((m) => m.kind === 'content.figure')?.payload?.imageSrc).toBe('5-3-fig-03-mass-architecture-and-safety.webp');

    // Handout & KG overlay (5 nodes KP-282, KP-286..289, 3 edges, roots ['KP-282','KP-287','KP-288'])
    const parsedHandout = parseInteractiveHandoutMarkdown({ lessonId: '5-3', markdown: rawHandout });
    expect(Object.keys(parsedHandout.stepMap)).toHaveLength(13);
    expect(rawHandout).not.toMatch(/KP-\d+|rk4|Rust|WASM/i);
    const overlay = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-3/graph-overlay.json'), 'utf8')) as {
      nodes: Array<{ id: string }>;
      links: Array<{ sourceId: string; targetId: string }>;
      entry_nodes?: string[];
      groups?: Array<{ group_id: string; step_ids: string[]; node_ids: string[] }>;
    };
    expect(overlay.nodes).toHaveLength(5);
    expect(overlay.links).toHaveLength(3);
    expect(overlay.entry_nodes?.sort()).toEqual(['KP-282', 'KP-287', 'KP-288']);
    expect(overlay.groups?.find((g) => g.group_id === 'entry-conditions')?.step_ids).toEqual(['step-04', 'step-05']);
    expect(overlay.groups?.find((g) => g.group_id === 'mass-safety')?.step_ids).toEqual(['step-09', 'step-10']);

    // step-04 full DP matrix tokens in rendered formulaLines
    const s04Lines = JSON.stringify((manifest!.steps.find((s) => s.id === 'step-04')!.modules[0]?.payload as { formulaLines?: unknown })?.formulaLines ?? []);
    expect(s04Lines).toContain('0.92');
    expect(s04Lines).toContain('0.94');
    expect(s04Lines).toContain('0.42');
    expect(s04Lines).toContain('0.38');

    // Real WASM verification & submit config extracted directly from manifest s08-lab
    const step08 = manifest!.steps.find((s) => s.id === 'step-08')!;
    const labMod = step08.modules.find((m) => m.id === 's08-lab')!;
    const labCfg = extractLabConfig(labMod);
    expect(labCfg.allowSubmit).toBe(true);
    expect(labCfg.plantTemplate).toBeUndefined();
    expect(labCfg.initialParams?.T).toBe(8);
    expect(step08.teacherControls.releaseActivity).toBe('teacher_toggle');
    expect(step08.interactionSpec.activityCards).toHaveLength(1);
    expect(step08.interactionSpec.activityCards?.[0]).toMatchObject({
      id: 'lab-5-3-nomoto-margin',
      responseKind: 'parameter.set',
    });
    const codeMod = manifest!.steps.find((s) => s.id === 'step-11')!.modules.find((m) => m.id === 's11-code')!;
    expect(codeMod.payload?.language).toBe('Octave');
    expect(String(codeMod.payload?.source).split('\n')).toHaveLength(10);

    for (const b of [
      { k: 0.5, wc: 0.0767, pm: 58.46 },
      { k: 1.0, wc: 0.1265, pm: 44.66 },
      { k: 2.0, wc: 0.1946, pm: 32.72 },
      { k: 4.0, wc: 0.2873, pm: 23.52 },
    ]) {
      const req = buildControlStageLabRequest(
        labCfg.scene,
        { K: 1, gain: b.k, T: 8, kp: 1, ki: 0, kd: 0, zeta: 0.7, wn: 1 },
        undefined,
        {
          plantNumerator: labCfg.plantNumerator,
          plantDenominator: labCfg.plantDenominator,
          gainRange: labCfg.gainRange,
          timeHorizonSec: labCfg.timeHorizonSec,
        },
      );
      const res = await computeAnalysisServer(req);
      expect(res.result.metrics.closedLoopStable, `k=${b.k}`).toBe(true);
      expect(res.result.metrics.gainCrossoverRadPerSec, `k=${b.k} wc`).toBeCloseTo(b.wc, 2);
      expect(res.result.metrics.phaseMarginDeg, `k=${b.k} pm`).toBeCloseTo(b.pm, 0);
    }

    // Anti-spoiler check across step-01..06 & step-12 real handout projection
    const preRe = /0\.1714|0\.0877|116\.59|29\.08|71\.10|45\.42|59\.87|滚动求解带显式约束|经裕度核算的经典鲁棒/;
    const midRe = /116\.59|29\.08|71\.10|45\.42|59\.87/;
    const postRe = /116\.59|29\.08|71\.10|45\.42|切回可靠内环的降级预案|反馈送入积分环节输入端|屏蔽上层输出并切回/;
    const runtimeHandout = JSON.parse(readFileSync(join(process.cwd(), 'course-content/runtime/lessons/5-3/interactive-handout.json'), 'utf8'));
    for (const sid of ['step-01', 'step-02', 'step-03', 'step-04', 'step-05', 'step-06', 'step-12']) {
      const st = manifest!.steps.find((s) => s.id === sid)!;
      const locked = isQuizSpoilerProtectedStep(st);
      expect(locked, `${sid} antiSpoiler lock`).toBe(true);
      const sections = selectCompanionHandoutSections({
        interactiveHandout: runtimeHandout,
        currentStepId: sid,
        mappedSection: null,
        followStep: false,
        isDrawer: true,
        antiSpoiler: locked,
        lockToCurrentStep: locked,
      });
      const re = sid === 'step-12' ? postRe : (sid === 'step-04' || sid === 'step-05' || sid === 'step-06') ? midRe : preRe;
      expect(JSON.stringify(sections), `${sid} handout leaks answer`).not.toMatch(re);
      expect(JSON.stringify(sections), `${sid} handout forbidden token`).not.toMatch(/KP-\d+|rk4|Rust|WASM/i);
      if (sid === 'step-01' || sid === 'step-02' || sid === 'step-03' || sid === 'step-06' || sid === 'step-12') {
        const meta = JSON.stringify({
          title: st.title,
          subtitle: st.subtitle,
          beats: st.beats?.map((b) => ({ label: b.label, cue: b.cue })),
          modules: st.modules.map((m) => m.payload),
          handoutDrawer: st.handoutDrawer,
        });
        const metaRe = sid === 'step-12'
          ? /切回可靠内环|反馈送入积分环节输入端|屏蔽上层输出并切回|116\.59|29\.08/
          : /MPC 的核心工程动机|滚动 QP|硬走廊预抵消|116\.59|29\.08/;
        expect(meta, `${sid} stage meta leaks answer`).not.toMatch(metaRe);
      }
    }
    expect(JSON.stringify(UNIT_5_3_COURSE_META.keyConcepts)).not.toMatch(midRe);

    const sp = JSON.stringify(stripTeacherOnlyManifestFields(manifest!));
    expect(sp).not.toContain('referenceAnswer');
    expect(sp).not.toContain('reference_answer');
    expect(sp).not.toContain('"explanation"');
    expect(sp).not.toMatch(/KP-\d+|Rust|WASM|rk4/i);
  }, 30000);
});
