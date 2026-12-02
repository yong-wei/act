## Why

完成统一控制引擎内核与评估协议升级（Change 1）及控制工作台与控制奥德赛统一改版（Change 2）后，竞技场前端在学生端与教师端仍保留早期堆叠结构与工程细节暴露：
1. **学生端 `/arena` 大厅**：顶部 Hero 区域塞满四段流程说明导致核心入口下移，8 项下拉筛选平铺、缺乏训练阶段/公开度快速切换与一键重置，右侧能力列表未形成交互闭环。
2. **学生端 `/arena/challenges/[taskId]` 详情页**：未展现历史旧协议归档（v1）与现行统一引擎协议（v2）的显式只读切换，且缺少不泄露隐藏参数的就地控灵助教入口。
3. **教师端 `/teacher/arena` 与发布报告页**：配置面板仍存在与外层工作台壳层重复的顶栏、大表单未分段、页面上直接暴露机读标识（如 `serial-compensator`、`class`、`paused`、`task-*`）以及发布生命周期状态色调区分不清等问题。

## What Changes

- **重设计学生竞技场大厅（`arena-hall.tsx`）**：精简首屏 Hero 与统一引擎评估口径标识；引入训练阶段/模型公开度快捷药丸标签、当前激活筛选计数与一键重置；支持点击右侧“训练能力覆盖”卡片联动筛选；保留全部 `ArenaPageShell`、发布生命周期徽标及治理标记。
- **升级挑战详情、历史协议归档切换与就地控灵助教（`challenge-detail.tsx`、`challenge-leaderboard-browser.tsx`、`arena-challenge-konling-button.tsx`、`challenges/[taskId]/page.tsx`）**：增加脱敏的 `ArenaChallengeKonlingButton`（仅注入公开目标与允许方法）；榜单浏览器默认严格展示现行官方协议排行，当存在已授权历史归档记录时提供显式只读切换按钮（带历史归档提示横幅）；严格守卫作业隐藏榜单策略与黑盒不可见约束。
- **重构教师竞技场配置与优化发布报告页（`teacher-arena-config.tsx`、`publications/[publicationId]/page.tsx`）**：去除重复顶栏、将发布配置划分为三段清晰步骤、用中文显示映射替换可见机读标识、增加已发布挑战状态摘要条与状态筛选标签，并在发布报告页采用差异化生命周期语义色板。

## Capabilities

### New Capabilities
- `arena-student-surfaces-redesign`: 学生竞技场大厅渐进筛选与能力映射交互、挑战详情就地控灵助教及现行/历史归档榜单只读隔离切换。
- `arena-teacher-surfaces-redesign`: 教师竞技场分段配置、去机读中文展示映射、发布状态摘要筛选及发布报告生命周期视觉语义。

## Impact

- **学生竞技场页面**：`src/features/arena/arena-hall.tsx`、`src/features/arena/challenge-detail.tsx`、`src/features/arena/challenge-leaderboard-browser.tsx`、`src/features/arena/arena-challenge-konling-button.tsx`、`src/app/arena/challenges/[taskId]/page.tsx`。
- **教师竞技场页面**：`src/features/arena/teacher/teacher-arena-config.tsx`、`src/app/teacher/arena/publications/[publicationId]/page.tsx`。
- **测试**：`src/features/arena/__tests__/arena-surfaces-redesign.test.tsx` 及既有 UI / 榜单 / 教师配置回归套件。
