# 5-2 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`5-2`（`unit-5-2-nonlinear-analysis-entry`）
- **标题**：`5-2：非线性系统的最小分析入口`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、7 道客观题 + 1 张 `step-08` `parameter.set` 题卡，`open_browse: "teacher_toggle"`）
- **已批准插图 SHA-256（未改动）**：
  - `5-2-fig-01-phase-plane-singularities-and-relay.webp`: `d74cbdf067730529ad89fa2411a94f78883d38f0d4d47113fc23a4d70e6b80da`
  - `5-2-fig-02-describing-function-verification.webp`: `4596c80a641f853e0f87d29fc1084c6caf601ff0473aa65592a667553b996d78`
  - `5-2-fig-03-circle-popov-and-switching.webp`: `6deda91452c9435c2b7eacf6f317101c2636142ce5b621e219ab6ac1a09fe424`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、局部线性化的局限与非线性分析两条核心入口` | 概念+公式 | 谐波线性化前提与精确线性化边界 | `step-04` | `formula-assembly-theater` | 3 拍高亮公式 | 式 (5-2-1)/(5-2-4) | 零剧透 |
| `## 三、奇点全景、开关线分区与伪线性化桥梁` | 图像 | 六类奇点与微分倾转消振（0.5407→0.0611） | `step-05` | `split-visual-explain` | 三拍精读 | `5-2-fig-01` | 仅挂 `5-2-fig-01` |
| `### 4.1 描述函数交点判稳与自激振荡预测` | 图像 | 负倒轨迹交点 `(0.54213, 4.04332)` 与过零核验 | `step-07` | `split-visual-explain` | 三拍精读 | `5-2-fig-02` | 仅挂 `5-2-fig-02` |
| `### 4.2 卢里圆判据、$\alpha$ 阶逆系统与波波夫判据` | 图像 | 圆盘、波波夫余量 `0.060757` 及误差门控变阻尼/时间最优 | `step-09` | `split-visual-explain` | 三拍精读 | `5-2-fig-03` | 仅挂 `5-2-fig-03` |
| `### 4.3 精确过零仿真核验` | 双栏对账 | 表 `5-2-1` DF vs 亚步过零与严格判据 | `step-10` | `dual-compare-stage` | 原生双栏 | 表 `5-2-1` | 非空双栏 |
| `## 附录：Octave 描述函数交点、过零检测与波波夫余量验证脚本` | 代码复算 | 10 行 Octave 脚本实跑 | `step-11` | `code-walkthrough-stage` | 3 拍高亮 | `lab_5_2_nonlinear_analysis.m` | EXIT 0 |
