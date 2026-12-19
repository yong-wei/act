# 5-3 BOPPPS 教学设计（2026 版）

- **课次**：`5-3`（讲授 / 2 学时 / `90 min` / `5400 s`）
- **标题**：`5-3：从单回路控制到复杂自主系统链路`
- **浏览控制**：默认 `open_browse: "teacher_toggle"`；`step-01..06` 与 `step-12` 均启用 `anti_spoiler: true`。
- **B · Bridge-in（`step-01`, 6 min）**：半潜 DP 耦合硬约束与 MASS 复杂海况挑战导入。
- **O · Objective（`step-02`, 4 min）**：四阶段路线图（进入条件 → 船舶双限幅抗饱和 → MASS 分层 → 安全选型）。
- **P1 · Pre-assessment（`step-03`, 6 min）**：3 道匿名自检单选题。
- **P2 · Participatory Learning（`step-04..11`, 61 min）**：
  - `step-04`（7 min）：DP 耦合离散状态模型 `(5-3-1)`、硬走廊 `|x2|≤0.12` 与独立 PI vs 硬约束 MPC 对比
  - `step-05`（9 min）：图 `5-3-1` DP 避限对比、控制路线进入条件地图与弱模型数据驱动/RL 合法区
  - `step-06`（5 min）：匿名快投——船舶大角转向遇双限幅时保留积分却无抗饱和的闭环后果预判（零剧透）
  - `step-07`（7 min）：图 `5-3-2` 船舶自动舵双限幅抗饱和（116.59%→29.08%）与表 `5-3-1`
  - `step-08`（9 min）：Nomoto 航向 `G_ship(s)=0.18k/[s(8s+1)]` 四拍增益扫频（`allowSubmit: true`, `parameter.set`, `initialParams.T=8.0`）
  - `step-09`（9 min）：图 `5-3-3` MASS 四层协同架构、USV/AUV 与 IMO MASS 边界及安全闸门
  - `step-10`（7 min）：表 `5-3-2` 五维路线结构化双栏对照与安全屏障底线
  - `step-11`（8 min）：严格 10 行 Octave 脚本复核线性 PID 裕度与船舶双限幅抗饱和输出
- **P3 · Post-assessment（`step-12`, 8 min）**：3 道匿名后测单选题。
- **S · Summary（`step-13`, 5 min）**：四象限收束并衔接 `5-4` 考核 7 同题竞技与安全裁决。
