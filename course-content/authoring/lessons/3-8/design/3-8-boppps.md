# 单元 3-8 BOPPPS 教学设计（2026 版一体化实验）

- **课程单元**：`3-8`（`unit-3-8-frequency-domain-translation-judgment`）
- **课名**：`3-8 实验：根轨迹读图验证与主导极点失效反例实验`
- **总学时**：90 分钟（`5400` 秒，`13` 幕完整互动节奏：`B 5m + O 4m + P1 5m + P2 60m + P3 11m + S 5m`）
- **先修与后修衔接**：承接 `3-2`（根轨迹法则）、`3-3`（主导极点降阶判据）与 `3-4`（等阻尼标定与根之和）；贯穿**四字段独立判断证据锁定流程**，并衔接 `3-9` 四版本航向控制器对比与 `Car Lab` 平衡内环调参。

## 一、BOPPPS 六段课时与 13 幕结构

| 阶段 | 幕次 | 时长 | 核心内容与教学活动 | 版式 |
|---|---|---|---|---|
| **Bridge-in** | `step-01` | 5 min (`300s`) | 场景导入：为何“先看曲线再凑解释”会失真？引出独立预测纪律与三类反例 | `hero-media-bridge` |
| **Objective** | `step-02` | 4 min (`240s`) | 四阶段实验目标（四字段纪律、双段合规窗、三开关反例、3-9 衔接） | `split-visual-explain` |
| **Pre-assessment** | `step-03` | 5 min (`300s`) | P1 先修基线双题（等阻尼射线角度与稳态增益保持，严格防剧透） | `live-poll-arena` |
| **Participatory (P2-A 21m)** | `step-04` | 8 min (`480s`) | 四字段锁定流程、`K*=12K` 换算、分离点/临界点与 `ζ=0.5` 标杆三行推导 | `formula-assembly-theater` |
| **Participatory (P2-A 21m)** | `step-05` | 8 min (`480s`) | 实验任务一：`K*=14.625` 先预测 `T2` vs 后校核 `T3` 与闭环 Bode 高频分化（`3-8-fig-01`） | `split-visual-explain` |
| **Participatory (P2-A 21m)** | `step-06` | 5 min (`300s`) | 随堂快检 1：原开环三阶轨迹根之和约束下的第三极点实部比下限 | `live-poll-arena` |
| **Participatory (P2-B 15m)** | `step-07` | 7 min (`420s`) | 深度对照：非连通双段 `±5%` 合规窗 `[6.312, 9.423] ∪ [12.100, 16.858]` vs 中间缺口 | `dual-compare-stage` |
| **Participatory (P2-B 15m)** | `step-08` | 8 min (`480s`) | 实时实验台：`root_locus_lab` 五拍实测 `K*=5.049, 8.0, 11.0, 14.625, 96.0` | `compute-lab-stage` |
| **Participatory (P2-C 24m)** | `step-09` | 7 min (`420s`) | 实验任务二：开关 A（左/右半零点）与开关 B（非理想偶极子）机理与实测（`3-8-fig-02`） | `split-visual-explain` |
| **Participatory (P2-C 24m)** | `step-10` | 7 min (`420s`) | 开关 C 第三实极点渐变迟滞实证（`r=6→5→2.2`）与四字段证据归档规程 | `split-visual-explain` |
| **Participatory (P2-C 24m)** | `step-11` | 10 min (`600s`) | MATLAB 与 GNU Octave 双兼容 10 行复算脚本：复现 `T3/A/B/C` 指标与实操核验 | `code-walkthrough-stage` |
| **Post-assessment** | `step-12` | 11 min (`660s`) | P3 后测综合三题（全新算例：根之和核算、偶极子扰动效应、右/左半零点初响应） | `live-poll-arena` |
| **Summary** | `step-13` | 5 min (`300s`) | 四象限验收清单（含课后诊断自测）与 3-9 衔接预告 | `summary-infograph-hub` |
