'use client';

import React, { useMemo, useState } from 'react';
import { Check, Cpu, Lock, ShoppingBag, Sparkles, Wrench } from 'lucide-react';
import {
  CONTROL_SHOP_CONFIG,
  HARDWARE_MAX_LEVEL,
  HARDWARE_UPGRADE_RULES,
  getHardwareSpecs,
  getHardwareUpgradePrice,
} from '@/features/control-odyssey/domain/public-api';
import type {
  BaseControllerId,
  CompensatorKind,
  ControlHardwareLevels,
  HardwareDimension,
  OdysseyStructureId,
} from '@/lib/control-engine/odyssey-types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { AuvAvatar } from './AuvAvatar';
import {
  ODYSSEY_DRYDOCK_TEXTURE_SRC,
  SUBMERSIBLE_EVOLUTIONS,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';
import type { LegacyMigrationNotice } from './types';

interface ShopDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controlCredits: number;
  unlockedStructures: OdysseyStructureId[];
  hardwareLevels: ControlHardwareLevels;
  legacyMigrationNotice: LegacyMigrationNotice | null;
  shopError: string | null;
  isMutating: boolean;
  onPurchaseStructure: (structureId: OdysseyStructureId) => void;
  onUpgradeHardware: (dimension: HardwareDimension) => void;
  onAcknowledgeLegacyNotice: () => void;
}

const CATEGORY_LABELS: Record<'base' | 'compensator' | 'module', string> = {
  base: '主控制器结构',
  compensator: '串联校正网络',
  module: '复合辅助模块',
};

interface HangarPreviewConfig {
  label: string;
  controllerId: BaseControllerId;
  compensatorKind: CompensatorKind;
  enableFeedforward: boolean;
  enableSpeedFeedback: boolean;
  enableSmithPredictor: boolean;
  enableTwoDof: boolean;
  hardwareLevels: ControlHardwareLevels;
}

function previewPropsForStructure(
  structure: OdysseyStructureId,
  hardwareLevels: ControlHardwareLevels,
): Omit<HangarPreviewConfig, 'label'> {
  return {
    controllerId:
      structure === 'PI' || structure === 'PD' || structure === 'PID' ? structure : 'P',
    compensatorKind:
      structure === 'LEAD'
        ? 'lead'
        : structure === 'LAG'
          ? 'lag'
          : structure === 'LEAD_LAG'
            ? 'lead_lag'
            : 'none',
    enableFeedforward: structure === 'FF',
    enableSpeedFeedback: structure === 'VFB',
    enableSmithPredictor: structure === 'SMITH',
    enableTwoDof: structure === 'TWO_DOF',
    hardwareLevels,
  };
}

export const ShopDialog: React.FC<ShopDialogProps> = ({
  open,
  onOpenChange,
  controlCredits,
  unlockedStructures,
  hardwareLevels,
  legacyMigrationNotice,
  shopError,
  isMutating,
  onPurchaseStructure,
  onUpgradeHardware,
  onAcknowledgeLegacyNotice,
}) => {
  const [activeTab, setActiveTab] = useState<'structures' | 'hardware'>('structures');
  const [hoveredPreview, setHoveredPreview] = useState<HangarPreviewConfig | null>(null);

  const defaultPreview = useMemo<HangarPreviewConfig>(() => {
    const bestBase: BaseControllerId = unlockedStructures.includes('PID')
      ? 'PID'
      : unlockedStructures.includes('PD')
        ? 'PD'
        : unlockedStructures.includes('PI')
          ? 'PI'
          : 'P';
    const bestComp: CompensatorKind = unlockedStructures.includes('LEAD_LAG')
      ? 'lead_lag'
      : unlockedStructures.includes('LEAD')
        ? 'lead'
        : unlockedStructures.includes('LAG')
          ? 'lag'
          : 'none';
    return {
      label: '当前干船坞在役构型',
      controllerId: bestBase,
      compensatorKind: bestComp,
      enableFeedforward: unlockedStructures.includes('FF'),
      enableSpeedFeedback: unlockedStructures.includes('VFB'),
      enableSmithPredictor: unlockedStructures.includes('SMITH'),
      enableTwoDof: unlockedStructures.includes('TWO_DOF'),
      hardwareLevels,
    };
  }, [unlockedStructures, hardwareLevels]);

  const activePreview = hoveredPreview ?? defaultPreview;
  const currentEvo = resolveSubmersibleEvolution(hardwareLevels);
  const previewEvo = resolveSubmersibleEvolution(activePreview.hardwareLevels);
  const hwSum = hardwareLevels.actuator + hardwareLevels.sensor + hardwareLevels.avionics;
  const nextEvo = SUBMERSIBLE_EVOLUTIONS.find((e) => e.stage === currentEvo.stage + 1) ?? null;
  const upgradesToNextEvo = nextEvo ? Math.max(0, nextEvo.minHardwareSum - hwSum) : 0;

  const showRefundBanner = Boolean(
    legacyMigrationNotice && !legacyMigrationNotice.acknowledged && legacyMigrationNotice.refundedCredits > 0,
  );

  const refundBreakdownText = legacyMigrationNotice
    ? Object.entries(legacyMigrationNotice.breakdown)
        .filter(([, amount]) => typeof amount === 'number' && amount > 0)
        .map(([key, amount]) => `${key}: +${amount}`)
        .join('，')
    : '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden border border-border bg-card text-foreground shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-3 text-foreground">
            <span className="flex items-center gap-2 text-foreground">
              <ShoppingBag className="h-5 w-5 text-amber-500" />
              深海潜航装备库 · 干船坞
            </span>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 font-mono text-sm font-bold text-amber-700 dark:text-amber-300">
              可用积分 {controlCredits.toLocaleString()}
            </span>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            结构解锁即开放完整工程整定区间；强化推进、传感与航电硬件可推动潜航器从素壳原型逐阶进化至“奋斗者·江科荣耀”旗舰。
          </DialogDescription>
        </DialogHeader>

        {/* Dual-Theme Deep-Sea Dry-Dock Hangar Live Preview Banner */}
        <div className="relative overflow-hidden rounded-2xl border border-sky-200/90 bg-sky-50 p-3.5 text-slate-900 shadow-inner dark:border-cyan-500/30 dark:bg-slate-950 dark:text-slate-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ODYSSEY_DRYDOCK_TEXTURE_SRC}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-10 dark:opacity-20"
          />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_24%_50%,rgba(56,189,248,0.18),rgba(240,249,255,0.92)_70%)] dark:bg-[radial-gradient(circle_at_24%_50%,rgba(14,165,233,0.28),rgba(2,6,23,0.92)_70%)]" />

          <div className="relative z-10 flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex h-[106px] w-[212px] shrink-0 items-center justify-center rounded-xl border border-sky-200/90 bg-white/80 dark:border-cyan-400/20 dark:bg-slate-950/70">
              <AuvAvatar
                controlMode="AUTO"
                controllerId={activePreview.controllerId}
                compensatorKind={activePreview.compensatorKind}
                enableFeedforward={activePreview.enableFeedforward}
                enableSpeedFeedback={activePreview.enableSpeedFeedback}
                enableSmithPredictor={activePreview.enableSmithPredictor}
                enableTwoDof={activePreview.enableTwoDof}
                hardwareLevels={activePreview.hardwareLevels}
                animate={true}
                className="!h-[92px] !w-[184px]"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-sky-300/80 bg-white/85 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-900 dark:border-cyan-400/40 dark:bg-cyan-500/15 dark:text-cyan-200">
                  {previewEvo.code}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{previewEvo.name}</span>
                {previewEvo.stage > currentEvo.stage && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" />
                    进化预览！
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-sky-700 dark:text-cyan-300">{activePreview.label}</span>
                {' · '}
                {previewEvo.heritage}
              </p>

              {/* 5-Stage Evolution Progress Strip */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {SUBMERSIBLE_EVOLUTIONS.map((evo) => {
                  const reached = currentEvo.stage >= evo.stage;
                  const previewing = previewEvo.stage === evo.stage;
                  return (
                    <span
                      key={evo.stage}
                      className={cn(
                        'rounded-md border px-2 py-0.5 font-mono text-[10px] transition',
                        previewing
                          ? 'border-sky-500 bg-sky-500/15 font-bold text-sky-900 dark:border-cyan-400 dark:bg-cyan-500/25 dark:text-cyan-100'
                          : reached
                            ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                            : 'border-slate-300/80 bg-white/70 text-slate-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-500',
                      )}
                    >
                      {evo.code} {evo.shortName}
                    </span>
                  );
                })}
              </div>

              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                {nextEvo
                  ? `硬件总等级 ${hwSum}/15 · 再强化 ${upgradesToNextEvo} 级硬件即可进化为「${nextEvo.name}」`
                  : '硬件总等级 15/15 · 已达成最高全海深旗舰进化形态！'}
              </div>
            </div>
          </div>
        </div>

        {/* Legacy Migration Full-Refund Notice Banner */}
        {showRefundBanner && legacyMigrationNotice && (
          <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
                <span>老账号升级洗点退还：+{legacyMigrationNotice.refundedCredits.toLocaleString()} 积分</span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isMutating}
                onClick={onAcknowledgeLegacyNotice}
                className="h-7 border-emerald-500/40 text-xs"
              >
                已知晓并关闭提示
              </Button>
            </div>
            <p className="mt-1 text-muted-foreground">
              新版已将所有控制结构升级为“一次解锁即满能力”，您此前在旧版控制器等级上投入的全部积分已全额返还至账户
              {refundBreakdownText ? `（明细：${refundBreakdownText}）` : ''}，可用于解锁新校正网络或强化三大深海硬件。
            </p>
          </div>
        )}

        {shopError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
            {shopError}
          </div>
        )}

        {/* Tab Switch */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('structures');
              setHoveredPreview(null);
            }}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition',
              activeTab === 'structures'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Cpu className="h-4 w-4" />
            控制结构库（11 项）
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('hardware');
              setHoveredPreview(null);
            }}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition',
              activeTab === 'hardware'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Wrench className="h-4 w-4" />
            深海硬件强化（Lv1–5 · 推动外观进化）
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          className="max-h-[42vh] space-y-4 overflow-y-auto pr-1"
          onMouseLeave={() => setHoveredPreview(null)}
        >
          {activeTab === 'structures' ? (
            (['base', 'compensator', 'module'] as const).map((cat) => {
              const items = CONTROL_SHOP_CONFIG.items.filter((i) => i.category === cat);
              return (
                <div key={cat} className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {CATEGORY_LABELS[cat]}
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {items.map((item) => {
                      const structureId = item.unlocks.structure;
                      const unlocked = unlockedStructures.includes(structureId);
                      const missingReqs = (item.requires ?? []).filter((req) => !unlockedStructures.includes(req));
                      const canBuy = !unlocked && missingReqs.length === 0 && controlCredits >= item.price;
                      const preview = previewPropsForStructure(structureId, hardwareLevels);

                      return (
                        <div
                          key={item.id}
                          onMouseEnter={() =>
                            setHoveredPreview({
                              label: `预览装配：${item.label}`,
                              ...preview,
                            })
                          }
                          className={cn(
                            'group flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition',
                            unlocked
                              ? 'border-emerald-500/40 bg-emerald-500/5'
                              : 'border-border bg-background/60 hover:border-primary/40',
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-sm font-bold text-foreground">{item.label}</span>
                                {unlocked && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                    <Check className="h-3 w-3" />
                                    已解锁
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                              {missingReqs.length > 0 && (
                                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-300">
                                  <Lock className="h-3 w-3" />
                                  前置需求：{missingReqs.join(' + ')}
                                </p>
                              )}
                            </div>
                            <div className="shrink-0 rounded-lg border border-sky-200/80 bg-sky-50/90 p-1 dark:border-cyan-500/20 dark:bg-slate-950/90">
                              <AuvAvatar
                                controlMode="AUTO"
                                controllerId={preview.controllerId}
                                compensatorKind={preview.compensatorKind}
                                enableFeedforward={preview.enableFeedforward}
                                enableSpeedFeedback={preview.enableSpeedFeedback}
                                enableSmithPredictor={preview.enableSmithPredictor}
                                enableTwoDof={preview.enableTwoDof}
                                hardwareLevels={preview.hardwareLevels}
                                animate={false}
                                className="!h-[48px] !w-[88px]"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-border/60 pt-2">
                            <span className="font-mono text-xs text-muted-foreground">
                              {item.price === 0 ? '初始标配' : `解锁消耗 ${item.price} 积分`}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              disabled={!canBuy || isMutating}
                              onClick={() => onPurchaseStructure(structureId)}
                              variant={unlocked ? 'outline' : 'default'}
                              className="h-7 text-xs"
                            >
                              {unlocked
                                ? '已拥有'
                                : missingReqs.length > 0
                                  ? '未满足前置'
                                  : controlCredits < item.price
                                    ? '积分不足'
                                    : '立即解锁'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="space-y-3">
              {HARDWARE_UPGRADE_RULES.map((rule) => {
                const level = hardwareLevels[rule.dimension] ?? 1;
                const nextLevel = Math.min(HARDWARE_MAX_LEVEL, level + 1);
                const upgradePrice = getHardwareUpgradePrice(level);
                const isMax = level >= HARDWARE_MAX_LEVEL || upgradePrice === null;
                const canUpgrade = !isMax && controlCredits >= upgradePrice;

                const currentSpecs = getHardwareSpecs(hardwareLevels, undefined, 'silver');
                const nextHw = { ...hardwareLevels, [rule.dimension]: nextLevel };
                const nextSpecs = getHardwareSpecs(nextHw, undefined, 'silver');
                const nextStage = resolveSubmersibleEvolution(nextHw);

                const specSummary =
                  rule.dimension === 'actuator'
                    ? `最大推力 ${currentSpecs.actuator.maxOutput} → ${nextSpecs.actuator.maxOutput} · 速率 ${currentSpecs.actuator.maxRate} → ${nextSpecs.actuator.maxRate}`
                    : rule.dimension === 'sensor'
                      ? `测量噪声 σ=${currentSpecs.sensor.noiseSigma} → ${nextSpecs.sensor.noiseSigma} · 量化 ${currentSpecs.sensor.quantizationStep} → ${nextSpecs.sensor.quantizationStep}`
                      : `辅助槽位 ${currentSpecs.avionicsSlots} → ${nextSpecs.avionicsSlots} · 微分滤波 ${nextSpecs.adjustableDerivativeTau ? '可调' : '固定 0.05s'}`;

                return (
                  <div
                    key={rule.dimension}
                    onMouseEnter={() =>
                      setHoveredPreview({
                        ...defaultPreview,
                        label: isMax
                          ? `${rule.label} 已满级`
                          : `预览强化：${rule.label} Lv${level} → Lv${nextLevel}`,
                        hardwareLevels: nextHw,
                      })
                    }
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 transition hover:border-primary/40 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="shrink-0 rounded-xl border border-sky-200/80 bg-sky-50/90 p-1.5 dark:border-cyan-500/20 dark:bg-slate-950/90">
                        <AuvAvatar
                          controlMode="AUTO"
                          controllerId="PID"
                          hardwareLevels={nextHw}
                          animate={false}
                          className="!h-[54px] !w-[100px]"
                        />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{rule.label}</span>
                          <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                            Lv {level} / {HARDWARE_MAX_LEVEL}
                          </span>
                          {!isMax && nextStage.stage > currentEvo.stage && (
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                              升级后进化 → {nextStage.shortName}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{rule.subtitle}</p>
                        <p className="mt-1 font-mono text-[11px] text-cyan-600 dark:text-cyan-300">
                          {isMax ? '已强化至深海最高工程等级' : `升级收益：${specSummary}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      {!isMax && (
                        <span className="font-mono text-xs text-muted-foreground">
                          消耗 {upgradePrice.toLocaleString()} 积分
                        </span>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        disabled={!canUpgrade || isMutating}
                        onClick={() => onUpgradeHardware(rule.dimension)}
                        className="h-8 min-w-[110px] text-xs"
                      >
                        {isMax
                          ? '已满级'
                          : controlCredits < upgradePrice
                            ? '积分不足'
                            : `强化至 Lv${nextLevel}`}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
