# 单元 3-7 BOPPPS 教学设计（2026 版一体化实验）

- **课程单元**：`3-7`（`unit-3-7-steady-error-low-frequency-compensation`）
- **课名**：`3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比`
- **总学时**：90 分钟（`5400` 秒，`13` 幕完整互动节奏：`B 5m + O 4m + P1 5m + P2 60m + P3 11m + S 5m`）
- **先修与后修衔接**：承接 `2-2`（Padé 有理近似）、`3-1`（劳斯判据与虚轴左移）与 `3-6`（奈奎斯特判据与纯滞后临界时滞）；课内在 `step-10` 明确留出**考核 3 独立闭卷窗口（10 min = 收尾反例 2 min + 无工具手写 6 min + 拍照上传 2 min）**，并衔接 `3-8` 主导极点失效反例开关实验与 `3-10` 三域映射收官。

## 一、BOPPPS 六段课时与 13 幕结构

| 阶段 | 幕次 | 时长 | 核心内容与教学活动 | 版式 |
|---|---|---|---|---|
| **Bridge-in** | `step-01` | 5 min (`300s`) | 场景导入：两类反复出现的工程判稳失误（衰减红线混淆与低阶近似误判） | `hero-media-bridge` |
| **Objective** | `step-02` | 4 min (`240s`) | 四阶实验目标（结构体检、四阶稳定域、纯滞后误判对比、考核 3）与 3-8 衔接 | `split-visual-explain` |
| **Pre-assessment** | `step-03` | 5 min (`300s`) | P1 先修基线双题（严格防剧透，不提前透露代换公式与工具路线） | `live-poll-arena` |
| **Participatory (P2-A 21m)** | `step-04` | 8 min (`480s`) | 实验前工具核验、四阶绝对稳定域与 `σ0=0.25` 左移收缩域三行推导 | `formula-assembly-theater` |
| **Participatory (P2-A 21m)** | `step-05` | 8 min (`480s`) | 实验任务一：`a=0` 剖面三类边界（域内/边界/越界）与五点响应分化（`3-7-fig-01`） | `split-visual-explain` |
| **Participatory (P2-A 21m)** | `step-06` | 5 min (`300s`) | 随堂快检 1：区分 `K=0` 零根界、`K=2.953125` 左移上界与 `K=10` 等幅振荡界 | `live-poll-arena` |
| **Participatory (P2-B 15m)** | `step-07` | 7 min (`420s`) | 深度对照：绝对稳定域 `0<K<10`（宽 10）vs 左移相对稳定域 `0.90234375<K<2.953125` | `dual-compare-stage` |
| **Participatory (P2-B 15m)** | `step-08` | 8 min (`480s`) | 实时实验台：`routh_stability_lab` 五拍实测四阶 `a=0` 剖面 `K=2, 2.953125, 4, 10, 12` | `compute-lab-stage` |
| **Participatory (P2-C 24m)** | `step-09` | 7 min (`420s`) | 实验任务二：`L(s)=2e^(-τs)/[s(0.5s+1)]` 真频域界 `0.5753 s` vs 一阶 Padé 界 `0.6180 s`（`3-7-fig-02`） | `split-visual-explain` |
| **Participatory (P2-C 24m)** | `step-10` | 10 min (`600s`) | 反例剖析 `τ=0.60 s` 收尾 + **考核 3 当堂闭卷窗口（6–8 min 手写 + 2–3 min 拍照）** | `split-visual-explain` |
| **Participatory (P2-C 24m)** | `step-11` | 7 min (`420s`) | MATLAB 与 GNU Octave 双兼容 10 行核验脚本：复现四阶极点与一阶 Padé 误判 | `code-walkthrough-stage` |
| **Post-assessment** | `step-12` | 11 min (`660s`) | P3 后测综合三题（全新算例：`s³+5s²+8s+K=0` 左移、`a=0 K=6.0`、`L=e^(-τs)/[s(s+1)]`） | `live-poll-arena` |
| **Summary** | `step-13` | 5 min (`300s`) | 四象限实验产出验收清单（含课后诊断自测）与 3-8 衔接预告 | `summary-infograph-hub` |
