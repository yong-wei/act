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
      '用极简一/二/三阶真对象配合实时交互实验，在 3 讲内打通「反馈改写命运、稳快准三域联动直觉与系统职能构成及工程伦理」。',
    lessonIds: ['1-1', '1-2', '1-3'],
  },
  {
    volumeId: 'vol-2',
    volumeNumber: '卷二',
    title: '数学模型与三域入口',
    subtitle: '模型等价性与定量基础',
    description:
      '从零初始条件 LTI 卷积等价基础与不稳定零极点对消警示出发，掌握拉氏建模、典型环节与结构图、一二阶时域响应、渐近稳定前提下的频率特性，以及典型环节 Bode 图骨架与基础裕度入口。',
    lessonIds: ['2-1', '2-2', '2-3', '2-4', '2-5'],
  },
  {
    volumeId: 'vol-3',
    volumeNumber: '卷三',
    title: '重塑骨架',
    subtitle: '稳定、动态与稳态的三大博弈',
    description:
      '不死背法则表，而是从相角与幅值条件长出根轨迹与频域互译规律，讲透极点定底线、零点掰走势、积分消静差。',
    lessonIds: ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9', '3-10'],
  },
  {
    volumeId: 'vol-4',
    volumeNumber: '卷四',
    title: '总师设计',
    subtitle: '真实约束下的闭环工程决策',
    description:
      '直面舵角饱和、测量噪声与海况摄动，从需求翻译、经典整定、二自由度补偿、虚实残差归因走到多目标约束优化、AI 反例排查与安全裁决。',
    lessonIds: ['4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-7', '4-8', '4-9'],
  },
  {
    volumeId: 'vol-5',
    volumeNumber: '卷五',
    title: '走出温室',
    subtitle: '非线性边界与智能控制时代',
    description:
      '诚实剖开线性叠加原理在真实物理世界失效的现场，稳健衔接相平面/描述函数非线性入口、MASS 分层链路与 MPC/RL 进入条件，完成同工况约束冲突安全决策（考核 7）。',
    lessonIds: ['5-1', '5-2', '5-3', '5-4'],
  },
  {
    volumeId: 'vol-6',
    volumeNumber: '卷六',
    title: '课程知识图谱全局收束',
    subtitle: '284 知识点贯通与闭卷综合自诊',
    description:
      '依托 284 项无环课程知识图谱与“五扇枢纽门”，打通期末闭卷基础计算、跨域机理与约束设计三大核心能力与十大止损自检清单，并明确衔接数字控制与状态空间高阶拓展出口。',
    lessonIds: ['6-1'],
  },
  {
    volumeId: 'vol-ext',
    volumeNumber: '高阶拓展',
    title: '数学证明与高阶专题',
    subtitle: '线上拓展微课与前沿衔接',
    description:
      '面向希望夯实严格数学根基或向现代数字与智能控制拓展的学习者，提供卷积等价、时频互推、留数与辐角原理证明、结构编码边界、离散 z 变换与状态空间能控能观深度专题。',
    lessonIds: ['ext-2-1', 'ext-2-4', 'ext-3-6', 'ext-4-6', 'ext-5-3', 'ext-6-1'],
  },
];

export const HANDOUT_LESSON_META: readonly HandoutLessonCatalogMeta[] = [
  { lessonId: '1-1', routeSegment: 'unit-1-1-see-the-full-picture', volumeId: 'vol-1', defaultTitle: '1-1：自动控制的基本概念与调节机制', keywords: ['自动控制', '开环控制', '负反馈', '正反馈', '前馈控制', '复合控制', '反馈增益'] },
  { lessonId: '1-2', routeSegment: 'unit-1-2-modeling-from-object-to-system', volumeId: 'vol-1', defaultTitle: '1-2：稳快准要求、多域联动直觉与控制工程主线', keywords: ['稳快准', '工程迭代流程', '三域联动', '极点', '滞后安全余量'] },
  { lessonId: '1-3', routeSegment: 'unit-1-3-parameter-pole-migration', volumeId: 'vol-1', defaultTitle: '1-3：系统的典型组成、多维分类、学科演进与工程伦理', keywords: ['五大职能元件', '功能方框图', '非共位安装', '多维分类', '钱学森工程控制论', '安全优先伦理'] },
  { lessonId: '2-1', routeSegment: 'unit-2-1-modeling-language', volumeId: 'vol-2', defaultTitle: '2-1：LTI 模型等价基础、拉氏变换与传递函数', keywords: ['物理机理建模', '小偏差线性化', '拉普拉斯变换', 'LTI卷积等价', '传递函数', '不稳定零极点对消'] },
  { lessonId: 'ext-2-1', routeSegment: 'ext-2-1-lti-convolution-equivalence', volumeId: 'vol-ext', defaultTitle: 'ext-2-1：[高阶拓展] LTI 系统卷积积分与脉冲响应等价严格证明', keywords: ['LTI系统', '单位脉冲响应', '卷积积分', '卷积定理', '零初始条件'] },
  { lessonId: '2-2', routeSegment: 'unit-2-2-time-domain-response', volumeId: 'vol-2', defaultTitle: '2-2：典型动态环节、方框图等效与信号流图补充', keywords: ['典型动态环节', '方框图等效变换', '信号流图', '梅森公式'] },
  { lessonId: '2-3', routeSegment: 'unit-2-3-frequency-response-bode-intro', volumeId: 'vol-2', defaultTitle: '2-3：典型输入、一阶 3T 与二阶时域响应基准', keywords: ['典型测试信号', '一阶惯性', '3T估算', '二阶阶跃响应', '阻尼比', '动态性能指标'] },
  { lessonId: '2-4', routeSegment: 'unit-2-4-nyquist-margin-entry', volumeId: 'vol-2', defaultTitle: '2-4：频率特性入口、时频因果与渐近稳定前提辨析', keywords: ['频率特性', '时频因果', '渐近稳定前提', '积分环节解析取值'] },
  { lessonId: 'ext-2-4', routeSegment: 'ext-2-4-freq-step-equivalence', volumeId: 'vol-ext', defaultTitle: 'ext-2-4：[高阶拓展] 频响与阶跃响应互推严格证明', keywords: ['因果偶奇延拓', '分部积分无微分', 'Fubini定理', 'Floyd梯形逼近', '直通分离'] },
  { lessonId: '2-5', routeSegment: 'unit-2-5-bode-identification-and-margin', volumeId: 'vol-2', defaultTitle: '2-5：典型环节 Bode 骨架、反识别与基础裕度识读', keywords: ['Bode图', 'Nichols图', '最小相位', '渐近线绘制', '幅频反识别', '正弦扫频'] },
  { lessonId: '3-1', routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics', volumeId: 'vol-3', defaultTitle: '3-1：有限阶劳斯—赫尔维茨稳定判据与参数稳定域', keywords: ['劳斯表', '赫尔维茨判据', '有限阶前提', '参数稳定域', '虚轴左移'] },
  { lessonId: '3-2', routeSegment: 'unit-3-2-routh-stability-boundary', volumeId: 'vol-3', defaultTitle: '3-2：根轨迹相角条件、八大绘制法则与广义拓展', keywords: ['根轨迹', '相角条件', '模值条件', '渐近线', '分离点', '广义根轨迹', '零度根轨迹', '纯滞后'] },
  { lessonId: '3-3', routeSegment: 'unit-3-3-root-locus-rules', volumeId: 'vol-3', defaultTitle: '3-3：闭环零极点效应、主导极点近似与失效反例三步闭环', keywords: ['闭环零点', '非最小相位', '逆响应', '偶极子', '主导极点', '稳态增益保持', '可行域映射'] },
  { lessonId: '3-4', routeSegment: 'unit-3-4-root-locus-reading-validation', volumeId: 'vol-3', defaultTitle: '3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界', keywords: ['根灵敏度', '附加零极点', '误差PD', '测速局部负反馈', 'Car Lab', '等阻尼线', '条件稳定', '近原点偶极子'] },
  { lessonId: '3-5', routeSegment: 'unit-3-5-zero-dynamic-improvement', volumeId: 'vol-3', defaultTitle: '3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析', keywords: ['灵敏度函数', '互补灵敏度', '系统型别', '静态误差系数', '动态误差系数', '扰动位置效应', '串级控制', 'PI与滞后补偿'] },
  { lessonId: '3-6', routeSegment: 'unit-3-6-zero-design-workshop', volumeId: 'vol-3', defaultTitle: '3-6：奈奎斯特稳定判据、补弧规则、频域双裕度与纯滞后边界', keywords: ['奈奎斯特稳定判据', '虚轴极点补弧', '正负穿越', '相角裕度', '幅值裕度', '纯滞后临界时滞', 'Bode判稳'] },
  { lessonId: 'ext-3-6', routeSegment: 'ext-3-6-nyquist-cauchy-mathematical-foundation', volumeId: 'vol-ext', defaultTitle: 'ext-3-6：[高阶拓展] 奈奎斯特判据的复变证明、边界围线绕行与超越推广', keywords: ['辐角原理', '留数证明', '大圆弧极限', '微小半圆绕行', '纯滞后超越系统', '高频根链'] },
  { lessonId: '3-7', routeSegment: 'unit-3-7-steady-error-low-frequency-compensation', volumeId: 'vol-3', defaultTitle: '3-7：实验——高阶参数稳定域、纯时延边界与考核 3', keywords: ['二维参数稳定域', '虚轴左移相对稳定', '纯滞后临界时滞', '一阶Pade误判', '考核3'] },
  { lessonId: '3-8', routeSegment: 'unit-3-8-frequency-domain-translation-judgment', volumeId: 'vol-3', defaultTitle: '3-8：实验——根轨迹验证与主导极点近似边界', keywords: ['根轨迹验证', '主导极点近似', '非连通窗口', '近邻零点', '偶极子', '时间尺度比'] },
  { lessonId: '3-9', routeSegment: 'unit-3-9-cross-domain-mapping-lab', volumeId: 'vol-3', defaultTitle: '3-9：实验——零点改善、局部负反馈与 Car Lab 平衡内环挑战', keywords: ['误差PD', '测速局部负反馈', '串联超前', 'RHP零点逆响应', 'Car Lab平衡内环', 'Nyquist包围'] },
  { lessonId: '3-10', routeSegment: 'unit-3-10-three-domain-synthesis-and-co2', volumeId: 'vol-3', defaultTitle: '3-10：综合实验——闭环频域指标、三频段塑造与三域映射收束', keywords: ['闭环谐振峰值Mr', '闭环带宽wb', '开环三频段塑造', '结构弹性模态权衡', '三域表征映射选型', 'CO2扰动复算'] },
  { lessonId: '4-1', routeSegment: 'unit-4-1-design-task-expression', volumeId: 'vol-4', defaultTitle: '4-1：工程设计任务与约束表达——积分准则、物理限幅与二自由度架构', keywords: ['误差积分准则', 'ITAE原型', '工程任务分类卡', '执行器峰值平方律', '二自由度预滤波', '连续无差拍'] },
  { lessonId: '4-2', routeSegment: 'unit-4-2-controller-selection-first-start', volumeId: 'vol-4', defaultTitle: '4-2：灵敏度守恒极限、水床效应与频域回路成形设计', keywords: ['四灵敏度矩阵', 'Bode灵敏度积分', '水床效应', 'RHP零极点夹逼', '三频段回路成形', '最大灵敏度Ms'] },
  { lessonId: '4-3', routeSegment: 'unit-4-3-initial-scheme-practice-first-validation', volumeId: 'vol-4', defaultTitle: '4-3：控制架构选型——前馈复合控制、模型失配边界与局部反馈去敏', keywords: ['前馈复合控制', '全补偿不变性', '模型失配敏感度', '二自由度', '串级控制', '局部反馈去敏'] },
  { lessonId: '4-4', routeSegment: 'unit-4-4-fixed-structure-optimization-modeling', volumeId: 'vol-4', defaultTitle: '4-4：经典串联校正设计——校正网络机理、Bode 频域整形、期望特性与根轨迹配置', keywords: ['超前校正', '滞后校正', '滞后-超前', '期望对数特性', '典型I型', '典型II型', '角亏平分线', '滞后偶极子', '陷波器'] },
  { lessonId: '4-5', routeSegment: 'unit-4-5-constraint-aware-parameter-optimization', volumeId: 'vol-4', defaultTitle: '4-5：实用 PID 控制、经典整定、工程失配边界与选型决策', keywords: ['PI/PD/PID规律', '不完全微分', '微分先行', '遇限停积前导', 'Z-N整定', '频域PID', '参数漂移', '寄生滞后', '经典选型矩阵'] },
  { lessonId: '4-6', routeSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding', volumeId: 'vol-4', defaultTitle: '4-6：前沿工程设计范式——多目标约束权衡、多工况热启动寻优与 AI 合规复核', keywords: ['Pareto前沿', '多工况鲁棒筛选', 'SLSQP热启动', '非凸参数寻优', 'AI五要素提示', 'AI合规闸门', '高频CS'] },
  { lessonId: 'ext-4-6', routeSegment: 'ext-4-6-structural-boundaries-and-search', volumeId: 'vol-ext', defaultTitle: 'ext-4-6：[高阶拓展] 场景迁移下固定结构性能边界与控制器结构寻优', keywords: ['二自由度预滤波', '斜坡超调极限', '柔性模态陷波', '可行空集证明', '增益调度', '前馈失配兜底'] },
  { lessonId: '4-7', routeSegment: 'unit-4-7-destroyer-hifi-design-closure', volumeId: 'vol-4', defaultTitle: '4-7：一体化实践——手算初设锁定、AI 对比基准与双路实操（考核 5）', keywords: ['考核5', '手写锁定', '邮轮超前基准', 'Car Lab平衡内环', '2p工程判据', 'AI对比基准'] },
  { lessonId: '4-8', routeSegment: 'unit-4-8-car-lab-residual-and-ai-diagnosis', volumeId: 'vol-4', defaultTitle: '4-8：一体化实践——Car Lab 虚实偏差归因与 AI 协同诊断实战', keywords: ['虚实残差', '蓝牙遥测', '延时容限', '带宽陷阱', '寄生惯性', 'AI反例诊断'] },
  { lessonId: '4-9', routeSegment: 'unit-4-9-multiobjective-optimization-and-safety', volumeId: 'vol-4', defaultTitle: '4-9：一体化实践——约束多目标寻优、AI 交叉验证与工程安全裁决（考核 6）', keywords: ['考核6', 'Pareto前沿', '光滑变化率', 'AI三步排雷', '安全裁决单'] },
  { lessonId: '5-1', routeSegment: 'unit-5-1-linear-backbone-boundaries', volumeId: 'vol-5', defaultTitle: '5-1：线性主干的工程边界——典型非线性特征与执行器抗饱和设计', keywords: ['叠加失效', '饱和降增益', '死区爬行', '齿隙迟滞', '继电开关', '积分饱和Windup', '条件遇限停积', '差值回算'] },
  { lessonId: '5-2', routeSegment: 'unit-5-2-nonlinear-analysis-entry', volumeId: 'vol-5', defaultTitle: '5-2：非线性分析最小入口——相平面、描述函数、绝对稳定性与仿真核验', keywords: ['相平面', '孤立奇点', '描述函数', '极限环', '圆判据', '波波夫判据', '变阻尼切换'] },
  { lessonId: '5-3', routeSegment: 'unit-5-3-mass-coordination-chain', volumeId: 'vol-5', defaultTitle: '5-3：从单回路到深远海自主控制路线迁移——MASS 分层链路与 MPC / 数据驱动 / RL 进入条件', keywords: ['MASS', '海上自主水面船舶', 'MPC', '数据驱动控制', '强化学习进入条件', '动力定位', '舵机抗饱和'] },
  { lessonId: 'ext-5-3', routeSegment: 'ext-5-3-computer-digital-control-pipeline', volumeId: 'vol-ext', defaultTitle: 'ext-5-3：[高阶拓展] 计算机数字控制全链路——采样离散化、z 域判稳、最少拍与抗浪/精密定位工程综合', keywords: ['香农采样定理', 'z变换', '零阶保持器', '朱利判据', '最少拍无波纹', '定点量化极限环', '减摇鳍w域'] },
  { lessonId: '5-4', routeSegment: 'unit-5-4-data-driven-mpc-transition', volumeId: 'vol-5', defaultTitle: '5-4：一体化实践——真实约束冲突下的路线比较、失效辨识与安全决策（考核 7）', keywords: ['考核7', '单变量消融', '硬约束MPC', '规则护航MLP', 'OOD风险', '安全优先决策'] },
  { lessonId: '6-1', routeSegment: 'unit-6-1-course-kg-capstone-and-self-check', volumeId: 'vol-6', defaultTitle: '6-1：课程知识图谱全局收束、跨域机理贯通与闭卷综合自诊', keywords: ['284知识点图谱', '五扇枢纽门', '35/35/30配比', '十大止损自检', '闭卷综合收束'] },
  { lessonId: 'ext-6-1', routeSegment: 'ext-6-1-modern-state-space-control', volumeId: 'vol-ext', defaultTitle: 'ext-6-1：[高阶拓展] 现代状态空间控制全谱——能控能观、李雅普诺夫稳定、极点配置、观测分离与 LQR/LQG/LTR 最优设计', keywords: ['能控能观', '卡尔曼分解', '李雅普诺夫判据', '阿克曼公式', '龙伯格观测器', '分离原理', 'LQR/ARE', '卡尔曼返回差圆盘', 'LQG/LTR'] },
];

export function getHandoutLessonMeta(lessonId: string): HandoutLessonCatalogMeta | null {
  return HANDOUT_LESSON_META.find((item) => item.lessonId === lessonId) ?? null;
}

export function getHandoutVolumeMeta(volumeId: string): HandoutBookVolumeEntry | null {
  return HANDOUT_BOOK_VOLUMES.find((v) => v.volumeId === volumeId) ?? null;
}

export function stripLessonUnitPrefix(title: string, unitOrLessonId?: string): string {
  const trimmed = title.trim();
  if (!trimmed) return '';

  if (unitOrLessonId?.trim()) {
    const escapedId = unitOrLessonId.trim().replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const exactPrefixRe = new RegExp(`^(?:单元\\s*)?${escapedId}(?:\\s*[：:|｜·]\\s*|\\s+)`, 'iu');
    if (exactPrefixRe.test(trimmed)) {
      return trimmed.replace(exactPrefixRe, '').trim();
    }
  }

  return trimmed.replace(/^(?:单元\s*)?(?:ext-\d+-\d+|\d+-\d+)(?:\s*[：:|｜·]\s*|\s+)/iu, '').trim();
}
