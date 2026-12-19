# 4-4 数值产线说明（2026 版）

## 1. 2026 版正式图像与独立核验脚本

- 正式批准成品图（`../processed/` 与 `../published/`，SHA-256 见 `../processed/4-4-media.md`）：
  - `4-4-fig-01-root-locus-pid-and-zn.{png,pdf}`
  - `4-4-fig-02-bode-series-and-notch.{png,pdf}`
- 独立 MATLAB/GNU Octave 复算脚本：`generate_2026_figures.m`
  - 仅导出 `generated-data/verify_4_4_root_locus.csv`、`generated-data/verify_4_4_pid.csv`、`generated-data/verify_4_4_bode.csv`，绝不覆写已批准 PNG/PDF。
  - 运行命令：`octave-cli -qfH --no-gui course-content/authoring/lessons/4-4/media/raw/generate_2026_figures.m`

## 2. 历史脚本（保留追溯，2026 版不调用）

- `generate_diagnosis_data.m`、`generate_optimization_data.m`、`render_diagnosis_figures.py`、`render_gradient_descent.py`、`render_optimization_figures.py` 为旧版“多目标权衡与优化建模”历史产物，保留以备追溯。
