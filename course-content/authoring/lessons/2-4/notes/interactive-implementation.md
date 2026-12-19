# 2-4 互动课程实现说明（2026 版 Classroom 2.0）

- 路由标识：`unit-2-4-nyquist-margin-entry`
- 课程契约：`course-content/authoring/lessons/2-4/design/2-4-interactive-contract.yaml`（`contract_version: 2`，13 幕 `step-01` ~ `step-13`，总时长 `5400s`）
- 页面模块与真源：
  - 课次步骤与实验契约：`src/lib/unit-2-4-course.ts`（`UNIT_2_4_LESSON_STEPS`、`UNIT_2_4_PAGE_CONTRACTS`）
  - 课堂 AI 上下文：`src/lib/unit-2-4-ai-contexts.ts`
  - Manifest 课程配置：`src/features/interactive/courses/unit-2-4-nyquist-margin-entry.ts`
  - 实验台组件：`src/features/interactive/classroom-runtime/control-stage-lab.tsx`（新增 `integrator_first_order` 模板、`lockFreqView: 'nyquist'`、`hideMargins: true`，以 Rust 频响输出重构完整渐近线 `U = -KT` 全量程极坐标画布并屏蔽未讲授裕度指标）与 `src/features/interactive/classroom-runtime/student-stage.tsx`（补齐 `step-09` 非船模调参埋点 `trackWorkspaceParamChange`）。
- 验证要点：
  - 导出的 `course-content/runtime/lessons/2-4/interactive-manifest.json` 严格隔离旧版媒体资产，学生投影零答案泄露。
  - `step-11` 代码演练脚本采用 MATLAB/Octave 双兼容的 `linspace` + `squeeze(freqresp(G4, w))` 写法并在本地 Octave 实测通过（0 退出码）。
  - 单元测试位于 `src/features/interactive/__tests__/unit-2-4-course.test.ts`。
