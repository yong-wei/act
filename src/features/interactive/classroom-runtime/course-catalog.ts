export interface Classroom2CourseMeta {
  lessonId: string;
  routeSegment: string;
  presetKey: string;
  subtitle: string;
}

/**
 * Authoritative registry of interactive courses migrated to Classroom 2.0
 * (16:9 single-screen stage, dual light/dark themes, beat spotlight choreography,
 * native animated SVG diagrams, Rust/WASM labs, dual-screen presenter console,
 * and full step-aware Konling context).
 *
 * Courses are added here sequentially ONLY after migration AND step-by-step browser verification.
 */
export const CLASSROOM_2_COURSES: Record<string, Classroom2CourseMeta> = {
  'unit-1-1-see-the-full-picture': {
    lessonId: '1-1',
    routeSegment: 'unit-1-1-see-the-full-picture',
    presetKey: 'unit-1-1-see-the-full-picture-v1',
    subtitle: '用同一艘航向自驾船贯穿建模、时域、根轨迹、频域与校正，90 分钟俯瞰自动控制原理全貌。',
  },
  'unit-1-2-modeling-from-object-to-system': {
    lessonId: '1-2',
    routeSegment: 'unit-1-2-modeling-from-object-to-system',
    presetKey: 'unit-1-2-modeling-from-object-to-system-v1',
    subtitle: '打通“真实对象 → 微分方程 → 传递函数 → 方框图/信号流图 → 复平面极点行为地图”完整判断链。',
  },
  'unit-1-3-parameter-pole-migration': {
    lessonId: '1-3',
    routeSegment: 'unit-1-3-parameter-pole-migration',
    presetKey: 'unit-1-3-parameter-pole-migration-v1',
    subtitle: '追踪比例增益 K 推动闭环极点沿实轴相向、会合与垂直分离的全过程，直观建立根轨迹雏形。',
  },
  'unit-1-4-time-frequency-views': {
    lessonId: '1-4',
    routeSegment: 'unit-1-4-time-frequency-views',
    presetKey: 'unit-1-4-time-frequency-views-v1',
    subtitle: '打通“时域看过程、频域看节律”，建立先标传递通道、双图同源互译与四图联读的严谨工程视角。',
  },
  'unit-1-5-three-domain-gain-sweep': {
    lessonId: '1-5',
    routeSegment: 'unit-1-5-three-domain-gain-sweep',
    presetKey: 'unit-1-5-three-domain-gain-sweep-v1',
    subtitle: '将三阶船舶对象的比例增益 K 一路扫过临界失稳红线 K=42，亲历复平面、时域与频域三域同步相变。',
  },
  'unit-2-1-modeling-language': {
    lessonId: '2-1',
    routeSegment: 'unit-2-1-modeling-language',
    presetKey: 'unit-2-1-modeling-language-v1',
    subtitle: '系统建立拉氏变换、零初值传递函数、典型环节库、方框图化简与信号流图梅森公式的完整建模语言。',
  },
  'unit-2-2-time-domain-response': {
    lessonId: '2-2',
    routeSegment: 'unit-2-2-time-domain-response',
    presetKey: 'unit-2-2-time-domain-response-v1',
    subtitle: '亲手拖拽 s 平面极点、探索一/二阶响应规律与四大动态性能指标，打通正向计算与可行域反向设计。',
  },
  'unit-2-3-frequency-response-bode-intro': {
    lessonId: '2-3',
    routeSegment: 'unit-2-3-frequency-response-bode-intro',
    presetKey: 'unit-2-3-frequency-response-bode-intro-v1',
    subtitle: '从方波谐波与正弦稳态出发，推导频率特性 G(jω)，掌握典型环节 Bode 对数坐标骨架手绘与多频重塑分析。',
  },
  'unit-2-4-nyquist-margin-entry': {
    lessonId: '2-4',
    routeSegment: 'unit-2-4-nyquist-margin-entry',
    presetKey: 'unit-2-4-nyquist-margin-entry-v1',
    subtitle: '将 Bode 曲线收束为复平面 Nyquist 轨迹，掌握四步读图法、五大频域指标与基础反向识别。',
  },
  'unit-3-1-pure-pole-stability-and-dynamics': {
    lessonId: '3-1',
    routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
    presetKey: 'unit-3-1-pure-pole-stability-and-dynamics-v1',
    subtitle: '从纯极点出发打通高阶系统稳定底线、模态叠加与主导极点双域近似，看清高阶系统为何能用低阶模型理解。',
  },
  'unit-3-2-routh-stability-boundary': {
    lessonId: '3-2',
    routeSegment: 'unit-3-2-routh-stability-boundary',
    presetKey: 'unit-3-2-routh-stability-boundary-v1',
    subtitle: '掌握无需手解高阶方程的劳斯稳定判据：普通劳斯表、带参数稳定区间、首位为零与全零行特殊处理及变量平移。',
  },
  'unit-3-3-root-locus-rules': {
    lessonId: '3-3',
    routeSegment: 'unit-3-3-root-locus-rules',
    presetKey: 'unit-3-3-root-locus-rules-v1',
    subtitle: '从相角条件与幅值条件出发，完整推演九项根轨迹绘制法则（骨架、分离点、虚轴交点、出射角与根之和）。',
  },
  'unit-3-4-root-locus-reading-validation': {
    lessonId: '3-4',
    routeSegment: 'unit-3-4-root-locus-reading-validation',
    presetKey: 'unit-3-4-root-locus-reading-validation-v1',
    subtitle: '从画根轨迹升级到读根轨迹工程决策：区分“稳定窗口”与“可接受性能窗口”，量化分离点、工作点与工程后果。',
  },
  'unit-3-5-zero-dynamic-improvement': {
    lessonId: '3-5',
    routeSegment: 'unit-3-5-zero-dynamic-improvement',
    presetKey: 'unit-3-5-zero-dynamic-improvement-v1',
    subtitle: '揭示引入左半平面零点如何向左弯曲根轨迹、提供相角超前并显著改善系统动态响应，同时辨析右半平面零点陷阱。',
  },
  'unit-3-6-zero-design-workshop': {
    lessonId: '3-6',
    routeSegment: 'unit-3-6-zero-design-workshop',
    presetKey: 'unit-3-6-zero-design-workshop-v1',
    subtitle: '在零点设计工作坊中打通 PD 时域设计、测速反馈对比、超前频域校正与右半平面零点边界选择。',
  },
  'unit-3-7-steady-error-low-frequency-compensation': {
    lessonId: '3-7',
    routeSegment: 'unit-3-7-steady-error-low-frequency-compensation',
    presetKey: 'unit-3-7-steady-error-low-frequency-compensation-v1',
    subtitle: '系统阐明系统型别、静态误差系数与终值定理，对比 PI 积分升型与滞后校正低频增益抬升的稳态改善机理。',
  },
  'unit-3-8-frequency-domain-translation-judgment': {
    lessonId: '3-8',
    routeSegment: 'unit-3-8-frequency-domain-translation-judgment',
    presetKey: 'unit-3-8-frequency-domain-translation-judgment-v1',
    subtitle: '将增益、左半零点、积分极点与右半零点统一翻译为频域指纹，贯通 Nyquist 判稳、Bode 判稳与三频段综合设计语言。',
  },
  'unit-3-9-cross-domain-mapping-lab': {
    lessonId: '3-9',
    routeSegment: 'unit-3-9-cross-domain-mapping-lab',
    presetKey: 'unit-3-9-cross-domain-mapping-lab-v1',
    subtitle: '在同一艘航向自驾船上并排对比基准纯 P、超前校正、积分补偿与滞后校正，打通稳定—动态—稳态跨域综合映射。',
  },
  'unit-4-1-design-task-expression': {
    lessonId: '4-1',
    routeSegment: 'unit-4-1-design-task-expression',
    presetKey: 'unit-4-1-design-task-expression-v1',
    subtitle: '从分析转向综合设计的第一步：将工程需求翻译为硬约束、软目标与观察指标，区分可行域、满意域与最优域。',
  },
  'unit-4-2-controller-selection-first-start': {
    lessonId: '4-2',
    routeSegment: 'unit-4-2-controller-selection-first-start',
    presetKey: 'unit-4-2-controller-selection-first-start-v1',
    subtitle: '建立控制器结构选型原理与首轮整定方法：对照 P/PI/PD/PID、超前/滞后及 ZN/频域/IMC 整定步骤。',
  },
  'unit-4-3-initial-scheme-practice-first-validation': {
    lessonId: '4-3',
    routeSegment: 'unit-4-3-initial-scheme-practice-first-validation',
    presetKey: 'unit-4-3-initial-scheme-practice-first-validation-v1',
    subtitle: '将单回路初选方案升级为工程可落地的经典复合控制：扰动前馈、参考前馈、微分滤波、二自由度与抗积分饱和。',
  },
  'unit-4-4-fixed-structure-optimization-modeling': {
    lessonId: '4-4',
    routeSegment: 'unit-4-4-fixed-structure-optimization-modeling',
    presetKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
    subtitle: '将手工试凑升级为固定结构参数优化：构建归一化多目标代价函数、理解梯度搜索与 Pareto 非支配前沿。',
  },
  'unit-4-5-constraint-aware-parameter-optimization': {
    lessonId: '4-5',
    routeSegment: 'unit-4-5-constraint-aware-parameter-optimization',
    presetKey: 'unit-4-5-constraint-aware-parameter-optimization-v1',
    subtitle: '将硬约束显式引入参数优化：翻译稳定裕度、舵角饱和与速率边界为数学不等式，对比无约束假优解与可行优解。',
  },
  'unit-4-6-fixed-structure-boundary-structural-encoding': {
    lessonId: '4-6',
    routeSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding',
    presetKey: 'unit-4-6-fixed-structure-boundary-structural-encoding-v1',
    subtitle: '认清固定控制器结构的性能天花板：学会通过不可行边界诊断何时必须跨结构升级，建立结构编码与跨场景迁移能力。',
  },
  'unit-4-7-destroyer-hifi-design-closure': {
    lessonId: '4-7',
    routeSegment: 'unit-4-7-destroyer-hifi-design-closure',
    presetKey: 'unit-4-7-destroyer-hifi-design-closure-v1',
    subtitle: '模块 4 压轴综合实战：完成驱逐舰高保真模型辨识、控制器设计闭环验收与海况模型摄动鲁棒边界测试。',
  },
  'unit-5-1-linear-backbone-boundaries': {
    lessonId: '5-1',
    routeSegment: 'unit-5-1-linear-backbone-boundaries',
    presetKey: 'unit-5-1-linear-backbone-boundaries-v1',
    subtitle: '认清经典线性理论的真实边界：解剖执行器饱和、死区、滞回间隙、切换与模型失配如何打破叠加原理。',
  },
  'unit-5-2-nonlinear-analysis-entry': {
    lessonId: '5-2',
    routeSegment: 'unit-5-2-nonlinear-analysis-entry',
    presetKey: 'unit-5-2-nonlinear-analysis-entry-v1',
    subtitle: '掌握非线性系统的三大最小分析入口：局部雅可比线性化、二维相平面轨迹与描述函数自振（极限环）判别。',
  },
  'unit-5-3-mass-coordination-chain': {
    lessonId: '5-3',
    routeSegment: 'unit-5-3-mass-coordination-chain',
    presetKey: 'unit-5-3-mass-coordination-chain-v1',
    subtitle: '将单回路控制放进智能自主船舶（MASS）“感知—决策—规划—控制—执行”全链路，学会定位跨层偏差传播与责任边界。',
  },
  'unit-5-4-data-driven-mpc-transition': {
    lessonId: '5-4',
    routeSegment: 'unit-5-4-data-driven-mpc-transition',
    presetKey: 'unit-5-4-data-driven-mpc-transition-v1',
    subtitle: '剖析名义模型持续漂移时的控制压力，建立模型预测控制（MPC）滚动优化思想与数据驱动闭环接入四项条件。',
  },
  'unit-5-5-policy-learning-entry-risk': {
    lessonId: '5-5',
    routeSegment: 'unit-5-5-policy-learning-entry-risk',
    presetKey: 'unit-5-5-policy-learning-entry-risk-v1',
    subtitle: '理性审视强化学习（RL）策略进入控制任务的准入条件、证明责任与安全外壳（Safety Shield）部署架构。',
  },
  'unit-5-6-method-comparison-cold-chain': {
    lessonId: '5-6',
    routeSegment: 'unit-5-6-method-comparison-cold-chain',
    presetKey: 'unit-5-6-method-comparison-cold-chain-v1',
    subtitle: '全学期压轴跨界总迁移：在冷链温控同题竞技场中客观比较经典 PI/PID、热负荷预测补偿与策略学习调度，形成可辩护的方法选择证据链。',
  },
};

export function isClassroom2MigratedRoute(routeSegment: string): boolean {
  return routeSegment in CLASSROOM_2_COURSES;
}

export function getClassroom2CourseMeta(routeSegment: string): Classroom2CourseMeta | null {
  return CLASSROOM_2_COURSES[routeSegment] ?? null;
}
