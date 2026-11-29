## 1. 规范与编辑总纲（Phase 0）
- [x] 1.1 创建并固化五卷重构总纲 `course-content/docs/interactive-handout-editorial-blueprint.md`
- [x] 1.2 创建 OpenSpec 变更 `add-interactive-html-handout-book` 并通过 `--strict` 校验

## 2. 数据库与后端接口（笔记 + 进度 + 埋点）
- [x] 2.1 在 `prisma/schema.prisma` 扩展 `LearningNote` 并新增 `HandoutReadingProgress`
- [x] 2.2 新增幂等 SQL 迁移并执行 `prisma migrate deploy` / `prisma generate`
- [x] 2.3 实现 `/api/learning-notes`、`/api/learning-notes/[id]` 与 `/api/handout-progress` API（Zod + NextAuth 鉴权）
- [x] 2.4 在 `src/lib/data-governance/event-types.ts` 注册讲义阅读探索事件与独立权重的自测事件

## 3. 编译管线、全书索引与质量门禁
- [x] 3.1 实现 `src/lib/interactive-handout/{types,parser,loader}.ts`，含 `stripInteractiveDirectivesForPrint`
- [x] 3.2 实现 `scripts/handout/compile-interactive-handouts.mjs` 生成运行态 31 讲结构化讲义与 `handout-book-index.json`
- [x] 3.3 实现 `scripts/handout/validate-interactive-handouts.mjs` 强制执行精装讲义文风与结构门禁

## 4. 首课标杆 1-3 重写
- [x] 4.1 按活书四原则与五幕蓝图重写 `course-content/authoring/lessons/1-3/design/1-3-handout.md`
- [x] 4.2 编译并验证 `1-3` 作者态与运行态同步、锚点一致及门禁零错误

## 5. HTML 交互阅读器与四处入口收敛
- [x] 5.1 构建 `src/features/interactive/handout-reader/`（内联渲染+微浮窗、块水合器、`⌘K` 全书搜索、轻笔记面板、全屏电子书阅读器、课堂伴随栏）
- [x] 5.2 新增 `/interactive-learning/handouts` 与 `/interactive-learning/handouts/[lessonId]` 路由并注册 AppShell 契约
- [x] 5.3 收敛 `/interactive-learning` 首页、单课入口页、课堂伴随栏/抽屉、自适应路径目标与 `runtime-markdown.tsx` 打印兼容

## 6. 全面测试与浏览器端到端验收
- [x] 6.1 运行 `typecheck`、OpenSpec 严格校验、讲义门禁脚本及全部新增/受影响 Vitest 单测
- [x] 6.2 编写并运行 `tests/interactive-handout-book.spec.ts` Playwright 验收与视觉截屏质检，回归 `unit-1-3` 与 `konling` 用例
