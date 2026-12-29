import type {
  DisturbanceConfig,
  OdysseyRunConfig,
  ReferenceSignalConfig,
} from '@/lib/control-engine/odyssey-types';
import type { LevelSegment } from './level-generator';

export interface CollisionDiagnosisInput {
  levelId: string;
  plantLabel: string;
  worldX: number;
  shipY: number;
  shipV: number;
  referenceY: number;
  segment: LevelSegment | null;
  referenceConfig: ReferenceSignalConfig;
  disturbanceConfig?: DisturbanceConfig;
  config: OdysseyRunConfig;
  actuatorSaturationRatio: number;
}

export interface CollisionSuggestedAdjustments {
  kpDelta?: number;
  kiDelta?: number;
  kdDelta?: number;
  enableCompensator?: 'lead' | 'lag' | 'lead_lag';
}

export interface CollisionDiagnosisResult {
  causeCode:
    | 'overshoot-hit'
    | 'lag-hit'
    | 'actuator-saturation'
    | 'disturbance-drift'
    | 'oscillation-divergence'
    | 'manual-deviation';
  title: string;
  explanation: string;
  actionLabel: string;
  worldX: number;
  edge: 'top' | 'bottom' | 'corridor';
  suggestedAdjustments: CollisionSuggestedAdjustments;
}

export function diagnoseCollision(input: CollisionDiagnosisInput): CollisionDiagnosisResult {
  const {
    plantLabel,
    worldX,
    shipY,
    referenceY,
    segment,
    referenceConfig,
    disturbanceConfig,
    config,
    actuatorSaturationRatio,
  } = input;

  const distM = Math.round(worldX);
  const edge: 'top' | 'bottom' | 'corridor' = !segment
    ? 'corridor'
    : shipY - 8 < segment.topY
      ? 'top'
      : 'bottom';

  if (config.controlMode === 'MANUAL') {
    return {
      causeCode: 'manual-deviation',
      title: `在 ${distM}m 处偏离航道${edge === 'top' ? '上界' : edge === 'bottom' ? '下界' : ''}`,
      explanation: `当前处于手动舵控模式，${plantLabel}响应存在惯性或延时。建议切换为自动闭环（AUTO）或提前反向舵量修正。`,
      actionLabel: '微调舵量或切入自动控制后重飞',
      worldX,
      edge,
      suggestedAdjustments: {},
    };
  }

  const nearDisturbance = disturbanceConfig?.type === 'output-step'
    ? disturbanceConfig.events.some((event) => {
        const duration = event.duration ?? 160;
        return worldX >= event.at - 40 && worldX <= event.at + duration + 140;
      })
    : false;

  const recentStep = [...referenceConfig.events]
    .filter((event) => worldX >= event.at && worldX - event.at <= 380)
    .sort((a, b) => b.at - a.at)[0];

  if (actuatorSaturationRatio >= 0.35) {
    return {
      causeCode: 'actuator-saturation',
      title: `${distM}m 处推进执行器持续饱和`,
      explanation: `执行器饱和占比达 ${Math.round(actuatorSaturationRatio * 100)}%，推力受限于幅值/速率上限而未能及时拉回潜航器。建议适当降低 Kp（或启用 2-DOF 前置滤波）减轻瞬态需求。`,
      actionLabel: '降低 Kp 减轻饱和并立即重飞',
      worldX,
      edge,
      suggestedAdjustments: {
        kpDelta: -Math.max(0.2, Number((config.pidParams.kp * 0.2).toFixed(2))),
      },
    };
  }

  if (nearDisturbance) {
    return {
      causeCode: 'disturbance-drift',
      title: `${distM}m 暗流扰动区失稳触壁`,
      explanation: `潜航器在强暗流扰动区（${distM}m）发生深度漂移。建议适当提高比例/积分刚度或开启前馈/测速反馈阻尼。`,
      actionLabel: '增强抗扰刚度与阻尼后重飞',
      worldX,
      edge,
      suggestedAdjustments: {
        kpDelta: 0.25,
        ...(config.controllerId === 'PI' || config.controllerId === 'PID' ? { kiDelta: 0.1 } : {}),
      },
    };
  }

  const overshot =
    recentStep
    && ((recentStep.amplitude > 0 && shipY > referenceY + 12)
      || (recentStep.amplitude < 0 && shipY < referenceY - 12));

  if (overshot) {
    const hasD = config.controllerId === 'PD' || config.controllerId === 'PID';
    return {
      causeCode: 'overshoot-hit',
      title: `${distM}m 阶跃响应超调触壁`,
      explanation: `在 ${Math.round(recentStep.at)}m 深度阶跃后出现明显超调。建议减小比例增益 Kp${hasD ? ' 并增大微分阻尼 Kd' : ''} 以抑制过冲。`,
      actionLabel: hasD ? '减小 Kp 并增大 Kd 一键重飞' : '减小 Kp 抑制超调并重飞',
      worldX,
      edge,
      suggestedAdjustments: {
        kpDelta: -Math.max(0.2, Number((config.pidParams.kp * 0.25).toFixed(2))),
        ...(hasD ? { kdDelta: 0.12 } : {}),
      },
    };
  }

  const lagged =
    recentStep
    && ((recentStep.amplitude > 0 && shipY < referenceY - 12)
      || (recentStep.amplitude < 0 && shipY > referenceY + 12));

  if (lagged) {
    return {
      causeCode: 'lag-hit',
      title: `${distM}m 处动态响应滞后触壁`,
      explanation: `潜航器在 ${Math.round(recentStep.at)}m 阶跃处跟进偏慢，未能及时切入新航道。建议适度提高 Kp 加快响应速度。`,
      actionLabel: '提高 Kp 加快响应并重飞',
      worldX,
      edge,
      suggestedAdjustments: {
        kpDelta: 0.35,
      },
    };
  }

  const hasD = config.controllerId === 'PD' || config.controllerId === 'PID';
  return {
    causeCode: 'oscillation-divergence',
    title: `${distM}m 处闭环振荡发散触壁`,
    explanation: `针对「${plantLabel}」当前整定参数相角裕度不足，引起等幅/发散振荡触壁。建议降低 Kp${hasD ? ' 并提高 Kd 增加相位超前阻尼' : ''}。`,
    actionLabel: '收敛增益参数后原地重飞',
    worldX,
    edge,
    suggestedAdjustments: {
      kpDelta: -Math.max(0.2, Number((config.pidParams.kp * 0.2).toFixed(2))),
      ...(hasD ? { kdDelta: 0.1 } : {}),
    },
  };
}
