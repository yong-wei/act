# 4-1 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-1-fig-01-integral-criteria-and-bandwidth-cap.webp` | `3aaffcc068215136b5dcb6ae43c98cf5c9db1470b942cf27fb33843ef913a29e` | `step-05` | 由 `raw/generate_4_1_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |
| `4-1-fig-02-topology-and-deadbeat-comparison.webp` | `c288018e500b30b3d1230b7d1aa1a46ac6e8dfa05830c35b8362c64ec79fc357` | `step-09`、`step-10` | 由 `raw/generate_4_1_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |

配套印刷矢量 PDF（位于 `../published/`）：
- `4-1-fig-01-integral-criteria-and-bandwidth-cap.pdf`：`5c9f1c5040c25da23de8a7e9e3bd8791331a4a9ca819deb1c0cfc4bfe4757185`
- `4-1-fig-02-topology-and-deadbeat-comparison.pdf`：`373e8c1d1cb1d52536e3ad4f6e43b094c28d85597709de166a800b946377eb0e`

## 2. 独立核验 CSV（部分覆盖声明）

- `raw/generated-data/verify_4_1_thermal.csv` 与 `raw/generated-data/verify_4_1_cap.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，用于核验曲线关键指标，**未**重新覆写上述 4 份已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

以下文件为早期双案例版本历史产物，保留以备追溯，2026 版互动课与讲义均不引用：
- 11 张旧 PNG：`4-1-cover-comic.png`、`4-1-info.png`、`4-1-case-compare-summary.png`、`4-1-indicator-role-matrix.png`、`4-1-platform-pitch-block.png`、`4-1-platform-pitch-quad.png`、`4-1-platform-pitch-rlocus-octave.png`、`4-1-region-layering.png`、`4-1-ship-heading-block.png`、`4-1-ship-heading-quad.png`、`4-1-task-card-template.png`
- 4 项旧音视频与课件：`4-1-intro-video.mp4`、`4-1-audio.m4a`、`4-1-course.mp4`、`4-1-slides.pdf`
