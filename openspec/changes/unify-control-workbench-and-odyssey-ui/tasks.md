## 1. 共享控制仪表组件与云端同步钩子

- [x] 1.1 实现 `src/features/control-workbench/persistence/use-workbench-cloud-persistence.ts`，支持工作台状态节流保存、命名快照 CRUD、对比选择与 `401` 游客本地会话回退
- [x] 1.2 实现 `src/features/control-workbench/components/{workbench-param-field,workbench-curve-chart,workbench-metric-strip,workbench-snapshot-bar}.tsx`，采用亮/暗双主题语义令牌

## 2. 预设面板接入共享仪表与实时控制引擎曲线

- [x] 2.1 升级 `composite-control-preset.tsx`：移除硬编码暗色类，接入 `computeAnalysisBrowser` 实时求解闭环响应 `y(t)`、控制量 `u(t)`、实时指标条及快照叠加对比
- [x] 2.2 升级 `predictive-control-preset.tsx`：移除硬编码暗色类，接入 `computeAnalysisBrowser` 实时求解 MPC / 优化 PID 曲线与参数结果，严格将隐匿工况标记为仅官方评测
- [x] 2.3 升级 `blackbox-identification-preset.tsx`：切换语义双主题令牌，新增实验 `u(t)/y(t)` 曲线与六自由度预演横摇/舵角波形图，并改为按需触发预加载控制引擎

## 3. 工作台三区工作室重构与控灵助手接入

- [x] 3.1 重构 `control-workbench-shell.tsx` 为顶部上下文条、桌面双栏导轨+主画布与底部证据栏结构，保留全部既有治理 `data-*` 属性与面板契约
- [x] 3.2 在 `control-workbench-shell.tsx` 中绑定云端持久化快照栏与脱敏 `useOptionalGlobalAI()` / `KonlingEntryPointButton`

## 4. 控制奥德赛外壳、就绪门禁与语义主题统一

- [x] 4.1 在 `src/app/interactive-learning/control-odyssey/page.tsx` 接入 `AppShell`、`JourneyCompanionBar` 与安全区契约，在 `odyssey-arena-bridge-shell.tsx` 移除孤立硬编码暗色样式
- [x] 4.2 在 `GameCanvas.tsx` 实现非阻塞控制引擎加载/重试状态横幅，并在 `ControlOdysseyGame` 中同步关卡上下文至可选 `GlobalAI` 助教

## 5. 验证与独立代理审核

- [x] 5.1 新增 `workbench-shared-instruments.test.tsx` 与 `control-odyssey-ui-unification.test.ts`，并通过全部控制工作台、奥德赛、壳层治理 Vitest、`typecheck`、定向 `eslint` 与 `openspec validate --strict`
- [x] 5.2 调用只读独立子代理按仓库 Code Review Rules 审查 Change 2 变更，修复全部 P0/P1 问题并完成复验
