# 4-2 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-2-fig-01-waterbed-and-bandwidth-squeeze.webp` | `21c650044a326ecc926cd56054cb2947003d6a0f4df50da6e467960ad74e5f94` | `step-05` | 由 `raw/generate_4_2_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |
| `4-2-fig-02-loop-shaping-and-kalman-disk.webp` | `c9609818535adf53aa9b55fc64864480635a2fb9812ef47fee341e47fc7a5b23` | `step-09`、`step-10` | 由 `raw/generate_4_2_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |

配套印刷矢量 PDF（位于 `../published/`）：
- `4-2-fig-01-waterbed-and-bandwidth-squeeze.pdf`：`e8d238fb3a4f916d10470fae56e20619def7fba6a5c4f4c05ef6fef0b28c8781`
- `4-2-fig-02-loop-shaping-and-kalman-disk.pdf`：`327a112ccc8983638bf50c193e1310cb4e611e8b579d94727fd657cc7205311c`

## 2. 独立核验 CSV（部分覆盖声明）

- `raw/generated-data/verify_4_2_waterbed.csv`、`raw/generated-data/verify_4_2_loop_shaping.csv` 与 `raw/generated-data/verify_4_2_lqg_ltr.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，用于核验曲线关键指标，**未**重新覆写上述 4 份已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

以下文件为早期“控制器选型与单结构整定”版本历史产物，保留以备追溯，2026 版互动课与讲义均不引用：
- 18 张旧 PNG：`4-2-controller-frequency-characteristics.png`、`4-2-controller-selection-decision-tree.png`、`4-2-cover-comic.png`、`4-2-disturbance-feedforward-quad.png`、`4-2-disturbance-feedforward-structure-compare.png`、`4-2-example-5-1-correction-quadrants.png`、`4-2-example-5-2-correction-quadrants.png`、`4-2-example-5-3-correction-quadrants.png`、`4-2-example-5-4-correction-quadrants.png`、`4-2-example-5-4-zn-steps.png`、`4-2-example-5-5-feedforward-comparison.png`、`4-2-feedforward-block-diagram.png`、`4-2-info.png`、`4-2-input-feedforward-quad.png`、`4-2-input-feedforward-vs-pd-structure.png`、`4-2-ship-controller-candidates-bode.png`、`4-2-ship-controller-candidates-step-disturbance.png`、`4-2-ship-controller-candidates-summary.png`
- 4 项旧音视频与课件：`4-2-audio.m4a`、`4-2-course.mp4`、`4-2-intro-video.mp4`、`4-2-slides.pdf`
