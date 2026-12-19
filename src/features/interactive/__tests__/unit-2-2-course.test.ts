import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { isClassroom2MigratedRoute } from '@/features/interactive/classroom-runtime/course-catalog';
import { buildClassroomStepKonlingContext } from '@/features/interactive/classroom-runtime/konling-context';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
  type InteractiveTeacherControlMode,
} from '@/lib/interactive-lesson-manifest';
import { UNIT_2_2_STEP_AI_CONTEXTS } from '@/lib/unit-2-2-ai-contexts';
import { UNIT_2_2_LESSON_STEPS } from '@/lib/unit-2-2-course';

const repoRoot = process.cwd();
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-2/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-2/design/2-2-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/2-2/design/2-2-handout.md');

describe('unit 2-2 typical elements & block reduction course (Classroom 2.0)', () => {
  it('registers the 2-2 AI context registry entry and Classroom 2.0 migration route', () => {
    expect(isClassroom2MigratedRoute('unit-2-2-time-domain-response')).toBe(true);
    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-2-2-time-domain-response-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('典型动态环节');
  });

  it('uses Manifest v2 with 13 steps, 5400s total duration, first_order_anchor, code walkthrough, and byte-identical contract', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf8');
    const contractRaw = readFileSync(contractPath, 'utf8');
    expect(manifestRaw).toBe(contractRaw);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);

    const totalSec = manifest!.steps.reduce((sum, s) => sum + (s.stageDurationSec ?? 0), 0);
    expect(totalSec).toBe(5400);

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      const beats = step.beats ?? [];
      expect(beats.length, step.id).toBeGreaterThanOrEqual(1);
      const beatIds = beats.map((b) => b.id);
      expect(new Set(beatIds).size, `${step.id} beat ids unique`).toBe(beatIds.length);
      expect(step.speakerNotes?.talkingPoints.length ?? 0, step.id).toBeGreaterThan(0);
    }

    for (const qStepId of ['step-03', 'step-12']) {
      const qStep = manifest!.steps.find((s) => s.id === qStepId)!;
      expect(qStep.beats?.length).toBe(qStep.interactionSpec.activityCards?.length);
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(studentJson).not.toMatch(/\b(Rust|WASM|RK4)\b/i);
    expect(studentJson).not.toMatch(/2-2-(cover-comic|info|intro-video)/);
    expect(studentJson).not.toContain('不直接点明');
    expect(studentJson).not.toContain('利率陀螺');
    for (const qId of ['step-03', 'step-06', 'step-08', 'step-12']) {
      const s = studentProjection.steps.find((st) => st.id === qId);
      const drawerText = JSON.stringify(s?.handoutDrawer ?? {});
      expect(drawerText, qId).not.toMatch(/模型降阶前须先检查|电流不能互抽|先执行\s*pole/);
    }

    const validTeacherModes = new Set<InteractiveTeacherControlMode>([
      'not_applicable',
      'page_load_open',
      'teacher_toggle',
      'teacher_only',
      'teacher_direct',
    ]);
    expect(UNIT_2_2_LESSON_STEPS).toHaveLength(13);
    manifest!.steps.forEach((step, idx) => {
      const tsStep = UNIT_2_2_LESSON_STEPS[idx];
      expect(step.id).toBe(tsStep.id);
      expect(step.title).toBe(tsStep.title);
      expect(`${Math.round((step.stageDurationSec ?? 0) / 60)} 分钟`).toBe(tsStep.duration);
      expect(validTeacherModes.has(step.teacherControls.releaseActivity), step.id).toBe(true);
      expect(validTeacherModes.has(step.teacherControls.openBrowse), step.id).toBe(true);
      expect(validTeacherModes.has(step.teacherControls.teacherStepReveal), step.id).toBe(true);
      expect(validTeacherModes.has(step.teacherControls.revealReferenceAnswer), step.id).toBe(true);
    });

    const step05Lab = manifest!.steps.find((s) => s.id === 'step-05')?.modules.find((m) => m.id === 's05-lab');
    expect(step05Lab?.payload).toMatchObject({
      capabilityRef: 'control-stage-lab',
      scene: 'first_order_anchor',
      intuitiveLabels: true,
      initialParams: { K: 1.0, T: 0.5 },
    });

    const step11Code = manifest!.steps.find((s) => s.id === 'step-11')?.modules.find((m) => m.id === 's11-code');
    expect(step11Code?.kind).toBe('content.rich');
    expect(String(step11Code?.payload?.source ?? '').split('\n')).toHaveLength(11);
    expect(String(step11Code?.payload?.source ?? '')).toContain('minreal');

    const quizStepIds = ['step-03', 'step-06', 'step-08', 'step-12'];
    let longestIsCorrectCount = 0;
    let totalQuizCards = 0;
    for (const qId of quizStepIds) {
      const step = manifest!.steps.find((s) => s.id === qId)!;
      expect(step.aiContextSpec?.antiSpoiler, qId).toBe(true);
      const rawTools = (JSON.parse(manifestRaw).steps[qId]?.ai_context_spec?.tools ?? []) as string[];
      expect(rawTools).not.toContain('check_answer');
      for (const card of step.interactionSpec.activityCards ?? []) {
        totalQuizCards += 1;
        const maxLen = Math.max(...card.options.map((o) => o.label.length));
        const ansOpt = card.options.find((o) => o.value === card.referenceAnswer);
        if (ansOpt && ansOpt.label.length === maxLen) {
          longestIsCorrectCount += 1;
        }
      }
    }
    expect(totalQuizCards).toBe(7);
    expect(longestIsCorrectCount).toBeLessThan(3);

    const step01Pipe = manifest!.steps.find((s) => s.id === 'step-01')?.modules.find((m) => m.id === 'hero-diagram');
    expect((step01Pipe?.payload?.diagramSpec as Record<string, unknown>)?.kind).toBe('pipeline');
    expect(Array.isArray((step01Pipe?.payload?.diagramSpec as Record<string, unknown>)?.rows)).toBe(true);
    const step02Road = manifest!.steps.find((s) => s.id === 'step-02')?.modules.find((m) => m.id === 's02-roadmap');
    expect((step02Road?.payload?.diagramSpec as Record<string, unknown>)?.kind).toBe('roadmap');
    expect(Array.isArray((step02Road?.payload?.diagramSpec as Record<string, unknown>)?.stages)).toBe(true);
    expect(Array.isArray((step02Road?.payload?.diagramSpec as Record<string, unknown>)?.pillars)).toBe(true);
    const step09Form = manifest!.steps.find((s) => s.id === 'step-09')?.modules.find((m) => m.id === 's09-formula');
    expect(step09Form?.kind).toBe('content.formula');
    expect(typeof step09Form?.payload?.formula).toBe('string');
    const step10Cmp = manifest!.steps.find((s) => s.id === 'step-10')?.modules.find((m) => m.id === 's10-compare');
    expect(step10Cmp?.payload).toMatchObject({ left: { id: 'compare-left' }, right: { id: 'compare-right' } });
    const step13Info = manifest!.steps.find((s) => s.id === 'step-13')?.modules.find((m) => m.id === 's13-fig');
    expect((step13Info?.payload?.diagramSpec as Record<string, unknown>)?.kind).toBe('infograph');
    expect(Array.isArray((step13Info?.payload?.diagramSpec as Record<string, unknown>)?.quadrants)).toBe(true);

    for (const step of manifest!.steps) {
      const ctx = buildClassroomStepKonlingContext({
        manifest: manifest!,
        step,
        beatIndex: 0,
        role: 'student',
        isAnswerRevealed: false,
      });
      const expected = UNIT_2_2_STEP_AI_CONTEXTS[step.id]?.quickQuestions ?? [];
      expect(ctx.quickQuestions, step.id).toEqual(expected);
      expect(JSON.stringify(ctx.quickQuestions)).not.toMatch(/二阶可行域|区分 tr 与 tp|Mp≤16\.3%/);
    }
  });

  it('computes first_order_anchor step response at t = T = 1.5s (~63.2%) via server engine', () => {
    const req = buildControlStageLabRequest(
      'first_order_anchor',
      { K: 1.0, T: 1.5, zeta: 0.5, wn: 2.0, gain: 1.0 },
    );
    const result = computeControlAnalysisServer(req);
    const points = result.stepResponse?.points ?? [];
    expect(points.length).toBeGreaterThan(20);
    const nearT = points.reduce((best, pt) =>
      Math.abs(pt.x - 1.5) < Math.abs(best.x - 1.5) ? pt : best,
    );
    expect(nearT.y).toBeCloseTo(1 - Math.exp(-nearT.x / 1.5), 2);
  });

  it('parses 2-2 authoring handout with 2026 PNG figures cleanly', () => {
    const markdown = readFileSync(handoutPath, 'utf8');
    expect(markdown).toContain('2-2-fig-01-typical-blocks-pade.webp');
    expect(markdown).toContain('2-2-fig-02-block-reduction-rules.webp');
    expect(markdown).toContain('2-2-fig-03-marine-multiloop.webp');
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-2', markdown });
    expect(parsed.sections.length).toBeGreaterThanOrEqual(4);
  });
});
