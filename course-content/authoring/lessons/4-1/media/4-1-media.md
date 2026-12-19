# 4-1 媒体目录说明（2026 版）

- **当前生效目录**：
  - `published/`：存放 2026 版已批准的 `4-1-fig-01-integral-criteria-and-bandwidth-cap.{png,pdf}` 与 `4-1-fig-02-topology-and-deadbeat-comparison.{png,pdf}`。
  - `processed/`：运行时分发副本（`4-1-fig-01`、`4-1-fig-02` PNG 与 `published/` 同 SHA-256）；其余 11 张旧 PNG 与 4 项旧音视频/课件属历史隔离资产，不在 2026 版互动课挂载。
  - `raw/`：保留 `generate_4_1_figures.py`（成品出图脚本）与 `generate_2026_figures.m`（MATLAB/GNU Octave 双兼容独立核验脚本，导出 `generated-data/verify_4_1_thermal.csv` 与 `verify_4_1_cap.csv`）；其余旧脚本属历史遗留。

详细哈希与核验说明见 `../design/4-1-multimedia.md` 与 `processed/4-1-media.md`。
