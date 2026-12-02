import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = process.cwd();

function readRepoFile(relativePath: string) {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('control odyssey and workbench UI unification', () => {
  it('wraps control-odyssey inside unified AppShell and JourneyCompanionBar', () => {
    const pageSource = readRepoFile('src/app/interactive-learning/control-odyssey/page.tsx');
    const contractSource = readRepoFile('src/lib/platform-appshell-contract.ts');

    expect(pageSource).toContain('<AppShell');
    expect(pageSource).toContain('JourneyCompanionBar');
    expect(pageSource).toContain('<Suspense');
    expect(pageSource).toContain('data-task-workspace-archetype="immersive-scene"');
    expect(pageSource).toContain('data-task-workspace-zone="floating-dock-safe-area"');
    expect(pageSource).not.toContain('bg-slate-950 text-white');

    expect(contractSource).toContain("routePattern: '/interactive-learning/control-odyssey'");
    expect(contractSource).toContain("shellEvidence: 'direct-appshell'");
  });

  it('aligns OdysseyArenaBridgeShell to semantic theme tokens', () => {
    const bridgeSource = readRepoFile('src/features/arena/odyssey/odyssey-arena-bridge-shell.tsx');

    expect(bridgeSource).toContain('border-border bg-card/90');
    expect(bridgeSource).toContain('text-foreground');
    expect(bridgeSource).toContain('text-primary');
    expect(bridgeSource).not.toContain('bg-slate-950 px-4 py-4 text-white');
  });

  it('tracks non-blocking control-engine readiness in GameCanvas without leaking Rust/WASM copy', () => {
    const canvasSource = readRepoFile('src/resources/interactive-learning/control-odyssey/components/GameCanvas.tsx');
    const odysseySource = readRepoFile('src/resources/interactive-learning/control-odyssey/index.tsx');

    expect(canvasSource).toContain("setRuntimeStatus('ready')");
    expect(canvasSource).toContain("setRuntimeStatus('error')");
    expect(canvasSource).toContain('data-odyssey-engine-status={runtimeStatus}');
    expect(canvasSource).toContain('正在准备飞船控制引擎');
    expect(canvasSource).toContain('重试加载');
    expect(canvasSource).not.toMatch(/Rust|WASM/);

    expect(odysseySource).toContain('useOptionalGlobalAI');
    expect(odysseySource).toContain('ai.openSidebar()');
    expect(odysseySource).not.toContain('metrics.maxOvershoot.toFixed(1)}%，稳态误差=${metrics.steadyError');
    expect(odysseySource).toContain('useEffect(() => () => {\n    clearAiContext?.();\n  }, [clearAiContext]);');
  });

  it('connects workbench shell to cloud persistence and desensitized optional GlobalAI context', () => {
    const shellSource = readRepoFile('src/features/control-workbench/shell/control-workbench-shell.tsx');
    const compositeSource = readRepoFile('src/features/control-workbench/presets/composite-control-preset.tsx');
    const predictiveSource = readRepoFile('src/features/control-workbench/presets/predictive-control-preset.tsx');
    const blackboxSource = readRepoFile('src/features/control-workbench/presets/blackbox-identification-preset.tsx');

    expect(shellSource).toContain('useWorkbenchCloudPersistence');
    expect(shellSource).toContain('WorkbenchSnapshotBar');
    expect(shellSource).toContain('useOptionalGlobalAI');
    expect(shellSource).toContain('ai.openSidebar()');
    expect(shellSource).toContain('isBlackBoxTarget');

    for (const presetSource of [compositeSource, predictiveSource, blackboxSource]) {
      expect(presetSource).toContain('WorkbenchCurveChart');
      expect(presetSource).toContain('WorkbenchMetricStrip');
      expect(presetSource).not.toContain('bg-slate-950');
      expect(presetSource).not.toContain('bg-slate-900');
      expect(presetSource).not.toMatch(/\bRust\b|\bWASM\b/);
    }
  });
});
