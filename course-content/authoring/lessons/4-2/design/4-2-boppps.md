# 4-2 BOPPPS 教案（2026 精简重构版）

- **课次**：`4-2`（`unit-4-2-controller-selection-first-start`）
- **标题**：`4-2 灵敏度守恒极限、水床效应与频域回路成形设计`
- **课型 / 学时**：理论讲授课 / 90 分钟（`5400s`）
- **知识图谱**：2026 精简版（`5` 项新增：`KP-270..KP-274`；`KP-275` 已移至 `ext-6-1`）

| 环节 | 幕次 | 时长 | 教学动作与核心产出 |
| --- | --- | :---: | --- |
| **B｜Bridge-in** | `step-01` | 4 min | 三行管线引出“拿掉限幅后性能依然受守恒律制约”的核心矛盾。 |
| **O｜Objective** | `step-02` | 4 min | 四柱路线图明确 Gang of Four、水床积分、$M_s$ 禁区圆盘与三频段 Loop Shaping 目标。 |
| **P₁｜Pre-assessment** | `step-03` | 6 min | 3 道单选前测检查扰动/噪声冲突、纯滞后判稳与双裕度基线。 |
| **P₂｜Participatory** | `step-04` | 8 min | 三行公式剧场预览 $S+T\equiv 1$、Bode 水床积分（强调内部稳定与相对阶 $\ge 2$）与 $M_s$ 兜底不等式。 |
| **P₂｜Participatory** | `step-05` | 11 min | 精读 `4-2-fig-01`：对比稳定/不稳定水床积分、倒立摆夹逼与 $M_s$ 禁区圆盘。 |
| **P₂｜Participatory** | `step-06` | 5 min | 课堂快投：常规 Bode 图对数横轴目测面积为何错判水床守恒？ |
| **P₂｜Participatory** | `step-07` | 9 min | 双栏卡片对比带宽夹逼经验界 vs 绝对内插下界、$M_s$ 门槛与双裕度底线。 |
| **P₂｜Participatory** | `step-08` | 11 min | 三阶航向标杆实时 Bode/Nyquist 增益微调实验台（体验低/中/高增益水床抬峰与超调权衡）。 |
| **P₂｜Participatory** | `step-09` | 10 min | 揭晓 `4-2-fig-02`：三阶标杆 Loop Shaping 包络、Gang of Four 联合校核与 $0.5C/1.0C/2.0C$ 权衡。 |
| **P₂｜Participatory** | `step-10` | 6 min | 表 4-2-3 四灵敏度全谱特征点对账（低频边、$\omega_c$、$M_s$ 峰点、高频边）。 |
| **P₂｜Participatory** | `step-11` | 5 min | 精读 MATLAB/GNU Octave 双兼容复算脚本。 |
| **P₃｜Post-assessment** | `step-12` | 6 min | 3 道单选结课后测（水床坐标与前提、$p=2,z=3$ 内插下界、$M_s=1.50$ 双裕度兜底）。 |
| **S｜Summary** | `step-13` | 5 min | 四象限总结图收束本节验收产出，衔接 `4-3` 三层控制架构选型。 |
