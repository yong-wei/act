'use client';

import React, { useMemo, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  Award,
  Compass,
  Lock,
  MapPin,
  Play,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  SEA_SECTORS,
  getSectorForLevel,
  type ControlOdysseyLevel,
  type SeaSectorId,
} from '@/features/control-odyssey/domain/public-api';
import type { ControlHardwareLevels, LevelTier } from '@/lib/control-engine/odyssey-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  ODYSSEY_SEACHART_DARK_ART_SRC,
  ODYSSEY_SEACHART_LIGHT_ART_SRC,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';
import type { ControlBestScores, LeaderboardEntry, LegacyMigrationNotice } from './types';

interface SeaChartLevelSelectorProps {
  levels: ControlOdysseyLevel[];
  selectedLevelId: string;
  leaderboardData: LeaderboardEntry[];
  tierProgress: Record<string, LevelTier>;
  personalBestScores: ControlBestScores;
  onSelectLevel: (levelId: string) => void;
  onConfirmLevel: (levelId?: string) => void;
  isLoadingLeaderboard?: boolean;
  controlCredits?: number;
  hardwareLevels?: Partial<ControlHardwareLevels>;
  legacyMigrationNotice?: LegacyMigrationNotice | null;
  onOpenShop?: () => void;
  onBackToIntro?: () => void;
}

const MEDAL_TIERS: {
  tier: LevelTier;
  label: string;
  dotClass: string;
  activeClass: string;
}[] = [
  {
    tier: 'bronze',
    label: '青铜',
    dotClass: 'bg-amber-500 border-amber-200 dark:border-amber-300',
    activeClass: 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  {
    tier: 'silver',
    label: '白银',
    dotClass: 'bg-slate-300 border-white dark:bg-slate-200',
    activeClass: 'border-slate-400/70 bg-slate-400/15 text-slate-700 dark:text-slate-200',
  },
  {
    tier: 'gold',
    label: '黄金',
    dotClass: 'bg-yellow-400 border-yellow-100',
    activeClass: 'border-yellow-500/70 bg-yellow-500/15 text-yellow-700 dark:text-yellow-300',
  },
];

/**
 * Exact 16:9 sea-chart coordinates (in percentage 0..100) aligned with the 5 diagonal
 * oceanic biomes of seachart-campaign-{light,dark}.webp, keeping bottom-left compass rose clear.
 */
const WAYPOINT_COORDS: Record<string, { x: number; y: number; code: string }> = {
  'level-1': { x: 9.5, y: 23, code: '01' },
  'level-2': { x: 17.5, y: 31, code: '02' },
  'level-3': { x: 13.5, y: 47, code: '03' },
  'level-4': { x: 26.5, y: 25, code: '04' },
  'level-5': { x: 32.5, y: 42, code: '05' },
  'level-6': { x: 27.5, y: 60, code: '06' },
  'level-7': { x: 43.5, y: 31, code: '07' },
  'level-8': { x: 49.0, y: 49, code: '08' },
  'level-9': { x: 43.0, y: 67, code: '09' },
  'level-10': { x: 60.5, y: 28, code: '10' },
  'level-11': { x: 67.0, y: 47, code: '11' },
  'level-12': { x: 61.5, y: 65, code: '12' },
  'level-13': { x: 78.5, y: 33, code: '13' },
  'level-14': { x: 85.5, y: 51, code: '14' },
  'level-15': { x: 80.0, y: 69, code: '15' },
};

const SECTOR_HEADER_ANCHORS: Record<SeaSectorId, { x: number; y: number }> = {
  'shallow-bay': { x: 13.5, y: 12.5 },
  'thermocline-shelf': { x: 29.5, y: 12.5 },
  'abyssal-trench': { x: 46.0, y: 15.5 },
  'hydrothermal-vent': { x: 63.5, y: 14.0 },
  'polar-ice-rift': { x: 82.0, y: 17.5 },
};

function isMedalEarned(
  tier: LevelTier,
  tierScores: Partial<Record<LevelTier, number>>,
  highestCleared?: LevelTier,
): boolean {
  return (
    (tierScores[tier] ?? 0) > 0
    || (tier === 'bronze' && (highestCleared === 'silver' || highestCleared === 'gold'))
    || (tier === 'silver' && highestCleared === 'gold')
  );
}

function buildSmoothSegmentPath(
  a: { x: number; y: number },
  b: { x: number; y: number },
): string {
  const x1 = a.x * 16;
  const y1 = a.y * 9;
  const x2 = b.x * 16;
  const y2 = b.y * 9;
  const mx = (x1 + x2) / 2;
  const dy = y2 - y1;
  const curveOffset = Math.abs(x2 - x1) < 90 ? 46 : 24;
  const cx1 = mx - (dy >= 0 ? -curveOffset : curveOffset) * 0.4;
  const cy1 = y1 + dy * 0.28;
  const cx2 = mx + (dy >= 0 ? -curveOffset : curveOffset) * 0.4;
  const cy2 = y2 - dy * 0.28;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export const SeaChartLevelSelector: React.FC<SeaChartLevelSelectorProps> = ({
  levels,
  selectedLevelId,
  leaderboardData,
  tierProgress,
  personalBestScores,
  onSelectLevel,
  onConfirmLevel,
  isLoadingLeaderboard = false,
  controlCredits = 0,
  hardwareLevels,
  legacyMigrationNotice,
  onOpenShop,
  onBackToIntro,
}) => {
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const selectedLevel = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) ?? levels[0],
    [levels, selectedLevelId],
  );
  const selectedSector = useMemo(
    () => getSectorForLevel(selectedLevel?.id ?? 'level-1'),
    [selectedLevel],
  );
  const currentEvo = useMemo(
    () => resolveSubmersibleEvolution(hardwareLevels),
    [hardwareLevels],
  );

  const resumeLevel = useMemo(() => {
    const unlocked = levels.filter((l) => l.unlocked);
    if (unlocked.length === 0) return levels[0];
    return unlocked[unlocked.length - 1];
  }, [levels]);

  const totalEarnedMedals = useMemo(() => {
    let count = 0;
    for (const lvl of levels) {
      const tierScores = personalBestScores[lvl.id]?.tiers ?? {};
      const highest = tierProgress[lvl.id];
      for (const m of MEDAL_TIERS) {
        if (isMedalEarned(m.tier, tierScores, highest)) count += 1;
      }
    }
    return count;
  }, [levels, personalBestScores, tierProgress]);

  const hasUnackRefund = Boolean(
    legacyMigrationNotice && !legacyMigrationNotice.acknowledged && legacyMigrationNotice.refundedCredits > 0,
  );

  const tierStarCount = (tier?: LevelTier) =>
    tier === 'gold' ? 3 : tier === 'silver' ? 2 : tier === 'bronze' ? 1 : 0;

  const selectedBestEntry = selectedLevel ? personalBestScores[selectedLevel.id] : undefined;
  const selectedBestScore = selectedBestEntry?.overall ?? 0;
  const selectedTierScores = selectedBestEntry?.tiers ?? {};
  const selectedHighestCleared = selectedLevel ? tierProgress[selectedLevel.id] : undefined;

  const handleSectorQuickJump = (sectorId: SeaSectorId) => {
    const sector = SEA_SECTORS.find((s) => s.id === sectorId);
    if (!sector) return;
    const sectorLevels = sector.levelIds
      .map((id) => levels.find((l) => l.id === id))
      .filter((l): l is ControlOdysseyLevel => Boolean(l));
    const preferred =
      sectorLevels.find((l) => l.id === selectedLevelId)
      ?? [...sectorLevels].reverse().find((l) => l.unlocked)
      ?? sectorLevels[0];
    if (preferred) {
      onSelectLevel(preferred.id);
    }
  };

  return (
    <div
      className="relative flex min-h-full w-full flex-1 flex-col overflow-hidden bg-sky-50 text-foreground dark:bg-slate-950"
      data-odyssey-view="sea-chart-campaign-map"
    >
      {/* Full-Viewport Dual-Theme Bathymetric Sea-Chart Art Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Light Mode Maritime Expedition Atlas */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ODYSSEY_SEACHART_LIGHT_ART_SRC}
          alt=""
          className="h-full w-full object-cover object-center opacity-95 dark:hidden"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-transparent to-sky-950/15 dark:hidden" />

        {/* Dark Mode Deep-Sea Bathymetric Campaign Map */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ODYSSEY_SEACHART_DARK_ART_SRC}
          alt=""
          className="hidden h-full w-full object-cover object-center opacity-95 dark:block"
        />
        <div className="absolute inset-0 hidden bg-gradient-to-b from-slate-950/65 via-slate-950/15 to-slate-950/75 dark:block" />
      </div>

      {/* Top Floating Game Command HUD Strip */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 border-b border-sky-900/10 bg-white/78 px-4 py-2.5 backdrop-blur-md dark:border-cyan-400/15 dark:bg-slate-950/75 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          {onBackToIntro && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBackToIntro}
              className="h-9 gap-1.5 rounded-full border border-border/70 bg-background/70 px-3 text-xs font-semibold text-foreground hover:bg-background"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回大厅
            </Button>
          )}
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <h1 className="text-sm font-black tracking-tight text-foreground sm:text-base">
                控制奥德赛 · 深海航线图
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>五大海域十五航段</span>
                <span>·</span>
                <span className="font-mono font-semibold text-amber-600 dark:text-amber-300">
                  {totalEarnedMedals} / {levels.length * 3} 徽章
                </span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden font-mono text-emerald-700 dark:text-emerald-300 sm:inline">
                  {currentEvo.code} {currentEvo.shortName}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sector Quick-Jump Pills (Desktop) */}
        <nav aria-label="五大海域导航" className="hidden items-center gap-1 rounded-full border border-border/70 bg-background/65 p-1 backdrop-blur-sm xl:flex">
          {SEA_SECTORS.map((sector, idx) => {
            const active = sector.id === selectedSector.id;
            return (
              <button
                key={sector.id}
                type="button"
                onClick={() => handleSectorQuickJump(sector.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition',
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                )}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: sector.palette.accent }}
                />
                <span>{idx + 1}. {sector.name}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Utility Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLeaderboardOpen((prev) => !prev)}
            className={cn(
              'h-9 gap-1.5 rounded-full border-border/80 bg-background/80 px-3.5 text-xs font-semibold',
              leaderboardOpen && 'border-primary bg-primary/10 text-primary',
            )}
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            <span>海区榜单</span>
          </Button>

          {resumeLevel && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onSelectLevel(resumeLevel.id);
                onConfirmLevel(resumeLevel.id);
              }}
              className="h-9 gap-1.5 rounded-full border-primary/45 bg-primary/10 px-3.5 text-xs font-bold text-primary hover:bg-primary/20"
            >
              <Play className="h-3.5 w-3.5" />
              继续上次潜航
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            onClick={onOpenShop}
            disabled={!onOpenShop}
            className="h-9 gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-4 text-xs font-extrabold text-slate-950 shadow-sm hover:brightness-105"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>装备库</span>
            <span className="rounded-full bg-slate-950/15 px-1.5 py-0.5 font-mono text-[11px]">
              {controlCredits.toLocaleString()}
            </span>
            {hasUnackRefund && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-[#ffffff]">
                <Sparkles className="h-2.5 w-2.5" />
                退还
              </span>
            )}
          </Button>
        </div>
      </header>

      {/* Main Full-Viewport Interactive Sea-Chart Map (Desktop & Tablet md+) */}
      <div className="relative z-10 hidden flex-1 overflow-hidden md:block">
        {/* Vertical Bathymetric Depth Gauge Rail (Far Right Edge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-6 right-3 z-10 hidden flex-col items-end justify-between rounded-full border border-sky-900/15 bg-white/65 px-2 py-3 font-mono text-[10px] font-semibold text-slate-700 backdrop-blur-sm dark:border-cyan-400/20 dark:bg-slate-950/60 dark:text-cyan-200/80 lg:flex"
        >
          <span>50m</span>
          <span className="h-px w-3 bg-current opacity-35" />
          <span>1,200m</span>
          <span className="h-px w-3 bg-current opacity-35" />
          <span>3,800m</span>
          <span className="h-px w-3 bg-current opacity-35" />
          <span>6,500m</span>
          <span className="h-px w-3 bg-current opacity-35" />
          <span>10,909m</span>
        </div>

        {/* SVG Animated Expedition Route Layer */}
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <filter id="odyssey-route-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {levels.slice(0, -1).map((fromLvl, idx) => {
            const toLvl = levels[idx + 1];
            const fromCoord = WAYPOINT_COORDS[fromLvl.id];
            const toCoord = WAYPOINT_COORDS[toLvl.id];
            if (!fromCoord || !toCoord) return null;

            const d = buildSmoothSegmentPath(fromCoord, toCoord);
            const fromSector = getSectorForLevel(fromLvl.id);
            const bothUnlocked = fromLvl.unlocked && toLvl.unlocked;
            const isFrontier = fromLvl.unlocked && !toLvl.unlocked;

            return (
              <g key={`${fromLvl.id}-${toLvl.id}`}>
                {/* Subtle dark backing halo for crisp readability in Light & Dark modes */}
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(15, 23, 42, 0.42)"
                  strokeWidth={bothUnlocked ? 7 : 4.5}
                  strokeLinecap="round"
                  strokeDasharray={bothUnlocked ? undefined : '10 10'}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={
                    bothUnlocked
                      ? fromSector.palette.accent
                      : isFrontier
                        ? '#f59e0b'
                        : 'rgba(148, 163, 184, 0.55)'
                  }
                  strokeWidth={bothUnlocked ? 3.5 : 2.5}
                  strokeLinecap="round"
                  strokeDasharray={bothUnlocked ? undefined : '10 10'}
                  filter={bothUnlocked ? 'url(#odyssey-route-glow)' : undefined}
                />
              </g>
            );
          })}
        </svg>

        {/* Five Sector Floating Biome Region Badges */}
        {SEA_SECTORS.map((sector, idx) => {
          const anchor = SECTOR_HEADER_ANCHORS[sector.id];
          const isCurrentSector = sector.id === selectedSector.id;
          return (
            <button
              key={sector.id}
              type="button"
              onClick={() => handleSectorQuickJump(sector.id)}
              style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
              className={cn(
                'absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1 text-left shadow-sm backdrop-blur-md transition',
                isCurrentSector
                  ? 'border-primary/70 bg-white/92 text-slate-900 ring-2 ring-primary/25 dark:border-cyan-300/60 dark:bg-slate-900/90 dark:text-white'
                  : 'border-sky-900/15 bg-white/75 text-slate-800 hover:bg-white/92 dark:border-white/15 dark:bg-slate-950/65 dark:text-slate-200 dark:hover:bg-slate-900/85',
              )}
            >
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] font-bold text-slate-950"
                  style={{ backgroundColor: sector.palette.accent }}
                >
                  {idx + 1}
                </span>
                <span className="text-xs font-extrabold">{sector.name}</span>
                <span className="hidden font-mono text-[10px] opacity-75 lg:inline">
                  {sector.depthRangeM[0]}–{sector.depthRangeM[1]}m
                </span>
              </div>
            </button>
          );
        })}

        {/* Fifteen Interactive Sonar Waypoint Nodes */}
        {levels.map((level) => {
          const coord = WAYPOINT_COORDS[level.id];
          if (!coord) return null;
          const sector = getSectorForLevel(level.id);
          const isSelected = level.id === selectedLevelId;
          const bestEntry = personalBestScores[level.id];
          const bestScore = bestEntry?.overall ?? 0;
          const tierScores = bestEntry?.tiers ?? {};
          const highestCleared = tierProgress[level.id];
          const hasAnyMedal = MEDAL_TIERS.some((m) => isMedalEarned(m.tier, tierScores, highestCleared));

          return (
            <div
              key={level.id}
              style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2',
                isSelected ? 'z-30' : 'z-20',
              )}
            >
              <button
                type="button"
                onClick={() => onSelectLevel(level.id)}
                onDoubleClick={() => {
                  if (level.unlocked) {
                    onSelectLevel(level.id);
                    onConfirmLevel(level.id);
                  }
                }}
                aria-pressed={isSelected}
                aria-label={`${coord.code} ${level.name}${level.unlocked ? '' : '（未解锁）'}`}
                className="group relative flex flex-col items-center focus:outline-none"
              >
                {/* Active Sonar Pulse Ring */}
                {isSelected && (
                  <span
                    className="pointer-events-none absolute -top-2.5 left-1/2 h-16 w-16 -translate-x-1/2 animate-ping rounded-full opacity-35"
                    style={{ backgroundColor: sector.palette.accent }}
                  />
                )}

                {/* Hovering Current Submersible Indicator above Selected Unlocked Node */}
                {isSelected && level.unlocked && (
                  <div className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 drop-shadow-[0_4px_10px_rgba(14,165,233,0.55)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentEvo.hullSprite}
                      alt=""
                      className="h-9 w-[72px] object-contain"
                    />
                  </div>
                )}

                {/* Circular Waypoint Beacon */}
                <div
                  className={cn(
                    'relative flex h-11 w-11 items-center justify-center rounded-full border-2 font-mono text-xs font-black shadow-lg transition-all duration-200 group-hover:scale-110',
                    level.unlocked
                      ? isSelected
                        ? 'scale-110 border-[#ffffff] bg-sky-700 text-[#ffffff] ring-4 ring-sky-500/40 dark:border-cyan-200 dark:bg-cyan-400 dark:text-[#020617]'
                        : hasAnyMedal
                          ? 'border-[#ffffff]/90 bg-emerald-600 text-[#ffffff] dark:border-emerald-200 dark:bg-emerald-500 dark:text-[#020617]'
                          : 'border-[#ffffff]/90 bg-sky-600 text-[#ffffff] dark:border-cyan-300/80 dark:bg-slate-900/95 dark:text-[#a5f3fc]'
                      : 'border-slate-400/60 bg-slate-200/90 text-slate-600 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-400',
                  )}
                  style={
                    level.unlocked && !isSelected && !hasAnyMedal
                      ? { boxShadow: `0 0 18px ${sector.palette.accent}55` }
                      : undefined
                  }
                >
                  {level.unlocked ? coord.code : <Lock className="h-4 w-4" />}
                </div>

                {/* Compact Three-Medal Pips */}
                <div className="mt-1 flex items-center gap-1 rounded-full border border-sky-900/15 bg-white/90 px-1.5 py-0.5 shadow-sm backdrop-blur-sm dark:border-white/15 dark:bg-slate-950/85">
                  {MEDAL_TIERS.map((medal) => {
                    const earned = isMedalEarned(medal.tier, tierScores, highestCleared);
                    return (
                      <span
                        key={`${level.id}-${medal.tier}`}
                        title={`${medal.label}徽章${earned ? '已获得' : '未获得'}`}
                        className={cn(
                          'h-2 w-2 rounded-full border',
                          earned
                            ? medal.dotClass
                            : 'border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-800',
                        )}
                      />
                    );
                  })}
                </div>

                {/* Readable Floating Level Title Chip */}
                <div
                  className={cn(
                    'mt-1 max-w-[138px] truncate rounded-lg border px-2 py-0.5 text-[11px] font-bold shadow-sm backdrop-blur-md transition',
                    isSelected
                      ? 'border-sky-700 bg-sky-700 text-[#ffffff] dark:border-cyan-300 dark:bg-cyan-400 dark:text-[#020617]'
                      : level.unlocked
                        ? 'border-sky-900/15 bg-white/90 text-slate-900 group-hover:border-primary/60 dark:border-white/15 dark:bg-slate-950/82 dark:text-[#f1f5f9]'
                        : 'border-slate-300/70 bg-white/75 text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400',
                  )}
                >
                  {level.name}
                </div>

                {bestScore > 0 && isSelected && (
                  <span className="mt-0.5 rounded bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#ffffff] shadow">
                    最佳 {bestScore.toLocaleString()}
                  </span>
                )}
              </button>
            </div>
          );
        })}

        {/* Bottom Floating Tactical Mission Briefing Bar (Leaves Bottom-Left Compass Rose Clear!) */}
        {selectedLevel && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 flex justify-end lg:inset-x-6 lg:bottom-5">
            <div className="pointer-events-auto flex w-full max-w-4xl flex-col justify-between gap-4 rounded-2xl border border-sky-900/15 bg-white/88 p-4 shadow-2xl backdrop-blur-xl dark:border-cyan-400/25 dark:bg-slate-950/88 sm:flex-row sm:items-center sm:px-5">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold text-slate-950"
                    style={{ backgroundColor: selectedSector.palette.accent }}
                  >
                    <MapPin className="h-3 w-3" />
                    {selectedSector.name}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/80 px-2.5 py-0.5 font-medium text-muted-foreground">
                    <Anchor className="h-3 w-3" />
                    {selectedLevel.plantLabel}
                  </span>
                  {selectedBestScore > 0 && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      个人最高 {selectedBestScore.toLocaleString()}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="text-lg font-black text-foreground sm:text-xl">
                    {WAYPOINT_COORDS[selectedLevel.id]?.code ?? ''} · {selectedLevel.name}
                  </h2>
                  <div className="flex items-center gap-1">
                    {MEDAL_TIERS.map((medal) => {
                      const earned = isMedalEarned(medal.tier, selectedTierScores, selectedHighestCleared);
                      return (
                        <span
                          key={`dock-${selectedLevel.id}-${medal.tier}`}
                          className={cn(
                            'inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                            earned
                              ? medal.activeClass
                              : 'border-border/60 bg-muted/40 text-muted-foreground/60',
                          )}
                        >
                          <Award className="h-2.5 w-2.5" />
                          {medal.label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {selectedLevel.description}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                {selectedLevel.unlocked ? (
                  <Button
                    type="button"
                    onClick={() => onConfirmLevel(selectedLevel.id)}
                    className="h-12 gap-2 rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-emerald-600 px-6 text-sm font-extrabold text-[#ffffff] shadow-lg shadow-sky-600/20 hover:brightness-110 dark:from-emerald-400 dark:via-cyan-400 dark:to-sky-400 dark:text-[#020617]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    整备并启航
                  </Button>
                ) : (
                  <div className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-muted/70 px-5 text-xs font-semibold text-muted-foreground">
                    <Lock className="h-4 w-4" />
                    通关前置航段后解锁
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Compact Vertical Expedition Route (< md) */}
      <div className="relative z-10 flex-1 space-y-4 overflow-y-auto p-4 md:hidden">
        {SEA_SECTORS.map((sector, sectorIdx) => {
          const sectorLevels = sector.levelIds
            .map((id) => levels.find((l) => l.id === id))
            .filter((l): l is ControlOdysseyLevel => Boolean(l));
          return (
            <section
              key={`mobile-${sector.id}`}
              className="rounded-2xl border border-border/80 bg-card/90 p-3.5 shadow-sm backdrop-blur-md"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-bold text-slate-950"
                    style={{ backgroundColor: sector.palette.accent }}
                  >
                    {sectorIdx + 1}
                  </span>
                  <h2 className="text-sm font-bold text-foreground">{sector.name}</h2>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {sector.depthRangeM[0]}–{sector.depthRangeM[1]}m
                </span>
              </div>
              <div className="space-y-2.5">
                {sectorLevels.map((level) => {
                  const isSelected = level.id === selectedLevelId;
                  const bestEntry = personalBestScores[level.id];
                  const tierScores = bestEntry?.tiers ?? {};
                  const highestCleared = tierProgress[level.id];
                  return (
                    <div
                      key={`m-${level.id}`}
                      onClick={() => level.unlocked && onSelectLevel(level.id)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border p-3',
                        level.unlocked
                          ? isSelected
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background/80'
                          : 'border-border/50 bg-muted/40 opacity-60',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-primary">
                            {WAYPOINT_COORDS[level.id]?.code}
                          </span>
                          <span className="truncate text-sm font-bold text-foreground">{level.name}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1">
                          {MEDAL_TIERS.map((m) => (
                            <span
                              key={`m-${level.id}-${m.tier}`}
                              className={cn(
                                'rounded-full border px-1.5 py-0.5 text-[10px]',
                                isMedalEarned(m.tier, tierScores, highestCleared)
                                  ? m.activeClass
                                  : 'border-border/50 text-muted-foreground/60',
                              )}
                            >
                              {m.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      {level.unlocked ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectLevel(level.id);
                            onConfirmLevel(level.id);
                          }}
                        >
                          整备
                        </Button>
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* On-Demand Slide-Over Anonymous Leaderboard Drawer */}
      {leaderboardOpen && (
        <aside
          aria-label="海区匿名榜单"
          className="absolute inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col border-l border-border bg-card/95 shadow-2xl backdrop-blur-xl animate-in slide-in-from-right duration-200"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
                <Trophy className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">海区匿名榜单</h2>
                <p className="text-xs text-muted-foreground">{selectedLevel?.name ?? '航线排行'}</p>
              </div>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setLeaderboardOpen(false)}
              aria-label="关闭榜单"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {isLoadingLeaderboard ? (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span className="text-xs">正在读取海域航行纪录…</span>
              </div>
            ) : leaderboardData.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                当前海域暂无上榜记录，完成潜航后即可登上匿名榜。
              </div>
            ) : (
              leaderboardData.map((player) => {
                const stars = tierStarCount(player.tier);
                return (
                  <div
                    key={`${player.rank}-${player.userName}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/75 p-2.5 transition hover:border-primary/40"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold',
                          player.rank === 1
                            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                            : player.rank === 2
                              ? 'bg-slate-400/20 text-slate-600 dark:text-slate-200'
                              : player.rank === 3
                                ? 'bg-orange-500/20 text-orange-600 dark:text-orange-300'
                                : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {player.rank}
                      </span>
                      {player.userImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={player.userImage}
                          alt="头像"
                          className="h-6 w-6 shrink-0 rounded-full bg-muted object-cover"
                        />
                      ) : (
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                        </div>
                      )}
                      <span className="truncate text-sm font-medium text-foreground">
                        {player.userName}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="flex items-center justify-end gap-1 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {stars > 0 && (
                          <span className="flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: stars }).map((_, idx) => (
                              <Star key={`star-${player.rank}-${idx}`} className="h-3 w-3 fill-current" />
                            ))}
                          </span>
                        )}
                        <span>{player.score.toLocaleString()}</span>
                      </div>
                      {player.metrics?.maxOvershoot !== undefined && (
                        <div className="text-[10px] text-muted-foreground">
                          超调 {Number(player.metrics.maxOvershoot).toFixed(1)}%
                          {player.metrics.settlingTime !== undefined
                            ? ` · 调节 ${Number(player.metrics.settlingTime).toFixed(1)}s`
                            : ''}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <p className="border-t border-border px-4 py-2.5 text-center text-[11px] text-muted-foreground">
            匿名展示各海区前 50 名潜航纪录
          </p>
        </aside>
      )}
    </div>
  );
};
