# 4-5 数值产线说明（2026 版）

## 1. 2026 版正式图像与独立核验脚本

- 正式批准成品图（`../processed/` 与 `../published/`，SHA-256 见 `../processed/4-5-media.md`）：
  - `4-5-fig-01-uncertainty-and-kharitonov.{png,pdf}`
  - `4-5-fig-02-small-gain-and-qft-templates.{png,pdf}`
- 独立 MATLAB/GNU Octave 复算脚本：`generate_2026_figures.m`
  - 仅导出 `generated-data/verify_4_5_kharitonov.csv`、`generated-data/verify_4_5_imc_sg.csv`、`generated-data/verify_4_5_qft.csv`，绝不覆写已批准 PNG/PDF。
  - 运行命令：`octave-cli -qfH --no-gui course-content/authoring/lessons/4-5/media/raw/generate_2026_figures.m`

## 2. 历史脚本（保留追溯，2026 版不调用）

- 本目录下既有旧版参数优化脚本与绘图产物仅作历史追溯。
