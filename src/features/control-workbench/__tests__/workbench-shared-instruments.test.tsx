// @vitest-environment jsdom

import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WorkbenchCurveChart } from '../components/workbench-curve-chart';
import { WorkbenchMetricStrip } from '../components/workbench-metric-strip';
import { WorkbenchParamField } from '../components/workbench-param-field';
import { WorkbenchSnapshotBar } from '../components/workbench-snapshot-bar';
import { toStudentSafeAnalysisError } from '../presets/preset-analysis-helpers';
import {
  formatCloudSyncStatusLabel,
  mapWorkbenchPresetToCloudPreset,
  useWorkbenchCloudPersistence,
} from '../persistence/use-workbench-cloud-persistence';
import type { ControlWorkbenchSnapshotRecord } from '../persistence/cloud-store';

function CloudHookHarness({
  scopeKey = 'challenge:composite-control:task-third-order-block-diagram:open',
  onReady,
}: {
  scopeKey?: string;
  onReady: (api: ReturnType<typeof useWorkbenchCloudPersistence>) => void;
}) {
  const api = useWorkbenchCloudPersistence({
    scopeKey,
    preset: 'composite-control',
    objectId: 'plant-third-order-pure-pole',
    taskId: 'task-third-order-block-diagram',
  });
  onReady(api);
  return <div data-sync-mode={api.syncMode}>{api.syncStatusLabel}</div>;
}

describe('control workbench shared UI instruments and cloud sync hook', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    window.sessionStorage.clear();
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('maps presets to cloud presets and formats status copy cleanly', () => {
    expect(mapWorkbenchPresetToCloudPreset('classic-whitebox')).toBe('classic');
    expect(mapWorkbenchPresetToCloudPreset('free-explore')).toBe('classic');
    expect(mapWorkbenchPresetToCloudPreset('composite-control')).toBe('composite');
    expect(mapWorkbenchPresetToCloudPreset('predictive-control')).toBe('predictive');
    expect(mapWorkbenchPresetToCloudPreset('blackbox-identification')).toBe('blackbox');
    expect(formatCloudSyncStatusLabel('cloud')).toBe('云端已同步');
    expect(formatCloudSyncStatusLabel('local-only')).toContain('仅本地会话保存');
  });

  it('renders WorkbenchParamField, WorkbenchCurveChart with comparison overlay, and WorkbenchMetricStrip', async () => {
    const onChange = vi.fn();
    await act(async () => {
      root.render(
        <div>
          <WorkbenchParamField
            label="前馈增益"
            value="2.20"
            min={0.2}
            max={8}
            step={0.1}
            description="前馈测试说明"
            onChange={onChange}
          />
          <WorkbenchMetricStrip
            items={[
              { id: 'stability', label: '闭环稳定性', valueText: '稳定', status: 'good' },
              { id: 'hidden', label: '隐藏场景最差指标', valueText: '仅官方评测后显示', status: 'official-only' },
            ]}
          />
          <WorkbenchCurveChart
            title="阶跃响应对照"
            xLabel="时间 (s)"
            yLabel="y(t)"
            series={[
              { id: 'live', label: '当前曲线', points: [{ x: 0, y: 0 }, { x: 1, y: 0.9 }, { x: 2, y: 1 }] },
              { id: 'compare', label: '历史快照', points: [{ x: 0, y: 0 }, { x: 1, y: 0.7 }, { x: 2, y: 0.95 }], dashed: true },
            ]}
            referenceLines={[{ y: 1, label: '目标 r=1' }]}
          />
        </div>,
      );
    });

    expect(container.textContent).toContain('前馈增益');
    expect(container.textContent).toContain('闭环稳定性');
    expect(container.textContent).toContain('仅官方评测后显示');
    expect(container.textContent).toContain('控制引擎本地预览');
    const svg = container.querySelector('svg[role="img"]');
    expect(svg).not.toBeNull();
    expect(container.querySelectorAll('path').length).toBe(2);
    expect(container.querySelectorAll('path')[1]?.getAttribute('stroke-dasharray')).toBe('6 4');
  });

  it('renders honest loading/error/empty states in WorkbenchCurveChart', async () => {
    await act(async () => {
      root.render(
        <div>
          <WorkbenchCurveChart title="加载图" xLabel="t" yLabel="y" series={[]} loading />
          <WorkbenchCurveChart title="错误图" xLabel="t" yLabel="y" series={[]} error="参数越界" />
          <WorkbenchCurveChart title="空图" xLabel="t" yLabel="y" series={[]} emptyMessage="暂无样本" />
        </div>,
      );
    });

    expect(container.textContent).toContain('正在计算实时控制引擎响应');
    expect(container.textContent).toContain('参数越界');
    expect(container.textContent).toContain('暂无样本');
  });

  it('triggers snapshot save, compare, pin, restore, and delete callbacks', async () => {
    const snap: ControlWorkbenchSnapshotRecord = {
      id: 'snap-1',
      userId: 'user-1',
      name: '基线版本',
      scopeKey: 'scope-1',
      preset: 'composite',
      objectId: 'plant-1',
      taskId: 'task-1',
      odysseyLevelId: null,
      controllerSpec: { method: 'composite-compensation', params: { forwardGain: 2.2 } },
      metricsSummary: {},
      notes: null,
      pinned: false,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    };
    const onSaveSnapshot = vi.fn().mockResolvedValue(undefined);
    const onRestoreSnapshot = vi.fn();
    const onSelectCompare = vi.fn();
    const onTogglePin = vi.fn().mockResolvedValue(undefined);
    const onDeleteSnapshot = vi.fn().mockResolvedValue(undefined);

    await act(async () => {
      root.render(
        <WorkbenchSnapshotBar
          syncMode="cloud"
          syncStatusLabel="云端已同步"
          snapshots={[snap]}
          selectedCompareSnapshotId={null}
          canSaveCurrent={true}
          onSaveSnapshot={onSaveSnapshot}
          onRestoreSnapshot={onRestoreSnapshot}
          onSelectCompare={onSelectCompare}
          onTogglePin={onTogglePin}
          onDeleteSnapshot={onDeleteSnapshot}
        />,
      );
    });

    const input = container.querySelector('input[aria-label="方案快照名称"]') as HTMLInputElement;
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setter?.call(input, '高速稳定版本');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const saveBtn = Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes('保存'));
    await act(async () => {
      saveBtn?.click();
    });
    expect(onSaveSnapshot).toHaveBeenCalledWith('高速稳定版本');

    const compareBtn = container.querySelector('button[aria-label="叠加对比 基线版本"]') as HTMLButtonElement;
    const restoreBtn = container.querySelector('button[aria-label="恢复 基线版本"]') as HTMLButtonElement;
    const pinBtn = container.querySelector('button[aria-label="置顶 基线版本"]') as HTMLButtonElement;
    const deleteBtn = container.querySelector('button[aria-label="删除 基线版本"]') as HTMLButtonElement;

    await act(async () => {
      compareBtn.click();
      restoreBtn.click();
      pinBtn.click();
      deleteBtn.click();
    });

    expect(onSelectCompare).toHaveBeenCalledWith('snap-1');
    expect(onRestoreSnapshot).toHaveBeenCalledWith(snap);
    expect(onTogglePin).toHaveBeenCalledWith('snap-1', true);
    expect(onDeleteSnapshot).toHaveBeenCalledWith('snap-1');
  });

  it('falls back silently to local-only snapshots on 401 unauthorized', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })),
    );

    let hookApi: ReturnType<typeof useWorkbenchCloudPersistence> | null = null;
    await act(async () => {
      root.render(
        <CloudHookHarness
          onReady={(api) => {
            hookApi = api;
          }}
        />,
      );
    });

    expect(hookApi).not.toBeNull();
    expect(container.querySelector('[data-sync-mode]')?.getAttribute('data-sync-mode')).toBe('local-only');

    await act(async () => {
      await hookApi!.createSnapshot({
        name: '游客本地快照',
        controllerSpec: { method: 'composite-compensation', params: { forwardGain: 2 } },
        metricsSummary: {},
      });
    });

    expect(hookApi!.snapshots.length).toBe(1);
    expect(hookApi!.snapshots[0]?.name).toBe('游客本地快照');
  });

  it('syncs snapshots with cloud endpoints when authenticated', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/api/control-workbench/state')) {
        return new Response(JSON.stringify({ state: null }), { status: 200 });
      }
      if (url.startsWith('/api/control-workbench/snapshots') && (!init?.method || init.method === 'GET')) {
        return new Response(JSON.stringify({ snapshots: [] }), { status: 200 });
      }
      if (url === '/api/control-workbench/snapshots' && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            snapshot: {
              id: 'cloud-snap-1',
              userId: 'user-1',
              name: '云端方案 A',
              scopeKey: 'challenge:composite-control:task-third-order-block-diagram:open',
              preset: 'composite',
              objectId: 'plant-third-order-pure-pole',
              taskId: 'task-third-order-block-diagram',
              odysseyLevelId: null,
              controllerSpec: { method: 'composite-compensation' },
              metricsSummary: {},
              notes: null,
              pinned: false,
              createdAt: '2026-12-02T00:00:00.000Z',
              updatedAt: '2026-12-02T00:00:00.000Z',
            },
          }),
          { status: 201 },
        );
      }
      return new Response('{}', { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    let hookApi: ReturnType<typeof useWorkbenchCloudPersistence> | null = null;
    await act(async () => {
      root.render(
        <CloudHookHarness
          onReady={(api) => {
            hookApi = api;
          }}
        />,
      );
    });

    expect(container.querySelector('[data-sync-mode]')?.getAttribute('data-sync-mode')).toBe('cloud');

    await act(async () => {
      await hookApi!.createSnapshot({
        name: '云端方案 A',
        controllerSpec: { method: 'composite-compensation' },
        metricsSummary: {},
      });
    });

    expect(hookApi!.snapshots.map((item) => item.id)).toEqual(['cloud-snap-1']);
  });

  it('sanitizes WASM/Rust/timeout internal error strings for student-visible chart copy', () => {
    const timeoutMsg = toStudentSafeAnalysisError(
      new Error('Control engine request timed out before a ready WASM result.'),
    );
    const rustMsg = toStudentSafeAnalysisError(new Error('Rust solver backend failed'));

    expect(timeoutMsg).not.toMatch(/WASM|Rust|Control engine/i);
    expect(timeoutMsg).toContain('超时');
    expect(rustMsg).not.toMatch(/WASM|Rust|Control engine/i);
    expect(rustMsg).toContain('控制引擎');
  });

  it('supports keyboard focus and arrow scrubbing readouts on WorkbenchCurveChart', async () => {
    await act(async () => {
      root.render(
        <WorkbenchCurveChart
          title="键盘聚焦图"
          xLabel="时间 (s)"
          yLabel="y(t)"
          series={[
            {
              id: 'live',
              label: '输出',
              points: [
                { x: 0, y: 0 },
                { x: 1, y: 0.5 },
                { x: 2, y: 1 },
              ],
            },
          ]}
        />,
      );
    });

    const svg = container.querySelector('svg[role="img"]') as SVGSVGElement;
    expect(svg.getAttribute('tabindex')).toBe('0');

    await act(async () => {
      svg.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(container.textContent).toContain('t = 1.00');

    await act(async () => {
      svg.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(container.textContent).toContain('t = 1.10');
  });

  it('never issues PUT overwrite while initial GET is syncing and isolates scopeKey switches', async () => {
    vi.useFakeTimers();
    try {
      let resolveInitialState!: (value: Response) => void;
      let putCount = 0;
      const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (init?.method === 'PUT') {
          putCount += 1;
          return Promise.resolve(new Response(JSON.stringify({ state: null }), { status: 200 }));
        }
        if (url.startsWith('/api/control-workbench/state') && url.includes('scope-a')) {
          return new Promise<Response>((resolve) => {
            resolveInitialState = resolve;
          });
        }
        if (url.startsWith('/api/control-workbench/state') && url.includes('scope-b')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                state: {
                  id: 'state-b',
                  userId: 'user-1',
                  scopeKey: 'scope-b',
                  preset: 'composite',
                  objectId: null,
                  taskId: null,
                  odysseyLevelId: null,
                  layoutConfig: {},
                  controllerDraft: { forwardGain: '3.40' },
                  scenarioConfig: {},
                  lastRunSummary: null,
                  version: 1,
                  createdAt: '2026-12-02T00:00:00.000Z',
                  updatedAt: '2026-12-02T00:00:00.000Z',
                },
              }),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(new Response(JSON.stringify({ snapshots: [] }), { status: 200 }));
      });
      vi.stubGlobal('fetch', fetchMock);

      let hookApi: ReturnType<typeof useWorkbenchCloudPersistence> | null = null;
      await act(async () => {
        root.render(
          <CloudHookHarness
            scopeKey="scope-a"
            onReady={(api) => {
              hookApi = api;
            }}
          />,
        );
      });

      // Attempt save BEFORE initial GET finishes
      act(() => {
        hookApi!.saveState({ controllerDraft: { forwardGain: '9.99' } });
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(750);
      });
      expect(putCount).toBe(0);

      // Switch to scope-b before stale scope-a resolves; stale response must be ignored
      await act(async () => {
        root.render(
          <CloudHookHarness
            scopeKey="scope-b"
            onReady={(api) => {
              hookApi = api;
            }}
          />,
        );
      });
      expect(hookApi!.cloudState?.scopeKey).toBe('scope-b');

      await act(async () => {
        resolveInitialState(
          new Response(
            JSON.stringify({
              state: {
                id: 'state-a',
                userId: 'user-1',
                scopeKey: 'scope-a',
                preset: 'composite',
                objectId: null,
                taskId: null,
                odysseyLevelId: null,
                layoutConfig: {},
                controllerDraft: { forwardGain: '1.11' },
                scenarioConfig: {},
                lastRunSummary: null,
                version: 1,
                createdAt: '2026-12-02T00:00:00.000Z',
                updatedAt: '2026-12-02T00:00:00.000Z',
              },
            }),
            { status: 200 },
          ),
        );
      });
      expect(hookApi!.cloudState?.scopeKey).toBe('scope-b');
      expect(putCount).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
