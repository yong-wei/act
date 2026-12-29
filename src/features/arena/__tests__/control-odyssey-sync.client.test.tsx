// @vitest-environment jsdom

import React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ControlProfileSnapshot } from '@/app/actions/control-odyssey';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';

const mocks = vi.hoisted(() => ({
  submitGameScore: vi.fn(),
  getControlProfile: vi.fn(),
  getTopControlConfigs: vi.fn(),
  getPersonalBestGhostTrace: vi.fn(),
  getPersonalBestGhostReplay: vi.fn().mockResolvedValue(null),
  getLevelLeaderboard: vi.fn(),
  getControlAiHistory: vi.fn(),
  purchaseStructure: vi.fn(),
  upgradeHardware: vi.fn(),
  acknowledgeLegacyMigrationNotice: vi.fn(),
  completeArenaPath: vi.fn().mockResolvedValue(true),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', () => ({ useSearchParams: () => mocks.searchParams }));
vi.mock('@/app/actions/control-odyssey', () => ({
  submitGameScore: mocks.submitGameScore,
  getControlProfile: mocks.getControlProfile,
  getTopControlConfigs: mocks.getTopControlConfigs,
  getPersonalBestGhostTrace: mocks.getPersonalBestGhostTrace,
  getPersonalBestGhostReplay: mocks.getPersonalBestGhostReplay,
  getLevelLeaderboard: mocks.getLevelLeaderboard,
  getControlAiHistory: mocks.getControlAiHistory,
  purchaseStructure: mocks.purchaseStructure,
  upgradeHardware: mocks.upgradeHardware,
  acknowledgeLegacyMigrationNotice: mocks.acknowledgeLegacyMigrationNotice,
}));
vi.mock('@/features/arena/arena-path-journey-control', () => ({
  useArenaPathSubmissionCompletion: () => mocks.completeArenaPath,
}));
vi.mock('@/lib/control-engine/client', () => ({
  isBrowserControlEngineReady: () => true,
  preloadBrowserControlEngine: async () => undefined,
  computeSimulationStepBrowserSync: vi.fn(),
}));
vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button onClick={onClick} {...props}>
      {children}
    </button>
  ),
}));
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open?: boolean }) => (open ? <>{children}</> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
}));
vi.mock('@/features/control-odyssey/ui/GameCanvas', () => ({
  GameCanvas: () => <div data-testid="mock-game-canvas" />,
}));
vi.mock('@/features/control-odyssey/ui/TelemetryScope', () => ({
  TelemetryScope: () => <div data-testid="mock-telemetry-scope" />,
}));
vi.mock('@/features/control-odyssey/ui/AuvAvatar', () => ({
  AuvAvatar: () => <div data-testid="mock-auv-avatar" />,
}));
vi.mock('@/features/control-odyssey/ui/TuningPanel', () => ({
  TuningPanel: ({ aiSection }: { aiSection?: React.ReactNode }) => <div>{aiSection}</div>,
}));
vi.mock('@/features/control-odyssey/ui/SeaChartLevelSelector', () => ({
  SeaChartLevelSelector: ({ onConfirmLevel }: { onConfirmLevel: (levelId?: string) => void }) => (
    <button type="button" onClick={() => onConfirmLevel('level-1')}>
      整备并启航
    </button>
  ),
}));

import { ControlOdysseyGame } from '@/resources/interactive-learning/control-odyssey';

const profile: ControlProfileSnapshot = {
  credits: 120,
  unlockedStructures: ['P', 'PI'],
  hardwareLevels: { actuator: 2, sensor: 1, avionics: 1 },
  tierProgress: { 'level-1': 'silver' },
  bestScores: { 'level-1': { overall: 820, tiers: { bronze: 820 } } },
  legacyMigrationNotice: null,
};

describe('Control Odyssey v2 sync lifecycle', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    useGameStore.getState().resetGame();
    mocks.submitGameScore.mockResolvedValue({
      status: 'succeeded',
      id: 'run-db-1',
      score: 9800,
    });
    mocks.getControlProfile.mockResolvedValue(profile);
    mocks.getTopControlConfigs.mockResolvedValue([]);
    mocks.getPersonalBestGhostTrace.mockResolvedValue(null);
    mocks.getLevelLeaderboard.mockResolvedValue([]);
    mocks.getControlAiHistory.mockResolvedValue(null);
    mocks.searchParams = new URLSearchParams();
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.clearAllMocks();
  });

  async function openVictory(options?: { arenaTaskId?: string }) {
    const searchParams = options?.arenaTaskId
      ? new URLSearchParams(`arenaTask=${options.arenaTaskId}&odysseyLevelId=level-1`)
      : mocks.searchParams;

    await act(async () =>
      root.render(
        <ControlOdysseyGame
          arenaTaskId={options?.arenaTaskId}
          searchParams={searchParams}
          completeArenaPath={options?.arenaTaskId ? mocks.completeArenaPath : undefined}
        />,
      ),
    );

    if (!options?.arenaTaskId) {
      await act(async () =>
        Array.from(container.querySelectorAll('button'))
          .find((button) => button.textContent?.includes('进入深海海图选关'))
          ?.click(),
      );
      await act(async () =>
        Array.from(container.querySelectorAll('button'))
          .find((button) => button.textContent?.includes('整备并启航'))
          ?.click(),
      );
    }

    await act(async () =>
      Array.from(container.querySelectorAll('button'))
        .find((button) => button.textContent?.includes('开始潜航任务'))
        ?.click(),
    );

    await act(async () => {
      useGameStore.setState({
        gameState: 'VICTORY',
        metrics: {
          maxOvershoot: 1.5,
          settlingTime: 2.8,
          steadyError: 0.2,
          avgRelativeError: 0.8,
          controlEnergy: 1.2,
          controlSmoothness: 0.4,
        },
        inputTrace: {
          version: 2,
          totalSteps: 1160,
          seedVersion: 2,
          changes: [
            {
              step: 0,
              command: 0,
              config: useGameStore.getState().buildRunConfig(),
            },
          ],
        },
      });
    });
  }

  it('reaches synchronized after profile best-score rerender and later config completion', async () => {
    let resolveConfigs!: (value: unknown[]) => void;
    mocks.getTopControlConfigs
      .mockResolvedValueOnce([])
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveConfigs = resolve;
          }),
      );

    await openVictory();
    expect(container.textContent).toContain('正在同步成绩与学习路径…');

    await act(async () => resolveConfigs([]));

    expect(container.textContent).toContain('成绩与学习路径已同步。');
    expect(container.textContent).not.toContain('正在同步成绩与学习路径…');
    expect(mocks.submitGameScore).toHaveBeenCalledTimes(1);
    expect(mocks.submitGameScore.mock.calls[0]?.[0]).toBe('level-1');
    expect(mocks.submitGameScore.mock.calls[0]?.[1]).toMatchObject({
      tier: 'bronze',
      arenaAssigned: false,
      inputTrace: { version: 2, totalSteps: 1160 },
    });
    expect(useGameStore.getState().unlockedStructures).toEqual(['P', 'PI']);
    expect(useGameStore.getState().hardwareLevels).toEqual({ actuator: 2, sensor: 1, avionics: 1 });
  });

  it('cancels the pending completion update after unmount', async () => {
    let resolveConfigs!: (value: unknown[]) => void;
    mocks.getTopControlConfigs
      .mockResolvedValueOnce([])
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveConfigs = resolve;
          }),
      );
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await openVictory();
    await act(async () => root.unmount());
    await act(async () => resolveConfigs([]));

    expect(consoleError).not.toHaveBeenCalledWith(expect.stringMatching(/unmounted|state update/i));
  });

  it('opens an Arena task in its assigned level configuration, locks AUTO, and dispatches Arena refresh event', async () => {
    const dispatchedEvents: CustomEvent[] = [];
    const listener = (event: Event) => {
      dispatchedEvents.push(event as CustomEvent);
    };
    window.addEventListener('control-odyssey:arena-submitted', listener);

    try {
      mocks.submitGameScore.mockResolvedValueOnce({
        status: 'succeeded',
        id: 'run-arena-1',
        arenaSubmissionId: 'arena-sub-1',
      });

      await act(async () =>
        root.render(
          <ControlOdysseyGame
            arenaTaskId="task-odyssey-level-one-growth"
            searchParams={new URLSearchParams('arenaTask=task-odyssey-level-one-growth&odysseyLevelId=level-1')}
            completeArenaPath={mocks.completeArenaPath}
          />,
        ),
      );

      expect(container.textContent).not.toContain('进入深海海图选关');
      expect(container.textContent).not.toContain('整备并启航');
      expect(container.textContent).toContain('竞技场官方指定航段模式');
      expect(
        Array.from(container.querySelectorAll('button')).some((button) =>
          button.textContent?.includes('开始潜航任务'),
        ),
      ).toBe(true);

      await act(async () =>
        Array.from(container.querySelectorAll('button'))
          .find((button) => button.textContent?.includes('开始潜航任务'))
          ?.click(),
      );

      await act(async () => {
        useGameStore.setState({
          gameState: 'VICTORY',
          inputTrace: {
            version: 2,
            totalSteps: 1160,
            seedVersion: 2,
            changes: [{ step: 0, command: 0, config: useGameStore.getState().buildRunConfig() }],
          },
        });
      });

      expect(mocks.submitGameScore.mock.calls[0]?.[1]).toMatchObject({
        arenaTaskId: 'task-odyssey-level-one-growth',
        arenaAssigned: true,
      });
      expect(dispatchedEvents).toHaveLength(1);
      expect(dispatchedEvents[0]?.detail).toMatchObject({
        levelId: 'level-1',
        arenaTaskId: 'task-odyssey-level-one-growth',
        arenaSubmissionId: 'arena-sub-1',
      });
    } finally {
      window.removeEventListener('control-odyssey:arena-submitted', listener);
    }
  });
});
