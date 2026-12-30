/**
 * @vitest-environment jsdom
 */
import fs from 'node:fs';
import path from 'node:path';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Video } from 'lucide-react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimulationClock } from '@/lib/simulation';
import {
  SIMULATION_FIXED_STEP_SECONDS,
  SIMULATION_MAX_SUB_STEPS,
} from '../lib/simulation-timing';
import { ONBOARDING_STORAGE_KEY } from '../components/simulation-onboarding-tour';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../scene/chrome', () => ({
  ChromePopoverButton: ({ label, currentLabel, tooltip }: { label: string; currentLabel: string; tooltip: string }) => (
    <div data-popover={label} title={tooltip}>
      <span>{label}:{currentLabel}</span>
    </div>
  ),
}));
vi.mock('../scene/environment', () => ({ EnvironmentPresetSwitcher: () => <span data-mock="env" /> }));
vi.mock('../scene/quality', () => ({
  SceneQualitySelect: () => <span data-mock="quality" />,
  useSceneQuality: () => ({
    tier: 'medium',
    override: 'medium',
    params: {
      particleScale: 0.5,
      waterTier: 'medium',
      postEnabled: false,
    },
  }),
}));
vi.mock('../scene/audio', () => ({ SoundscapeMuteToggle: () => <span data-mock="audio" /> }));
vi.mock('../scene/annotations', () => ({ AnnotationsGridToggle: () => <span data-mock="grid" /> }));

import {
  SceneQualityAttributes,
  VesselSimulationChrome,
  stepCourseSimulationBatch,
  useVesselSimulationShell,
} from '../simulations/vessel-simulation-shell';

const roots: Array<{ root: Root; host: HTMLElement }> = [];
const storageMap = new Map<string, string>();

function mount(element: React.ReactElement): HTMLElement {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(element);
  });
  roots.push({ root, host });
  return host;
}

beforeEach(() => {
  storageMap.clear();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storageMap.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storageMap.set(key, String(value));
      },
      removeItem: (key: string) => {
        storageMap.delete(key);
      },
      clear: () => {
        storageMap.clear();
      },
    },
  });
});

afterEach(() => {
  while (roots.length > 0) {
    const item = roots.pop()!;
    act(() => {
      item.root.unmount();
    });
    item.host.remove();
  }
  storageMap.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

describe('SceneQualityAttributes', () => {
  it('renders quality tier, override, wake particle cap, water tier, and post flag', () => {
    const host = mount(<SceneQualityAttributes />);
    const el = host.querySelector('[data-scene-quality-tier]') as HTMLElement | null;
    expect(el).not.toBeNull();
    expect(el!.hasAttribute('hidden')).toBe(true);
    expect(el!.getAttribute('data-scene-quality-tier')).toBe('medium');
    expect(el!.getAttribute('data-scene-quality-override')).toBe('medium');
    expect(el!.getAttribute('data-wake-particle-cap')).toBe('1100');
    expect(el!.getAttribute('data-water-tier')).toBe('medium');
    expect(el!.getAttribute('data-post-enabled')).toBe('false');
  });
});

describe('useVesselSimulationShell', () => {
  it('manages camera, grid, speedScale, fastComputeMode, onboarding, and timing refs', () => {
    let latestShell!: ReturnType<typeof useVesselSimulationShell>;
    function Harness({ override }: { override?: Parameters<typeof useVesselSimulationShell>[0]['fastComputeOverride'] }) {
      latestShell = useVesselSimulationShell({
        running: false,
        activeSeq: 1,
        fastComputeOverride: override,
      });
      return <span data-camera={latestShell.cameraMode} />;
    }

    mount(<Harness />);
    expect(latestShell.cameraMode).toBe('chase');
    expect(latestShell.showGrid).toBe(false);
    expect(latestShell.speedScale).toBe(8);
    expect(latestShell.speedScaleRef.current).toBe(8);
    expect(latestShell.fastComputeMode).toBe(false);
    expect(latestShell.resetCount).toBe(0);
    expect(latestShell.viewResetCount).toBe(0);
    expect(latestShell.onboardingOpen).toBe(false);
    expect(latestShell.clockRef.current).toBeInstanceOf(SimulationClock);
    expect(latestShell.batchCarryRef.current).toBe(0);
    expect(latestShell.lastTimeRef.current).toBe(0);
    expect(latestShell.lastHudUpdateRef.current).toBe(0);
    expect(latestShell.lastTrajectoryTimeRef.current).toBe(0);
    expect(latestShell.markRef.current).toBe(-1);
    expect(latestShell.animationRef.current).toBeNull();
    expect(latestShell.sceneTheme.mode).toBe('dark');

    act(() => {
      latestShell.setCameraMode('tactical');
      latestShell.toggleGrid();
      latestShell.setSpeedScale(4);
      latestShell.toggleFastComputeMode();
      latestShell.setResetCount((v) => v + 1);
      latestShell.setViewResetCount((v) => v + 1);
      latestShell.handleHeroIntroComplete();
    });

    expect(latestShell.cameraMode).toBe('tactical');
    expect(latestShell.showGrid).toBe(true);
    expect(latestShell.speedScale).toBe(4);
    expect(latestShell.speedScaleRef.current).toBe(4);
    expect(latestShell.fastComputeMode).toBe(true);
    expect(latestShell.resetCount).toBe(1);
    expect(latestShell.viewResetCount).toBe(1);
    expect(latestShell.onboardingOpen).toBe(true);

    // Respects stored onboarding completion
    window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    act(() => {
      latestShell.setOnboardingOpen(false);
      latestShell.handleHeroIntroComplete();
    });
    expect(latestShell.onboardingOpen).toBe(false);

    // Respects fastComputeOverride
    const overrideToggle = vi.fn();
    mount(
      <Harness
        override={{
          fastComputeMode: true,
          actualSpeedScale: 1.5,
          recordSimProgress: vi.fn(),
          toggleFastComputeMode: overrideToggle,
        }}
      />,
    );
    expect(latestShell.fastComputeMode).toBe(true);
    expect(latestShell.actualSpeedScale).toBe(1.5);
    act(() => {
      latestShell.toggleFastComputeMode();
    });
    expect(overrideToggle).toHaveBeenCalledTimes(1);
  });
});

describe('stepCourseSimulationBatch', () => {
  it('advances fixed-step clock, plans adaptive batch, samples at 1Hz mark, and flushes at completion', () => {
    const clock = new SimulationClock({
      dt: SIMULATION_FIXED_STEP_SECONDS,
      maxSubSteps: SIMULATION_MAX_SUB_STEPS,
    });
    const batchCarryRef = { current: 0 };
    const lastTimeRef = { current: 1000 };
    const markRef = { current: -1 };
    const trace: Array<{ timeS: number; value: number }> = [];
    let currentTimeS = 0;
    let completed = false;
    const durationS = 2;

    const course = {
      ready: true,
      running: true,
      get completed() {
        return completed;
      },
      durationS,
      read: () => ({ timeS: currentTimeS }),
      advance: (stepS: number) => {
        const prev = currentTimeS;
        currentTimeS = Math.min(durationS, currentTimeS + stepS);
        const mid = (prev + currentTimeS) * 0.5;
        trace.push({ timeS: mid, value: mid * 10 });
        trace.push({ timeS: currentTimeS, value: currentTimeS * 10 });
        if (currentTimeS >= durationS - 1e-8) completed = true;
        return { timeS: currentTimeS };
      },
      traceLength: () => trace.length,
      traceSlice: (startIndex: number) => trace.slice(startIndex),
      inputSchedule: () => ({}),
    };

    const observed: Array<{ timeS: number }> = [];
    const tracked: Array<{ timeS: number }> = [];
    const seenTracePoints: number[] = [];
    const flushSamples = vi.fn();

    // Frame 1: 125ms real delta at 8x => 1.0s sim time
    const res1 = stepCourseSimulationBatch({
      course,
      timestamp: 1125,
      speedScale: 8,
      clock,
      batchCarryRef,
      lastTimeRef,
      markRef,
      extractSamples: (pts) => pts.map((pt) => ({ timeS: pt.timeS })),
      observe: (sample) => observed.push(sample),
      trackLatest: (sample) => tracked.push(sample),
      flushSamples,
      onTracePoint: (pt) => seenTracePoints.push(pt.timeS),
    });

    expect(res1.stepS).toBeGreaterThan(0);
    expect(res1.frame?.timeS).toBeGreaterThan(0.9);
    expect(lastTimeRef.current).toBe(1125);
    expect(observed.length).toBeGreaterThanOrEqual(1);
    expect(tracked).toHaveLength(1);
    expect(seenTracePoints).toHaveLength(2);
    expect(flushSamples).not.toHaveBeenCalled();

    // Frame 2 + Frame 3: advance past durationS => triggers flushSamples
    stepCourseSimulationBatch({
      course,
      timestamp: 1300,
      speedScale: 8,
      clock,
      batchCarryRef,
      lastTimeRef,
      markRef,
      extractSamples: (pts) => pts.map((pt) => ({ timeS: pt.timeS })),
      observe: (sample) => observed.push(sample),
      trackLatest: (sample) => tracked.push(sample),
      flushSamples,
    });
    const res3 = stepCourseSimulationBatch({
      course,
      timestamp: 1400,
      speedScale: 8,
      clock,
      batchCarryRef,
      lastTimeRef,
      markRef,
      extractSamples: (pts) => pts.map((pt) => ({ timeS: pt.timeS })),
      observe: (sample) => observed.push(sample),
      trackLatest: (sample) => tracked.push(sample),
      flushSamples,
    });

    expect(res3.frame?.timeS).toBeCloseTo(durationS, 6);
    expect(flushSamples).toHaveBeenCalledTimes(1);
  });
});

describe('VesselSimulationChrome', () => {
  it('renders root shell, quality attributes, canvas, children, camera switcher, top bar, and overlays', () => {
    const onModeChange = vi.fn();
    const host = mount(
      <VesselSimulationChrome
        sceneShellName="cruise"
        canvas={<div data-test-canvas="true" />}
        topBar={{ title: '测试舰船', subtitle: '测试副标题', badge: 'Test / OBE' }}
        cameraSwitcher={{
          currentMode: 'chase',
          onModeChange,
          onViewReset: vi.fn(),
          views: [
            { id: 'chase', label: '跟船', shortLabel: '跟', icon: Video, description: '跟船' },
          ],
          gridEnabled: false,
          onToggleGrid: vi.fn(),
          speedScale: 8,
          onSpeedChange: vi.fn(),
          maxSpeedScale: 8,
        }}
        overlays={<div data-test-overlay="true" />}
      >
        <div data-test-dock="true" />
      </VesselSimulationChrome>,
    );

    const root = host.querySelector('[data-sim-ui]') as HTMLElement | null;
    expect(root).not.toBeNull();
    expect(root!.getAttribute('data-scene-shell')).toBe('cruise');
    expect(host.querySelector('[data-scene-quality-tier="medium"]')).not.toBeNull();
    expect(host.querySelector('[data-test-canvas="true"]')).not.toBeNull();
    expect(host.querySelector('[data-test-dock="true"]')).not.toBeNull();
    expect(host.querySelector('[data-test-overlay="true"]')).not.toBeNull();
    expect(host.querySelector('[data-simulation-scene-title="测试舰船"]')).not.toBeNull();
    expect(host.querySelector('[data-simulation-local-bottom-tool-strip="camera-controls"]')).not.toBeNull();
  });

  it('contains zero raw hex, rgba, or tailwind palette literals in vessel-simulation-shell.tsx', () => {
    const shellSource = fs
      .readFileSync(path.join(process.cwd(), 'src/resources/simulations/simulations/vessel-simulation-shell.tsx'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    const forbiddenPalette =
      /#[0-9a-fA-F]{3,8}\b|\brgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,|\b(?:bg|text|border|shadow|ring|from|via|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white)(?:-\d{2,3})?(?:\/\d{1,3})?\b/;
    expect(shellSource).not.toMatch(forbiddenPalette);
  });
});
