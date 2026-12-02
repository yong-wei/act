## 1. 学生竞技场大厅重设计

- [x] 1.1 优化 `src/features/arena/arena-hall.tsx` Hero 区域密度并展示现行统一评测协议口径与关键汇总指标
- [x] 1.2 为 `arena-hall.tsx` 增加训练阶段/公开度快捷药丸、当前筛选数量与一键重置，以及右侧训练能力卡片联动筛选交互

## 2. 学生挑战详情、历史归档切换与就地控灵助教

- [x] 2.1 新增 `src/features/arena/arena-challenge-konling-button.tsx`，使用 `useOptionalGlobalAI()` 同步脱敏挑战上下文并提供就地控灵入口
- [x] 2.2 更新 `challenge-leaderboard-browser.tsx`、`challenges/[taskId]/page.tsx` 与 `challenge-detail.tsx`，支持现行榜单与可选历史旧协议归档记录的显式只读切换，同时守卫隐藏榜单策略

## 3. 教师竞技场配置与发布报告优化

- [x] 3.1 优化 `src/features/arena/teacher/teacher-arena-config.tsx`：移除冗余顶栏、拆分为三步结构化配置卡片、将方法/可见性/状态/任务名转换为中文标签、增加已发布挑战状态汇总与筛选标签
- [x] 3.2 优化 `src/app/teacher/arena/publications/[publicationId]/page.tsx` 生命周期徽标差异化语义色调与数字排版，保持权限恢复与操作契约不变

## 4. 验证与独立代理审核

- [x] 4.1 新增 `src/features/arena/__tests__/arena-surfaces-redesign.test.tsx`，完成全部相关 Vitest、`typecheck`、定向 `eslint` 与 `openspec validate --strict`
- [x] 4.2 调用只读独立子代理按仓库 Code Review Rules 审查 Change 3 变更并修复任何 P0/P1 问题
