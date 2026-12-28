'use client';

import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Award,
  ChevronDown,
  ChevronUp,
  Compass,
  Lock,
  Play,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  User,
} from 'lucide-react';
import {
  SEA_SECTORS,
  type ControlOdysseyLevel,
} from '@/features/control-odyssey/domain/public-api';
import type { LevelTier } from '@/lib/control-engine/odyssey-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SECTOR_ART_BUNDLES } from './odyssey-art-manifest';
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
  legacyMigrationNotice?: LegacyMigrationNotice | null;
  onOpenShop?: () => void;
}

const MEDAL_TIERS: { tier: LevelTier; label: string; activeClass: string }[] = [
  { tier: 'bronze', label: '青铜', activeClass: 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300' },
  { tier: 'silver', label: '白银', activeClass: 'border-slate-400/70 bg-slate-400/15 text-slate-700 dark:text-slate-200' },
  { tier: 'gold', label: '黄金', activeClass: 'border-yellow-500/70 bg-yellow-500/15 text-yellow-600 dark:text-yellow-300' },
];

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
  legacyMigrationNotice,
  onOpenShop,
}) => {
  const [mobileLeaderboardOpen, setMobileLeaderboardOpen] = useState(false);

  const selectedLevel = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) ?? levels[0],
    [levels, selectedLevelId],
  );

  // Determine the latest unlocked / last-played level for "继续上次潜航"
  const resumeLevel = useMemo(() => {
    const unlocked = levels.filter((l) => l.unlocked);
    if (unlocked.length === 0) return levels[0];
    return unlocked[unlocked.length - 1];
  }, [levels]);

  const hasUnackRefund = Boolean(
    legacyMigrationNotice && !legacyMigrationNotice.acknowledged && legacyMigrationNotice.refundedCredits > 0,
  );

  const tierStarCount = (tier?: LevelTier) =>
    tier === 'gold' ? 3 : tier === 'silver' ? 2 : tier === 'bronze' ? 1 : 0;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col-reverse gap-6 px-4 py-6 text-foreground sm:px-6 lg:flex-row lg:px-8">
      {/* Left/Bottom: Anonymous Leaderboard (Drawer-style collapsible on mobile) */}
      <aside className="w-full shrink-0 rounded-2xl border border-border bg-card/85 p-5 shadow-sm lg:w-80 xl:w-96">
        <button
          type="button"
          onClick={() => setMobileLeaderboardOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 text-left lg:cursor-default"
          aria-expanded={mobileLeaderboardOpen}
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">海区匿名榜单</h2>
              <p className="text-xs text-muted-foreground">{selectedLevel?.name ?? '航线排行'}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground lg:hidden">
            {mobileLeaderboardOpen ? '收起' : '展开'}
            {mobileLeaderboardOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>

        <div
          className={cn(
            'mt-4 border-t border-border pt-4',
            mobileLeaderboardOpen ? 'block' : 'hidden lg:block',
          )}
        >
          <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
            {isLoadingLeaderboard ? (
              <div className="flex h-40 flex-col items-center justify-center gap-2 text-muted-foreground">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                <span className="text-xs">正在读取海域航行纪录…</span>
              </div>
            ) : leaderboardData.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                当前海域暂无上榜记录，完成潜航后即可登上匿名榜。
              </div>
            ) : (
              leaderboardData.map((player) => {
                const stars = tierStarCount(player.tier);
                return (
                  <div
                    key={`${player.rank}-${player.userName}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/70 p-2.5 transition hover:border-primary/40"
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
          <p className="mt-3 border-t border-border pt-3 text-center text-[11px] text-muted-foreground">
            匿名展示各海区前 50 名潜航纪录
          </p>
        </div>
      </aside>

      {/* Right/Top: 5 Sea Sectors & 15 Connected Levels */}
      <div className="flex-1 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/85 p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <Compass className="h-4 w-4" />
              <span>深海潜航海图 · 五大海域十五航段</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              选择潜航海域与任务关卡
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              从浅海校准湾潜入极地冰盖裂隙，攻克多阶跃、暗流与纯延时工况，集齐青铜、白银与黄金三枚徽章。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {resumeLevel && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onSelectLevel(resumeLevel.id);
                  onConfirmLevel(resumeLevel.id);
                }}
                className="h-11 gap-2 rounded-xl border-primary/40 bg-primary/5 font-semibold text-primary hover:bg-primary/10"
              >
                <Play className="h-4 w-4" />
                继续上次潜航
              </Button>
            )}
            <Button
              type="button"
              onClick={onOpenShop}
              disabled={!onOpenShop}
              className="relative h-11 gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 font-bold text-slate-950 shadow-md hover:opacity-95"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>潜航装备库</span>
              <span className="rounded-full bg-slate-950/15 px-2 py-0.5 font-mono text-xs">
                {controlCredits.toLocaleString()} 积分
              </span>
              {hasUnackRefund && (
                <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-3 w-3" />
                  洗点退还
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Sectors */}
        <div className="space-y-5">
          {SEA_SECTORS.map((sector, sectorIdx) => {
            const sectorLevels = sector.levelIds
              .map((id) => levels.find((l) => l.id === id))
              .filter((l): l is ControlOdysseyLevel => Boolean(l));
            const sectorArt = SECTOR_ART_BUNDLES[sector.id];

            return (
              <section
                key={sector.id}
                className="relative overflow-hidden rounded-2xl border border-border bg-card/85 shadow-sm"
              >
                {/* Panoramic Deep-Sea Sector Banner */}
                <div className="relative overflow-hidden border-b border-border/70 px-4 py-4 sm:px-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sectorArt.background}
                    alt=""
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-70 dark:opacity-80"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/15" />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-1"
                    style={{ background: `linear-gradient(90deg, ${sector.palette.accent}, ${sector.palette.glow})` }}
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold text-slate-950 shadow"
                          style={{ backgroundColor: sector.palette.accent }}
                        >
                          {sectorIdx + 1}
                        </span>
                        <h2 className="text-lg font-bold text-white">{sector.name}</h2>
                        <span className="rounded-full border border-white/20 bg-slate-950/60 px-2.5 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur-sm">
                          深潜 {sector.depthRangeM[0]}m – {sector.depthRangeM[1]}m
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200/85">{sector.subtitle}</p>
                    </div>
                  </div>
                </div>

                {/* Connected sea-chart route nodes */}
                <div className="relative grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-3">
                  {sectorLevels.map((level) => {
                    const isSelected = level.id === selectedLevelId;
                    const bestEntry = personalBestScores[level.id];
                    const bestScore = bestEntry?.overall ?? 0;
                    const tierScores = bestEntry?.tiers ?? {};
                    const highestCleared = tierProgress[level.id];

                    return (
                      <div
                        key={level.id}
                        role="button"
                        tabIndex={level.unlocked ? 0 : -1}
                        aria-disabled={!level.unlocked}
                        onClick={() => level.unlocked && onSelectLevel(level.id)}
                        onKeyDown={(e) => {
                          if (!level.unlocked || e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectLevel(level.id);
                          }
                        }}
                        className={cn(
                          'relative flex flex-col justify-between rounded-xl border p-4 transition-all',
                          level.unlocked
                            ? 'cursor-pointer border-border bg-background/80 hover:border-primary/60 hover:shadow-md'
                            : 'cursor-not-allowed border-border/60 bg-muted/40 opacity-65',
                          isSelected && level.unlocked && 'border-primary ring-2 ring-primary/25 shadow-md',
                        )}
                      >
                        <div>
                          <div className="mb-3 flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              <Anchor className="h-3 w-3" />
                              {level.plantLabel}
                            </span>
                            {bestScore > 0 ? (
                              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                最高 {bestScore.toLocaleString()}
                              </span>
                            ) : !level.unlocked ? (
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <Lock className="h-3.5 w-3.5" />
                                未解锁
                              </span>
                            ) : null}
                          </div>

                          <h3 className="text-base font-bold text-foreground">{level.name}</h3>
                          <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-muted-foreground">
                            {level.description}
                          </p>
                        </div>

                        <div className="mt-4 space-y-3 border-t border-border/70 pt-3">
                          {/* Three Medal Slots */}
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1">
                              {MEDAL_TIERS.map((medal) => {
                                // tierProgress stores highest UNLOCKED tier ('silver' => bronze cleared, 'gold' => silver cleared).
                                // Gold medal is ONLY earned when an actual gold clear score exists.
                                const earned =
                                  (tierScores[medal.tier] ?? 0) > 0
                                  || (medal.tier === 'bronze' && (highestCleared === 'silver' || highestCleared === 'gold'))
                                  || (medal.tier === 'silver' && highestCleared === 'gold');
                                return (
                                  <span
                                    key={`${level.id}-${medal.tier}`}
                                    title={`${medal.label}徽章`}
                                    className={cn(
                                      'inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-medium',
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

                          {level.unlocked && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectLevel(level.id);
                                onConfirmLevel(level.id);
                              }}
                              className={cn(
                                'w-full rounded-lg font-semibold',
                                isSelected
                                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
                              )}
                            >
                              整备并启航
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
