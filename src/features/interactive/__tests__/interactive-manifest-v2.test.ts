import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  CLASSROOM_STAGE_LAYOUT_IDS,
  computeStageTextVisualWidth,
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  STAGE_BEAT_LABEL_MAX_VISUAL_WIDTH,
  STAGE_SUBTITLE_MAX_VISUAL_WIDTH,
  STAGE_TITLE_MAX_VISUAL_WIDTH,
  stripTeacherOnlyManifestFields,
  type InteractiveRuntimeManifest,
} from '@/lib/interactive-lesson-manifest';
import { evaluateInteractiveModuleRegistryGate } from '@/features/interactive/shared/manifest-runtime/module-registry-gate';
import { INTERACTIVE_MODULE_COMPUTE_CAPABILITY_DEFINITIONS } from '@/features/interactive/shared/manifest-runtime/module-taxonomy';

describe('interactive runtime manifest v2 compatibility & classroom stage contracts', () => {
  it('parses all existing runtime manifests without regression', () => {
    const lessonsRoot = join(process.cwd(), 'course-content/runtime/lessons');
    const lessonDirs = readdirSync(lessonsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    let parsedCount = 0;
    for (const lessonId of lessonDirs) {
      const manifestPath = join(lessonsRoot, lessonId, 'interactive-manifest.json');
      try {
        const raw = JSON.parse(readFileSync(manifestPath, 'utf8'));
        const normalized = normalizeInteractiveRuntimeManifest(raw);
        expect(normalized, `lesson ${lessonId}`).not.toBeNull();
        expect(normalized!.lessonId).toBeTruthy();
        expect(normalized!.steps.length).toBeGreaterThan(0);
        parsedCount += 1;
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === 'ENOENT') continue;
        throw err;
      }
    }

    expect(parsedCount).toBeGreaterThanOrEqual(31);
  });

  it('enforces header title, subtitle, and beat label length & cleanliness gates across all 31 official v2 courses', () => {
    const lessonsRoot = join(process.cwd(), 'course-content/runtime/lessons');
    const lessonDirs = readdirSync(lessonsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && /^\d+-\d+$/.test(entry.name))
      .map((entry) => entry.name)
      .sort();

    expect(lessonDirs.length).toBeGreaterThanOrEqual(31);

    const violations: string[] = [];
    for (const lessonId of lessonDirs) {
      const manifestPath = join(lessonsRoot, lessonId, 'interactive-manifest.json');
      const raw = JSON.parse(readFileSync(manifestPath, 'utf8'));
      const manifest = normalizeInteractiveRuntimeManifest(raw);
      expect(manifest, `lesson ${lessonId}`).not.toBeNull();

      for (const step of manifest!.steps) {
        const titleWidth = computeStageTextVisualWidth(step.title);
        if (titleWidth > STAGE_TITLE_MAX_VISUAL_WIDTH) {
          violations.push(`${lessonId}/${step.id} title width ${titleWidth} > ${STAGE_TITLE_MAX_VISUAL_WIDTH}: ${step.title}`);
        }
        if (/[`…]|\.\.\./.test(step.title)) {
          violations.push(`${lessonId}/${step.id} dirty title: ${step.title}`);
        }
        if (step.subtitle) {
          const subWidth = computeStageTextVisualWidth(step.subtitle);
          if (subWidth > STAGE_SUBTITLE_MAX_VISUAL_WIDTH) {
            violations.push(`${lessonId}/${step.id} subtitle width ${subWidth} > ${STAGE_SUBTITLE_MAX_VISUAL_WIDTH}: ${step.subtitle}`);
          }
          if (/[`…]|\.\.\./.test(step.subtitle)) {
            violations.push(`${lessonId}/${step.id} dirty subtitle: ${step.subtitle}`);
          }
        }
        for (const beat of step.beats ?? []) {
          const beatWidth = computeStageTextVisualWidth(beat.label);
          if (beatWidth > STAGE_BEAT_LABEL_MAX_VISUAL_WIDTH) {
            violations.push(`${lessonId}/${step.id}/${beat.id} beat label width ${beatWidth} > ${STAGE_BEAT_LABEL_MAX_VISUAL_WIDTH}: ${beat.label}`);
          }
          if (/[`…]|\.\.\./.test(beat.label)) {
            violations.push(`${lessonId}/${step.id}/${beat.id} dirty beat label: ${beat.label}`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('normalizes contract_version 2 fields including beats, handout_drawer, speaker_notes, and media_bridge', () => {
    const raw = {
      contract_version: 2,
      lesson_id: '2-2',
      course_title: '时域响应基础',
      course_route_segment: 'unit-2-2-time-response',
      steps: {
        'step-01': {
          title: '引入：为什么同是稳定系统，有的慢如蜗牛、有的猛烈震荡？',
          boppps_stage: 'Bridge-in',
          stage_duration_sec: 180,
          stage_layout: 'hero-media-bridge',
          media_bridge: {
            intro_video_filename: '2-2-intro-video.mp4',
            fallback_comic_src: '2-2-comic-strip.png',
            caption: '三艘船同受阶跃指令的响应对比',
            default_view: 'video',
          },
          beats: [
            {
              id: 'beat-1',
              label: '视频导入',
              cue: '播放 3 分钟情景短片',
              visible_module_ids: ['mod-video'],
              focus_module_ids: ['mod-video'],
            },
            {
              id: 'beat-2',
              label: '抛出核心问题',
              visible_module_ids: ['mod-video', 'mod-question'],
              focus_module_ids: ['mod-question'],
              dim_module_ids: ['mod-video'],
              region_overrides: {
                'mod-video': { scale: 'anchor', slot: 'left' },
              },
              code_highlight_lines: [1, 3],
              formula_line_ids: ['f-1', 'f-2'],
              formula_active_line_id: 'f-2',
            },
          ],
          handout_drawer: {
            title: '深读讲义：典型时域响应',
            summary: '完整推导、符号词典与工程注释',
            sections: [
              {
                id: 'sec-1',
                title: '符号词典',
                symbols: [
                  { symbol: '\\zeta', meaning: '阻尼比', unit: '无量纲' },
                ],
              },
            ],
          },
          speaker_notes: {
            talking_points: ['不要直接给公式，先让学生对比三条响应曲线'],
            board_cues: ['板书画出欠阻尼包络线'],
            timing_hint: '3 分钟',
            misconception_watch: ['容易把上升时间与峰值时间混淆'],
          },
          layout: {
            template: 'hero-media-bridge',
            regions: [{ id: 'stage', width: 'full', order: 1 }],
          },
          modules: [
            {
              id: 'mod-lab',
              region: 'stage',
              kind: 'compute.panel',
              must_be_visible: true,
              payload: {
                capabilityRef: 'control-stage-lab',
                scene: 'second_order_spectrum',
                feedbackMode: 'open_loop',
                initialParams: { zeta: 0.4, wn: 2.0 },
              },
            },
          ],
          interaction_spec: {
            interaction_kind: 'single_choice',
            activity_cards: [
              {
                id: 'q1',
                prompt: '哪条曲线对应欠阻尼？',
                response_kind: 'choice.single',
                reference_answer: 'B',
                options: [
                  { value: 'A', label: '单调上升无超调' },
                  { value: 'B', label: '衰减振荡后收敛' },
                ],
              },
            ],
          },
        },
      },
    };

    const manifest = normalizeInteractiveRuntimeManifest(raw);
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(1);

    const step = manifest!.steps[0]!;
    expect(step.stageLayout).toBe('hero-media-bridge');
    expect(isRegisteredClassroomStageLayout(step.stageLayout)).toBe(true);
    expect(isRegisteredClassroomStageLayout('unregistered-layout')).toBe(false);
    expect(CLASSROOM_STAGE_LAYOUT_IDS).toHaveLength(9);
    expect(step.stageDurationSec).toBe(180);
    expect(step.mediaBridge?.introVideoFilename).toBe('2-2-intro-video.mp4');
    expect(step.beats).toHaveLength(2);
    expect(step.beats![1]!.regionOverrides?.['mod-video']?.scale).toBe('anchor');
    expect(step.beats![1]!.codeHighlightLines).toEqual([1, 3]);
    expect(step.beats![1]!.formulaActiveLineId).toBe('f-2');
    expect(step.handoutDrawer?.sections[0]?.symbols?.[0]?.symbol).toBe('\\zeta');
    expect(step.speakerNotes?.talkingPoints).toHaveLength(1);

    // Role projection strips speakerNotes and unreleased reference answers for students
    const strippedStudent = stripTeacherOnlyManifestFields(manifest!);
    expect(strippedStudent.steps[0]!.speakerNotes).toBeUndefined();
    expect(strippedStudent.steps[0]!.interactionSpec.activityCards?.[0]?.referenceAnswer).toBeUndefined();
    // Handout drawer remains available to students
    expect(strippedStudent.steps[0]!.handoutDrawer?.sections).toHaveLength(1);

    // Replay or teacher-revealed projection preserves reference answers while still stripping speakerNotes
    const strippedReplay = stripTeacherOnlyManifestFields(manifest!, { preserveReferenceAnswers: true });
    expect(strippedReplay.steps[0]!.speakerNotes).toBeUndefined();
    expect(strippedReplay.steps[0]!.interactionSpec.activityCards?.[0]?.referenceAnswer).toBe('B');
  });

  it('registers control-stage-lab under compute.panel and enforces scene payload validation in registry gate', () => {
    expect(INTERACTIVE_MODULE_COMPUTE_CAPABILITY_DEFINITIONS['control-stage-lab']).toMatchObject({
      capabilityRef: 'control-stage-lab',
    });
    expect(INTERACTIVE_MODULE_COMPUTE_CAPABILITY_DEFINITIONS['control-stage-lab'].description).toContain('Rust/WASM');

    const validManifest: InteractiveRuntimeManifest = {
      contractVersion: 2,
      lessonId: '2-2',
      courseTitle: '时域响应基础',
      courseRouteSegment: 'unit-2-2-time-response',
      previewMode: {},
      mediaPolicy: {},
      telemetryStrategy: '',
      teacherInsightStrategy: '',
      requiredStepFields: [],
      stepOrder: ['step-01'],
      steps: [
        {
          id: 'step-01',
          title: '二阶连续谱',
          stageLayout: 'compute-lab-stage',
          layout: { template: 'compute-lab-stage', regions: [{ id: 'stage', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'lab-1',
              region: 'stage',
              kind: 'compute.panel',
              mustBeVisible: true,
              payload: {
                capabilityRef: 'control-stage-lab',
                scene: 'second_order_spectrum',
                initialParams: { zeta: 0.5, wn: 2 },
              },
            },
          ],
          contentBlocks: {},
          evidenceSequence: [],
          interactionSpec: { interactionKind: 'display' },
          teacherControls: {
            releaseActivity: 'not_applicable',
            openBrowse: 'not_applicable',
            teacherStepReveal: 'not_applicable',
            revealReferenceAnswer: 'not_applicable',
          },
          studentAccess: {},
          teacherInsightSpec: { widgets: [] },
          telemetrySpec: { summaryFields: [], misconceptionTags: [] },
          aiContextSpec: { pageGoal: '', deliveryMode: '' },
          interactiveFigureSpec: {},
          previewContract: { demoPath: '' },
          acceptanceChecks: [],
        },
      ],
    };

    const validResult = evaluateInteractiveModuleRegistryGate({
      manifests: [{ lessonId: '2-2', manifest: validManifest }],
      standardModuleLessonIds: ['2-2'],
      migratedLessonIds: ['2-2'],
    });
    expect(validResult.passed).toBe(true);
    expect(validResult.violations).toEqual([]);

    const invalidManifest: InteractiveRuntimeManifest = {
      ...validManifest,
      steps: [
        {
          ...validManifest.steps[0]!,
          modules: [
            {
              id: 'lab-bad',
              region: 'stage',
              kind: 'compute.panel',
              mustBeVisible: true,
              payload: {
                capabilityRef: 'control-stage-lab',
                scene: 'invalid_scene_name',
              },
            },
          ],
        },
      ],
    };

    const invalidResult = evaluateInteractiveModuleRegistryGate({
      manifests: [{ lessonId: '2-2', manifest: invalidManifest }],
      standardModuleLessonIds: ['2-2'],
      migratedLessonIds: ['2-2'],
    });
    expect(invalidResult.passed).toBe(false);
    expect(invalidResult.violations.some((v) => v.code === 'compute-control-stage-lab-payload-invalid')).toBe(true);
  });
});
