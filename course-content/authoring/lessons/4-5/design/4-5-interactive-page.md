# 4-5 互动课页面蓝图（2026 精简重构版 Classroom 2.0）

- **课次**：`4-5`（`unit-4-5-constraint-aware-parameter-optimization`，既有路由保持不变）
- **标题**：`4-5 实用 PID 控制、经典整定、工程失配边界与选型决策`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、23 模块、7 道合约题 + 2 道讲义自测）
- **归属 KP（9 项）**：`KP-158..164` + 轻量化 `KP-276` + `KP-174`（已彻底裁撤 `KP-277..281`）
- **已批准插图 SHA-256**：
  - `4-5-fig-01-practical-pid-and-tuning.webp`: `540e41a424669576b6970c4302bc7efd2da7d7c18f95f3fbe64668917017aac7`
  - `4-5-fig-01-practical-pid-and-tuning.pdf`: `c624784113df37eea04898fa4db3ca7dfc48e4ad51382396fadce77fe081bb48`
  - `4-5-fig-02-mismatch-and-sim2real-residuals.webp`: `c6af05931f14f661363f10d35f48227c0fbeed4be4148b07a0af3d6b409b35e8`
  - `4-5-fig-02-mismatch-and-sim2real-residuals.pdf`: `5c4d0b1ab43bbae0c7040a7fb1e70d3fb2f31f215165a93b5983ac4a01f0b6d9`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、PID 零极点直觉与工业实用三道防护` | 概念+图像 | PI/PD/PID、不完全微分、微分先行、遇限停积前导 | `step-04` / `step-05` | `formula-assembly-theater` / `split-visual-explain` | 3 拍公式 + 图 `4-5-1` | `4-5-fig-01-practical-pid-and-tuning.webp` | 仅挂载 `4-5-fig-01` |
| `## 二、经典 PID 整定方法：经验热启动与模型解析` | 方法对比 | Z-N1 手算、Z-N2 边界、频域解析 PID 及 `N=10` 复核 | `step-07` | `dual-compare-stage` | 双栏对比经验与解析 | 表 4-5-1 | 滤波后 `50.0°→34.9°` |
| `## 三、参数漂移、未建模动态与工程鲁棒验证边界` | 实测+图像 | `P0=2k/[s(s+1)]` 增益漂移、三阶段失配退化、表 4-5-3 证据分级 | `step-08` / `step-09` | `compute-lab-stage` / `split-visual-explain` | 4 拍漂移实测 + 图 `4-5-2` | `4-5-fig-02-mismatch-and-sim2real-residuals.webp` | 零旧鲁棒术语残留 |
| `## 四、经典控制器工程选型决策矩阵` | 决策矩阵 | 汇合 `4-4` 串联网络与实用 PID 的五维选型矩阵（表 4-5-4） | `step-10` | `dual-compare-stage` | 双栏对照串联网络与 PID | 表 4-5-4 | 建设性衔接 `4-6` |
| `## 附录：GNU Octave 核心指标复算节选脚本` | 代码复算 | 10 行脚本复算 Z-N1、滤波落差与阶段 1/2 失配 | `step-11` | `code-walkthrough-stage` | 3 拍行高亮 | `lab4_5_practical_pid_mismatch.m` | EXIT 0 |

## 约束核验
- 全 13 幕 `5400s`、23 模块、7 道去偏题卡；彻底清零卡里托诺夫、IMC、小增益与 QFT。
- 旧版 Notebook 音视频/课件/信息图/转写已在 `media/processed/4-5-media.md` 与 `runtime/lessons/4-5/media-ai-context.json` 彻底隔离（`superseded_pending_regeneration`）。
