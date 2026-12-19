# 4-8 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`4-8`（`unit-4-8-car-lab-residual-and-ai-diagnosis`）
- **标题**：`4-8 一体化实践：Car Lab 虚实偏差归因与 AI 协同诊断实战`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、23 模块、7 道合约题，`open_browse: "teacher_toggle"`）
- **已批准插图 SHA-256（未改动）**：
  - `4-8-fig-01-carlab-sim2real-residuals.webp`: `b81591a89d4192f50a92e6732dde3c8f7d73e4a3fec07a753f2313144cf4a31c`
  - `4-8-fig-01-carlab-sim2real-residuals.pdf`: `f5c303bb7ab5b8a98048c650f094aa0faf88e11ab4e59aa5d906561a166f8f4b`
  - `4-8-fig-02-ai-counterexample-diagnosis.webp`: `e959fa7c4c15aecbbed3983900b03befa5a54044ad6630c9bda5ebb4a651e1ef`
  - `4-8-fig-02-ai-counterexample-diagnosis.pdf`: `f1fc0ca181a9b597687783eefdd9435c9cf496481cd7dc1be729635fadce2dcb`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、三层边界澄清：实车实测、教学剥离模型与船舶域迁移` | 边界+公式 | 三层证据界限与延时容限/静差公式 | `step-04` | `formula-assembly-theater` | 3 拍逐行公式装配 | 式 `τmax=γ/ωc` | 不混淆口径 |
| `## 二、Car Lab 实测残差统计与机理三因素逐层剥离` | 图像+表格 | 80 帧残差统计与表 `4-8-1` | `step-05` | `split-visual-explain` | 3 拍精读子图 (a)(b)(c) | `4-8-fig-01` | 仅挂 `4-8-fig-01` |
| `## 三、AI 激进方案反例诊断：高频增宽如何摧毁延时容限` | 反例+图像 | `(45,12)` 2.59× 坍塌与 85 ms 失稳 | `step-09` | `split-visual-explain` | 3 拍精读子图 (a)(b)(c) | `4-8-fig-02` | 仅挂 `4-8-fig-02` |
| `## 四、向多目标硬约束寻优与安全裁决闭环衔接` | 对照+铁律 | 安全基线 vs AI 激进与三步铁律 | `step-10` | `dual-compare-stage` | 原生 `left/right` 双栏 | 三步铁律 | 非空双栏 |
| `## 附录：Octave 延时容限与虚实偏差同口径复算脚本` | 代码复算 | 10 行核心复算脚本与输出 | `step-11` | `code-walkthrough-stage` | 3 拍代码行高亮 | `lab_4_8_sim2real_residuals.m` | Octave EXIT 0 |

## step-01｜虚实偏差归因导入
### 静态承载内容
理想仿真与实测曲线偏离及三层证据界限。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮。

## step-02｜学习目标与课堂路线图
### 静态承载内容
4 条学习目标与四阶段诊断路线。
### 互动升级点
原生四阶段 `roadmap` 图。

## step-03｜随堂前测（3 题）
### 静态承载内容
偏置口径、纯延时相移与参数漂移基础题。
### 互动升级点
匿名三题防剧透。

## step-04｜延时容限与静差公式装配
### 静态承载内容
有效相角裕度、延时容限与增益跌落静差放大公式。
### 互动升级点
3 拍高亮公式剧场。

## step-05｜图 4-8-1 遥测残差与三因素剥离
### 静态承载内容
80 帧实测统计、三因素剥离与船舶偏差相频曲线。
### 互动升级点
仅挂 `4-8-fig-01` 三拍精读。

## step-06｜课堂快投：盲目加大 PD 增益的风险评估
### 静态承载内容
强滞后工况下提高 PD 增益的动态趋势判断。
### 互动升级点
匿名快投零剧透。

## step-07｜Car Lab 剥离与船舶失配双栏对照
### 静态承载内容
表 `4-8-1` 定量退化指标对照。
### 互动升级点
原生 `left/right` 双栏对照。

## step-08｜驱逐舰含舵机寄生惯性增益扫频实验
### 静态承载内容
`L_d(s)=2.16k/[s(0.25s+1)(0.2s+1)(0.15s+1)]` 四工况。
### 互动升级点
`bode_nyquist_lab` 4 拍 `k=0.5/0.8/1.0/1.4`（步进 `0.1`）实时验证。

## step-09｜图 4-8-2 AI 激进方案反例诊断
### 静态承载内容
`2.59×` 容限坍塌、`85 ms` 失稳与柱状门槛对照。
### 互动升级点
仅挂 `4-8-fig-02` 三拍精读。

## step-10｜安全基线 vs AI 激进方案与三步铁律
### 静态承载内容
`(10, 4.24)` vs `(45, 12)` 指标对比与三步诊断顺序。
### 互动升级点
原生 `left/right` 双栏对照。

## step-11｜GNU Octave 复算工作坊
### 静态承载内容
10 行延时容限与船舶退化复算脚本。
### 互动升级点
三拍行高亮，实跑 EXIT 0。

## step-12｜随堂后测（3 题）
### 静态承载内容
3 道中性复盘单选题。
### 互动升级点
匿名防剧透与闭票讲评。

## step-13｜单元总结与 4-9 衔接
### 静态承载内容
虚实归因四象限收束与 `4-9` Pareto 多目标衔接。
### 互动升级点
原生四象限总结图（中心圆「偏差归因」）。
