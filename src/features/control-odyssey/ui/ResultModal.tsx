'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Bot,
  Info,
  RotateCcw,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ARENA_STANDARD_HARDWARE_LEVELS,
  CONTROL_SHOP_CONFIG,
  getEffectiveTuningBounds,
  getTierConfig,
  type CollisionDiagnosisResult,
} from '@/features/control-odyssey/domain/public-api';
import type { LevelTier, OdysseyMetrics, OdysseyStructureId } from '@/lib/control-engine/odyssey-types';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import { shouldOfferOdysseySyncRetry, type OdysseySyncState } from '@/resources/interactive-learning/control-odyssey/submission-recovery';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { TelemetryScope } from './TelemetryScope';
import type { AiRecommendedParams } from './types';

interface ResultModalProps {
  gameState: 'VICTORY' | 'GAME_OVER';
  levelId: string;
  tier: LevelTier;
  metrics: OdysseyMetrics;
  finalScore: number;
  tierBestScore: number;
  previousTierBest: number;
  syncReward?: { creditsEarned: number; firstClearBonus: number } | null;
  syncState: OdysseySyncState;
  onRetrySync: () => void;
  showDetails: boolean;
  onToggleDetails: () => void;
  canAdvance: boolean;
  isArenaAssigned: boolean;
  collisionDiagnosis: CollisionDiagnosisResult | null;
  onInstantRestart: () => void;
  onApplyDiagnosisAndRestart: () => void;
  onAdvanceNextLevel: () => void;
  onBackToMenu: () => void;
  onBackToConfig: () => void;
  aiLoading: boolean;
  aiError: string | null;
  aiContent: string | null;
  aiUpdatedAt: string | null;
  aiRecommendedParams: AiRecommendedParams | null;
  controlCredits: number;
  aiAssistCost: number;
  onRequestAiAdvice: () => void;
  onApplyRecommendedAndRestart: (params: AiRecommendedParams) => void;
}

const ALL_ODYSSEY_STRUCTURES: readonly OdysseyStructureId[] = CONTROL_SHOP_CONFIG.items.map(
  (item) => item.unlocks.structure,
);

const TIER_LABELS: Record<LevelTier, string> = {
  bronze: '青铜',
  silver: '白银',
  gold: '黄金',
};

const markdownComponents: Components = {
  h2: ({ children }) => <h3 className="mt-3 mb-1.5 text-sm font-semibold text-foreground">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-2.5 mb-1 text-xs font-semibold text-foreground">{children}</h4>,
  p: ({ children }) => <p className="mb-2 text-xs leading-relaxed text-muted-foreground last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="ml-4 list-disc space-y-1 text-xs text-muted-foreground">{children}</ul>,
  ol: ({ children }) => <ol className="ml-4 list-decimal space-y-1 text-xs text-muted-foreground">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-primary">{children}</code>
  ),
};

export const ResultModal: React.FC<ResultModalProps> = ({
  gameState,
  levelId,
  tier,
  metrics,
  finalScore,
  tierBestScore,
  previousTierBest,
  syncReward,
  syncState,
  onRetrySync,
  showDetails,
  onToggleDetails,
  canAdvance,
  isArenaAssigned,
  collisionDiagnosis,
  onInstantRestart,
  onApplyDiagnosisAndRestart,
  onAdvanceNextLevel,
  onBackToMenu,
  onBackToConfig,
  aiLoading,
  aiError,
  aiContent,
  aiUpdatedAt,
  aiRecommendedParams,
  controlCredits,
  aiAssistCost,
  onRequestAiAdvice,
  onApplyRecommendedAndRestart,
}) => {
  const storeArenaAssigned = useGameStore((s) => s.arenaAssigned);
  const controlMode = useGameStore((s) => s.controlMode);
  const controllerId = useGameStore((s) => s.controllerId);
  const pidParams = useGameStore((s) => s.pidParams);
  const setPidParams = useGameStore((s) => s.setPidParams);
  const unlockedStructures = useGameStore((s) => s.unlockedStructures);
  const hardwareLevels = useGameStore((s) => s.hardwareLevels);

  const tierConfig = getTierConfig(levelId, tier);
  const arenaActive = isArenaAssigned || storeArenaAssigned;
  const effectiveStructures = arenaActive ? ALL_ODYSSEY_STRUCTURES : unlockedStructures;
  const effectiveHardwareLevels = arenaActive ? ARENA_STANDARD_HARDWARE_LEVELS : hardwareLevels;
  const bounds = useMemo(
    () => getEffectiveTuningBounds(effectiveStructures, effectiveHardwareLevels, tierConfig.restriction),
    [effectiveStructures, effectiveHardwareLevels, tierConfig.restriction],
  );

  const hasI = controllerId === 'PI' || controllerId === 'PID';
  const hasD = controllerId === 'PD' || controllerId === 'PID';

  const encouragementText = (() => {
    if (isArenaAssigned) return '竞技场官方航次已记录，系统将按标准评测口径自动核分。';
    if (previousTierBest <= 0) return '首次潜航纪录已建立，继续向更高难度阶梯挑战！';
    if (finalScore > previousTierBest) {
      return `刷新纪录！比上次最佳提高 ${(finalScore - previousTierBest).toLocaleString()} 分`;
    }
    if (finalScore === previousTierBest) return '追平当前难度个人最佳成绩！';
    return `距离本难度个人最佳还差 ${(previousTierBest - finalScore).toLocaleString()} 分`;
  })();

  const aiResultSection = (
    <div className="mb-5 rounded-2xl border border-border bg-background/70 p-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-foreground">AI 复盘与调参建议</div>
          <p className="text-xs text-muted-foreground">
            结合本次航迹性能指标与碰撞工况诊断生成（可用积分：{controlCredits.toLocaleString()}）
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={aiLoading || controlCredits < aiAssistCost}
          onClick={onRequestAiAdvice}
          className="gap-1.5"
        >
          <Bot className="h-4 w-4" />
          {aiLoading ? '复盘分析中…' : `AI 建议 (${aiAssistCost} 积分)`}
        </Button>
      </div>
      {controlCredits < aiAssistCost && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-300">
          积分不足，需要 {aiAssistCost} 积分才可请求复盘建议。
        </p>
      )}
      {aiError && (
        <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
          {aiError}
        </div>
      )}
      {aiContent && (
        <div className="mt-3 space-y-3 rounded-xl border border-border bg-card p-3">
          {aiUpdatedAt && (
            <div className="text-[11px] text-muted-foreground">
              最新建议时间：{new Date(aiUpdatedAt).toLocaleString('zh-CN')}
            </div>
          )}
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {aiContent}
          </ReactMarkdown>
          {aiRecommendedParams && (
            <div className="flex justify-end border-t border-border pt-2.5">
              <Button
                type="button"
                size="sm"
                onClick={() => onApplyRecommendedAndRestart(aiRecommendedParams)}
                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-500"
              >
                <Sparkles className="h-3.5 w-3.5" />
                一键填入推荐参数并试飞
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-border bg-card p-6 text-center text-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-200 sm:p-8">
        {gameState === 'VICTORY' ? (
          <>
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/15">
              <Trophy className="h-10 w-10 text-amber-500" />
            </div>
            <h2 className="text-3xl font-black tracking-tight text-foreground">深海对接成功！</h2>
            <div className="mt-2 mb-6 space-y-2">
              <p
                role="status"
                className={cn(
                  'text-sm font-medium',
                  syncState.status === 'succeeded' && 'text-emerald-600 dark:text-emerald-300',
                  syncState.status === 'pending' && 'text-amber-600 dark:text-amber-300',
                  syncState.status === 'failed' && 'text-rose-600 dark:text-rose-300',
                  syncState.status === 'idle' && 'text-muted-foreground',
                )}
              >
                {syncState.message}
              </p>
              {shouldOfferOdysseySyncRetry(syncState) && (
                <Button type="button" variant="outline" size="sm" onClick={onRetrySync}>
                  重试同步
                </Button>
              )}
            </div>

            <div className="mb-5 space-y-4 rounded-2xl border border-border bg-background/70 p-5 text-left">
              <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    难度阶梯
                  </div>
                  <div className="text-lg font-bold text-foreground">{TIER_LABELS[tier]}</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    本趟航行得分
                  </div>
                  <div className="font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                    {finalScore.toLocaleString()}
                  </div>
                </div>
              </div>

              {!isArenaAssigned && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{encouragementText}</span>
                  <span className="font-mono font-semibold text-foreground">
                    分支最佳：{tierBestScore > 0 ? tierBestScore.toLocaleString() : '暂无'}
                  </span>
                </div>
              )}

              {!isArenaAssigned && syncReward && syncReward.creditsEarned > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-200">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    本次获得 +{syncReward.creditsEarned.toLocaleString()} 积分
                  </span>
                  {syncReward.firstClearBonus > 0 ? (
                    <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      通关 +{Math.max(0, syncReward.creditsEarned - syncReward.firstClearBonus).toLocaleString()} · {TIER_LABELS[tier]}首通奖励 +{syncReward.firstClearBonus.toLocaleString()}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      常规通关积分（本难度首通已领取）
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-border/70 bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">调节时间</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-primary">
                    {metrics.settlingTime.toFixed(2)}s
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">最大超调</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-foreground">
                    {metrics.maxOvershoot.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">稳态误差</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-foreground">
                    {metrics.steadyError.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">平均相对误差</div>
                  <div className="mt-0.5 font-mono text-lg font-bold text-foreground">
                    {metrics.avgRelativeError.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={onToggleDetails}
              className="mb-5"
            >
              {showDetails ? '收起详细信息' : '详细信息'}
            </Button>

            {showDetails && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-border bg-background/70 p-3 text-left">
                <div className="mb-2 text-xs text-muted-foreground">
                  全航程响应曲线（含调节时间 t_s 区间与峰值标记）
                </div>
                <TelemetryScope
                  height={210}
                  showAnalysis={true}
                  settlingTime={metrics.settlingTime}
                />
              </div>
            )}

            {aiResultSection}

            <div className="flex flex-col gap-2.5">
              {canAdvance && (
                <Button
                  type="button"
                  onClick={onAdvanceNextLevel}
                  className="h-12 rounded-xl bg-emerald-600 text-base font-bold text-white hover:bg-emerald-500"
                >
                  下一海域关卡挑战
                </Button>
              )}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Button type="button" onClick={onInstantRestart} variant="outline" className="h-11 gap-1.5">
                  <RotateCcw className="h-4 w-4" />
                  原地再飞一次 (R)
                </Button>
                <Button type="button" onClick={onBackToConfig} variant="outline" className="h-11">
                  返回整备配置
                </Button>
                {!isArenaAssigned && (
                  <Button type="button" onClick={onBackToMenu} variant="outline" className="h-11">
                    返回海图
                  </Button>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/15">
              <AlertTriangle className="h-8 w-8 text-rose-500" />
            </div>
            <h2 className="text-2xl font-black text-foreground sm:text-3xl">潜航触壁中止</h2>
            <p className="mt-1 mb-5 text-sm text-muted-foreground">
              深海潜航器偏离了安全护盾包线（±8px），请查看智能诊断并原地微调后立即重飞。
            </p>

            {/* Intelligent Collision Diagnosis Card */}
            <div className="mb-5 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-left">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                <Info className="h-4 w-4" />
                <span>触壁归因诊断</span>
              </div>
              <div className="mt-1.5 text-base font-bold text-foreground">
                {collisionDiagnosis?.title ?? '潜航器在航道边缘触碰物理护栏'}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {collisionDiagnosis?.explanation ?? '建议检查当前控制模式与参数增益后重新试飞。'}
              </p>

              {!isArenaAssigned && collisionDiagnosis && Object.keys(collisionDiagnosis.suggestedAdjustments).length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-rose-500/20 pt-3">
                  <span className="text-xs font-medium text-foreground">
                    建议动作：{collisionDiagnosis.actionLabel}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={onApplyDiagnosisAndRestart}
                    className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    应用诊断微调并立即重飞
                  </Button>
                </div>
              )}
            </div>

            {/* In-place Quick Parameter Tweak for <150ms Re-flight (disabled in Arena official sessions) */}
            {controlMode === 'AUTO' && !isArenaAssigned && (
              <div className="mb-5 rounded-2xl border border-border bg-background/70 p-4 text-left">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold text-foreground">
                  <span>原地快速微调参数</span>
                  <span className="text-muted-foreground">调整后直接点击下方“立即重飞”</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span>比例 Kp</span>
                      <span className="font-mono font-semibold">{pidParams.kp.toFixed(2)}</span>
                    </div>
                    <input
                      aria-label="失败弹窗微调 Kp"
                      type="range"
                      min={bounds.kp[0]}
                      max={bounds.kp[1]}
                      step={0.05}
                      value={pidParams.kp}
                      onChange={(e) => setPidParams({ kp: parseFloat(e.target.value) })}
                      className="h-1.5 w-full cursor-pointer appearance-none rounded bg-muted accent-primary"
                    />
                  </label>
                  {hasI && (
                    <label className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>积分 Ki</span>
                        <span className="font-mono font-semibold">{pidParams.ki.toFixed(2)}</span>
                      </div>
                      <input
                        aria-label="失败弹窗微调 Ki"
                        type="range"
                        min={bounds.ki[0]}
                        max={bounds.ki[1]}
                        step={0.01}
                        value={pidParams.ki}
                        onChange={(e) => setPidParams({ ki: parseFloat(e.target.value) })}
                        className="h-1.5 w-full cursor-pointer appearance-none rounded bg-muted accent-primary"
                      />
                    </label>
                  )}
                  {hasD && (
                    <label className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>微分 Kd</span>
                        <span className="font-mono font-semibold">{pidParams.kd.toFixed(2)}</span>
                      </div>
                      <input
                        aria-label="失败弹窗微调 Kd"
                        type="range"
                        min={bounds.kd[0]}
                        max={bounds.kd[1]}
                        step={0.01}
                        value={pidParams.kd}
                        onChange={(e) => setPidParams({ kd: parseFloat(e.target.value) })}
                        className="h-1.5 w-full cursor-pointer appearance-none rounded bg-muted accent-primary"
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            <Button type="button" variant="outline" onClick={onToggleDetails} className="mb-5">
              {showDetails ? '收起详细信息' : '详细信息'}
            </Button>

            {showDetails && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-border bg-background/70 p-3 text-left">
                <div className="mb-2 text-xs text-muted-foreground">
                  碰撞前航程遥测曲线
                </div>
                <TelemetryScope height={210} showAnalysis={true} settlingTime={metrics.settlingTime} />
              </div>
            )}

            {aiResultSection}

            <div className="flex flex-col gap-2.5">
              <Button
                type="button"
                onClick={onInstantRestart}
                className="h-12 gap-2 rounded-xl bg-primary text-base font-bold text-primary-foreground hover:bg-primary/90"
              >
                <RotateCcw className="h-4 w-4" />
                立即原地重飞 (R)
              </Button>
              <div className={cn('grid gap-2.5', isArenaAssigned ? 'grid-cols-1' : 'grid-cols-2')}>
                <Button type="button" onClick={onBackToConfig} variant="outline" className="h-11">
                  返回整备配置
                </Button>
                {!isArenaAssigned && (
                  <Button type="button" onClick={onBackToMenu} variant="outline" className="h-11">
                    返回海图
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
