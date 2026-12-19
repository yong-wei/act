import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CLASSROOM_2_COURSES } from '@/features/interactive/classroom-runtime/course-catalog';
import { buildClassroomStepKonlingContext } from '@/features/interactive/classroom-runtime/konling-context';
import { ClassroomMotionRoot } from '@/features/interactive/classroom-runtime/motion-primitives';
import {
  NativeStageDiagram,
  resolveNativeDiagramId,
} from '@/features/interactive/classroom-runtime/native-stage-diagrams';
import {
  ClassroomStageRenderer,
  extractLabConfig,
} from '@/features/interactive/classroom-runtime/stage-layouts';
import type { ClassroomTelemetrySnapshot } from '@/features/interactive/classroom-runtime/types';
import { HandoutBlockHydrator } from '@/features/interactive/handout-reader/handout-block-hydrator';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import {
  resolveFullHandoutSecurity,
  stripLockedHandoutAnswers,
} from '@/lib/interactive-handout/sanitize-student-handout';
import type { InteractiveHandoutBlock, InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import {
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import { getUnit11StepQuickQuestions } from '@/lib/lesson-1-1-ai-contexts';

function buildMultiCardPostManifest(): InteractiveRuntimeManifest {
  const manifest = normalizeInteractiveRuntimeManifest({
    contract_version: 2,
    lesson_id: '1-1',
    course_title: '1-1：自动控制的基本概念与调节机制',
    course_route_segment: 'unit-1-1-see-the-full-picture',
    steps: {
      'step-12': {
        title: '双题后测验收',
        boppps_stage: 'Post-Assessment',
        stage_layout: 'live-poll-arena',
        ai_context_spec: {
          page_goal: '检验静态权衡判断与前馈-反馈结构辨识能力',
          forbidden_scope: ['传递函数', '拉氏变换', 's 平面', '极点', '零点', 'Bode'],
          anti_spoiler: true,
        },
        beats: [
          {
            id: 'b1',
            label: '题 1 审题',
            cue: '先计算逆风与测速跳变夹逼区间',
            visible_module_ids: ['mod-scenario', 'mod-activity'],
          },
          {
            id: 'b2',
            label: '题 2 辨识',
            cue: '区分热水槽甲/乙/丙的开环、负反馈与前馈-反馈结构',
            visible_module_ids: ['mod-scenario', 'mod-activity'],
          },
        ],
        handout_drawer: {
          title: '本幕配套讲义',
          sections: [
            { id: 'sec-ok', title: '核对要点', body: '比较逆风稳态偏差与测速假跳变推力冲击。' },
            { id: 'sec-ans', title: '参考解答与解析', body: '保密答案文本：选 D 才同时满足两项约束。' },
          ],
        },
        telemetry_spec: {
          summary_fields: ['submittedCount'],
          misconception_tags: ['open_loop_as_feedback', 'target_ff_solves_noise_myth'],
        },
        layout: {
          template: 'live-poll-arena',
          regions: [{ id: 'stage', width: 'full', order: 1 }],
        },
        modules: [
          {
            id: 'mod-scenario',
            region: 'stage',
            kind: 'content.scenario',
            must_be_visible: true,
            payload: { summary: '船舶巡航与热水槽工业对比双题后测' },
          },
          {
            id: 'mod-activity',
            region: 'stage',
            kind: 'activity.panel',
            must_be_visible: true,
            payload: { title: '后测双题' },
          },
        ],
        interaction_spec: {
          interaction_kind: 'quiz_group',
          activity_cards: [
            {
              id: 'card-post-1',
              title: '题 1：控制策略权衡',
              prompt: '逆风与测速跳变双约束下应选哪种策略？',
              response_kind: 'choice.single',
              options: [
                { value: 'A', label: '仅提高单 K 到 9', misconception_tag: 'infinite_gain_myth' },
                { value: 'D', label: '按可测扰动前馈 + 温和负反馈 K=2' },
              ],
              reference_answer: 'D',
              explanation: '前馈抵消已知逆风，温和反馈把测速跳变推力控制在限度内。',
            },
            {
              id: 'card-post-2',
              title: '题 2：结构辨识',
              prompt: '同时测量入口冷水温度并按回水偏差微调的热水槽属于哪一类？',
              response_kind: 'choice.single',
              options: [
                { value: 'A', label: '纯开环定时控制' },
                { value: 'C', label: '前馈-反馈复合控制' },
              ],
              reference_answer: 'C',
              explanation: '既前馈补偿来流扰动，又用出口反馈闭环纠偏。',
            },
          ],
        },
      },
    },
  });
  if (!manifest) throw new Error('Expected test manifest to normalize cleanly');
  return manifest;
}

function makeSampleTelemetry(): ClassroomTelemetrySnapshot {
  return {
    sessionId: 'sess-1',
    status: 'ACTIVE',
    totalJoined: 6,
    activeStepId: 'step-12',
    submittedCountForStep: 3,
    submittedCountByCard: { 'card-post-1': 6, 'card-post-2': 3 },
    optionBucketsLearnerCount: 3,
    optionBucketsSuppressed: true,
    optionBucketsByCard: {
      'card-post-1': { cardId: 'card-post-1', learnerCount: 6, suppressed: false, buckets: [] },
      'card-post-2': { cardId: 'card-post-2', learnerCount: 3, suppressed: true, buckets: [] },
    },
    optionBuckets: [],
    pulse: { understoodCount: 4, confusedCount: 0, totalCount: 4, windowSeconds: 60 },
    hotspotBuckets: [],
    scatterPoints: [],
    updatedAt: 1700000000000,
  };
}

describe('Wave 3C UI, native 2026 diagrams, Konling & anti-spoiler guards', () => {
  it('resolves and renders all five 1-1 2026 zero-jargon SVG diagrams without legacy fallback', () => {
    const stepMappings = [
      ['step-01', 'unit-1-1-cruise-hero-2026'],
      ['step-05', 'unit-1-1-open-loop-2026'],
      ['step-06', 'unit-1-1-closed-loop-2026'],
      ['step-09', 'unit-1-1-composite-2026'],
      ['step-13', 'unit-1-1-summary-2026'],
    ] as const;

    for (const [stepId, expectedId] of stepMappings) {
      const resolved = resolveNativeDiagramId(undefined, '1-1', stepId);
      expect(resolved).toBe(expectedId);
      const html = renderToStaticMarkup(
        <ClassroomMotionRoot>
          <NativeStageDiagram diagramId={resolved!} beatIndex={1} />
        </ClassroomMotionRoot>,
      );
      expect(html).toContain('<svg');
      expect(html).toContain(`data-native-diagram="${expectedId}"`);
      expect(html).not.toMatch(/传递函数|拉氏变换|Nomoto|s平面|极点|消除满载/);
    }
  });

  it('renders open-loop diagram-topology without negative-feedback subtraction node and fails closed on empty lab scene', () => {
    const openLoopStep: InteractiveRuntimeStepManifest = {
      id: 'step-05',
      title: '预设固定指令：开环控制结构与盲区',
      bopppsStage: 'Participatory',
      stageLayout: 'diagram-topology-stage',
      beats: [{ id: 'b1', label: '开环直通', cue: '没有回传测速' }],
      layout: { template: 'diagram-topology-stage', regions: [{ id: 'stage', width: 'full', order: 1 }] },
      modules: [
        {
          id: 'mod-open',
          region: 'stage',
          kind: 'visual.blockDiagram',
          mustBeVisible: true,
          payload: {
            hasFeedback: false,
            items: [{ id: 'p1', title: '无测速回传', text: '指令只按静水约定发出' }],
          },
        },
      ],
      contentBlocks: {},
      evidenceSequence: [],
      interactionSpec: { interactionKind: 'display' },
      teacherControls: {
        releaseActivity: 'not_applicable',
        openBrowse: 'teacher_toggle',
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
    };
    const manifest: InteractiveRuntimeManifest = {
      contractVersion: 2,
      lessonId: '1-1',
      courseTitle: '1-1：自动控制的基本概念与调节机制',
      courseRouteSegment: 'unit-1-1-see-the-full-picture',
      previewMode: {},
      mediaPolicy: {},
      telemetryStrategy: '',
      teacherInsightStrategy: '',
      requiredStepFields: [],
      stepOrder: ['step-05'],
      steps: [openLoopStep],
    };

    const html = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={manifest}
          step={openLoopStep}
          stepIndex={4}
          totalSteps={13}
          beatIndex={0}
          role="student"
          mediaBaseUrl="/media/lessons/1-1"
          isActivityReleased={false}
          isAnswerRevealed={false}
        />
      </ClassroomMotionRoot>,
    );

    expect(html).toContain('开环');
    expect(html).not.toContain('反馈通道');

    const badLabCfg = extractLabConfig({
      id: 'mod-missing-scene',
      region: 'stage',
      kind: 'compute.panel',
      mustBeVisible: true,
      payload: {},
    });
    expect(badLabCfg.scene).toBe('');
  });

  it('enforces strict per-card release isolation, authorized reveal, and small-sample suppression in LivePollArenaLayout', () => {
    const teacherManifest = buildMultiCardPostManifest();
    const studentManifest = stripTeacherOnlyManifestFields(teacherManifest);
    const step = studentManifest.steps[0]!;
    expect(step.telemetrySpec.misconceptionTags).toEqual([]);
    expect(step.handoutDrawer?.sections.some((s) => s.title.includes('参考解答'))).toBe(false);

    // Card 1 released only, student tabs to Card 2 -> Card 2 options must stay disabled
    const card2LockedHtml = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={studentManifest}
          step={step}
          stepIndex={11}
          totalSteps={13}
          beatIndex={1}
          role="student"
          mediaBaseUrl="/media/lessons/1-1"
          isActivityReleased={false}
          isAnswerRevealed={false}
          activeCardId="card-post-2"
          activityState={{
            selectedValues: { 'card-post-1': 'D' },
            submitted: true,
            releasedCardIds: ['card-post-1'],
            revealedCardIds: ['card-post-1'],
            revealedAnswersByCard: {
              'card-post-1': {
                referenceAnswer: 'D',
                explanation: '前馈抵消已知逆风，温和反馈把测速跳变推力控制在限度内。',
              },
            },
            submittedCardIds: ['card-post-1'],
          }}
          telemetry={makeSampleTelemetry()}
        />
      </ClassroomMotionRoot>,
    );

    expect(card2LockedHtml).toContain('data-testid="live-poll-card-tabs"');
    expect(card2LockedHtml).toContain('data-testid="live-poll-tab-1"');
    expect(card2LockedHtml).toContain('data-testid="live-poll-tab-2"');
    expect(card2LockedHtml).not.toContain('既前馈补偿来流扰动');
    expect(card2LockedHtml).toContain('disabled=""');
    expect(card2LockedHtml).not.toContain('更新提交');

    // Projection/teacher role with small-sample suppressed card-post-2 renders suppression notice
    const teacherSmallSampleHtml = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={teacherManifest}
          step={teacherManifest.steps[0]!}
          stepIndex={11}
          totalSteps={13}
          beatIndex={1}
          role="teacher"
          mediaBaseUrl="/media/lessons/1-1"
          isActivityReleased={false}
          isAnswerRevealed={false}
          activeCardId="card-post-2"
          telemetry={makeSampleTelemetry()}
        />
      </ClassroomMotionRoot>,
    );
    expect(teacherSmallSampleHtml).toContain('data-testid="live-poll-small-sample-notice"');

    // Switching activeCardId to card-post-1 displays card-post-1 authorized reveal
    const card1RevealedHtml = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={studentManifest}
          step={step}
          stepIndex={11}
          totalSteps={13}
          beatIndex={0}
          role="student"
          mediaBaseUrl="/media/lessons/1-1"
          isActivityReleased={false}
          isAnswerRevealed={false}
          activeCardId="card-post-1"
          activityState={{
            selectedValues: { 'card-post-1': 'D' },
            submitted: false,
            releasedCardIds: ['card-post-1'],
            revealedCardIds: ['card-post-1'],
            revealedAnswersByCard: {
              'card-post-1': {
                referenceAnswer: 'D',
                explanation: '前馈抵消已知逆风，温和反馈把测速跳变推力控制在限度内。',
              },
            },
            submittedCardIds: ['card-post-1'],
          }}
        />
      </ClassroomMotionRoot>,
    );

    expect(card1RevealedHtml).toContain('前馈抵消已知逆风');
  });

  it('strips locked deepdive & quickcheck answers on server and omits answer markdown when deepDiveLocked is active', () => {
    const deepDiveBlock: InteractiveHandoutBlock = {
      id: 'blk-dd-1',
      type: 'deepdive',
      blockKey: 'dd-1-1-exercises',
      title: '分层练习参考解答',
      summary: '包含全部分层习题解答与校验步骤',
      markdown: '机密解答正文：K 必须在 4.5 与 6.0 之间不可兼得。',
      stepIds: ['step-13'],
    };
    const quickCheckBlock: InteractiveHandoutBlock = {
      id: 'blk-qc-1',
      type: 'quickcheck',
      cardId: 'qc-1',
      title: '随堂微检验',
      prompt: '哪种策略能同时抑制逆风与测速抖动？',
      options: [
        { value: 'A', label: 'A. 只增大 K' },
        { value: 'B', label: 'B. 可测扰动前馈 + 温和反馈' },
      ],
      referenceAnswer: 'B',
      explanation: '机密解析：前馈抵消已知逆风。',
      stepIds: ['step-12'],
    };
    const doc: InteractiveHandoutDocument = {
      schemaVersion: 'interactive-handout.v1',
      lessonId: '1-1',
      routeSegment: 'unit-1-1-see-the-full-picture',
      volumeId: 'vol-1',
      volumeTitle: '第一卷',
      title: '1-1 讲义',
      subtitle: '',
      summary: '讲义摘要',
      edition: 'interactive',
      estimatedMinutes: 90,
      charCount: 1000,
      stepMap: {},
      sections: [
        {
          anchorId: 'sec-exercises',
          order: 1,
          level: 2,
          title: '5. 分层练习',
          stepIds: ['step-13'],
          stepRefs: [{ stepId: 'step-13' }],
          blocks: [deepDiveBlock, quickCheckBlock],
          plainText: '机密解答正文：K 必须在 4.5 与 6.0 之间不可兼得。',
        },
      ],
      symbols: [],
      stats: {
        sectionCount: 1,
        labCount: 0,
        quickCheckCount: 1,
        tipCount: 0,
        deepDiveCount: 1,
      },
    };

    const strippedDoc = stripLockedHandoutAnswers(doc, { preserveAnswers: false })!;
    const strippedDeepDive = strippedDoc.sections[0]!.blocks[0]!;
    const strippedQuickCheck = strippedDoc.sections[0]!.blocks[1]!;
    expect(strippedDeepDive.type).toBe('deepdive');
    if (strippedDeepDive.type === 'deepdive') {
      expect(strippedDeepDive.markdown).toBe('');
    }
    if (strippedQuickCheck.type === 'quickcheck') {
      expect(strippedQuickCheck.referenceAnswer).toBe('');
      expect(strippedQuickCheck.explanation).toBe('');
    }
    expect(strippedDoc.sections[0]!.plainText).toBe('');

    const lockedHtml = renderToStaticMarkup(
      <HandoutBlockHydrator
        block={strippedDeepDive}
        widgetOverrides={{}}
        deepDiveLocked
      />,
    );

    expect(lockedHtml).toContain('data-testid="handout-deepdive-locked-dd-1-1-exercises"');
    expect(lockedHtml).not.toContain('机密解答正文');

    const unlockedHtml = renderToStaticMarkup(
      <HandoutBlockHydrator
        block={deepDiveBlock}
        widgetOverrides={{}}
        deepDiveLocked={false}
        antiSpoiler={false}
      />,
    );

    expect(unlockedHtml).not.toContain('data-testid="handout-deepdive-locked-dd-1-1-exercises"');
    expect(unlockedHtml).toContain('展开推演');

    // Kimi P1: full-screen handout reader security projection across all 5 access states
    const activeUnrevealed = resolveFullHandoutSecurity({
      doc,
      actorRole: 'STUDENT',
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: false,
    });
    expect(activeUnrevealed.antiSpoiler).toBe(true);
    expect(activeUnrevealed.deepDiveLocked).toBe(true);
    expect(JSON.stringify(activeUnrevealed.document)).not.toContain('机密解答正文');
    expect(JSON.stringify(activeUnrevealed.document)).not.toContain('机密解析');

    const activePartialReveal = resolveFullHandoutSecurity({
      doc,
      actorRole: 'STUDENT',
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: false,
    });
    expect(activePartialReveal.antiSpoiler).toBe(true);
    expect(activePartialReveal.deepDiveLocked).toBe(true);

    const directAnonymous = resolveFullHandoutSecurity({
      doc,
      hasExplicitSession: false,
    });
    expect(directAnonymous.antiSpoiler).toBe(true);
    expect(directAnonymous.deepDiveLocked).toBe(true);
    expect(JSON.stringify(directAnonymous.document)).not.toContain('机密解答正文');

    const finishedStudent = resolveFullHandoutSecurity({
      doc,
      actorRole: 'STUDENT',
      hasExplicitSession: true,
      sessionBoundAuthorized: true,
      exercisesUnlocked: true,
    });
    expect(finishedStudent.antiSpoiler).toBe(false);
    expect(finishedStudent.deepDiveLocked).toBe(false);
    expect(JSON.stringify(finishedStudent.document)).toContain('机密解答正文');

    const teacherFull = resolveFullHandoutSecurity({
      doc,
      actorRole: 'TEACHER',
      hasExplicitSession: false,
    });
    expect(teacherFull.antiSpoiler).toBe(false);
    expect(teacherFull.deepDiveLocked).toBe(false);
    expect(JSON.stringify(teacherFull.document)).toContain('机密解答正文');
  });

  it('prevents Beat-0 spoilers in Konling, removes premature jargon from registered quickQuestions, and checks catalog', () => {
    const manifest = buildMultiCardPostManifest();
    const step = manifest.steps[0]!;

    const studentCtx = buildClassroomStepKonlingContext({
      manifest,
      step,
      beatIndex: 0,
      activeCardId: 'card-post-1',
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: {
        scene: 'ship_cruise_static_lab',
        params: { K: 2.0 },
        metrics: {},
        staticShipCruise: {
          mode: 'dist_ff_plus_fb',
          K: 2.0,
          windDisturbanceD: -1.0,
          coeffA: 1.8,
          noiseStepDn: 0.2,
          actualSteadySpeed: 9.78,
          windExtraDrop: 0.0,
          noiseAbsDeltaU: 0.4,
          windConstraintMet: true,
          noiseConstraintMet: true,
        },
      },
    });

    expect(studentCtx.systemPromptExtension).toContain('严禁提前引入');
    expect(studentCtx.systemPromptExtension).toContain('传递函数');
    expect(studentCtx.systemPromptExtension).not.toContain('保密答案文本');
    expect(studentCtx.systemPromptExtension).not.toContain('比较逆风稳态偏差');
    expect(studentCtx.systemPromptExtension).not.toContain('热水槽属于哪一类');
    expect(studentCtx.systemPromptExtension).toContain('逆风额外掉速=0.00 节');
    expect(studentCtx.systemPromptExtension).toContain('防剧透');

    // Registered lesson-1-1-ai-contexts & course-ai-contexts must be 100% free of premature jargon
    const qqStep02 = getUnit11StepQuickQuestions('step-02');
    expect(JSON.stringify(qqStep02)).not.toMatch(/微分方程|复变函数|传递函数|拉氏变换|极点|Bode|Nomoto/);
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-1-1']?.courseMeta.courseTitle).toBe('1-1：自动控制的基本概念与调节机制');
    expect(COURSE_AI_CONTEXT_REGISTRY['unit-1-1']?.courseMeta.courseDescription).not.toMatch(/传递函数|根轨迹|频域/);

    const catalog11 = CLASSROOM_2_COURSES['unit-1-1-see-the-full-picture'];
    expect(catalog11).toBeDefined();
    expect(catalog11?.lessonId).toBe('1-1');
    expect(catalog11?.subtitle).not.toMatch(/Nomoto|s域|极点|传递函数/);
  });
});
