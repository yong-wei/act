# 4-2 互动页面设计蓝图（2026 精简重构版 Classroom 2.0）

- **课次**：`4-2`（`unit-4-2-controller-selection-first-start`，既有路由保持不变）
- **总时长**：`5400` 秒（`13` 幕，`22` 模块）
- **知识图谱**：`KP-270..274`（原 `KP-275` LQR/LQG/LTR 已迁至 `ext-6-1`）
- **已批准插图 SHA-256**：
  - `4-2-fig-01-waterbed-and-bandwidth-squeeze.webp`: `21c650044a326ecc926cd56054cb2947003d6a0f4df50da6e467960ad74e5f94`
  - `4-2-fig-02-loop-shaping-and-gang-of-four.webp`: `9e7d48f00a9d649e4d37c9481b94069826d3e5bd4a5fc07ede29428ece659fe2`
  - `4-2-fig-02-loop-shaping-and-gang-of-four.pdf`: `bbebb317eb28de3d7af66d626c6baa29d5098ab850abef229503fdfadc99e848`

## 13 幕编排总览

| 幕次 | BOPPPS | 时长 | `stage_layout` | 核心交互 / 视觉 | 挂载模块 |
| --- | :---: | :---: | --- | --- | --- |
| `step-01` | B | `240s` | `hero-media-bridge` | 三行管线导入与物理守恒追问 | `s01-hero` + `s01-bridge` |
| `step-02` | O | `240s` | `split-visual-explain` | 四柱路线图与目标清单 | `s02-map` + `s02-goals` |
| `step-03` | P1 | `360s` | `live-poll-arena` | 3 题先修诊断（防剧透锁定） | `s03-quiz` |
| `step-04` | P2 | `480s` | `formula-assembly-theater` | 3 行精简公式剧场预览 | `s04-formula` + `s04-hint` |
| `step-05` | P2 | `660s` | `split-visual-explain` | 图 `4-2-fig-01` 三拍精读 | `s05-fig` + `s05-list` |
| `step-06` | P2 | `300s` | `live-poll-arena` | 随堂投票：对数横轴目测水床坐标辨析 | `s06-vote` |
| `step-07` | P2 | `540s` | `dual-compare-stage` | 双栏对比：经验带宽夹逼 vs `Ms` 兜底界 | `s07-cmp` |
| `step-08` | P2 | `660s` | `compute-lab-stage` | 三阶航向标杆增益折衷实验台（5 拍） | `s08-lab` + `s08-guide` |
| `step-09` | P2 | `600s` | `split-visual-explain` | 图 `4-2-fig-02` 揭晓：回路成形与四灵敏度 | `s09-fig` + `s09-list` |
| `step-10` | P2 | `360s` | `split-visual-explain` | 表 4-2-3 四灵敏度全谱特征点对账 | `s10-fig` + `s10-list` |
| `step-11` | P2 | `300s` | `code-walkthrough-stage` | 10 行 MATLAB/GNU Octave 双兼容脚本 | `s11-code` + `s11-out` |
| `step-12` | P3 | `360s` | `live-poll-arena` | 3 题结课后测（防剧透锁定） | `s12-quiz` |
| `step-13` | S | `300s` | `summary-infograph-hub` | 四象限总结图与 `4-3` 架构选型衔接 | `s13-info` + `s13-take` |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `## 一、四灵敏度函数矩阵与 Bode 灵敏度积分水床效应` | 公式+图像 | `S+T≡1`、水床积分与图 `4-2-1` | `step-04` / `step-05` | `formula-assembly-theater` / `split-visual-explain` | 3 拍公式 + 3 拍图精读 | `4-2-fig-01-waterbed-and-bandwidth-squeeze.webp` | 零 LQR/LQG 残留 |
| `## 二、带宽夹逼、临界点距离 $M_s$ 与双裕度底线` | 投票+双栏 | 对数横轴辨析、经验界 vs 内插下界、表 4-2-2 | `step-06` / `step-07` | `live-poll-arena` / `dual-compare-stage` | 匿名快投 + 双栏对照 | `content.rich` | 选项去偏 |
| `## 三、频域回路成形（Loop Shaping）与四灵敏度联合校核` | 实验+揭晓 | 三阶标杆 5 拍实测、图 `4-2-2` 与表 4-2-3 | `step-08` / `step-09` / `step-10` | `compute-lab-stage` / `split-visual-explain` | `0.5C/1.0C/2.0C` 权衡 | `4-2-fig-02-loop-shaping-and-gang-of-four.webp` | 对齐 Octave |
| `## 附录：MATLAB/GNU Octave 核心指标复算节选脚本` | 代码复算 | 10 行脚本复算水床积分、裕度与三档 `Ms` | `step-11` | `code-walkthrough-stage` | 3 拍行高亮 | `lab4_2_loop_shaping.m` | EXIT 0 |
