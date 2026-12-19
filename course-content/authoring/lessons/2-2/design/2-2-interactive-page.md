# 2-2 互动课程页面设计蓝图（2026 版 Classroom 2.0）

- **课次标识**：`2-2`（路由保留 `unit-2-2-time-domain-response`，Preset Key 保留 `unit-2-2-time-domain-response-v1`）
- **课程标题**：`2-2：典型动态环节、方框图等效与信号流图补充`
- **知识边界**：承接 `2-1` 单体部件传递函数与严禁不稳定对消原则，集中建立六类典型动态环节、纯延迟一/二阶 Padé 近似、结构图等效与比较点/引出点搬移、给定与扰动双作用四类传函、补充工具信号流图与梅森公式、船舶野本/减摇鳍/牵引/稳定平台多回路模型及控制系统工具箱互验。**明确后移**：一阶 $3T$ 全套推导与二阶 $\zeta$ 各分区及动态指标体系正式展开归口 `2-3`，完整 Nyquist 判稳归口第三单元，严禁越界展开。
- **课次节奏与时长**：13 幕覆盖 90 分钟教学（5400s：`B` 5m + `O` 4m + `P1` 5m + `P2` 60m + `P3` 11m + `S` 5m）。

## 讲义章节覆盖与 13 幕编排表

| 幕次 | 阶段 | 对应讲义章节 | 舞台模板 (`stage_layout`) | 节拍与元素出现顺序 | 媒体 / 互动方式 |
| --- | --- | --- | --- | --- | --- |
| `step-01` | B 导入 | 导引 | `hero-media-bridge` | 左：部件方程到多回路结构图与流图补充演进管线；右：多回路建模三大核心追问（b1 图解 / b2 追问） | 原生 `pipeline` 矢量图 |
| `step-02` | O 目标 | 课程目标 | `split-visual-explain` | 左：四阶课程路线图；右：4 条能力目标首拍全列、两拍聚焦 | 原生 `roadmap` 矢量图 |
| `step-03` | P1 前测 | 先修基线 | `live-poll-arena` | 2 题客观单选（仅考 2-1 先修：无负载效应级联前提、右半平面不稳定对消红线；防剧透） | 双题 `choice.single` |
| `step-04` | P2 讲授 | `§1.1–1.5` 六类典型环节 | `split-visual-explain` | 左：`2-2-fig-01` 典型环节与一/二阶 Padé 阶跃对比图；右：比例/积分/微分滤波、惯性/二阶振荡、纯延迟与 Padé 右半零点 $y(0^+)=-1$ 假象（3 拍聚焦） | `2-2-fig-01-typical-blocks-pade.webp`（表 2-2-1 与直通分解入抽屉） |
| `step-05` | P2 探索 | `§1.3` 一阶惯性时间常数实测 | `compute-lab-stage` | 实时一阶曲线实验台（`first_order_anchor`，默认 $K=1.0, T=0.5$，`intuitiveLabels: true`）；3 拍对比 $T=0.5 / 1.5 / 3.0\,\mathrm{s}$ 的 $63.2\%$ 锚点与 $\pm 2\%$（$4T$）实测线，对照讲义 $\pm 5\%$（$3T$）与实极点 $-1/T$ 含义 | `compute.panel` (`first_order_anchor`) |
| `step-06` | P2 快检 | `§1.3–1.5` 随堂快检 1 | `live-poll-arena` | 左：加热炉滞后一阶 Padé 近似场景提示；右：4 选 1 判别左半极点 $s=-2$、右半零点 $s=+2$ 与初跳 $y(0^+)=-1$（防剧透） | `single_choice` 客观题 |
| `step-07` | P2 讲授 | `§2.1–2.3` 结构图与四类传函 | `split-visual-explain` | 左：`2-2-fig-02` 基本连接、搬移法则红线、双作用四通道与补充流图；右：串并反馈公式、搬移信号守恒红线、R/N 共享特征式 $D(s)$（3 拍聚焦） | `2-2-fig-02-block-reduction-rules.webp` |
| `step-08` | P2 快检 | `§2.2` 随堂快检 2 | `live-poll-arena` | 左：先比较点后引出点干线化简问题；右：4 选 1 辨别引出点顺移过 $G_2$ 乘 $1/G_2$ 的等价操作（防剧透） | `single_choice` 客观题 |
| `step-09` | P2 讲授 | `§3.1–3.2` 信号流图与梅森公式 | `formula-assembly-theater` | 3 行 Token 公式剧场：流图转换节点与虚支路拆分、梅森公式 $P=(1/\Delta)\sum P_k\Delta_k$ 与交错特征式、图 2-2-2(d) 双通路双不接触回路全解 | `content.formula`（3 拍聚焦高亮） |
| `step-10` | P2 辨析 | `§4.1–4.2` 海事机电多回路对照 | `dual-compare-stage` | 左卡（`compare-left`）：船舶野本 $K/[s(Ts+1)]$ 与主动减摇鳍抗浪闭环；右卡（`compare-right`）：电力牵引电流内环/转速外环 vs 稳定平台速率内环/姿态外环；底：`2-2-fig-03` | 双栏对照 + `2-2-fig-03-marine-multiloop.webp` |
| `step-11` | P2 演练 | `§4.3` 工具箱互转与 minreal 红线 | `code-walkthrough-stage` | 左：11 行标准多回路拼装与双重核验代码；右：3 拍拆解 `feedback`/`series` $\to$ 先 `pole()` 再 `minreal()` $\to$ `zpkdata`/`ss` 互转并对比原/约简模型及手算解析模型 $10^{-14}$ 级互验 | `content.rich`（携带 `source` 与 3 拍代码行高亮） |
| `step-12` | P3 后测 | `§2.3, §3.2, §4.2–4.3` 后测验收 | `live-poll-arena` | 3 道客观单选：$\Phi_{en}(s)$ 与共享特征式、不共享节点前馈旁路 $\Delta_2=\Delta$、多回路内外环分工与 `minreal` 先查 `pole`（防剧透） | 3 题 `choice.single` |
| `step-13` | S 总结 | 本讲知识清单 & 下讲预告 | `summary-infograph-hub` | 左：四象限知识总览信息图；右：4 条带走清单与下一讲 `2-3`（时域响应基础与二阶动态指标）预告 | 原生 `infograph` 矢量图 |
