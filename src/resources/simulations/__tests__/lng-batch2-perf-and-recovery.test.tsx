/**
 * @vitest-environment jsdom
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../scene/chrome', () => ({
  ChromePopoverButton: ({ label, currentLabel, tooltip, tail }: { label: string; currentLabel: string; tooltip: string; tail?: React.ReactNode }) => (
    <div data-popover={label} title={tooltip}>
      <span>{label}:{currentLabel}</span>
      {tail}
    </div>
  ),
}));
vi.mock('../scene/environment', () => ({ EnvironmentPresetSwitcher: () => <span data-mock="env" /> }));
vi.mock('../scene/quality', () => ({ SceneQualitySelect: () => <span data-mock="quality" /> }));
vi.mock('../scene/audio', () => ({ SoundscapeMuteToggle: () => <span data-mock="audio" /> }));
vi.mock('../scene/annotations', () => ({ AnnotationsGridToggle: () => <span data-mock="grid" /> }));

import { CameraViewSwitcher } from '../components/camera-view-switcher';
import { lngCourseDefaultSettings, type LngCourseSettings } from '../experiments/lng-course';
import { LngCourseControls } from '../experiments/lng-course-controls';
import { LNG_CONTROL_NOTICES } from '../experiments/lng-step-specs';
import { LNG_COURSE_EXPERIMENT } from '../experiments/lng-experiment';
import type { VesselExperimentController } from '../simulations/use-vessel-experiment';
import { VesselStepList } from '../simulations/vessel-experiment-panels';

const roots: Array<{ root: Root; host: HTMLElement }> = [];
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

afterEach(() => {
  while (roots.length > 0) {
    const item = roots.pop()!;
    act(() => {
      item.root.unmount();
    });
    item.host.remove();
  }
  vi.restoreAllMocks();
});

describe('阶段二：实测倍速、极速计算切换与刷新恢复提示', () => {
  it('CameraViewSwitcher 在实测倍速明显低于目标倍速时展示实测徽标，并支持极速计算开关切换', () => {
    const toggleFast = vi.fn();
    const hostNormal = mount(
      <CameraViewSwitcher
        currentMode="chase"
        onModeChange={vi.fn()}
        speedScale={8}
        onSpeedChange={vi.fn()}
        actualSpeedScale={7.2}
        fastComputeMode={false}
        onToggleFastCompute={toggleFast}
      />,
    );
    expect(hostNormal.querySelector('[data-actual-speed-scale]')).toBeNull();
    const toggleBtn = hostNormal.querySelector('[data-fast-compute-toggle]') as HTMLButtonElement;
    expect(toggleBtn).not.toBeNull();
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');
    expect(toggleBtn.textContent).toContain('极速计算');
    act(() => {
      toggleBtn.click();
    });
    expect(toggleFast).toHaveBeenCalledTimes(1);

    const hostLagged = mount(
      <CameraViewSwitcher
        currentMode="chase"
        onModeChange={vi.fn()}
        speedScale={8}
        onSpeedChange={vi.fn()}
        actualSpeedScale={0.42}
        fastComputeMode
        onToggleFastCompute={toggleFast}
      />,
    );
    const badge = hostLagged.querySelector('[data-actual-speed-scale]') as HTMLElement | null;
    expect(badge).not.toBeNull();
    expect(badge!.textContent).toContain('实测 0.4x');
    const toggleActive = hostLagged.querySelector('[data-fast-compute-toggle]') as HTMLButtonElement;
    expect(toggleActive.getAttribute('aria-pressed')).toBe('true');
    expect(toggleActive.textContent).toContain('极速计算已开');
  });

  it('VesselStepList 在 recovering=true 时展示同步提示条，恢复结束后消失', () => {
    const hostSyncing = mount(
      <VesselStepList
        experiment={LNG_COURSE_EXPERIMENT}
        activeSeq={7}
        viewSeq={7}
        doneSeqs={[1, 2, 3, 4, 5, 6]}
        recovering
        onOpen={vi.fn()}
      />,
    );
    const notice = hostSyncing.querySelector('[data-course-recovering]');
    expect(notice).not.toBeNull();
    expect(notice!.textContent).toContain('正在同步云端实验进度与证据');
    expect(hostSyncing.textContent).toContain('当前进行第 7 步');
    expect(hostSyncing.textContent).toContain('6/20');

    const hostDone = mount(
      <VesselStepList
        experiment={LNG_COURSE_EXPERIMENT}
        activeSeq={7}
        viewSeq={7}
        doneSeqs={[1, 2, 3, 4, 5, 6]}
        recovering={false}
        onOpen={vi.fn()}
      />,
    );
    expect(hostDone.querySelector('[data-course-recovering]')).toBeNull();
  });

  it('LngCourseControls 第 7 步显示无需点「开始」的靠泊规划提示，点击禁用「开始」按钮时给出明确引导', () => {
    const notifyFeedback = vi.fn();
    const session = {
      activeSeq: 7,
      viewSeq: 7,
      busy: false,
      tour: { active: false },
      notifyFeedback,
      course: {
        scopeKey: 'lng:qa:step7-ui',
        ready: true,
        recoveryFailed: false,
        running: false,
        completed: false,
        canFinish: false,
        settings: lngCourseDefaultSettings(7),
        setSettings: vi.fn(),
        setDesignModelId: vi.fn(),
        designModelId: '',
        plannedRunId: '00000000-0000-4000-8000-000000000799',
        models: [],
        runs: [],
        comparisons: [],
        read: () => null,
        start: vi.fn(async () => undefined),
        pause: vi.fn(async () => undefined),
        reset: vi.fn(async () => undefined),
        finish: vi.fn(async () => undefined),
        freezePrediction: vi.fn(async () => undefined),
      },
    } as unknown as VesselExperimentController<LngCourseSettings>;

    const host = mount(<LngCourseControls session={session} timeS={0} />);
    expect(host.textContent).toContain(LNG_CONTROL_NOTICES[7]!.body);

    const disabledStartWrapper = host.querySelector('[data-disabled-primary-wrapper]') as HTMLElement | null;
    expect(disabledStartWrapper).not.toBeNull();
    act(() => {
      disabledStartWrapper!.click();
    });
    expect(notifyFeedback).toHaveBeenCalledTimes(1);
    expect(notifyFeedback.mock.calls[0][0]).toContain('无需点击「开始」跑实船');
    expect(notifyFeedback.mock.calls[0][1]).toBe('warning');
  });
});
