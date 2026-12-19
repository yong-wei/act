# Classroom 2.0 互动页面设计蓝图 | 3-9 实验：零点改善、局部负反馈与 Car Lab 平衡内环挑战

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-9` 一体化实验课 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-9-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-9-handout.md` 及 12 张复用知识卡（`KP-051, KP-073, KP-074, KP-075, KP-115, KP-076, KP-133, KP-085, KP-137, KP-138, KP-141, KP-143`）对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 三项综合实验主线与核心追问引入（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶段路线图与归一化模型边界（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 极点实部与开环右半极点计数（2 拍 2 题） | `quiz_group`（`card-pre-3-9-1..2`） |
| `step-04` | P2 推导 | `## 一` / `### 3.1` | `formula-assembly-theater` | 四版本闭环传函、分离工况与一般镇定条件（3 拍） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `### 1.2` | `split-visual-explain` | 图 3-9-1（观察版）精读：无答案标注防剧透（3 拍） | `3-9-fig-01-four-version-blind.webp` |
| `step-06` | P2 快检 | `### 1.2b` | `live-poll-arena` | 随堂预测：同极点下误差带收稳顺序（2 拍 1 题） | `single_choice`（`card-qk1-3-9-1`） |
| `step-07` | P2 对比 | `### 1.2c` | `dual-compare-stage` | 表 3-9-1 四版本全指标与 `35.5%` 峰值降幅（3 拍） | `content.rich`（双栏对比）+ 图 3-9-1 完整版 |
| `step-08` | P2 实验 | `### 3.1` | `compute-lab-stage` | Car Lab 比例缩放回路 `bode_nyquist_lab`（5 拍） | `bode_nyquist_lab` |
| `step-09` | P2 讲授 | `## 二` | `split-visual-explain` | RHP 非最小相位零点逆响应与带宽夹逼（3 拍） | `3-9-fig-02-car-lab-stabilization-challenge.webp` |
| `step-10` | P2 规程 | `### 3.2` | `split-visual-explain` | Car Lab 三步同参提交工作流（教师控节奏，3 拍） | `3-9-fig-02-car-lab-stabilization-challenge.webp` |
| `step-11` | P2 演练 | `## 附录` | `code-walkthrough-stage` | 10 行 MATLAB / GNU Octave 双兼容核心脚本（3 拍） | `content.rich`（10 行代码 3 拍） |
| `step-12` | P3 后测 | `### 3.4` | `live-poll-arena` | 3 题全新显式参数化迁移验收（3 拍 3 题） | `quiz_group`（`card-post-3-9-1..3`） |
| `step-13` | S 总结 | `## 本实验关键验收产出` | `summary-infograph-hub` | 四象限总结信息图、课后快测与 3-10 衔接（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 实验导入与核心问题` | 场景问题链 | 四版本对比、右半零点与开环不稳定引入 | `step-01` | `hero-media-bridge` | 原生三行流程卡聚焦 | `pipeline` 原生图 | 无前测泄题 |
| `### 0.2 实验目标与教学模型边界` | 目标与边界 | 四阶段路线与归一化线性模型边界声明 | `step-02` | `split-visual-explain` | 四柱路线图与目标列表 | `roadmap` 原生图 | 三视口零溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 二阶欠阻尼实部与右半极点计数 | `step-03` | `live-poll-arena` | 匿名双题防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、实验一：$P(s)=\frac{1}{s(s+1)}$ 四版本控制器同场对比` | 公式推导 | 两级对齐基准、四版本闭环传函（`bKp>a², bKd>0` 见 `### 3.1`） | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `### 1.2 实验结果对照与结构机理解析` | 曲线精读 | 单位阶跃与平滑指数给定两套分离工况（无答案观察版） | `step-05` | `split-visual-explain` | 结合无答案观察版三拍引导 | `3-9-fig-01-four-version-blind.webp` | 零提前剧透 |
| `### 1.2b 随堂预测：同极点误差带收稳顺序（不含题解提示）` | 随堂预测 | 误差 PD 与测速反馈在 `±5%` 误差带收稳快慢预测 | `step-06` | `live-poll-arena` | 匿名预测防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 1.2c 四版本全指标揭晓与峰值降幅核对` | 数据揭晓 | 表 3-9-1 全指标、`2.983 vs 2.072 s`、`35.5%` 降幅 | `step-07` | `dual-compare-stage` | 双栏结构对比 + 图 3-9-1 | `3-9-fig-01-four-version-comparison.webp` | 对齐 Octave |
| `### 3.1 开环极点诊断、一般镇定公式与 Nyquist $R=P=1$ 验证` | 交互实验 | Car Lab 比例缩放 `bode_nyquist_lab` 五拍实测 | `step-08` | `compute-lab-stage` | 滑块扫 `k` 观包围数与裕度 | `bode_nyquist_lab` | 实测 WASM |
| `## 二、实验二：RHP 非最小相位零点双向对照实验` | 机理对照 | 逆响应 `-0.0464→-0.4065`、`0<K<z`、`ωc,max` 收缩 | `step-09` | `split-visual-explain` | 结合图 3-9-2(c) 三拍剖析 | `3-9-fig-02-car-lab-stabilization-challenge.webp` | 对齐 Octave |
| `### 3.2 三步可核验提交清单与验收标准` | 提交规程 | 教师控节奏三步同参记录与 `t_rec=2.4924 s` | `step-10` | `split-visual-explain` | 结合图 3-9-2(a)(b) 三拍 | `3-9-fig-02-car-lab-stabilization-challenge.webp` | 诚实工作流口径 |
| `## 附录：Octave 实验基准与数值复现参考（`lab3_9_benchmark.m`）` | 双兼容脚本 | 10 行精简核心脚本（PD/Tach/Lead、RHP、Car Lab；完整附录含基准 P） | `step-11` | `code-walkthrough-stage` | 10 行代码三拍逐段高亮 | `content.rich`（3 拍高亮） | Octave exit=0 |
| `### 3.4 后测综合验收作答须知（不含题解提示）` | 随堂后测 | 全新三题：`P=1/[s(s+2)]`、RHP `z=6/3/1.5`、`P=2/(s²-4)` | `step-12` | `live-poll-arena` | 3 节拍切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本实验关键验收产出` | 总结与自测 | 四象限总结信息图、课后快测与 3-10 衔接 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 项清单 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：同一对象下的速度、代价与开环失稳
### 静态承载内容
从纯比例阻尼瓶颈出发，引入三项递进综合实验与分离工况动机。
### 互动升级点
原生 `pipeline` 三行流程两拍聚焦，零提前剧透具体数值。

## step-02｜实验目标、路线图与教学模型边界
### 静态承载内容
明确四项可核验实验目标及归一化 Car Lab 线性教学模型边界声明。
### 互动升级点
原生 `roadmap` 四柱路线图与目标清单两拍高亮。

## step-03｜先修前测：极点实部与开环极点诊断
### 静态承载内容
先修基线两道独立选择题（`s²+2s+K=0` 与 `1/(s²-9)`）。
### 互动升级点
匿名投票与 `antiSpoilerLock` 抽屉锁定。

## step-04｜核心公式推导：四版本传函与一般镇定边界
### 静态承载内容
四版本闭环传递函数、平滑指数给定真有理控制量与一般不稳定二阶镇定充要条件。
### 互动升级点
三行公式剧场逐拍高亮关键因子。

## step-05｜图 3-9-1 精读：四版本同场阶跃与平滑给定控制量
### 静态承载内容
精读图 3-9-1 三幅子图，区分单位阶跃输出工况与平滑给定控制代价工况。
### 互动升级点
引导观察 `±5%` 误差带相对位置，不提前泄露 `step-06` 调节时间反转数值。

## step-06｜随堂预测：同极点结构下的误差带收稳顺序
### 静态承载内容
投票预测同极点 `-1±j` 下误差 PD 与测速反馈的 `±5%` 调节时间关系。
### 互动升级点
匿名单选预测与 `antiSpoilerLock` 抽屉锁定。

## step-07｜数据揭晓：表 3-9-1 四版本全指标与峰值降幅
### 静态承载内容
对照揭晓四版本精确指标、`2.983 vs 2.072 s` 反转及 `35.5%` 控制量峰值降幅。
### 互动升级点
双栏结构对比卡片联动图 3-9-1 复核。

## step-08｜Car Lab 实时频域实验台：包围数跳变与裕度边界
### 静态承载内容
扫动比例缩放因子 `k`（`Kp=3k, Kd=2k`），观察 `R_CCW = 0 → 1` 与 `γ = 30°` 边界。
### 互动升级点
`bode_nyquist_lab` 实时五拍预设（`0.30/0.50/1.00/1.50/2.00`），明确区分参考阶跃与扰动恢复曲线。

## step-09｜实验二：RHP 非最小相位零点双向对照
### 静态承载内容
固定闭环极点逆响应恶化（`-0.0464→-0.4065`）、开环稳定上界 `0<K<z` 与 `ωc,max` 收缩。
### 互动升级点
图 3-9-2(c) 三拍对照解析。

## step-10｜Car Lab 三步可核验提交工作流
### 静态承载内容
步骤 1（开环诊断）、步骤 2（闭环镇定与裕度）、步骤 3（同参扰动恢复与包络）。
### 互动升级点
诚实标定为教师控节奏分步记录/平台作业工作流。

## step-11｜软件实操预览：MATLAB / Octave 双兼容 10 行核心脚本
### 静态承载内容
10 行双兼容核心复算脚本及终端实测六项输出。
### 互动升级点
三拍逐段高亮代码行并核对数值。

## step-12｜随堂后测：全新参数独立迁移验收
### 静态承载内容
三道全新显式参数化传递函数工况检验。
### 互动升级点
匿名投票与 `antiSpoilerLock` 抽屉锁定。

## step-13｜总结回顾：四象限全景图与 3-10 衔接
### 静态承载内容
四象限工程要点总结、课后诊断快测 `qc-3-9-four-version-and-car` 与 3-10 预告。
### 互动升级点
原生 `infograph` 四象限全景与四项自查清单。
