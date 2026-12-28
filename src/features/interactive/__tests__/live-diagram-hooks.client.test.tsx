// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

import { LiveControlPlot } from '../live-diagrams/live-control-plot';
import { ArchitectureFlowDiagram } from '../live-diagrams/architecture-flow-diagram';
import { BlockDiagramStudio } from '../live-diagrams/block-diagram-studio';
import type { LivePlotSpec } from '../live-diagrams/types';

vi.mock('@/lib/control-engine/client', () => ({ computeAnalysisBrowser: vi.fn() }));

it('keeps hook order when the same plot changes engines, then refreshes both diagrams on selection', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  const root = createRoot(host);
  const response: LivePlotSpec = { kind: 'live-plot', id: 'response', title: '响应', engine: 'wasm-control', panels: [] };
  const sine: LivePlotSpec = {
    ...response, engine: 'analytic',
    analyticPanel: {
      id: 'sine', kind: 'u23_sine_in_out', title: '正弦响应', xLabel: 't', yLabel: 'y',
      xRange: [0, 4], yRange: [-3, 3],
    },
  };
  const nodes = ['输入', '输出'].map((title, index) => ({
    id: String(index), x: 15 + 140 * index, y: 40, w: 100, h: 60, title, detail: title,
  }));
  try {
    for (const spec of [sine, response, sine]) {
      await act(async () => root.render(<LiveControlPlot spec={spec} />));
      expect(host.querySelector('[data-testid="live-plot-response"]')).toBeTruthy();
      expect(!!host.querySelector('svg')).toBe(spec === sine);
    }
    const base = { id: 'chain', title: '通道', viewBox: [300, 140] as [number, number], edges: [] };
    for (const chart of [
      <ArchitectureFlowDiagram key="flow" spec={{ ...base, kind: 'architecture-flow', nodes }} />,
      <BlockDiagramStudio key="blocks" spec={{ ...base, kind: 'block-diagram', blocks: nodes, junctions: [] }} />,
    ]) {
      await act(async () => root.render(chart));
      const groups = host.querySelectorAll('svg g[opacity]:has(> rect[width="100"])');
      expect(groups).toHaveLength(2);
      for (const selected of [0, 1]) {
        await act(async () => { groups[selected]!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
        expect(groups[selected]!.getAttribute('opacity')).toBe('1');
        expect(Number(groups[1 - selected]!.getAttribute('opacity'))).toBeLessThan(1);
      }
    }
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
