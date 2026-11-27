## Context

全库 31 门自动控制原理互动课（`1-1`～`5-6`）已在 Classroom 2.0 架构下完成 16:9 舞台、原生 SVG 图示、Rust/WASM 物理引擎与控灵上下文升级。然而讲义侧仍处于「独立 1.4 万字静态打印文档 vs 课堂内 56 字纯文本抽屉」的割裂状态。

本次架构按「一源双投影」设计，遵循仓库既有 `course-content/authoring → runtime` 与 Rust/WASM 单一仿真内核约束。

## Goals / Non-Goals

**Goals:**
1. 建立整本互动讲义独立路由体系 `/interactive-learning/handouts` 与 `/interactive-learning/handouts/[lessonId]`，提供 5 卷 31 讲树形目录与 `⌘K` 全文/术语毫秒检索。
2. 实现课堂侧边栏实时跟随 `stepId`、全屏电子书沉浸精读（瓷白/纸感/暗黑三主题）与 `handout-print` A4 打印三种形态同源输出，不破坏现有 31 课 16:9 课堂步骤。
3. 在讲义流中水合现有 Rust/WASM `ControlStageLab`、原生对比实验（全部走 `useControlEngine()`）、分步公式推导、行内悬停/点击微浮窗、深度推导折页与行内即点即判微自测（随堂防剧透），并支持正文参数词条联动驱动实验。
4. 扩展 `LearningNote` 与新增 `HandoutReadingProgress`，提供 `/api/learning-notes`、`/api/handout-progress` 与分层治理埋点接入，完整支撑学习画像与自适应学习路径。
5. 固化五卷编辑总纲并重写 `1-3` 全互动精装标杆。

**Non-Goals:**
1. 本次不重编或拆分现有 31 讲互动课编号，保持 `1-1`～`5-6` 与互动课一一对应。
2. 不新建 TypeScript 物理积分器/stepper；所有新增对比实验须调用 `useControlEngine()`。
3. 首期不启用复杂划词批注气泡与仿真快照保存 UI，仅保留 Schema 与 API 扩展位。

## Decisions

### 1. 同源编译与兼容双轨（`edition: 'interactive' | 'compat'`）
- 讲义真源仍在 `course-content/authoring/lessons/<id>/design/<id>-handout.md`。
- 通过 `scripts/handout/compile-interactive-handouts.mjs` 编译产出：
  - `course-content/runtime/lessons/<id>/interactive-handout.json`（前端阅读器与课堂伴随栏直接消费的结构化章节 AST + 幕次映射 + 微件与浮窗元数据）；
  - 清洗后的 `course-content/runtime/lessons/<id>/<id>-handout.md`（保证既有 `course-bundle`、`handout-print` 及锚点索引 `#h<n>-<slug>` 稳定）；
  - `course-content/runtime/handout-book-index.json`（5 卷 31 讲目录树与全书检索语料）。
- 显式声明 `<!-- handout-edition: interactive -->` 或包含交互指令的讲义标记为 `edition: 'interactive'` 并受严格文风门禁约束；其余 30 讲自动清洗 Pandoc 属性 `{width=...}` 与孤立 `<p align="center">` 后作为 `edition: 'compat'` 立即可读可搜。

### 2. 渐进披露与交互指令语法
- `<!-- step-sync: step-01, step-02 -->`：绑定小节或段落与 `interactive-manifest.json` 幕次；
- `{{tip|显示词|展开解释|可选ref}}`：行内细节微浮窗（打印时降级为角标与文末注释）；
- `{{param|widgetId|K=4|K=4 临界会合点}}`：正文参数联动词条，触发同作用域实验参数更新；
- 围栏指令 `:::lab{...}`、`:::compare-loop{...}`、`:::derivation{...}`、`:::deepdive{...}`、`:::quickcheck{...}`、`:::callout{...}`、`:::symbols{...}`：水合为真实可交互组件，打印时无损渲染为静态图/文字卡/题卡。

### 3. 统一笔记与阅读进度架构
- 扩展现有空置模型 `LearningNote`：`lessonId` + `sectionAnchor` + `stepId` + `sourceSurface` + `sessionId` + `tags` + 预留 `blockId` / `quoteText` / `quoteRangeJson` / `widgetSnapshotJson`。
- 新增 `HandoutReadingProgress` 按 `(userId, lessonId)` 聚合阅读进度、小节覆盖、停留时长与探索/自测统计，推进路径节点时遵守既有路径完成规则。
- 埋点严格分层：阅读/浮窗/调参作为二级探索事件记录行为特征；行内自测与仿真校验携带 `sourceSurface: 'handout_reader' | 'handout_drawer'` 以独立权重点算 `LearningFact`，不混淆随堂官方交卷。

### 4. 五卷认知重构与首课标杆 `1-3`
- 五卷定位持久化于 [interactive-handout-editorial-blueprint.md](../../course-content/docs/interactive-handout-editorial-blueprint.md)。
- 首课 `1-3` 围绕「比例增益只拧紧了虚拟弹簧而未增加物理阻尼」重建因果链，合并消除旧版第 4 节与第 7 节重复，用三阶 `0.2s` 真实舵机滞后撕开理想二阶模型温室。

## Risks / Trade-offs

- **风险**：新路由 `/interactive-learning/handouts/[lessonId]` 若未在 `platform-appshell-contract.ts` 注册，会导致 `platform-appshell-contract.test.ts` 失败。
  - **缓解**：参照 `/textbooks/**` 模式注册受管例外 `'/interactive-learning/handouts/*'`，而总目录页 `/interactive-learning/handouts` 使用 `<InteractiveLearningShell>` 遵循主导航外壳。
- **风险**：修改 `1-3-handout.md` 二级/三级标题可能影响 `review_lesson_content.py` 中的 `handout_anchor` 校验。
  - **缓解**：重写 `1-3-handout.md` 后同步检查 `1-3` 下的 YAML/设计文件并运行校验，确保锚点零失配。
- **风险**：未登录游客在演示模式查看笔记或进度 API 时触发 401 控制台报错。
  - **缓解**：前端先检查会话态，未登录态仅使用 `localStorage` 续读并展示友好登录提示卡，不主动发起需鉴权写入请求。
