# 2-3 互动课程页面设计蓝图（2026 版 Classroom 2.0）

- **课次标识**：`2-3`（路由保留 `unit-2-3-frequency-response-bode-intro`，Preset Key 保留 `unit-2-3-frequency-response-bode-intro-v1`）
- **课程标题**：`2-3：典型输入、一阶 3T 与二阶欠阻尼阶跃响应`
- **知识边界**：承接 `2-1/2-2` 传递函数与结构图等效变换，建立典型测试信号、瞬态/稳态分解、五大阶跃动态指标、一阶 $3T/4T$ 与微积分同构律、二阶四类阻尼区极点几何（$\cos\beta=\zeta$）、无零点欠阻尼指标公式（$\pm 5\%$ 取 $3.5/(\zeta\omega_n)$、$\pm 2\%$ 取 $4.4/(\zeta\omega_n)$）、标准二阶基准地位、二阶脉冲/斜坡($2\zeta/\omega_n$)/非零初值响应、黑箱 FOPDT 拐点切线法与二阶反推，以及串联 PD（有零点、超调高、保斜坡）与测速局部负反馈（无零点、超调低、扩斜坡）的对比。**明确后移**：高阶主导极点近似、系统型别正式分类归第三单元；正弦稳态频响归 `2-4`。
- **课次节奏与时长**：13 幕覆盖 90 分钟教学（`5400s`：`B` 5m + `O` 4m + `P1` 5m + `P2` 60m (`8+5+9+8+9+5+9+7`) + `P3` 11m + `S` 5m，严格等于 90 分钟）。

## 讲义章节覆盖与 13 幕编排表

| 幕次 | 阶段 | 对应讲义章节 | 舞台模板 (`stage_layout`) | 节拍与元素出现顺序 | 媒体 / 互动方式 |
| --- | --- | --- | --- | --- | --- |
| `step-01` | B 导入 | 导引 | `hero-media-bridge` | 左：传函系数向时域动态与阻尼改善演进管线；右：时域动态性能三大工程追问（b1 图解 / b2 追问） | 原生 `pipeline` 矢量图 |
| `step-02` | O 目标 | 课程目标 | `split-visual-explain` | 左：四阶课程路线图；右：4 条能力目标首拍全列、两拍聚焦 | 原生 `roadmap` 矢量图 |
| `step-03` | P1 前测 | 先修基线 | `live-poll-arena` | 2 题客观单选（仅考 2-2 先修：一阶 $T$ 与 $63.2\%$ 尺标、二阶标准型参数 $\zeta,\omega_n$ 识别；防剧透） | 双题 `choice.single` |
| `step-04` | P2 讲授 | `§1.1–1.2, §2.1–2.2` | `split-visual-explain` | 左：`2-3-fig-01` 一阶阶/脉/斜同构与 $3T/4T$ 图；右：典型输入、瞬态/稳态、一阶初始斜率 $1/T$ 与 $e_{\mathrm{ss}}=T$（3 拍聚焦） | `2-3-fig-01-first-order-isomorphism.webp` |
| `step-05` | P2 快检 | `§2.1–2.2` 快检 1 | `live-poll-arena` | 场景 $\Phi(s)=1/(4s+1)$：4 选 1 核对误差带时间尺度与单位斜坡稳态跟踪偏差（防剧透） | `single_choice` 客观题 |
| `step-06` | P2 讲授 | `§1.3, §3.1, §3.3` | `split-visual-explain` | 左：`2-3-fig-02` 二阶极点几何与四类阻尼阶跃族；右：五大首次到达指标、四类阻尼区、$\zeta=0.707$ 与二阶基准理据（3 拍聚焦） | `2-3-fig-02-second-order-zeta.webp` |
| `step-07` | P2 探索 | `§3.1–3.3` 实验台 | `compute-lab-stage` | 实时计算画布（`second_order_spectrum`，四档对照预设 $\omega_n=2.0$、自由拖拽可调 $\omega_n$，初值 $\zeta=0.25$）；4 拍对照 $\zeta=0.25 / 0.707 / 1.0 / 1.6$ | `compute.panel` (`second_order_spectrum`) |
| `step-08` | P2 讲授 | `§3.2, §3.4` 推导 | `formula-assembly-theater` | 3 行 Token 公式剧场：欠阻尼响应合成 $c(t)$、$t_r/t_p/\sigma\%$（$\omega_n$ 相消仅看 $\zeta$）与 $t_s$ 近似及斜坡/非零初值公式 | `content.formula`（3 拍高亮） |
| `step-09` | P2 快检 | `§3.2` 随堂快检 2 | `live-poll-arena` | 题目 $\Phi(s)=16/(s^2+4s+16)$：4 选 1 定量计算 $t_p$、$\sigma\%$ 与 $\pm 5\%$ 近似 $t_s$（防剧透） | `single_choice` 客观题 |
| `step-10` | P2 辨析 | `§4.1–4.2` | `dual-compare-stage` | 左卡（`compare-left`）：黑箱 FOPDT 拐点切线法与二阶反推；右卡（`compare-right`）：同极点下串联 PD vs 测速反馈零点与斜坡博弈；底：`2-3-fig-03` | 双栏对照 + `2-3-fig-03-fopdt-and-damping.webp` |
| `step-11` | P2 演练 | `§4.2` 验证脚本 | `code-walkthrough-stage` | 左：12 行对比脚本；右：3 拍拆解对象与 PD/测速构建 $\to$ 阶跃超调 $9.53\%$ vs $4.60\%$ $\to$ 斜坡稳态偏差 $0.25$ vs $0.70$ | `content.rich`（携带 `source` 与 3 拍高亮） |
| `step-12` | P3 后测 | `§2–4` 后测验收 | `live-poll-arena` | 3 道客观单选：一阶微积分同构与二阶斜坡矛盾、非零初值与临界/过阻尼边界、二阶辨识与 PD/测速局部反馈对比（防剧透） | 3 题 `choice.single` |
| `step-13` | S 总结 | 本讲总结 & 下讲预告 | `summary-infograph-hub` | 左：四象限知识总览矢量图；右：4 条带走清单与下一讲 `2-4`（频率特性与渐近稳定前提）预告 | 原生 `infograph` 矢量图 |
