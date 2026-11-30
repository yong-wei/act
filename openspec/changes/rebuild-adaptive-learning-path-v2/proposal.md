## Why

现有自适应学习路径体系已演化为“重度审计驱动的 Fail-Closed 合规流水线”（仅核心页面与引擎三处即膨胀至 25,065 行，依赖停留在 9/31 目标的评估覆盖与 3.5% 可规划资源率），叠加前 70% 路径硬禁讲义与互动课、冷启动砍掉 63.3% 绑定、1,234 节点底层图谱孤岛率达 67.6% 且同义词分裂，导致 71% 目标直接阻断且产出路径又短又单一。与此同时，平台已完成五卷 31 讲全互动讲义（231 小节、56 个微实验、68 道快测）、32 门精品互动课与 7 艘纯代码船舶虚拟仿真（140 个原子实验步骤）的全面升级，亟需以**以船带学、双层图谱解耦、零阻断个性化与 Strangler Fig 彻底替代**的方式重建 ACT Path 2.0。

## What Changes

- **双层图谱解耦与大纲轻量同步**：以新版 31 讲交互讲义（231 小节）与 `course-content/syllabus-refactor/blueprint.md` 五模块 31 课骨架联合提炼 60–90 个高语义密度能力单元 + 7 船 140 个原子实验步骤节点作为上层**教学能力骨架图（PBG）**（仅设 `PREREQUISITE`、`DEEPENS`、`APPLIES_IN`、`REMEDIATES` 四类强语义边），轻量回写最新讲义标题与小节映射至 `blueprint.md`；将现有 ActKG（1,234 概念）通过多对一 `maps_to` 折叠挂载至上层能力单元，旧知识卡/信息图/教材节退居节点旁「随身参考」抽屉。
- **7 艘船舶主辅分层与 20 步实验原子化**：首屏「以船带学」突出 4 艘一学期核心主线船（055 驱逐舰、爱达·魔都号邮轮、MSC 集装箱船、长恒 LNG 船），将 3 艘高阶拓展船（981 平台、雪龙 2 号、天鲸号）纳入可折叠高阶探索区或路径后期；每艘船 20 步实验拆分为 20 个独立原子路径节点（共 140 节点），支持步骤级进度存盘、先后修 DAG 与跨步骤/跨船重组。
- **纯在线发布期语义绑定与索引自动刷新**：每次新增或修改教学资源时，在发布阶段强校验其面向 PBG 的语义绑定（缺失则阻断发布），并自动刷新线上统一只读路径资产索引 `asset-index.v2.json`。
- **ACT Path 2.0 确定性规划内核、实时信号总线与无感异步 LLM 文案**：
  - 支持 4 大零表单入口（跟着船学 / 跟着卷册学 / 薄弱项突破 / 一句话定制目标）× 3 种异构模式（工程实战派 / 系统精学派 / 高效突破派）；取消 12 步硬限，分离长视野路线图与 25/45/90 分钟今日时间窗（Session Lens）。
  - 允许多路线并行推进；后台静默汇聚讲义阅读进度、微实验/快测、仿真步骤提交、建模工件与自适应刷题信号；**已完成前缀永久锁死**，采用局部可跳过补救微支路与后缀对比横幅优化实现平滑进化。
  - LLM 仅承担「一句话目标解析」（失败回退规则匹配）与后台异步文案润色（未生成前不阻塞、不占位，返回后渐显缓存，后台失败前端零感知）。
- **零阻断准入与严格角色职责分离**：取消学生绑班阻断、废除教师下发路线；教师/管理员访问 `/learning-path` 仅开放本人体验沙盒（绝不污染学生数据）；教师仅可查看本班学生画像与路径进度，管理员可查看全量只读概览，分别收口于现有教师工作台与管理后台。
- **路由重构与彻底退役（BREAKING）**：
  - **BREAKING**：新增独立一级页面 `/learning-path` 并接管主页与主导航「学习路径」入口；新增 `/interactive-learning/adaptive-practice` 承载纯自适应刷题（与「互动讲义」「互动课程」同级）；在讲义、互动课与 7 船仿真中挂载跨页伴随式路径导航条。
  - **BREAKING**：在 Path 2.0 验收通过后，**彻底删除 `/assessment/adaptive-practice` 路由（不保留重定向）**、彻底下线并删除旧规划引擎/UI/API（约 2.5 万行），并执行脚本清理数据库中全部历史旧 `LearningPath` 及候选批次记录。

## Capabilities

### New Capabilities
- `pedagogical-backbone-graph`: 上层高语义密度教学能力骨架图（60–90 能力单元 + 7 船 140 原子实验步骤、四类强语义边、ActKG 多对一折叠及结构不变量校验）与大纲轻量同步规范。
- `publish-time-path-asset-index`: 纯在线发布期资源语义绑定 fail-closed 校验，以及 `course-content/runtime/learning-path/asset-index.v2.json` 自动编译与刷新契约。
- `learning-path-v2`: 全新自适应学习路径系统（4 入口 × 3 模式、并行多路线、Session Lens 时间窗、静默冷启动、前缀锁死与双层温和进化、无感异步 LLM 文案、随身参考抽屉、跨页伴随导航条及零阻断/角色隔离契约）。

### Modified Capabilities
- `platform-role-navigation`: 主导航与首页「学习路径」入口指向 `/learning-path`，`互动学习` 页面新增同级「自适应练习」入口 `/interactive-learning/adaptive-practice`，淘汰 `/assessment/adaptive-practice` 导航声明。
- `adaptive-entrypoint-retirement`: 扩大并完成自适应路径旧入口与旧引擎的彻底退役契约：在 Path 2.0 验收后直接删除 `/assessment/adaptive-practice`（无重定向）、删除旧规划器/体验页/Konling 路径顾问工具并清理历史旧 `LearningPath` 数据。

## Impact

- **课程内容与发布链路**：`course-content/syllabus-refactor/blueprint.md`、`course-content/authoring/learning-path/*`、`course-content/runtime/learning-path/*`、`scripts/learning-path/*`、`scripts/runtime-release/publish-runtime.py`。
- **服务端与 API**：新增 `src/features/learning-path-v2/`（PBG/索引加载、信号总线、规划器、进化引擎、仓储、LLM 增强）及 `src/app/api/learning-path-v2/*`；复用 `prisma/schema.prisma` 现有 `LearningPath`（`plannerVersion = 'act-path-v2'`）及相关证据表，无需破坏性表结构变更；Phase 4 新增 `scripts/db/purge-legacy-learning-paths.ts` 清理旧数据。
- **前端路由与壳层**：新增 `src/app/learning-path/page.tsx` 与 `src/app/interactive-learning/adaptive-practice/page.tsx`；更新 `src/app/interactive-learning/page.tsx`、`src/lib/platform-role-navigation.ts`、`src/components/platform/app-shell.tsx`、7 船仿真壳层/讲义阅读器/互动课壳层伴随导航条、教师学生详情页与管理员状态后台。
- **Phase 4 删除范围**：删除 `src/app/assessment/adaptive-practice/`、`src/app/api/learning-paths/`、`src/app/api/adaptive/path-advisor-*`、`src/features/personalization/path-planning/` 及旧路径经验组件与旧测试，解耦 `src/lib/konling-agent-runtime.ts` 中的路径规划工具与相关入口引用的链接。
