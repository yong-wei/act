import type { LiveDiagramSpec } from '@/features/interactive/live-diagrams/types';
import { makeVol3ControlRequest } from './vol3';
import { polyAdd4a, polyMul4a } from './vol4a';

const U46_PD_NUM = [0.0216];
const U46_PD_DEN = [1, 3.01, 0.456, 0];

function makeDestroyerStep4c(
  cN: readonly number[],
  cD: readonly number[],
  caseId: string,
  timeEnd = 35,
) {
  return makeVol3ControlRequest(
    polyMul4a(U46_PD_NUM, cN),
    polyMul4a(U46_PD_DEN, cD),
    1,
    { caseId, feedbackMode: 'unity_feedback', timeEnd },
  );
}

function makeDestroyerCtrl4c(
  cN: readonly number[],
  cD: readonly number[],
  caseId: string,
  timeEnd = 35,
) {
  return makeVol3ControlRequest(
    polyMul4a(cN, U46_PD_DEN),
    polyAdd4a(polyMul4a(U46_PD_DEN, cD), polyMul4a(U46_PD_NUM, cN)),
    1,
    { caseId, feedbackMode: 'open_loop', timeEnd },
  );
}

function makeDestroyerClosedMag4c(
  cN: readonly number[],
  cD: readonly number[],
  caseId: string,
) {
  return makeVol3ControlRequest(
    polyMul4a(U46_PD_NUM, cN),
    polyAdd4a(polyMul4a(U46_PD_DEN, cD), polyMul4a(U46_PD_NUM, cN)),
    1,
    { caseId, feedbackMode: 'open_loop', timeEnd: 35, freqMin: 0.01, freqMax: 2, freqSamples: 120 },
  );
}

const U46_C1_NUM = [2.71088646 * 17.585, 2.71088646];
const U46_C1_DEN = [6.18720751, 1];
const U46_C2_NUM = [2.73 * 17.585, 2.73];
const U46_C2_DEN = [7.01678424, 1];
const U46_C3_NUM = [2.54353608 * 15.16845464, 2.54353608];
const U46_C3_DEN = [5.57073546, 1];
const U46_C4_NUM = polyMul4a([2.03675957], polyMul4a([42.42172727, 1], [16.37950883, 1]));
const U46_C4_DEN = polyMul4a([42.42172727, 0], [4.77971306, 1]);

// 4-7：高保真三自由度驱逐舰辨识、传统 PI+超前与融合对照模型
const U47_PID_NUM = [0.07];
const U47_PID_DEN = polyMul4a([1, 0], polyMul4a([1.1, 1], [42, 1])); // 46.2 s^3 + 43.1 s^2 + s
const U47_LTRAD_NUM = polyMul4a([0.5002 * 0.07], [48.02, 1]);
const U47_LTRAD_DEN = polyMul4a([42, 0, 0], polyMul4a([1.1, 1], [13.01, 1]));

export const VOL4C_DIAGRAMS: Record<string, LiveDiagramSpec> = {
  // =========================================================================
  // 4-6：场景迁移、结构边界与统一编码搜索
  // =========================================================================
  '4-6-migration-roadmap': {
    kind: 'architecture-flow',
    id: '4-6-migration-roadmap',
    title: '从客船单步保持切向驱逐舰连续方波机动：先改对目标，再放开结构编码',
    subtitle: '点击切换视角：揭示为何换舰换任务后“旧目标”与“固定超前骨架”双双触顶，必须走向六维统一编码搜索',
    viewBox: [960, 350],
    nodes: [
      { id: 'n46-pp', x: 24, y: 68, w: 204, h: 158, title: '客船 Pp 单步保持', latex: 'r=1,\\ |u|\\le 7.0,\\ E_u\\le 235', detail: '单次阶跃收敛后保持稳态，固定 3 参数超前校正器足以平稳兼顾', tone: 'neutral', badge: '既有起点' },
      { id: 'n46-pd', x: 260, y: 68, w: 204, h: 158, title: '驱逐舰 Pd 方波机动', latex: '\\text{每 }20\\,\\mathrm{s}\\text{ 反转},\\ E_{\\text{traj}}\\le 500', detail: '转向未稳即反向切换，旧目标加重搜给出 |u|=7.74, Etraj=517.4 双超限', tone: 'unstable', badge: '迁移失配' },
      { id: 'n46-code', x: 496, y: 68, w: 204, h: 158, title: '六维统一结构编码', latex: 'k=\\max(1,\\lceil 5z_0\\rceil)\\in\\{1..5\\}', detail: '先用 z0 选定 PI/超前/PI+超前/滞后+超前/滤波 PID，再掩蔽多余槽位', tone: 'accent', badge: '变结构入口' },
      { id: 'n46-pass', x: 732, y: 68, w: 204, h: 158, title: '目标+结构协同过线', latex: 'C_4\\ (\\text{PI+超前}),\\ J_d=1.2372', detail: 'Etraj 降回 496.32、|u|=7.09≤7.1、Mr=1.108≤1.25 五项主筛选全过', tone: 'stable', badge: '因果闭环' },
    ],
    edges: [
      { id: 'e46-12', points: [[228, 147], [260, 147]], label: '换船换剖面', tone: 'unstable' },
      { id: 'e46-23', points: [[464, 147], [496, 147]], label: '重写代价+编码', tone: 'accent' },
      { id: 'e46-34', points: [[700, 147], [732, 147]], label: 'PSO 选型', tone: 'stable' },
    ],
    scenarios: [
      {
        id: 'sc-46-why',
        label: '视角 A · 目标函数不对题时，允许变结构依然失败（506.12 > 500）',
        description: '表 4-6-3 证明：沿用客船代价 B 即使放开变结构（C2），PSO 仍停在超前且轨迹偏离 506.12 超限——先写对目标，再放开结构！',
        activeNodeIds: ['n46-pp', 'n46-pd'],
        activeEdgeIds: ['e46-12'],
        highlightFormulaLatex: 'J_d=0.28\\frac{E_{\\text{trans}}}{18}+0.24\\frac{E_{\\text{track}}}{70}+0.20\\frac{E_{\\text{traj}}}{500}+0.14\\frac{|u|_{\\max}}{7.1}+0.14\\frac{E_u}{950}+P_{\\text{soft}}',
      },
      {
        id: 'sc-46-split',
        label: '视角 B · PI+超前拆解低频纠偏与中频相位，打破三参数挤占',
        description: '固定超前仅凭 3 参顾此失彼（Etraj=595.60）；切换 PI+超前后以 Ti=42.42 s 托住低频、超前保 PM=66.43°，一次性通过五项主筛选。',
        activeNodeIds: ['n46-code', 'n46-pass'],
        activeEdgeIds: ['e46-23', 'e46-34'],
        highlightFormulaLatex: 'z\\in[0,1]^6\\;\\longrightarrow\\;k=3\\ (\\text{PI+超前}):\\ |u|_{\\max}=7.09\\le 7.1,\\ E_{\\text{traj}}=496.32\\le 500',
      },
    ],
  },

  '4-6-destroyer-mismatch-evidence': {
    kind: 'live-plot',
    id: '4-6-destroyer-mismatch-evidence',
    title: '驱逐舰失配实证：沿用客船代价+固定超前 (C1) vs 目标对齐+变结构 (C4)',
    subtitle: '实时展示 Pd 单位阶跃起动与舵令峰：C1 瞬间峰值 7.70 越过 7.1 上限且低频恢复慢；完整 120 s 每 20 s 翻转方波下的 Etraj=517.40>500 见表 4-6-3',
    columns: 2,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u46-mis-y',
        title: '驱逐舰对象 Pd 单位阶跃起动航向响应 y(t)（0~35 s）',
        subtitle: 'C4（PI+超前）提供 66.43° 高相位裕度与快速低频积分恢复（为后续每 20 s 换向赢得余量）',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'y(t)',
        xRange: [0, 35],
        yRange: [-0.02, 1.15],
        curves: [
          {
            id: 'c46my-c1',
            label: 'C1: 客船代价B+固定超前 (PM=60.7°)',
            tone: 'unstable',
            dashed: true,
            requestKey: 'u46-c1-y',
            request: makeDestroyerStep4c(U46_C1_NUM, U46_C1_DEN, 'u46-c1-y'),
          },
          {
            id: 'c46my-c4',
            label: 'C4: 驱逐舰代价+变结构 PI+超前 (PM=66.4°)',
            tone: 'stable',
            requestKey: 'u46-c4-y',
            request: makeDestroyerStep4c(U46_C4_NUM, U46_C4_DEN, 'u46-c4-y'),
          },
        ],
      },
      {
        id: 'u46-mis-u',
        title: '对应单位阶跃起动舵令轨迹 u(t)（硬上限 |u|≤7.1）',
        subtitle: 'C1 起动控制峰 7.70（方波段达 7.74）直接超限；C4 峰控 6.98（方波 7.09）守住 ±7.1 墙内',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'u(t)',
        xRange: [0, 35],
        yRange: [-1.8, 8.6],
        curves: [
          {
            id: 'c46mu-c1',
            label: 'C1 固定超前 (起动峰 7.70 > 7.1)',
            tone: 'unstable',
            dashed: true,
            requestKey: 'u46-c1-u',
            request: makeDestroyerCtrl4c(U46_C1_NUM, U46_C1_DEN, 'u46-c1-u'),
          },
          {
            id: 'c46mu-c4',
            label: 'C4 PI+超前 (起动峰 6.98 ≤ 7.1)',
            tone: 'stable',
            requestKey: 'u46-c4-u',
            request: makeDestroyerCtrl4c(U46_C4_NUM, U46_C4_DEN, 'u46-c4-u'),
          },
        ],
      },
    ],
    takeawayLatex: '\\text{原结构按旧目标在 }P_d\\text{ 上重搜仍给出 }|u|>7.1\\text{ 与 }E_{\\text{traj}}=517.40\\text{ 双越界}',
  },

  '4-6-hybrid-search-comparison': {
    kind: 'live-plot',
    id: '4-6-hybrid-search-comparison',
    title: '四类方案矩阵同台对比（C1~C4）：先问目标对齐，再看闭环动态与谐振峰',
    subtitle: '左为单阶跃起动对比，右为闭环幅频 |T_cl(jω)| 谐振筛选（Mr≤1.25 ⇔ ≤1.94 dB）；C4 以 +0.89 dB (Mr=1.108) 守住裕度且五项主筛选全过',
    columns: 2,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u46-mat-y',
        title: '四方案单阶跃动态 y(t)（0~35 s）',
        subtitle: '左图展示单位阶跃起动响应；完整 120 s 每 20 s 翻转方波下的航迹偏离见表 4-6-3（C1=517.4、C2=506.1、C3=595.6 均越 500 线，仅 C4=496.3 全过）',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'y(t)',
        xRange: [0, 35],
        yRange: [-0.02, 1.15],
        curves: [
          {
            id: 'c46hy-1',
            label: 'C1 客船代价+固定 (PM=60.7°, 未过方波筛)',
            tone: 'neutral',
            dashed: true,
            requestKey: 'u46-c1-y',
            request: makeDestroyerStep4c(U46_C1_NUM, U46_C1_DEN, 'u46-c1-y'),
          },
          {
            id: 'c46hy-2',
            label: 'C2 客船代价+变结构 (PM=59.5°, 未过方波筛)',
            tone: 'amber',
            requestKey: 'u46-c2-y',
            request: makeDestroyerStep4c(U46_C2_NUM, U46_C2_DEN, 'u46-c2-y'),
          },
          {
            id: 'c46hy-3',
            label: 'C3 舰代价+固定超前 (PM=66.2°, 未过方波筛)',
            tone: 'violet',
            requestKey: 'u46-c3-y',
            request: makeDestroyerStep4c(U46_C3_NUM, U46_C3_DEN, 'u46-c3-y'),
          },
          {
            id: 'c46hy-4',
            label: 'C4 舰代价+变结构 PI+超前 (PM=66.4°, 全过)',
            tone: 'stable',
            requestKey: 'u46-c4-y',
            request: makeDestroyerStep4c(U46_C4_NUM, U46_C4_DEN, 'u46-c4-y'),
          },
        ],
      },
      {
        id: 'u46-mat-t',
        title: '闭环幅频特性 |T_cl(jω)| (dB) 与谐振门限 Mr≤1.25',
        subtitle: 'Mr=1.25 对应 +1.94 dB；四者之中仅 C4 因积分环节出现 +0.89 dB（Mr=1.108）轻微低频抬头，仍安全低于上限',
        kind: 'bode-mag',
        xLabel: '\\omega\\ (\\mathrm{rad/s})',
        yLabel: '|T_{cl}|\\ (\\mathrm{dB})',
        xRange: [0.01, 2],
        yRange: [-44, 4],
        xLog: true,
        curves: [
          {
            id: 'c46ht-1',
            label: 'C1 (-0.06 dB, Mr=1.000)',
            tone: 'neutral',
            dashed: true,
            requestKey: 'u46-c1-t',
            request: makeDestroyerClosedMag4c(U46_C1_NUM, U46_C1_DEN, 'u46-c1-t'),
          },
          {
            id: 'c46ht-2',
            label: 'C2 (+0.07 dB, Mr=1.008)',
            tone: 'amber',
            requestKey: 'u46-c2-t',
            request: makeDestroyerClosedMag4c(U46_C2_NUM, U46_C2_DEN, 'u46-c2-t'),
          },
          {
            id: 'c46ht-3',
            label: 'C3 (-0.05 dB, Mr=1.000)',
            tone: 'violet',
            requestKey: 'u46-c3-t',
            request: makeDestroyerClosedMag4c(U46_C3_NUM, U46_C3_DEN, 'u46-c3-t'),
          },
          {
            id: 'c46ht-4',
            label: 'C4 (+0.89 dB, Mr=1.108 ≤ 1.25)',
            tone: 'stable',
            requestKey: 'u46-c4-t',
            request: makeDestroyerClosedMag4c(U46_C4_NUM, U46_C4_DEN, 'u46-c4-t'),
          },
        ],
      },
    ],
    takeawayLatex: '\\text{正确代价是先决条件，释放结构空间才能突破固定超前三参数对 }E_{\\text{traj}}\\text{ 与 }|u|\\text{ 的挤占}',
  },

  '4-6-hybrid-search-convergence': {
    kind: 'architecture-flow',
    id: '4-6-hybrid-search-convergence',
    title: '有限预算单次运行收敛对照：GA（种子 11）vs PSO（种子 7）',
    subtitle: '均设种群/粒子数 8、迭代 20 代：随机初始化导致单次终点不同，实验旨在验证“目标对齐+编码可行”，而非宣称全局最优',
    viewBox: [960, 340],
    nodes: [
      { id: 'n46s-init', x: 24, y: 74, w: 230, h: 146, title: '同口径有限预算起点', latex: 'N=8,\\ T_{\\max}=20,\\ z\\in[0,1]^6', detail: '同在驱逐舰专用代价 Jd 与六维混合编码空间搜索，避免超算级穷举误导', tone: 'neutral', badge: '同一试验场' },
      { id: 'n46s-ga', x: 324, y: 36, w: 280, h: 122, title: 'GA 单次落点（种子 11）', latex: 'k=2\\ (\\text{超前}),\\ J_d=1.9360', detail: '有限代下收在固定超前结构附近，代价偏高且仍受三参数挤占限制', tone: 'amber', badge: '随机性受限' },
      { id: 'n46s-pso', x: 324, y: 184, w: 280, h: 122, title: 'PSO 单次落点（种子 7）', latex: 'k=3\\ (\\text{PI+超前}),\\ J_d=1.2372', detail: '跨越结构门槛切入 PI+超前，在有限代内突破五项主筛选门槛', tone: 'stable', badge: '成功切入结构 3' },
      { id: 'n46s-rule', x: 676, y: 74, w: 260, h: 146, title: '工程冷静界定', latex: '\\text{可解释 }k\\implies\\text{可行性验证}', detail: '单次启发式落点受随机种子与预算约束，须用独立闭环复算与固定对比表定型', tone: 'accent', badge: '不夸大全局最优' },
    ],
    edges: [
      { id: 'e46s-ga', points: [[254, 124], [324, 97]], label: '交叉变异', tone: 'amber' },
      { id: 'e46s-pso', points: [[254, 174], [324, 245]], label: '速度追踪', tone: 'stable' },
      { id: 'e46s-end1', points: [[604, 97], [676, 124]], tone: 'amber', dashed: true },
      { id: 'e46s-end2', points: [[604, 245], [676, 174]], label: '交矩阵复核', tone: 'stable' },
    ],
    scenarios: [
      {
        id: 'sc-46s-diff',
        label: '为什么 GA(1.9360) 与 PSO(1.2372) 会停在不同结构号？',
        description: '仅 8 个个体跑 20 代属小预算随机搜索：一旦早代粒子落入 PI+超前优势区，群体最优 g 牵引全群收敛到 k=3；GA 在种子 11 未越过超前盆地。',
        activeNodeIds: ['n46s-init', 'n46s-ga', 'n46s-pso', 'n46s-rule'],
        activeEdgeIds: ['e46s-ga', 'e46s-pso', 'e46s-end2'],
        highlightFormulaLatex: '\\text{PSO}_{\\text{seed}=7}(1.2372)<\\text{GA}_{\\text{seed}=11}(1.9360)\\;(\\text{受初始化影响})',
      },
    ],
  },

  '4-6-combo-control-effects': {
    kind: 'architecture-flow',
    id: '4-6-combo-control-effects',
    title: '13 维组合结构专项核查：总代价降 0.9% 却因新增支路归零与越限被驳回',
    subtitle: 'GA 种群 16×20 代扩展 7 项筛选（含过渡 18.0 与跳变尾段 0.24）：揭示“低代价伪升级”的工程排查方法',
    viewBox: [960, 340],
    nodes: [
      { id: 'n46c-base', x: 24, y: 74, w: 204, h: 150, title: '同口径扩展基线', latex: 'J=2.6372,\\ N_{\\text{ext}}=2', detail: '在 C4 基础上计入过渡 18 与含跳变尾段 0.24 两项扩展罚分 (1.2372+1.40)', tone: 'neutral', badge: '7 项口径对比' },
      { id: 'n46c-opt', x: 260, y: 74, w: 204, h: 150, title: '13 维扩展候选', latex: 'J=2.6128\\ (0.991\\times)', detail: '表面航迹偏离降至 451.93 m·s (0.911×)，总代价微降 0.9%', tone: 'amber', badge: '看似有改善' },
      { id: 'n46c-zero', x: 496, y: 74, w: 204, h: 150, title: '物理支路拆解', latex: 'F_r(s)=0,\\quad H_r(s)=0', detail: '前馈与速率支路全收缩为零，且过渡误差 28.18 仅降 2.7% (<5% 线)', tone: 'unstable', badge: '支路退化归零' },
      { id: 'n46c-rej', x: 732, y: 74, w: 204, h: 150, title: '工程审核拒收', latex: '\\text{仍未过扩展硬筛选}', detail: '收益仅靠扩大搜索重排主环参数，未实现真正的结构级功能分工', tone: 'unstable', badge: '不采纳为主案' },
    ],
    edges: [
      { id: 'e46c-12', points: [[228, 149], [260, 149]], label: '扩至 13 维', tone: 'amber' },
      { id: 'e46c-23', points: [[464, 149], [496, 149]], label: '拆解传函', tone: 'unstable' },
      { id: 'e46c-34', points: [[700, 149], [732, 149]], label: '驳回伪升级', tone: 'unstable' },
    ],
    scenarios: [
      {
        id: 'sc-46c-audit',
        label: '审查铁律：结构升级须同时满足“物理支路非退化 + 过硬筛选线”',
        description: '不能只听总代价从 2.6372 掉到 2.6128 就点头通过；必须逐项检查新增的前馈/滤波系数是否真在工作、以及过渡段指标是否越过显著升级阈值。',
        activeNodeIds: ['n46c-opt', 'n46c-zero', 'n46c-rej'],
        activeEdgeIds: ['e46c-23', 'e46c-34'],
        highlightFormulaLatex: 'F_r=0,\\ H_r=0,\\ E_{\\text{trans}}=28.18\\ (-2.7\\%<5\\%)\\implies\\text{拒收}',
      },
    ],
  },

  '4-6-feedforward-probe': {
    kind: 'architecture-flow',
    id: '4-6-feedforward-probe',
    title: '前馈专项探针警示：软罚缝隙下“超快航迹 304.78”竟以 |u|=39.09 为代价',
    subtitle: '对比保守探针（Kff→0）与激进探针：当软罚挡不住巨大收益项时，求解器会直接冲穿舵机物理上限',
    viewBox: [960, 340],
    nodes: [
      { id: 'n46f-base', x: 24, y: 74, w: 260, h: 150, title: '主反馈基线 C4', latex: 't_{90}=11.0\\,\\mathrm{s},\\ |u|=7.09,\\ E_{\\text{traj}}=496.3', detail: '全部主筛选安全达标，提供冷静对照锚点', tone: 'neutral', badge: '可执行参考' },
      { id: 'n46f-safe', x: 350, y: 40, w: 268, h: 122, title: '保守前馈探针', latex: 'K_{ff}\\to 0\\ (\\text{回归反馈})', detail: '受限于控制峰值权重，优化器自动关小前馈回避尖峰', tone: 'accent', badge: '主动收敛归零' },
      { id: 'n46f-wild', x: 350, y: 186, w: 268, h: 122, title: '激进前馈探针（失效）', latex: 't_{90}=6.80\\,\\mathrm{s},\\ E_{\\text{traj}}=304.8', detail: '用 |u|_max=39.09（5.5 倍上限）与 Eu=3326.56 换取极快航迹！', tone: 'unstable', badge: '执行彻底破防' },
      { id: 'n46f-rule', x: 684, y: 74, w: 252, h: 150, title: '准入硬门控原则', latex: '|u|_{\\max}>7.1\\implies\\text{不可妥协拒绝}', detail: '硬约束决不可降格为软惩罚交易；任何越界探针一律一票否决', tone: 'violet', badge: '准入门槛铁律' },
    ],
    edges: [
      { id: 'e46f-1', points: [[284, 124], [350, 101]], tone: 'accent' },
      { id: 'e46f-2', points: [[284, 174], [350, 247]], label: '钻软罚缝隙', tone: 'unstable' },
      { id: 'e46f-3', points: [[618, 247], [684, 174]], label: '硬门槛否决', tone: 'violet' },
    ],
    scenarios: [
      {
        id: 'sc-46f-gate',
        label: '为什么绝不能让 |u|_max 与跟踪误差在软罚里自由抵消？',
        description: '若把物理舵限仅写成微弱软罚，前馈探针就会狂打 39.09 满舵换取航迹分暴降——实际舵机瞬间卡死，仿真假象毫无实船意义。',
        activeNodeIds: ['n46f-base', 'n46f-wild', 'n46f-rule'],
        activeEdgeIds: ['e46f-2', 'e46f-3'],
        highlightFormulaLatex: '|u|_{\\max}=39.09\\gg 7.1,\\quad E_u=3326.56\\gg 950\\implies\\text{伪优否决}',
      },
    ],
  },

  '4-6-ga-mechanism': {
    kind: 'architecture-flow',
    id: '4-6-ga-mechanism',
    title: '遗传算法 (GA) 在六维统一编码空间 [0,1]^6 内的进化搜索机制',
    subtitle: '适度交叉与均匀微扰保留结构号与参数多样性，每条染色体必须先由首槽 z0 解码 k 再映射有效参数',
    viewBox: [960, 330],
    nodes: [
      { id: 'n46ga-fit', x: 24, y: 74, w: 204, h: 144, title: '① 适应度评估', latex: 'f(\\mathbf{z})=\\frac{1}{1+J_d(\\mathbf{z})}', detail: '代价 Jd 越低适应度越高；每个个体按 z0→k 解码后闭环仿真打分', tone: 'accent', badge: '评价选优' },
      { id: 'n46ga-sel', x: 260, y: 74, w: 204, h: 144, title: '② 精英与轮盘选种', latex: '\\text{保留当前最优父代}', detail: '防止交叉破坏既有优秀结构搭配，确保最佳代价曲线单调不退化', tone: 'stable', badge: '精英保留' },
      { id: 'n46ga-xov', x: 496, y: 74, w: 204, h: 144, title: '③ 单点基因交叉', latex: '\\text{切分拼接}\\ [z_0..z_5]', detail: '跨父代交换结构基因 z0 或连续参数槽位，实现跨结构协同组合', tone: 'amber', badge: '全局重组' },
      { id: 'n46ga-mut', x: 732, y: 74, w: 204, h: 144, title: '④ 均匀微扰变异', latex: '\\Delta_k\\sim\\mathcal{U}[-\\delta,\\delta]', detail: '以小步长微调槽位并裁剪在 [0,1]^6 内，跳出局部平台再入下一代', tone: 'violet', badge: '多样探索' },
    ],
    edges: [
      { id: 'e46ga-12', points: [[228, 146], [260, 146]], tone: 'accent' },
      { id: 'e46ga-23', points: [[464, 146], [496, 146]], tone: 'stable' },
      { id: 'e46ga-34', points: [[700, 146], [732, 146]], tone: 'amber' },
      { id: 'e46ga-loop', points: [[834, 218], [834, 282], [126, 282], [126, 218]], label: '迭代 N=8/16, 20 代进入下一轮闭环解码', tone: 'violet', dashed: true },
    ],
    scenarios: [
      {
        id: 'sc-46ga-mask',
        label: '关键规则：迭代更新全部 6 维，仅在解码物理控制律时掩蔽忽略槽位',
        description: '例如当 z0=0.50→k=3 (PI+超前) 时，z5 虽不参与当前 C(s) 计算仍随个体保留；若交叉/变异后首槽跳至 k=4 (滞后+超前)，z5 立刻恢复生效。',
        activeNodeIds: ['n46ga-fit', 'n46ga-xov', 'n46ga-mut'],
        activeEdgeIds: ['e46ga-23', 'e46ga-34', 'e46ga-loop'],
        highlightFormulaLatex: 'z=[0.50,0.28,0.93,0.78,0.16,0.62]\\Rightarrow k=3,\\ K=1.336,T_i=45.06,T_z=18.26,T_p=2.472',
      },
    ],
  },

  '4-6-pso-mechanism': {
    kind: 'architecture-flow',
    id: '4-6-pso-mechanism',
    title: '粒子群优化 (PSO) 位置与速度更新：追随 p_i 与 g 跨结构协同收敛',
    subtitle: '粒子同时吸收自身历史最佳记忆 p_i 与全群共享最优坐标 g，快速聚焦占优结构 k=3',
    viewBox: [960, 330],
    nodes: [
      { id: 'n46p-mem', x: 24, y: 74, w: 204, h: 144, title: '① 双最优记忆锚定', latex: '\\mathbf{p}_i^{(k)},\\quad \\mathbf{g}^{(k)}', detail: '每个粒子记录各自曾抵达的最佳坐标 pi，群体共享目前最好解 g', tone: 'accent', badge: '记忆引导' },
      { id: 'n46p-vel', x: 260, y: 74, w: 240, h: 144, title: '② 三项速度合成', latex: 'w\\mathbf{v}_i+c_1r_1(\\mathbf{p}_i-\\mathbf{x}_i)+c_2r_2(\\mathbf{g}-\\mathbf{x}_i)', detail: '惯性保持冲劲、认知项拉回个体好点、社会项向群体最优结构靠拢', tone: 'amber', badge: '定向牵引' },
      { id: 'n46p-pos', x: 532, y: 74, w: 184, h: 144, title: '③ 位置越界裁剪', latex: '\\mathbf{x}_i^{(k+1)}\\in[0,1]^6', detail: '位置更新后统一限制在单位六维立方体，确保结构与参数合法', tone: 'violet', badge: '域内投影' },
      { id: 'n46p-dec', x: 748, y: 74, w: 188, h: 144, title: '④ 首槽定结构解码', latex: 'k=3\\ (\\text{PI+超前})\\ J_d=1.237', detail: '一旦 g 落在 k=3 优势域，其余粒子渐进切过 z0 阈值联合调优四参', tone: 'stable', badge: '快速聚集' },
    ],
    edges: [
      { id: 'e46p-12', points: [[228, 146], [260, 146]], tone: 'accent' },
      { id: 'e46p-23', points: [[500, 146], [532, 146]], tone: 'amber' },
      { id: 'e46p-34', points: [[716, 146], [748, 146]], tone: 'stable' },
      { id: 'e46p-loop', points: [[842, 218], [842, 282], [126, 282], [126, 218]], label: '更新 pi 与 g 并推进下一轮（8 粒子 × 20 代）', tone: 'stable', dashed: true },
    ],
    scenarios: [
      {
        id: 'sc-46p-conv',
        label: '为什么粒子群在连续槽位联合微调上往往比小种群 GA 更果断？',
        description: '社会项 c2·r2·(g - xi) 会把全群快速拉到已突破约束的结构桶 z0∈(0.4,0.6] 内连续滑移；但也要警惕过早聚集带来的随机种子依赖。',
        activeNodeIds: ['n46p-mem', 'n46p-vel', 'n46p-pos', 'n46p-dec'],
        activeEdgeIds: ['e46p-12', 'e46p-23', 'e46p-34', 'e46p-loop'],
        highlightFormulaLatex: '\\mathbf{v}_i^{(k+1)}=w\\mathbf{v}_i^{(k)}+c_1 r_1(\\mathbf{p}_i^{(k)}-\\mathbf{x}_i^{(k)})+c_2 r_2(\\mathbf{g}^{(k)}-\\mathbf{x}_i^{(k)})',
      },
    ],
  },

  '4-6-interactive-overview': {
    kind: 'interactive-overview',
    id: '4-6-interactive-overview',
    lessonId: '4-6',
    title: '单元 4-6 全景知识总览 · 场景迁移、结构边界与统一编码',
    subtitle: '任务剖面重排 → 固定结构失配 → 六维混合编码 → 四象限因果验证与伪优排查',
    hubTitle: '别急着盲目上复杂算法：先重排目标使代价对齐任务，再放开统一结构编码打破单骨架三参数挤占',
    hubSubtitle: '先问目标再问结构，再用硬筛选与非退化审查挡住软件惩罚缝隙里的 39.09 伪优解',
    hubFormulaLatex: 'k=\\max\\bigl(1,\\lceil 5z_0\\rceil\\bigr)\\in\\{1..5\\},\\qquad J_d\\ (C_4:\\ \\text{PI+超前})=1.2372',
    cards: [
      {
        id: 't46-task',
        tag: '① 任务剖面重排',
        title: '客船单步保持切向驱逐舰 20 s 连续方波机动',
        formulaLatex: 'E_{\\text{traj}}\\le 500,\\ |u|_{\\max}\\le 7.1,\\ M_r\\le 1.25',
        summary: '转向未稳即反向切换，重点从首段快停变为 8 s 过渡误差与平面航迹累积偏离。',
        bullets: ['直接沿用客船代价 B 重搜仍得 |u|=7.74, Etraj=517.4 双超限'],
        tone: 'amber',
        anchorId: 'h3-任务重排-客船稳步保持与驱逐舰连续机动之异',
      },
      {
        id: 't46-cost',
        tag: '② 先写对驱逐舰代价',
        title: '代价函数先于结构切换决定能否走出失配区',
        formulaLatex: 'J_d=0.28\\frac{E_{\\text{trans}}}{18}+0.24\\frac{E_{\\text{track}}}{70}+0.20\\frac{E_{\\text{traj}}}{500}+\\dots',
        summary: '目标错配时放开变结构（C2: 506.12）仍过不了筛；先校准代价权重才有正确进化方向。',
        bullets: ['配套三阶对象实验台验证去微分与弱积分达标权衡'],
        tone: 'accent',
        anchorId: 'h5-驱逐舰专用代价-先把目标函数写对题',
      },
      {
        id: 't46-code',
        tag: '③ 五结构六维统一编码',
        title: 'z∈[0,1]^6 先解结构编号 k，再线性映射有效槽位',
        formulaLatex: '1:\\mathrm{PI},\\ 2:\\text{超前},\\ 3:\\mathrm{PI}+\\text{超前},\\ 4:\\text{滞后}+\\text{超前},\\ 5:\\mathrm{PID}',
        summary: '保留完整六维迭代的同时掩蔽忽略槽位，避免无物理意义的系数混杂与解码歧义。',
        bullets: ['PSO 借助统一编码选出结构 3（PI+超前），Ti=42.42 s 与超前协同分工'],
        tone: 'violet',
        anchorId: 'h6-结构升级判断与五类结构六维统一编码',
      },
      {
        id: 't46-audit',
        tag: '④ 四方案因果与伪优排查',
        title: '因果矩阵证清结构增益，并严防“支路归零”与过载探针',
        formulaLatex: 'C_4:\\ E_{\\text{traj}}=496.32,\\ |u|_{\\max}=7.09,\\ M_r=1.108',
        summary: '任何扩展候选必须通过硬执行门槛且确认新增物理支路真实起效，否则拒绝采纳。',
        bullets: ['下一讲 4-7｜高保真辨识、设计验证与扰动边界'],
        tone: 'stable',
        anchorId: 'h7-四类方案矩阵-先问目标-再问结构',
      },
    ],
  },

  // =========================================================================
  // 4-7：高保真辨识、设计验证与扰动边界
  // =========================================================================
  '4-7-hifi-roadmap': {
    kind: 'architecture-flow',
    id: '4-7-hifi-roadmap',
    title: '高保真综合实战闭环：分段辨识 → 代价对齐 → 跨模型检验 → 第五卷前沿边界',
    subtitle: '以 055 型驱逐舰三自由度代理船模（180 m, 13000 t, 15.0 m/s, |δ|≤35°, |δ̇|≤5°/s）检验线性定常控制器的真实可交付半径',
    viewBox: [960, 350],
    nodes: [
      { id: 'n47-mmg', x: 20, y: 68, w: 208, h: 162, title: '① 3-DOF 代理与双航线', latex: '|\\delta|\\le 35^\\circ,\\ |\\dot{\\delta}|\\le 5^\\circ', detail: '±45° 往复方波（1200 s）查换向饱和与轨迹；0→360° 回转斜坡查持续转艏与扰动', tone: 'neutral', badge: '真实对象上限' },
      { id: 'n47-id', x: 256, y: 68, w: 208, h: 162, title: '② 因果链分段辨识', latex: 'T_r=1.1,\\ T_h=42,\\ K_h=0.07', detail: '同步约束 r 与 ψ 定出 P_id(s)；证明正增益一阶 Gd(s) 仅作低阶观察入口', tone: 'accent', badge: '名义与入口模型' },
      { id: 'n47-ctrl', x: 492, y: 68, w: 208, h: 162, title: '③ 传统与离散融合设计', latex: 'C_{\\text{trad}},\\ C_0..C_4,\\ C_d', detail: '对比频域 PI+超前与六组 Δt=0.25 s 离散融合控制器在两套模型上的实测', tone: 'violet', badge: '双路线对照' },
      { id: 'n47-bound', x: 728, y: 68, w: 212, h: 162, title: '④ 边界退化与第五卷接管', latex: '44\\%\\to|\\delta|=31.33^\\circ', detail: '强扰（>80%）逼近满舵与耦合失配，引出非线性、抗饱和、MPC 与 DOB 控制', tone: 'amber', badge: '衔接 5-1..5-6' },
    ],
    edges: [
      { id: 'e47-12', points: [[228, 149], [256, 149]], label: '阶跃定参', tone: 'accent' },
      { id: 'e47-23', points: [[464, 149], [492, 149]], label: '频域+编码', tone: 'violet' },
      { id: 'e47-34', points: [[700, 149], [728, 149]], label: '高保真验收', tone: 'amber' },
    ],
    scenarios: [
      {
        id: 'sc-47-gap',
        label: '视角 A · 名义辨识 vs 高保真验收：为什么表 4-7-3 方波差出约 4°？',
        description: '辨识模型在方波上预估 RMSE=27.7°~29.5°，但高保真执行受 ±35° 舵角限幅、±5°/s 舵速限幅与横荡降速耦合消耗，RMSE 实测普遍升高约 4° 至 32.07°~32.89°。',
        activeNodeIds: ['n47-mmg', 'n47-id', 'n47-bound'],
        activeEdgeIds: ['e47-12', 'e47-34'],
        highlightFormulaLatex: 'P_{id}(s)=\\frac{0.0700}{s(1.10s+1)(42.00s+1)}\\quad vs\\quad\\text{3-DOF 高保真（}|\\delta|\\le 35^\\circ,\\ |\\dot{\\delta}|\\le 5^\\circ/\\mathrm{s}\\text{）}',
      },
      {
        id: 'sc-47-vol5',
        label: '视角 B · 第四卷向第五卷跨越：单工作点线性定常结构的四重天花板',
        description: '44% 中等扰动下重搜 Cd 虽将高保真误差压至 9.81°，却已耗用 31.33° 舵角；面对 >80% 强风浪、积分饱和与多航速切换，必须交由第五卷非线性与前沿控制方法接管。',
        activeNodeIds: ['n47-ctrl', 'n47-bound'],
        activeEdgeIds: ['e47-23', 'e47-34'],
        highlightFormulaLatex: 'C_d\\ (44\\%\\text{中扰}):\\ \\mathrm{RMSE}=9.81^\\circ,\\ |\\delta|_{\\max}=31.33^\\circ<35^\\circ\\;\\Rightarrow\\;\\text{强扰将触及物理上限}',
      },
    ],
  },

  '4-7-segmented-identification-block': {
    kind: 'block-diagram',
    id: '4-7-segmented-identification-block',
    title: '三自由度代理船模的三段物理因果链分段辨识与等效扰动入口结构',
    subtitle: '点击化简步骤，在“完整含等效扰动入口框图”与“标称无扰动 P_id(s) 串联主通道”之间切换核对',
    viewBox: [960, 320],
    blocks: [
      { id: 'b47-gr', x: 112, y: 84, w: 170, h: 64, title: '① 舵机惯性近似', latex: 'G_r(s)=\\frac{1}{1.10s+1}', subLabel: '限速 5°/s 下 Tr 尺度近似', tone: 'accent' },
      { id: 'b47-gd', x: 294, y: 204, w: 176, h: 62, title: '③ 等效扰动观察入口', latex: 'G_d(s)=\\frac{0.0150}{54.00s+1}', subLabel: '非完备：反向耦合未覆盖', tone: 'unstable' },
      { id: 'b47-gh', x: 486, y: 84, w: 178, h: 64, title: '② 船体艏摇惯性', latex: 'G_h(s)=\\frac{0.0700}{42.00s+1}', subLabel: '须同时约束 r(t) 与 ψ(t)', tone: 'stable' },
      { id: 'b47-int', x: 724, y: 84, w: 110, h: 64, title: '运动学积分', latex: '\\frac{1}{s}', subLabel: 'r(t) → ψ(t)', tone: 'violet' },
    ],
    junctions: [
      {
        id: 'j47-sum',
        x: 382,
        y: 116,
        kind: 'sum',
        signs: [
          { dx: -16, dy: -8, sign: '+' },
          { dx: 12, dy: 20, sign: '+' },
        ],
      },
    ],
    edges: [
      { id: 'e47-in', points: [[28, 116], [112, 116]], latex: '\\delta_c', labelPos: [56, 98], tone: 'neutral' },
      { id: 'e47-r2sum', points: [[282, 116], [368, 116]], latex: '\\delta', labelPos: [324, 98], tone: 'accent' },
      { id: 'e47-din', points: [[196, 235], [294, 235]], latex: 'd', labelPos: [232, 218], tone: 'unstable' },
      { id: 'e47-d2sum', points: [[382, 204], [382, 130]], latex: 'd_e', labelPos: [404, 174], tone: 'unstable' },
      { id: 'e47-sum2h', points: [[396, 116], [486, 116]], latex: '\\delta+d_e', labelPos: [440, 96], tone: 'stable' },
      { id: 'e47-h2int', points: [[664, 116], [724, 116]], latex: 'r(t)', labelPos: [694, 96], tone: 'stable' },
      { id: 'e47-out', points: [[834, 116], [928, 116]], latex: '\\psi(t)', labelPos: [892, 96], tone: 'violet' },
    ],
    reductionSteps: [
      {
        id: 'r47-full',
        label: '1. 完整分段因果链 + 等效舵前扰动入口',
        description: '按执行端（δc→δ）、船体旋转（δ+de→r）和运动学积分（r→ψ）分三步辨识参数；横向风浪仅以等效舵角观察入口 de 接入求和点。',
        formulaLatex: '\\delta_c \\xrightarrow{G_r} \\delta,\\quad d \\xrightarrow{G_d} d_e,\\quad (\\delta+d_e)\\xrightarrow{G_h} r \\xrightarrow{1/s} \\psi',
        activeBlockIds: ['b47-gr', 'b47-gd', 'b47-gh', 'b47-int'],
        activeEdgeIds: ['e47-in', 'e47-r2sum', 'e47-din', 'e47-d2sum', 'e47-sum2h', 'e47-h2int', 'e47-out'],
      },
      {
        id: 'r47-nom',
        label: '2. 令 d=0 串联得到名义航向模型 P_id(s)',
        description: '撤去扰动分支（d=0）后三段纯串联得 P_id(s)；同时暴露为何 Gd(s) 无法覆盖横荡与舵效耦合，因此仅可用于观察而非完备抗扰设计。',
        formulaLatex: 'P_{id}(s)=\\frac{0.0700}{s(1.10s+1)(42.00s+1)}=\\frac{0.001515}{s(s+0.9091)(s+0.02381)}',
        hiddenBlockIds: ['b47-gd'],
        hiddenEdgeIds: ['e47-r2sum', 'e47-din', 'e47-d2sum', 'e47-sum2h'],
        hiddenJunctionIds: ['j47-sum'],
        extraEdges: [
          { id: 'e47-nom-bridge', points: [[282, 116], [486, 116]], latex: '\\delta\\ (d=0)', labelPos: [384, 98], tone: 'accent' },
        ],
        activeBlockIds: ['b47-gr', 'b47-gh', 'b47-int'],
        activeEdgeIds: ['e47-in', 'e47-nom-bridge', 'e47-h2int', 'e47-out'],
      },
    ],
    formulaBannerLatex: 'P_{id}(s)=G_r(s)G_h(s)\\frac{1}{s}=\\frac{0.0700}{s(1.10s+1)(42.00s+1)},\\qquad K_{\\text{pz}}=0.001515\\,\\mathrm{s}^{-3}',
  },

  '4-7-rudder-actuator-step-id': {
    kind: 'live-plot',
    id: '4-7-rudder-actuator-step-id',
    title: '舵机惯性分段辨识：10° 舵令阶跃响应与 Tr=1.10 s 拟合边界',
    subtitle: '真实舵机受 5.0°/s 速率斜坡约束（1 s 到 5°、2 s 到 10°）；一阶模型 Gr(s)=1/(1.10s+1) 仅等效近似过渡时间尺度（RMSE ≈ 0.29°）',
    columns: 1,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u47-gr-step-panel',
        title: '10° 舵令阶跃下等效一阶舵机响应 10·Gr(s)（t ∈ [0, 8] s）',
        subtitle: '注意分辨：线性一阶指数接近稳态（t=1.1 s 达 6.32°），而带限速的物理舵机实为分段斜坡到顶',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: '\\delta\\ (^{\\circ})',
        xRange: [0, 8],
        yRange: [-0.2, 11.2],
        curves: [
          {
            id: 'c47-gr10',
            label: '辨识一阶舵机 10·Gr(s) = 10 / (1.10s + 1)（RMSE ≈ 0.29°）',
            tone: 'accent',
            requestKey: 'u47-gr-step',
            request: makeVol3ControlRequest([10], [1.1, 1], 1, { caseId: 'u47-gr-step', feedbackMode: 'open_loop', timeEnd: 8 }),
          },
        ],
      },
    ],
    takeawayLatex: 'T_r=1.10\\,\\mathrm{s}\\text{ 仅代表中小幅阶跃下的过渡时间尺度；大舵令幅值下限速斜坡与一阶延迟会显著分化}',
  },

  '4-7-hull-yaw-step-id': {
    kind: 'live-plot',
    id: '4-7-hull-yaw-step-id',
    title: '船体艏摇惯性分段辨识：Gh(s) = 0.0700 / (42.00s + 1)（10° 定常舵输入）',
    subtitle: '联合拟合 r(t)（RMSE ≈ 0.007°/s）与积分航向 ψ(t)（RMSE ≈ 0.26°），防止微小角速度偏置积分为长期航迹漂移',
    columns: 1,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u47-gh-step-panel',
        title: '10° 物理舵角驱动下的艏摇角速度模型响应 10·Gh(s)（t ∈ [0, 180] s）',
        subtitle: '时间常数 Th = 42.00 s 决定慢模态收敛节奏，静态增益 Kh = 0.0700 s⁻¹ 决定 10° 舵下的稳态转艏率 0.70°/s',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'r\\ (^{\\circ}/\\mathrm{s})',
        xRange: [0, 180],
        yRange: [-0.02, 0.80],
        curves: [
          {
            id: 'c47-gh10',
            label: '辨识船体通道 10·Gh(s) = 0.700 / (42.00s + 1)（稳态 0.70°/s）',
            tone: 'stable',
            requestKey: 'u47-gh-step',
            request: makeVol3ControlRequest([0.7], [42, 1], 1, { caseId: 'u47-gh-step', feedbackMode: 'open_loop', timeEnd: 180 }),
          },
        ],
      },
    ],
    takeawayLatex: '\\text{方波联合验证高保真—辨识 RMSE}=6.09^\\circ\\text{、连续回转 RMSE}=0.43^\\circ\\text{，无扰动主趋势一致}',
  },

  '4-7-disturbance-step-id': {
    kind: 'live-plot',
    id: '4-7-disturbance-step-id',
    title: '正增益一阶等效扰动通道 Gd(s) = 0.0150 / (54.00s + 1) 实时阶跃曲线',
    subtitle: '仅绘制正增益一阶线性近似 Gd(s)（180 s 等效角速度约 +0.051°/s）；高保真代理实际在前 29 s 微正升后反转为 -0.623°/s',
    columns: 1,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u47-gd-step-panel',
        title: '正增益一阶等效扰动通道 Gd(s) 单位阶跃输出 d_e(t)（t ∈ [0, 180] s）',
        subtitle: '单调正升特性决定了它只能作低阶观察入口：实际横向风浪还会耦合横荡与局部舵效反转，与一阶正拟合方向相反',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'd_e\\ (\\mathrm{rad})',
        xRange: [0, 180],
        yRange: [-0.001, 0.018],
        curves: [
          {
            id: 'c47-gd',
            label: '正增益等效入口 Gd(s) = 0.0150 / (54.00s + 1)（稳态趋势 +0.015 rad）',
            tone: 'unstable',
            requestKey: 'u47-gd-step',
            request: makeVol3ControlRequest([0.015], [54, 1], 1, { caseId: 'u47-gd-step', feedbackMode: 'open_loop', timeEnd: 180 }),
          },
        ],
      },
    ],
    takeawayLatex: 'G_d(s)\\text{ 无法刻画横向风浪引起的横荡侧漂与舵面有效攻角变化，绝不可视作完备扰动模型}',
  },

  '4-7-traditional-diagnosis-four-panel': {
    kind: 'live-plot',
    id: '4-7-traditional-diagnosis-four-panel',
    title: '未校正名义对象 P_id(s) 实时多域诊断：为什么单调比例必然失败、结构必须选 PI+超前',
    subtitle: '直接针对 P_id(s)=0.07/[s(1.1s+1)(42s+1)]；注意脚本 P_plot=P_id/46.20 对应同一模型族。Th=42 s 拖慢低频且中频相位滑过 -180°',
    columns: 2,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u47-diag-step',
        title: '未校正单位反馈阶跃响应 y(t)（0~250 s）',
        subtitle: '直接单位反馈呈 41.55% 大超调与持续低频振荡，表明必须先对消 Th=42 s 慢极点并用超前补相',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'y(t)',
        xRange: [0, 250],
        yRange: [-0.05, 1.55],
        curves: [
          {
            id: 'c47-pid-y',
            label: 'P_id 单位反馈 (Mp=41.55%, PM=30.06°)',
            tone: 'unstable',
            requestKey: 'u47-pid-diag',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-diag',
              feedbackMode: 'unity_feedback',
              timeEnd: 250,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
      {
        id: 'u47-diag-mag',
        title: '未校正开环对数幅频 |P_id(jω)| (dB)',
        subtitle: '1/s 与 1/(42s+1) 在极低频 ω=0.0238 rad/s 处转折，造成高增益穿越附近出现 -40 dB/dec 陡降',
        kind: 'bode-mag',
        xLabel: '\\omega\\ (\\mathrm{rad/s})',
        yLabel: 'Mag\\ (\\mathrm{dB})',
        xRange: [0.002, 2],
        yRange: [-82, 38],
        xLog: true,
        curves: [
          {
            id: 'c47-pid-m',
            label: '|P_id(jω)| (wc=0.0375 rad/s, Gm=22.49 dB)',
            tone: 'accent',
            requestKey: 'u47-pid-diag',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-diag',
              feedbackMode: 'unity_feedback',
              timeEnd: 250,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
      {
        id: 'u47-diag-phase',
        title: '未校正开环相频 ∠P_id(jω) (°)',
        subtitle: '由 -90° 起步受 42 s 极点与 1.1 s 舵机惯性联手下拉，迅速滑穿 -180°（中频相位余量紧迫）',
        kind: 'bode-phase',
        xLabel: '\\omega\\ (\\mathrm{rad/s})',
        yLabel: 'Phase\\ (^{\\circ})',
        xRange: [0.002, 2],
        yRange: [-255, -85],
        xLog: true,
        curves: [
          {
            id: 'c47-pid-ph',
            label: '∠P_id(jω) (ωc 处 PM=30.06°)',
            tone: 'amber',
            requestKey: 'u47-pid-diag',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-diag',
              feedbackMode: 'unity_feedback',
              timeEnd: 250,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
      {
        id: 'u47-diag-nyq',
        title: '未校正开环 Nyquist 曲线与稳定性趋势',
        subtitle: '纯比例加大会将曲线整体向外等比例放大逼近 (-1, j0)，必须引入积分零点消元与超前右推相位',
        kind: 'nyquist',
        xLabel: '\\mathrm{Re}[P_{id}]',
        yLabel: '\\mathrm{Im}[P_{id}]',
        xRange: [-2.0, 0.4],
        yRange: [-1.8, 0.3],
        curves: [
          {
            id: 'c47-pid-ny',
            label: 'P_id(jω) Nyquist 轨线 (靠近负实轴)',
            tone: 'violet',
            requestKey: 'u47-pid-diag',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-diag',
              feedbackMode: 'unity_feedback',
              timeEnd: 250,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
    ],
    takeawayLatex: '\\text{诊断结论：用 }T_i=42.00\\,\\mathrm{s}\\text{ 消去慢极点} \\;+\\; \\text{在 }\\omega_c=0.040\\text{ 处用超前 }(T_z=48.02, T_p=13.01)\\text{ 托相}',
  },

  '4-7-traditional-design-four-panel': {
    kind: 'live-plot',
    id: '4-7-traditional-design-four-panel',
    title: '传统 PI + 超前校正前后实时对照：物理增益 Kc=0.5002（≡ 图面 Kc=23.11）核验',
    subtitle: '积分对消慢极点构成 II 型开环 L_trad(s)；ωc=0.0400 rad/s 处 γ=32.48°、Gm=24.81 dB，虽稳定但名义超调仍达 49.50% (ts=260.5 s)',
    columns: 2,
    engine: 'wasm-control',
    panels: [
      {
        id: 'u47-des-step',
        title: '闭环阶跃响应对比：未校正 P_id vs PI+超前 L_trad（0~350 s）',
        subtitle: 'II 型闭环无斜坡稳态偏置且消除 42 s 慢拖尾，但 γ=32.48° 仍偏小导致名义超调达 49.50%',
        kind: 'step',
        xLabel: 't\\ (\\mathrm{s})',
        yLabel: 'y(t)',
        xRange: [0, 350],
        yRange: [-0.05, 1.65],
        curves: [
          {
            id: 'c47-cmp-pid',
            label: '未校正 P_id (Mp=41.55%)',
            tone: 'neutral',
            dashed: true,
            requestKey: 'u47-pid-cmp',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-cmp',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
          {
            id: 'c47-cmp-ltrad',
            label: 'PI+超前 L_trad (PM=32.48°, Mp=49.50%, ts=260.5 s)',
            tone: 'stable',
            requestKey: 'u47-ltrad-step',
            request: makeVol3ControlRequest(U47_LTRAD_NUM, U47_LTRAD_DEN, 1, {
              caseId: 'u47-ltrad-step',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
      {
        id: 'u47-des-mag',
        title: '开环 Bode 幅频对比（精准穿过 ωc=0.0400 rad/s）',
        subtitle: 'PI 零点抵消 (42s+1) 后低频呈 II 型 -40 dB/dec，中频在超前作用下放缓至 -20 dB/dec 穿过 0 dB',
        kind: 'bode-mag',
        xLabel: '\\omega\\ (\\mathrm{rad/s})',
        yLabel: 'Mag\\ (\\mathrm{dB})',
        xRange: [0.002, 2],
        yRange: [-82, 54],
        xLog: true,
        curves: [
          {
            id: 'c47-cmp-pid-m',
            label: '|P_id(jω)|',
            tone: 'neutral',
            dashed: true,
            requestKey: 'u47-pid-cmp',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-cmp',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
          {
            id: 'c47-cmp-ltrad-m',
            label: '|L_trad(jω)| (wc=0.0400, Gm=24.81 dB)',
            tone: 'stable',
            requestKey: 'u47-ltrad-step',
            request: makeVol3ControlRequest(U47_LTRAD_NUM, U47_LTRAD_DEN, 1, {
              caseId: 'u47-ltrad-step',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
      {
        id: 'u47-des-phase',
        title: '开环相频对比：超前补偿在 ωc 附近抬高相位谷底',
        subtitle: 'II 型起步为 -180° 后靠超前环节在 0.040 rad/s 附近拉起至 -147.5°（PM=32.48°），比低频失速安全但尚需实验台加压裕度',
        kind: 'bode-phase',
        xLabel: '\\omega\\ (\\mathrm{rad/s})',
        yLabel: 'Phase\\ (^{\\circ})',
        xRange: [0.002, 2],
        yRange: [-255, -85],
        xLog: true,
        curves: [
          {
            id: 'c47-cmp-pid-ph',
            label: '∠P_id(jω)',
            tone: 'neutral',
            dashed: true,
            requestKey: 'u47-pid-cmp',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-cmp',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
          {
            id: 'c47-cmp-ltrad-ph',
            label: '∠L_trad(jω) (PM=32.48°)',
            tone: 'amber',
            requestKey: 'u47-ltrad-step',
            request: makeVol3ControlRequest(U47_LTRAD_NUM, U47_LTRAD_DEN, 1, {
              caseId: 'u47-ltrad-step',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
      {
        id: 'u47-des-nyq',
        title: '校正前后 Nyquist 曲线绕行 (-1, j0) 对比',
        subtitle: '超前支路将穿越单位圆段的轨线向右下方拉离 (-1, j0)（γ=32.48°, Gm=24.81 dB）',
        kind: 'nyquist',
        xLabel: '\\mathrm{Re}[L]',
        yLabel: '\\mathrm{Im}[L]',
        xRange: [-2.2, 0.4],
        yRange: [-1.8, 0.3],
        curves: [
          {
            id: 'c47-cmp-pid-ny',
            label: '未校正 P_id(jω)',
            tone: 'neutral',
            dashed: true,
            requestKey: 'u47-pid-cmp',
            request: makeVol3ControlRequest(U47_PID_NUM, U47_PID_DEN, 1, {
              caseId: 'u47-pid-cmp',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
          {
            id: 'c47-cmp-ltrad-ny',
            label: 'PI+超前 L_trad(jω) (PM=32.48°)',
            tone: 'violet',
            requestKey: 'u47-ltrad-step',
            request: makeVol3ControlRequest(U47_LTRAD_NUM, U47_LTRAD_DEN, 1, {
              caseId: 'u47-ltrad-step',
              feedbackMode: 'unity_feedback',
              timeEnd: 350,
              freqMin: 0.002,
              freqMax: 2,
              freqSamples: 120,
            }),
          },
        ],
      },
    ],
    takeawayLatex: '\\text{Kc}=0.5002\\text{（物理）}\\equiv 23.11\\text{（图面归一化），但 }M_p=49.50\\%\\text{ 提示进高保真前宜先提升裕度至 }\\ge 55^\\circ',
  },

  '4-7-opt-convergence-identified': {
    kind: 'architecture-flow',
    id: '4-7-opt-convergence-identified',
    title: '统一离散控制律（Δt=0.25 s）与辨识侧评分锚点 C3 口径图解',
    subtitle: '交互机制流程卡（非逐代优化曲线）：汇总基线均分 28.28 与辨识侧代表方案 C3 锚点评分 25.02 的编码口径与边界',
    viewBox: [960, 340],
    nodes: [
      { id: 'n47i-code', x: 24, y: 72, w: 224, h: 152, title: '① 统一离散控制编码', latex: '\\Delta t=0.25,\\ |I|\\le 80^\\circ\\mathrm{s}', detail: '覆盖 kp, ki, kd, al(超前), ag(滞后), β(滤波) 与仅作登记字段的 τm', tone: 'accent', badge: '表 4-7-2 口径' },
      { id: 'n47i-init', x: 280, y: 72, w: 204, h: 152, title: '② 辨识侧基线均分', latex: '\\bar{J}_{\\text{base}}=28.28', detail: '示意包络起点人为设高于实际基线均分，仅用于对比收敛落点落差', tone: 'neutral', badge: '示意对照起点' },
      { id: 'n47i-c3', x: 516, y: 72, w: 204, h: 152, title: '③ 辨识锚点 C3 落地', latex: 'k_p=0.95,\\ k_d=20,\\ a_g=0.18', detail: '滞后+超前配置在低阶辨识模型侧收敛到目标评分 25.02', tone: 'stable', badge: '辨识侧最优锚' },
      { id: 'n47i-warn', x: 752, y: 72, w: 184, h: 152, title: '④ 须入高保真检验', latex: '\\tau_m=0.55\\ (\\text{未闭环})', detail: 'C3 仍需经 3-DOF ±45° 方波与 44% 风浪扰动独立检验', tone: 'amber', badge: '跨模型待审' },
    ],
    edges: [
      { id: 'e47i-12', points: [[248, 148], [280, 148]], label: '采样离散化', tone: 'accent' },
      { id: 'e47i-23', points: [[484, 148], [516, 148]], label: '示意收敛至 25.02', tone: 'stable' },
      { id: 'e47i-34', points: [[720, 148], [752, 148]], label: '移交高保真', tone: 'amber' },
    ],
    scenarios: [
      {
        id: 'sc-47i-law',
        label: '为什么离散积分状态要限幅在 ±80°·s 且同时写明 τm 尚未接入闭环？',
        description: '大航向阶跃加上 35° 物理舵限会产生积分饱和（windup）；同时如实披露 τm 仅为配置登记字段，避免误把后处理平滑当成闭环滤波增益。',
        activeNodeIds: ['n47i-code', 'n47i-c3', 'n47i-warn'],
        activeEdgeIds: ['e47i-12', 'e47i-34'],
        highlightFormulaLatex: '\\delta_c[k]=k_p e[k]+k_i I[k]+k_d D[k]+a_\\ell\\frac{e[k]-e[k-1]}{\\Delta t}+\\mathbf{1}_{a_g>0}\\,z[k]',
      },
    ],
  },

  '4-7-opt-convergence-hifi': {
    kind: 'architecture-flow',
    id: '4-7-opt-convergence-hifi',
    title: '高保真侧评分锚点 C4（滤波 PID）与六组确定性控制器参数家族',
    subtitle: '交互机制流程卡（非逐代优化曲线）：汇总基线均分 29.75、高保真侧锚点 C4 (29.93) 及中扰局部精修组 Cd 的分工边界',
    viewBox: [960, 340],
    nodes: [
      { id: 'n47h-base', x: 24, y: 70, w: 204, h: 156, title: 'C0 / C1 / C2 传统基准', latex: 'C_2:\\ k_p=1.18,\\ k_i=0.003', detail: '注：C2 为面向 Δt=0.25 s 离散闭环的独立对照配置，非 C_trad(s) 直接离散化', tone: 'neutral', badge: '确定性参照' },
      { id: 'n47h-c4', x: 260, y: 70, w: 204, h: 156, title: '高保真锚点 C4 (滤波 PID)', latex: 'k_p=1.35,\\ k_d=28,\\ \\beta=0.62', detail: '滤波微分比重最高；示意高保真侧评分锚定在 29.93（基线均值 29.75）', tone: 'violet', badge: '高保真锚点' },
      { id: 'n47h-cd', x: 496, y: 70, w: 204, h: 156, title: '抗扰局部精修组 Cd', latex: 'k_p=2.014,\\ k_i=0.012', detail: '唯一在 44% 中等风浪工况下执行局部坐标精修得到的重搜方案', tone: 'stable', badge: '中扰精修优胜' },
      { id: 'n47h-rule', x: 732, y: 70, w: 204, h: 156, title: '工程验真口径', latex: '\\text{不依单卡定优劣}', detail: '一切交付裁决均交回表 4-7-3 方波/回转无扰/中扰多指标矩阵', tone: 'accent', badge: '实测裁决' },
    ],
    edges: [
      { id: 'e47h-12', points: [[228, 148], [260, 148]], tone: 'violet' },
      { id: 'e47h-23', points: [[464, 148], [496, 148]], label: '引入 44% 扰动精修', tone: 'stable' },
      { id: 'e47h-34', points: [[700, 148], [732, 148]], label: '交双航线实测', tone: 'accent' },
    ],
    scenarios: [
      {
        id: 'sc-47h-cd',
        label: '为什么唯独 Cd 的 kp=2.014、ki=0.012 显著大于无扰组？',
        description: '44% 持续横风力矩需要 4 倍于 C2 的积分权重（0.012 vs 0.003）抵消稳态偏航，并提高 kp、kd 快速压低回转误差，付出的是最大舵角升至 31.33°。',
        activeNodeIds: ['n47h-base', 'n47h-cd', 'n47h-rule'],
        activeEdgeIds: ['e47h-23', 'e47h-34'],
        highlightFormulaLatex: 'C_d\\ (\\text{中扰精修}):\\ k_p=2.014,\\ k_i=0.0120,\\ k_d=31.8,\\ a_\\ell=0.10,\\ a_g=0.12,\\ \\beta=0.72',
      },
    ],
  },

  '4-7-nominal-optimized-zigzag45': {
    kind: 'architecture-flow',
    id: '4-7-nominal-optimized-zigzag45',
    title: '表 4-7-3 实测矩阵 ①：±45° 往复方波（1200 s）下的跨模型 4° 落差与满舵饱和',
    subtitle: '半周期 300 s 大幅换向下全部高保真方案均触及 35.0° 机械硬限，高保真 RMSE（32.07°~32.89°）比辨识模型普遍高出近 4°',
    viewBox: [960, 340],
    nodes: [
      { id: 'n47z-c2i', x: 24, y: 70, w: 204, h: 154, title: 'C2 辨识模型预期', latex: '28.69^\\circ\\ /\\ 295.4^\\circ', detail: '低阶模型忽略横荡速度耦合与高阶舵效损失，给出过于乐观的 28.69° 误差估计（总舵变 295.4°）', tone: 'neutral', badge: '低阶盲区' },
      { id: 'n47z-c2h', x: 260, y: 70, w: 204, h: 154, title: 'C2 放入高保真模型', latex: '32.52^\\circ\\ /\\ 302.7^\\circ', detail: '同控制器切进 3-DOF 船模后 RMSE 跃升 3.83°（总舵变 302.7°），暴露跨模型真实落差', tone: 'amber', badge: '+3.83° 退化' },
      { id: 'n47z-c3d', x: 496, y: 70, w: 204, h: 154, title: 'C3 / Cd 高保真方波', latex: '32.07^\\circ\\ (368^\\circ/382^\\circ)', detail: '方波切换均打满 35.0° 硬舵限，Cd（381.8°）比 C3（367.5°）多用总舵变维持同级 32.07° 跟踪', tone: 'accent', badge: '皆达 35° 硬限' },
      { id: 'n47z-c4h', x: 732, y: 70, w: 204, h: 154, title: 'C4 滤波 PID 高保真', latex: '32.89^\\circ\\ /\\ 290.4^\\circ', detail: '总操舵量最省（290.4°），但在大幅往复换向期间舵饱和主导了所有方案的跟踪上限', tone: 'violet', badge: '最省舵仅差 0.8°' },
    ],
    edges: [
      { id: 'e47z-12', points: [[228, 147], [260, 147]], label: '迁移到 3-DOF', tone: 'amber' },
      { id: 'e47z-23', points: [[464, 147], [496, 147]], label: '对照 C3/Cd', tone: 'accent' },
      { id: 'e47z-34', points: [[700, 147], [732, 147]], label: '对照 C4', tone: 'violet' },
    ],
    scenarios: [
      {
        id: 'sc-47z-sat',
        label: '为什么 C2、C3、C4、Cd 在 ±45° 方波的 RMSE 全挤在 32.07°~32.89°？',
        description: '±45° 跳变瞬间需要极大转艏率，四组线性控制律全在第一时间顶死 ±35° 舵角上限和 ±5°/s 舵速上限——物理执行天花板决定了过渡最快速度。',
        activeNodeIds: ['n47z-c2i', 'n47z-c2h', 'n47z-c3d', 'n47z-c4h'],
        activeEdgeIds: ['e47z-12', 'e47z-23'],
        highlightFormulaLatex: '\\text{辨识预估: }27.72^\\circ\\sim 29.45^\\circ \\quad\\longrightarrow\\quad \\text{3-DOF 高保真: }32.07^\\circ\\sim 32.89^\\circ\\ (|\\delta|_{\\max}=35.0^\\circ)',
      },
    ],
  },

  '4-7-nominal-optimized-turning-ramp': {
    kind: 'architecture-flow',
    id: '4-7-nominal-optimized-turning-ramp',
    title: '表 4-7-3 实测矩阵 ②：无扰动连续回转斜坡（60→780 s 升至 360°）',
    subtitle: '平缓连续机动远离 ±35° 硬饱和区（最大舵 10.67°~17.68°），不同结构优势迅速拉开：Cd 压至 6.82°、C3 为 8.09°',
    viewBox: [960, 340],
    nodes: [
      { id: 'n47r-c2', x: 24, y: 70, w: 204, h: 154, title: 'C2 辨识 vs 高保真', latex: '12.98^\\circ\\ \\text{vs}\\ 12.57^\\circ', detail: '无扰动平滑斜坡下不触及大舵限（峰值 10.90° vs 10.67°），辨识模型与高保真模型高度吻合', tone: 'neutral', badge: '无饱和小差异' },
      { id: 'n47r-c4', x: 260, y: 70, w: 204, h: 154, title: 'C4 滤波 PID 高保真', latex: '13.85^\\circ\\ (14.69^\\circ)', detail: '斜坡稳态下对慢漂跟踪较柔和，RMSE 略高于带滞后+超前的 C3', tone: 'amber', badge: '温和跟踪' },
      { id: 'n47r-c3', x: 496, y: 70, w: 204, h: 154, title: 'C3 滞后+超前高保真', latex: '8.09^\\circ\\ (12.05^\\circ)', detail: '相比 C2 把无扰回转误差压低 35.6%，仅增加 1.38° 峰值舵角', tone: 'accent', badge: '无扰性价比佳' },
      { id: 'n47r-cd', x: 732, y: 70, w: 204, h: 154, title: 'Cd 抗扰精修组无扰表现', latex: '6.82^\\circ\\ (17.68^\\circ)', detail: '强积分与比例把无扰斜坡跟得最紧，但平时峰值舵角已抬高至 17.68°', tone: 'stable', badge: '高精度高用舵' },
    ],
    edges: [
      { id: 'e47r-12', points: [[228, 147], [260, 147]], tone: 'amber' },
      { id: 'e47r-23', points: [[464, 147], [496, 147]], label: '引入滞后+超前', tone: 'accent' },
      { id: 'e47r-34', points: [[700, 147], [732, 147]], label: '强化增益积分', tone: 'stable' },
    ],
    scenarios: [
      {
        id: 'sc-47r-fit',
        label: '为什么无扰连续回转下辨识与高保真差距远小于方波？',
        description: '斜坡斜率仅 0.5°/s，最大舵角保持在 10.67°~17.68° 线性工作区内，不撞击 35° 舵限也不引发剧烈侧漂降速，所以低阶名义模型保持有效。',
        activeNodeIds: ['n47r-c2', 'n47r-c3', 'n47r-cd'],
        activeEdgeIds: ['e47r-23', 'e47r-34'],
        highlightFormulaLatex: '\\text{回转斜坡（线性不饱和区）}:\\ C_3\\ \\mathrm{RMSE}=8.09^\\circ,\\ C_d\\ \\mathrm{RMSE}=6.82^\\circ\\ (<35^\\circ\\text{ 安全})',
      },
    ],
  },

  '4-7-disturbance-controller-turning-ramp': {
    kind: 'architecture-flow',
    id: '4-7-disturbance-controller-turning-ramp',
    title: '表 4-7-3 实测矩阵 ③：44% 中等风浪扰动下的跨模型欺骗与抗扰重搜边界',
    subtitle: 'C2 在辨识模型上仅 12.56°（几乎不退化）却在高保真恶化至 19.64°；Cd 将高保真压半至 9.81°，但最大舵已升至 31.33°（距满舵 <4°）',
    viewBox: [960, 340],
    nodes: [
      { id: 'n47d-fake', x: 24, y: 70, w: 204, h: 156, title: 'C2 辨识侧虚假安全', latex: '12.56^\\circ\\ (10.45^\\circ)', detail: '低阶 Gd 入口掩盖了横向风浪降舵效与侧滑耦合，竟测出比无扰动更低的“安全”数字', tone: 'neutral', badge: '模型盲区欺骗' },
      { id: 'n47d-c2c4', x: 260, y: 70, w: 204, h: 156, title: 'C2 / C4 高保真退化', latex: '19.64^\\circ\\ /\\ 19.93^\\circ', detail: '放到高保真代理后 C2 误差暴涨 56%（最大舵 22.97°、最大误差 24.76°），C4 26.78° 亦吃紧', tone: 'unstable', badge: '无扰方案受挫' },
      { id: 'n47d-c3cd', x: 496, y: 70, w: 204, h: 156, title: 'C3 vs 重搜抗扰 Cd', latex: '12.71^\\circ\\to 9.81^\\circ', detail: 'Cd 针对 44% 扰动重搜后把 RMSE 砍半且最大误差降至 12.78°，总舵变达 183.2°', tone: 'stable', badge: '中扰精度折中' },
      { id: 'n47d-lim', x: 732, y: 70, w: 204, h: 156, title: '强扰（>80%）外推警示', latex: '|\\delta|=31.33^\\circ<35^\\circ', detail: '仅余不足 4° 舵角余量；若海况继续恶化到 >80% 满舵力矩，线性固定结构必撞死饱和墙', tone: 'amber', badge: '触及线性边界' },
    ],
    edges: [
      { id: 'e47d-12', points: [[228, 148], [260, 148]], label: '高保真戳穿', tone: 'unstable' },
      { id: 'e47d-23', points: [[464, 148], [496, 148]], label: '含扰动局部精修', tone: 'stable' },
      { id: 'e47d-34', points: [[700, 148], [732, 148]], label: '核算余量边界', tone: 'amber' },
    ],
    scenarios: [
      {
        id: 'sc-47d-tradeoff',
        label: '为什么 31.33° 不应直接否决 Cd，却又严禁直接外推到 >80% 强风浪？',
        description: '31.33° < 35.0° 机械硬限，说明 Cd 是中扰工况下合法且抗扰最强的可行折中；但它耗尽了近九成舵行程，因此工程书必须写明仅在剩余 <4° 裕度内有效。',
        activeNodeIds: ['n47d-fake', 'n47d-c3cd', 'n47d-lim'],
        activeEdgeIds: ['e47d-12', 'e47d-34'],
        highlightFormulaLatex: 'C_d\\ (44\\%\\text{扰动}):\\ \\mathrm{RMSE}=9.81^\\circ,\\ |\\delta|_{\\max}=31.33^\\circ<35^\\circ\\;\\Rightarrow\\;\\text{强扰交予第五卷 DOB/MPC}',
      },
    ],
  },

  '4-7-noise-controller-zigzag45': {
    kind: 'architecture-flow',
    id: '4-7-noise-controller-zigzag45',
    title: '航向传感器测量干扰模型与输出后处理口径（严密区分测量滤波与闭环控制）',
    subtitle: 'ψm(t)=ψ(t)+bψ(t)+σψ·ξk（bψ=0.25°, σψ=0.35°）；图面对比采用确定性双频正弦叠加与相同 0.82 一阶平滑分支的后处理示意',
    viewBox: [960, 340],
    nodes: [
      { id: 'n47n-sens', x: 24, y: 72, w: 224, h: 152, title: '① 测量误差合成模型', latex: '\\psi_m=\\psi+b_\\psi+\\sigma_\\psi\\xi_k', detail: '含常偏置 bψ=0.25° 与幅值 σψ=0.35° 干扰项；扰动仅进读出测量端，不直接改变物理风浪力矩', tone: 'accent', badge: '测量通道污染' },
      { id: 'n47n-diff', x: 280, y: 72, w: 204, h: 152, title: '② 微分支路放大风险', latex: 'D[k]:\\ \\beta(\\dot{e}-r)', detail: '未滤波强微分会直接把高频测量毛刺放大为舵机高频颤振，消费液压寿命与舵速余量', tone: 'unstable', badge: '高频颤振机理' },
      { id: 'n47n-post', x: 516, y: 72, w: 204, h: 152, title: '③ 图示后处理透明口径', latex: '\\alpha_{\\text{smooth}}=0.82', detail: '对四条名义轨迹统一叠加确定性双频干扰并在读出端做相同 0.82 平滑演示，属于输出后处理示意', tone: 'amber', badge: '非闭环随机实测' },
      { id: 'n47n-tau', x: 752, y: 72, w: 184, h: 152, title: '④ τm 配置字段真实状态', latex: '\\tau_m\\ (\\text{仅登记})', detail: '表中 τm∈[0, 0.90] s 目前仅作配置登记字段，尚未接入高保真反馈回路，不得用该组外推闭环抗噪定型结论', tone: 'violet', badge: '科研严谨披露' },
    ],
    edges: [
      { id: 'e47n-12', points: [[248, 148], [280, 148]], label: '进入误差支路', tone: 'unstable' },
      { id: 'e47n-23', points: [[484, 148], [516, 148]], label: '读出端展示', tone: 'amber' },
      { id: 'e47n-34', points: [[720, 148], [752, 148]], label: '口径边界声明', tone: 'violet' },
    ],
    scenarios: [
      {
        id: 'sc-47n-honest',
        label: '为什么教材专设卡片明确披露“τm 仅登记未接入反馈”与“输出后处理示意”？',
        description: '工程严谨性要求实验图表必须对齐真实计算路径：四条名义轨迹叠加相同后处理低通（0.82）只能说明滤波平滑测量读数的直观效果，不证明表中不同 τm 数值的闭环抗噪优劣。',
        activeNodeIds: ['n47n-sens', 'n47n-post', 'n47n-tau'],
        activeEdgeIds: ['e47n-23', 'e47n-34'],
        highlightFormulaLatex: '\\psi_m(t)=\\psi(t)+0.25^\\circ+0.35^\\circ\\xi_k,\\qquad \\tau_m\\text{ 未入闭环迭代}\\implies\\text{仅作输出后处理示意}',
      },
    ],
  },

  '4-7-interactive-overview': {
    kind: 'interactive-overview',
    id: '4-7-interactive-overview',
    lessonId: '4-7',
    title: '单元 4-7 全景知识总览 · 高保真辨识、跨模型验证与第四卷收官边界',
    subtitle: '分段辨识定参 → 传统 PI+超前与离散融合对照 → 高保真 4° 落差与 44% 扰动边界 → 迈向第五卷非线性控制',
    hubTitle: '名义模型只是起点而非终点：所有控制器都必须在 3-DOF 高保真硬边界与风浪摄动下交出真凭实据',
    hubSubtitle: '先看清低阶模型遮蔽了什么，再用硬约束、跨模型实测与舵角余量决定“何时交棒第五卷非线性/现代控制”',
    hubFormulaLatex: 'P_{id}(s)=\\frac{0.0700}{s(1.10s+1)(42.00s+1)}\\quad\\xrightarrow{C_{\\text{trad}}}\\quad \\omega_c=0.040,\\ \\gamma=32.48^\\circ,\\ M_p=49.50\\%',
    cards: [
      {
        id: 't47-id',
        tag: '① 分段物理辨识与边界',
        title: 'Tr=1.10、Th=42.00、Kh=0.0700，Gd 仅作观察入口',
        formulaLatex: 'G_r=\\frac{1}{1.1s+1},\\ G_h=\\frac{0.07}{42s+1},\\ G_d=\\frac{0.015}{54s+1}',
        summary: '船体参数须同时约束 r(t) 与 ψ(t) 消漂移；高保真扰动反向响应证明正增益 Gd 不能完备建模风浪。',
        bullets: ['无扰动方波 RMSE=6.09°、连续回转 RMSE=0.43°'],
        tone: 'accent',
        anchorId: 'h3-分段辨识与等效扰动边界-给每个参数找到物理工位',
      },
      {
        id: 't47-trad',
        tag: '② 传统频域闭环可复核链',
        title: 'PI 零点消慢极点 + 超前补相，并配双实验台压降超调',
        formulaLatex: 'K_c=0.5002\\ (\\equiv 23.11),\\ \\gamma=32.48^\\circ,\\ G_m=24.81\\,\\mathrm{dB}',
        summary: '物理形式与归一化画图缩放形式合成完全一致的 L(s)；实验台引导将 γ 提至 ≥55°、Mp≤10%。',
        bullets: ['传统直接手算 Mp=49.50%，需增强裕度再上实船'],
        tone: 'violet',
        anchorId: 'h5-传统经典设计-三域诊断与可复核频域公式',
      },
      {
        id: 't47-cross',
        tag: '③ 跨模型与 44% 扰动实测',
        title: '方波全触 35° 硬限差 ~4°，中扰动唯有 Cd 压半至 9.81°',
        formulaLatex: 'C_2:\\ 12.56^\\circ\\to 19.64^\\circ,\\quad C_d:\\ 9.81^\\circ\\ (|\\delta|=31.33^\\circ)',
        summary: '识别出低阶模型上的“虚假安全”（12.56°），并在 31.33° 可行折中与 <4° 强扰预警间守住底线。',
        bullets: ['明确披露 τm 未入闭环、噪声对比图仅作输出后处理示意'],
        tone: 'amber',
        anchorId: 'h7-跨模型检验-中等扰动退化与传感器测量处理边界',
      },
      {
        id: 't47-vol5',
        tag: '④ 第四卷收官与第五卷接管',
        title: '认清降阶、定结构、单点线性与单反馈四项根本局限',
        formulaLatex: '5\\text{-}1\\to 5\\text{-}2/3\\ (\\text{非线性})\\to 5\\text{-}4\\ (\\text{MPC})\\to 5\\text{-}5/6',
        summary: '饱和、大工况摄动与多目标航迹约束不能无限压榨线性参数，下一卷将依次引入抗饱和、MPC、DOB 与增益调度。',
        bullets: ['下一讲 5-1｜线性主干的边界：饱和、死区、滞回、切换与模型失配'],
        tone: 'stable',
        anchorId: 'h8-传统边界总结-随堂验算与第五卷衔接',
      },
    ],
  },
};
