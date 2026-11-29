import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildControlStageLabRequest } from '@/features/interactive/classroom-runtime/control-stage-lab';
import { extractCurvePoints } from '@/features/interactive/live-diagrams/live-control-plot';
import { COURSE_AI_CONTEXT_REGISTRY } from '@/lib/course-ai-contexts';
import { computeControlAnalysisServer } from '@/lib/control-engine/server';
import { getLiveDiagramSpec } from '@/lib/interactive-handout/diagrams';
import { parseInteractiveHandoutMarkdown } from '@/lib/interactive-handout/parser';
import {
  isRegisteredClassroomStageLayout,
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
} from '@/lib/interactive-lesson-manifest';

const repoRoot = process.cwd();
const featureBase = join(repoRoot, 'src/features/interactive/unit-2-2-time-response');
const manifestPath = join(repoRoot, 'course-content/runtime/lessons/2-2/interactive-manifest.json');
const contractPath = join(repoRoot, 'course-content/authoring/lessons/2-2/design/2-2-interactive-contract.yaml');
const handoutPath = join(repoRoot, 'course-content/authoring/lessons/2-2/design/2-2-handout.md');

describe('unit 2-2 interactive course (Classroom 2.0 pilot)', () => {
  it('registers the 2-2 AI context registry entry', () => {
    const registry = COURSE_AI_CONTEXT_REGISTRY['unit-2-2-time-domain-response-v1'];
    expect(registry).toBeDefined();
    expect(registry.courseMeta.courseTitle).toContain('时域响应基础');
  });

  it('uses Manifest v2 with 13 steps covering intro video, 63.2% anchor, s-plane drag, hotspot quiz, Manim formula theater, and feasible-region challenge', () => {
    const manifestRaw = readFileSync(manifestPath, 'utf8');
    const contractRaw = readFileSync(contractPath, 'utf8');
    expect(manifestRaw).toBe(contractRaw);

    const manifest = normalizeInteractiveRuntimeManifest(JSON.parse(manifestRaw));
    expect(manifest).not.toBeNull();
    expect(manifest!.contractVersion).toBe(2);
    expect(manifest!.steps).toHaveLength(13);
    expect(manifest!.steps[0]?.mediaBridge?.introVideoFilename).toBe('2-2-intro-video.mp4');

    for (const step of manifest!.steps) {
      expect(isRegisteredClassroomStageLayout(step.stageLayout), step.id).toBe(true);
      expect(step.beats?.length ?? 0, step.id).toBeGreaterThanOrEqual(2);
      for (const mod of step.modules) {
        const ref = mod.payload?.diagramRef;
        if (typeof ref === 'string') {
          expect(getLiveDiagramSpec(ref), `${step.id}:${ref}`).not.toBeNull();
        }
      }
    }

    const studentProjection = stripTeacherOnlyManifestFields(manifest!);
    const studentJson = JSON.stringify(studentProjection);
    expect(studentJson).not.toMatch(/\.(?:png|svg|jpg|webp)/i);
    expect(studentJson).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(studentJson).not.toContain('Rust');

    const step08 = manifest!.steps.find((s) => s.id === 'step-08');
    const step08Lab = step08?.modules.find((m) => m.id === 'ex1-lab');
    expect(step08?.subtitle).toContain('25/(s^2+4s+25)');
    expect(step08Lab?.payload).toMatchObject({
      scene: 'second_order_spectrum',
      initialParams: { zeta: 0.4, wn: 5.0 },
    });

    const step09 = manifest!.steps.find((s) => s.id === 'step-09');
    const step09Lab = step09?.modules.find((m) => m.id === 'ex2-feasible-lab');
    expect(step09?.subtitle).toContain('10\\%');
    expect(step09?.subtitle).toContain('0.5912');
    expect(step09?.interactionSpec.studentTask).toContain('10%');
    expect(step09?.interactionSpec.activityCards[0]?.prompt).toContain('0.5912');
    expect(step09?.interactionSpec.activityCards[0]?.referenceAnswer).toBe('zeta>=0.5912, sigma>=2.0');
    expect(step09Lab?.payload).toMatchObject({
      scene: 'feasible_region_challenge',
      feasibleRegion: {
        maxOvershootPercent: 10.0,
        maxSettlingTimeSec: 2.0,
        minZeta: 0.5912,
        minSigma: 2.0,
      },
    });

    const step10 = manifest!.steps.find((s) => s.id === 'step-10');
    expect(JSON.stringify(step10)).not.toContain('4.2 / ωn');
    expect(JSON.stringify(step10)).not.toContain('ITAE');

    const labScenes = manifest!.steps
      .flatMap((s) => s.modules)
      .filter((m) => m.kind === 'compute.panel' && m.payload.capabilityRef === 'control-stage-lab')
      .map((m) => m.payload.scene);

    expect(labScenes).toEqual(
      expect.arrayContaining([
        'first_order_anchor',
        'second_order_spectrum',
        'curve_hotspot_quiz',
        'feasible_region_challenge',
      ]),
    );
  });

  it('keeps 2-2 authoring handout free of static images, binds all live diagrams, and validates overview anchors', () => {
    const markdown = readFileSync(handoutPath, 'utf8');
    expect(markdown).not.toMatch(/!\[[^\]]*\]\([^)]+\)/);
    expect(markdown).not.toMatch(/模块\s*[0-9一二三四五]/);
    expect(markdown).not.toMatch(/\b(Rust|WASM|RK4)\b/i);

    const parsed = parseInteractiveHandoutMarkdown({ lessonId: '2-2', markdown });
    const sectionAnchors = new Set(parsed.sections.map((s) => s.anchorId));
    const overview = getLiveDiagramSpec('2-2-interactive-overview');
    expect(overview?.kind).toBe('interactive-overview');
    if (overview?.kind === 'interactive-overview') {
      for (const card of overview.cards) {
        expect(sectionAnchors.has(card.anchorId ?? ''), card.anchorId).toBe(true);
      }
    }
  });

  it('eliminates private TypeScript time-response-math and legacy hardcoded JSX in favor of Rust/WASM control-stage-lab', () => {
    expect(existsSync(join(featureBase, 'time-response-math.ts'))).toBe(false);
    expect(existsSync(join(featureBase, 'step-panels.tsx'))).toBe(false);
    expect(existsSync(join(featureBase, 'student-page.tsx'))).toBe(false);
    expect(existsSync(join(featureBase, 'teacher-page.tsx'))).toBe(false);

    // General second-order fixture (wn=4, zeta=0.5) is built strictly as an authoritative analysis request
    const fixtureRequest = buildControlStageLabRequest('second_order_spectrum', {
      K: 1,
      T: 1,
      zeta: 0.5,
      wn: 4,
      gain: 1,
    });
    expect(fixtureRequest.feedbackMode).toBe('open_loop');
    expect(fixtureRequest.includeTeachingAnnotations).toBe(true);
    expect(fixtureRequest.plant.numerator).toEqual([16]);
    expect(fixtureRequest.plant.denominator).toEqual([1, 4, 16]);
  });

  it('extracts openLoopPoles instead of closed-loop currentPoles when feedbackMode is open_loop', () => {
    const spec = getLiveDiagramSpec('2-2-example1-verified');
    expect(spec?.kind).toBe('live-plot');
    if (spec?.kind !== 'live-plot' || !spec.panels?.[0]?.curves?.[0]) return;
    const pzCurve = spec.panels[0].curves[0];
    const res = computeControlAnalysisServer(pzCurve.request);
    const pts = extractCurvePoints(pzCurve, 'pole-zero', { [pzCurve.requestKey]: res });
    expect(pts).toHaveLength(2);
    expect(pts[0]!.x).toBeCloseTo(-2, 4);
    expect(Math.abs(pts[0]!.y)).toBeCloseTo(Math.sqrt(21), 3);
  });

  it('defines the second-order parameter mapping cards and metric callouts in workspace metadata', async () => {
    const { SECOND_ORDER_PARAMETER_CARDS, TIME_DOMAIN_METRIC_CALLOUTS, WORKED_EXAMPLE_SEQUENCE } = await import(
      '@/features/interactive/unit-2-2-time-response/workspace'
    );

    expect(SECOND_ORDER_PARAMETER_CARDS.map((card) => card.key)).toEqual(['wn', 'zeta', 'wd']);
    expect(TIME_DOMAIN_METRIC_CALLOUTS.map((item) => item.key)).toEqual(['tr', 'tp', 'mp', 'ts']);
    expect(WORKED_EXAMPLE_SEQUENCE.map((item) => item.key)).toEqual(['read', 'wd', 'metrics']);
  });
});
