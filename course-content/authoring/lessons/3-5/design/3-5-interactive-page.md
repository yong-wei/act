# Classroom 2.0 互动页面设计蓝图 | 3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-5` 课次 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-5-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-5-handout.md` 及 `KP-090..KP-099` 对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 为什么不能拧大前向增益一劳永逸（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶学习路线图 + 与 3-6 / 3-10 边界分工（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 劳斯判稳前提 + 近原点偶极子性质基线（2 拍 2 题） | `quiz_group`（`card-pre-3-5-1..2`） |
| `step-04` | P2 推导 | `### 1.1` / `### 1.2` | `formula-assembly-theater` | $S_G^F/S_H^F$、$S+T\equiv 1$、有限摄动与误差坐标/型别 $\nu$（3 拍高亮） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `### 1.3` | `split-visual-explain` | 抗扰抑噪冲突、$|CS|$ 执行器激励与巡航开闭环对比（3 拍） | `3-5-fig-01-sensitivity-noise-cruise.webp` |
| `step-06` | P2 快检 | `### 1.4b` | `live-poll-arena` | 随堂快检 1：系统型别与静态误差系数辨析 | `single_choice`（`card-qk1-3-5-1`） |
| `step-07` | P2 对比 | `## 二` | `dual-compare-stage` | 两步误差计算法/动态级数 vs PI 提型与滞后保型补偿（3 拍） | `3-5-fig-01-sensitivity-noise-cruise.webp` |
| `step-08` | P2 实验 | `### 2.2b` | `compute-lab-stage` | 远洋船舶定速巡航工程权衡实验台 4 拍实测（`ship_cruise_static_lab`） | 共享船舶巡航实验台 |
| `step-09` | P2 讲授 | `### 2.3` | `split-visual-explain` | 同极点 $s^2+s+9=0$ 扰动上游 vs 下游积分效应（3 拍） | `3-5-fig-02-disturbance-integrator-cascade.webp` |
| `step-10` | P2 剖析 | `## 三` | `split-visual-explain` | 串级快速副环抑制二次扰动与五大稳准工具箱（3 拍） | `3-5-fig-02-disturbance-integrator-cascade.webp` |
| `step-11` | P2 演练 | `### 3.3` | `code-walkthrough-stage` | 10 行 MATLAB 与 Octave 双兼容三类核验脚本（3 拍） | `content.rich`（10 行代码 3 拍） |
| `step-12` | P3 后测 | `### 3.4` | `live-poll-arena` | 3 题综合验收：有限摄动、扰动积分位置与低频补偿辨析 | `quiz_group`（`card-post-3-5-1..3`） |
| `step-13` | S 总结 | `## 本讲核心知识清单` | `summary-infograph-hub` | 四象限知识图谱收束与 3-6 / 3-10 预告（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 课程引入与核心问题` | 场景问题链 | 增益拧大为何受扰动、噪声与摄动多重制约 | `step-01` | `hero-media-bridge` | 原生三行流程卡聚焦 | `pipeline` 原生图 | 无后修术语 |
| `### 0.2 课堂学习目标与衔接边界` | 目标与分工 | S/T 约束、型别误差、积分位置串级及 3-6/3-10 边界 | `step-02` | `split-visual-explain` | 四阶段路线与目标列表 | `roadmap` 原生图 | pillars 防溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 劳斯先决判稳与近原点偶极子性质 | `step-03` | `live-poll-arena` | 匿名双题单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 1.1 闭环对参数摄动的Bode灵敏度函数` | 公式推导 | $S_G^F=S$、$S_H^F=-T$、$S+T\equiv 1$ 与有限摄动区分 | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场三拍高亮 | `content.formula` | KaTeX 无重叠 |
| `### 1.2 误差定义辨析与开环系统型别划分` | 核心定义 | $E=R-HY$、$E'=R/H-Y$、$E=HE'$、尾一标准型与系统型别 $\nu$ | `step-04` | `formula-assembly-theater` | 要点卡片与推导同屏对照 | `content.rich` | 覆盖 `step-06` 先修 |
| `### 1.3 负载扰动抑制与测量噪声传递冲突` | 核心概念与图谱 | $S/T/CS$ 分频段权衡与巡航/调速开闭环对比 | `step-05` | `split-visual-explain` | 结合图 3-5-1 三拍解析 | `3-5-fig-01-sensitivity-noise-cruise.webp` | 数值对齐 Octave |
| `### 1.4b 随堂快检核查要点（不含题解提示）` | 随堂快检 | 开环尾一标准型、型别划分与静态误差系数计算 | `step-06` | `live-poll-arena` | 匿名快检单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 二、给定/扰动稳态误差计算与动态误差系数` | 方法对比 | 两步判稳误差法、动态级数与 PI vs 滞后补偿 | `step-07` | `dual-compare-stage` | 双栏对比 + 图 3-5-1 | `3-5-fig-01-sensitivity-noise-cruise.webp` | 对齐 Octave |
| `### 2.2b 远洋船舶定速巡航工程权衡实验` | 交互实验 | 固定开环、纯比例 `K=4.5/10` 与扰动前馈+反馈 4 拍 | `step-08` | `compute-lab-stage` | 船舶模式切换与 K 滑块 | `ship_cruise_static_lab` | 实测 WASM |
| `### 2.3 扰动稳态误差与积分环节位置效应` | 核心机理 | 同极点下上游 $G_1$ 消零 vs 下游 $G_2$ 残差 $-1/9$ | `step-09` | `split-visual-explain` | 结合图 3-5-2(a) 三拍解析 | `3-5-fig-02-disturbance-integrator-cascade.webp` | 对齐 Octave |
| `## 三、主副回路串级抗扰与稳准折中工程权衡` | 工程策略 | 串级副环 `0.361→0.033`、窗口 `0<k<101` 与稳准工具箱 | `step-10` | `split-visual-explain` | 结合图 3-5-2(b) 三拍解析 | `3-5-fig-02-disturbance-integrator-cascade.webp` | 数值对齐 Octave |
| `### 3.3 软件实操预览（MATLAB 与 GNU Octave 双兼容互校）` | 双兼容脚本 | 10 行脚本复现有限摄动、扰动误差、串级峰值与 II 型极点 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍逐段高亮 | `content.rich`（3 拍高亮） | Octave exit=0 |
| `### 3.4 后测综合验收作答须知（不含题解提示）` | 随堂后测 | 有限摄动、扰动积分位置与低频补偿综合辨析 3 题 | `step-12` | `live-poll-arena` | 3 节拍自动切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本讲核心知识清单` | 总结与预告 | 四象限知识图谱收束及 3-6 / 3-10 衔接预告 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 条带走卡片 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：为什么不能把前向增益拧到无穷大
### 静态承载内容
承接 3-4 稳态跟踪偏差改善思路，引出参数摄动、负载扰动与传感器测量噪声三重约束问题。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，串联“灵敏度约束—型别与误差—串级与折中”全景。

## step-02｜课程目标与 3-5 / 3-6 / 3-10 衔接边界
### 静态承载内容
明确 S/T 约束、两步误差计算、扰动积分位置与串级抗扰、稳准工具箱四项目标，划清与 3-6（频域稳定判据）和 3-10（读图实验）分工。
### 互动升级点
原生 `roadmap` 分组路线图两拍高亮四阶段目标与两条纪律支柱。

## step-03｜先修基线唤醒（P1 前测）
### 静态承载内容
两道匿名单选唤醒 3-1 劳斯判稳前提与 3-4 近原点偶极子基础性质。
### 互动升级点
`live-poll-arena` 双拍切题匿名作答，讲义锁定单一中性提示节（零剧透）。

## step-04｜Bode 灵敏度函数、复恒等式、有限摄动与型别划分
### 静态承载内容
三行动态公式依次推导 $S_G^F=S(s),\; S_H^F=-T(s)$、$S(j\omega)+T(j\omega)\equiv 1$ 及微元 vs 有限摄动精确式，并明确 $E=R-HY$、$E'=R/H-Y$、$E=HE'$ 及尾一标准型系统型别 $\nu$。
### 互动升级点
`formula-assembly-theater` 三拍逐行高亮激活，KaTeX 清晰排版。

## step-05｜抗扰—抑噪根本冲突与巡航/调速开闭环对比
### 静态承载内容
结合图 3-5-1 解析低频高增益抗扰、高频滚降抑噪、$|CS|\to 9$ 激励执行器与负载跌落 10 倍压缩。
### 互动升级点
结合 `3-5-fig-01-sensitivity-noise-cruise.webp` 三拍剖析频域冲突与时域响应。

## step-06｜随堂快检 1：系统型别与静态误差系数辨析
### 静态承载内容
围绕新对象核查开环尾一标准型、系统型别与静态误差系数计算。
### 互动升级点
`live-poll-arena` 匿名四选一随堂快检，讲义锁定单一中性节，提交后等待教师揭晓。

## step-07｜两步误差计算法、动态级数与 PI / 滞后补偿对照
### 静态承载内容
对照给定稳态误差两步判稳流程与动态泰勒级数，并比较 PI 提型消差 vs 滞后保型增增益。
### 互动升级点
`dual-compare-stage` 双栏对照三拍联动 `3-5-fig-01-sensitivity-noise-cruise.webp`。

## step-08｜远洋船舶定速巡航工程权衡实验台（4 拍实测）
### 静态承载内容
基于共享船舶巡航计算面板实测固定开环、纯比例 `K=4.5/10` 与扰动前馈+温和反馈 4 拍的逆风掉速与噪声突变权衡。
### 互动升级点
切换 `shipMode` 与反馈增益 `K` 四拍预设联动实时柱状对照与约束达标徽章。

## step-09｜扰动稳态误差与积分环节位置效应
### 静态承载内容
依托图 3-5-2(a) 解剖同极点 $s^2+s+9=0$ 下积分置上游 $G_1$ 归零 vs 仅置下游 $G_2$ 残差 $-1/9$。
### 互动升级点
`split-visual-explain` 三拍厘清参考通道与扰动通道差异及反馈串积分风险。

## step-10｜主副回路串级抗扰与稳准折中工程权衡
### 静态承载内容
依托图 3-5-2(b) 讲解串级快速副环将二次扰动峰值由 `0.361` 压至 `0.033` 并拓宽外环稳定窗口至 `0<k<101`，收束五大稳准工具。
### 互动升级点
`split-visual-explain` 三拍剖析串级前提、稳定窗口拓宽与稳定性重校纪律。

## step-11｜软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本
### 静态承载内容
展示 10 行双兼容脚本同步输出有限摄动 `-2.439%`、上游/下游扰动误差、串级峰值 `0.361/0.033` 及 II 型极点。
### 互动升级点
`code-walkthrough-stage` 三拍高亮条件加载 `control` 包与三组核验代码块。

## step-12｜后测综合验收：有限摄动、扰动积分位置与低频补偿
### 静态承载内容
三道全新算例后测分别检验负载跌落与有限摄动重算、扰动点上下游积分残差计算与两类低频补偿方案辨析。
### 互动升级点
`live-poll-arena` 三节拍自动切题、严格防剧透锁定与错因分布统计。

## step-13｜本讲总结与 3-6 频域判稳 / 3-10 读图实验衔接预告
### 静态承载内容
汇总灵敏度恒等式、型别与两步误差、积分位置与串级、稳准折中四象限清单，衔接 3-6 与 3-10。
### 互动升级点
`summary-infograph-hub` 四象限全景知识图谱与四张带走清单卡片两拍收束。
