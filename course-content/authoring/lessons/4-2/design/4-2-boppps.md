# 4-2 BOPPPS 教案（2026 版）

- **课次**：`4-2`（`unit-4-2-controller-selection-first-start`）
- **标题**：`4-2 灵敏度守恒极限、水床效应与频域回路成形设计`
- **课型 / 学时**：理论讲授课 / 90 分钟（`5400s`）
- **知识图谱**：2026 版（`6` 项新增：`KP-270..KP-275`；`3` 项复用：`KP-091, KP-143, KP-144`）

| 环节 | 幕次 | 时长 | 教学动作与核心产出 |
| --- | --- | :---: | --- |
| **B｜Bridge-in** | `step-01` | 3 min | 三行管线引出“拿掉限幅后性能依然受守恒律制约”的核心矛盾。 |
| **O｜Objective** | `step-02` | 3 min | 四柱路线图明确 Gang of Four、水床积分、$M_s$ 与 LQR/LQG 破缺目标。 |
| **P₁｜Pre-assessment** | `step-03` | 5 min | 3 道单选前测检查扰动/噪声冲突、纯滞后判稳与双裕度基线。 |
| **P₂｜Participatory** | `step-04` | 7 min | 三行公式剧场预览 $S+T\equiv 1$、Bode 水床积分与 $M_s$ 兜底不等式（零剧透）。 |
| **P₂｜Participatory** | `step-05` | 10 min | 精读 `4-2-fig-01`：对比稳定/不稳定水床积分、倒立摆夹逼与 $M_s$ 禁区圆盘。 |
| **P₂｜Participatory** | `step-06` | 5 min | 随堂预测投票：观测器构成 LQG 后，遭遇 $k=0.52$ 增益下跌会怎样？ |
| **P₂｜Participatory** | `step-07` | 8 min | 双栏卡片对比带宽夹逼经验界 vs 绝对内插下界、$M_s$ 门槛与双裕度底线。 |
| **P₂｜Participatory** | `step-08` | 11 min | 标量 LQG 实时 Bode/Nyquist 实验台（5 拍：$k=0.52, 0.60, 0.80, 1.00, 1.30$）。 |
| **P₂｜Participatory** | `step-09` | 9 min | 揭晓 `4-2-fig-02`：三阶标杆 Loop Shaping 包络与四灵敏度矩阵联合校核。 |
| **P₂｜Participatory** | `step-10` | 9 min | 揭晓卡尔曼单位圆盘破缺：$H=3$ 失稳 vs $H=30$ 恢复与高频噪声代价。 |
| **P₂｜Participatory** | `step-11` | 6 min | 3 拍逐行精读 MATLAB/GNU Octave 双兼容 10 行复算脚本。 |
| **P₃｜Post-assessment** | `step-12` | 8 min | 3 道单选结课后测（$p=2,z=3$ 内插下界、$M_s=1.50$ 双裕度、$H=6$ 减益边界）。 |
| **S｜Summary** | `step-13` | 6 min | 四象限总结图收束本讲验收产出，衔接 `4-3` 结构选型与 `ext-6-1`。 |

- **课程思政**：控制设计受守恒律与物理极限双重约束：没有凭空获得的免费性能，工程智慧在于守住安全红线并诚实交代频段代价。
- **课后核对**：讲义附录 `qc-4-2-waterbed-ms-lqg` 单选题，结合 `generate_2026_figures.m` 自行复算。
