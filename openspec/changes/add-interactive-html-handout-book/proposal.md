## Why

当前 31 门课程的长篇讲义（总计 43.3 万字）仅作为静态 Markdown/PDF 打印页面存在，与 Classroom 2.0 16:9 互动课堂完全脱节（课堂抽屉平均仅 56 字且未启用正文行内 KaTeX）；同时旧讲义普遍存在教研后台模板头、AI 防御式否定腔、普通术语反引号污染与工单黑话等问题。需要将讲义升级为**一源双投影的全互动 HTML 教材体系**，在保留全部 31 课现有互动步骤零破坏的前提下，实现「课堂即讲义、讲义即课堂」。

## What Changes

- **全书统一架构与入口收敛**：
  - 建立唯一纯净全屏互动电子书路由 `/interactive-learning/handouts`（整本 5 卷 31 讲总目录、阅读进度与 `⌘K` 全文/术语毫秒检索）及 `/interactive-learning/handouts/[lessonId]`（三主题沉浸阅读、渐进披露微浮窗/深推折页、行内 WASM 实验与参数联动、行内微自测、控灵随滚动伴读、双向跳回课堂幕次）。
  - 在 `/interactive-learning` 首页、单课入口页 `/interactive-learning/courses/[routeSegment]`、课堂侧边伴随栏（替换原 56 字占位抽屉，跟随当前 `stepId`）及自适应学习路径（允许 `/interactive-learning/handouts/[lessonId]` 作为合法 `handout` 落点）汇聚指向同一套讲义系统，并保持 `handout-print` 专供 A4 打印与 PDF。
- **编译器、索引与文风/结构质量门禁**：
  - 定义声明式交互讲义语法（`<!-- step-sync: ... -->`、`{{tip|...}}`、`{{param|...}}`、`:::lab`、`:::compare-loop`、`:::derivation`、`:::deepdive`、`:::quickcheck`、`:::callout`、`:::symbols`）及打印无损降级器 `stripInteractiveDirectivesForPrint`。
  - 编译生成每课运行态结构化产物 `interactive-handout.json`、兼容清洗后的 `<id>-handout.md`（保持既有 `#h<n>-<slug>` 锚点稳定），以及全书结构化索引 `handout-book-index.json`。
  - 增加文风与结构自动化门禁，拦截后台模板头、防御式否定腔泛滥、非代码反引号污染、Pandoc 导出残迹及缺失幕次绑定。
- **后端统一笔记、阅读进度与分层治理埋点**：
  - 扩展 `LearningNote` 模型（关联 `lessonId`/`sectionAnchor`/`stepId`/`sourceSurface`/`sessionId`/`tags` 并预留划词与仿真快照接口）与 `/api/learning-notes` CRUD API，打通课堂与全屏电子书双向同步记笔记。
  - 新增 `HandoutReadingProgress` 模型与 `/api/handout-progress` API，持久记录小节完读、续读锚点、时长与交互次数，并与自适应学习路径进度联动。
  - 在数据治理协议中注册过程探索二级事件与带独立自读权重的核心自测事件，与随堂正式交卷严格隔离。
- **五卷总纲与首课标杆 `1-3`**：
  - 固化 [interactive-handout-editorial-blueprint.md](../../course-content/docs/interactive-handout-editorial-blueprint.md) 为长期编辑真源，保持当前 31 讲编号稳定；
  - 将 `1-3` 讲义重写为全互动精装标杆，供浏览器实读验收；其余 30 讲首期由同一电子书引擎自动兼容清洗渲染。

## Capabilities

### New Capabilities

- `interactive-handout-book`: 互动 HTML 讲义编译契约、全书目录与检索索引、三态阅读器（课堂伴随栏 / 全屏电子书 / A4 打印兼容）、渐进披露指令、文风门禁，以及学习笔记/阅读进度/分层画像埋点接口。

### Modified Capabilities

- 无破坏性修改；现有 `structured-textbook-runtime`（7 本外部经典参考教材）、`unified-textbook-reader`、Classroom 2.0 31 课 `interactive-manifest.json` 步骤与 `handout-print` 路由均保持完全兼容。

## Impact

- 数据库与服务端：`prisma/schema.prisma`、`prisma/migrations/20261127160000_add_interactive_handout_progress_and_notes/`、`src/app/api/learning-notes/**`、`src/app/api/handout-progress/route.ts`、`src/lib/data-governance/event-types.ts` 等。
- 讲义引擎与内容：`src/lib/interactive-handout/**`、`src/features/interactive/handout-reader/**`、`scripts/handout/**`、`course-content/docs/interactive-handout-editorial-blueprint.md`、`course-content/authoring/lessons/1-3/design/1-3-handout.md` 及运行态生成物。
- 路由与既有桥接：`src/app/interactive-learning/handouts/**`、`src/app/interactive-learning/page.tsx`、`src/app/interactive-learning/courses/page.tsx`、`src/features/interactive/classroom-runtime/{unified-course-entry,student-stage,student-replay-view,stage-viewport,pilot-pages}.tsx`、`src/components/shared/runtime-markdown.tsx`、`src/features/personalization/path-planning/adaptive-path-destination-contract.ts`、`src/lib/platform-appshell-contract.ts`。

## Non-goals

- 首期暂不在前端开启划词高亮气泡与仿真参数快照 UI（但数据库字段与 API 接口预留完整）。
- 首期仅对 `1-3` 完成精装重写，其余 30 讲在首期标杆验收前先通过统一引擎兼容清洗呈现，分批升级不在本变更首期阻断。
- 不改变任何现有 31 课 16:9 互动课堂舞台步骤、布局、节拍及原有验收基线。
