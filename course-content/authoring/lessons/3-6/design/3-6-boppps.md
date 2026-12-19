# 单元 3-6 BOPPPS 教学设计（2026 版 Classroom 2.0）

- **课程单元**：`3-6`（`unit-3-6-zero-design-workshop`）
- **课名**：`3-6：奈奎斯特稳定判据、对数频率判据与稳定裕度`
- **总学时**：90 分钟（`5400` 秒，`13` 幕完整互动节奏：`B 5m + O 4m + P1 5m + P2 60m + P3 11m + S 5m`）
- **先修与后修衔接**：承接 `2-4`（奈氏图/Bode 图基础）、`3-1`（劳斯判据）、`3-2`（根轨迹）与 `3-5`（S/T 分频段权衡）；为 `3-7`（高阶判稳与纯时延综合对比）、`3-8` 与 `3-10`（全频段 S/T 读图与多穿越实验收官）奠定基础。本讲严守概念边界，不提前引入串联校正综合设计或非线性分析专有名词。

## 一、BOPPPS 六段课时与 13 幕结构

| 阶段 | 幕次 | 时长 | 核心内容与教学活动 | 版式 |
|---|---|---|---|---|
| **Bridge-in** | `step-01` | 5 min (`300s`) | 场景导入：不求闭环根、天然包容纯滞后，只看开环曲线如何一眼判稳？ | `hero-media-bridge` |
| **Objective** | `step-02` | 4 min (`240s`) | 四阶学习目标（奈氏围线、补弧判据、对数判据、双裕度与纯滞后上界）与 3-7/3-10 分工 | `split-visual-explain` |
| **Pre-assessment** | `step-03` | 5 min (`300s`) | P1 先修基线双题（三阶劳斯判稳与一阶惯性频响幅相基线，严格防剧透） | `live-poll-arena` |
| **Participatory (P2-A 22m)** | `step-04` | 8 min (`480s`) | 开环概略奈氏曲线、辐角原理 `R=P-Z` 与双裕度 `γ/h/Kg` 定义（`### 1.1 / 1.2 / 1.3`） | `formula-assembly-theater` |
| **Participatory (P2-A 22m)** | `step-05` | 9 min (`540s`) | 常规奈氏判据、纯滞后临界时滞与虚轴极点右半小圆补弧计数（`3-6-fig-01`） | `split-visual-explain` |
| **Participatory (P2-A 22m)** | `step-06` | 5 min (`300s`) | 随堂快检 1：含虚轴极点补弧正负穿越计数与双裕度前置前提辨析 | `live-poll-arena` |
| **Participatory (P2-B 16m)** | `step-07` | 8 min (`480s`) | 三阶标杆全链路求解：`K=4`（`γ=15.272°`, `Kg=4.861 dB`, `τ_crit=0.1135 s`）vs 劳斯/根轨迹同源验算 | `dual-compare-stage` |
| **Participatory (P2-B 16m)** | `step-08` | 8 min (`480s`) | 实时实验台：`bode_nyquist_lab` 4 拍实测 `K=2, 4, 7, 9` 三域联动响应与双裕度跃迁 | `compute-lab-stage` |
| **Participatory (P2-C 22m)** | `step-09` | 8 min (`480s`) | 对数频率稳定判据、`L(ω)>0 dB` 频段补线分类（`ν=1/2/3`）与频域条件稳定（`3-6-fig-02`） | `split-visual-explain` |
| **Participatory (P2-C 22m)** | `step-10` | 6 min (`360s`) | 双裕度联合判稳规范、前置前提与推荐工程区间 `γ∈[30°,60°], Kg≥6 dB`（`3-6-fig-02`） | `split-visual-explain` |
| **Participatory (P2-C 22m)** | `step-11` | 8 min (`480s`) | MATLAB 与 GNU Octave 双兼容 11 行脚本：复现标杆 `Wc/Pm/Wg/Gm/Kg/τ_crit` 与 `K=2,7,9` 稳定性 | `code-walkthrough-stage` |
| **Post-assessment** | `step-12` | 11 min (`660s`) | P3 后测综合三题（全新算例检验 `ωg/h/Kg`、II 型端点半次计数判稳与纯滞后允许上界） | `live-poll-arena` |
| **Summary** | `step-13` | 5 min (`300s`) | 四象限全景收束（三法同源、补弧计数、双裕度规范、纯滞后上界）与 3-7 / 3-10 衔接预告 | `summary-infograph-hub` |
