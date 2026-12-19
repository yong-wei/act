# 3-9 媒体资源清单与隔离说明（2026 版）

## 现行 2026 有效图片（保留已批准哈希）
- `processed/3-9-fig-01-four-version-comparison.webp`（`9c91cd8e55c2ba4a8fda80f3f569fa4dfd792ce416171e66fd029dc55a6925c8`）及同名 `.pdf`（`ae4dec7634812d6767482d857ce803528cc4b8d78d2c19e0b690584c88100074`）
- `processed/3-9-fig-02-car-lab-stabilization-challenge.webp`（`4dbbc1d6a6001650eff18f884aba30720549d62c419d978604b3fa197c0aea29`）及同名 `.pdf`（`39a49ffc4bf84b02290fccbe6279923996a912fc95ed445143041b960715fca5`）

## 核验脚本与观察版图输出说明
- `raw/generate_2026_figures.m`：将三份核验 CSV（`2026-four-versions.csv`、`2026-rhp-and-car.csv`、`2026-car-nyquist.csv`）写入 `raw/generated-data/`。
- `raw/render_2026_figures.py`：
  - 核验预览图写入 `raw/generated-data/verify-preview/`（`3-9-fig-01-verify.png` 部分覆盖 (a)(b)；`3-9-fig-02-verify.png` 部分覆盖 (b)(c)）。
  - `step-05` 无答案观察版图写入 `processed/3-9-fig-01-four-version-blind.webp`（不覆盖上述四份已批准成品哈希）。

## 已隔离旧版资源（不进入 2026 互动课）
- 8 张旧版 PNG：`3-9-cover-comic.png`、`3-9-info.png`、`3-9-baseline-quad.png`、`3-9-zero-line-quad.png`、`3-9-integral-weak-quad.png`、`3-9-integral-strong-quad.png`、`3-9-integral-corrected-quad.png`、`3-9-lag-quad.png`。
- 4 项旧版音视频/课件：`3-9-intro-video.mp4`、`3-9-audio.m4a`、`3-9-slides.pdf`、`3-9-course.mp4`。
