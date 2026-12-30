import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDeclaredEdges, stronglyConnectedComponents, type GraphEdge } from '@/lib/architecture-census/graph';
import { collectResolvedImports, importContext } from '@/lib/architecture-census/imports';

function collectRepoSourceFiles(rootDir: string): Map<string, string> {
  const files = new Map<string, string>();
  const srcDir = join(rootDir, 'src');
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(?:ts|tsx|js|mjs|mts)$/u.test(entry.name)) {
        const rel = relative(rootDir, full).replaceAll('\\', '/');
        files.set(rel, readFileSync(full, 'utf8'));
      }
    }
  };
  walk(srcDir);
  return files;
}

function isIlabOrSimCrossModule(edge: GraphEdge): boolean {
  return (
    (edge.from.startsWith('src/features/ilab/') && edge.to.startsWith('src/features/simulations/'))
    || (edge.from.startsWith('src/features/simulations/') && edge.to.startsWith('src/features/ilab/'))
  );
}

describe('features/ilab 与 features/simulations 跨模块边界与无环契约（R2.3）', () => {
  const repoRoot = process.cwd();
  const files = collectRepoSourceFiles(repoRoot);
  const resolvedImports = collectResolvedImports(files);
  const edges = buildDeclaredEdges(resolvedImports, importContext);

  it('ilab 与 simulations 之间（含生产与测试上下文）跨模块深层导入为零', () => {
    const crossEdges = edges.filter(isIlabOrSimCrossModule);
    const deepCrossEdges = crossEdges.filter((edge) => edge.deepImport);

    expect(crossEdges.length).toBeGreaterThan(0);
    expect(deepCrossEdges).toEqual([]);

    // 所有跨模块边必须精确指向公共 /index.ts 子入口
    const allowedTargets = new Set([
      'src/features/ilab/contracts/index.ts',
      'src/features/ilab/evidence/index.ts',
      'src/features/ilab/evidence-contracts/index.ts',
      'src/features/simulations/evidence/index.ts',
      'src/features/simulations/report/index.ts',
      'src/features/simulations/client/index.ts',
    ]);
    for (const edge of crossEdges) {
      expect(allowedTargets.has(edge.to), `unexpected target ${edge.to} from ${edge.from}`).toBe(true);
    }
  });

  it('全仓生产依赖图中 ilab 与 simulations 不参与任何强连通分量（0 SCC）', () => {
    const productionEdges = edges.filter((edge) => edge.context === 'production');
    const sccs = stronglyConnectedComponents(productionEdges);
    const violatingSccs = sccs.filter((scc) =>
      scc.members.some((member) => member.startsWith('src/features/ilab/') || member.startsWith('src/features/simulations/')),
    );
    expect(violatingSccs).toEqual([]);
  });

  it('浏览器安全与契约入口无 node:*、@prisma/client 或 next/server 泄漏，且 client 入口不使用 export *', () => {
    const forbiddenPatterns = [
      /from\s+['"]node:/u,
      /from\s+['"]@prisma\/client['"]/u,
      /from\s+['"]@\/lib\/prisma['"]/u,
      /from\s+['"]next\/server['"]/u,
    ];

    const browserSafeEntrypoints = [
      'src/features/ilab/contracts/index.ts',
      'src/features/ilab/evidence-contracts/index.ts',
      'src/features/ilab/course-artifact-contract.ts',
      'src/features/ilab/course-report-review-contract.ts',
      'src/features/ilab/course-evidence-contract.ts',
      'src/features/simulations/evidence/index.ts',
      'src/features/simulations/recovery-contracts.ts',
      'src/features/simulations/client/index.ts',
    ];

    for (const relPath of browserSafeEntrypoints) {
      const content = files.get(relPath);
      expect(content, `missing ${relPath}`).toBeDefined();
      for (const pattern of forbiddenPatterns) {
        expect(content, `${relPath} matched ${pattern}`).not.toMatch(pattern);
      }
    }

    // 确认 simulations/evidence 及其所有直接依赖均不反向导入 ilab
    const simEvidenceEdges = edges.filter((edge) => edge.from === 'src/features/simulations/evidence/index.ts');
    for (const edge of simEvidenceEdges) {
      expect(edge.to.startsWith('src/features/ilab/')).toBe(false);
    }

    // simulations/client/index.ts 禁止使用 export *
    const clientBarrel = files.get('src/features/simulations/client/index.ts') ?? '';
    expect(clientBarrel).not.toMatch(/export\s+\*\s+from/u);

    // 确认既有的 public-api.ts 保留供 src/app 和 src/lib 外部调用
    expect(files.has('src/features/ilab/public-api.ts')).toBe(true);
    expect(files.has('src/features/simulations/public-api.ts')).toBe(true);
  });
});
