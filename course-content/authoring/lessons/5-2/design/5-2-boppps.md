# 5-2 BOPPPS 教学设计（2026 版）

- **课次**：`5-2`（讲授 / 2 学时 / `90 min` / `5400 s`）
- **标题**：`5-2：非线性系统的最小分析入口`
- **浏览控制**：默认 `open_browse: "teacher_toggle"`；`step-01..06` 与 `step-12` 均启用 `anti_spoiler: true`。
- **B · Bridge-in（`step-01`, 6 min）**：局部线性化失效场景导入（死区拐点不可微、大信号跨切换面）。
- **O · Objective（`step-02`, 4 min）**：四阶段路线图（相平面 → 描述函数 → 严格判据 → 切换仿真核验）。
- **P1 · Pre-assessment（`step-03`, 6 min）**：3 道匿名自检单选题。
- **P2 · Participatory Learning（`step-04..11`, 61 min）**：
  - `step-04`（7 min）：描述函数定义与滞环负倒轨迹核心公式装配
  - `step-05`（9 min）：图 `5-2-1` 六类奇点全景与微分倾转开关消振
  - `step-06`（5 min）：匿名快投——描述函数交点沿着振幅增大方向穿出包围区代表什么？
  - `step-07`（7 min）：图 `5-2-2` 负倒轨迹交点 `(0.54213, 4.04332)` 与亚步过零核验
  - `step-08`（9 min）：三阶对象 `G4(s)=28k/[(s+1)(s+2)(s+3)]` 四拍逼近 Hurwitz 边界（`allowSubmit: true`, `parameter.set`）
  - `step-09`（9 min）：图 `5-2-3` 圆判据/波波夫独立坐标、时间最优抛物线与变阻尼切换
  - `step-10`（7 min）：表 `5-2-1` 描述函数 vs 亚步过零仿真与严格判据双栏对照
  - `step-11`（8 min）：严格 10 行 GNU Octave 脚本实跑复现 DF 交点、波波夫最小余量 `0.060757` 与圆盘边界
- **P3 · Post-assessment（`step-12`, 8 min）**：3 道匿名后测单选题。
- **S · Summary（`step-13`, 5 min）**：四象限收束并衔接 `5-3` 深远海 MASS 与 MPC/RL 进入条件。
