import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { loadLessonRuntimeEntry } from '@/lib/course-bundle';
import { normalizeInteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';
import {
  renderInteractiveLessonLayout,
  renderInteractiveManifestStep,
  type InteractiveLayoutRegionNode,
  type InteractiveRuntimeStepManifest,
} from '@/features/interactive/shared/manifest-runtime/layout-renderer';
import { createManifestContentModuleRegistry } from '@/features/interactive/shared/manifest-runtime/content-renderers';
import {
  createManifestStudentActivityRegistry,
  createManifestTeacherActivityRegistry,
  getInteractiveRevealLayerCount,
  renderStudentInteractiveActivity,
  renderTeacherInteractiveActivity,
  type ManifestStepResponse,
} from '@/features/interactive/shared/manifest-runtime/activity-renderers';

vi.mock('server-only', () => ({}));

const repoRoot = process.cwd();

describe('interactive runtime manifest', () => {
  it('names short-text and multi-select form controls with their card ids', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'form-control-name-test',
      steps: {
        'step-test': {
          title: '表单字段名称测试',
          layout: { template: 'stacked_regions', regions: [] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'short-answer-card',
                prompt: '写出判断依据。',
                response_kind: 'text.short',
                submit_scope: 'per_card',
              },
              {
                id: 'multi-select-card',
                prompt: '选择所有适用项。',
                response_kind: 'choice.multi',
                options: ['A', 'B'],
                submit_scope: 'per_card',
              },
            ],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;
    const html = renderToStaticMarkup(renderStudentInteractiveActivity({
      registry: createManifestStudentActivityRegistry(),
      step: { id: step.id },
      stepManifest: step,
      released: true,
      browseEnabled: true,
      answerVisible: false,
      revealProgress: 0,
      onSubmit: () => undefined,
    }));

    expect(html).toContain('<textarea aria-label="写出判断依据。" name="short-answer-card"');
    expect(html.match(/name="multi-select-card"/g)).toHaveLength(2);
  });

  it('blocks browse-required non-quiz activities until the teacher opens browse', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-worked-example': {
          title: '例题显影',
          layout: { template: 'stacked_regions', regions: [] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'worked_example_reveal',
            activity_cards: [{
              id: 'example-answer',
              title: '例题判断',
              prompt: '先判断再查看显影。',
              response_kind: 'choice.single',
              options: ['A', 'B'],
              submit_scope: 'per_card',
              layout_span: 'full',
            }],
          },
          student_access: { browse_required: true },
        },
      },
    });
    const step = manifest!.steps[0]!;
    const html = renderToStaticMarkup(renderStudentInteractiveActivity({
      registry: createManifestStudentActivityRegistry(),
      step: { id: step.id },
      stepManifest: step,
      released: true,
      browseEnabled: false,
      answerVisible: false,
      revealProgress: 0,
      onSubmit: () => undefined,
    }));

    expect(html).toContain('教师尚未开放浏览');
    expect(html).not.toContain('先判断再查看显影');
  });

  it('ships the reviewed 4-3 runtime with an interactive manifest path and loads the Classroom 2.0 v2 manifest', async () => {
    const lessonJson = JSON.parse(
      readFileSync(join(repoRoot, 'course-content/runtime/lessons/4-3/lesson.json'), 'utf8'),
    ) as {
      interactive_manifest_path?: string;
    };

    expect(lessonJson.interactive_manifest_path).toBe('/course-runtime/lessons/4-3/interactive-manifest.json');

    const runtime = await loadLessonRuntimeEntry('4-3');

    expect(runtime.interactiveManifest).toBeDefined();
    expect(runtime.interactiveManifest?.lessonId).toBe('4-3');
    expect(runtime.interactiveManifest?.contractVersion).toBe(2);
    expect(runtime.interactiveManifest?.steps).toHaveLength(13);
    expect(runtime.interactiveManifest?.steps[0]?.modules.map((module) => module.kind)).toEqual([
      'content.figure',
      'content.rich',
    ]);
  });

  it('renders template regions through the shared layout registry in region order instead of course-local step switches', () => {
    const step = {
      id: 'step-01',
      title: '共享模板测试页',
      layout: {
        template: 'stacked_regions',
        regions: [
          { id: 'region-b', width: 'full', order: 2 },
          { id: 'region-a', width: 'full', order: 1 },
        ],
      },
    } as InteractiveRuntimeStepManifest;

    const regionNodes: InteractiveLayoutRegionNode[] = [
      { moduleId: 'module-b', regionId: 'region-b', node: createElement('div', null, 'module-b') },
      { moduleId: 'module-a', regionId: 'region-a', node: createElement('div', null, 'module-a') },
    ];

    const html = renderToStaticMarkup(renderInteractiveLessonLayout({ step, regionNodes }));

    expect(html.indexOf('module-a')).toBeLessThan(html.indexOf('module-b'));
    expect(html).toContain('data-template="stacked_regions"');
  });

  it('keeps extended Rust figure and structured submission fields in the normalized manifest', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-11': {
          title: 'Rust 面板字段测试',
          layout: { template: 'stacked_regions', regions: [] },
          modules: [],
          content_blocks: {},
          interactive_figure_spec: {
            kind: 'rust_turning_radius_panel',
            required: true,
            fallback_allowed: false,
            displayed_cases_policy: 'single_current_radius_only',
            controls: [{ id: 'R_m', min: 35, max: 160, default: 140, step: 5 }],
            dynamic_outputs: ['d_start_m', 'max_delta_deg'],
          },
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'turning-radius-submit',
                prompt: '提交规划半径和最大舵角。',
                response_kind: 'fill_text',
                structured_fields: ['R_m', 'max_delta_deg', 'safety_constraint_satisfied'],
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    expect(step!.interactiveFigureSpec.kind).toBe('rust_turning_radius_panel');
    expect(step!.interactiveFigureSpec.fallback_allowed).toBe(false);
    expect(step!.interactiveFigureSpec.displayed_cases_policy).toBe('single_current_radius_only');
    expect(step!.interactiveFigureSpec.controls).toEqual([
      { id: 'R_m', min: 35, max: 160, default: 140, step: 5 },
    ]);
    expect(step!.interactionSpec.activityCards?.[0]?.structuredFields).toEqual([
      'R_m',
      'max_delta_deg',
      'safety_constraint_satisfied',
    ]);
  });

  it('renders static 3D surface compute panels through the shared content registry', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'fixture-lesson',
      steps: {
        'step-01': {
          title: '静态曲面测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'static-surface',
              region: 'main',
              kind: 'compute.panel',
              must_be_visible: true,
              payload: {
                capabilityRef: 'static-surface-3d',
                title: '极点幅值曲面',
                caption: '拖拽旋转，滚轮缩放。',
                data: { url: '/course-runtime/lessons/1-2/media/generated-data/pole-magnitude-surface.json' },
                axes: {
                  x: { label: '实部 σ' },
                  y: { label: '虚部 jω' },
                  z: { label: '20log10|G(s)|' },
                },
                colorScale: { label: '幅值 dB', min: -20, max: 60 },
                defaultCamera: { position: [3, 3, 2], target: [0, 0, 0], zoom: 1 },
                fallback: {
                  image: '/course-runtime/lessons/1-2/media/1-2-fig-08-magnitude-surface.png',
                  alt: '船舶传递函数极点幅值曲面的静态图',
                },
              },
            },
          ],
          content_blocks: {},
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(html).toContain('data-static-surface-3d-panel="static-surface"');
    expect(html).toContain('极点幅值曲面');
    expect(html).toContain('拖拽旋转，滚轮缩放。');
    expect(html).toContain('重置视角');
    expect(html).toContain('1-2-fig-08-magnitude-surface.png');
    expect(html).toContain('data-static-surface-viewport="matlab-figure"');
    expect(html).toContain('data-static-surface-view-action="auto-rotate"');
    expect(html).toContain('自动旋转');
  });

  it('passes inline regular-grid surface data through the shared static 3D renderer', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'fixture-lesson',
      steps: {
        'step-01': {
          title: '内联曲面测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'inline-static-surface',
              region: 'main',
              kind: 'compute.panel',
              must_be_visible: true,
              payload: {
                capabilityRef: 'static-surface-3d',
                title: '内联幅值曲面',
                data: {
                  regularGrid: {
                    x: [-2, 0, 2],
                    y: [-1, 1],
                    values: [
                      [8, 18, 8],
                      [6, 12, 6],
                    ],
                  },
                },
                axes: {
                  x: { label: '实部 σ' },
                  y: { label: '虚部 jω' },
                  z: { label: '20log10|G(s)|' },
                },
                colorScale: { label: '幅值 dB', min: 0, max: 20 },
                defaultCamera: { position: [3, 3, 2], target: [0, 0, 0], zoom: 1 },
                fallback: {
                  image: '/course-runtime/lessons/1-2/media/1-2-fig-08-magnitude-surface.png',
                  alt: '内联曲面的静态图',
                },
              },
            },
          ],
          content_blocks: {},
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(html).toContain('data-static-surface-3d-panel="inline-static-surface"');
    expect(html).toContain('内联幅值曲面');
    expect(html).toContain('内联曲面的静态图');
  });

  it('routes static 3D compute panels that use the canonical capability payload field', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'fixture-lesson',
      steps: {
        'step-01': {
          title: '能力字段测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'canonical-capability-surface',
              region: 'main',
              kind: 'compute.panel',
              must_be_visible: true,
              payload: {
                capability: 'static-surface-3d',
                title: 'canonical capability surface',
                data: { url: '/course-runtime/lessons/1-2/media/generated-data/pole-magnitude-surface.json' },
                axes: {
                  x: { label: '实部 σ' },
                  y: { label: '虚部 jω' },
                  z: { label: '20log10|G(s)|' },
                },
                colorScale: { label: '幅值 dB', min: -20, max: 60 },
                defaultCamera: { position: [3, 3, 2], target: [0, 0, 0], zoom: 1 },
                fallback: {
                  image: '/course-runtime/lessons/1-2/media/1-2-fig-08-magnitude-surface.png',
                  alt: 'canonical capability surface fallback',
                },
              },
            },
          ],
          content_blocks: {},
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(html).toContain('data-static-surface-3d-panel="canonical-capability-surface"');
    expect(html).toContain('canonical capability surface fallback');
  });

  it('routes Unit 1-2 step-09 to the zero-jargon three_domain_ship control-stage-lab capability', async () => {
    const runtime = await loadLessonRuntimeEntry('1-2');
    const manifest = runtime.interactiveManifest!;
    const labModule = manifest.steps
      .flatMap((step) => step.modules)
      .find((module) => module.id === 's09-lab');

    expect(labModule).toBeDefined();
    expect(labModule).toMatchObject({
      kind: 'compute.panel',
      payload: expect.objectContaining({
        capabilityRef: 'control-stage-lab',
        scene: 'three_domain_ship',
        intuitiveLabels: true,
        plantNumerator: [1],
        plantDenominator: [1, 7, 6, 0],
      }),
    });
  });

  it('keeps static 3D surface controls z-up, Matlab-like, and readable', () => {
    const panelSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/static-surface-3d-panel.tsx'),
      'utf8',
    );
    const webglSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/static-surface-3d-webgl.tsx'),
      'utf8',
    );

    expect(panelSource).toContain("data-static-surface-viewport=\"matlab-figure\"");
    expect(panelSource).toContain("data-static-surface-view-action=\"auto-rotate\"");
    expect(webglSource).toContain('camera.up.set(0, 0, 1)');
    expect(webglSource).toContain('data-static-surface-drag-behavior="z-up-orbit"');
    expect(webglSource).toContain('autoRotate={autoRotate}');
    expect(webglSource).toContain('autoRotateSpeed={0.65}');
    expect(webglSource).toContain('const AXIS_LABEL_OUTSET = 0.94');
    expect(webglSource).toContain('const AXIS_TICK_LABEL_OUTSET = 0.46');
    expect(webglSource).toContain("const fontSize = variant === 'axis' ? 58 : variant === 'marker' ? 46 : 64");
    expect(webglSource).toContain('scale={[1.18, 0.38, 1]} variant="axis"');
    expect(webglSource).toContain('scale={[1.0, 0.31, 1]} variant="marker"');
    expect(webglSource).toContain('<AxisTicks bounds={bounds} />');
    expect(webglSource).toContain('function AxisTicks');
    expect(webglSource).toContain('variant="tick"');
    expect(webglSource).toContain('const [centerX, centerY] = boundsCenter(bounds)');
    expect(webglSource).toContain('bounds.y[0] - AXIS_LABEL_OUTSET');
    expect(webglSource).toContain('bounds.x[0] - 1.6');
    expect(webglSource).toContain('(bounds.z[0] + bounds.z[1]) / 2');
    expect(webglSource).toContain('bounds.y[0] - AXIS_TICK_LABEL_OUTSET');
    expect(webglSource).toContain('bounds.x[0] - AXIS_TICK_LABEL_OUTSET');
    expect(webglSource).toContain('function niceTickValues');
  });

  it('renders formula-card and native-table payload descriptions from the shared content registry', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-content': {
          title: '公式表格说明测试',
          layout: {
            template: 'stacked_regions',
            regions: [{ id: 'main', width: 'full', order: 1 }],
          },
          modules: [
            {
              id: 'constraint-formula',
              region: 'main',
              kind: 'formula-card',
              must_be_visible: true,
              payload: {
                title: '执行器约束',
                formulas: ['\\left|u(t)\\right|\\le u_{\\max}'],
                text: '幅值边界限制控制量大小。',
              },
            },
            {
              id: 'diagnostic-table',
              region: 'main',
              kind: 'native-table',
              must_be_visible: true,
              payload: {
                title: '诊断分层表',
                note: '先看信息是否可信，再看参考是否可执行。',
                columns: ['层级', '证据'],
                rows: [['感知层', '丢帧']],
              },
            },
          ],
          content_blocks: {},
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: true,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: true,
        },
      }),
    );

    expect(html).toContain('执行器约束');
    expect(html).toContain('幅值边界限制控制量大小。');
    expect(html).toContain('诊断分层表');
    expect(html).toContain('先看信息是否可信，再看参考是否可执行。');
    expect(html).toContain('感知层');
  });

  it('loads the reviewed 4-6 Classroom 2.0 v2 runtime manifest with standard interaction kinds', async () => {
    const runtime = await loadLessonRuntimeEntry('4-6');

    expect(runtime.interactiveManifest?.lessonId).toBe('4-6');
    expect(runtime.interactiveManifest?.contractVersion).toBe(2);
    expect(runtime.interactiveManifest?.steps).toHaveLength(13);
    expect(
      new Set(runtime.interactiveManifest?.steps.map((step) => step.interactionSpec.interactionKind)),
    ).toEqual(new Set(['none', 'quiz_group', 'single_choice', 'parameter_slider']));
  });

  it('renders the revised 4-6 v2 content payload from the manifest', async () => {
    const runtime = await loadLessonRuntimeEntry('4-6');
    const manifest = runtime.interactiveManifest!;
    const moduleRegistry = {
      ...createManifestContentModuleRegistry({
        revealProgress: 0,
        allowInlineReveal: false,
      }),
      'content.figure': ({ module }: { module: { id: string; payload: Record<string, unknown> } }) =>
        createElement('div', null, module.id, JSON.stringify(module.payload)),
      'compute.panel': ({ module }: { module: { id: string } }) => createElement('div', null, module.id),
    };

    const renderStep = (stepId: string) => {
      const step = manifest.steps.find((item) => item.id === stepId);
      expect(step).toBeDefined();
      return renderToStaticMarkup(
        renderInteractiveManifestStep({
          manifest,
          step: step!,
          moduleRegistry,
          extra: {
            revealProgress: 0,
            allowInlineReveal: false,
          },
        }),
      );
    };

    const step01Html = renderStep('step-01');
    const step04Html = renderStep('step-04');
    const step05Html = renderStep('step-05');
    const step13Html = renderStep('step-13');

    for (const html of [step01Html, step04Html, step05Html, step13Html]) {
      expect(html).not.toContain('data-manifest-render-error');
    }
    expect(step01Html).toContain('两难权衡与合规防线');
    expect(step04Html).toContain('约束综合与优化热启动三条核心式');
    expect(step05Html).toContain('4-6-fig-01-pareto-multiscenario-and-opt.webp');
    expect(step13Html).toContain('单元总结与 4-7 衔接');
  });

  it('renders visible errors for required modules without a renderer instead of silently dropping them', async () => {
    const fixtureManifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'missing-renderer-fixture',
      steps: {
        'step-01': {
          title: '缺失渲染器测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'stage', width: 'full', order: 1 }] },
          modules: [
            { id: 'plant-card', kind: 'content.figure', region: 'stage', must_be_visible: true, payload: {} },
          ],
          content_blocks: {},
          interaction_spec: { interaction_kind: 'none' },
        },
      },
    })!;
    const fixtureHtml = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: fixtureManifest,
        step: fixtureManifest.steps[0]!,
        moduleRegistry: {},
        extra: undefined,
      }),
    );

    expect(fixtureHtml).toContain('data-manifest-render-error="step-01:plant-card"');
    expect(fixtureHtml).toContain('缺少模块 renderer');

    const runtime = await loadLessonRuntimeEntry('4-6');
    const step = runtime.interactiveManifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: runtime.interactiveManifest!,
        step: step!,
        moduleRegistry: {},
        extra: undefined,
      }),
    );

    expect(html).toContain('data-manifest-render-error="step-01:s01-hero"');
    expect(html).toContain('缺少模块 renderer');
  });

  it('renders a separate manifest page title module before page content', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-title': {
          title: '页面标题测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'body',
              region: 'main',
              kind: 'summary-card',
              must_be_visible: true,
              payload: { text: '正文证据' },
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'display',
            student_task: '本页说明主要任务。',
            activity_cards: [],
          },
          ai_context_spec: {
            page_goal: '本页描述主内容。',
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: {
          'summary-card': () => createElement('div', null, '正文证据'),
        },
        extra: undefined,
      }),
    );

    expect(html).toContain('data-manifest-step-title="step-title"');
    expect(html.indexOf('第 01 页')).toBeLessThan(html.indexOf('正文证据'));
    expect(html).toContain('页面标题测试');
    expect(html).toContain('本页描述主内容。');
  });

  it('renders inline LaTeX in manifest step titles and title descriptions', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-title-math': {
          title: '对象 $G(s)=K/(Ts+1)$ 参数页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'summary-a',
              region: 'main',
              kind: 'summary-card',
              must_be_visible: true,
              payload: { text: '正文证据' },
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'display',
            student_task: '阅读对象参数。',
            activity_cards: [],
          },
          ai_context_spec: {
            page_goal: '考察 $e(t)=r(t)-y(t)$ 与 $|\\delta|\\le 12^\\circ$。',
          },
        },
      },
    });
    const step = manifest!.steps[0]!;

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step,
        moduleRegistry: {
          'summary-card': () => createElement('div', null, '正文证据'),
        },
        extra: undefined,
      }),
    );

    expect(html).toContain('data-manifest-step-title="step-title-math"');
    expect(html).toContain('katex');
    expect(html).not.toContain('$G(s)=K/(Ts+1)$');
    expect(html).not.toContain('$e(t)=r(t)-y(t)$');
    expect(html).not.toContain('$|\\delta|\\le 12^\\circ$');
  });

  it('renders inline LaTeX in manifest content module titles', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-content-title-math': {
          title: '正文模块标题公式测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'summary-a',
              title: '参数 $K_m/T_m$ 说明',
              region: 'main',
              kind: 'summary-card',
              must_be_visible: true,
              payload: { text: '正文证据' },
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(html).toContain('katex');
    expect(html).not.toContain('$K_m/T_m$');
    expect(html).toContain('正文证据');
  });

  it('renders formula-card content from a keyed formulas array with its explanation', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-keyed-formulas': {
          title: '公式数组测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'model-formula',
              title: '离散对象关系',
              region: 'main',
              kind: 'formula-card',
              must_be_visible: true,
              payload: { block_key: 'formula_block' },
            },
          ],
          content_blocks: {
            formula_block: {
              type: 'formula_group',
              formulas: ['x_{k+1}=f(x_k,u_k,p_k)', 'y_k=h(x_k,u_k)'],
              symbols: [
                { symbol: 'x_k', meaning: '状态变量' },
                { symbol: 'u_k', meaning: '控制输入' },
              ],
              explanation: '若 $f(\\cdot)$ 和 $h(\\cdot)$ 的结构可信，就能追踪对象关系。',
            },
          },
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;
    const formulaModule = step.modules[0]!;
    const registry = createManifestContentModuleRegistry({
      revealProgress: 0,
      allowInlineReveal: false,
    });

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        registry['formula-card']?.({
          manifest: manifest!,
          step,
          module: formulaModule,
          extra: {
            revealProgress: 0,
            allowInlineReveal: false,
          },
        }),
      ),
    );

    expect(html).toContain('离散对象关系');
    expect(html).toContain('katex-display');
    expect(html).toContain('追踪对象关系');
    expect(html).toContain('符号说明');
    expect(html).toContain('状态变量');
    expect(html).toContain('控制输入');
    expect(html).not.toContain('$f(\\cdot)$');
  });

  it('renders formula_set items and body text from runtime content blocks', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-formula-set': {
          title: '公式集合测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'formula-set-card',
              title: '扰动前馈表达',
              region: 'main',
              kind: 'formula-card',
              must_be_visible: true,
              payload: { block_key: 'formula' },
            },
          ],
          content_blocks: {
            formula: {
              type: 'formula_set',
              items: ['$F_d^\\ast(s)=-(s+2.14375)/0.01715$', '$F_d(s)=\\lambda_dk_z(s+z_d)/(s+p_d)$'],
              body: '扰动前馈零点来自执行器逆近似。',
            },
          },
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;
    const formulaModule = step.modules[0]!;
    const registry = createManifestContentModuleRegistry({
      revealProgress: 0,
      allowInlineReveal: false,
    });

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        registry['formula-card']?.({
          manifest: manifest!,
          step,
          module: formulaModule,
          extra: {
            revealProgress: 0,
            allowInlineReveal: false,
          },
        }),
      ),
    );

    expect(html).toContain('扰动前馈表达');
    expect(html).toContain('katex-display');
    expect(html).toContain('扰动前馈零点来自执行器逆近似');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders content.stageMap object-array items from module payload', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-stage-map': {
          title: '阶段图测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'stage-map',
              region: 'main',
              kind: 'content.stageMap',
              must_be_visible: true,
              payload: {
                title: '模块路线',
                text: '当前从总览出发。',
                items: [
                  { id: '1-1', title: '看见整门课', status: 'current' },
                  { id: '1-2', title: '模型与极点', status: 'upcoming' },
                ],
              },
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;
    const registry = createManifestContentModuleRegistry({
      revealProgress: 0,
      allowInlineReveal: false,
    });

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        registry['content.stageMap']?.({
          manifest: manifest!,
          step,
          module: step.modules[0]!,
          extra: {
            revealProgress: 0,
            allowInlineReveal: false,
          },
        }),
      ),
    );

    expect(html).toContain('看见整门课');
    expect(html).toContain('模型与极点');
    expect(html).toContain('当前');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders content.stageMap object-array stages from module payload', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-stage-map': {
          title: '阶段图测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'stage-map',
              region: 'main',
              kind: 'content.stageMap',
              must_be_visible: true,
              payload: {
                title: '模块路线',
                stages: [
                  { id: 'diagnosis', label: '开环诊断', status: 'current' },
                  { id: 'correction', label: '反馈校正', status: 'upcoming' },
                ],
              },
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;
    const registry = createManifestContentModuleRegistry({
      revealProgress: 0,
      allowInlineReveal: false,
    });

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        registry['content.stageMap']?.({
          manifest: manifest!,
          step,
          module: step.modules[0]!,
          extra: {
            revealProgress: 0,
            allowInlineReveal: false,
          },
        }),
      ),
    );

    expect(html).toContain('开环诊断');
    expect(html).toContain('反馈校正');
    expect(html).toContain('当前');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders case text inline formulas through KaTeX', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'case-inline-math-fixture',
      steps: {
        'step-08': {
          title: '案例行内公式渲染测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'stage', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'case-summary',
              kind: 'content.rich',
              region: 'stage',
              required: true,
              payload: { title: '案例摘要', block_key: 'case_note' },
            },
          ],
          content_blocks: {
            case_note: {
              text: '名义模型响应偏快，但调节时间约 $20\\ \\mathrm{s}$、超调角 $18^\\circ$ 且舵角需满足 $|\\delta|\\le 12^\\circ$。',
            },
          },
          interaction_spec: { interaction_kind: 'none' },
        },
      },
    })!;
    const step = manifest.steps[0]!;

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest,
        step,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(html).toContain('katex');
    expect(html).toContain('名义模型响应偏快');
    expect(html).not.toContain('$20\\ \\mathrm{s}$');
    expect(html).not.toContain('$18^\\circ$');
    expect(html).not.toContain('$|\\delta|\\le 12^\\circ$');
  });

  it('keeps activity runtime modules out of static content', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-activity': {
          title: '作答模块分层测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'summary-a',
              title: '静态总结',
              region: 'main',
              kind: 'summary-card',
              must_be_visible: true,
              payload: { text: '正文只保留静态内容。' },
            },
            {
              id: 'activity-a',
              title: '作答卡',
              region: 'main',
              kind: 'activity-card',
              must_be_visible: true,
              payload: {},
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'activity-a',
                prompt: '这个题面只能出现在活动作答区。',
                response_kind: 'fill_text',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: {
          'summary-card': ({ module }) => createElement('div', null, String(module.payload.text ?? '')),
          'activity-card': () => createElement('div', null, '本页作答', '这个题面只能出现在活动作答区。'),
        },
        extra: undefined,
      }),
    );

    expect(html).toContain('正文只保留静态内容。');
    expect(html).not.toContain('data-manifest-activity-module="activity-a"');
    expect(html).not.toContain('data-manifest-activity-kind="activity-card"');
    expect(html).not.toContain('本页作答');
    expect(html).not.toContain('这个题面只能出现在活动作答区。');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders reveal blocks that store progressive content in a layers field', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-reveal-layers': {
          title: '显影层测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'formula-reveal',
              title: '公式显影链',
              region: 'main',
              kind: 'content.reveal',
              must_be_visible: true,
              payload: { block_key: 'reveal_layers' },
            },
          ],
          content_blocks: {
            reveal_layers: {
              type: 'reveal',
              layers: ['第一层推导', '第二层结论'],
            },
          },
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 1,
          allowInlineReveal: true,
        }),
        extra: {
          revealProgress: 1,
          allowInlineReveal: true,
        },
      }),
    );

    expect(html).toContain('公式显影链');
    expect(html).toContain('第一层推导');
    expect(html).toContain('第二层结论');
    expect(html).not.toContain('第 1 层');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders reveal layer objects that store visible text in a content field', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-reveal-content-field': {
          title: '显影对象测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'example-reveal',
              title: '求解过程',
              region: 'main',
              kind: 'content.reveal',
              must_be_visible: true,
              payload: { block_key: 'example-reveal' },
            },
          ],
          content_blocks: {
            'example-reveal': {
              type: 'reveal_chain',
              layers: [
                { label: '特征方程', content: '$s^2+2s+5=0$' },
                { label: '行为描述', content: '边摆动边收敛。' },
              ],
            },
          },
          interaction_spec: { interaction_kind: 'display', activity_cards: [] },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 1,
          allowInlineReveal: true,
        }),
        extra: {
          revealProgress: 1,
          allowInlineReveal: true,
        },
      }),
    );

    expect(html).toContain('求解过程');
    expect(html).toContain('特征方程');
    expect(html).toContain('s^2+2s+5=0');
    expect(html).toContain('行为描述');
    expect(html).toContain('边摆动边收敛');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('falls back from internal figure keys to content block titles while preserving valid English titles', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-figures': {
          title: '标题过滤测试页',
          layout: {
            template: 'stacked_regions',
            regions: [
              { id: 'main', width: 'full', order: 1 },
            ],
          },
          modules: [
            {
              id: 'internal-figure',
              region: 'main',
              kind: 'content.figure',
              must_be_visible: true,
              payload: {
                block_key: 'internal-figure',
                title: 'internal-figure',
              },
            },
            {
              id: 'english-figure',
              region: 'main',
              kind: 'content.figure',
              must_be_visible: true,
              payload: {
                block_key: 'english-figure',
                title: 'Root-Locus',
              },
            },
          ],
          content_blocks: {
            'internal-figure': {
              title: '中文图题',
              body: '内部标题应回退到内容块标题。',
            },
            'english-figure': {
              body: '合法英文标题应保留。',
            },
          },
          interaction_spec: { interaction_kind: 'display', activity_cards: [] },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: true,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: true,
        },
      }),
    );

    expect(html).toContain('中文图题');
    expect(html).toContain('Root-Locus');
    expect(html).not.toContain('>internal-figure<');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('keys progressive reveal state by step module and teacher progress instead of syncing through an effect', () => {
    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );
    const revealStart = source.indexOf('function StepReveal');
    const registryStart = source.indexOf('export function createManifestContentModuleRegistry');
    const revealSource = source.slice(revealStart, registryStart);

    expect(revealSource).not.toContain('setLocalVisibleCount(teacherVisibleCount)');
    expect(source).toContain('stepRevealIdentityKey(step, module, renderExtra.revealProgress)');
  });

  it('renders objective lists from content block items', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-objectives': {
          title: '目标页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'objective-list',
              title: '完成本次课程后，学习者能够',
              region: 'main',
              kind: 'content.rich',
              must_be_visible: true,
              payload: { block_key: 'objectives' },
            },
          ],
          content_blocks: {
            objectives: {
              type: 'bullet_list',
              items: ['识别边界条件。', '解释预测失真。'],
            },
          },
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: true,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: true,
        },
      }),
    );

    expect(html).toContain('完成本次课程后，学习者能够');
    expect(html).toContain('识别边界条件。');
    expect(html).toContain('解释预测失真。');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders content.cardSet and analytics.summary content modules', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-summary-grid': {
          title: '总结页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'boundary-cases',
              title: '边界情况',
              region: 'main',
              kind: 'content.cardSet',
              must_be_visible: true,
              payload: { block_key: 'boundary_cases' },
            },
            {
              id: 'learning-stats',
              title: '课堂表现统计',
              region: 'main',
              kind: 'analytics.summary',
              must_be_visible: true,
              payload: { block_key: 'stats' },
            },
          ],
          content_blocks: {
            boundary_cases: {
              type: 'card_grid',
              items: ['数据量大但覆盖不足。', '模型很粗但责任仍要保留。'],
            },
            stats: {
              type: 'stat_panel',
              student_fields: ['已浏览页面', '已提交互动'],
              teacher_fields: ['班级提交率', '曲线观察分布'],
            },
          },
          interaction_spec: {
            interaction_kind: 'display',
            activity_cards: [],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: true,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: true,
        },
      }),
    );

    expect(html).toContain('数据量大但覆盖不足。');
    expect(html).toContain('学生端：已浏览页面、已提交互动');
    expect(html).toContain('教师端：班级提交率、曲线观察分布');
    expect(html).not.toContain('data-manifest-render-error');
  });

  it('renders drag-match activity cards as three-column matching slots', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-match': {
          title: '配对页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'match-a',
                title: '边界配对',
                prompt: '完成现象与边界类型配对。',
                response_kind: 'drag_match',
                options: [
                  { value: 'sat', label: '输出被压平 -> 饱和' },
                  { value: 'dead', label: '小信号无动作 -> 死区' },
                ],
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          savedResponse: undefined,
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onSubmit: () => undefined,
        }),
      ),
    );

    expect(html).toContain('待配对项');
    expect(html).toContain('配对空槽');
    expect(html).toContain('备选项');
    expect(html).toContain('输出被压平');
    expect(html).toContain('饱和');
  });

  it('renders explicit drag-match items and options without relying on split labels', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-match-explicit': {
          title: '显式配对页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'drag_match',
            activity_cards: [
              {
                id: 'match-explicit',
                title: '压力来源匹配',
                prompt: '完成完整现象与完整类别配对。',
                response_kind: 'drag_match',
                match_items: [
                  { value: 'load-change', label: '满载后航向变化明显变慢。' },
                  { value: 'rudder-boundary', label: '舵角多次超过上限。' },
                ],
                match_options: [
                  { value: 'parameter-drift', label: '参数难以固定。' },
                  { value: 'active-constraints', label: '约束不断进入闭环。' },
                ],
                reference_matches: [
                  { item: 'load-change', option: 'parameter-drift' },
                  { item: 'rudder-boundary', option: 'active-constraints' },
                ],
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();
    expect(step?.interactionSpec.activityCards?.[0]?.matchItems?.[0]?.label).toBe('满载后航向变化明显变慢。');
    expect(step?.interactionSpec.activityCards?.[0]?.matchOptions?.[0]?.label).toBe('参数难以固定。');
    expect(step?.interactionSpec.activityCards?.[0]?.referenceMatches?.[0]).toEqual({
      item: 'load-change',
      option: 'parameter-drift',
    });

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          savedResponse: undefined,
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onSubmit: () => undefined,
        }),
      ),
    );

    expect(html).toContain('满载后航向变化明显变慢。');
    expect(html).toContain('参数难以固定。');
    expect(html).not.toContain(' -&gt; ');
  });

  it('keeps student activity renderer references stable across registry factory calls', () => {
    const first = createManifestStudentActivityRegistry<{ id: string }>();
    const second = createManifestStudentActivityRegistry<{ id: string }>();

    expect(second.drag_match).toBe(first.drag_match);
    expect(second.activity_card_set).toBe(first.activity_card_set);
    expect(second.multi_select).toBe(first.multi_select);
    expect(second.interactive_figure_submit).toBe(first.interactive_figure_submit);
    expect(second.teacher_reveal_only).toBe(first.teacher_reveal_only);
    expect(first.drag_match).toBe(first.activity_cards);
    expect(first.multi_select).toBe(first.activity_cards);
    expect(first.interactive_figure_submit).toBe(first.activity_cards);
  });

  it('keeps partial drag-match assignments instead of resetting empty slots', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-match-partial': {
          title: '配对页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'match-a',
                title: '边界配对',
                prompt: '完成现象与边界类型配对。',
                response_kind: 'drag_match',
                options: [
                  { value: 'sat', label: '输出被压平 -> 饱和' },
                  { value: 'dead', label: '小信号无动作 -> 死区' },
                ],
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          savedResponse: {
            stepId: step!.id,
            submittedAt: Date.now(),
            answers: { 'match-a': 'sat|' },
          },
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onSubmit: () => undefined,
        }),
      ),
    );

    expect(html).toContain('border-platform-action-primary/60');
    expect(html).toContain('饱和');
    expect(html).toContain('拖入对应备选项');
    expect(html).toContain('border-border/60');
    expect(html).not.toContain('bg-slate-50');
  });

  it('shuffles drag-match candidate options away from the correct manifest order', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-match-shuffle': {
          title: '配对页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'match-a',
                title: '边界配对',
                prompt: '完成现象与边界类型配对。',
                response_kind: 'drag_match',
                options: [
                  { value: 'alpha', label: '甲源 -> 甲目标' },
                  { value: 'bravo', label: '乙源 -> 乙目标' },
                  { value: 'charlie', label: '丙源 -> 丙目标' },
                ],
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          savedResponse: undefined,
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onSubmit: () => undefined,
        }),
      ),
    );
    const candidateHtml = html.slice(html.indexOf('备选项'));

    expect(candidateHtml.indexOf('甲目标')).not.toBeLessThan(candidateHtml.indexOf('乙目标'));
  });

  it('renders drag-match teacher view as blank slots until reference answers are revealed', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-match-teacher': {
          title: '配对页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'match-a',
                title: '边界配对',
                prompt: '完成现象与边界类型配对。',
                response_kind: 'drag_match',
                options: [
                  { value: 'sat', label: '输出被压平 -> 饱和' },
                  { value: 'dead', label: '小信号无动作 -> 死区' },
                ],
                reference_answer: '输出被压平对应饱和，小信号无动作对应死区。',
              },
            ],
          },
          teacher_controls: {
            release_activity: 'teacher_toggle',
            open_browse: 'page_load_open',
            teacher_step_reveal: 'not_applicable',
            reveal_reference_answer: 'teacher_toggle',
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderTeacherInteractiveActivity({
          registry: createManifestTeacherActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          responses: [],
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onToggleRelease: () => undefined,
          onToggleBrowse: () => undefined,
          onToggleAnswerVisible: () => undefined,
          onAdvanceReveal: () => undefined,
          onResetReveal: () => undefined,
        }),
      ),
    );

    expect(html).toContain('待配对项');
    expect(html).toContain('配对空槽');
    expect(html).toContain('备选项');
    expect(html).toContain('待学生拖入');
    expect(html).not.toContain('输出被压平 -&gt; 饱和');
    expect(html).not.toContain('参考解释');
  });

  it('maps 4-7 v2 static and quiz manifest content without render errors or duplicate activity prompts', async () => {
    const runtime = await loadLessonRuntimeEntry('4-7');
    const manifest = runtime.interactiveManifest!;
    const step03 = manifest.steps.find((item) => item.id === 'step-03');
    const step04 = manifest.steps.find((item) => item.id === 'step-04');
    const step07 = manifest.steps.find((item) => item.id === 'step-07');
    expect(step03).toBeDefined();
    expect(step04).toBeDefined();
    expect(step07).toBeDefined();

    const moduleRegistry = {
      ...createManifestContentModuleRegistry({
        revealProgress: 0,
        allowInlineReveal: false,
      }),
      'content.figure': ({ module }: { module: { id: string; payload: Record<string, unknown> } }) =>
        createElement('div', null, module.id, JSON.stringify(module.payload)),
    };
    const renderStatic = (step: InteractiveRuntimeStepManifest) => renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest,
        step,
        moduleRegistry,
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    const step03Html = renderStatic(step03!);
    const step04Html = renderStatic(step04!);
    const step07Html = renderStatic(step07!);
    const quizPrompt = step03!.interactionSpec.activityCards?.[0]?.prompt ?? '';

    expect(step03Html).not.toContain('data-manifest-render-error');
    expect(quizPrompt).toContain('网络中断');
    expect(step03Html).not.toContain(quizPrompt);
    expect(step04Html).not.toContain('data-manifest-render-error');
    expect(step04Html).toContain('4-7-fig-01-assessment5-gate-and-arch.webp');
    expect(step07Html).not.toContain('data-manifest-render-error');
    expect(step07Html).toContain('分支 A / B 解锁后手算基准方程');
  });

  it('renders formula text in table headers, formula cards, and activity prompts through the shared rich text helpers', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'formula-rich-text-fixture',
      steps: {
        'step-07': {
          title: '公式富文本渲染测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'stage', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'controller-formula',
              kind: 'content.formula',
              region: 'stage',
              required: true,
              payload: { title: '控制器对比式', formula: 'C_{trad}(s)=k_p+\\frac{k_i}{s}' },
            },
            {
              id: 'controller-table',
              kind: 'content.table',
              region: 'stage',
              required: true,
              payload: {
                title: '控制器参数表',
                block_key: 'controller_table',
              },
            },
          ],
          content_blocks: {
            controller_table: {
              columns: ['控制器', '$k_p$', '$\\beta$'],
              rows: [['$C_4$', '1.2', '0.5']],
            },
          },
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'formula-prompt-card',
                prompt: '解释 $C_3$ 与 $\\tau_m$ 的权衡。',
                response_kind: 'text.short',
                options: [],
                reference_answer: '增大 $\\tau_m$ 会降低带宽。',
                submit_scope: 'per_card',
              },
            ],
          },
        },
      },
    })!;
    const step = manifest.steps[0]!;
    const contentHtml = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest,
        step,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(contentHtml).not.toContain('data-manifest-render-error');
    expect(contentHtml).toContain('katex');
    expect(contentHtml).toContain('C_{trad}(s)');
    expect(contentHtml).not.toContain('$k_p$');
    expect(contentHtml).not.toContain('$\\beta$');

    const contentSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );
    const activitySource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/activity-renderers.tsx'),
      'utf8',
    );

    expect(contentSource).toContain('<th key={column} className="px-3 py-2 font-semibold">{renderInlineContent(column)}</th>');
    expect(contentSource).toContain('renderFormulaContent');
    expect(activitySource).toContain('renderActivityInlineContent(card.prompt)');
    expect(activitySource).toContain('renderActivityInlineContent(option.label)');
    expect(activitySource).toContain('renderActivityInlineContent(card.referenceAnswer)');
  });

  it('renders summary limitation objects as concrete text instead of object strings', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'limitations-object-fixture',
      steps: {
        'step-12': {
          title: '模型局限性对象渲染测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'stage', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'limitations-card',
              kind: 'content.cardSet',
              region: 'stage',
              required: true,
              payload: { title: '模型局限性', block_key: 'limitations' },
            },
          ],
          content_blocks: {
            limitations: [
              {
                name: '固定低阶传递函数',
                explanation: '不能完整表达横荡耦合与大舵角饱和效应。',
              },
            ],
          },
          interaction_spec: { interaction_kind: 'none' },
        },
      },
    })!;
    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest,
        step: manifest.steps[0]!,
        moduleRegistry: createManifestContentModuleRegistry({
          revealProgress: 0,
          allowInlineReveal: false,
        }),
        extra: {
          revealProgress: 0,
          allowInlineReveal: false,
        },
      }),
    );

    expect(html).toContain('固定低阶传递函数');
    expect(html).toContain('不能完整表达横荡');
    expect(html).not.toContain('[object Object]');

    const contentSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );
    expect(contentSource).toContain('record.name');
    expect(contentSource).toContain('record.explanation');
    expect(contentSource).not.toContain('asStringArray(rawBlock)');
  });

  it('keeps multiple modules in the same manifest region in module order', async () => {
    const fixtureManifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'region-order-fixture',
      steps: {
        'step-01': {
          title: '同区域模块顺序测试',
          layout: { template: 'stacked_regions', regions: [{ id: 'stage', width: 'full', order: 1 }] },
          modules: [
            { id: 'plant-card', kind: 'formula-card', region: 'stage', required: true, payload: {} },
            { id: 'recovered-solution-card', kind: 'summary-card', region: 'stage', required: true, payload: {} },
            { id: 'problem-focus', kind: 'image-panel', region: 'stage', required: true, payload: {} },
          ],
          content_blocks: {},
          interaction_spec: { interaction_kind: 'none' },
        },
      },
    })!;
    const fixtureHtml = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: fixtureManifest,
        step: fixtureManifest.steps[0]!,
        moduleRegistry: {
          'formula-card': ({ module }) => createElement('div', null, module.id),
          'summary-card': ({ module }) => createElement('div', null, module.id),
          'image-panel': ({ module }) => createElement('div', null, module.id),
        },
        extra: undefined,
      }),
    );

    expect(fixtureHtml.indexOf('plant-card')).toBeLessThan(fixtureHtml.indexOf('recovered-solution-card'));
    expect(fixtureHtml.indexOf('recovered-solution-card')).toBeLessThan(fixtureHtml.indexOf('problem-focus'));

    const runtime = await loadLessonRuntimeEntry('4-6');
    const step = runtime.interactiveManifest?.steps[0];
    expect(step).toBeDefined();
    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: runtime.interactiveManifest!,
        step: step!,
        moduleRegistry: {
          'content.figure': ({ module }) => createElement('div', null, module.id),
          'content.rich': ({ module }) => createElement('div', null, module.id),
        },
        extra: undefined,
      }),
    );

    expect(html.indexOf('s01-hero')).toBeLessThan(html.indexOf('s01-bridge'));
  });

  it('normalizes module payload titles and activity card reference answers from manifest payload', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-01': {
          title: '测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'module-a',
              title: 'manifest 模块标题',
              region: 'main',
              kind: 'summary-card',
              must_be_visible: true,
              payload: { block_key: 'summary_a' },
            },
          ],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'activity_card_set',
            activity_cards: [
              {
                id: 'card-a',
                title: 'manifest 卡片标题',
                prompt: '写出判断依据。',
                reference_answer: 'manifest 参考答案',
                response_kind: 'fill_text',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
        },
      },
    });

    expect(manifest?.steps[0]?.modules[0]).toMatchObject({
      title: 'manifest 模块标题',
      payload: { block_key: 'summary_a' },
    });
    expect(manifest?.steps[0]?.interactionSpec.activityCards?.[0]).toMatchObject({
      title: 'manifest 卡片标题',
      referenceAnswer: 'manifest 参考答案',
    });
  });

  it('normalizes manifest choice options and keeps shared activity renderers option-driven', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-quiz': {
          title: '选择题测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'quiz_group',
            activity_cards: [
              {
                id: 'choice-a',
                title: '判断主导矛盾',
                prompt: '哪一项最能解释当前失配？',
                response_kind: 'single_choice',
                options: [
                  { value: 'plant_mismatch', label: '对象模型变化' },
                  '执行器限幅',
                ],
                reference_answer: '对象模型变化。',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
        },
      },
    });

    const step = manifest?.steps[0];
    const card = step?.interactionSpec.activityCards?.[0];

    expect(card?.options).toEqual([
      { value: 'plant_mismatch', label: '对象模型变化' },
      { value: '执行器限幅', label: '执行器限幅' },
    ]);

    const activitySource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/activity-renderers.tsx'),
      'utf8',
    );

    expect(activitySource).toContain('card.options');
    expect(activitySource).toContain('type="radio"');
  });

  it('places activity prompts in the answer card title instead of duplicating them as card body copy', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-quiz': {
          title: '选择题测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'quiz_group',
            activity_cards: [
              {
                id: 'choice-a',
                title: '作答1',
                prompt: '哪一项最能解释当前失配？',
                response_kind: 'single_choice',
                options: ['对象模型变化', '执行器限幅'],
                reference_answer: '对象模型变化。',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;

    const studentHtml = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step.id },
          stepManifest: step,
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onSubmit: () => undefined,
        }),
      ),
    );
    const teacherHtml = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderTeacherInteractiveActivity({
          registry: createManifestTeacherActivityRegistry(),
          step: { id: step.id },
          stepManifest: step,
          responses: [],
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onToggleRelease: () => undefined,
          onToggleBrowse: () => undefined,
          onToggleAnswerVisible: () => undefined,
          onAdvanceReveal: () => undefined,
          onResetReveal: () => undefined,
        }),
      ),
    );

    expect(studentHtml).toContain('作答1：哪一项最能解释当前失配？');
    expect(teacherHtml).toContain('作答1：哪一项最能解释当前失配？');
    expect(studentHtml.match(/哪一项最能解释当前失配？/g)).toHaveLength(1);
    expect(teacherHtml.match(/哪一项最能解释当前失配？/g)).toHaveLength(1);
  });

  it('adds answer-card prefixes and renders LaTeX in activity titles without duplicating prompts in the card body', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-quiz-math-title': {
          title: '活动标题公式测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'quiz_group',
            activity_cards: [
              {
                id: 'choice-a',
                title: '模型 $G(s)$ 判断',
                prompt: '闭环误差 $e(t)=r(t)-y(t)$ 是什么？',
                response_kind: 'single_choice',
                options: ['参考输入与实际输出之间的误差', '执行限幅'],
                reference_answer: '参考输入与实际输出之间的误差。',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
        },
      },
    });
    const step = manifest!.steps[0]!;

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step.id },
          stepManifest: step,
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onSubmit: () => undefined,
        }),
      ),
    );

    expect(html).toContain('作答1：');
    expect(html).toContain('katex');
    expect(html).not.toContain('$G(s)$');
    expect(html).not.toContain('$e(t)=r(t)-y(t)$');
    expect(html.match(/闭环误差/g)).toHaveLength(1);
    expect(html.match(/是什么？/g)).toHaveLength(1);
  });

  it('renders teacher activity aggregation by default and hides submitter names until details are opened', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-teacher-summary': {
          title: '教师汇总题面测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'quiz_group',
            activity_cards: [
              {
                id: 'choice-a',
                title: '判断主导矛盾',
                prompt: '哪一项最能解释当前失配？',
                response_kind: 'single_choice',
                options: [
                  { value: 'plant_mismatch', label: '对象模型变化' },
                  { value: 'actuator_limit', label: '执行器限幅' },
                ],
                reference_answer: '对象模型变化。',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
          teacher_controls: {
            release_activity: 'teacher_toggle',
            open_browse: 'page_load_open',
            teacher_step_reveal: 'not_applicable',
            reveal_reference_answer: 'teacher_toggle',
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderTeacherInteractiveActivity({
          registry: createManifestTeacherActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          responses: [
            {
              studentName: '学生甲',
              response: {
                stepId: step!.id,
                submittedAt: 1,
                answers: { 'choice-a': 'plant_mismatch' },
              } satisfies ManifestStepResponse,
            },
          ],
          released: true,
          browseEnabled: true,
          answerVisible: true,
          revealProgress: 0,
          onToggleRelease: () => undefined,
          onToggleBrowse: () => undefined,
          onToggleAnswerVisible: () => undefined,
          onAdvanceReveal: () => undefined,
          onResetReveal: () => undefined,
        }),
      ),
    );

    expect(html).toContain('哪一项最能解释当前失配？');
    expect(html).toContain('对象模型变化');
    expect(html).toContain('执行器限幅');
    expect(html.indexOf('哪一项最能解释当前失配？')).toBeLessThan(html.indexOf('已提交 1 人'));
    expect(html).toContain('查看细节');
    expect(html).toContain('1 人 · 100%');
    expect(html).not.toContain('学生甲');
    expect(html).toContain('参考解释');
  });

  it('renders parameter_set cards with structured parameter fields and teacher-readable labels', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-parameter-submit': {
          title: '参数提交测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interactive_figure_spec: {
            parameter_controls: [
              { id: 'feedforward_zero', label: '扰动前馈零点', range: [0.02, 4.0], unit: 'rad/s' },
              { id: 'lowpass_cutoff', label: '一阶低通截止频率', range: [0.02, 1.0], unit: 'rad/s' },
              { id: 'feedforward_strength', label: '前馈强度', range: [0, 200], unit: '%' },
            ],
            parameter_submit_spec: {
              submit_fields: ['feedforward_zero', 'lowpass_cutoff', 'feedforward_strength'],
            },
          },
          interaction_spec: {
            interaction_kind: 'interactive_figure_submit',
            activity_cards: [
              {
                id: 'disturbance-params',
                title: '扰动前馈参数记录',
                prompt: '提交当前扰动前馈零点、低通截止频率和前馈强度。',
                response_kind: 'parameter_set',
                reference_answer: '关注扰动偏移是否下降。',
                submit_scope: 'per_card',
                layout_span: 'full',
              },
            ],
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const studentHtml = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderStudentInteractiveActivity({
          registry: createManifestStudentActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          savedResponse: {
            stepId: step!.id,
            submittedAt: 1,
            answers: {
              'disturbance-params': JSON.stringify({
                feedforward_zero: 0.6,
                lowpass_cutoff: 0.2,
                feedforward_strength: 10,
              }),
            },
          } satisfies ManifestStepResponse,
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          workspaceParameters: {
            feedforward_zero: 2.14375,
            lowpass_cutoff: 0.125,
            feedforward_strength: 75,
          },
          onSubmit: () => undefined,
        }),
      ),
    );

    expect(studentHtml).toContain('提交当前扰动前馈零点、低通截止频率和前馈强度');
    expect(studentHtml).toContain('扰动前馈零点');
    expect(studentHtml).toContain('一阶低通截止频率');
    expect(studentHtml).toContain('前馈强度');
    expect(studentHtml).toContain('2.14375');
    expect(studentHtml).not.toContain('0.6');
    expect(studentHtml).not.toContain('manifest 未提供');
    expect(studentHtml).toContain('关注扰动偏移是否下降');

    const teacherHtml = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderTeacherInteractiveActivity({
          registry: createManifestTeacherActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          responses: [
            {
              studentName: '学生甲',
              response: {
                stepId: step!.id,
                submittedAt: 1,
                answers: {
                  'disturbance-params': JSON.stringify({
                    feedforward_zero: 2.14375,
                    lowpass_cutoff: 0.125,
                    feedforward_strength: 75,
                  }),
                },
              } satisfies ManifestStepResponse,
            },
          ],
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 0,
          onToggleRelease: () => undefined,
          onToggleBrowse: () => undefined,
          onToggleAnswerVisible: () => undefined,
          onAdvanceReveal: () => undefined,
          onResetReveal: () => undefined,
        }),
      ),
    );

    expect(teacherHtml).toContain('扰动前馈零点：2.14375 rad/s');
    expect(teacherHtml).toContain('一阶低通截止频率：0.125 rad/s');
    expect(teacherHtml).toContain('前馈强度：75 %');
    expect(teacherHtml.indexOf('提交当前扰动前馈零点')).toBeLessThan(teacherHtml.indexOf('已提交 1 人'));
    expect(teacherHtml).not.toContain('feedforward_zero');
  });

  it('renders teacher-direct reveal controls through the shared teacher activity registry', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-reveal': {
          title: '教师显影测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'worked_example_reveal',
            activity_cards: [],
          },
          teacher_controls: {
            release_activity: 'not_applicable',
            open_browse: 'not_applicable',
            teacher_step_reveal: 'teacher_direct',
            reveal_reference_answer: 'not_applicable',
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderTeacherInteractiveActivity({
          registry: createManifestTeacherActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          responses: [],
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 1,
          onToggleRelease: () => undefined,
          onToggleBrowse: () => undefined,
          onToggleAnswerVisible: () => undefined,
          onAdvanceReveal: () => undefined,
          onResetReveal: () => undefined,
        }),
      ),
    );

    expect(html).toContain('推进显影');
    expect(html).toContain('重置显影');
    expect(html).toContain('当前教师显影层级：2');
  });

  it('allows shared step-reveal content to use a controlled teacher advance callback', () => {
    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );

    expect(source).toContain('onInlineReveal');
    expect(source).toContain('onInlineReveal?.()');
    expect(source).toContain('const visibleCount = onInlineReveal');
    expect(source).toMatch(/onInlineReveal\s*\?\s*teacherVisibleCount/);
    expect(source).toContain('setLocalVisibleCount((prev) => Math.min(items.length, prev + 1))');
    expect(source).not.toContain('setLocalVisibleCount(teacherVisibleCount)');
  });

  it('keeps drag-match draft answers controlled by parent runtime state', () => {
    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/activity-renderers.tsx'),
      'utf8',
    );

    expect(source).toContain('normalizeDragMatchAssignments(value, optionValues)');
    expect(source).toContain("onChange(next.join('|'))");
    expect(source).not.toContain('setLocalAssignments(normalizedAssignments)');
    expect(source).not.toContain('bg-slate-50');
    expect(source).toContain('items-center');
  });

  it('does not commit drag-match assignments before the dragged option is released', () => {
    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/activity-renderers.tsx'),
      'utf8',
    );

    expect(source).not.toMatch(/onDragEnter=\{[\s\S]{0,220}assignToSlot/);
    expect(source).not.toMatch(/onMouseEnter=\{[\s\S]{0,120}assignToSlot/);
    expect(source).toMatch(/onDrop=\{[\s\S]{0,220}assignToSlot/);
    expect(source).toMatch(/onMouseUp=\{[\s\S]{0,180}assignToSlot/);
  });

  it('caps teacher reveal controls at the number of manifest layers', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-reveal-cap': {
          title: '教师显影上限测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {
            reveal_layers: {
              type: 'reveal',
              layers: ['第一层', '第二层'],
            },
          },
          interaction_spec: {
            interaction_kind: 'worked_example_reveal',
            activity_cards: [],
          },
          teacher_controls: {
            release_activity: 'not_applicable',
            open_browse: 'not_applicable',
            teacher_step_reveal: 'teacher_direct',
            reveal_reference_answer: 'not_applicable',
          },
        },
      },
    });
    const step = manifest?.steps[0];
    expect(step).toBeDefined();

    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        renderTeacherInteractiveActivity({
          registry: createManifestTeacherActivityRegistry(),
          step: { id: step!.id },
          stepManifest: step!,
          responses: [],
          released: true,
          browseEnabled: true,
          answerVisible: false,
          revealProgress: 3,
          onToggleRelease: () => undefined,
          onToggleBrowse: () => undefined,
          onToggleAnswerVisible: () => undefined,
          onAdvanceReveal: () => undefined,
          onResetReveal: () => undefined,
        }),
      ),
    );

    expect(html).toContain('当前教师显影层级：2 / 2');
    expect(html).toContain('disabled=""');
  });

  it('counts reveal layers declared behind a step-reveal-chain block key', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-block-key-reveal': {
          title: '显影 block key 测试页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [
            {
              id: 'diagnostic-reveal',
              region: 'main',
              kind: 'step-reveal-chain',
              must_be_visible: true,
              payload: { block_key: 'diagnostic_reveal' },
            },
          ],
          content_blocks: {
            diagnostic_reveal: {
              layers: ['第一层', '第二层', '第三层', '第四层'],
            },
          },
          interaction_spec: {
            interaction_kind: 'worked_example_reveal',
            activity_cards: [],
          },
          teacher_controls: {
            release_activity: 'not_applicable',
            open_browse: 'not_applicable',
            teacher_step_reveal: 'teacher_direct',
            reveal_reference_answer: 'not_applicable',
          },
        },
      },
    });

    expect(getInteractiveRevealLayerCount(manifest!.steps[0]!)).toBe(4);
  });

  it('keeps parameter slider and table builder teacher controls in the shared activity registry', () => {
    const manifest = normalizeInteractiveRuntimeManifest({
      lesson_id: 'test-lesson',
      steps: {
        'step-slider': {
          title: '参数调节页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'parameter_slider',
            activity_cards: [{ id: 'design', prompt: '提交当前参数判断。', response_kind: 'text' }],
          },
          teacher_controls: {
            release_activity: 'teacher_toggle',
            open_browse: 'not_applicable',
            teacher_step_reveal: 'not_applicable',
            reveal_reference_answer: 'not_applicable',
          },
        },
        'step-table': {
          title: '表格填写页',
          layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
          modules: [],
          content_blocks: {},
          interaction_spec: {
            interaction_kind: 'table_builder',
            activity_cards: [{ id: 'mapping', prompt: '填写综合映射表。', response_kind: 'table_builder' }],
          },
          teacher_controls: {
            release_activity: 'teacher_toggle',
            open_browse: 'not_applicable',
            teacher_step_reveal: 'not_applicable',
            reveal_reference_answer: 'not_applicable',
          },
        },
      },
    });
    const registry = createManifestTeacherActivityRegistry();

    for (const step of manifest!.steps) {
      const html = renderToStaticMarkup(
        createElement(
          'div',
          null,
          renderTeacherInteractiveActivity({
            registry,
            step: { id: step.id },
            stepManifest: step,
            responses: [],
            released: false,
            browseEnabled: true,
            answerVisible: false,
            revealProgress: 0,
            onToggleRelease: () => undefined,
            onToggleBrowse: () => undefined,
            onToggleAnswerVisible: () => undefined,
            onAdvanceReveal: () => undefined,
            onResetReveal: () => undefined,
          }),
        ),
      );

      expect(html).toContain('发放作答');
      expect(html).toContain(step.interactionSpec.activityCards?.[0]?.prompt);
    }
  });

  it('keeps manifest activity registries for the three shared activity kinds without course-id answer maps', () => {
    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/activity-renderers.tsx'),
      'utf8',
    );

    expect(source).toContain('activity_card_set:');
    expect(source).toContain('parameter_slider:');
    expect(source).toContain('task_card_workspace:');
    expect(source).toContain('table_builder:');
    expect(source).toContain('quiz_group:');
    expect(source).toContain('teacher_reveal_only:');
    expect(source).toContain('worked_example_reveal:');
    expect(source).toContain('card.referenceAnswer');
    expect(source).toContain('data-manifest-missing-field');
    expect(source).not.toContain('REFERENCE_ANSWERS');
    expect(source).not.toContain('task-change-card');
  });

  it('drives 4-6 shared content modules through manifest payload instead of course-specific module ids', async () => {
    const runtime = await loadLessonRuntimeEntry('4-6');
    const manifest = runtime.interactiveManifest!;
    const contentKinds = new Set(['content.formula', 'content.cardSet', 'content.table', 'content.figure', 'content.reveal']);

    const contentModules = manifest.steps.flatMap((step) =>
      step.modules
        .filter((module) => contentKinds.has(module.kind))
        .map((module) => ({ stepId: step.id, module })),
    );

    expect(contentModules.length).toBeGreaterThan(0);
    for (const { stepId, module } of contentModules) {
      expect(module.payload, `${stepId}:${module.id}`).not.toEqual({});
    }

    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );

    expect(source).not.toContain("moduleId === 'plant-card'");
    expect(source).not.toContain("'mismatch-reveal':");
    expect(source).not.toContain("'scenario-compare-table'");
    expect(source).not.toContain("'lesson-info-figure'");
  });

  it('drives 4-3 choice and quiz activity options from manifest instead of course-local constants', async () => {
    const runtime = await loadLessonRuntimeEntry('4-3');
    const manifest = runtime.interactiveManifest!;
    const predChoice = manifest.steps
      .find((step) => step.id === 'step-06')
      ?.interactionSpec.activityCards?.[0];
    const postQuizCards = manifest.steps
      .find((step) => step.id === 'step-12')
      ?.interactionSpec.activityCards ?? [];

    expect(predChoice?.id).toBe('pred-1');
    expect(predChoice?.responseKind).toBe('choice.single');
    expect(predChoice?.legacyResponseKind).toBeUndefined();
    expect(predChoice?.options.map((option) => option.label)).toEqual([
      '原点积分极点保留不变，阶跃无静差特征不变',
      '原点极点移入左半平面，从而令局部通道降型',
      '分母产生一对原点二重极点并令型别升至二型',
      '直流增益提升至无穷大并放大低频参数漂移',
    ]);
    expect(predChoice?.referenceAnswer).toBe('B');

    expect(postQuizCards).toHaveLength(3);
    expect(postQuizCards.map((card) => card.id)).toEqual(['post-1', 'post-2', 'post-3']);
    expect(postQuizCards.map((card) => card.responseKind)).toEqual(['choice.single', 'choice.single', 'choice.single']);
    expect(postQuizCards.map((card) => card.legacyResponseKind)).toEqual([undefined, undefined, undefined]);
    expect(postQuizCards.map((card) => card.referenceAnswer)).toEqual(['B', 'C', 'A']);

    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/unit-4-3-initial-scheme-practice-first-validation/step-panels.tsx'),
      'utf8',
    );

    expect(source).not.toContain('QUIZ_OPTIONS');
    expect(source).not.toContain('SINGLE_CHOICE_OPTIONS');
  });

  it('covers reusable 4-3 v2 static and compute module kinds while leaving activity kinds to the activity registry', async () => {
    const runtime = await loadLessonRuntimeEntry('4-3');
    const moduleKinds = new Set(runtime.interactiveManifest!.steps.flatMap((step) => step.modules.map((module) => module.kind)));
    const sharedKinds = [
      'compute.panel',
      'content.figure',
      'content.formula',
      'content.rich',
    ];
    const compatSharedKinds = ['content.cardSet', 'content.reveal', 'content.table'];
    const activityModuleKinds = ['activity.panel'];

    for (const kind of sharedKinds) {
      expect(moduleKinds.has(kind), kind).toBe(true);
    }
    for (const kind of activityModuleKinds) {
      expect(moduleKinds.has(kind), kind).toBe(true);
    }

    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );

    for (const kind of [...sharedKinds, ...compatSharedKinds]) {
      expect(source, kind).toContain(`'${kind}':`);
    }
    for (const kind of activityModuleKinds) {
      expect(source, kind).not.toContain(`'${kind}':`);
    }
    expect(source).not.toContain('unit-4-3');
  });

  it('ships the reviewed 4-4 v2 runtime manifest and covers its reusable module kinds in the shared content registry', async () => {
    const runtime = await loadLessonRuntimeEntry('4-4');
    const manifest = runtime.interactiveManifest!;
    const moduleKinds = new Set(manifest.steps.flatMap((step) => step.modules.map((module) => module.kind)));
    const sharedKinds = [
      'compute.panel',
      'content.figure',
      'content.formula',
      'content.rich',
    ];
    const activityModuleKinds = ['activity.panel'];

    expect(runtime.lesson.interactive_manifest_path).toBe('/course-runtime/lessons/4-4/interactive-manifest.json');
    expect(manifest.contractVersion).toBe(2);
    expect(manifest.steps).toHaveLength(13);
    for (const kind of sharedKinds) {
      expect(moduleKinds.has(kind), kind).toBe(true);
    }
    for (const kind of activityModuleKinds) {
      expect(moduleKinds.has(kind), kind).toBe(true);
    }

    const moduleRegistry = Object.fromEntries(
      [...sharedKinds, ...activityModuleKinds].map((kind) => [
        kind,
        ({ module }: { module: { id: string; kind: string; payload: Record<string, unknown> } }) =>
          createElement('div', null, module.kind, module.id, JSON.stringify(module.payload)),
      ]),
    );
    const html = manifest.steps
      .map((step) =>
        renderToStaticMarkup(
          renderInteractiveManifestStep({
            manifest,
            step,
            moduleRegistry,
            extra: undefined,
          }),
        ),
      )
      .join('\n');

    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );

    for (const kind of sharedKinds) {
      expect(source, kind).toContain(`'${kind}':`);
    }
    for (const kind of activityModuleKinds) {
      expect(source, kind).not.toContain(`'${kind}':`);
    }
    expect(html).not.toContain('data-manifest-render-error');
    expect(html).toContain('串联校正破局');
    expect(html).toContain('三大串联校正网络标准化传函');
  });

  it('ships the reviewed 4-5 v2 runtime manifest with complete module payloads and activity layering', async () => {
    const runtime = await loadLessonRuntimeEntry('4-5');
    const manifest = runtime.interactiveManifest!;
    const sharedKinds = [
      'formula-card',
      'native-table',
      'summary-card',
    ];
    const activityModuleKinds = ['activity-card', 'quiz-card'];

    expect(runtime.lesson.interactive_manifest_path).toBe('/course-runtime/lessons/4-5/interactive-manifest.json');
    expect(manifest.contractVersion).toBe(2);
    expect(manifest.steps).toHaveLength(13);

    for (const step of manifest.steps) {
      expect(step.modules.length, step.id).toBeGreaterThan(0);
      for (const mod of step.modules) {
        expect(Object.keys(mod.payload ?? {}).length, `${step.id}:${mod.id}`).toBeGreaterThan(0);
      }
    }

    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/manifest-runtime/content-renderers.tsx'),
      'utf8',
    );
    for (const kind of sharedKinds) {
      expect(source, kind).toContain(`'${kind}':`);
    }
    for (const kind of activityModuleKinds) {
      expect(source, kind).not.toContain(`'${kind}':`);
    }

    expect(manifest.steps.find((step) => step.id === 'step-04')?.modules.find((mod) => mod.id === 's04-formula')?.payload.title).toBe('实用 PID 防护与失配扣角三条核心式');
    const posttestStep = manifest.steps.find((step) => step.id === 'step-12');
    expect(posttestStep?.contentBlocks.posttest_q3).toBeUndefined();
    expect(posttestStep?.interactionSpec.activityCards?.map((card) => card.id)).toEqual(['post-1', 'post-2', 'post-3']);
  });
});
