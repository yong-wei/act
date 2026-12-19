# 2-5 互动课程实现说明（2026 版 Classroom 2.0）

- 路由标识：`unit-2-5-bode-identification-and-margin`（Preset Key：`unit-2-5-bode-identification-and-margin-v1`）
- 课程契约：`course-content/authoring/lessons/2-5/design/2-5-interactive-contract.yaml`（`contract_version: 2`，13 幕 `step-01` ~ `step-13`，总时长 `5400s`）
- 页面模块与真源：
  - 课次步骤与实验契约：`src/lib/unit-2-5-course.ts`（`UNIT_2_5_LESSON_STEPS`、`UNIT_2_5_PAGE_CONTRACTS`）
  - 课堂 AI 上下文：`src/lib/unit-2-5-ai-contexts.ts`
  - 路由与目录注册：`interactive-lesson-identity.ts`、`manifest-course-route-segments.ts`、`batch-a-classroom-shell.ts`、`batch-a-classroom-pages.tsx`（直接挂载 Classroom 2.0 `pilot-pages`）、`course-catalog.ts`、`course-submission-gate-inventory.ts`、`learning-catalog.ts`、`presets/index.ts` 与 `unit-2-5-bode-identification-and-margin.ts`
  - 互动实验台：`step-08` 复用 `bode_nyquist_lab`（三阶默认模型 $K/[s(Ts+1)(0.25s+1)]$，`lockFreqView: 'bode'`、`hideMargins: false`，遥测通过 `buildNonShipLabTelemetryPayload` 同步上报 `gain` 与 `T`）。
- 验证要点：
  - 全部 12 张核心知识卡（`KP-124`–`KP-129`、`KP-131`–`KP-136`）与图谱覆盖闭合；
  - `step-11` 11 行 MATLAB/Octave 双兼容脚本（`margin` + `bode` + `fprintf`）在本地 Octave 实跑通过（0 退出码）；
  - 单元测试位于 `src/features/interactive/__tests__/unit-2-5-course.test.ts`。
