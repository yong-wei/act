import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import {
  CLASSROOM_STAGE_LAYOUT_IDS,
  type ClassroomStageLayoutId,
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import {
  advanceClickerPosition,
  computeStageScale,
  resolveBeatVisualState,
  resolveNextPreviewTarget,
  retreatClickerPosition,
} from '@/features/interactive/classroom-runtime/beat-choreography';
import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import {
  buildClassroomEntryKonlingContext,
  buildClassroomStepKonlingContext,
} from '@/features/interactive/classroom-runtime/konling-context';
import { ClassroomMotionRoot } from '@/features/interactive/classroom-runtime/motion-primitives';
import {
  NativeStageDiagram,
  resolveNativeDiagramId,
} from '@/features/interactive/classroom-runtime/native-stage-diagrams';
import { ClassroomStageRenderer } from '@/features/interactive/classroom-runtime/stage-layouts';
import {
  anonymizeTelemetryForProjection,
  persistTeacherSyncMutation,
  type ClassroomStageSyncPayload,
} from '@/features/interactive/classroom-runtime/types';

function makeStep(layout: string, overrides?: Partial<InteractiveRuntimeStepManifest>): InteractiveRuntimeStepManifest {
  return {
    id: `step-${layout}`,
    title: `测试幕：${layout}`,
    bopppsStage: 'Participatory',
    stageLayout: layout,
    beats: [
      {
        id: 'b1',
        label: '第 1 拍',
        cue: '观察关键变化',
        formulaLineIds: ['f1'],
        formulaActiveLineId: 'f1',
        codeHighlightLines: [1, 2],
      },
      {
        id: 'b2',
        label: '第 2 拍',
        cue: '揭示公式结论',
        formulaLineIds: ['f1', 'f2'],
        formulaActiveLineId: 'f2',
        codeHighlightLines: [3],
      },
    ],
    handoutDrawer: {
      title: '深读讲义',
      sections: [{ id: 's1', title: '推导补充', body: '完整推导正文' }],
    },
    layout: { template: layout, regions: [{ id: 'stage', width: 'full', order: 1 }] },
    modules: [
      {
        id: 'mod-formula',
        region: 'stage',
        kind: 'visual.derivationStage',
        mustBeVisible: true,
        payload: {
          formulaLines: [
            {
              id: 'f1',
              label: '步骤 1',
              tokens: [
                { id: 't1', latex: 'G(s)=', colorRole: 'known' },
                { id: 't2', latex: '\\frac{\\omega_n^2}{s^2+2\\zeta\\omega_n s+\\omega_n^2}', colorRole: 'transform' },
              ],
            },
            {
              id: 'f2',
              label: '步骤 2',
              tokens: [
                { id: 't3', latex: 'M_p=e^{-\\pi\\zeta/\\sqrt{1-\\zeta^2}}', colorRole: 'result' },
              ],
            },
          ],
          source: 'G = tf(4, [1 2 4]);\nstep(G);\ngrid on;',
          items: [{ id: 'p1', title: '核心要点', text: '阻尼比决定超调大小' }],
          left: { title: '开环方案', points: ['无反馈校正'] },
          right: { title: '闭环方案', points: ['误差驱动抑制扰动'] },
        },
      },
    ],
    contentBlocks: {},
    evidenceSequence: [],
    interactionSpec: {
      interactionKind: 'single_choice',
      activityCards: [
        {
          id: 'c1',
          prompt: '增大阻尼比 ζ 时，超调量如何变化？',
          responseKind: 'choice.single',
          submitScope: 'step',
          layoutSpan: 'full',
          referenceAnswer: 'B',
          options: [
            { value: 'A', label: '增大' },
            { value: 'B', label: '减小' },
          ],
        },
      ],
    },
    teacherControls: {
      releaseActivity: 'teacher_toggle',
      openBrowse: 'teacher_toggle',
      teacherStepReveal: 'not_applicable',
      revealReferenceAnswer: 'teacher_toggle',
    },
    studentAccess: {},
    teacherInsightSpec: { widgets: [] },
    telemetrySpec: { summaryFields: [], misconceptionTags: [] },
    aiContextSpec: { pageGoal: 'test', deliveryMode: 'classroom' },
    interactiveFigureSpec: {},
    previewContract: { demoPath: '' },
    acceptanceChecks: [],
    ...overrides,
  };
}

describe('Classroom 2.0 stage viewport, theme tokens, motion beats, layouts & compute lab', () => {
  it('defines light and dark precision editorial tokens in globals.css', () => {
    const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8');
    expect(css).toContain('[data-classroom-stage]');
    expect(css).toContain('.light [data-classroom-stage]');
    expect(css).toContain('.dark [data-classroom-stage]');
    for (const token of [
      '--stage-bg',
      '--stage-surface',
      '--stage-ink',
      '--stage-accent',
      '--stage-stable',
      '--stage-unstable',
      '--stage-formula-known',
      '--stage-formula-transform',
      '--stage-formula-cancel',
      '--stage-formula-target',
      '--stage-formula-result',
    ]) {
      expect(css, token).toContain(token);
    }
  });

  it('computes uniform proportional 16:9 scale without distortion across viewports', () => {
    expect(computeStageScale(1920, 1080)).toEqual({
      scale: 1.2,
      renderedWidth: 1920,
      renderedHeight: 1080,
    });
    expect(computeStageScale(1280, 800)).toEqual({
      scale: 0.8,
      renderedWidth: 1280,
      renderedHeight: 720,
    });
    expect(computeStageScale(800, 900)).toEqual({
      scale: 0.5,
      renderedWidth: 800,
      renderedHeight: 450,
    });
  });

  it('advances and retreats clicker state smoothly across beats and steps', () => {
    const step1 = makeStep('split-visual-explain', { id: 'step-01' });
    const step2 = makeStep('formula-assembly-theater', { id: 'step-02' });
    const manifest: InteractiveRuntimeManifest = {
      contractVersion: 2,
      lessonId: '2-2',
      courseTitle: '时域响应基础',
      courseRouteSegment: 'unit-2-2-time-domain-response',
      previewMode: {},
      mediaPolicy: {},
      telemetryStrategy: '',
      teacherInsightStrategy: '',
      requiredStepFields: [],
      stepOrder: ['step-01', 'step-02'],
      steps: [step1, step2],
    };

    expect(advanceClickerPosition(manifest, 0, 0)).toEqual({ stepIndex: 0, stepId: 'step-01', beatIndex: 1 });
    expect(advanceClickerPosition(manifest, 0, 1)).toEqual({ stepIndex: 1, stepId: 'step-02', beatIndex: 0 });
    expect(advanceClickerPosition(manifest, 1, 1)).toBeNull();

    expect(retreatClickerPosition(manifest, 1, 0)).toEqual({ stepIndex: 0, stepId: 'step-01', beatIndex: 1 });
    expect(retreatClickerPosition(manifest, 0, 1)).toEqual({ stepIndex: 0, stepId: 'step-01', beatIndex: 0 });
    expect(retreatClickerPosition(manifest, 0, 0)).toBeNull();

    const preview1 = resolveNextPreviewTarget(manifest, 0, 0);
    expect(preview1.kind).toBe('next-beat');
    expect(preview1.beatIndex).toBe(1);
    const preview2 = resolveNextPreviewTarget(manifest, 0, 1);
    expect(preview2.kind).toBe('next-step');
    expect(preview2.step?.id).toBe('step-02');

    const beatState = resolveBeatVisualState(step1, 1);
    expect(beatState.formulaActiveLineId).toBe('f2');
    expect(beatState.codeHighlightLines.has(3)).toBe(true);
  });

  it('renders all 9 registered semantic stage layouts and fails closed on unregistered layout ids', () => {
    const manifest = {
      contractVersion: 2,
      lessonId: '2-2',
      courseTitle: '时域响应基础',
      courseRouteSegment: 'unit-2-2-time-domain-response',
      previewMode: {},
      mediaPolicy: {},
      telemetryStrategy: '',
      teacherInsightStrategy: '',
      requiredStepFields: [],
      stepOrder: [],
      steps: [],
    } satisfies InteractiveRuntimeManifest;

    for (const layoutId of CLASSROOM_STAGE_LAYOUT_IDS as readonly ClassroomStageLayoutId[]) {
      const step = makeStep(layoutId);
      const html = renderToStaticMarkup(
        <ClassroomMotionRoot>
          <ClassroomStageRenderer
            manifest={manifest}
            step={step}
            stepIndex={0}
            totalSteps={13}
            beatIndex={0}
            role="teacher"
            mediaBaseUrl="/api/course-assets/lessons/2-2"
            isActivityReleased={true}
            isAnswerRevealed={false}
          />
        </ClassroomMotionRoot>,
      );
      expect(html, layoutId).toContain(`data-stage-layout="${layoutId}"`);
      expect(html, layoutId).not.toContain('unregistered-stage-layout-error');
    }

    const badStep = makeStep('unknown-custom-layout');
    const badHtml = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={manifest}
          step={badStep}
          stepIndex={0}
          totalSteps={13}
          beatIndex={0}
          role="teacher"
          mediaBaseUrl="/api/course-assets/lessons/2-2"
          isActivityReleased={false}
          isAnswerRevealed={false}
        />
      </ClassroomMotionRoot>,
    );
    expect(badHtml).toContain('unregistered-stage-layout-error');
  });

  it('builds authoritative Rust/WASM ControlAnalysisRequest for all control-stage-lab scenes and anonymizes projection telemetry', () => {
    const req1 = buildControlStageLabRequest('first_order_anchor', { K: 2.0, T: 1.5, zeta: 0.5, wn: 2, gain: 1 });
    expect(req1.feedbackMode).toBe('open_loop');
    expect(req1.includeTeachingAnnotations).toBe(true);
    expect(req1.plant.numerator).toEqual([2.0]);
    expect(req1.plant.denominator).toEqual([1.5, 1]);

    const req2 = buildControlStageLabRequest('second_order_spectrum', { K: 1, T: 1, zeta: 0.4, wn: 3, gain: 1 });
    expect(req2.feedbackMode).toBe('open_loop');
    expect(req2.plant.numerator).toEqual([9]);
    expect(req2.plant.denominator).toEqual([1, 2.4, 9]);

    const req3 = buildControlStageLabRequest('three_domain_ship', { K: 1, T: 1, zeta: 0.4, wn: 2, gain: 2.5 });
    expect(req3.feedbackMode).toBe('unity_feedback');
    expect(req3.structures[0]?.params.k).toBe(2.5);
    expect(req3.rootLocus?.currentGain).toBe(2.5);

    const anonymized = anonymizeTelemetryForProjection({
      sessionId: 'sess-1',
      status: 'ACTIVE',
      totalJoined: 42,
      activeStepId: 'step-09',
      submittedCountForStep: 35,
      optionBuckets: [],
      hotspotBuckets: [],
      scatterPoints: [{ zeta: 0.6, wn: 3.5, satisfied: true, studentName: '张三' }],
      pulse: { windowSec: 60, understoodCount: 30, confusedCount: 4, confusedRatio: 0.12, updatedAt: 1 },
      roster: [{ userId: 'u1', name: '张三', submittedStepIds: ['step-09'], lastActiveAt: null }],
      updatedAt: 1,
    });
    expect(anonymized.roster).toBeUndefined();
    expect(anonymized.scatterPoints[0]).toEqual({ zeta: 0.6, wn: 3.5, satisfied: true });
    expect('studentName' in anonymized.scatterPoints[0]!).toBe(false);
  });

  it('builds rich Konling context per step/entry and resolves native animated SVG diagrams', () => {
    const step = makeStep('compute-lab-stage', { id: 'step-06' });
    const manifest: InteractiveRuntimeManifest = {
      contractVersion: 2,
      lessonId: '1-1',
      courseTitle: '1-1：看见控制全貌',
      courseRouteSegment: 'unit-1-1-see-the-full-picture',
      previewMode: {},
      mediaPolicy: {},
      telemetryStrategy: '',
      teacherInsightStrategy: '',
      requiredStepFields: [],
      stepOrder: ['step-06'],
      steps: [step],
    };

    const stepCtx = buildClassroomStepKonlingContext({
      manifest,
      step,
      beatIndex: 1,
      role: 'student',
      isAnswerRevealed: false,
      liveLabSummary: {
        scene: 'three_domain_ship',
        params: { K: 3.2 },
        metrics: {
          riseTimeSec: 0.72,
          peakTimeSec: 1.45,
          overshootPct: 38.4,
          settlingTimeSec: 6.1,
          phaseMarginDeg: 32.5,
        },
      },
    });
    expect(stepCtx.courseId).toBe('unit-1-1-see-the-full-picture-v1');
    expect(stepCtx.quickQuestions?.length).toBeGreaterThanOrEqual(2);
    expect(stepCtx.systemPromptExtension).toContain('K=3.20');
    expect(stepCtx.systemPromptExtension).toContain('防剧透');

    const entryCtx = buildClassroomEntryKonlingContext(manifest, '全课入口');
    expect(entryCtx.stepId).toBe('course-entry');
    expect(entryCtx.systemPromptExtension).toContain('1-1：看见控制全貌');

    expect(resolveNativeDiagramId(undefined, '1-1', 'step-01')).toBe('unit-1-1-cruise-hero-2026');
    expect(resolveNativeDiagramId(undefined, '1-1', 'step-05')).toBe('unit-1-1-open-loop-2026');
    expect(resolveNativeDiagramId(undefined, '1-1', 'step-06')).toBe('unit-1-1-closed-loop-2026');
    expect(resolveNativeDiagramId(undefined, '1-1', 'step-09')).toBe('unit-1-1-composite-2026');
    expect(resolveNativeDiagramId(undefined, '1-1', 'step-13')).toBe('unit-1-1-summary-2026');

    for (const [asset, expectedId] of [
      ['unit-1-1-cruise-hero-2026', 'unit-1-1-cruise-hero-2026'],
      ['1-1-ship-open-loop-2026.webp', 'unit-1-1-open-loop-2026'],
      ['1-1-ship-closed-loop-2026.webp', 'unit-1-1-closed-loop-2026'],
      ['1-1-ship-composite-2026.webp', 'unit-1-1-composite-2026'],
      ['unit-1-1-summary-2026', 'unit-1-1-summary-2026'],
      ['2-2-ship-01-three-case-time-response-gallery.png', 'unit-2-2-hero'],
      ['2-2-td-01-time-domain-input-response-overview.svg', 'unit-2-2-test-inputs'],
      ['2-2-info.png', 'unit-2-2-infograph'],
    ] as const) {
      const resolved = resolveNativeDiagramId(asset);
      expect(resolved).toBe(expectedId);
      const svgHtml = renderToStaticMarkup(
        <ClassroomMotionRoot>
          <NativeStageDiagram diagramId={resolved!} beatIndex={1} />
        </ClassroomMotionRoot>,
      );
      expect(svgHtml).toContain('<svg');
      expect(svgHtml).toContain(`data-native-diagram="${expectedId}"`);
    }
  });

  it('renders switchable multi-figure tabs in split-visual-explain without dropping right-hand cardSet content', () => {
    const multiFigureStep: InteractiveRuntimeStepManifest = {
      ...makeStep('split-visual-explain', { id: 'step-multi-fig' }),
      modules: [
        {
          id: 'fig-1',
          region: 'split-visual',
          kind: 'content.figure',
          title: '主对比图一',
          mustBeVisible: true,
          payload: { diagramRef: '4-6-hybrid-search-convergence' },
        },
        {
          id: 'fig-2',
          region: 'split-visual',
          kind: 'content.figure',
          title: '延伸验证图二',
          mustBeVisible: true,
          payload: { diagramRef: '4-6-combo-control-effects' },
        },
        {
          id: 'explain-cards',
          region: 'split-explain',
          kind: 'content.cardSet',
          title: '核心要点',
          mustBeVisible: true,
          payload: {
            summary: '多图切换右侧要点摘要',
            items: [{ id: 'k1', title: '要点一', text: '保证全部挂载图示可切换浏览' }],
          },
        },
      ],
    };

    const multiManifest = {
      contractVersion: 2,
      lessonId: '4-6',
      courseTitle: '场景迁移、结构边界与统一编码搜索',
      courseRouteSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding',
      previewMode: {},
      mediaPolicy: {},
      telemetryStrategy: '',
      teacherInsightStrategy: '',
      requiredStepFields: [],
      stepOrder: ['step-multi-fig'],
      steps: [multiFigureStep],
    } satisfies InteractiveRuntimeManifest;

    const html = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={multiManifest}
          step={multiFigureStep}
          stepIndex={0}
          totalSteps={1}
          beatIndex={0}
          mediaBaseUrl=""
          role="student"
          isActivityReleased={false}
          isAnswerRevealed={false}
        />
      </ClassroomMotionRoot>,
    );

    expect(html).toContain('data-testid="split-visual-media-tabs"');
    expect(html).toContain('role="tab"');
    expect(html).toContain('主对比图一');
    expect(html).toContain('延伸验证图二');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('多图切换右侧要点摘要');
    expect(html).toContain('保证全部挂载图示可切换浏览');

    const fourTab47Step: InteractiveRuntimeStepManifest = {
      ...makeStep('split-visual-explain', { id: 'step-03' }),
      modules: [
        { id: 'step-03-svg', region: 'split-visual', kind: 'content.figure', title: '三段因果链可化简框图', mustBeVisible: true, payload: { diagramRef: '4-7-segmented-identification-block' } },
        { id: 'step-03-gr', region: 'split-visual', kind: 'content.figure', title: '舵机惯性 Tr=1.10 s 辨识', mustBeVisible: true, payload: { diagramRef: '4-7-rudder-actuator-step-id' } },
        { id: 'step-03-gh', region: 'split-visual', kind: 'content.figure', title: '船体惯性 Th=42.0 s 辨识', mustBeVisible: true, payload: { diagramRef: '4-7-hull-yaw-step-id' } },
        { id: 'step-03-gd', region: 'split-visual', kind: 'content.figure', title: '扰动入口 Gd(s) 边界对比', mustBeVisible: true, payload: { diagramRef: '4-7-disturbance-step-id' } },
        { id: 'step-03-cards', region: 'split-explain', kind: 'content.cardSet', title: '分段辨识结构', mustBeVisible: true, payload: { summary: '4-7 分段因果链摘要', items: [{ id: 'i1', title: '三步定参', text: 'Tr=1.10, Th=42.0, Kh=0.0700' }] } },
      ],
    };
    const fourTabHtml = renderToStaticMarkup(
      <ClassroomMotionRoot>
        <ClassroomStageRenderer
          manifest={{ ...multiManifest, lessonId: '4-7', courseRouteSegment: 'unit-4-7-destroyer-hifi-design-closure', stepOrder: ['step-03'], steps: [fourTab47Step] }}
          step={fourTab47Step}
          stepIndex={0}
          totalSteps={1}
          beatIndex={0}
          mediaBaseUrl=""
          role="student"
          isActivityReleased={false}
          isAnswerRevealed={false}
        />
      </ClassroomMotionRoot>,
    );
    expect(fourTabHtml).toContain('三段因果链可化简框图');
    expect(fourTabHtml).toContain('舵机惯性 Tr=1.10 s 辨识');
    expect(fourTabHtml).toContain('船体惯性 Th=42.0 s 辨识');
    expect(fourTabHtml).toContain('扰动入口 Gd(s) 边界对比');
    expect(fourTabHtml).toContain('4-7 分段因果链摘要');
  });

  it('rebases against pre-mutation baseline during pre-read and retries 409 conflicts without losing concurrent device updates (P1-02-B)', async () => {
    const prevAuthoritative: ClassroomStageSyncPayload = {
      activeStepId: 'step-01',
      activeBeatIndex: 0,
      activeOverlay: 'none',
      countdownEndsAt: null,
      releasedStepIds: [],
      revealedStepIds: [],
      releasedCardIds: [],
      revealedCardIds: [],
      stepRevealProgress: {},
      openBrowse: false,
      updatedAt: 1000,
    };
    const updater = (prev: ClassroomStageSyncPayload): ClassroomStageSyncPayload => ({
      ...prev,
      countdownEndsAt: 9000,
    });
    const optimisticNext: ClassroomStageSyncPayload = {
      ...updater(prevAuthoritative),
      updatedAt: 1600,
    };

    const postedBodies: Array<{ expectedUpdatedAt: number | null; data: ClassroomStageSyncPayload }> = [];
    const resolvedSnapshots: ClassroomStageSyncPayload[] = [];
    const fetchSpy = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('scope=projection') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify({
          teacherSync: {
            data: {
              ...prevAuthoritative,
              activeStepId: 'step-12',
              releasedStepIds: ['step-12'],
              updatedAt: 1500,
            },
          },
        }), { status: 200 });
      }
      const parsed = JSON.parse(String(init?.body ?? '{}')) as {
        expectedUpdatedAt: number | null;
        data: ClassroomStageSyncPayload;
      };
      postedBodies.push(parsed);
      if (postedBodies.length === 1) {
        return new Response(JSON.stringify({
          error: 'Teacher sync state is stale',
          serverUpdatedAt: 1700,
          teacherSync: {
            data: {
              ...prevAuthoritative,
              activeStepId: 'step-12',
              releasedStepIds: ['step-12'],
              revealedStepIds: ['step-12'],
              updatedAt: 1700,
            },
          },
        }), { status: 409 });
      }
      return new Response(JSON.stringify({ id: 'saved' }), { status: 200 });
    });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    try {
      await persistTeacherSyncMutation({
        sessionId: 'sess-concurrent',
        lessonId: '1-1',
        firstStepId: 'step-01',
        prevAuthoritative,
        optimisticNext,
        updater,
        applyResolved: (resolved) => {
          resolvedSnapshots.push(resolved);
        },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(postedBodies).toHaveLength(2);
    expect(postedBodies[0]!.expectedUpdatedAt).toBe(1500);
    expect(postedBodies[0]!.data.releasedStepIds).toEqual(['step-12']);
    expect(postedBodies[0]!.data.countdownEndsAt).toBe(9000);
    expect(postedBodies[1]!.expectedUpdatedAt).toBe(1700);
    expect(postedBodies[1]!.data.releasedStepIds).toEqual(['step-12']);
    expect(postedBodies[1]!.data.revealedStepIds).toEqual(['step-12']);
    expect(postedBodies[1]!.data.countdownEndsAt).toBe(9000);
    const finalResolved = resolvedSnapshots[resolvedSnapshots.length - 1]!;
    expect(finalResolved.revealedStepIds).toEqual(['step-12']);
    expect(finalResolved.countdownEndsAt).toBe(9000);
  });

  it('rolls back local state to last confirmed server snapshot when all 409 conflict retries are exhausted', async () => {
    const prevAuthoritative: ClassroomStageSyncPayload = {
      activeStepId: 'step-01',
      activeBeatIndex: 0,
      activeOverlay: 'none',
      countdownEndsAt: null,
      releasedStepIds: [],
      revealedStepIds: [],
      releasedCardIds: [],
      revealedCardIds: [],
      stepRevealProgress: {},
      openBrowse: false,
      updatedAt: 1000,
    };
    const updater = (prev: ClassroomStageSyncPayload): ClassroomStageSyncPayload => ({
      ...prev,
      countdownEndsAt: 9000,
    });
    const optimisticNext: ClassroomStageSyncPayload = {
      ...updater(prevAuthoritative),
      updatedAt: 1600,
    };

    const resolvedSnapshots: ClassroomStageSyncPayload[] = [];
    const fetchSpy = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('scope=projection') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify({
          teacherSync: {
            data: { ...prevAuthoritative, activeStepId: 'step-11', updatedAt: 1500 },
          },
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        error: 'conflict',
        serverUpdatedAt: 1800,
        teacherSync: {
          data: {
            ...prevAuthoritative,
            activeStepId: 'step-12',
            releasedStepIds: ['step-12'],
            countdownEndsAt: null,
            updatedAt: 1800,
          },
        },
      }), { status: 409 });
    });

    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    try {
      await persistTeacherSyncMutation({
        sessionId: 'sess-exhaust',
        lessonId: '1-1',
        firstStepId: 'step-01',
        prevAuthoritative,
        optimisticNext,
        updater,
        applyResolved: (resolved) => {
          resolvedSnapshots.push(resolved);
        },
      });
    } finally {
      globalThis.fetch = originalFetch;
    }

    const finalState = resolvedSnapshots[resolvedSnapshots.length - 1]!;
    expect(finalState.updatedAt).toBe(1800);
    expect(finalState.activeStepId).toBe('step-12');
    expect(finalState.releasedStepIds).toEqual(['step-12']);
    expect(finalState.countdownEndsAt).toBeNull();
  });
});
