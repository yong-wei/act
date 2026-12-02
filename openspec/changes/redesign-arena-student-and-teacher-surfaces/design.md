## Context

本变更作为三阶段升级的最后一环，在 Change 1 已落地 `analysis-whitebox-v2`、`blackbox-official-v2` 与 `includeLegacyProtocols` 数据隔离的前提下，统一打磨学生与教师直接面对的竞技场表面，并严格守住既有页面契约（`arena-entry-ui.test.ts`、`arena-teacher-config.test.ts`、`arena-publication-report.test.ts`、`simulation-arena-workbench-experience-ui.test.ts`）。

## Goals / Non-Goals

- **Goals**
  - 提升学生竞技场大厅的可扫读性与筛选效率，保留能力训练地图与发布生命周期边界。
  - 在挑战详情页显式呈现现行协议与历史旧协议归档切换（默认仅现行），并提供脱敏就地控灵助教入口。
  - 让教师配置端与发布报告端去机读标识化，减少表层冗余并增强发布管理可控性。
- **Non-Goals**
  - 本变更不修改数据库 Schema、评估算法（已于 Change 1 完成）或工作台/奥德赛（已于 Change 2 完成）。
  - 榜单历史归档切换仅针对挑战详情榜单浏览器只读展示，不放开旧协议参与当前榜单计算或作业计分。

## Decisions

1. **客户端轻量助教包装与可选 AI 上下文**：新增 `ArenaChallengeKonlingButton` 客户端组件挂载在 `ChallengeDetail` 服务端组件内部，使用 `useOptionalGlobalAI()`，确保 `renderToStaticMarkup` 等纯服务端或无 Provider 测试环境零报错，且黑盒对象永不传入模型公式。
2. **现行与历史榜单数据服务端对称过滤**：`challenges/[taskId]/page.tsx` 对 `legacySubmissions` 复用与 `submissions` 完全一致的 `hideFullPublicationLeaderboard` 与 `filterArenaSubmissionsForHiddenPublicationPolicy` 规则后再经 `getChallengeLeaderboardBrowserData` 脱敏投影，避免在作业隐藏榜单期间通过历史切换旁路泄露他人成绩。
3. **保留既有测试字符串契约的同时优化视觉层次**：保留所有 `data-*` 治理标记及 `<select>` 标签，同时以快捷阶段/公开度药丸与能力卡片联动提升交互效率。
