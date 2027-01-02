# 4-4 互动课页面蓝图（2026 精简重构版 Classroom 2.0）

- **课次**：`4-4`（`unit-4-4-fixed-structure-optimization-modeling`，既有路由保持不变）
- **标题**：`4-4 经典串联校正设计：校正网络机理、Bode 频域整形、期望特性与根轨迹配置`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、23 模块、7 道合约题 + 2 道讲义自测）
- **归属 KP（10 项）**：`KP-165..173` + `KP-179`（实用 PID 与选型矩阵已独立拆入 `4-5`）
- **已批准插图 SHA-256**：
  - `4-4-fig-01-series-networks-and-root-locus.webp`: `6774cc1a25c486502978a6f14edf4387ca63968575ee6822f94716f923f5ad58`
  - `4-4-fig-01-series-networks-and-root-locus.pdf`: `69d0fa744d7dea1515d2836f41f8998f02850bb751ef1c3daccf137e6ceb714d`
  - `4-4-fig-02-bode-desired-and-notch.webp`: `0d4a1f1fe8e945af0261aba9c0b29e7f8cd552c6e83d01a8ecb6c6138b71637f`
  - `4-4-fig-02-bode-desired-and-notch.pdf`: `c0f84c0eaa14923bb802824438d2c7a719aeeeab13acebc06983593093c33b99`

## 十三幕结构总表

| 幕次 | 阶段 | 时长 | 舞台模板 | `page_type` | 模块数 | 核心内容 |
| --- | --- | ---: | --- | --- | ---: | --- |
| `step-01` | B | `300s` | `hero-media-bridge` | `theory` | 2 | 承接 `4-3`，抛出主前向串联校正设计问题链 |
| `step-02` | O | `240s` | `split-visual-explain` | `theory` | 2 | 四阶段学习路线图与四项核心目标 |
| `step-03` | P1 | `360s` | `live-poll-arena` | `quiz` | 1 | 前测 3 题（无源超前、滞后避相、根轨迹相角亏量） |
| `step-04` | P2 | `600s` | `formula-assembly-theater` | `theory` | 2 | 三大串联校正网络传函 3 拍逐行装配（`KP-165/166/167`） |
| `step-05` | P2 | `360s` | `split-visual-explain` | `theory` | 2 | 图 `4-4-fig-01` 三拍导览（三大网络、根轨迹与陷波） |
| `step-06` | P2 | `300s` | `live-poll-arena` | `quiz` | 1 | 课堂快投：滞后网络全频负相角为何反而能救裕度 |
| `step-07` | P2 | `960s` | `dual-compare-stage` | `theory` | 2 | Bode 超前完整手算（例 4-4-1）vs 滞后三步与滞后-超前选型 |
| `step-08` | P2 | `480s` | `compute-lab-stage` | `practice` | 2 | `bode_nyquist_lab`：`G0=10k/[s(0.5s+1)]` 4 拍扩带宽代价 |
| `step-09` | P2 | `540s` | `split-visual-explain` | `theory` | 2 | 图 `4-4-fig-02`：期望对数特性（典型 I/II 型 `KP-179`）与例 6-6 |
| `step-10` | P2 | `420s` | `dual-compare-stage` | `theory` | 2 | 根轨迹角亏平分线、近原点偶极子与陷波器频率漂移边界 |
| `step-11` | P2 | `240s` | `code-walkthrough-stage` | `practice` | 2 | 10 行 Octave 核心复算脚本（3 拍高亮） |
| `step-12` | P3 | `360s` | `live-poll-arena` | `quiz` | 1 | 后测 3 题（超前抬升、典型 I/II 型静差、陷波漂移判稳） |
| `step-13` | S | `240s` | `summary-infograph-hub` | `theory` | 2 | 核心收束（串联校正）并自然衔接 `4-5` 实用 PID 与失配边界 |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、三大经典串联校正网络及其频段作用机理` | 概念+公式 | 超前/滞后/滞后-超前传函、表 4-4-1 与图 `4-4-1` | `step-04` / `step-05` | `formula-assembly-theater` / `split-visual-explain` | 3 拍公式 + 3 拍图导览 | `4-4-fig-01-series-networks-and-root-locus.webp` | 仅挂载 `4-4-fig-01` |
| `## 二、Bode 图串联校正：超前完整示范、滞后引导与复合选型` | 方法对比 | 例 4-4-1 超前手算、滞后三步法与例 6-6 选型 | `step-07` / `step-08` | `dual-compare-stage` / `compute-lab-stage` | 双栏对照 + 4 拍实测 | `bode_nyquist_lab` | 对齐 Octave |
| `## 三、期望对数特性综合法：从目标开环反推校正器` | 图像+原型 | `Ld(ω)-L0(ω)` 正则反推与典型 I/II 型超调折中 | `step-09` | `split-visual-explain` | 3 拍精读图 `4-4-2` | `4-4-fig-02-bode-desired-and-notch.webp` | 仅挂载 `4-4-fig-02` |
| `## 四、根轨迹串联配置与弹性谐振陷波防护` | 几何+边界 | 角亏平分线、偶极子提精、陷波下漂判稳 | `step-10` | `dual-compare-stage` | 双栏几何与抑振对照 | `4-4-fig-01` | 12 rad/s 仍稳、11.25 发散 |
| `## 附录：GNU Octave 核心指标复算节选脚本` | 代码复算 | 10 行脚本复算超前/滞后/典型 I&II/偶极子/陷波 | `step-11` | `code-walkthrough-stage` | 3 拍行高亮 | `lab4_4_series_compensation.m` | EXIT 0 |
