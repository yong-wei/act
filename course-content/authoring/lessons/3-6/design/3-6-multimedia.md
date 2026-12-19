# 单元 3-6 多模态资源与来源说明（2026 版）

> 现行课程标题：`3-6：奈奎斯特稳定判据、对数频率判据与稳定裕度`
> 契约版本：`contract_version: 2`（13 幕，5400 秒）

## 一、现行有效配图与可复现管线

| 文件 | 落点 | 说明 | 可复现管线 |
| --- | --- | --- | --- |
| `media/processed/3-6-fig-01-nyquist-contour-and-margins.webp` | `handout` / `step-05` / `step-07` | (a) `K=4` 双裕度几何标尺；(b) 三阶标杆顺时针 `90°` 补弧、`K=7` 临界穿越与 `τ_crit≈0.1135 s` 旋转曲线 | `media/raw/generate_2026_figures.m` → `generated-data/2026-nyquist-bode.csv` → `media/raw/render_2026_figures.py`（核验图输出至 `verify-preview/`，不覆盖已批准成品哈希） |
| `media/processed/3-6-fig-02-bode-criterion-and-dual-margins.webp` | `handout` / `step-09` / `step-10` | 标杆 `K=4` 的 Bode 对数频率判据与低裕度警示图（`γ=15.27°, Kg=4.86 dB`） | 同上 |

## 二、原生矢量与实时计算组件

- `step-01`：`content.figure` 原生 `pipeline`（3 行流程管线）
- `step-02`：`content.figure` 原生 `roadmap`（4 阶学习路线图）
- `step-04`：`content.formula` 动态公式剧场（3 行 Token 高亮）
- `step-08`：`compute.panel` 共享实验台 `bode_nyquist_lab`（Rust WASM 实时计算三域响应与双裕度）
- `step-11`：`content.rich` MATLAB / GNU Octave 双兼容 11 行脚本（3 拍高亮）
- `step-13`：`content.figure` 原生 `infograph`（4 象限全景总结图）

## 三、历史归档资源隔离说明

以下旧版（2025/2026 早期零点设计工作坊）资源仅作历史留存，**不进入 2026 版学生端视图、交互契约 manifest 或现行讲义正文**：
- `3-6-cover-comic.png`、`3-6-info.png`、`3-6-design-map.png`、`3-6-pd-design.png`、`3-6-rate-feedback-design.png`、`3-6-pd-rate-structure.png`、`3-6-lead-design.png`、`3-6-pd-frequency-design.png`、`3-6-rhp-boundary.png`、`3-6-intro-video.mp4`、`3-6-audio.m4a`、`3-6-slides.pdf`、`3-6-course.mp4`。
