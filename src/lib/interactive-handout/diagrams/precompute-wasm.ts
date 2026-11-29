import type { ControlAnalysisResult } from '@/resources/control-system/analysis/types';
import type { PrecomputedWasmResults } from '@/features/interactive/live-diagrams/types';
import { getLiveDiagramSpec } from './index';

/**
 * Server-side precomputation helper shared by XeLaTeX diagram PDF export and
 * SSR A4 print pages so every WASM live-plot comes from Rust `control-engine`.
 */
export async function precomputeDiagramWasmResults(
  diagramRefs: string[],
): Promise<PrecomputedWasmResults> {
  const results: PrecomputedWasmResults = {};
  const seen = new Set<string>();
  let computeServerFn: ((req: unknown) => ControlAnalysisResult) | null = null;

  for (const ref of diagramRefs) {
    const spec = getLiveDiagramSpec(ref);
    if (!spec || spec.kind !== 'live-plot' || spec.engine !== 'wasm-control') {
      continue;
    }

    if (!computeServerFn) {
      const mod = await import('@/lib/control-engine/server');
      computeServerFn = mod.computeControlAnalysisServer as (req: unknown) => ControlAnalysisResult;
    }

    for (const panel of spec.panels ?? []) {
      for (const curve of panel.curves) {
        if (!seen.has(curve.requestKey)) {
          seen.add(curve.requestKey);
          results[curve.requestKey] = computeServerFn(curve.request);
        }
        for (const sw of curve.sweepRequests ?? []) {
          if (!seen.has(sw.requestKey)) {
            seen.add(sw.requestKey);
            results[sw.requestKey] = computeServerFn(sw.request);
          }
        }
      }
    }
  }

  return results;
}
