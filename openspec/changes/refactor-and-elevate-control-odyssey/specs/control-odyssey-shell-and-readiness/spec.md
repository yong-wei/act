## MODIFIED Requirements

### Requirement: Control Odyssey page uses the unified platform AppShell
`/interactive-learning/control-odyssey` SHALL render inside `AppShell` with `fillViewport={true}`、student navigation、breadcrumbs、单点 `JourneyCompanionBar` and floating-dock safe area metadata；教案复用壳层 `src/resources/interactive-learning/control-odyssey/index.tsx` MUST 解除对 `useSearchParams` 的硬绑定并消费 `showEducation` 控制教学引导显示，且 `src/features/control-odyssey/**` MUST NOT 反向导入 `src/app/**`。

#### Scenario: Standalone, Arena-launched, or lesson-embedded Control Odyssey loads
- **WHEN** 用户访问 `/interactive-learning/control-odyssey` 或在 BOPPPS 教案中嵌入控制奥德赛资源
- **THEN** 独立页面 SHALL 以一屏完整舞台渲染统一可折叠导航与语义平台背景/前景令牌，且仅渲染一处 `JourneyCompanionBar`；教案嵌入场景 SHALL 在无 `Suspense` URL 参数依赖的情况下正常响应 `showEducation`。

### Requirement: GameCanvas communicates control-engine readiness without blocking start flows
`GameCanvas` / `StageViewportView` SHALL 在进入 `INTRO` 或选关阶段预加载仿真内核，跟踪异步就绪状态（`loading`, `ready`, `error`），使用全中文且不含 `Rust`、`WASM`、`积分器`、`通关时间` 或内部标识的学生友好文案提供重试入口，并在游戏运行期间采用 HiDPI 7 层矢量深海 AUV 渲染（含海图选关、幽灵航迹对比、撞壁智能归因与 `<150ms` 原地重飞、飞行中 `T` 键实时调参抽屉、与内核同源的方框图与示波器、`useId()` 隔离的 `AuvAvatar` 矢量体及 `VICTORY` 单次锁存提交）。

#### Scenario: Control engine loads asynchronously, encounters an error, or runs in-game stages
- **WHEN** 仿真内核未就绪、初始化失败，或学习者在深海航道中试飞、撞壁、实时调参或冲线通关
- **THEN** 界面 SHALL 展示不含内部实现术语的中文状态/诊断文案，使用 `调节时间` 标注 `settlingTime`，按 `runId` 锁存单次 `VICTORY` 同步避免永久 `pending`，并在桌面与 `390×844` 移动端双主题下保持完整可用。

## ADDED Requirements

### Requirement: AUV hardware sandbox route enforces server-side access guard
`/interactive-learning/resources/control-odyssey-v1/ship` SHALL 由服务端组件核验会话角色与运行环境：仅允许管理员账号或在 `development`/`test` 环境下访问深海 AUV 外观与硬件分级实验室，非授权生产请求 MUST 在服务端直接拦截返回 403 提示页而不暴露实验室交互界面。

#### Scenario: Unauthorized production user visits the AUV sandbox
- **WHEN** 非管理员用户在生产环境下访问 `/interactive-learning/resources/control-odyssey-v1/ship`
- **THEN** 服务端页面 MUST 直接返回受限访问提示页且不渲染客户端调试实验室组件。
