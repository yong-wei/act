'use client';

import React, { useState } from 'react';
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

function previewPropsForStructure(
  structure: OdysseyStructureId,
  hardwareLevels: ControlHardwareLevels,
): {
  controllerId: BaseControllerId;
  compensatorKind: CompensatorKind;
  enableFeedforward: boolean;
  enableSpeedFeedback: boolean;
  enableSmithPredictor: boolean;
  enableTwoDof: boolean;
  hardwareLevels: ControlHardwareLevels;
} {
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
      <DialogContent className="max-h-[88vh] max-w-3xl overflow-hidden border border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-amber-500" />
              深海潜航装备库
            </span>
            <span className="rounded-full bg-amber-500/15 px-3 py-1 font-mono text-sm font-bold text-amber-600 dark:text-amber-300">
              可用积分 {controlCredits.toLocaleString()}
            </span>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            结构解锁即开放完整工程整定区间；三大深海硬件强化可突破推力饱和、降低观测噪声与扩展航电槽位。
          </DialogDescription>
        </DialogHeader>

        {/* Legacy Migration Full-Refund Notice Banner */}
        {showRefundBanner && legacyMigrationNotice && (
          <div className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-3.5 text-xs">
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
            <p className="mt-1.5 text-muted-foreground">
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
            onClick={() => setActiveTab('structures')}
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
            onClick={() => setActiveTab('hardware')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition',
              activeTab === 'hardware'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Wrench className="h-4 w-4" />
            深海硬件强化（Lv1–5）
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="max-h-[54vh] space-y-4 overflow-y-auto pr-1">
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
                            <div className="shrink-0 rounded-lg bg-slate-950/90 p-1">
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
                                className="!h-[48px] !w-[84px]"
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

                const specSummary =
                  rule.dimension === 'actuator'
                    ? `最大推力 ${currentSpecs.actuator.maxOutput} → ${nextSpecs.actuator.maxOutput} · 速率 ${currentSpecs.actuator.maxRate} → ${nextSpecs.actuator.maxRate}`
                    : rule.dimension === 'sensor'
                      ? `测量噪声 σ=${currentSpecs.sensor.noiseSigma} → ${nextSpecs.sensor.noiseSigma} · 量化 ${currentSpecs.sensor.quantizationStep} → ${nextSpecs.sensor.quantizationStep}`
                      : `辅助槽位 ${currentSpecs.avionicsSlots} → ${nextSpecs.avionicsSlots} · 微分滤波 ${nextSpecs.adjustableDerivativeTau ? '可调' : '固定 0.05s'}`;

                return (
                  <div
                    key={rule.dimension}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <div className="shrink-0 rounded-xl bg-slate-950/90 p-1.5">
                        <AuvAvatar
                          controlMode="AUTO"
                          controllerId="PID"
                          hardwareLevels={nextHw}
                          animate={false}
                          className="!h-[54px] !w-[96px]"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{rule.label}</span>
                          <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                            Lv {level} / {HARDWARE_MAX_LEVEL}
                          </span>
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
