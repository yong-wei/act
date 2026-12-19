# 单元 3-5 BOPPPS 教学设计（2026 版 Classroom 2.0）

- **课程单元**：`3-5`（`unit-3-5-zero-dynamic-improvement`）
- **课名**：`3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析`
- **总学时**：90 分钟（`5400` 秒，`13` 幕完整互动节奏：`B 5m + O 4m + P1 5m + P2 60m + P3 11m + S 5m`）
- **先修与后修衔接**：承接 `3-1`（劳斯判据与稳态先决判稳）、`3-2`（根轨迹）、`3-3`（主导极点）与 `3-4`（近原点偶极子直流增益放大）；为 `3-6`（复频域稳定性判据与开环频率响应分析）与 `3-10`（全频段 S/T 读图与高阶串级交互一体化收官）奠定基础。本讲严守概念边界，不提前引入后续频域稳定判据或非线性专有名词。

## 一、BOPPPS 六段课时与 13 幕结构

| 阶段 | 幕次 | 时长 | 核心内容与教学活动 | 版式 |
|---|---|---|---|---|
| **Bridge-in** | `step-01` | 5 min (`300s`) | 场景导入：为什么不能把前向增益拧到无穷大“一劳永逸” | `hero-media-bridge` |
| **Objective** | `step-02` | 4 min (`240s`) | 四阶学习目标（S/T 冲突、型别与误差计算、扰动积分位置与串级抗扰、稳准折中）与 3-6/3-10 边界分工 | `split-visual-explain` |
| **Pre-assessment** | `step-03` | 5 min (`300s`) | P1 先修基线双题（劳斯判稳先决条件与近原点偶极子性质，严格防剧透） | `live-poll-arena` |
| **Participatory (P2-A 22m)** | `step-04` | 8 min (`480s`) | Bode 灵敏度函数 $S_G^F=S(s)$、$S_H^F=-T(s)$、复恒等式 $S+T\equiv 1$、有限摄动与误差坐标/型别 $\nu$（`### 1.1` / `1.2`） | `formula-assembly-theater` |
| **Participatory (P2-A 22m)** | `step-05` | 9 min (`540s`) | 抗扰—抑噪根本冲突、执行器高频噪声激励 $|CS|$ 及巡航/调速开闭环对比（`3-5-fig-01`） | `split-visual-explain` |
| **Participatory (P2-A 22m)** | `step-06` | 5 min (`300s`) | 随堂快检 1：开环尾一标准型、系统型别与静态误差系数辨析 | `live-poll-arena` |
| **Participatory (P2-B 16m)** | `step-07` | 8 min (`480s`) | 深度对照：给定稳态误差两步法（含 II 型劳斯先决判稳）、动态误差系数级数与 PI vs 滞后低频补偿 | `dual-compare-stage` |
| **Participatory (P2-B 16m)** | `step-08` | 8 min (`480s`) | 实时实验台：远洋船舶定速巡航工程权衡（`ship_cruise_static_lab`）4 拍实测逆风掉速与噪声控制量冲突 | `compute-lab-stage` |
| **Participatory (P2-C 22m)** | `step-09` | 8 min (`480s`) | 同极点 $s^2+s+9=0$ 下扰动点上游 $G_1$ vs 下游 $G_2$ 积分稳态误差分化（`3-5-fig-02(a)`） | `split-visual-explain` |
| **Participatory (P2-C 22m)** | `step-10` | 6 min (`360s`) | 主副回路串级控制抗内环二次扰动（`0.361 → 0.033`，窗口拓宽至 `0<k<101`）与稳准折中（`3-5-fig-02(b)`） | `split-visual-explain` |
| **Participatory (P2-C 22m)** | `step-11` | 8 min (`480s`) | MATLAB 与 GNU Octave 双兼容 10 行验证脚本：复现有限摄动 `-2.439%`、上游/下游扰动稳态误差、串级峰值与 II 型极点 | `code-walkthrough-stage` |
| **Post-assessment** | `step-12` | 11 min (`660s`) | P3 后测综合三题（全新算例检验负载跌落与有限摄动重算、扰动点积分位置稳态残差与低频补偿综合辨析） | `live-poll-arena` |
| **Summary** | `step-13` | 5 min (`300s`) | 四象限全景收束（S/T 恒等式、型别与两步误差、积分位置与串级、稳准折中工具箱）与 3-6/3-10 预告 | `summary-infograph-hub` |
