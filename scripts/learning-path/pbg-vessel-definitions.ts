import type {
  PbgVesselTrack,
  VesselKey,
} from '../../src/features/learning-path-v2/types';

export const PBG_VESSEL_TRACKS: PbgVesselTrack[] = [
  {
    vesselKey: 'destroyer',
    experimentId: 'exp-01-055-heading',
    title: '055 型驱逐舰航向控制',
    shortTitle: '055 驱逐舰',
    subtitle: '标准一学期主线船 · 从舵机建模、P/PD/PID、抗饱和到海况盲测',
    tier: 'core',
    semesterScope: 'one-semester-core',
    routeHref: '/simulations/destroyer',
    highlights: ['通道建模与留出验证', 'PD 零点与积分抗饱和', '航向/航迹与波频滤波'],
    stages: [
      {
        stageId: 'destroyer-stage-1',
        title: '阶段一：通道辨识与局部模型验证',
        description: '区分舵指令/实际舵与运动状态，辨识 K/T 并检验非线性航速边界',
        stepRange: [1, 7],
        recommendedVolumes: ['vol-1', 'vol-2'],
      },
      {
        stageId: 'destroyer-stage-2',
        title: '阶段二：频域特征与 P / PD 航向控制',
        description: '绘制模型频域特征，按阻尼与极点目标完成 P 与 PD 设计对照',
        stepRange: [8, 10],
        recommendedVolumes: ['vol-3'],
      },
      {
        stageId: 'destroyer-stage-3',
        title: '阶段三：积分抗扰、抗饱和与波频滤波',
        description: '在风流扰动、舵机饱和与一阶波频噪声下打造工程实用 PID 架构',
        stepRange: [11, 15],
        recommendedVolumes: ['vol-3', 'vol-4'],
      },
      {
        stageId: 'destroyer-stage-4',
        title: '阶段四：综合方案权衡与盲测边界修正',
        description: '多方案对比、未见航速泛化验证及超越有效域时的降速修正决策',
        stepRange: [16, 20],
        recommendedVolumes: ['vol-4'],
      },
    ],
  },
  {
    vesselKey: 'cruise',
    experimentId: 'exp-04-cruise-comfort',
    title: '爱达·魔都号邮轮减摇与舒适性控制',
    shortTitle: '爱达·魔都号邮轮',
    subtitle: '一学期主线船 · 多目标舒适性、减摇鳍陷波滤波与联合控制',
    tier: 'core',
    semesterScope: 'one-semester-core',
    routeHref: '/simulations/cruise',
    highlights: ['横摇衰减与共振辨识', '转向斜坡与舒适性约束', '减摇鳍陷波与降级容错'],
    stages: [
      {
        stageId: 'cruise-stage-1',
        title: '阶段一：减摇鳍衰减模型与波浪共振识别',
        description: '辨识邮轮横摇阻尼、鳍效力并定量区分遭遇波频与船体固有频率',
        stepRange: [1, 6],
        recommendedVolumes: ['vol-1', 'vol-2'],
      },
      {
        stageId: 'cruise-stage-2',
        title: '阶段二：横摇速率反馈与执行器饱和',
        description: '比较低速鳍效衰减与速率阻尼反馈设计，检验减摇鳍行程约束',
        stepRange: [7, 10],
        recommendedVolumes: ['vol-3'],
      },
      {
        stageId: 'cruise-stage-3',
        title: '阶段三：转向舒适性、斜坡规划与陷波滤波',
        description: '平衡稳态转向快慢与乘客侧倾加速度，配置低通/陷波滤噪环节',
        stepRange: [11, 15],
        recommendedVolumes: ['vol-4'],
      },
      {
        stageId: 'cruise-stage-4',
        title: '阶段四：航向-减摇联合方案与单鳍失效',
        description: '验证多舱段舒适性指标、变化波谱泛化及单侧减摇鳍故障容错',
        stepRange: [16, 20],
        recommendedVolumes: ['vol-4'],
      },
    ],
  },
  {
    vesselKey: 'container',
    experimentId: 'exp-03-container-schedule',
    title: '大型集装箱船航速、准点与燃油优化',
    shortTitle: 'MSC 集装箱船',
    subtitle: '一学期主线船 · 多工作点调度、准点前馈与风浪能耗权衡',
    tier: 'core',
    semesterScope: 'one-semester-core',
    routeHref: '/simulations/container',
    highlights: ['多装载与多航速增益调度', '准点与燃油 Pareto 权衡', '对水/对地反馈区分'],
    stages: [
      {
        stageId: 'container-stage-1',
        title: '阶段一：推进与装载多工作点建模',
        description: '识别瞬时航速与累计油耗/航程关系，标定不同装载与航速局部模型',
        stepRange: [1, 6],
        recommendedVolumes: ['vol-2', 'vol-3'],
      },
      {
        stageId: 'container-stage-2',
        title: '阶段二：航速 PI 与三工作点增益调度',
        description: '在固定 PI 失配暴露后构建三工作点调度表与积分无静差跟踪',
        stepRange: [7, 10],
        recommendedVolumes: ['vol-3', 'vol-4'],
      },
      {
        stageId: 'container-stage-3',
        title: '阶段三：分段航次规划与风浪能耗代价',
        description: '比较分段速度计划、对水 vs 对地反馈与波浪失速附加功耗',
        stepRange: [11, 15],
        recommendedVolumes: ['vol-4'],
      },
      {
        stageId: 'container-stage-4',
        title: '阶段四：综合绿色航次与未见装载验证',
        description: '冻结并对比综合航速策略，在未见压载工况下验证鲁棒准点能力',
        stepRange: [16, 20],
        recommendedVolumes: ['vol-4'],
      },
    ],
  },
  {
    vesselKey: 'lng',
    experimentId: 'exp-02-lng-berthing',
    title: '长恒系列 LNG 运输船大惯性靠泊控制',
    shortTitle: '长恒 LNG 船',
    subtitle: '一学期主线船 · 大惯性、反车制动、时延补偿与液舱晃荡抑制',
    tier: 'core',
    semesterScope: 'one-semester-core',
    routeHref: '/simulations/lng',
    highlights: ['大惯性减速距离预测', '主机响应时延补偿', '薄膜液舱晃荡共振回避'],
    stages: [
      {
        stageId: 'lng-stage-1',
        title: '阶段一：推进因果链与大惯性减速辨识',
        description: '测量自由停车与大惯性时间常数，建立小信号局部推进-航速模型',
        stepRange: [1, 5],
        recommendedVolumes: ['vol-2'],
      },
      {
        stageId: 'lng-stage-2',
        title: '阶段二：制动靠泊对比与时延 PI 控制',
        description: '对比反车制动与平滑参考靠泊曲线，设计带执行器时延补偿的航速 PI',
        stepRange: [6, 11],
        recommendedVolumes: ['vol-3', 'vol-4'],
      },
      {
        stageId: 'lng-stage-3',
        title: '阶段三：不同填充率与液舱晃荡频域规避',
        description: '辨识半载工况下液货晃荡一阶固有频率并设计平滑转向斜坡',
        stepRange: [12, 15],
        recommendedVolumes: ['vol-3', 'vol-4'],
      },
      {
        stageId: 'lng-stage-4',
        title: '阶段四：横风风流靠泊干扰与盲测验收',
        description: '配置速度滤波与复合抗风流方案，完成未见装载率下的安全靠泊验证',
        stepRange: [16, 20],
        recommendedVolumes: ['vol-4'],
      },
    ],
  },
  {
    vesselKey: 'drilling',
    experimentId: 'exp-05-981-dp',
    title: '海洋石油 981 平台多通道动力定位（高阶拓展）',
    shortTitle: '981 动力定位',
    subtitle: '高阶拓展船 · 三自由度 MIMO 解耦、风前馈、低频滤波与推力分配',
    tier: 'extended',
    semesterScope: 'advanced-extension',
    routeHref: '/simulations/drilling',
    highlights: ['三通道 MIMO 状态耦合与解耦', '二阶慢漂波频分离滤波', '推力控制分配与推进器故障容错'],
    stages: [
      {
        stageId: 'drilling-stage-1',
        title: '阶段一：三自由度运动通道与组合激励辨识',
        description: '检验推进器力矩臂，利用正交组合激励辨识纵荡/横荡/首摇低频模型',
        stepRange: [1, 5],
        recommendedVolumes: ['vol-4', 'vol-5'],
      },
      {
        stageId: 'drilling-stage-2',
        title: '阶段二：MIMO 模型解耦与风前馈抵流',
        description: '整定三通道定位 PID，对比解耦收益，并用风前馈与积分抵御稳定海流',
        stepRange: [6, 9],
        recommendedVolumes: ['vol-4', 'vol-5'],
      },
      {
        stageId: 'drilling-stage-3',
        title: '阶段三：波频与二阶慢漂状态分离滤波',
        description: '区分一阶高频波浪晃动与二阶慢漂，防止推进器响应波频无效功耗',
        stepRange: [10, 12],
        recommendedVolumes: ['vol-5'],
      },
      {
        stageId: 'drilling-stage-4',
        title: '阶段四：控制分配、推进器故障与电力边界',
        description: '多推进器控制分配，应对单推进器失效重构、传感器缺测与电力上限约束',
        stepRange: [13, 20],
        recommendedVolumes: ['vol-5'],
      },
    ],
  },
  {
    vesselKey: 'icebreaker',
    experimentId: 'exp-06-xuelong2-ice',
    title: '雪龙 2 号双吊舱破冰与冰区非线性控制（高阶拓展）',
    shortTitle: '雪龙 2 号破冰船',
    subtitle: '高阶拓展船 · 开水/入冰模型失配、冰脊断裂载荷与工况调度',
    tier: 'extended',
    semesterScope: 'advanced-extension',
    routeHref: '/simulations/icebreaker',
    highlights: ['双吊舱伺服动态', '入冰接触非线性与模型失配', '冰厚/冰强双工况调度'],
    stages: [
      {
        stageId: 'icebreaker-stage-1',
        title: '阶段一：双吊舱伺服与开水局部模型控制',
        description: '标定双全回转吊舱伺服动态与开水航向闭环，比较低速操纵能力',
        stepRange: [1, 7],
        recommendedVolumes: ['vol-3', 'vol-4'],
      },
      {
        stageId: 'icebreaker-stage-2',
        title: '阶段二：入冰接触冲击与线性模型失配暴露',
        description: '追踪首次破冰接触瞬态峰谷与做功消耗，量化开水模型的冰区失配程度',
        stepRange: [8, 10],
        recommendedVolumes: ['vol-5'],
      },
      {
        stageId: 'icebreaker-stage-3',
        title: '阶段三：冰厚/冰强度敏感性与多工况调度',
        description: '辨识冰区等效局部阻尼模型，围绕不同冰厚与强度设计参数调度',
        stepRange: [11, 14],
        recommendedVolumes: ['vol-5'],
      },
      {
        stageId: 'icebreaker-stage-4',
        title: '阶段四：冰区复合策略与极端未见故障验证',
        description: '协同参考斜坡与冰区推力限幅策略，通过未见厚冰与执行器退化考验',
        stepRange: [15, 20],
        recommendedVolumes: ['vol-5'],
      },
    ],
  },
  {
    vesselKey: 'dredger',
    experimentId: 'exp-07-tianjing-dredging',
    title: '天鲸号绞吸挖泥船多工况切换控制（高阶拓展）',
    shortTitle: '天鲸号挖泥船',
    subtitle: '高阶拓展船 · 钢桩台车反力、土层切削阻力失配与断缆安全退出',
    tier: 'extended',
    semesterScope: 'advanced-extension',
    routeHref: '/simulations/dredger',
    highlights: ['钢桩反力与单侧绞车耦合', '泥沙硬岩土层切换控制', '波浪切厚保持与断缆保护'],
    stages: [
      {
        stageId: 'dredger-stage-1',
        title: '阶段一：钢桩定位锚泊与小横移局部模型',
        description: '识别绞车牵引与钢桩弹性反力链，辨识并反向验证横移速度局部模型',
        stepRange: [1, 6],
        recommendedVolumes: ['vol-2', 'vol-4'],
      },
      {
        stageId: 'dredger-stage-2',
        title: '阶段二：绞刀切削负载与土层模型失配',
        description: '对照空载、砂层与突发硬土层切削阻力的显著扰动及饱和受限能力',
        stepRange: [7, 12],
        recommendedVolumes: ['vol-4', 'vol-5'],
      },
      {
        stageId: 'dredger-stage-3',
        title: '阶段三：平滑换向、模式切换积分跟踪与抗浪',
        description: '消除绞吸换向过渡冲击，应对风流作业负载与波浪导致的切深波动',
        stepRange: [13, 16],
        recommendedVolumes: ['vol-5'],
      },
      {
        stageId: 'dredger-stage-4',
        title: '阶段四：滤波保持、断缆紧急退出与综合验收',
        description: '配置切厚保持滤波策略，并在极端断缆扰动下安全执行工程保护退出',
        stepRange: [17, 20],
        recommendedVolumes: ['vol-5'],
      },
    ],
  },
];

export function resolveVesselStepSkillUnits(vesselKey: VesselKey, sequence: number): string[] {
  if (vesselKey === 'destroyer') {
    if (sequence <= 2) return ['su-1-1-feedback-panorama', 'su-core-vessel-channel-id'];
    if (sequence <= 5) return ['su-2-2-time-domain-metrics', 'su-core-vessel-channel-id'];
    if (sequence <= 7) return ['su-core-operating-point-scheduling', 'su-5-1-linear-boundary-nonlinearities'];
    if (sequence === 8) return ['su-2-3-freq-bode-basics', 'su-2-4-freq-margins-entry'];
    if (sequence <= 10) return ['su-3-5-lhp-zero-pd-lead', 'su-3-6-pd-lead-compensation-design'];
    if (sequence <= 12) return ['su-3-7-pi-lag-compensation', 'su-4-3-composite-architecture-antiwindup'];
    if (sequence <= 15) return ['su-core-wave-filter-disturbance', 'su-2-3-filtering-tradeoff'];
    if (sequence <= 17) return ['su-4-4-multiobjective-pareto', 'su-4-5-constrained-optimization'];
    return ['su-4-7-discrete-implementation-validation', 'su-4-6-scenario-transfer-structure-encoding'];
  }
  if (vesselKey === 'cruise') {
    if (sequence <= 4) return ['su-2-2-time-domain-metrics', 'su-core-vessel-channel-id'];
    if (sequence <= 7) return ['su-2-3-freq-bode-basics', 'su-core-operating-point-scheduling'];
    if (sequence <= 10) return ['su-3-5-lhp-zero-pd-lead', 'su-4-3-composite-architecture-antiwindup'];
    if (sequence <= 13) return ['su-4-4-cross-scenario-objective-rewrite', 'su-4-3-two-dof-antiwindup-practice'];
    if (sequence <= 15) return ['su-core-wave-filter-disturbance', 'su-2-3-filtering-tradeoff'];
    return ['su-4-5-constrained-optimization', 'su-4-7-discrete-implementation-validation'];
  }
  if (vesselKey === 'container') {
    if (sequence <= 4) return ['su-2-1-laplace-blocks', 'su-core-vessel-channel-id'];
    if (sequence <= 6) return ['su-core-operating-point-scheduling', 'su-4-2-analytical-tuning-feedforward'];
    if (sequence <= 10) return ['su-3-7-pi-lag-compensation', 'su-core-operating-point-scheduling'];
    if (sequence <= 15) return ['su-4-4-multiobjective-pareto', 'su-core-wave-filter-disturbance'];
    return ['su-4-5-constrained-optimization', 'su-4-7-discrete-implementation-validation'];
  }
  if (vesselKey === 'lng') {
    if (sequence <= 5) return ['su-2-1-laplace-blocks', 'su-core-vessel-channel-id'];
    if (sequence <= 9) return ['su-4-1-engineering-specs-constraints', 'su-4-3-two-dof-antiwindup-practice'];
    if (sequence <= 11) return ['su-3-7-pi-lag-compensation', 'su-1-3-actuator-delay-preview'];
    if (sequence <= 15) return ['su-core-operating-point-scheduling', 'su-2-4-freq-margins-entry'];
    return ['su-core-wave-filter-disturbance', 'su-4-7-discrete-implementation-validation'];
  }
  if (vesselKey === 'drilling') {
    if (sequence <= 5) return ['su-core-vessel-channel-id', 'su-ext-state-space-mimo-dp'];
    if (sequence <= 9) return ['su-ext-state-space-mimo-dp', 'su-4-2-analytical-tuning-feedforward'];
    if (sequence <= 12) return ['su-core-wave-filter-disturbance', 'su-ext-state-space-mimo-dp'];
    return ['su-ext-state-space-mimo-dp', 'su-5-3-mass-autonomous-chain'];
  }
  if (vesselKey === 'icebreaker') {
    if (sequence <= 7) return ['su-core-vessel-channel-id', 'su-3-9-compensation-selection'];
    if (sequence <= 10) return ['su-5-1-linear-boundary-nonlinearities', 'su-ext-ice-switching-robustness'];
    if (sequence <= 14) return ['su-ext-ice-switching-robustness', 'su-core-operating-point-scheduling'];
    return ['su-ext-ice-switching-robustness', 'su-5-6-method-migration-matrix'];
  }
  // dredger
  if (sequence <= 6) return ['su-core-vessel-channel-id', 'su-2-1-block-mason'];
  if (sequence <= 12) return ['su-5-1-linear-boundary-nonlinearities', 'su-ext-ice-switching-robustness'];
  if (sequence <= 16) return ['su-4-3-two-dof-antiwindup-practice', 'su-core-wave-filter-disturbance'];
  return ['su-ext-ice-switching-robustness', 'su-5-6-method-migration-matrix'];
}
