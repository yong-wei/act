# 4-4 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-4-fig-01-root-locus-pid-and-zn.webp` | `a74a18c6f7b0a1346996c720799f750bc4114391513578c1d7b909c4eecf9459` | `step-05` | 由 `raw/generate_4_4_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |
| `4-4-fig-02-bode-series-and-notch.webp` | `af45f408f5758c9ae13939846cc718e5fa05b56d834e42e2c702151375593be7` | `step-09` | 由 `raw/generate_4_4_figures.py` 生成；数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |

配套印刷矢量 PDF：
- `4-4-fig-01-root-locus-pid-and-zn.pdf`（`processed/` 与 `published/` 一致）：`e00d4889edd6cda8a05a3f42e82dc971c1ae0065ffe3c3c4a867a7cf82106fac`
- `4-4-fig-02-bode-series-and-notch.pdf`（`processed/`）：`9f292415daf0ababb11f81ee9a1e2880964779c719deb7b0b55db2dcd8903593`
- `4-4-fig-02-bode-series-and-notch.pdf`（`published/`）：`631443f9b959bd9d69ddd72eb66784167389cfcebb15fdff1d4edaec599b2225`（保留原件未覆写）

## 2. 独立核验 CSV（部分覆盖声明）

- `raw/generated-data/verify_4_4_root_locus.csv`、`raw/generated-data/verify_4_4_pid.csv` 与 `raw/generated-data/verify_4_4_bode.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，**未**覆写上述 4 份已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

以下文件为早期“多目标权衡与控制器优化设计”版本历史产物，保留以备追溯，2026 版互动课与讲义均不引用：
- 13 张旧 PNG：`4-4-cover-comic.png`、`4-4-gradient-descent-path.png`、`4-4-info.png`、`4-4-pareto-front.png`、`4-4-pareto-response-compare.png`、`4-4-roll-channel-contrast.png`、`4-4-roll-fin-compensation-structure.png`、`4-4-roll-optimization-compare.png`、`4-4-ship-heading-diagnosis-compare.png`、`4-4-ship-heading-optimization-compare.png`、`4-4-ship-heading-parameter-mismatch-compare.png`、`4-4-ship-heading-selection-mismatch-compare.png`、`4-4-ship-heading-unconstrained-weight-compare.png`
- 4 项旧音视频与课件：`4-4-audio.m4a`、`4-4-course.mp4`、`4-4-intro-video.mp4`、`4-4-slides.pdf`
