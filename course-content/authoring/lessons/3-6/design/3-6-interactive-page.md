# Classroom 2.0 互动页面设计蓝图 | 3-6：奈奎斯特稳定判据、对数频率判据与稳定裕度

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-6` 课次 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-6-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-6-handout.md` 及 `KP-130, KP-137..KP-144` 对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 不求闭环极点如何凭开环曲线判稳（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶学习路线图 + 与 3-7 / 3-10 边界分工（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 劳斯先决判稳 + 一阶惯性频响幅相基线（2 拍 2 题） | `quiz_group`（`card-pre-3-6-1..2`） |
| `step-04` | P2 推导 | `### 1.1` / `1.2` / `1.3` | `formula-assembly-theater` | 概略曲线起止与负实轴、`R=P-Z` 及 `γ/h/Kg` 定义（3 拍高亮） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `### 2.1` / `2.2` | `split-visual-explain` | 常规奈氏判据、纯滞后临界时滞与虚轴补弧计数（3 拍） | `3-6-fig-01-nyquist-contour-and-margins.webp` |
| `step-06` | P2 快检 | `### 2.2b` | `live-poll-arena` | 随堂快检 1：补弧正负穿越计数与双裕度前置前提辨析 | `single_choice`（`card-qk1-3-6-1`） |
| `step-07` | P2 对比 | `### 2.3` | `dual-compare-stage` | 三阶标杆频域求解 `K=4` vs 劳斯/根轨迹同源验算（3 拍） | `3-6-fig-01-nyquist-contour-and-margins.webp` |
| `step-08` | P2 实验 | `### 2.3b` | `compute-lab-stage` | 标杆 `K/[s(0.5s+1)(0.2s+1)]` 三域交互实验台（4 拍） | `bode_nyquist_lab` |
| `step-09` | P2 讲授 | `### 3.1` | `split-visual-explain` | 对数频率判据、`ν=1/2/3` 补线分类与条件稳定（3 拍） | `3-6-fig-02-bode-criterion-and-dual-margins.webp` |
| `step-10` | P2 剖析 | `### 3.2` | `split-visual-explain` | 双裕度联合规范、`P=0` 前提与工程推荐区间（3 拍） | `3-6-fig-02-bode-criterion-and-dual-margins.webp` |
| `step-11` | P2 演练 | `### 3.3` | `code-walkthrough-stage` | 11 行 MATLAB 与 Octave 双兼容裕度与时滞校核脚本（3 拍） | `content.rich`（11 行代码 3 拍） |
| `step-12` | P3 后测 | `### 3.4` | `live-poll-arena` | 3 题综合验收：`ωg/h/Kg`、II 型补线计数、纯滞后上界 | `quiz_group`（`card-post-3-6-1..3`） |
| `step-13` | S 总结 | `## 本讲核心知识清单` | `summary-infograph-hub` | 四象限知识图谱收束与 3-7 / 3-10 预告（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 课程引入与核心问题` | 场景问题链 | 无需解闭环极点并包容纯滞后的频域判稳动机 | `step-01` | `hero-media-bridge` | 原生三行流程卡聚焦 | `pipeline` 原生图 | 无后修越界词 |
| `### 0.2 课堂学习目标与衔接边界` | 目标与分工 | 奈氏/Bode 判据、双裕度与纯滞后及 3-7/3-10 边界 | `step-02` | `split-visual-explain` | 四阶段路线与目标列表 | `roadmap` 原生图 | pillars 防溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 三阶劳斯判稳与一阶惯性频响幅相基线 | `step-03` | `live-poll-arena` | 匿名双题单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 1.1 开环概略奈氏曲线起止象限与交点` | 绘图规则 | 低频型别 `ν`、高频阶差 `n-m` 与 `Re<0` 负实轴穿越 | `step-04` | `formula-assembly-theater` | 与 `1.2/1.3` 同屏要点对照 | `content.rich` | 覆盖 `1.1` |
| `### 1.2 复变辐角原理与奈奎斯特围线映射` | 公式推导 | 辅助函数 `F=1+GH` 与顺时针围线映射 `R=P-Z` | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `### 1.3 截止频率 $\omega_c$、穿越频率 $\omega_g$ 与双稳定裕度定义` | 指标定义 | `ωc`、`γ=180°+φ(ωc)`、`ωg`、`h` 与 `Kg=20lg h` | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `### 2.1 开环无虚轴极点的常规奈氏判据与纯滞后临界时滞` | 核心判据 | `Z=P-R=0` 与半开区间 `0≤τ<τ_crit=γ(rad)/ωc` | `step-05` | `split-visual-explain` | 结合图 3-6-1 三拍解析 | `3-6-fig-01-nyquist-contour-and-margins.webp` | 对齐 Octave |
| `### 2.2 含虚轴极点补弧与正负穿越奈氏判据` | 补弧规则 | 右半小圆避让、顺时针 `ν·90°` 补弧与 `Z=P-2(N+-N-)=0` | `step-05` | `split-visual-explain` | 结合图 3-6-1 三拍解析 | `3-6-fig-01-nyquist-contour-and-margins.webp` | 对齐 Octave |
| `### 2.2b 随堂快检核查要点（不含题解提示）` | 随堂快检 | 虚轴补弧正负穿越计数与双裕度前置前提 | `step-06` | `live-poll-arena` | 匿名快检单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 2.3 唯一贯穿三阶标杆算例（奈氏几何 $\to$ 临界增益 $\to$ 双裕度与纯滞后）` | 标杆对照 | `K=4` 截距 `-4/7`、`h=1.75`、`γ=15.272°`、`τ_crit=0.1135 s` 与劳斯 `0<K<7` | `step-07` | `dual-compare-stage` | 双栏对比 + 图 3-6-1 | `3-6-fig-01-nyquist-contour-and-margins.webp` | 对齐 Octave |
| `### 2.3b 三阶标杆频域与时域三域实时实验` | 交互实验 | 拖动 `K=2, 4, 7, 9` 联动观察奈氏/Bode/阶跃与双裕度 | `step-08` | `compute-lab-stage` | 增益预设与实时读数面板 | `bode_nyquist_lab` | 实测 WASM |
| `### 3.1 对数频率稳定判据与频域条件稳定` | 核心判据 | `L>0 dB` 频段补线分类 `ν=1/2/3` 与条件稳定 `N=0` | `step-09` | `split-visual-explain` | 结合图 3-6-2 三拍解析 | `3-6-fig-02-bode-criterion-and-dual-margins.webp` | 对齐 Octave |
| `### 3.2 相角与幅值双裕度联合判稳规范` | 工程规范 | `P=0` 前提、`γ∈[30°,60°]` 与 `Kg≥6 dB` 经验区间 | `step-10` | `split-visual-explain` | 结合图 3-6-2 三拍解析 | `3-6-fig-02-bode-criterion-and-dual-margins.webp` | 对齐 Octave |
| `### 3.3 软件实操预览（MATLAB 与 GNU Octave 双兼容互校）` | 双兼容脚本 | 11 行脚本复现 `K=4` 双裕度、`τ_crit` 及 `K=2,7,9` 最大实部 | `step-11` | `code-walkthrough-stage` | 11 行代码三拍逐段高亮 | `content.rich`（3 拍高亮） | Octave exit=0 |
| `### 3.4 后测综合验收作答须知（不含题解提示）` | 随堂后测 | `ωg/h/Kg` 计算、II 型端点半次计数与纯滞后上界 3 题 | `step-12` | `live-poll-arena` | 3 节拍自动切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本讲核心知识清单` | 总结与预告 | 四象限知识图谱收束及 3-7 / 3-10 衔接预告 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 条带走卡片 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：不求闭环根，只看开环曲线如何一眼判稳
### 静态承载内容
承接 3-1 劳斯判据、3-2 根轨迹与 3-5 分频段权衡，引出天然包容纯滞后、免求闭环极点的频域判稳问题。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，串联“围线与判据—双裕度与纯滞后—对数判据与规范”全景。

## step-02｜课程目标与 3-6 / 3-7 / 3-10 衔接边界
### 静态承载内容
明确概略曲线、补弧判据、对数判据、双裕度与纯滞后四项目标，划清与 3-7（高阶判稳与纯时延综合）和 3-10（多穿越实验）分工。
### 互动升级点
原生 `roadmap` 分组路线图两拍高亮四阶段目标与两条纪律支柱。

## step-03｜先修基线唤醒（P1 前测）
### 静态承载内容
两道匿名单选唤醒 3-1 三阶劳斯判稳与 2-3/2-4 一阶惯性环节特征频率幅相基础。
### 互动升级点
`live-poll-arena` 双拍切题匿名作答，讲义锁定单一中性提示节（零剧透）。

## step-04｜概略奈氏曲线、辐角原理与双稳定裕度定义
### 静态承载内容
覆盖 `### 1.1 / 1.2 / 1.3`：起止象限与负实轴交点、`R=P-Z` 映射、以及 `ωc/γ` 与 `ωg/h/Kg` 定义。
### 互动升级点
`formula-assembly-theater` 三拍逐行高亮激活，KaTeX 清晰排版。

## step-05｜常规奈氏判据、纯滞后临界时滞与虚轴极点补弧
### 静态承载内容
结合图 3-6-1 解析 `Z=P-R=0`、纯滞后半开区间 `0≤τ<τ_crit` 及原点 `ν` 重积分右半小圆顺时针补弧规则。
### 互动升级点
结合 `3-6-fig-01-nyquist-contour-and-margins.webp` 三拍剖析判据条件与穿越方向。

## step-06｜随堂快检 1：含虚轴极点补弧穿越计数与双裕度前提辨析
### 静态承载内容
围绕 `ν=3` 补线穿越计数与 `P=2` 双裕度适用前提开展匿名单选快检。
### 互动升级点
`live-poll-arena` 匿名四选一随堂快检，讲义锁定单一中性节，提交后等待教师揭晓。

## step-07｜三阶标杆全链路求解 vs 劳斯与根轨迹同源验算
### 静态承载内容
对照 `K=4` 标杆的频域截距 `-4/7`、`h=1.75`、`γ=15.272°`、`τ_crit=0.1135 s` 与劳斯 `0<K<7` 同源结果。
### 互动升级点
`dual-compare-stage` 双栏对照三拍联动 `3-6-fig-01-nyquist-contour-and-margins.webp`。

## step-08｜三阶标杆频域与时域三域实时实验台（4 拍实测）
### 静态承载内容
依托 `bode_nyquist_lab` 实测 `K=2, 4, 7, 9` 下双裕度、奈氏临界点包围关系与阶跃超调变化。
### 互动升级点
切换增益预设 `K` 与滑块联动实时奈氏/Bode/阶跃曲线及数值读数。

## step-09｜对数频率稳定判据、补线分类与频域条件稳定
### 静态承载内容
依托图 3-6-2 解析 `L(ω)>0 dB` 频段内 `ν=1/2/3` 低频补线分类及条件稳定系统净穿越 `N=0` 机制。
### 互动升级点
`split-visual-explain` 三拍厘清补画方向与实际围线计数方向差异。

## step-10｜相角与幅值双裕度联合判稳规范
### 静态承载内容
依托图 3-6-2 讲解 `P=0` 与单穿越前提、避免孤立看单一裕度，以及经验推荐区间 `γ∈[30°,60°], Kg≥6 dB`。
### 互动升级点
`split-visual-explain` 三拍剖析低裕度振荡风险与规范边界。

## step-11｜软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本
### 静态承载内容
展示 11 行双兼容脚本输出标杆 `K=4` 全套裕度、`τ_crit=0.1135 s` 及 `K=2,7,9` 闭环最大实部。
### 互动升级点
`code-walkthrough-stage` 三拍高亮条件加载 `control` 包、裕度读取与增益边界检验。

## step-12｜后测综合验收：裕度计算、补线计数与纯滞后上界
### 静态承载内容
三道全新算例后测分别检验 `ωg/h/Kg` 求解、II 型端点半次计数判稳与纯滞后允许区间。
### 互动升级点
`live-poll-arena` 三节拍自动切题、严格防剧透锁定与错因分布统计。

## step-13｜本讲总结与 3-7 / 3-10 衔接预告
### 静态承载内容
汇总三法同源、补弧计数、双裕度规范与纯滞后上界四象限清单，衔接 3-7 与 3-10。
### 互动升级点
`summary-infograph-hub` 四象限全景知识图谱与四张带走清单卡片两拍收束。
