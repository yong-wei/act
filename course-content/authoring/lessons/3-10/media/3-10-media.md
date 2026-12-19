# 3-10 媒体资源清单（2026 版）

## 现行 2026 有效图片（保留已批准哈希）
- `processed/3-10-fig-01-closed-loop-specs-and-three-bands.webp`（`2e55b50fab27e579d9c266edd47303a78465f0d0abc6fbcc959a14c84c50a546`）及 `.pdf`（`d326ae0a8f633cab25c4f7d97769cbc4464ac28010929a8210ec3f5890233921`）
- `processed/3-10-fig-02-three-domain-and-co2-perturbation.webp`（`bdf7bf6c7c66527f5edff37e672325b54ad67d62d417347b5c471d0073685834`）及 `.pdf`（`cc8cab68f795a8c0c0a287c0acbc12a6bd69b6873a40513b23e470fd91778c1f`）

## 核验脚本输出说明
- `raw/generate_2026_figures.m`：将三份核验 CSV（`2026-closed-loop-st.csv`、`2026-flex-step.csv`、`2026-co2-corners.csv`）写入 `raw/generated-data/`。
- `raw/render_2026_figures.py`：将核验预览图写入 `raw/generated-data/verify-preview/`（`3-10-fig-01-verify.png` 与 `3-10-fig-02-verify.png`，部分覆盖成品曲线，不覆盖上述四份已批准成品哈希）。
