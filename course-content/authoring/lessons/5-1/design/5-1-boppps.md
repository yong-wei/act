# 5-1 BOPPPS 教学设计（2026 版）

- **课次**：`5-1`（讲授 / 2 学时 / `90 min` / `5400 s`）
- **标题**：`5-1：线性主干的边界：饱和、死区、滞回、切换与模型失配`
- **浏览控制**：默认启用 `open_browse: "teacher_toggle"` 教师步进放行；`step-01..06` 与 `step-12` 均启用 `anti_spoiler: true`。
- **B · Bridge-in（`step-01`, 6 min）**：中性引入 Car Lab ±50°/±12V/PWM 死区与船舶 ±35° 满舵及模型漂移实景。
- **O · Objective（`step-02`, 4 min）**：四阶段路线图（本质特征 → 五类非线性 → 积分饱和 → 双防线抗饱和）。
- **P1 · Pre-assessment（`step-03`, 6 min）**：3 道匿名自检单选题（叠加失效、饱和静态幅值比、死区对小误差影响）。
- **P2 · Participatory Learning（`step-04..11`, 61 min）**：
  - `step-04`（7 min）：三条核心映射公式装配（对称饱和、死区、Clamping / Back-calculation）
  - `step-05`（9 min）：图 `5-1-1` 四类硬非线性静态与动态特征全景精读
  - `step-06`（5 min）：匿名快投——触及正饱和但误差转负时 Clamping 是否继续停积（闭票前零剧透）
  - `step-07`（7 min）：图 `5-1-2` 条件稳定饱和降增益失稳与 Car Lab 低速爬行验证
  - `step-08`（9 min）：线性积分对象 `G(s)=k/[s(2s+1)]` 四拍增益扫频实验（`allowSubmit: true`, `parameter.set` 快照）
  - `step-09`（9 min）：图 `5-1-3` 积分饱和（85.29%）vs Clamping（22.02%）与回算 `Tt` 敏感性
  - `step-10`（7 min）：表 `5-1-1` 双栏对比与纯 PI `Tt>0` 工程选型防线
  - `step-11`（8 min）：10 行 GNU Octave 脚本实跑复现表 `5-1-1` 全部 5 组定量输出
- **P3 · Post-assessment（`step-12`, 8 min）**：3 道匿名后测题（条件稳定失稳机理、齿隙迟滞相位效应、纯 PI 回算 `Tt>0` 边界）。
- **S · Summary（`step-13`, 5 min）**：四象限收束线性边界，衔接 `5-2` 相平面、描述函数、圆判据与波波夫判据。
