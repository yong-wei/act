import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: unknown; href: string }) => createElement('a', { href }, children),
}));
vi.mock('next-auth', () => ({
  getServerSession: mocks.getServerSession,
}));
vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));
vi.mock('@/app/interactive-learning/resources/control-odyssey-v1/ship/ShipSandboxClient', () => ({
  ShipSandboxClient: () => createElement('div', { 'data-testid': 'ship-sandbox-client' }, 'ShipSandboxClient'),
}));

import ControlOdysseyShipSandboxPage from '@/app/interactive-learning/resources/control-odyssey-v1/ship/page';

const repoRoot = process.cwd();

function readRepoFile(relativePath: string) {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('control odyssey and workbench UI unification', () => {
  it('wraps control-odyssey inside unified AppShell and JourneyCompanionBar', () => {
    const pageSource = readRepoFile('src/app/interactive-learning/control-odyssey/page.tsx');
    const contractSource = readRepoFile('src/lib/platform-appshell-contract.ts');

    expect(pageSource).toContain('<AppShell');
    expect(pageSource).toContain('fillViewport={true}');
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
    const canvasSource = readRepoFile('src/features/control-odyssey/ui/GameCanvas.tsx');
    const stageSource = readRepoFile('src/features/control-odyssey/ui/StageViewportView.tsx');
    const workspaceSource = readRepoFile('src/features/control-odyssey/ui/ControlOdysseyWorkspace.tsx');

    expect(canvasSource).toContain("setRuntimeStatus('ready')");
    expect(canvasSource).toContain("setRuntimeStatus('error')");
    expect(canvasSource).toContain('data-odyssey-engine-status={runtimeStatus}');
    expect(canvasSource).toContain('正在准备潜航器控制引擎');
    expect(canvasSource).toContain('重试加载');
    expect(canvasSource).not.toMatch(/Rust|WASM/);
    expect(stageSource).toContain('<GameCanvas');
    expect(stageSource).not.toMatch(/Rust|WASM/);

    expect(workspaceSource).toContain('useOptionalGlobalAI');
    expect(workspaceSource).toContain('ai.openSidebar()');
    expect(workspaceSource).not.toContain('metrics.maxOvershoot.toFixed(1)}%，稳态误差=${metrics.steadyError');
    expect(workspaceSource).toContain('clearAiContext?.()');
    expect(workspaceSource).not.toMatch(/Rust|WASM/);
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

  describe('/ship sandbox 403 authorization guard', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.clearAllMocks();
    });

    it('returns 403 guard page for unauthenticated and student users in production while allowing admin', async () => {
      vi.stubEnv('NODE_ENV', 'production');

      mocks.getServerSession.mockResolvedValueOnce(null);
      const guestHtml = renderToStaticMarkup(await ControlOdysseyShipSandboxPage());
      expect(guestHtml).toContain('403 · 访问受限');
      expect(guestHtml).toContain('无权访问深海潜航器外观调试实验室');
      expect(guestHtml).not.toContain('ship-sandbox-client');

      mocks.getServerSession.mockResolvedValueOnce({ user: { id: 's1', role: 'STUDENT' } });
      const studentHtml = renderToStaticMarkup(await ControlOdysseyShipSandboxPage());
      expect(studentHtml).toContain('403 · 访问受限');
      expect(studentHtml).not.toContain('ship-sandbox-client');

      mocks.getServerSession.mockResolvedValueOnce({ user: { id: 'a1', role: 'ADMIN' } });
      const adminHtml = renderToStaticMarkup(await ControlOdysseyShipSandboxPage());
      expect(adminHtml).toContain('ship-sandbox-client');
      expect(adminHtml).not.toContain('403 · 访问受限');
    });
  });
});
