# 3-3 互动课程实现说明（2026 Classroom 2.0）

- **课次**：`3-3`（`3-3：闭环零极点效应、主导极点近似与失效反例三步闭环`）
- **路由与 Preset**：保留 `volumes.ts` 既定 `unit-3-3-root-locus-rules` / `unit-3-3-root-locus-rules-v1`
- **交互实验台**：`step-08` 采用共享 `control-stage-lab` 的 `pole_zero_explorer` 场景（`hideMargins: true`，`wn=2.0`，调控 LHP 零点 `z ∈ [0.6, 10.0]` 与 `ζ ∈ [0.15, 1.40]`），遥测汇总 `['z', 'zeta', 'timeOnStep']`。
- **MATLAB / GNU Octave 互校**：`step-11` 通过 `if exist('OCTAVE_VERSION', 'builtin'), pkg load control; end` 与 `fprintf(` 在两类环境下验证四阶标杆三步降阶与反例 2（`73.04% -> 20.50%`）。
