import { CONTROL_ODYSSEY_LEVELS } from '../domain/public-api';
import type {
  ControlConfigSnapshot,
  GhostTraceSample,
  LeaderboardEntry,
  LevelTier,
  PersonalBestGhostReplay,
} from '../public-api';
import {
  isLevelTier,
  queryLevelLeaderboard,
  queryPersonalBestGhostReplay,
  queryPersonalBestGhostTrace,
  queryTopControlConfigs,
} from '../adapters/prisma-repository';

const LEADERBOARD_CACHE_TTL_MS = 15_000;
const MAX_LEADERBOARD_CACHE_ENTRIES = 64;
const VALID_LEVEL_IDS = new Set(CONTROL_ODYSSEY_LEVELS.map((level) => level.id));
const leaderboardCache = new Map<string, { expiresAt: number; entries: LeaderboardEntry[] }>();

function shouldUseCache(): boolean {
  return process.env.NODE_ENV !== 'test' && !process.env.VITEST;
}

function pruneLeaderboardCache(now: number): void {
  for (const [key, value] of leaderboardCache.entries()) {
    if (value.expiresAt <= now) {
      leaderboardCache.delete(key);
    }
  }
  while (leaderboardCache.size >= MAX_LEADERBOARD_CACHE_ENTRIES) {
    const oldestKey = leaderboardCache.keys().next().value;
    if (oldestKey === undefined) break;
    leaderboardCache.delete(oldestKey);
  }
}

export function invalidateLevelLeaderboardCache(levelId?: string): void {
  if (!levelId) {
    leaderboardCache.clear();
    return;
  }
  leaderboardCache.delete(levelId);
}

export async function getLevelLeaderboard(levelId: string): Promise<LeaderboardEntry[]> {
  if (!levelId || typeof levelId !== 'string') {
    return [];
  }
  const normalizedLevelId = levelId.trim();
  if (!normalizedLevelId || !VALID_LEVEL_IDS.has(normalizedLevelId)) {
    return [];
  }

  const now = Date.now();
  if (shouldUseCache()) {
    const cached = leaderboardCache.get(normalizedLevelId);
    if (cached && cached.expiresAt > now) {
      return cached.entries;
    }
  }

  try {
    const entries = await queryLevelLeaderboard(normalizedLevelId);
    if (shouldUseCache()) {
      const writeTime = Date.now();
      pruneLeaderboardCache(writeTime);
      leaderboardCache.set(normalizedLevelId, {
        expiresAt: writeTime + LEADERBOARD_CACHE_TTL_MS,
        entries,
      });
    }
    return entries;
  } catch (error) {
    console.error('Failed to fetch Control Odyssey leaderboard:', error);
    return [];
  }
}

export async function getTopControlConfigs(
  userId: string,
  levelId: string,
): Promise<ControlConfigSnapshot[]> {
  if (!userId || !levelId || typeof levelId !== 'string') {
    return [];
  }
  const normalizedLevelId = levelId.trim();
  if (!normalizedLevelId || !VALID_LEVEL_IDS.has(normalizedLevelId)) {
    return [];
  }
  return queryTopControlConfigs(userId, normalizedLevelId);
}

export async function getPersonalBestGhostTrace(
  userId: string,
  levelId: string,
  tier: LevelTier,
): Promise<GhostTraceSample[] | null> {
  if (!userId || !levelId || typeof levelId !== 'string' || !isLevelTier(tier)) {
    return null;
  }
  const normalizedLevelId = levelId.trim();
  if (!normalizedLevelId || !VALID_LEVEL_IDS.has(normalizedLevelId)) {
    return null;
  }
  return queryPersonalBestGhostTrace(userId, normalizedLevelId, tier);
}

export async function getPersonalBestGhostReplay(
  userId: string,
  levelId: string,
  tier: LevelTier,
): Promise<PersonalBestGhostReplay | null> {
  if (!userId || !levelId || typeof levelId !== 'string' || !isLevelTier(tier)) {
    return null;
  }
  const normalizedLevelId = levelId.trim();
  if (!normalizedLevelId || !VALID_LEVEL_IDS.has(normalizedLevelId)) {
    return null;
  }
  return queryPersonalBestGhostReplay(userId, normalizedLevelId, tier);
}
