## Phase 0：双层教学能力骨架图（PBG）与大纲轻量同步

- [x] 0.1 定义 `src/features/learning-path-v2/types.ts` 中的 PBG、资产索引、信号总线、路径载荷与进化契约类型
- [x] 0.2 编写 `scripts/learning-path/build-pbg.ts`（联合 31 讲交互讲义 231 小节、7 船 140 原子实验步骤与 ActKG 1,234 概念，生成 60–90 能力单元、140 原子仿真节点、四类边与多对一 `actkgFolding` 映射）并在 `package.json` 注册 `pbg:build` / `pbg:validate`
- [x] 0.3 运行 `pbg:build` 生成 `course-content/authoring/learning-path/pedagogical-backbone-graph.v1.json` 与 `course-content/runtime/learning-path/pedagogical-backbone-graph.v1.json` 并通过 0 孤立/无环/全覆盖强校验
- [x] 0.4 轻量同步 `course-content/syllabus-refactor/blueprint.md` 最新 31 讲交互讲义标题、小节数与能力单元映射（保留已确认教学决策不变）
- [x] 0.5 编写并运行 `src/features/learning-path-v2/__tests__/pbg.test.ts`

## Phase 1：发布期语义绑定校验与路径索引自动刷新

- [x] 1.1 编写 `course-content/authoring/learning-path/resource-semantic-bindings.v1.json` 与 `scripts/learning-path/build-path-asset-index.ts`，覆盖 31 讲 231 小节、32 门互动课、7 船 140 原子实验步骤、互动工具/题库入口及随身参考资料抽屉索引，并在缺失合法 PBG 绑定时 fail-closed 报错
- [x] 1.2 在 `package.json` 注册 `path-index:build` / `path-index:validate`，并接入 `scripts/runtime-release/publish-runtime.py`（默认运行态发布前自动校验并刷新 `asset-index.v2.json`）
- [x] 1.3 运行 `path-index:build` 生成 `course-content/runtime/learning-path/asset-index.v2.json` 并编写运行 `src/features/learning-path-v2/__tests__/asset-index.test.ts`

## Phase 2：Path Engine v2、实时信号总线、异步无感 LLM 文案与 API

- [x] 2.1 实现 `src/features/learning-path-v2/index-loader.ts`（运行态 PBG 与 `asset-index.v2.json` 加载与目录导出）
- [x] 2.2 实现 `src/features/learning-path-v2/signal-bus.ts`（实时聚合 `HandoutReadingProgress`、`StepSubmissionAttempt`、`StudentModelArtifact`、`ComparisonArtifact`、`VirtualSimulationReport`、`AdaptiveAssessmentAnswer` 与 `PortraitV2`，支持静默冷启动阶段评估）
- [x] 2.3 实现 `src/features/learning-path-v2/planner.ts`（支持 4 入口 × 3 异构模式、长视野路线、25/45/90m Session Lens 高亮窗、原子实验步骤重组与折叠分组、随身参考抽屉与内嵌 `quickcheck` 挂载、零阻断出路）
- [x] 2.4 实现 `src/features/learning-path-v2/evolution.ts`（已完成前缀永久锁死不变量、层 1 可跳过补救微支路、层 2 温和后缀优化对比提案与无缝下一阶段延伸）
- [x] 2.5 实现 `src/features/learning-path-v2/repository.ts`（复用 `LearningPath` 支持多路线并行推进、跨页进度自动同步、教师/管理员本人沙盒隔离）
- [x] 2.6 实现 `src/features/learning-path-v2/llm-enhancer.ts`（复用 `provider-runtime.ts` 实现「一句话目标解析」含规则回退，以及后台异步路径/阶段/节点解说文案生成，失败严格静默零感知）
- [x] 2.7 实现 `src/app/api/learning-path-v2/` 全套接口（概览/创建/详情/切换模式与时间窗/删除/节点进度与快测/进化采纳与延伸/无感异步文案/意图解析/教师仅本班只读/管理员全量只读）
- [x] 2.8 编写并运行 `src/features/learning-path-v2/__tests__/planner.test.ts` 与 `permissions.test.ts`

## Phase 3：全新前端 `/learning-path`、独立刷题页、伴随导航条与教师/管理员收口

- [x] 3.1 实现模块化 `/learning-path` 页面与组件家族（并行路线顶栏、零表单 4 核心船+折叠 3 拓展船启动台、3 模式+Session Lens 控制栏、温和演进对比横幅、分阶段地铁图与可折叠原子步骤组、右侧任务与随身参考抽屉、页内 quickcheck、无感渐显 LLM 解说槽位）
- [x] 3.2 新增独立纯自适应刷题页 `/interactive-learning/adaptive-practice` 并在 `/interactive-learning` 增设与「互动讲义」「互动课程」同级的「自适应练习」入口
- [x] 3.3 更新 `src/lib/platform-role-navigation.ts` 与 `src/components/platform/app-shell.tsx`，将主页与主导航「学习路径」全部切换至 `/learning-path`
- [x] 3.4 实现轻量跨页 `JourneyCompanionBar` 并挂载至 31 讲交互讲义、32 门互动课、7 船仿真壳层及关联工作台/竞技场页面，同时为 7 船仿真添加 `?step=<1..20>` 深链聚焦支持
- [x] 3.5 在教师学生详情页（仅限本班）与管理员状态中心挂载只读学习路径进度视图
- [x] 3.6 执行旧代码下线前的完整 TypeScript、Vitest 与真实浏览器端到端验收（学生零阻断多路线/跨页回写/无感 LLM 降级 + 教师本班与沙盒 + 管理员全量视角）

## Phase 4：彻底退役旧路径系统与历史数据库清理

- [x] 4.1 彻底删除 `src/app/assessment/adaptive-practice/`（不保留重定向）、`src/app/api/learning-paths/`、`src/app/api/adaptive/path-advisor-*`、`src/features/personalization/path-planning/` 及废弃旧路径体验文件
- [x] 4.2 解耦 `src/lib/konling-agent-runtime.ts`、`src/components/ai/`、`profile`、`missions`、`arena` 等调用方的旧链接与旧规划工具，完整保留控灵常规聊天与教师诊断功能
- [x] 4.3 清理不再适用的旧路径单元测试与集成测试，更新路由导航断言测试
- [x] 4.4 编写 `scripts/db/purge-legacy-learning-paths.ts`（`learning-path:purge-legacy`）并在本地开发数据库完成旧 `LearningPath` 与候选批次清理验证（完整保留 `act-path-v2` 数据）
- [x] 4.5 完成最终 `openspec validate --strict`、`pbg:validate`、`path-index:validate`、`typecheck`、`vitest`、`lint` 与 `/assessment/adaptive-practice` 404 核验
