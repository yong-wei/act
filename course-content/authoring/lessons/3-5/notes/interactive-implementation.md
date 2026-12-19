# 单元 3-5 互动课程实现说明（2026 版 Classroom 2.0）

- **路由与身份**：保留 `volumes.ts` 既定 `unit-3-5-zero-dynamic-improvement` 与 `presetKey: unit-3-5-zero-dynamic-improvement-v1`，标题更新为《3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析》。
- **契约与运行态**：`3-5-interactive-contract.yaml` 与 `course-content/runtime/lessons/3-5/interactive-manifest.json` 逐字节一致（`contract_version: 2`，13 幕 5400 秒）。
- **实验台复用**：`step-08` 挂载 `ship_cruise_static_lab`，实测固定开环、纯比例 `K=4.5/10` 与扰动前馈+温和反馈 4 拍的逆风掉速与噪声控制量冲突，并与归一化 `1/(s+1)` 标杆清晰区分。
- **历史兼容与媒体隔离**：`src/lib/unit-3-5-course.ts` 完整保留既有导出符号；旧版“零点引入”媒体资产在 `3-5-multimedia.md` 及 `3-5-media.md` 中声明隔离，`step-13` 使用原生矢量 `infograph`。
