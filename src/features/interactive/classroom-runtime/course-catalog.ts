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
    subtitle: '以远洋船舶定速巡航为主线，从开环、负反馈、正反馈到前馈-反馈复合控制，90 分钟掌握自动控制基本概念与工程权衡。',
  },
  'unit-1-2-modeling-from-object-to-system': {
    lessonId: '1-2',
    routeSegment: 'unit-1-2-modeling-from-object-to-system',
    presetKey: 'unit-1-2-modeling-from-object-to-system-v1',
    subtitle: '建立稳快准性能标尺、工程迭代流程与本课程三域联动直觉，贯通“建模—三域分析—综合”全课主线。',
  },
  'unit-1-3-parameter-pole-migration': {
    lessonId: '1-3',
    routeSegment: 'unit-1-3-parameter-pole-migration',
    presetKey: 'unit-1-3-parameter-pole-migration-v1',
    subtitle: '掌握反馈系统五大职能、四步方框图抽象、传感非共位制约、多维分类坐标及故障安全与考核规范。',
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
    subtitle: '掌握 0⁻ 拉氏变换与左半平面终值条件、零初态卷积积分等价、多域“力—电压”类比、不稳定对消红线与 K/K* 零极点分析。',
  },
  'unit-2-2-time-domain-response': {
    lessonId: '2-2',
    routeSegment: 'unit-2-2-time-domain-response',
    presetKey: 'unit-2-2-time-domain-response-v1',
    subtitle: '归纳六类典型动态积木与 Padé 近似，掌握结构图等效搬移与双作用四类传函，补充梅森公式并安全验证海事机电多回路模型。',
  },
  'unit-2-3-frequency-response-bode-intro': {
    lessonId: '2-3',
    routeSegment: 'unit-2-3-frequency-response-bode-intro',
    presetKey: 'unit-2-3-frequency-response-bode-intro-v1',
    subtitle: '掌握四类典型输入与五大阶跃指标，打通一阶 3T/4T 微积分同构、二阶极点几何与定量计算、黑箱辨识及 PD/测速阻尼权衡。',
  },
  'unit-2-4-nyquist-margin-entry': {
    lessonId: '2-4',
    routeSegment: 'unit-2-4-nyquist-margin-entry',
    presetKey: 'unit-2-4-nyquist-margin-entry-v1',
    subtitle: '打通阶跃方波时频因果桥，厘清渐近稳定前提与积分器 1/(jω) 直流偏置边界，掌握极坐标对称律与典型轨迹。',
  },
  'unit-2-5-bode-identification-and-margin': {
    lessonId: '2-5',
    routeSegment: 'unit-2-5-bode-identification-and-margin',
    presetKey: 'unit-2-5-bode-identification-and-margin-v1',
    subtitle: '建立 Bode 分贝与 Nichols 等 M/N 坐标，精通六类典型骨架、五步渐近画法、同幅频非最小相位辨析与四步实测反识别。',
  },
  'unit-3-1-pure-pole-stability-and-dynamics': {
    lessonId: '3-1',
    routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
    presetKey: 'unit-3-1-pure-pole-stability-and-dynamics-v1',
    subtitle: '绕开高阶求根困境，掌握有限阶劳斯表、特殊行修复、双参数稳定域与虚轴左移判据。',
  },
  'unit-3-2-routh-stability-boundary': {
    lessonId: '3-2',
    routeSegment: 'unit-3-2-routh-stability-boundary',
    presetKey: 'unit-3-2-routh-stability-boundary-v1',
    subtitle: '掌握闭环零极点分工、180° 相角/模值条件、八大常规绘制法则、极点之和守恒与广义/零度/滞后/双回路拓展边界。',
  },
  'unit-3-3-root-locus-rules': {
    lessonId: '3-3',
    routeSegment: 'unit-3-3-root-locus-rules',
    presetKey: 'unit-3-3-root-locus-rules-v1',
    subtitle: '掌握附加实极点低通平滑、左右半闭环零点正反导数重塑、s 平面可行靶区、尾一保静增益降阶三步闭环与三大失效反例。',
  },
  'unit-3-4-root-locus-reading-validation': {
    lessonId: '3-4',
    routeSegment: 'unit-3-4-root-locus-reading-validation',
    presetKey: 'unit-3-4-root-locus-reading-validation-v1',
    subtitle: '掌握闭环根灵敏度与重根分数幂分裂、附加零极点轨迹整形与 PD/测速及 Car Lab 镇定分化、等阻尼定参、条件稳定开区间及近原点偶极子慢尾与船舶阻尼分析。',
  },
  'unit-3-5-zero-dynamic-improvement': {
    lessonId: '3-5',
    routeSegment: 'unit-3-5-zero-dynamic-improvement',
    presetKey: 'unit-3-5-zero-dynamic-improvement-v1',
    subtitle: '掌握 S/T 复恒等式与抗扰抑噪冲突、有限摄动重算、两步法稳态误差、扰动点积分位置、串级快速副环与稳准折中工具箱。',
  },
  'unit-3-6-zero-design-workshop': {
    lessonId: '3-6',
    routeSegment: 'unit-3-6-zero-design-workshop',
    presetKey: 'unit-3-6-zero-design-workshop-v1',
    subtitle: '掌握概略奈氏曲线、辐角原理 R=P-Z、含虚轴极点补弧与对数频率判据、双稳定裕度联合规范及纯滞后临界时滞。',
  },
  'unit-3-7-steady-error-low-frequency-compensation': {
    lessonId: '3-7',
    routeSegment: 'unit-3-7-steady-error-low-frequency-compensation',
    presetKey: 'unit-3-7-steady-error-low-frequency-compensation-v1',
    subtitle: '完成工具前置体检、四阶二维稳定域与虚轴左移收缩域求解、纯滞后真界与一阶 Padé 误判反例对比及考核 3 手写留痕。',
  },
  'unit-3-8-frequency-domain-translation-judgment': {
    lessonId: '3-8',
    routeSegment: 'unit-3-8-frequency-domain-translation-judgment',
    presetKey: 'unit-3-8-frequency-domain-translation-judgment-v1',
    subtitle: '执行四字段独立判断锁定流程，验证三阶航向双段非连通合规窗口与三大主导极点失效反例开关。',
  },
  'unit-3-9-cross-domain-mapping-lab': {
    lessonId: '3-9',
    routeSegment: 'unit-3-9-cross-domain-mapping-lab',
    presetKey: 'unit-3-9-cross-domain-mapping-lab-v1',
    subtitle: '完成四版本分离工况对比、RHP 非最小相位零点双向对照与归一化 Car Lab 平衡内环镇定挑战。',
  },
  'unit-3-10-three-domain-synthesis-and-co2': {
    lessonId: '3-10',
    routeSegment: 'unit-3-10-three-domain-synthesis-and-co2',
    presetKey: 'unit-3-10-three-domain-synthesis-and-co2-v1',
    subtitle: '掌握闭环谐振峰值与带宽、开环三频段塑造、五阶弹性模态失稳反例与 CO2 参数盒扰动复算。',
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
    subtitle: '掌握四灵敏度恒等分离、Bode 水床积分守恒、RHP 零极点带宽夹逼、Ms 圆盘双裕度兜底与频域回路成形边界。',
  },
  'unit-4-3-initial-scheme-practice-first-validation': {
    lessonId: '4-3',
    routeSegment: 'unit-4-3-initial-scheme-practice-first-validation',
    presetKey: 'unit-4-3-initial-scheme-practice-first-validation-v1',
    subtitle: '掌握按扰动与按输入前馈复合控制、模型失配恶化阈值（g>2；首周期 60°<θ<300°）及积分外置硬/软局部反馈去敏权衡。',
  },
  'unit-4-4-fixed-structure-optimization-modeling': {
    lessonId: '4-4',
    routeSegment: 'unit-4-4-fixed-structure-optimization-modeling',
    presetKey: 'unit-4-4-fixed-structure-optimization-modeling-v1',
    subtitle: '掌握超前、滞后与滞后-超前串联网络机理、Bode 频域与典型 I/II 型期望对数特性综合、根轨迹角亏平分线法及陷波滤波失配边界。',
  },
  'unit-4-5-constraint-aware-parameter-optimization': {
    lessonId: '4-5',
    routeSegment: 'unit-4-5-constraint-aware-parameter-optimization',
    presetKey: 'unit-4-5-constraint-aware-parameter-optimization-v1',
    subtitle: '掌握 PI/PD/PID 三道实用工程防护（不完全微分、微分先行、抗积分饱和）、Z-N 与临界比例度整定、五维选型矩阵及参数漂移/寄生滞后双实体残差归因。',
  },
  'unit-4-6-fixed-structure-boundary-structural-encoding': {
    lessonId: '4-6',
    routeSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding',
    presetKey: 'unit-4-6-fixed-structure-boundary-structural-encoding-v1',
    subtitle: '从优化视角补齐经典整定直觉，掌握硬约束多目标 Pareto 前沿、多工况 {S0,S+,S-} 漂移筛选、可行热启动 SLSQP 寻优与 AI 辅助设计四道工程合规闸门。',
  },
  'unit-4-7-destroyer-hifi-design-closure': {
    lessonId: '4-7',
    routeSegment: 'unit-4-7-destroyer-hifi-design-closure',
    presetKey: 'unit-4-7-destroyer-hifi-design-closure-v1',
    subtitle: '考核 5 一体化综合实践：大型邮轮航向与 Car Lab 平衡内环无工具手写初设、超星提交锁定与教师步进放行及 CO3/CO4 独立评价。',
  },
  'unit-4-8-car-lab-residual-and-ai-diagnosis': {
    lessonId: '4-8',
    routeSegment: 'unit-4-8-car-lab-residual-and-ai-diagnosis',
    presetKey: 'unit-4-8-car-lab-residual-and-ai-diagnosis-v1',
    subtitle: '基于 Car Lab 80 帧实测蓝牙遥测与教学线性剥离模型，开展虚实残差归因、延时容限量化与 AI 反例诊断。',
  },
  'unit-4-9-multiobjective-optimization-and-safety': {
    lessonId: '4-9',
    routeSegment: 'unit-4-9-multiobjective-optimization-and-safety',
    presetKey: 'unit-4-9-multiobjective-optimization-and-safety-v1',
    subtitle: '在固定超前结构下建立五项硬约束与解析初始变化率双口径验收，完成 Pareto 前沿权衡、AI 三步反例排雷与考核 6 安全裁决签署。',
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
  'unit-6-1-course-kg-capstone-and-self-check': {
    lessonId: '6-1',
    routeSegment: 'unit-6-1-course-kg-capstone-and-self-check',
    presetKey: 'unit-6-1-course-kg-capstone-and-self-check-v1',
    subtitle: '依托 284 项无环课程知识图谱与“五扇枢纽门”，打通闭卷 35/35/30 能力矩阵与十大止损自检清单，并衔接高阶拓展导航。',
  },
};

export function isClassroom2MigratedRoute(routeSegment: string): boolean {
  return routeSegment in CLASSROOM_2_COURSES;
}

export function getClassroom2CourseMeta(routeSegment: string): Classroom2CourseMeta | null {
  return CLASSROOM_2_COURSES[routeSegment] ?? null;
}
