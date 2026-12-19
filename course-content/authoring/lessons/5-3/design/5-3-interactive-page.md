# 5-3 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`5-3`（`unit-5-3-mass-coordination-chain`）
- **标题**：`5-3：从单回路控制到复杂自主系统链路`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、7 道客观题 + 1 张 `step-08` `parameter.set` 题卡，`open_browse: "teacher_toggle"`）
- **已批准插图 SHA-256（未改动）**：
  - `5-3-fig-01-mpc-and-rl-entry-map.webp`: `69351312f5249a89d406607bc425c6f976f2414bec3ff4835eec03525c3d19da`
  - `5-3-fig-02-ship-heading-antiwindup.webp`: `945a97fe29bd9fc647da8d0446b7039f6b758b1fc83b9d586b67f7d2aed7af3c`
  - `5-3-fig-03-mass-architecture-and-safety.webp`: `6b4667b3a60f17c2ee633f79d01c23bac8b7c9ed75fc8a767341c9a64735f68e`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `### 1.1 多变量硬约束模型预测控制（MPC）迁移` | 公式推导 | DP 耦合模型 `(5-3-1)` 与硬走廊 `|x2|≤0.12` | `step-04` | `formula-assembly-theater` | 三拍推导 | 式 `(5-3-1)` | 含耦合系数与避限前后值 |
| `### 1.2 弱模型数据驱动控制与强化学习进入条件` | 图像+定义 | 图 `5-3-1` 进入条件地图与 RL 合法区/误区 | `step-05` | `split-visual-explain` | 三拍精读 | `5-3-fig-01` | 仅挂 `5-3-fig-01` |
| `### 2.1 船舶航向 PID 超前校正与舵机抗饱和案例` | 图像+表 | ±35°/±5°/s 双限幅 `116.59%→29.08%` | `step-07` | `split-visual-explain` | 三拍精读 | `5-3-fig-02` | 仅挂 `5-3-fig-02` |
| `### 2.2 海上自主水面船舶（MASS）分层链路架构` | 架构图 | 四层协同与 OOD 安全屏障 | `step-09` | `split-visual-explain` | 三拍精读 | `5-3-fig-03` | 仅挂 `5-3-fig-03` |
| `## 三、经典鲁棒控制与数据驱动策略安全性选型` | 双栏对账 | 表 `5-3-2` 五维路线对照 | `step-10` | `dual-compare-stage` | 原生双栏 | 表 `5-3-2` | 非空双栏 |
| `## 附录：Octave 船舶航向双限幅抗饱和核心验证脚本` | 代码复算 | 10 行脚本复核 PID 裕度与双限幅抗饱和 | `step-11` | `code-walkthrough-stage` | 3 拍高亮 | `lab_5_3_ship_heading_antiwindup.m` | EXIT 0 |
