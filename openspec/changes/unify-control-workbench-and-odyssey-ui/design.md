## Context

Change 1 已为白盒五种方法与黑盒邮轮六自由度对象打通统一的 Rust 控制引擎（含浏览器紧凑分析包 `control_analysis`）及 `/api/control-workbench/**` PostgreSQL 持久化接口。本变更（Change 2）聚焦用户可见界面的统一工程体验与双主题收敛，在不破坏任何既有平台 `AppShell`、商业化 UI 治理门禁和学习者文案边界（不向学生暴露 `Rust`/`WASM`/内部标识）的前提下完成重构。

## Goals / Non-Goals

- **Goals**
  - 为 `composite`、`predictive` 与 `blackbox` 预设提供统一、主题兼容、实时响应的曲线与指标仪表，支持快照保存、置顶与曲线叠加对比。
  - 将 `ControlWorkbenchShell` 升级为三区分析优先工作室，接入云端持久化和脱敏就地控灵助教。
  - 将 `ControlOdyssey` 纳入 `AppShell` 导航与浮动控件安全区体系，提供非阻塞的控制引擎加载与失败重试提示。
- **Non-Goals**
  - 本变更不重构学生竞技场大厅 `/arena`、挑战详情 `/arena/challenges/[taskId]` 或教师端 `/teacher/arena` 页面（归属 Change 3）。
  - 本变更不重写经典四视图 `MultiRepresentationLinkageClient` 内部 ECharts/SVG 引擎，也不修改 DB BOPPPS 课次路由契约。

## Decisions

1. **轻量 SVG 曲线仪表替代重图表库增量**：`WorkbenchCurveChart` 使用纯 React + SVG 渲染，内置坐标归一化、格栅、参考线、多曲线叠加（含快照对比虚线）、悬停/焦点读数与加载/空/错误三态，零额外第三方运行时依赖且在亮/暗主题与 SSR/JSDOM 下行为确定。
2. **可选 AI 上下文与严格脱敏**：工作台与奥德赛均使用 `useOptionalGlobalAI()`，使独立组件测试无需外层 `GlobalAIProvider` 即可运行；黑盒挑战严禁向 `serverContext`、`promptContext` 或云端快照传入任何真实隐藏传递函数系数或隐匿工况曲线。
3. **非阻塞式云端同步与 401 游客回退**：`useWorkbenchCloudPersistence` 遇到 HTTP `401` 时静默切换至 `local-only`（依托 `sessionStorage` 镜像维护面板与快照），不弹出报错干扰未登录浏览或评测测试。
4. **Control Odyssey 壳层兼容既有同步测试**：`/interactive-learning/control-odyssey` 页面接入 `AppShell` 与 `Suspense`，同时保持 `ControlOdysseyGame` 的 `"启动引擎"` 交互非同步阻塞，物理引擎就绪提示与失败重试按钮收敛于 `GameCanvas` 覆盖条内。
