import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { resolveConfiguredTeachingProjectionRoot } from '@/lib/teaching-projection/live-course-pointer';

export interface RuntimeReleaseFileIndex {
  releaseId: string;
  filesByPath: Map<string, { sha256: string; objectKey: string }>;
  filesBySha256: Map<string, { path: string }>;
}

export interface AdaptivePathObjectKeyVerifier {
  verify(
    objectKey: string,
    expectedSha256?: string | null,
  ): Promise<{ state: 'verified' | 'missing' | 'forbidden' | 'checksum-mismatch'; contentSha256: string | null }>;
}

const CONTENT_KEY_PATTERN = /^content:([a-f0-9]{64})$/u;
const AUTHORING_MEDIA_PATH_PATTERN = /^authoring:(lessons\/[^/]+\/media\/)(?:processed\/)?(.+)$/u;
const AUTHORING_RELEASE_NAME = /control-theory-engineering-v\d+(?:\.\d+)*(?:-r\d+)?/u;
const EMPTY_CACHE_KEY = 'none';

export function resolveRuntimeSourceObjectKey(
  sourcePath: string | null,
  release: RuntimeReleaseFileIndex,
): { objectKey: string; contentSha256: string } | { reason: string } {
  if (sourcePath === null) return { reason: 'null-source-path' };
  const contentKey = CONTENT_KEY_PATTERN.exec(sourcePath);
  if (contentKey) {
    const sha256 = contentKey[1];
    const file = release.filesBySha256.get(sha256);
    if (!file) return { reason: 'content-key-not-in-release' };
    return { objectKey: `blob:${sha256}`, contentSha256: sha256 };
  }
  if (sourcePath.startsWith('authoring:')) {
    const mediaPath = AUTHORING_MEDIA_PATH_PATTERN.exec(sourcePath);
    if (!mediaPath) return { reason: 'authoring-path-unmapped' };
    const assetPath = `${mediaPath[1]}${mediaPath[2]}`;
    const file = release.filesByPath.get(assetPath);
    if (!file) return { reason: 'asset-path-not-in-release' };
    return { objectKey: assetPath, contentSha256: file.sha256 };
  }
  return { reason: 'non-asset-source-path' };
}

type KnowledgeLabelCache = {
  labels: Map<string, string>;
  meanings: Map<string, string>;
  assertionIds: Set<string>;
};

const caches = new Map<string, KnowledgeLabelCache>();

function readJsonl(filePath: string, visit: (row: Record<string, unknown>) => void): void {
  if (!existsSync(filePath)) return;
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try {
      const row = JSON.parse(line) as unknown;
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        visit(row as Record<string, unknown>);
      }
    } catch {
      // skip malformed label rows
    }
  }
}

function stringField(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function readLiveAuthorityReleaseSetId(repoRoot: string): string | null {
  try {
    const root = resolveConfiguredTeachingProjectionRoot(repoRoot);
    const current = JSON.parse(readFileSync(join(root, 'current.json'), 'utf8')) as {
      projectionId?: string;
    };
    const projectionId = current.projectionId?.trim();
    if (!projectionId || projectionId.includes('..') || projectionId.includes('/') || projectionId.includes('\\')) {
      return null;
    }
    const manifest = JSON.parse(
      readFileSync(join(root, 'releases', projectionId, 'projection-manifest.json'), 'utf8'),
    ) as { authorityReleaseSetId?: string };
    return typeof manifest.authorityReleaseSetId === 'string' && manifest.authorityReleaseSetId.trim()
      ? manifest.authorityReleaseSetId
      : null;
  } catch {
    return null;
  }
}

function resolveAuthoringReleaseDir(
  repoRoot = process.cwd(),
  options: { authorityReleaseSetId?: string | null } = {},
): string | null {
  const setId = options.authorityReleaseSetId === undefined
    ? readLiveAuthorityReleaseSetId(repoRoot)
    : options.authorityReleaseSetId;
  if (!setId?.trim()) return null;
  const match = AUTHORING_RELEASE_NAME.exec(setId);
  if (!match) return null;
  const dir = join(repoRoot, 'course-content/authoring/knowledge/releases', match[0]);
  return existsSync(dir) ? dir : null;
}

function ensureKnowledgeCaches(
  repoRoot = process.cwd(),
  options: { authorityReleaseSetId?: string | null } = {},
): KnowledgeLabelCache {
  const release = resolveAuthoringReleaseDir(repoRoot, options);
  const cacheKey = release ?? EMPTY_CACHE_KEY;
  const hit = caches.get(cacheKey);
  if (hit) return hit;

  const labels = new Map<string, string>();
  const meanings = new Map<string, string>();
  const assertionIds = new Set<string>();
  if (release) {
    const remember = (id: string, label: string, overwrite: boolean) => {
      if (/^(属性断言|知识命题)\s*[：:]/u.test(label) || id.toLowerCase().includes('knowledgestatement')) {
        assertionIds.add(id);
      }
      if (overwrite || !labels.has(id)) labels.set(id, label);
    };
    readJsonl(join(release, 'multilingual-label-index.jsonl'), (row) => {
      if (row.language !== 'zh-CN') return;
      const id = stringField(row.entity_id);
      const label = stringField(row.label);
      if (id && label) remember(id, label, row.label_type === 'canonical_preferred');
    });
    readJsonl(join(release, 'localized-content-index.jsonl'), (row) => {
      const id = stringField(row.target_id);
      const value = stringField(row.value);
      if (row.locale !== 'zh-CN' || !id || !value) return;
      if (row.field_path === 'name') remember(id, value, false);
      if (row.field_path === 'meaning' && !meanings.has(id)) meanings.set(id, value);
    });
  }

  const loaded = { labels, meanings, assertionIds };
  caches.set(cacheKey, loaded);
  return loaded;
}

export function loadPlanningKnowledgeLabels(
  repoRoot = process.cwd(),
  options: { authorityReleaseSetId?: string | null } = {},
): Map<string, string> {
  return ensureKnowledgeCaches(repoRoot, options).labels;
}

export function loadPlanningKnowledgeMeanings(
  repoRoot = process.cwd(),
  options: { authorityReleaseSetId?: string | null } = {},
): Map<string, string> {
  return ensureKnowledgeCaches(repoRoot, options).meanings;
}

export function loadPlanningAssertionKnowledgeIds(
  repoRoot = process.cwd(),
  options: { authorityReleaseSetId?: string | null } = {},
): Set<string> {
  return ensureKnowledgeCaches(repoRoot, options).assertionIds;
}
