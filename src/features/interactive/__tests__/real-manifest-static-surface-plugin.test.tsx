import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { normalizeInteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';
import { createManifestContentModuleRegistry } from '../shared/manifest-runtime/content-renderers';
import { renderInteractiveManifestStep } from '../shared/manifest-runtime/layout-renderer';
import { composeManifestPluginRegistry } from '../shared/manifest-runtime/plugins/plugin-contract';
import { staticSurface3DPluginSet } from '../shared/manifest-runtime/plugins/static-surface-3d-module';

/**
 * Issue #1575 acceptance against a canonical `static-surface-3d` manifest
 * fixture (1-2 migrated to the 2026 zero-jargon three-domain syllabus and no
 * longer embeds the transfer-function 3D magnitude surface).
 */
describe('canonical manifest static-surface-3d plugin pipeline', () => {
  const raw = {
    contract_version: 1,
    lesson_id: '2-3',
    course_title: '2-3 测试夹具：极点幅值曲面',
    steps: {
      'step-09': {
        id: 'step-09',
        title: '极点的几何来源——三维幅值曲面',
        boppps_stage: 'Participatory',
        layout: { template: 'stacked_regions', regions: [{ id: 'main', width: 'full', order: 1 }] },
        modules: [
          {
            id: 'magnitude-surface',
            region: 'main',
            kind: 'compute.panel',
            must_be_visible: true,
            payload: {
              capabilityRef: 'static-surface-3d',
              spec_key: 'pole_magnitude_3d',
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
  };
  const manifest = normalizeInteractiveRuntimeManifest(raw);
  expect(manifest).not.toBeNull();

  const step = manifest
    ? Object.values(manifest.steps).find((candidate) =>
      candidate.modules.some((entry) => entry.payload.capabilityRef === 'static-surface-3d'),
    )
    : undefined;
  const pilotModule = step?.modules.find((candidate) => candidate.payload.capabilityRef === 'static-surface-3d');

  it('step-09 declares the pilot module', () => {
    expect(step?.id).toBe('step-09');
    expect(pilotModule?.kind).toBe('compute.panel');
  });

  it('renders the pilot through the owned plugin with characterization markers', () => {
    expect(step).toBeDefined();
    expect(manifest).toBeDefined();
    const extra = { revealProgress: 0, allowInlineReveal: false };
    const html = renderToStaticMarkup(
      renderInteractiveManifestStep({
        manifest: manifest!,
        step: step!,
        moduleRegistry: createManifestContentModuleRegistry(extra),
        extra,
      }),
    );
    expect(html).toContain('data-static-surface-3d-panel="magnitude-surface"');
    expect(html).toContain('data-static-surface-viewport');
    expect(html).not.toContain('manifest-plugin-missing:compute.panel:static-surface-3d');
  });

  it('projects identical role-safe views with no reference-answer leakage', () => {
    expect(manifest && step && pilotModule).toBeTruthy();
    const registry = composeManifestPluginRegistry([staticSurface3DPluginSet]);
    const lookup = registry.lookupModule({ moduleKind: 'compute.panel', capabilityRef: 'static-surface-3d' });
    expect(lookup.status).toBe('rendered');
    if (lookup.status !== 'rendered' || !manifest || !step || !pilotModule) return;
    const plugin = lookup.plugin;
    const project = (role: 'student' | 'teacher') =>
      plugin.projectRole(plugin.schema({ manifest, step, module: pilotModule, role }), role);
    const studentView = project('student');
    const teacherView = project('teacher');
    expect(studentView).toEqual(teacherView);
    expect(JSON.stringify(studentView)).not.toMatch(/referenceAnswer|teacherOnly|diagnostic/i);
  });

  it('keeps unmigrated compute.panel capabilities on the central path', () => {
    const registry = composeManifestPluginRegistry([staticSurface3DPluginSet]);
    expect(registry.lookupModule({ moduleKind: 'compute.panel', capabilityRef: 'control-workbench' }).status)
      .toBe('unclaimed');
    expect(registry.lookupModule({ moduleKind: 'compute.panel', capabilityRef: 'interactive-figure' }).status)
      .toBe('unclaimed');
    expect(registry.lookupModule({ moduleKind: 'compute.panel', capabilityRef: 'static-surface-3d' }).status)
      .toBe('rendered');
  });

  it('threads the viewer role through the pipeline; the pilot projects identical teacher/student output', () => {
    expect(step).toBeDefined();
    expect(manifest).toBeDefined();
    const render = (viewerRole: 'student' | 'teacher') => {
      const extra = { revealProgress: 0, allowInlineReveal: false, viewerRole };
      return renderToStaticMarkup(
        renderInteractiveManifestStep({
          manifest: manifest!,
          step: step!,
          moduleRegistry: createManifestContentModuleRegistry(extra),
          extra,
        }),
      );
    };
    const studentHtml = render('student');
    const teacherHtml = render('teacher');
    expect(studentHtml).toContain('data-static-surface-3d-panel="magnitude-surface"');
    expect(teacherHtml).toContain('data-static-surface-3d-panel="magnitude-surface"');
    // The pilot declares an identity projection: the same module id, markers,
    // and content render for both roles, with no teacher-only payload.
    expect(teacherHtml).toBe(studentHtml);
  });
});
