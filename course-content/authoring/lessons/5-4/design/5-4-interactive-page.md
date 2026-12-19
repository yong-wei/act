# 5-4 互动课页面蓝图（2026 版 Classroom 2.0 / 考核 7）

- **课次**：`5-4`（`unit-5-4-data-driven-mpc-transition`，兼容别名 `5-4-v2026` / `unit-5-4-conflict-decision-quiz7-2026`）
- **标题**：`5-4：从模型驱动到数据驱动`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、7 道客观题 + 1 张 `step-08` `parameter.set` 题卡，`open_browse: "teacher_toggle"`）
- **已批准插图 SHA-256（未改动）**：
  - `5-4-fig-01-mass-conflict-comparison.webp`: `95a5485eccfe2b8f6c46391264df78ed3f4234a40437da155334d70c42769e7e`
  - `5-4-fig-02-route-tradeoff-and-safety-gate.webp`: `20806b5a48e00d654adf09cec487e45ebffb93fed3b8d9ec5aa6ebc292cea2ca`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、双场景“对称同题竞技场”与单变量消融实验设定` | 模型与约束 | MASS/Car Lab 硬约束与五路线设定 | `step-04` | `formula-assembly-theater` | 三拍装配 | 场景 A/B | 含扰动与信息成本 |
| `## 二、真实约束冲突实算对比与失效物理机理定位` | 图像+对照 | 五套控制器实算波形不截断 | `step-05` | `split-visual-explain` | 三拍精读 | `5-4-fig-01` | 仅挂 `5-4-fig-01` |
| `## 三、人工智能风险漏洞审计四步流水线与安全裁决签署` | 图像+表 | AI 漏洞驳回清单与四步裁决 | `step-07` | `split-visual-explain` | 三拍精读 | `5-4-fig-02` | 仅挂 `5-4-fig-02` |
| `### 六列对照表复核说明` | 双栏对账 | 表 `5-4-1` 带保护 vs 无保护 | `step-09` | `dual-compare-stage` | 原生双栏 | 表 `5-4-1` | 非空双栏 |
| `### 2.1 四条可复算核心工程认知` | 要点卡片 | 消融/实时预算/OOD/安全优先 | `step-10` | `split-visual-explain` | 两拍梳理 | 2.1 四认知 | 非形式化 CBF 声明 |
| `## 附录：Octave 双场景单变量抗饱和消融实时复算脚本` | 代码复算 | 10 行 Octave 复核 MASS 消融 | `step-11` | `code-walkthrough-stage` | 3 拍高亮 | `lab_5_4_safety_comparison.m` | EXIT 0 |
