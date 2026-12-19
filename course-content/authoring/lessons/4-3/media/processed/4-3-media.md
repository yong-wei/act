# 4-3 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-3-fig-01-feedforward-and-mismatch.webp` | `4f8d83c2114fcf343b249ace03b80c6436a3002676496ef3610ea9e7327ba9fe` | `step-05` | 由 `raw/generate_4_3_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |
| `4-3-fig-02-local-feedback-desensitization.webp` | `e89b7c914f748bf9526d56358918e3e7bddeebc2bc9c20894d6d0d1c06cac3f3` | `step-09`、`step-10` | 由 `raw/generate_4_3_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |

配套印刷矢量 PDF（位于 `../published/`）：
- `4-3-fig-01-feedforward-and-mismatch.pdf`：`9f4e917e185b3eeb4ae1ed42acb1f31993bec8987b9ca22a0d73d5e1551330d2`
- `4-3-fig-02-local-feedback-desensitization.pdf`：`de941a9feb5fa33cee20fc2fb83e59a82b82645b033ef3dab2ea0cf2bed468d3`

## 2. 独立核验 CSV（部分覆盖声明）

- `raw/generated-data/verify_4_3_feedforward.csv` 与 `raw/generated-data/verify_4_3_local_fb.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，**未**覆写上述 4 份已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

以下文件为早期“初始方案落地实践”版本历史产物，保留以备追溯，2026 版互动课与讲义均不引用：
- 19 张旧 PNG：`4-3-antiwindup-comparison.png`、`4-3-antiwindup-implementation-structure.png`、`4-3-classic-compound-control-structure.png`、`4-3-cover-comic.png`、`4-3-disturbance-feedforward-comparison.png`、`4-3-disturbance-feedforward-structure.png`、`4-3-heading-case-quad.png`、`4-3-info.png`、`4-3-lag-lead-compound-quad.png`、`4-3-pi-lead-compound-quad.png`、`4-3-pid-compound-quad.png`、`4-3-reference-feedforward-comparison.png`、`4-3-reference-feedforward-structure.png`、`4-3-roll-boundary-compare.png`、`4-3-roll-damping-bode-cropped.png`、`4-3-roll-disturbance-bode.png`、`4-3-roll-fin-compensation-structure.png`、`4-3-setpoint-filter-comparison.png`、`4-3-setpoint-filter-structure.png`
- 4 项旧音视频与课件：`4-3-audio.m4a`、`4-3-course.mp4`、`4-3-intro-video.mp4`、`4-3-slides.pdf`
