'use client';

import { useState, type ReactNode } from 'react';

import { ChevronDown, Lightbulb, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  SimulationStepHintProvider,
  useSimulationStepHint,
} from '@/resources/simulations/components/simulation-step-hint-context';

export type SimulationLocalToolTemplateId =
  | 'heading-control'
  | 'lng-berthing'
  | 'dp-positioning'
  | 'dredger-operation'
  | 'comfort-frequency'
  | 'ice-propulsion';

interface SimulationLocalPanelConfig {
  title: string;
  summary: string;
  items: string[];
}

interface SimulationLocalToolTemplate {
  id: SimulationLocalToolTemplateId;
  family: string;
  leftPanel: SimulationLocalPanelConfig;
  rightPanel: SimulationLocalPanelConfig;
  hints: string[];
}

const simulationLocalToolTemplates: Record<SimulationLocalToolTemplateId, SimulationLocalToolTemplate> = {
  'dredger-operation': {
    id: 'dredger-operation', family: '横移切削与模式切换',
    leftPanel: {title: '机构与作业状态', summary: '按量测读取刀深、横移速度、缆张力与钢桩反力。',
      items: ['刀深与绞刀转速', '锚缆与钢桩支承', '实际产量与机械功']},
    rightPanel: {title: '横移与安全方案', summary: '用本人局部模型设计横移PI与模式进入条件。',
      items: ['本人模型与独立预测', '换向斜坡与积分跟踪', '断缆后的停刀与抬刀']},
    hints: ['同时观察作业模式、实际刀位和支承负载，保留安全退出和未达目标的记录。'],
  },
  'lng-berthing': {
    id: 'lng-berthing', family: '大惯性靠泊',
    leftPanel: {title: '推进与液舱状态', summary: '结合轴速、航速、距离及液面响应读取因果关系。',
      items: ['轴系与船速响应', '船艏剩余距离', '液面幅值与适用域']},
    rightPanel: {title: '方案与模型对照', summary: '用本人冻结模型预测，再比较真实制动与控制方案。',
      items: ['减速速度计划', '局部模型独立验证', '实际约束及能量']},
    hints: ['先保存运行前预测，再比较轴速指令、实际轴速和连续变化的船速。靠泊时保留实际剩余距离及失败轨迹。'],
  },
  'heading-control': {
    id: 'heading-control',
    family: '航向控制',
    leftPanel: {
      title: '状态遥测',
      summary: '航向、航速、偏航率和扰动输入保持在场景侧读取。',
      items: ['航向误差', '转艏速率', '舵角/推力响应'],
    },
    rightPanel: {
      title: '控制与评价',
      summary: '控制参数、稳态误差和超调评价保持为仿真局部工具。',
      items: ['参数调节', '稳定裕度', '响应质量'],
    },
    hints: ['先确认航向误差收敛，再观察扰动后的恢复过程。'],
  },
  'dp-positioning': {
    id: 'dp-positioning',
    family: '动力定位',
    leftPanel: {
      title: '定位状态',
      summary: '位置误差、艏向和环境载荷作为左侧状态流。',
      items: ['横向偏差', '纵向偏差', '风浪流扰动'],
    },
    rightPanel: {
      title: '推进分配',
      summary: '推进器分配、前馈补偿和能量约束属于局部控制面板。',
      items: ['推力分配', '前馈补偿', '能耗边界'],
    },
    hints: ['先收起非当前面板，保证定位误差曲线和场景姿态同屏可见。'],
  },
  'comfort-frequency': {
    id: 'comfort-frequency',
    family: '舒适性/频域',
    leftPanel: {
      title: '舒适性状态',
      summary: '横摇、加速度和乘员舒适度指标作为场景伴随状态。',
      items: ['横摇角', '横摇角速度', '舒适度指标'],
    },
    rightPanel: {
      title: '频域与评价',
      summary: '减摇控制、频率响应和舒适性评价保持在右侧评价域。',
      items: ['频域响应', '减摇效果', '舒适性指标'],
    },
    hints: ['先观察公开海况下的横摇响应，再比较频域指标和舒适性变化。'],
  },
  'ice-propulsion': {
    id: 'ice-propulsion',
    family: '冰区推进',
    leftPanel: {
      title: '冰阻状态',
      summary: '冰阻、速度和推进姿态作为破冰场景状态。',
      items: ['冰阻力', '航速保持', '姿态变化'],
    },
    rightPanel: {
      title: 'Azipod 控制',
      summary: '推进角、推力余量和鲁棒性观察作为局部控制面板。',
      items: ['推进角', '推力余量', '鲁棒性观察'],
    },
    hints: ['破冰场景先观察阻力突变，再比较推进角调整后的航速恢复。'],
  },
};

export function SimulationLocalToolWorkspace({
  templateId,
  children,
  className,
  panelLayout = 'side-rails',
}: {
  templateId: SimulationLocalToolTemplateId;
  children: ReactNode;
  className?: string;
  panelLayout?: 'side-rails' | 'stacked';
}) {
  return (
    <SimulationStepHintProvider>
      <SimulationLocalToolWorkspaceInner
        templateId={templateId}
        panelLayout={panelLayout}
        className={className}
      >
        {children}
      </SimulationLocalToolWorkspaceInner>
    </SimulationStepHintProvider>
  );
}

function SimulationLocalToolWorkspaceInner({
  templateId,
  children,
  className,
  panelLayout = 'side-rails',
}: {
  templateId: SimulationLocalToolTemplateId;
  children: ReactNode;
  className?: string;
  panelLayout?: 'side-rails' | 'stacked';
}) {
  const template = simulationLocalToolTemplates[templateId];
  const activeStepHint = useSimulationStepHint();
  const [dismissedStepKey, setDismissedStepKey] = useState<string | null>(null);
  const activeKey = activeStepHint?.stepKey ?? template.id;
  const hintVisible = dismissedStepKey !== activeKey;

  return (
    <div
      className={cn(
        'relative flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden',
        panelLayout === 'side-rails' ? 'lg:flex-row lg:gap-0 lg:h-full' : 'grid grid-cols-1',
        className,
      )}
      data-simulation-local-workspace={template.id}
      data-simulation-theme-template="local-tools"
      data-simulation-local-tool-template={template.id}
      data-simulation-local-tool-family={template.family}
      data-simulation-local-panel-layout={panelLayout}
      data-simulation-mobile-secondary-controls="stacked-sheets"
      data-simulation-side-panels="collapsible"
      data-product-design-concept-reference="concept-2-command-deck-shell"
      data-command-deck-composition="scene-primary-glass-panels-bottom-tools"
    >
      <div className="order-1 flex min-w-0 flex-1 flex-col" data-simulation-local-primary-column>
        <section
          className="relative flex min-h-[560px] flex-1 flex-col overflow-hidden lg:min-h-0 [&_[data-sim-ui]]:h-[560px] [&_[data-sim-ui]]:min-h-[560px] lg:[&_[data-sim-ui]]:h-full lg:[&_[data-sim-ui]]:min-h-0"
          data-commercial-workspace-zone="instrument-area"
          data-instrument-nonblank-contract="simulation-scene"
          data-command-deck-scene-primacy="true"
        >
          {children}
          <div
            aria-hidden="true"
            className="sim-scene-cinematic pointer-events-none absolute inset-0 z-[5]"
            data-simulation-scene-cinematic-frame
          />
          {hintVisible ? (
            <div
              className="sim-hud-hint absolute inset-x-3 bottom-[4.75rem] z-30 flex items-start gap-3 rounded-xl py-2 pl-3 pr-9 text-xs leading-5 text-platform-fg-primary lg:inset-x-[min(25rem,27vw)]"
              data-simulation-local-hint-strip
              data-simulation-step-key={activeKey}
              data-simulation-dock-offset-anchor="hint-strip"
              data-simulation-state-role="hint"
              data-command-deck-hint-placement="above-bottom-toolbar"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[hsl(var(--platform-brand-evidence)/0.45)] bg-[hsl(var(--platform-brand-evidence)/0.14)] text-[hsl(var(--platform-brand-evidence))]">
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                {activeStepHint ? (
                  <>
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-[hsl(var(--platform-brand-evidence))]">
                      第 {String(activeStepHint.seq).padStart(2, '0')}/{String(activeStepHint.total).padStart(2, '0')} 步 · {activeStepHint.title}
                    </p>
                    <p className="text-xs leading-[1.35rem] text-platform-fg-primary" title={activeStepHint.taskSummary}>
                      {activeStepHint.taskSummary}
                    </p>
                    {activeStepHint.foolproofTip ? (
                      <p
                        className="mt-0.5 text-[11px] leading-4 text-[hsl(var(--platform-brand-evidence))]"
                        data-simulation-local-foolproof-tip
                        title={activeStepHint.foolproofTip}
                      >
                        防呆：{activeStepHint.foolproofTip}
                      </p>
                    ) : null}
                  </>
                ) : (
                  <>
                    <p className="text-[10px] font-semibold tracking-[0.2em] text-[hsl(var(--platform-brand-evidence))]">{template.family} · 任务概要</p>
                    {template.hints.map((hint) => (
                      <p key={hint}>{hint}</p>
                    ))}
                  </>
                )}
              </div>
              <button
                type="button"
                aria-label="关闭提示"
                onClick={() => setDismissedStepKey(activeKey)}
                className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-platform-fg-muted transition hover:bg-platform-fg-primary/10 hover:text-platform-fg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-platform-action-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </section>
      </div>
      <SimulationLocalPanel side="left" config={template.leftPanel} panelLayout={panelLayout} />
      <SimulationLocalPanel side="right" config={template.rightPanel} panelLayout={panelLayout} />
    </div>
  );
}

function SimulationLocalPanel({
  side,
  config,
  panelLayout,
}: {
  side: 'left' | 'right';
  config: SimulationLocalPanelConfig;
  panelLayout: 'side-rails' | 'stacked';
}) {
  return (
    <details
      open
      className={cn(
        'group z-30 min-w-0 rounded-lg border border-platform-border-strong bg-platform-surface-overlay/86 p-3 text-sm text-platform-fg-secondary shadow-2xl backdrop-blur',
        side === 'left' && panelLayout === 'side-rails' ? 'order-2 lg:hidden' : null,
        side === 'left' && panelLayout === 'stacked' ? 'order-2' : null,
        side === 'right' && panelLayout === 'side-rails' ? 'order-3 lg:hidden' : null,
        side === 'right' && panelLayout === 'stacked' ? 'order-3' : null,
      )}
      data-simulation-local-panel={side}
      data-simulation-local-panel-zone={side === 'left' ? 'status-rail' : 'local-tools'}
      data-simulation-panel-collapsible="true"
      data-command-deck-glass-surface="true"
      data-task-workspace-zone={side === 'left' ? 'status-rail' : 'local-tools'}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md font-semibold text-platform-fg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-platform-action-primary [&::-webkit-details-marker]:hidden">
        <ChevronDown
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-platform-fg-secondary transition-transform group-open:rotate-180"
        />
        {config.title}
        <span className="sr-only">可展开或收起</span>
      </summary>
      <p className="mt-2 text-xs leading-5">{config.summary}</p>
      <ul className="mt-3 space-y-2 text-xs">
        {config.items.map((item) => (
          <li key={item} className="rounded-md border border-platform-border bg-platform-canvas-muted px-3 py-2">
            {item}
          </li>
        ))}
      </ul>
    </details>
  );
}
