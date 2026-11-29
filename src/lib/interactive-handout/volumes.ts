import type { HandoutBookVolumeEntry } from './types';

export interface HandoutLessonCatalogMeta {
  lessonId: string;
  routeSegment: string;
  volumeId: string;
  defaultTitle: string;
  keywords: string[];
}

export const HANDOUT_BOOK_VOLUMES: readonly HandoutBookVolumeEntry[] = [
  {
    volumeId: 'vol-1',
    volumeNumber: '卷一',
    title: '看见系统',
    subtitle: '物理直觉与全局地图',
    description:
      '用极简一/二/三阶真对象配合实时交互实验，在 5 讲内打通「反馈改写命运、极点即基因、参数推极点、时频双面与三域相变」。',
    lessonIds: ['1-1', '1-2', '1-3', '1-4', '1-5'],
  },
  {
    volumeId: 'vol-2',
    volumeNumber: '卷二',
    title: '定量标尺',
    subtitle: '四把精准工程量具',
    description:
      '交付拉氏建模、时域指标与 s 平面可行域、Bode 对数骨架、Nyquist 围线判据四套拿起来就能算、就能在实验台验证的定量工具。',
    lessonIds: ['2-1', '2-2', '2-3', '2-4'],
  },
  {
    volumeId: 'vol-3',
    volumeNumber: '卷三',
    title: '重塑骨架',
    subtitle: '稳定、动态与稳态的三大博弈',
    description:
      '不死背法则表，而是从相角与幅值条件长出根轨迹与频域互译规律，讲透极点定底线、零点掰走势、积分消静差。',
    lessonIds: ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9'],
  },
  {
    volumeId: 'vol-4',
    volumeNumber: '卷四',
    title: '总师设计',
    subtitle: '真实约束下的闭环工程决策',
    description:
      '直面舵角饱和、测量噪声与海况摄动，从需求翻译、经典整定、二自由度补偿走到多目标约束优化与驱逐舰闭环验收。',
    lessonIds: ['4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-7'],
  },
  {
    volumeId: 'vol-5',
    volumeNumber: '卷五',
    title: '走出温室',
    subtitle: '非线性边界与智能控制时代',
    description:
      '诚实剖开线性叠加原理在真实物理世界失效的现场，稳健衔接相平面/极限环、自主航行链路、MPC 滚动优化与安全外壳策略学习。',
    lessonIds: ['5-1', '5-2', '5-3', '5-4', '5-5', '5-6'],
  },
];

export const HANDOUT_LESSON_META: readonly HandoutLessonCatalogMeta[] = [
  { lessonId: '1-1', routeSegment: 'unit-1-1-see-the-full-picture', volumeId: 'vol-1', defaultTitle: '1-1：看见全貌——反馈思想与控制全景', keywords: ['反馈', 'Nomoto', '开环', '闭环', '三域', '自动舵'] },
  { lessonId: '1-2', routeSegment: 'unit-1-2-modeling-from-object-to-system', volumeId: 'vol-1', defaultTitle: '1-2：从物理对象到系统模型', keywords: ['微分方程', '传递函数', '方框图', '极点', '复平面'] },
  { lessonId: '1-3', routeSegment: 'unit-1-3-parameter-pole-migration', volumeId: 'vol-1', defaultTitle: '1-3：参数变化与极点迁移', keywords: ['增益', '极点迁移', '根轨迹', '虚拟弹簧', '阻尼', '会合点', '舵机滞后'] },
  { lessonId: '1-4', routeSegment: 'unit-1-4-time-frequency-views', volumeId: 'vol-1', defaultTitle: '1-4：时域与频域——同一系统的双重视角', keywords: ['时域', '频域', 'Bode', '正弦响应', '谐振'] },
  { lessonId: '1-5', routeSegment: 'unit-1-5-three-domain-gain-sweep', volumeId: 'vol-1', defaultTitle: '1-5：三域增益扫频初体验', keywords: ['三域联动', '临界失稳', 'K=42', '相角裕度'] },
  { lessonId: '2-1', routeSegment: 'unit-2-1-modeling-language', volumeId: 'vol-2', defaultTitle: '2-1：系统建模语言与典型环节', keywords: ['拉氏变换', '典型环节', '梅森公式', '信号流图'] },
  { lessonId: '2-2', routeSegment: 'unit-2-2-time-domain-response', volumeId: 'vol-2', defaultTitle: '2-2：时域响应基础与动态性能指标', keywords: ['阶跃响应', '超调量', 'Mp', '调节时间', 'ts', '阻尼比', '可行域'] },
  { lessonId: '2-3', routeSegment: 'unit-2-3-frequency-response-bode-intro', volumeId: 'vol-2', defaultTitle: '2-3：频率特性与 Bode 图入门', keywords: ['Bode', '对数幅频', '相频特性', '转折频率'] },
  { lessonId: '2-4', routeSegment: 'unit-2-4-nyquist-margin-entry', volumeId: 'vol-2', defaultTitle: '2-4：Nyquist 轨迹与稳定裕度', keywords: ['Nyquist', '奈奎斯特', '相角裕度', '幅值裕度', '稳定判据'] },
  { lessonId: '3-1', routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics', volumeId: 'vol-3', defaultTitle: '3-1：纯极点高阶系统的稳定与主导近似', keywords: ['主导极点', '偶极子', '高阶系统', '模态衰减'] },
  { lessonId: '3-2', routeSegment: 'unit-3-2-routh-stability-boundary', volumeId: 'vol-3', defaultTitle: '3-2：劳斯稳定判据与稳定边界', keywords: ['劳斯表', 'Routh', '特征方程', '临界增益', '全零行'] },
  { lessonId: '3-3', routeSegment: 'unit-3-3-root-locus-rules', volumeId: 'vol-3', defaultTitle: '3-3：根轨迹的九项绘制法则', keywords: ['根轨迹', '相角条件', '幅值条件', '渐近线', '分离点', '出射角'] },
  { lessonId: '3-4', routeSegment: 'unit-3-4-root-locus-reading-validation', volumeId: 'vol-3', defaultTitle: '3-4：从画根轨迹到读懂工程决策', keywords: ['根轨迹阅读', '工作点', '稳定窗口', '性能窗口'] },
  { lessonId: '3-5', routeSegment: 'unit-3-5-zero-dynamic-improvement', volumeId: 'vol-3', defaultTitle: '3-5：零点如何重塑动态轨迹', keywords: ['左半零点', '右半零点', '非最小相位', '相角超前'] },
  { lessonId: '3-6', routeSegment: 'unit-3-6-zero-design-workshop', volumeId: 'vol-3', defaultTitle: '3-6：零点设计工作坊——PD 与超前校正', keywords: ['PD控制', '超前校正', '测速反馈', '微分作用'] },
  { lessonId: '3-7', routeSegment: 'unit-3-7-steady-error-low-frequency-compensation', volumeId: 'vol-3', defaultTitle: '3-7：稳态误差与低频补偿', keywords: ['稳态误差', '系统型别', '终值定理', 'PI控制', '滞后校正'] },
  { lessonId: '3-8', routeSegment: 'unit-3-8-frequency-domain-translation-judgment', volumeId: 'vol-3', defaultTitle: '3-8：频域指纹互译与三频段判断', keywords: ['三频段', 'Bode判稳', '截止频率', '高频抗噪'] },
  { lessonId: '3-9', routeSegment: 'unit-3-9-cross-domain-mapping-lab', volumeId: 'vol-3', defaultTitle: '3-9：同船综合——稳定、动态与稳态跨域映射', keywords: ['PID', '超前滞后', '同船对照', '跨域综合'] },
  { lessonId: '4-1', routeSegment: 'unit-4-1-design-task-expression', volumeId: 'vol-4', defaultTitle: '4-1：工程设计任务与约束表达', keywords: ['硬约束', '软目标', '可行域', '满意域'] },
  { lessonId: '4-2', routeSegment: 'unit-4-2-controller-selection-first-start', volumeId: 'vol-4', defaultTitle: '4-2：控制器结构选型与首轮整定', keywords: ['Ziegler-Nichols', 'IMC', 'PID选型', '整定'] },
  { lessonId: '4-3', routeSegment: 'unit-4-3-initial-scheme-practice-first-validation', volumeId: 'vol-4', defaultTitle: '4-3：从单回路到经典复合控制', keywords: ['前馈控制', '二自由度', '微分滤波', '抗积分饱和', 'Anti-windup'] },
  { lessonId: '4-4', routeSegment: 'unit-4-4-fixed-structure-optimization-modeling', volumeId: 'vol-4', defaultTitle: '4-4：固定结构参数优化与 Pareto 前沿', keywords: ['ITAE', '代价函数', '多目标优化', 'Pareto前沿'] },
  { lessonId: '4-5', routeSegment: 'unit-4-5-constraint-aware-parameter-optimization', volumeId: 'vol-4', defaultTitle: '4-5：带硬约束的参数优化与边界辨析', keywords: ['硬约束优化', '舵角饱和', '稳定裕度约束'] },
  { lessonId: '4-6', routeSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding', volumeId: 'vol-4', defaultTitle: '4-6：认清固定结构的天花板与升维重构', keywords: ['结构天花板', '不可行边界', '跨结构升级'] },
  { lessonId: '4-7', routeSegment: 'unit-4-7-destroyer-hifi-design-closure', volumeId: 'vol-4', defaultTitle: '4-7：驱逐舰高保真模型辨识与闭环验收', keywords: ['模型辨识', '鲁棒性', '海况摄动', '驱逐舰验收'] },
  { lessonId: '5-1', routeSegment: 'unit-5-1-linear-backbone-boundaries', volumeId: 'vol-5', defaultTitle: '5-1：经典线性理论何时失效', keywords: ['叠加原理', '执行器饱和', '死区', '滞回间隙'] },
  { lessonId: '5-2', routeSegment: 'unit-5-2-nonlinear-analysis-entry', volumeId: 'vol-5', defaultTitle: '5-2：非线性系统分析三把钥匙', keywords: ['雅可比线性化', '相平面', '描述函数', '极限环'] },
  { lessonId: '5-3', routeSegment: 'unit-5-3-mass-coordination-chain', volumeId: 'vol-5', defaultTitle: '5-3：MASS 自主航行全链路协同控制', keywords: ['MASS', '自主船舶', '感知决策控制', '分层链路'] },
  { lessonId: '5-4', routeSegment: 'unit-5-4-data-driven-mpc-transition', volumeId: 'vol-5', defaultTitle: '5-4：模型预测控制（MPC）与数据驱动闭环', keywords: ['MPC', '滚动优化', '时变漂移', '数据驱动'] },
  { lessonId: '5-5', routeSegment: 'unit-5-5-policy-learning-entry-risk', volumeId: 'vol-5', defaultTitle: '5-5：策略学习准入风险与安全外壳', keywords: ['强化学习', 'RL', 'Safety Shield', '安全外壳'] },
  { lessonId: '5-6', routeSegment: 'unit-5-6-method-comparison-cold-chain', volumeId: 'vol-5', defaultTitle: '5-6：冷链温控竞技场——跨界方法总比较', keywords: ['冷链温控', '方法对比', 'PI/PID', 'MPC', 'RL'] },
];

export function getHandoutLessonMeta(lessonId: string): HandoutLessonCatalogMeta | null {
  return HANDOUT_LESSON_META.find((item) => item.lessonId === lessonId) ?? null;
}

export function getHandoutVolumeMeta(volumeId: string): HandoutBookVolumeEntry | null {
  return HANDOUT_BOOK_VOLUMES.find((v) => v.volumeId === volumeId) ?? null;
}
