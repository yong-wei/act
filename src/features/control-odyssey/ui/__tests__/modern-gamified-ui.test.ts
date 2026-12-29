import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ODYSSEY_HERO_ART_SRC,
  ODYSSEY_HERO_LIGHT_ART_SRC,
  ODYSSEY_SEACHART_DARK_ART_SRC,
  ODYSSEY_SEACHART_LIGHT_ART_SRC,
} from '../odyssey-art-manifest';
import { GameRenderer } from '../GameRenderer';

const repoRoot = process.cwd();
const readRepoFile = (rel: string) => readFileSync(join(repoRoot, rel), 'utf8');

describe('Control Odyssey modern gamified UI overhaul', () => {
  it('ships dual-theme hero and campaign sea-chart WebP art assets on disk', () => {
    for (const assetPath of [
      ODYSSEY_HERO_ART_SRC,
      ODYSSEY_HERO_LIGHT_ART_SRC,
      ODYSSEY_SEACHART_DARK_ART_SRC,
      ODYSSEY_SEACHART_LIGHT_ART_SRC,
    ]) {
      expect(assetPath.endsWith('.webp')).toBe(true);
      expect(existsSync(join(repoRoot, 'public', assetPath))).toBe(true);
    }
  });

  it('removes redundant "版" naming across Control Odyssey UI, advisor, and catalog', () => {
    const files = [
      'src/features/control-odyssey/ui/ControlOdysseyWorkspace.tsx',
      'src/features/control-odyssey/ui/SeaChartLevelSelector.tsx',
      'src/features/control-odyssey/ui/MissionBriefingView.tsx',
      'src/features/control-odyssey/adapters/ai-advisor-client.ts',
    ];
    for (const file of files) {
      const src = readRepoFile(file);
      expect(src).not.toMatch(/深海潜航版|潜航版/);
    }
  });

  it('presents Cross-Domain Exploration with a full-width featured Odyssey banner and adaptive secondary grid', () => {
    const src = readRepoFile('src/app/interactive-learning/cross-domain-exploration/page.tsx');
    expect(src).toContain('/interactive-learning/control-odyssey?source=cross-domain-exploration');
    expect(src).toContain('ODYSSEY_HERO_LIGHT_ART_SRC');
    expect(src).toContain('ODYSSEY_HERO_ART_SRC');
    expect(src).toContain('data-featured-cross-domain-entry="control-odyssey"');
    expect(src).toContain('adaptiveGridClass');
  });

  it('renders SeaChartLevelSelector and MissionBriefingView directly full-bleed without nested max-w card shells', () => {
    const seaChart = readRepoFile('src/features/control-odyssey/ui/SeaChartLevelSelector.tsx');
    const briefing = readRepoFile('src/features/control-odyssey/ui/MissionBriefingView.tsx');
    const workspace = readRepoFile('src/features/control-odyssey/ui/ControlOdysseyWorkspace.tsx');

    expect(seaChart).toContain('data-odyssey-view="sea-chart-campaign-map"');
    expect(seaChart).toContain('ODYSSEY_SEACHART_LIGHT_ART_SRC');
    expect(seaChart).toContain('ODYSSEY_SEACHART_DARK_ART_SRC');
    expect(seaChart).not.toContain('max-w-[1440px]');

    expect(briefing).toContain('data-odyssey-view="tactical-loadout-deck"');
    expect(briefing).not.toContain('max-w-5xl');

    expect(workspace).toContain('ODYSSEY_HERO_LIGHT_ART_SRC');
    expect(workspace).toContain('data-odyssey-view="fullscreen-stage"');
    expect(workspace).toContain('fixed inset-0 z-40 flex h-dvh w-screen');
    expect(workspace).toContain('requestFullscreen');
  });

  it('uses fullscreen-safe positioning for LiveTuningDrawer and floating HUD with collapsible scope', () => {
    const drawer = readRepoFile('src/features/control-odyssey/ui/LiveTuningDrawer.tsx');
    const stage = readRepoFile('src/features/control-odyssey/ui/StageViewportView.tsx');

    expect(drawer).toContain('absolute inset-y-0 right-0');
    expect(drawer).not.toContain('fixed inset-y-0 right-0');
    expect(stage).toContain('onToggleFullscreen');
    expect(stage).toContain('展开实时示波器');
    expect(stage).toContain('surface="dark"');
  });

  it('fills 16:9, 16:10, and 21:9 fullscreen viewports edge-to-edge in GameRenderer without 2:1 black bars', () => {
    const renderer = new GameRenderer();
    const fakeCanvas = {
      width: 0,
      height: 0,
      clientWidth: 0,
      clientHeight: 0,
      style: { width: '', height: '' },
    } as unknown as HTMLCanvasElement;

    // 16:9 Full HD
    renderer.syncCanvasSize(fakeCanvas, 1920, 1080);
    expect(fakeCanvas.style.width).toBe('1920px');
    expect(fakeCanvas.style.height).toBe('1080px');
    expect(renderer.getVisibleWorldWidth()).toBeCloseTo(800, 3);

    // 16:10 MacBook
    renderer.syncCanvasSize(fakeCanvas, 1440, 900);
    expect(fakeCanvas.style.width).toBe('1440px');
    expect(fakeCanvas.style.height).toBe('900px');
    expect(renderer.getVisibleWorldWidth()).toBeCloseTo(800, 3);

    // 21:9 Ultrawide extends visible world width seamlessly
    renderer.syncCanvasSize(fakeCanvas, 2560, 1080);
    expect(fakeCanvas.style.width).toBe('2560px');
    expect(fakeCanvas.style.height).toBe('1080px');
    expect(renderer.getVisibleWorldWidth()).toBeGreaterThan(940);
  });
});
