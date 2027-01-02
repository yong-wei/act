# 4-6 互动课页面蓝图（2026 精简重构版 Classroom 2.0）

- **课次**：`4-6`（`unit-4-6-fixed-structure-boundary-structural-encoding`，既有路由保持不变）
- **标题**：`4-6 前沿工程设计范式：多目标约束权衡、多工况热启动寻优与 AI 合规复核`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、23 模块、7 道合约题 + 2 道讲义自测）
- **归属 KP（3 项）**：`KP-180`, `KP-181`, `KP-183`（原 `KP-179` 典型 I/II 型已归位 `4-4`）
- **已批准插图 SHA-256**：
  - `4-6-fig-01-pareto-multiscenario-and-opt.webp`: `f86958a624d2f8b9c681a00f55fb0607c69558c577184548ec0e972eb25e245f`
  - `4-6-fig-01-pareto-multiscenario-and-opt.pdf`: `a415546b5aa2dc108e9f544c825f9ac21039ef7ecfee41a6b159e7702371dd3e`
  - `4-6-fig-02-ai-compliance-and-counterexamples.webp`: `2a64db5076c8ed4f1bb7cfc5a609fc80eca0f026d26d04188d334c33bc63c79a`
  - `4-6-fig-02-ai-compliance-and-counterexamples.pdf`: `c37167062a6c071d46d64feee3cc3003a30fc58cd6c28fffaf0daa88fbbdf7a1`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、从经典整定到优化视角：现象先于术语` | 现象+公式 | 光滑参考变化率 `u'(0+)`、`E_viol` 速率越界与三条核心式 | `step-01` / `step-04` | `hero-media-bridge` / `formula-assembly-theater` | 3 拍公式装配 | `s04-formula` | 沿用滤波 PID 思路切换新对象 |
| `## 二、硬约束 Pareto 前沿与多工况工程鲁棒筛选` | 表格+图像 | `{S0, S+, S-}` 联合筛选、`P4` 越界出局与有限抽检边界 | `step-05` / `step-06` | `split-visual-explain` / `live-poll-arena` | 图 `4-6-1` 三拍精读 + 快投 | `4-6-fig-01-pareto-multiscenario-and-opt.webp` | 仅挂载 `4-6-fig-01` |
| `## 三、固定结构非凸寻优与经典可行热启动` | 双栏+实验 | 表 4-6-1 核验、`P2→P_rob` 6 步降幅 `29.84%`、三阶标杆 4 拍探索 | `step-07` / `step-08` | `dual-compare-stage` / `compute-lab-stage` | `left/right` 对照 + `bode_nyquist_lab` | 表 4-6-1 | 区分内部解与四位展示解 |
| `## 四、AI 辅助控制设计五要素提示与四道合规复核闸门` | 图像+双栏 | 五要素契约、表 4-6-2 同一缺陷候选器四闸留痕、RHP 留数 `+0.1170` | `step-09` / `step-10` | `split-visual-explain` / `dual-compare-stage` | 图 `4-6-2` 三拍精读 + `left/right` | `4-6-fig-02-ai-compliance-and-counterexamples.webp` | 闸门四标明条件通过 |
| `## 附录：GNU Octave 核心指标复算节选脚本` | 代码复算 | 10 行脚本复算多工况 `P_rob/P4`、`|CS|` 与 RHP 留数 | `step-11` | `code-walkthrough-stage` | 3 拍行高亮 | `lab4_6_multiscenario_and_ai_audit.m` | EXIT 0 |
