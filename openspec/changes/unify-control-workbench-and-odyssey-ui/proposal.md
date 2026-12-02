## Why

完成统一 Rust 计算内核与工作台云端持久化底座（Change 1）后，控制工作台与控制奥德赛仍存在三项界面与交互断层：
1. 复合补偿、预测控制与黑盒辨识预设仍使用硬编码暗色卡片与静态数字摘要，缺少与经典工作台一致的实时控制引擎曲线可视化、滑动调参条、快照对比与亮/暗双主题语义适配。
2. `ControlWorkbenchShell` 将设计流程、对象选择、布局配置、证据栏全部平铺在同权手风琴卡片中，未能体现以分析曲线为主画布的三区工作室层次，也未接入 Change 1 的云端草稿/快照持久化与就地控灵 AI 助教。
3. `/interactive-learning/control-odyssey` 仍游离在平台 `AppShell` 之外，`OdysseyArenaBridgeShell` 与 `GameCanvas` 使用孤立暗色样式且缺少非阻塞的控制引擎就绪与失败重试状态提示。

## What Changes

- **共享控制工程仪表组件与云端同步钩子**：新增主题感知的共享滑块参数控件 `WorkbenchParamField`、交互式 SVG 工程曲线图 `WorkbenchCurveChart`、紧凑指标条 `WorkbenchMetricStrip`、云端快照对照栏 `WorkbenchSnapshotBar` 及云端同步/游客本地回退钩子 `useWorkbenchCloudPersistence`。
- **升级复合补偿、预测控制与黑盒预设**：全部切换至平台语义主题令牌（亮/暗双主题兼容），复合与预测预设通过紧凑浏览器分析内核实时计算闭环阶跃响应与执行器控制时序（支持置顶快照对比曲线、不泄露隐藏官方多工况数值），黑盒预设支持实验输入输出样本曲线与六自由度预演横摇/舵角波形可视化并采用惰性预加载。
- **控制工作台三区工作室重构与就地控灵助手**：将 `ControlWorkbenchShell` 重构为“顶部上下文条 + 桌面双栏（左侧工程控制/云端快照导轨 + 右侧主分析画布）+ 底部证据与支持栏”，保留全部既有治理 `data-*` 契约，并接入脱敏后的 `useOptionalGlobalAI()` 上下文与就地 `KonlingEntryPointButton`。
- **控制奥德赛外壳、就绪门禁与语义主题统一**：`/interactive-learning/control-odyssey` 接入统一 `AppShell`、`JourneyCompanionBar` 与平台浮动停靠安全区；`OdysseyArenaBridgeShell` 切换至语义主题令牌；`GameCanvas` 增加非阻塞控制引擎就绪/重试提示；`ControlOdysseyGame` 接入可选控灵上下文同步。

## Capabilities

### New Capabilities
- `control-workbench-ui-unification`: 控制工作台顶部上下文条、左栏导轨与主画布三区分析优先布局、云端状态/快照同步集成及脱敏就地控灵助手集成。
- `control-workbench-shared-instruments`: 跨预设复用的实时曲线绘图、滑动参数输入、紧凑指标条、快照对比工具与语义双主题视觉契约。
- `control-odyssey-shell-and-readiness`: 控制奥德赛接入 `AppShell`、语义主题化竞技场桥接栏、画布控制引擎就绪/重试状态提示与就地控灵助教联动。

## Impact

- **UI 与状态管理**：`src/features/control-workbench/components/*`、`src/features/control-workbench/persistence/use-workbench-cloud-persistence.ts`、`src/features/control-workbench/shell/control-workbench-shell.tsx`、`src/features/control-workbench/presets/{composite,predictive,blackbox}-*.tsx`。
- **Control Odyssey 与 Arena 桥接**：`src/app/interactive-learning/control-odyssey/page.tsx`、`src/features/arena/odyssey/odyssey-arena-bridge-shell.tsx`、`src/resources/interactive-learning/control-odyssey/{index.tsx,components/GameCanvas.tsx}`。
- **测试**：`src/features/control-workbench/__tests__/workbench-shared-instruments.test.tsx`、`src/features/control-workbench/__tests__/control-odyssey-ui-unification.test.ts` 与既有壳层/预设/治理测试。
