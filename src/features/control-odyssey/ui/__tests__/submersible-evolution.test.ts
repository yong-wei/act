import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { extractGhostAppearanceSnapshot } from '@/features/control-odyssey/adapters/prisma-repository';
import { LevelGenerator, getTierConfig } from '@/features/control-odyssey/domain/public-api';
import { AuvAvatar } from '../AuvAvatar';
import { GameRenderer } from '../GameRenderer';
import {
  SUBMERSIBLE_EVOLUTIONS,
  SUBMERSIBLE_MODULE_SPRITES,
  getCompensatorCanardSprite,
  resolveSubmersibleEvolution,
} from '../odyssey-art-manifest';

function createMockCanvas2dContext() {
  const noop = vi.fn();
  const mockGrad = { addColorStop: vi.fn() };
  return {
    save: noop,
    restore: noop,
    setTransform: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    roundRect: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    fillText: noop,
    setLineDash: noop,
    drawImage: noop,
    createLinearGradient: vi.fn(() => mockGrad),
    createRadialGradient: vi.fn(() => mockGrad),
    createPattern: vi.fn(() => null),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: 'left',
  } as unknown as CanvasRenderingContext2D;
}

describe('Control Odyssey submersible evolution & historical ghost appearance', () => {
  it('maps hardware level sums across all five Chinese submersible evolution stages', () => {
    expect(resolveSubmersibleEvolution({ actuator: 1, sensor: 1, avionics: 1 }).stage).toBe(1);
    expect(resolveSubmersibleEvolution({ actuator: 2, sensor: 1, avionics: 1 }).stage).toBe(1);
    expect(resolveSubmersibleEvolution({ actuator: 2, sensor: 2, avionics: 1 }).stage).toBe(2);
    expect(resolveSubmersibleEvolution({ actuator: 3, sensor: 2, avionics: 2 }).stage).toBe(2);
    expect(resolveSubmersibleEvolution({ actuator: 3, sensor: 3, avionics: 2 }).stage).toBe(3);
    expect(resolveSubmersibleEvolution({ actuator: 4, sensor: 3, avionics: 3 }).stage).toBe(3);
    expect(resolveSubmersibleEvolution({ actuator: 4, sensor: 4, avionics: 3 }).stage).toBe(4);
    expect(resolveSubmersibleEvolution({ actuator: 5, sensor: 4, avionics: 4 }).stage).toBe(4);
    expect(resolveSubmersibleEvolution({ actuator: 5, sensor: 5, avionics: 4 }).stage).toBe(5);
    expect(resolveSubmersibleEvolution({ actuator: 5, sensor: 5, avionics: 5 }).stage).toBe(5);

    expect(SUBMERSIBLE_EVOLUTIONS.map((item) => item.hullSprite)).toEqual([
      '/assets/control-odyssey/submersible/hull-evo-1.webp',
      '/assets/control-odyssey/submersible/hull-evo-2.webp',
      '/assets/control-odyssey/submersible/hull-evo-3.webp',
      '/assets/control-odyssey/submersible/hull-evo-4.webp',
      '/assets/control-odyssey/submersible/hull-evo-5.webp',
    ]);
    expect(getCompensatorCanardSprite('lead')).toBe(SUBMERSIBLE_MODULE_SPRITES.canardLead);
    expect(getCompensatorCanardSprite('lag')).toBe(SUBMERSIBLE_MODULE_SPRITES.canardLag);
    expect(getCompensatorCanardSprite('lead_lag')).toBe(SUBMERSIBLE_MODULE_SPRITES.canardLeadLag);
    expect(getCompensatorCanardSprite('none')).toBeNull();
  });

  it('extracts historical ghost appearance from v2 authority snapshots and v1 legacy runs without DB schema changes', () => {
    const v2Appearance = extractGhostAppearanceSnapshot(
      {
        controlMode: 'AUTO',
        controllerId: 'PID',
        compensator: { kind: 'lead_lag', gain: 1.2, zeroFreq: 2, poleFreq: 8 },
        twoDof: { enabled: true, tauR: 0.35 },
        enableSpeedFeedback: true,
        enableFeedforward: true,
        enableSmithPredictor: true,
        authoritySnapshot: {
          hardwareLevels: { actuator: 5, sensor: 4, avionics: 5 },
        },
      },
      null,
    );
    expect(v2Appearance).toEqual({
      controlMode: 'AUTO',
      controllerId: 'PID',
      compensatorKind: 'lead_lag',
      enableFeedforward: true,
      enableSpeedFeedback: true,
      enableSmithPredictor: true,
      enableTwoDof: true,
      hardwareLevels: { actuator: 5, sensor: 4, avionics: 5 },
    });
    expect(resolveSubmersibleEvolution(v2Appearance?.hardwareLevels).stage).toBe(5);

    const legacyAppearance = extractGhostAppearanceSnapshot(
      {
        controlMode: 'AUTO',
        controllerId: 'PD',
        enableSpeedFeedback: true,
        enableFeedforward: false,
        enableSmithPredictor: false,
        legacyControllerLevels: { P: 10, PI: 0, PD: 8, PID: 0, VFB: 6, FF: 0, SMITH: 0 },
      },
      null,
    );
    expect(legacyAppearance?.hardwareLevels).toEqual({ actuator: 5, sensor: 3, avionics: 4 });
    expect(resolveSubmersibleEvolution(legacyAppearance?.hardwareLevels).stage).toBe(4);

    expect(extractGhostAppearanceSnapshot({}, null)).toBeNull();
    expect(extractGhostAppearanceSnapshot(null, null)).toBeNull();
  });

  it('renders layered AuvAvatar WebP assets with modular attachments and unique SVG defs IDs', () => {
    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(AuvAvatar, {
          controlMode: 'AUTO',
          controllerId: 'P',
          compensatorKind: 'lead',
          enableSpeedFeedback: true,
          hardwareLevels: { actuator: 4, sensor: 1, avionics: 1 },
          showStageBadge: true,
        }),
        createElement(AuvAvatar, {
          controlMode: 'AUTO',
          controllerId: 'PID',
          compensatorKind: 'lead_lag',
          enableFeedforward: true,
          enableSmithPredictor: true,
          enableTwoDof: true,
          hardwareLevels: { actuator: 5, sensor: 5, avionics: 5 },
          animate: true,
        }),
      ),
    );

    expect(html).toContain('data-evo-stage="2"');
    expect(html).toContain('/assets/control-odyssey/submersible/hull-evo-2.webp');
    expect(html).toContain('/assets/control-odyssey/submersible/canard-lead.webp');
    expect(html).toContain('/assets/control-odyssey/submersible/module-vfb.webp');
    expect(html).toContain('/assets/control-odyssey/submersible/module-pumpjet.webp');
    expect(html).toContain('data-evo-stage="5"');
    expect(html).toContain('/assets/control-odyssey/submersible/hull-evo-5.webp');
    expect(html).toContain('/assets/control-odyssey/submersible/canard-lead-lag.webp');

    const ids = Array.from(html.matchAll(/<defs>[\s\S]*?<\/defs>/g))
      .flatMap((block) => Array.from(block[0].matchAll(/\sid="([^"]+)"/g)).map((m) => m[1]));
    expect(ids.length).toBeGreaterThan(4);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders all five sea sectors and historical ghost replay without errors', () => {
    const renderer = new GameRenderer();
    const ctx = createMockCanvas2dContext();
    const canvas = { width: 800, height: 400, style: { width: '800px', height: '400px' } } as HTMLCanvasElement;

    const sectorRepresentativeLevels = ['level-1', 'level-4', 'level-7', 'level-10', 'level-13'];
    for (const levelId of sectorRepresentativeLevels) {
      const tierConfig = getTierConfig(levelId, 'gold');
      const gen = new LevelGenerator();
      const segments = gen.generateSegments(
        600,
        tierConfig.distance,
        tierConfig.reference,
        tierConfig.envelope,
        tierConfig.disturbance,
      );
      const pose = renderer.render(
        ctx,
        canvas,
        {
          levelId,
          gameState: 'RUNNING',
          scrollX: 120,
          shipY: 200,
          shipV: 12,
          shipU: 1.4,
          actuatorSaturated: false,
          controlMode: 'AUTO',
          autoOffset: 0,
          maxDistance: tierConfig.distance,
          segments,
          tierConfig,
          telemetry: [
            { r: 200, y: 196, rawY: 196, u: 1.1, distance: 120, time: 0.5, error: 4 },
            { r: 200, y: 200, rawY: 200, u: 1.4, distance: 260, time: 1.2, error: 0 },
          ],
          ghostTrace: [
            { distance: 100, y: 192, r: 200, time: 0.4 },
            { distance: 260, y: 204, r: 200, time: 1.2 },
            { distance: 420, y: 198, r: 200, time: 2.0 },
          ],
          ghostAppearance: {
            controlMode: 'AUTO',
            controllerId: 'PID',
            compensatorKind: 'lead',
            enableFeedforward: true,
            enableSpeedFeedback: true,
            enableSmithPredictor: false,
            enableTwoDof: false,
            hardwareLevels: { actuator: 3, sensor: 3, avionics: 3 },
          },
          hardwareLevels: { actuator: 4, sensor: 4, avionics: 4 },
        },
        16,
      );

      expect(Number.isFinite(pose.pitchDeg)).toBe(true);
      expect(pose.shipY).toBe(200);
    }
  });
});
