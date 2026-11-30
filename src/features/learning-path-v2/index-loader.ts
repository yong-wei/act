import fs from 'node:fs';
import path from 'node:path';

import type {
  PathAssetEntry,
  PathAssetIndex,
  PedagogicalBackboneGraph,
  ReferenceAidItem,
} from './types';

const RUNTIME_LEARNING_PATH_DIR = path.join(
  process.cwd(),
  'course-content/runtime/learning-path',
);
const PBG_FILE = path.join(RUNTIME_LEARNING_PATH_DIR, 'pedagogical-backbone-graph.v1.json');
const ASSET_INDEX_FILE = path.join(RUNTIME_LEARNING_PATH_DIR, 'asset-index.v2.json');

interface CachedJson<T> {
  mtimeMs: number;
  data: T;
}

let cachedPbg: CachedJson<PedagogicalBackboneGraph> | null = null;
let cachedIndex: CachedJson<PathAssetIndex> | null = null;

function readJsonCached<T>(
  filePath: string,
  cache: CachedJson<T> | null,
): { nextCache: CachedJson<T>; data: T } {
  const stat = fs.statSync(filePath);
  if (cache && cache.mtimeMs === stat.mtimeMs) {
    return { nextCache: cache, data: cache.data };
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  return { nextCache: { mtimeMs: stat.mtimeMs, data }, data };
}

export function loadPbg(): PedagogicalBackboneGraph {
  const { nextCache, data } = readJsonCached(PBG_FILE, cachedPbg);
  cachedPbg = nextCache;
  return data;
}

export function loadPathAssetIndex(): PathAssetIndex {
  const { nextCache, data } = readJsonCached(ASSET_INDEX_FILE, cachedIndex);
  cachedIndex = nextCache;
  return data;
}

export function buildAssetMap(index: PathAssetIndex): Map<string, PathAssetEntry> {
  return new Map(index.assets.map((asset) => [asset.id, asset]));
}

export function collectReferenceAidsForSkills(
  index: PathAssetIndex,
  skillUnitIds: string[],
  limit = 6,
): ReferenceAidItem[] {
  const result: ReferenceAidItem[] = [];
  const seen = new Set<string>();
  for (const skillUnitId of skillUnitIds) {
    for (const item of index.referenceAidsBySkillUnit[skillUnitId] ?? []) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      result.push(item);
      if (result.length >= limit) return result;
    }
  }
  return result;
}

export function getLaunchpadCatalog() {
  const index = loadPathAssetIndex();
  return {
    coreVessels: index.vesselTracks.filter((track) => track.tier === 'core'),
    extendedVessels: index.vesselTracks.filter((track) => track.tier === 'extended'),
    volumes: index.volumes,
    stats: index.stats,
  };
}
