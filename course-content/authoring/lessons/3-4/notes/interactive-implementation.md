# 单元 3-4 互动课程实现说明（2026 版 Classroom 2.0）

- **路由与身份**：保留 `volumes.ts` 既定 `unit-3-4-root-locus-reading-validation` 与 `presetKey: unit-3-4-root-locus-reading-validation-v1`，标题更新为《3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界》。
- **契约与运行态**：`3-4-interactive-contract.yaml` 与 `course-content/runtime/lessons/3-4/interactive-manifest.json` 逐字节一致（`contract_version: 2`，13 幕 5400 秒）。
- **实验台升级**：`step-08` 挂载 `root_locus_lab`（`plantDenominator: [1, 7, 12, 0]`, `gainRange: [2.0, 80.0, 1.0]`, `initialParams: { gain: 24.0, zeroLoc: 3.0 }`, `hideMargins: true`），并在 `control-stage-lab.tsx` 增补含 `zeroLoc` 时向前端/AI 遥测透传 `{ K, z }` 的支持，四组预设 `(6.0, 40) → (6.0, 24) → (3.0, 24) → (1.0, 24)` 与 Rust WASM 实算完全一致。
- **历史兼容与媒体隔离**：`src/lib/unit-3-4-course.ts` 完整保留既有导出符号；旧版媒体资产在 `3-4-multimedia.md` 及 `3-4-media.md` 中声明隔离，`step-13` 使用原生矢量 `infograph`。
