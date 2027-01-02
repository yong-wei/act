# AI-OBE 船舶智控平台项目说明

## 文档定位

本文用于帮助维护者、协作代理和外部审阅者快速理解本项目当前的产品形态、架构边界、主要运行链路和近期工程重点。它不是提交日志；具体变更应以 `openspec/changes/`、`openspec/specs/`、专题设计文档和 `docs/memory/` 为准。

当前项目已经从“精品互动课 + 基础画像”的阶段，推进到“统一平台壳层、标准互动课、控制仿真、Arena、学习路径、智能助教和数据治理共同构成教学闭环”的阶段。控制校正、智能助教、React Doctor 治理、统一壳层、资源语义闭环和知识图谱交互治理已经进入 `openspec/specs/`、Prisma 模型、数据治理实现或 UI 验收证据。2026-07-18 的 `openspec list --json` 没有未完成任务；列表中的四个 change 均已完成任务，尚未全部归档。后续判断项目现状时，应优先使用本文、`docs/memory/02-recent-summary.md`、`docs/memory/10-project/10-current-state.md`、当前 OpenSpec 状态和已归档 specs，而不是早期课程制作或 PR 执行记录。

## 项目概览

AI-OBE 船舶智控平台是面向“自动控制原理”和船舶智能控制教学的 Next.js 单体应用。平台同时服务学生、教师和管理员三类角色，将课程内容、互动课堂、控制系统工具、虚拟仿真、Arena 竞技评测、AI 伴学、自适应学习与数据治理放在一个可运行的教学系统内。

平台的核心目标是形成可复审的教学闭环：

1. 课程内容从作者态导出到 runtime，作为讲义、知识图谱、知识卡、媒体和互动 manifest 的真源。
2. 教师基于预置或自建教案创建课堂，学生通过课堂码进入同步课堂或独立学习入口。
3. 互动答题、仿真操作、Arena 提交、资源访问、控灵问答和作业批改进入学习事件链路。
4. 数据治理把高价值事件物化为学习事实、能力画像、路径证据、班级诊断和报告指标。
5. 自适应路径、控灵解释、教师报告、智能批改和备课增强包从同一证据层派生。

## 技术栈

- 应用框架：Next.js 16、React 19、TypeScript。
- 样式与 UI：Tailwind CSS 4、Radix UI、lucide-react、Recharts、ECharts、React Three Fiber。
- 数据层：PostgreSQL、Prisma 7、NextAuth.js。
- 后台任务：Redis、BullMQ、数据治理 worker 与 scheduler。
- 数值内核：`rust/control-engine` 提供控制分析和虚拟仿真 WASM 运行时。
- AI 接入：Vercel AI SDK 6、OpenAI-compatible provider、后续模型供应商兼容矩阵。
- 验证体系：Vitest、Playwright、仓库脚本测试、Prisma generate、Next build、OpenSpec strict validation。

依赖链已经经过一轮大版本迁移。新增前端、构建或 SSR 相关能力时，需要确认 Tailwind/Turbopack 扫描边界、React 19/R3F SSR 边界、Prisma 7 客户端生成和 `npm ci` 后的本地 artifacts。

### 海面渲染对比实验

`/simulations/fft-ocean-comparison` 使用同一个场景、波浪时钟、船体模型与水面节点材质，对照 WebGL2 / 原生 WebGPU 和 FFT / Gerstner 四条组合路线。光照、泡沫、反射和浅水效果共用实现，后端差异集中在设备与 GPU 数据适配。FFT 波场常驻 GPU 并连续更新，正常动画不读回整场数据、不重建 CPU 网格；整场数值参考和读回只由诊断接口触发。船体以低频三点异步采样读取实际水面，包含船行波。

默认战术视角下，被试船沿半径300米的圆轨迹航行。船行波由移动压力激发并实际改变水面高度和法线；破碎泡沫在持久场中产生、漂移、扩散和消散，转弯不会旋转旧航迹。两种图形接口共用这套实现；表面近似不等于三维卷浪或工程级船体流体计算。解析波场仍保留为独立参考。七个正式船型及其嵌入入口现已共用这套FFT、船行波与泡沫实现，保持各自控制和数值运动。默认检测WebGPU设备能力并尝试初始化，不可用时自动回退WebGL；诊断可用`graphics=webgl|webgpu`指定接口。质量档位只调整光学和渲染成本，FFT交互场保持一致。开发服务器上的功能验证不能替代生产构建和跨硬件性能测量。实现及验收记录见 `openspec/changes/unify-ocean-comparison-rendering/`。

船周另有768米、512²的局部船行波场，使用航速相关的艏艉压力、细化的连续水面网格和吸收边缘，保持背景海浪校准。逐桨洗流读取已显示模型的节点、轴向和可用推进状态，与自然破碎和船行波泡沫分别演化；定位平台可在近零平移时显示有推力的局部洗流。贴水查询使用实际合成三角面，批量异步读回保留采样时间，等待GPU期间海面继续更新。

七船使用 [3DModels 的纯代码船包 v2.4.2](https://github.com/yong-wei/3DModels/releases/tag/pure-code-ships/v2.4.2)。浏览器按船加载模块，直接生成船体、舾装、材质和纹理。首页使用轻量水面，预览离开视口后暂停轮播与绘制。正式仿真按组件和材质合并静态网格，按投影大小切换细节，保留教学拆解、装载与独立运动。泰莎轮按装载顺序绘制外露箱体。水线、升沉、标注和逐桨洗流共用模型坐标基准。

海天与船身反射使用同一日照方向，镜面相机剔除静水面以下的船体，天气切换保留波面历史。高画质保留抗锯齿、阴影和低分辨率辉光。七船模型和环境渲染不请求 GLB 或场景位图。船型响应数据仍按仿真资源契约独立加载。可通过 `npm run models:validate`、`scripts/simulations/benchmark-marine-models.mjs` 和 `scripts/simulations/benchmark-marine-pages.mjs` 分别复核船包、单船装配和真实页面渲染。

## 主要角色

### 学生端

学生端围绕学习、实践、反馈和个人画像组织：

- `/interactive-learning`：互动学习入口，包含控制工作台、互动课程、跨域探索和互动组件。控制理论地图与 PID 仿真器从跨域探索进入。
- `/interactive-learning/courses`：精品互动课列表，课程入口提供讲义、知识图谱、知识卡、媒体资源和课堂入口。
- `/interactive-learning/control-workbench`：综合仿真工作台，承载经典四视图、复合校正、预测控制、黑箱辨识等控制设计流程。嵌入分析区在工作台范围内把精品课主题变量映射为平台 token，学生可见文案不出现内部工作区用语。
- `/interactive-learning/pid-simulator` 与 `/interactive-learning/control-map`：已迁入 `InteractiveLearningShell`（不再登记为遗留演示豁免）。PID 仿真器在参数变化后自动预览阶跃响应，展示超调量、稳态误差与终值；末段振幅仍在增长或峰值越界时提示闭环发散。仅当宿主传入回调时显示“记录本次结果”，预览本身不写学习证据。控制理论地图按知识区域着色，每个筛选组至少保留一项，搜索给出命中数，回车定位首个命中，Esc 关闭详情；画布 `colorMode` 跟随应用主题。
- `/interactive-learning/handouts` 与 `/interactive-learning/handouts/[lessonId]`：全互动 HTML 电子书讲义系统（与课堂右侧「深读讲义」伴读栏、滑出抽屉同源）：支持全书目录定位与 `Cmd+K` 检索、瓷白日间/护眼纸感/深色三套阅读主题、正文章节/小节目录/符号表全覆盖 KaTeX 渲染及逐讲编号、文内与实时 Rust/WASM 实验台联动的 `{{param}}` 参数触发器和 `{{tip}}` 浮层注释、阅读进度（`/api/handout-progress`）与课堂笔记（`/api/learning-notes`）持久化、A4 Web-Print 视图与 31 讲出版级 XeLaTeX PDF（含 31 讲公式编号与零泄漏出版门禁）。当前卷一（`1-1` 至 `1-5`）已全量升级为全互动精装版（均通过 Codex + Cursor 独立双审），卷二至卷五共 26 讲保持 `compat` 过渡接入。
- `/classroom/student/[sessionId]` 与课程私有 student 路由：真实课堂学生页，承载教师同步进度、学生提交、答案揭示、知识卡抽屉和 AI 上下文。全 5 卷 31 门互动课已完成 Classroom 2.0（Manifest v2）全量迁移：采用 `1600×900` 16:9 整幅自适应舞台（含上下工具条下全屏适配与边框防截断门禁）、标题/任务提示字数门禁、深浅双色精密工程出版风令牌、`motion` 节拍分镜与 Manim 风格公式组装、Rust/WASM 共享 `control-stage-lab` 直接操控画布、教师主屏投影窗 + `/teacher/[sessionId]/console` 双屏演讲者控制台（同机 `BroadcastChannel` 与跨设备 500ms 节流聚合 SSE、Redis 滑动窗口懂惑脉冲）、全平台明暗主题自适应「控灵」悬浮窗、学生端桌面/竖屏手机异构自适应与防剧透提交，以及 `FINISHED` 会话自动转入只读复盘态。
- `/simulations` 与 `/simulations/supporting`：虚拟仿真目录与支撑材料页。支撑材料页提供实验指导书汇编、平台功能与操作说明、产业对接证明材料（上海外高桥造船有限公司出具并盖章）以及七个实验的单独指导书；PDF 均存于 `public/supporting/`，每个实验页在场景下方提供本实验指导书入口。
- `/arena` 与 `/arena/challenges/[taskId]`：控制竞技场大厅、挑战详情、官方评测与榜单。
- `/assessment/adaptive-practice`：自适应题库与诊断入口。
- `/assessment/document-feedback`：文档作业反馈入口，服务 rubric 批改、教师审核和学生反馈链路。
- `/profile`、`/profile/evidence`、`/profile/growth`：学习活动、证据复盘、能力画像、风险摘要、Arena 概览、成长记录和推荐资源。

学生端状态不只存在于浏览器。课堂提交进入 `StudentState` 和关键步骤持久化记录；资源与课堂事件进入 `InteractionLog`；高价值行为经数据治理进入 `LearningFact`、`StudentCompetencySnapshot`、`StudentProfileSummary` 和推荐链路。

### 教师端

教师端围绕课程组织、班级治理、Arena 发布和学情诊断：

- `/teacher`：教师工作台。
- `/teacher/preset-lessons`：预置教案克隆入口。
- `/teacher/lesson-plans`：教案创建、编辑和管理。
- `/teacher/classes`：班级管理、学生导入、课堂记录和班级学情入口。
- `/teacher/classes/[classId]/analytics-v2`：班级学情总览。
- `/teacher/classes/[classId]/students/[studentId]`：学生个体学情与证据视图。
- 班级与学生学情页提供持久化诊断报告历史；正式生成前以当前生成器可读取的风险、能力快照和知识进度执行确定性预检。普通生成在输入与版本均未变化时被阻止，教师强制生成必须填写理由，并将前序报告、证据截止点、输入摘要和规则版本写入审计链。
- 固定诊断版本可形成教师交付版和学生安全版；服务端按报告、投影版本、角色版本和学生受众建立稳定 PDF 制品身份，并为每次成功导出保留操作人和时间。学生安全版只接受学生范围报告，排除同伴数据、教师内部说明和原始证据标识。教师可以进入既有学生、备课和已注册资源页面，并以追加式事件记录查看、待处理、已安排干预和已完成处置；这些状态不修改诊断风险、成绩、画像或趋势。
- `/teacher/assignments`：作业列表、单页编辑工作台、受治理题库选题、评分项编排、保存状态与发布校验入口。
- `/teacher/arena`：Arena 任务配置、预览、发布管理和发布报告。
- `/teacher/grading-workbench`：文档 rubric 批改与反馈工作台。

作业批改以已发布修订版和提交快照为边界。教师仅可处理本人班级的提交，作业作者、管理员和有效复核授权可跨班级处理；每次 AI 批改冻结提交与作答向量，幂等重放必须匹配同一冻结范围。题目批次与作业操作通过 `GradingBatch.assignmentGradingOperationId` 关联，队列 worker 在成功或失败结算后汇总操作为 `RUNNING`、`SUCCEEDED`、`PARTIAL`、`FAILED` 或 `BLOCKED`，教师端据此显示真实进度。

教师 AI 批改实验室位于 `/teacher/ai-grading-lab`，用于在脱敏、访问控制和审计约束下管理受控样本、隐藏评估集、重复评分、人工盲审、稳定性与覆盖率指标，以及可下载的审计和 PDF 证据。实验数据、原始作答和可识别信息不进入公开指标或学生侧接口；实验室结论与正式作业评分闭环相互隔离。

当前阶段 A 的受控闭环和 G.8 独立审核已完成；对象存储读取重验当前因端点不可达而保留为 `DEFER`，恢复端点和受限读取凭据后只能原样执行只读验证。阶段 B 的 V1–V3 均未达到门槛；负责人覆盖原调优版本上限后，V4 已使 28 份调优样本的 336 条 executions 全部获得可持久化结果。V4 的 MAE 为 `4.7470`、三次完全稳定率为 `76.79%`，不构成自动批改能力合格结论。隐藏集仍保持 `SEALED`，不得读取、运行、揭示或以任何方式宣称通过。

教师创建课堂后，系统生成 `ClassSession`、课堂码、lesson version、manifest hash 和总步骤数。课堂结束后，session report、提交事件和治理摘要进入教师报告链路。班级洞察不应从前端状态重建，而应消费治理后的能力、证据和报告指标。

### 管理员端

管理员端面向平台运行与配置：

- `/admin`：管理入口。
- `/admin/users`：多校双轨账号与组织治理。校内（`CENTRAL_OIDC`）维持统一身份中心治理，保留未映射存量本地账号的唯一遗留标识兼容登录；外校（`LOCAL_CREDENTIALS`）由管理员或授权代理按无下划线且互不重叠的学校前缀开通、批量导入、启停与重置密码，全局登录名严格为 `<prefix><memberId>` 并与展示学号解耦。教师侧通过班级模板批量开号且不负责改密，外校学生改密统一在 `/profile` 完成，校内学生走统一身份中心。
- `/teacher/classes`、数据中心与学情诊断全面执行按教师与班级时间窗的严格隔离（`ClassEnrollmentWindow` + `StudentClassWindowSnapshot`）：转班或归档时冻结当前班级时间窗快照，跨班与历史视图不泄露窗外成绩、路径进度、知识图谱掌握度或实验证据。
- 实验空间（iLab-X）访客接入实行按显式 `(学校 + 姓名 + 学号)` 三要素的配对检测：唯一命中已有平台账号时直接绑定且冲突 fail-closed（`409`），未匹配时保持独立 `ILAB` 账号并完整支持平台功能与教师班级管理。
- `/admin/config`：平台配置、AI 供应商和模型配置。
- `/admin/states`：系统使用量统计。
- `/admin/data-governance`：数据治理状态、事实分布、队列健康、风险清单和快照明细。

管理员配置进入 `PlatformSetting` 或 AI 配置相关表；数据治理看板读取 `LearningEventBatch`、`LearningFact`、`StudentCompetencySnapshot`、`ClassCompetencySnapshot`、`StudentRiskFlag` 等治理表。管理员端不承担课程正文编辑职责。

统一身份登录在当前页面内完成，中央 `(issuer, subject)` 经 `person_id` 映射到原 ACT `User.id`。受保护会话先校验 ACT 应用准入、中央人员状态和会话版本，再沿用本地角色、教学班、课堂与资源权限。公开课程、媒体和演示保持匿名访问；本地认证账号创建、全局启停和密码写入口已退役。

## 平台壳层与 UI 治理

平台 UI 正在从分散页面改为以 `AppShell`、角色导航、证据状态组件和页面族治理为主的统一壳层。核心文件包括 `src/components/platform/app-shell.tsx`、`src/components/platform/platform-ui-contracts.ts`、`src/components/platform/status-and-evidence.tsx`、`src/components/platform/visual-world-assets.ts` 和 `src/lib/platform-role-navigation.ts`。

控制竞技场在学生、教师、管理员中文文案中统一称为“竞技场”，`src/lib/__tests__/arena-display-name.test.ts` 守卫产品源码中不再出现含中文的 Arena 字样；路由、模型名与标识符不变，按内容哈希冻结审核的检查点与终结验证题干暂保留原文，待重新审核后再改。

统一壳层当前覆盖教师/管理员数据中心、教师治理工作台、任务空间、Arena/控制工作台入口和若干课程入口。`AppShell` 在测试中会被纯函数调用，因此顶层不能直接引入会依赖运行时 hook 的逻辑；需要运行态上下文时，应放到子组件或可选上下文边界内。

AppShell 折叠导航合同已经归档：桌面展开态为 248px 侧栏，收起态为 72px 图标栏，收起链接使用注册图标并保留 aria/title 标签，不显示首字截断文本。`artifacts/commercial-ui/app-shell-collapsed-navigation-413/` 保存 `/arena` 与 `/interactive-learning/control-workbench` 的 light/dark、展开/收起/移动证据，`appShellNavigationContract: collapsed-icon-rail` 由商业 UI 治理门禁校验。

学生二级路线壳层迁移已经归档：`/interactive-learning`、`/interactive-learning/courses`、`/interactive-learning/chapter-components`、`/interactive-learning/cross-domain-exploration` 和 `/assessment/adaptive-practice` 共享 `AppShell` 学习图谱壳层、中央学生旅程导航和 72px 收起导航证据。`artifacts/commercial-ui/student-secondary-routes-414/` 保存五条路由的 light/dark、展开/收起/移动证据。

知识图谱壳层迁移已经完成实现：`/knowledge` 使用可收起 `AppShell`，公开态、学生登录态和教师登录态都走中心角色导航；章节目录、关系筛选、图例、2D/3D 切换和资源面板保持知识图谱局部工具语义，不再作为平台导航。`artifacts/commercial-ui/knowledge-map-unified-shell-415/` 保存 light/dark、展开/收起/移动命令面板证据。当前 Authority presentation 包 `control-theory-engineering-v0.37-r6` 的富文本/数学 sidecar 由只读适配器投影为 `GovernedRichTextProjection`，图谱 2D/3D DOM 标签、悬浮预览、搜索、详情、知识卡、讲义和教材共用严格 KaTeX（`trust:false`、HTML+MathML、宏配置 `ctmacro:katex-default-v1`）。资格命令读取离线账本 `course-content/authoring/knowledge/governance/governed-math/`，该目录不得进入运行 API 或部署镜像。

`/knowledge` 的活动 Authority 图谱使用独立的 2D/3D 渲染层，复用 ForceGraph/Three 的交互能力；确定性几何、屏幕标签碰撞选择、相机适配和视角恢复由活动渲染层管理，旧版图谱保留原运行时。活动路径只消费 Authority shard 与 Teaching 投影。产品就绪继续由既有 `act-knowledge-surface/v1` 的 latest-cutover verifier 校验当前 Authority、Teaching Projection、domain shards、资源与 Runtime 身份；本次应用层整改不修改生产发布指针。

图谱节点使用类型形状和克制的颜色区分对象，资源标记表示可用内容；关系箭头保留真实方向。知识卡兼容已发布的旧 Markdown 格式，并保留公式、段落及安全的内容校验。完整名称可从搜索、目录、标签和详情访问。

既有生产部署记录（v0.6.1，保留原发布边界）：产品就绪由既有 `act-knowledge-surface/v1` 上的只读 latest-cutover verifier 判定：必须重开并校验最终 `coordinated-active-receipt`、Authority `current.json` 文件哈希、domain catalog/shards、完整 Teaching Projection 与 composed domain fragments、prerequisites、formal resource envelope、consumer activation 与 Runtime active identity。Git 树 `course-content/authoring/knowledge/authority/current.json` 已与生产宿主机现行 v0.37 逐字节对齐（`snap-e2d8b92f…`）；生产 Runtime 身份为 `runtime-150a505a…`。应用已发布 `v0.6.1`（`93a70aed…`，GitHub Release https://github.com/yong-wei/act/releases/tag/v0.6.1），经 `scripts/build.sh`（`BUILD_SCOPE=app-only`）与 `deploy:app --skip-build` 部署。读取时 successor overlay 已把 Teaching Projection（`c9a6f33e…`）与 composed domain-fragments（`eb4d2d63…`）装到后继 blob-view；密封 shard set 仍为 `ads-c462da19`，未重物化。生产 `latestCutover` 为 `successor/ready`；合格领域（如根轨迹、频域）展示非空教学关系，不再出现「教学关系暂不可用」。不得重跑 cand-d4e722dc 10.7，不得为修 Teaching 再 `runtime:activate`。日常应用更新仍走 cutover-aware `deploy:app --skip-build`。

数据中心角色可见性已经完成实现：`/data-center` 只面向教师和管理员，学生直接访问默认进入 `/profile/evidence`；普通数据中心 UI 的“演示数据”来源标签默认隐藏，由管理员配置控制，管理员审计和治理视图仍保留来源可见性。`artifacts/commercial-ui/data-center-operations-roles-416/` 保存学生重定向、教师标签关闭/开启和管理员审计来源可见证据。

Active 图谱的本地修复已加入固定 2D/3D 坐标与相机、选中邻域聚焦、向上展开的对象与节点资源类型多选，以及控灵选中状态同步和跨页面拖动位置。课程先修作者决策覆盖模块 1—5 的 143 个知识项，其中 133 项映射到现有 Authority，10 项保留明确缺口；候选关系保留既有资源资格，共 466 个核心节点、571 条关系。完整资源候选与生产激活仍在验证，不能据此认定已上线或全课程覆盖完成。

Active 图谱工作区 UI 精修（OpenSpec `refine-active-knowledge-workspace-ui`）：画布、关系与图例颜色改为运行时读取 `--platform-*` token，深浅主题切换即时重绘；根视图改为按知识点数量定尺寸的确定性仪表盘气泡（名称与“N 个知识点”内嵌、零重叠）；领域视图标签与布局按屏幕尺寸避让（深链左→右、高簇横向拉伸、孤立概念行带、fit 安全区），选中邻居标签多锚位零重叠；inspector 不再遮挡工具栏，关系族未发布显示中性说明而非错误。新增 `GET /api/knowledge/shards/active/mastery` 自身掌握度叠加：只读 CANONICAL 事实与运行态已审核 Legacy→Canonical 对照表解析的历史事实，教师/管理员 not-applicable；本地当前无可映射事实，学生端显示“暂无掌握度数据”，数据到位后自动着色。

统一 UI 治理已经覆盖二级导航、知识图谱壳层和角色可见性。知识图谱近期又完成根节点气泡布局、边界几何和 inspector 持久化治理；React Doctor 系列中的 server、aria role、shared state/effect、interactive state/effect 和 resource state/effect 已归档到 specs。

## 课程内容与 runtime

课程内容采用作者态与运行态分层。

作者态位于 `course-content/authoring/lessons/<lesson>/`，通常包含讲义、BOPPPS、互动设计、互动契约、媒体、知识卡和制作说明。运行态位于 `course-content/runtime/`，供前端正式读取：

- `course-content/runtime/lessons/<lesson>/lesson.json`
- `course-content/runtime/lessons/<lesson>/interactive-manifest.json`
- `course-content/runtime/lessons/<lesson>/<lesson>-handout.md`
- `course-content/runtime/lessons/<lesson>/media/<lesson>-media.md`
- `course-content/runtime/knowledge/graph/*`
- `course-content/runtime/knowledge/cards/*`
- `course-content/runtime/knowledge/resource-bindings/`：锚定资源绑定发布族，版本跟随 Authority（当前本机活指针为 `control-theory-engineering-v0.48-b55`）

课程投影 B′ 只保留先后修、核心节点和知识卡目录，不再作为活资源绑定真源。图谱抽屉、路径规划和控灵 / 教学资源 RAG 读取绑定发布；激活锁可声明 `bindingReleaseId` / `bindingHash`。`act:lesson:*` 与全书级教材不进资源清单。视频、音频和讲义绑定落到步骤、标题或时间戳；新学习者只用首次出现，复现需 `posteriorMastery ≥ 0.5` 且 `evidenceCount > 0`，`posteriorMastery ≥ 0.85` 且 `confidence ≥ 0.6` 时跳过该知识点。

本地知识卡内容已覆盖选定的458个概念节点，其中基础与核心343张、专业扩展115张。卡片提供定义、可复算例、适用边界、常见误区和自检，并按精确节点身份进入资源绑定；学生可从图谱详情或对应学习目标的推荐路径访问同一版本。最优控制、鲁棒控制和非线性控制分别有明确的基础学习目标。图谱检查器有新卡时优先显示卡片首页并可展开详情，未覆盖节点仍显示默认描述；学习路径打开知识卡时纳入同伴信息图。课内旧图谱卡暂时保留。

正式页面应读取 runtime，不直接回读 authoring。互动课程实现优先使用 `src/features/interactive/shared/manifest-runtime/`，只有确实无法标准化的控制曲线、可行域、黑箱数据预演或专用工作区才保留课程私有实现。

互动课堂集中入场经 Redis 排队与主机 CPU 自适应放行，发放许可时复核学生归属。课堂共享教师状态推送，断线回退 HTTP。公开 JS、CSS 与数值内核使用版本化 gzip 制品，由 ESA 提供。课堂按可见课步下载紧凑分析内核，继续使用与完整内核相同的 Rust 运算。普通浏览器位图以 WebP 交付，发布检查校验文件格式，课程原件和绑定版本可继续原样读取。

公开教学媒体以内容摘要保存在私有 `act-course-models/teaching-media/sha256/`，通过 `static.adapt-learn.online/teaching-media/sha256/` 分发。独立规范目录服务课程音视频、图片、PDF、教材插图与已接受的信息图；课堂固定资源仍以原 Release 清单和内容摘要定位。信息图图片允许匿名读取，保留审核、Authority/Teaching、摘要与资源引用校验；图谱和节点详情继续使用原权限规则。操作与恢复见 [公开教学媒体 ESA 分发](./operations/public-teaching-media-esa.md)。

正式互动课堂支持入场前分批放行。学生先收到候场状态，放行后再加载课堂内容。公共程序资源可使用按版本发布的边缘缓存，身份、课程版本绑定和个人作答继续由应用校验。课堂放行随主机负荷调整，队首请求短暂缺席时可补用空闲名额。教师切步和发布通过共享状态推送同步给学生，断线时继续通过现有接口查询。控制分析工作台在课步需要时加载。

互动课程正在从“课程私有组件变体”迁移到“标准模块框架”。新课应使用注册过的模块和 manifest 契约；未注册模块、未声明题型或无法治理的提交结构应被测试闸门拦截。

`1-1` 单元当前已经按“系统全貌”定位完成标准互动课首轮实现，入口路由为 `/interactive-learning/courses/unit-1-1-see-the-full-picture`，学生与教师课堂页位于该路由下的私有 `[sessionId]` 子路由。实现文件包括 `src/lib/unit-1-1-course.ts`、`src/lib/lesson-1-1-ai-contexts.ts` 和 `src/features/interactive/unit-1-1-see-the-full-picture/*`。作者态材料、互动契约和 acceptance 已齐备，manifest audit 已达到 15 steps、91 modules、0 issues。当前剩余工程口径是把 `1-1` 纳入严格实现契约注册，避免后续标准课被旧的 migrated-lesson 语义遗漏。

## 课堂与资源编排

智能课件发布的双回执、不可变版本、课堂绑定实施状态和 P0 验收边界见 [智能课件发布 P0 运行手册](./operations/smart-courseware-p0-runbook.md)。

统一课堂主线是：

`TeachingResource -> LessonPlan/LessonItem -> ClassSession -> StudentPlayer/ResourceRenderer`

- `TeachingResource`：可编排资源，包含静态文本、媒体、互动组件、仿真应用和伦理场景。
- `LessonPlan`：教案，按 BOPPPS 环节组织课堂。
- `LessonItem`：教案环节，引用资源或知识节点，并允许环节级配置覆盖。
- `ClassSession`：课堂会话，保存课堂码、教师、班级、状态、当前环节、manifest 版本与总步数。
- `StudentState`：学生提交、草稿、进度和交互状态。
- `InteractionLog`：互动事件原始日志。

可编排资源通过 `src/lib/resource-registry.tsx` 注册。教案引用 `registryId`，不保存组件路径。配置合并顺序为 registry 默认配置、`TeachingResource.config`、`LessonItem.overrideConfig`。

## 综合仿真工作台与数值内核

综合仿真工作台位于 `/interactive-learning/control-workbench`。当前工作台已经承担多种控制设计体验：

- 经典四视图：模型、响应、频域、根轨迹等基础表征联动。
- 复合校正：前置滤波、前馈、反馈、扰动补偿和限幅模板。
- 预测控制：有界线性 MPC 与优化辅助 PID 参数化模板。
- 黑箱辨识：数据集、辨识模型、控制器预演与官方评测边界。

控制数值能力分为两层：

- 前端资源层负责界面、任务参数、状态显示、曲线和交互。
- Rust/WASM 层负责控制分析和物理步进，入口包括 `compute_virtual_simulation_step`、控制分析函数和虚拟仿真模型 dispatch。

七船原生数值会话已形成研究标称参数检查点，包含固定物理/控制时钟、完整恢复点、多轴/多翼执行器及非线性静水。LNG四种填充率已接入八个双向液舱模态，基准有效GM为2.5m。集装箱五种装载状态采用明确的甲板/舱内T级分布，质量、惯量、吃水、压载和推进限制实际生效。981追加同源附加质量与104状态被动辐射，保留A/B拟合残差4.82%/12.64%及研究标称精度。七船同源风投影、原始Fujiwara分量回归和平台构件风阻已有物理装配接口，当前帧提供实际加速度及外力分项。十五个真实WASM对象和Rust全量402项通过，逐项参数与误差见`docs/research/fleet-hydrodynamics/`。新风载参数包、正常页面、专项控制和课程步骤继续由OpenSpec变更`stabilize-ilab-simulation-experience`实施。

055 v5、邮轮/雪龙/天鲸v2及981 v3已形成风载与被动辐射新版本，P0/W1/W2十五个真实WASM会话、原生参数身份和独立六通道频响对照通过。LNG v2覆盖四填充率与40/200m水深的八种联合模型，集装箱v2覆盖五种加载与200m水深，并在实际RK中积分五点SFOC教学燃油、桨功和制动功。发动机曲线与启停约定均为T级，真实WASM、独立积分及恢复验证通过。981 v5已接入一阶/DUOK+HASBO差频数据、32MW共享正机械功预算和单台800kN约束。Rust全量446项通过，数值适用域、专项控制、课程步骤与生产页面接线继续由上述OpenSpec实施。

虚拟仿真实验在浏览器执行和自动保存，显式保存同步到平台。课堂高峰可启用 Redis 分批入场、显式保存准入和后台正式核验。入场和保存可随整机 CPU 及保存延迟调整放行，启用自适应放行时在 CPU 达到 90% 暂停新放行。刷新可继续本轮排队，云端确认后可跨设备恢复。步骤收件后可凭同一回执刷新恢复，核验结果独立保存。公开程序文件可随应用构建版本分发到 ESA。120 人课堂的生产容量仍由阿里云分档实测确认。

055新版课程在本地开发分支接入原有海面场景、左右折叠面板、任务进度和底部工具，包含20步课程、仪器量测窗口、本人辨识模型、运行前预测及独立对照。原始20Hz记录、原生传感器序列及120Hz事件窗口采用私有分块保存，细步极值、约束持续时间、运行初态、完整恢复点、冻结模型和每次提交保持关联。报告采用六部分结构并自动装配模型与曲线，教师可查看原始作品与尝试历史、按固定量规复核、退回修改及确认最终成绩，待评项保留待评状态。完整七船课程与师生流程验收继续由同一OpenSpec变更跟踪。

主树已融合LNG、集装箱船和邮轮的原场景课程接线，并对接ILAB来源账号、标准NextAuth会话及服务端恢复。原始采样与对应物理检查点同事务生效，正常账号已验证跨浏览器上下文继续同一邮轮运行、草稿恢复和新轮次隔离。自动图形初始化增加有界等待与回退，真实画布就绪后才开放运行控制。邮轮、集装箱船、981平台及共用基础设施为当前优先交付范围，完整课程、实验空间真实链路及部署压测继续由既有OpenSpec跟踪。

981已在原场景和左右面板接入十赫兹三通道定位、本人模型交叉补偿、风前馈、约束推进分配、功率预算及驱动/导航故障策略。本地原页面完成32次完整运行、20步、本人低阶模型、独立对照和六部分报告，保留模型验证偏差与动态能力限制。冻结的一阶与完整差频数据采用有身份校验的ESA优先和镜像回退，低频教学代表谱的误差和适用域进入页面及报告。首批三船已在本地完成94次运行、60步、六部分报告与真实HTTP持久化，教师终审分别为87/85/85分。邮轮已完成30次运行，未达减摇目标及超出小幅模型适用域的结果继续保留。集装箱第15步新增有ITTC来源与公开方向假设的T级平均附加阻力，接入实际作用点、能量积分和同波场航次比较。实验空间三船在空浏览器中恢复相同账号、报告、步骤和运行记录。第一批部署状态继续由上述OpenSpec跟踪。

教学数据改为代表基线与按需历史读取。981差频表从60,634,512字节缩减为528,768字节，沿用已有系数和插值，旧轮次使用原版本。三船进入时仅恢复本人历史摘要和当前未完成运行，选择历史记录后加载该条曲线，已完成30余次实验的账号首次进入采样分块请求为0。一组600s同条件对照中，定位和航向RMS差异约10.7%和44.3%，符合50%教学响应容差，约束违反和恢复确定性验证通过。

首批三船已发布0.7.44并部署阿里云，应用镜像绑定f23031aa39。生产144项迁移已应用，应用与worker共享私有证据持久卷。正式实验空间账号的三船60/60/120s运行保存及强刷恢复通过，邮轮提交后保留当前步骤、报告和运行，控灵可在刷新和新标签页后分别识别第1/2步。邮轮已用五次代表运行和明确标注的0分联调报告完成一次正式成绩及HTML附件回传，未执行的6至19步如实记录。三船完整正式回传、剩余船型和七船综合压测继续由同一OpenSpec跟踪。

工作台已融合#2197的三层信号与失配阴影、异常曲线问控灵、手绘参考叠合、三船工程权衡、安全包络、报告证据胶囊与只读高光导览。融合回归修正了原实验船型标识与导览路由不一致、课程20Hz运行证据与旧曲线摘要计数不同的问题。审计按本人当前轮次读取持久化采样水位及分块数，浏览器仅读取元数据。三船正常账号原页面的导览进入/退出、正式写入隔离、恢复点保持、跨浏览器继续及历史轮次隔离通过，56项相关测试、类型与ESLint通过。0.7.45已部署阿里云，原正式报告31200个控制样本、312个分块及成功回传回执通过刷新验收。

0.7.46补充控灵逐请求页面资料。在模型请求的最后一条用户问题中附加经服务端核验的船型、提问步骤、当前操作步骤与已保存观察，覆盖全局对话跨船及跨步骤后的指代。首份报告生成前也会读取服务器草稿中的操作步骤，缺少记录时明确说明状态。44项定向回归及正常账号同一会话的三次实际模型调用通过，分别识别邮轮第2步、集装箱第1步，以及集装箱查看第2步而操作进度仍在第1步。补版已部署阿里云，正式账号原页正确识别集装箱第1步，提交并强刷后识别第2步，切入981后识别其第1步。三船连接及报告引用恢复、邮轮已上传回执复用通过。控灵生成内容的配载参数及坐标表述校核继续由现有OpenSpec的0.82项跟踪。

开发分支补齐控灵静态参数与浏览器当前观察。本人本步恢复点提供已保存的GM、吃水和风面积，原页面以固定数值字段提供尚未由服务端复算的观察，附于本次用户问题并注明来源。正常原页三次实际模型调用确认了当前装载参数、同一配载对照中GM与风面积同向下降，以及右舷前向推力的负艏摇方向。正式部署后的复验随后续船型批次执行。

雪龙2号在开发分支接入原有三维场景、左右面板及20步。条带冰板接触和有限浮冰作用于同一六自由度船体，双吊舱实际角度、功率、接触力与能量随运行保存。本人开水与冰区局部模型、运行前预测、增益调度、航速PI、未见冰况及单吊舱卡滞均经过实际运行。31组软件验收覆盖20步，原页暂停强刷、空浏览器恢复、证据归属和幂等上传通过。局部开环不稳定允许辨识有符号时间常数并声明有效窗口，未完成或离开走廊的结果保留为工程判断依据。当前冰模型采用T级近似，原型定量校准、接触收敛和课程材料仍由同一OpenSpec跟踪。

邮轮在本地开发分支接入原场景和共享左右面板的二十步课程，保留顶部任务、底部工具与原船模。仪器姿态估计、实际差动鳍编码器支持本人自由衰减及控制效能辨识，独立记录验证局部横摇模型。原控制面板提供本人模型的理想力矩反馈设计、有限鳍低通/陷波、规则波周期对照和单鳍故障策略。两个客点的120Hz刚体运动、未加权教学舒适性代理、主推进正功和鳍伺服电能进入原评估工作台、报告与教师复核。原页面已完成60s认识、两次300s辨识和300s独立验证，暂停强制刷新后记录与完整检查点一致。完整二十步及波浪控制效果继续验收。

LNG原生会话追加导航距离驱动的分段靠泊速度计划，复用20Hz IMC PI、真实轴系、40m水深和同源船形。冻结的1至4个速度节点采用连续线性插值，修改计划需要新运行。学生模型区分别保存轴速参考与实际轴速两种输入，5Hz计程仪辨识、B联合惯性预测及C独立航速闭环使用对应通道，模型曲线绑定输出通道与单位。实际WASM的12s控制、完整未来、暂停和旧v1未来字节验证通过。LNG已在原页面接入二十步表单、本人辨识、独立预测、实际结束靠泊、时序转向及全程液面/末60s横偏统计。复用本人模型的静水584s与E1/N1修订参考721s均达到既定靠泊条件，失败候选和边界误差继续保留。完整二十步试做及教学验收继续由同一OpenSpec变更实施。

后续原生课程验收完成LNG32组实际运行和20步，四份本人速度模型与独立预测/验证进入六部分软件验收报告。基准模型K=.08072985、T=208.73598s、时延2.2s，在默认计划下581s的学生结束点取得19.652m船艏余距和.19708m/s北向速度，液面峰值.02182m，硬约束违反为0。各装载、风浪噪声及未见工况的较差结果继续保留，整体验收与正式教学评价由既有计划跟踪。

天鲸号在开发分支接入同一原场景的钢桩、弹性锚缆、桥架和18齿切削机构，实际反作用参与六自由度，台车按给定安全动作链移动。本人两种绞车通道模型支持独立A/B/C对照、横移PI与模式方案，20Hz量测和细步约束进入六部分报告。三十组软件验收覆盖20步，正常页面暂停强刷、空浏览器恢复、本人模型归属和幂等上传通过。T级局部土层、有限执行器与能耗口径均在页面和报告说明，风浪及未见土层的未达结果继续保留。课程材料、真实教学评价和最终生产压测由既有计划继续跟踪。

七船教学材料已按当前140步生成2026.11.16版。课程卡、完整指南、目标对齐与评分量规共用现行步骤与教师合同，九份PDF提供固定版本目录及原稳定入口，汇编123页约4.3MB。每船只嵌入一组最多400点的脱敏软件验收对照，默认参数从冻结装配读取。新版报告引用本版指南，既有报告保留原内容。教学用时为设计估计，真实课表、学习者作品与交叉评分的待补情况见`docs/teaching/virtual-simulations/teaching-evidence-index.md`。

0.7.47已仅部署阿里云，应用与worker绑定818fdb37ae，数据库、Redis及Runtime选择保持同一运行状态，CI通过。后续带宽调查发现恢复和分块接口以普通JSON传输，开发分支已按客户端协商进行私有gzip响应，七船实际HTTP解码结果一致，恢复正文约缩至原体积的20%，分块约缩至16%。网络检查页同时测量平台与船模两路读取，按同一时间窗合计字节，连接检查直接读取实际就绪状态。持续负载上限与生产压缩验证继续由既有OpenSpec记录。

0.7.49部署时，应用与worker绑定c378178ad7，CI43789982197通过。独立构建树的旧WASM本机身份文件曾导致完整结束保存返回500，现已在构建上下文排除，并通过正式入口校验提交身份和实际二进制。原失败运行已补全，七船混合压力中的首步完整保存、恢复和幂等回执通过。生产压缩正文逐项一致，网络页8路轻量检查与单次完整依赖核验通过。

本轮8倍速存档负载已验证055+LNG两路持续30分钟，6977个请求的HTTP及状态错误为0，最低完成节奏83.75%。恢复p95约6.03秒，1.5秒延迟目标未达，七船混合10路及3路边界的节奏明显下降。7路完整静态清单的同窗应用+ESA平均下行为6.171Mbps，OSS模型桶分钟观测回源51.756MB并独立记录。已有只读RAM账号及act-readonly CLI现可查询OSS、ESA和监控。完整范围、原始计量口径、复现工具与待验工况见[七船发布与容量实测](operations/2026-11-16-simulation-capacity.md)。

0.7.51已部署阿里云，应用与worker绑定32bb1c61ad，CI43824170754通过。私有证据异步编解码、延迟恢复按需查询及有界状态读取通过75项相关测试、真实数据库和原页面恢复验证，并修复了结束回执丢失后重复暂存的状态竞态。原失败981记录在生产精确补试通过。8倍速055+LNG两路持续30分钟，6822请求零HTTP及状态错误，节奏84.17%；三路节奏53.33%。恢复p95约6.03降至4.81秒，恢复点提交p95约2.27升至3.40秒，当前已验证持续下界仍为两路。前后历史存量与时段分别记录，正式实验空间和AI上游容量继续待验。十个专用QA账号及578次运行、10687份私有对象完成归属核验清理。完整数据与范围见[软件优化与复测](operations/2026-11-16-simulation-software-performance.md)。

0.7.52已部署阿里云，应用与worker绑定ba2e1dafc78，CI43878963775通过。第二轮保存链路采用请求内规范序字段复用、事务批量采样入库及gzip三级压缩。七船70份代表分块的本机交替比较中，完整存取耗时约下降16.7%、CPU约下降27.0%，压缩体积约增加12.9%，正文和内容引用一致。真实数据库整批回滚及重试、生产055原页面跨浏览器精确恢复通过。新账号常速10路5分钟对照中，最低节奏70%升至90%，请求超时3次降至0，检查点提交p95为11.38降至3.53秒，恢复为1.56降至1.11秒。七船混合常速10路持续30分钟，11122请求、10次超时、状态错误0、最低节奏81.39%，达到预设运行判据；检查点与恢复p95为4.934/4.632秒，1.5秒延迟目标未达。15/20路出现积压后停止升档，120人未验证通过。正式实验空间/AI上游容量仍待验，本轮未重测OSS/ESA。见[第二轮优化记录](operations/2026-11-16-simulation-software-second-pass.md)。

0.7.53已仅部署阿里云，应用与后台服务绑定65639ae334，CI44014042324通过。18文件122项回归、真实数据库终审流程及原055跨浏览器逐字恢复通过。现有2核主机比较0/1/2计算线程后采用进程内模式。七船混合常速10路持续1813.049秒，11362请求、HTTP及状态错误0、最低节奏83.89%，检查点/恢复p95为6.851/2.882秒。1线程持续组最低节奏78.06%，15/20路五分钟仍出现积压，120人和1.5秒延迟目标待验。后续按既有OpenSpec优先减少单次保存的计算与中转，保留采样和保存窗口，完成轻量保存对照后接入私有OSS直传、精简恢复及正常运行/刷新/集中提交/综合带宽验收。见[计算线程与持续负载记录](operations/2026-11-17-simulation-cpu-workers.md)。

0.7.55已部署阿里云，应用与后台服务绑定7a0aee3f32，CI44105267497通过。普通保存复用已确认对象目录，数值实例创建/恢复及已确认正文重读降为0，正式结束或步骤提交独立核验并复用结果。已修复0.7.54生产验收暴露的恢复空舒适性指标问题，同一055运行跨浏览器精确恢复21.65秒并继续至23.1秒、再次保存200通过。同机105次普通保存CPU中位327.50降至172.40ms，传输仍约220KB，SQL从12.33增至15.33次。正式结束确认CPU中位1.29增至2.41秒。相同常速10路五分钟对照中，检查点p95为5.48降至2.07秒，恢复为1.65降至1.14秒，超时2降至0，状态错误0，最低节奏80%升至86.67%，应用平均CPU从1.023降至0.782核。检查点1.5秒和120人目标继续待验，后续执行私有OSS直传、恢复首包和新链路容量测试。见[轻量保存生产对照](operations/2026-11-17-evidence-save-comparison.json)。

私有证据直传、引用恢复及已确认步骤元数据复用已随0.7.60部署阿里云，应用提交21eb3e8cab0b7867d6ddc996a756808bad311d46，CI44244709988通过。浏览器后台线程复用既有JSON/gzip生成分块，原始数据直传私有OSS，应用确认元数据并原子更新进度。正式评分、教师终审和实验空间回传使用服务端完整核验后的证据。普通保存的同机受控CPU中位从0.7.53的327.50降至0.7.58的61.76毫秒，应用双向编码正文较直传前减少约94.32%，数据库操作从15.33增至19.67次。0.7.60的普通保存代码延续该已测路径。

正式实验空间运行入口、标准映射账号、原981轮次刷新和控灵步骤识别通过。独立0分协议验收轮次使用6份既有代表运行，保留未执行的教学步骤，真实成绩及HTML报告附件回传均成功，原进行中实验保留。控灵已分别识别运行数量、有效步骤数、教师终审与两项回传状态。单次AI额外讲解出现自由度数字矛盾，生成质量问题保留在验收记录。

相同10路、8倍速和5秒保存节奏下，0.7.59至0.7.60的普通保存p95为2.069降至1.442秒，集中步骤提交14.421降至8.818秒；正式结束为10.838秒，最低保存节奏51.67%，整体容量继续未达。25／50／100／120路已逐档诊断，120路177秒内请求错误率7.84%，未完成30分钟目标。10路固定刷新恢复未见HTTP或流程核对错误，恢复p95为0.456秒。10路冷进入下载约191至214秒，应用持续下行3.223Mbps，ESA6.432Mbps，综合9.655Mbps。继续按既有OpenSpec减少证据计算量与记录体积，并核对公开程序静态资源的分发路径。见[直传与容量实测记录](operations/2026-11-18-simulation-direct-evidence.md)。

七船新版课堂已在开发分支改为本机保存普通操作，点击保存到平台或正式提交时才上传证据。上传重用私有OSS，055第1步的原生量测在后台独立处理，正式核验保留所需控制、细步证据和恢复点。普通刷新、强刷、新标签及显式保存后的跨浏览器恢复已在原页面复测。本地七船混合10路集中提交p95为3.88秒，120人持续容量待生产复测。[课堂本机优先复测](operations/2026-11-18-simulation-direct-evidence.md#课堂本机优先复测)

集装箱船在本地开发分支接入原场景的版本化二十步表单、本人三点模型、线性增益调度、无扰积分跟踪和6000m四段航次。独立速度、ETA与理想燃油预测复用原生控制器和本人局部模型，实际燃油使用轴功率积分。共享证据流程保留调度积分状态、实际到达/超时、装载与燃油，报告及教师页可复核。原页面60s试做与相关原生、WASM、类型及数据库链路通过，完整课程、其余船型与生产发布继续按现有OpenSpec推进。

新增或改造仿真应遵守 `docs/Simulation_Guidelines.md`：固定步长时钟、线性模型 Tustin 离散化、非线性模型走内置积分器接口，避免在页面内直接手写漂移的数值步进。参与 SSR 的页面不能静态导入会触发 React/R3F 浏览器运行时依赖的 3D 预览组件。

本地新版邮轮课程以版本化任务和已保存本人运行生成复盘，显示实际统计窗口、两个客点、有限鳍与能量约束，成绩由教师复核。原MSI概率与基于末态构造的转向指标已由#2160规定的未加权教学代理和完整运行证据替换。既有旧格式遥测、只读复盘投影和标准BOPPPS课程仍按各自契约维护。

## Arena 控制竞技场

Arena 是统一评测与排行榜层，不是单一控制方法工作台。基本单元是：

对象 + 任务 + 允许方法 + 评测协议 + 榜单规则。

核心代码位于 `src/features/arena/`、`src/features/control-workbench/` 与 `/api/arena/*`。当前能力包括：

- 挑战大厅、挑战详情、筛选和排行榜。
- 白箱对象、灰箱对象和黑箱对象。
- PID、串联校正、复合校正、MPC、黑箱控制和优化调参模板。
- `ArenaControllerArtifact`、`ArenaEvaluationRun`、`ArenaSubmission`、`ArenaBlackBoxExperiment`、`ArenaVirtualSimulationRun` 等持久化链路。
- 教师发布、班级范围报告、学生个人反馈和官方评测复用。

正式排名只消费服务端官方评测写入的 `ArenaSubmission`。`LearningFact` 中的 Arena 上下文只作为辅助证据，不代表官方提交。黑箱任务必须校验数据集归属、hash、预算和隐藏模型边界。

控制奥德赛的新游戏成绩依据有界输入记录在服务端重放通关后计算。手动操作、自动给定偏移和运行中调参保留；关卡、难度、控制器与参数权限以账户数据为准。购买、升级、AI 兑换和奖励按账户原子更新，运行重试复用首次持久化输入。浏览器与服务端共用关卡判定和指标累计，碰撞优先于通关，终局停止后续固定步。游戏排行榜先聚合每名学生的最佳成绩再取前五十名；Arena 指派继续独立于普通游戏进度。

## 智能备课文档

教师智能备课以课程依据、六阶段 BOPPPS 教案和互动课件为三个受治理文档域。三类文档共用全屏编辑外壳、保存状态、结构导航和 AI 建议区域，但各自保留原有 schema、校验、版本、批准与发布契约。课程依据以 Markdown 为规范编辑格式，未使用版本可原位更新，已确认、引用或投影的版本通过后继版本继续编辑；教案固定六个顶层 BOPPPS 阶段，只允许编辑内部步骤；互动课件继续由 manifest 和共享 slide runtime 校验。

富文本文档适配器位于 `src/features/teacher/preparation-document-editor/`，当前使用固定版本的 Tiptap 与 Markdown、表格、公式扩展，也为作业题面和参考答案提供嵌入模式。自动保存和显式保存都携带乐观修订，冲突与失败保留浏览器本地副本。AI 建议的接受与忽略属于普通编辑操作，不会执行教师批准。

智能教案生成使用受治理的备课资源包：教师可以组合已授权上传资料与确认到章节、节的教材范围，系统为知识点、目标和生成内容保留可检查、可替换、可移除的来源绑定。默认班级读取当前累积画像；班级改变或语义内容改变会使既有生成结果失效，缺少可靠来源时必须由教师确认原因。真实结构化模型按 BOPPPS 阶段生成并记录可恢复的尝试，失败恢复不会覆盖已完成阶段。教师可在统一编辑器中保存教案、获取 AI 建议、重新打开任务，并删除未发布任务。桌面与窄屏工作区使用同一业务流程。

## 数据治理、学习路径与智能助教

数据治理位于 `src/lib/data-governance/`，负责把互动日志和后台事件转成可解释的学习证据。自适应题库生命周期覆盖 v2 按九个学习目标和 readiness / practice / checkpoint / remediation / terminal-validation 分别报告登记、允许、审核、资格、运行时注册与可选择数量；`practice-v1` 的 54 题分母保持不变。题目型终结验证是独立 scope，可与仿真或 Arena 终验并存，不得静默替代。

主要数据表与链路：

- `InteractionLog`：课堂、资源、知识卡、Arena 和交互组件的原始事件。
- `LearningEventBatch`：二级事件批处理存储。
- `EventDictionary`：核心事件词典和能力映射。
- `LearningFact`：从事件中物化的统一学习事实。
- 仿真任务证据：虚拟仿真、控制工作台、Arena 与控制奥德赛的合格学生产物按稳定任务键和不透明产物键写入零画像权重的不可变 `LearningFact`；Arena 只接受有效官方提交，其他运行必须绑定学生所有的持久化结果。
- 仿真任务画像：`simulationValidationEvidence` 以当前发布的全局任务目录为统一分母，只统计带明确完成权威的满分任务；历史候选通过防篡改计划逐学生增量应用，目录变化通过 fenced reconciliation 刷新个人画像和当前 roster 班级均值，无合格证据时保持不可用而不填零。
- `StudentPortraitV2Snapshot`：学生七维 portrait v2 主画像快照；`StudentCompetencySnapshot` 仅作为历史兼容输入。
- `StudentEvidenceFeatureCache`：受治理证据缓存，包含带 authority 标记的 portrait v2 主画像和兼容快照。
- `StudentProfileSummary`：面向 AI 和页面展示的学生画像摘要。
- `ClassCompetencySnapshot`：班级七维 portrait v2 聚合画像。
- `StudentRiskFlag`、`GrowthRecord`、`LearningRecommendation`：风险、成长和推荐链路。

学生画像当前以七维 portrait v2 为主模型：控制建模与表征、系统分析与解释、控制器设计与综合、仿真验证与证据、工程约束与安全、迁移整合与应用、反思改进与 AI 协作。历史六维 `competencyVector` 仅通过显式兼容适配器参与迁移、回退和审计，不得作为页面、路径或推荐的主画像。

控制校正学习路径与全课程智能助教已经从提案推进到多项实现和归档 specs。当前稳定能力包括 goal slice 注册、角色化诊断、学习证据 RAG 语料、文档 rubric 批改工作台、教师备课增强包、智能助教 demo 包、控制校正诊断画像、教师报告和评估 demo。近期 Prisma 模型已经包含 `DiagnosisReportSnapshot`、`CourseEnhancementPack` 以及与路径执行、偏差、干预、证据缓存相关的表。

后续继续扩展智能助教时，应把控制校正作为可验证样例，把全课程助教作为泛化平台能力，而不是复制某个目标切片的专用逻辑。

智能助教设计的关键不是单独聊天框，而是同一事实源驱动的闭环：

学习证据采集 -> 能力画像更新 -> 定性/定量诊断 -> 多路径推荐 -> 资源执行 -> 作业/试题批改 -> 下次课增强包 -> 控灵伴学解释与追踪。

文档/PDF 批改能力应把 MarkItDown 视为非统一作答文档的 PDF/Office 到 Markdown 转换适配器，不把它当作评分系统或高保真 PDF 阅读器。统一作答中的 PDF、Office 文档和图片采用受外部处理政策约束的 Mathpix-only 理解路径，不允许本地二进制语义进入 evaluator、batch、批准或写回链；Markdown 与纯文本附件在校验对象完整性后由平台限量直读。部分附件无法理解时，系统保留原件和缺失清单，AI 结果保持为待教师确认的证据不完整建议。评分、教师审核、学生反馈、证据引用和画像回写需要独立契约。

## AI 与控灵

AI 能力嵌入多个教学场景：

- `/api/ai/chat`：通用 AI 对话接口。
- `/api/ai/konling-context`：控灵助手上下文。
- `src/lib/course-ai-contexts.ts`、`src/lib/unit-*-ai-contexts.ts`：课程、步骤和知识点级 AI 上下文。
- `src/lib/konling-agent-runtime.ts`：控灵模式、工具、上下文与引用约束。
- `src/features/ai/companion`：仿真与学习过程中的伴学和干预。
- 管理员 `/admin/config`：AI 供应商、模型、启用状态与响应测试。

统一教材阅读器的 `resource-coach` 入口只绑定 runtime v2 结构单元及其已登记公式/图/表锚点。可信上下文由服务端按 `resourceId + bookId + edition + sourceRevision + unitId + contentHash`（可选 `anchorId`）重读并原子固定；客户端 URL、选区和正文不得扩大权限或引用。回答引用只能使用服务端版本绑定导航句柄，活动新版 reader URL 不能冒充旧会话。普通 TeachingResource、KnowledgeCard、`/knowledge`、PDF、视频时间轴和外部网页仍不提供该入口。

AI 可以解释、提示、总结和建议，但不能伪造学习事实、不能代替官方评测器给出 Arena 成绩、不能跳过课堂契约直接改变课程步骤。未来 Konling 模式需要按诊断、路径建议、资源辅导、批改反馈、班级摘要和备课共创分别声明上下文、工具、引用类别、隐私边界和 fallback。

控灵全量资源与工程图谱消费（#2047）：教学投影绑定资源经共享三段解析器（教材 `textbook-unit:` 单元 / DB TeachingResource / 治理注册表）解析为服务端验证引用，以可点击芯片进入引用面板并在统一查看器壳打开，教材单元带 vbh 句柄重校验，teacherOnly 对学生 fail closed；新增只读工具 `search_engineering_graph` 以教学焦点 canonicalIds 为白名单提供有界工程邻域 grounding（谓词白名单为 canonical RAG 治理谓词集，先后修谓词留给独立消费线），工程节点经受治理映射台账产出教材出处引用；`PRODUCTION_ANSWER` 检索权威按 cutover 治理从 LEGACY 切到 composed（`KONLING_RAG_PRODUCTION_AUTHORITY` 缺省 canonical-composed，拨回 `legacy` 即回滚），composed 教学资源通道在 `search_textbook` 内独立合并，影子对比样本随消息 metadata 持久化。

路径生成与调整共用版本化发布资源索引，按真实知识绑定纳入知识卡、信息图、教材节、课程步骤、讲义、音视频、习题和仿真等资源。统一引用入口为 `/learning-resources/[resourceId]`；目录与缺少可执行内容的条目保留可引用说明。规划读取摘要和属性，实际打开时解析相应资源；入选索引确认与全文读取验证采用不同状态。

工程图谱中直接声明的 prerequisite 为先修依据，保留 ENGINEERING 来源，不改写为教学层 REQUIRED。规划为未满足的前置知识选择一个可替代资源，检查传递先修、资源可用性和预算。基础补强、仿真实践、偏好匹配三种导向共同使用内容相关性、资源类型偏好、动态难度和有足够样本的资源共选信号。难度反馈、使用记录与可信学习结果分别处理；个人校准与至少五位独立学习者的群体统计不改变掌握度事实、知识绑定或教师约束。

## 权威知识候选与 ActKG 协议变基

当前候选权威知识底座锁定为 ActKG CTKG 0.2 聚合工程包 `control-theory-engineering-v0.2`：841 个 release entries、744 个投影节点、97 条投影关系和 1302 条唯一上游 RAG crosswalk，谓词词表共九种。两个组件发布只用于校验聚合包声明的血缘与哈希，不作为并列导入项。

公共 bundle 按原始字节完整导入，可逐字节重构并校验 SHA-256；ActKG 私有 CTKGDataset 明确不可用，平台不导入、不推断、不重建其内容。CTKG 0.1 仅保留为历史精确适配器，用于审计与回归，不再参与当前候选准入。2026-08-11，生产事务 `production-v040-58f70df-20260811T083732Z` 已将四类 selector 切换到冻结 `v0.4.0` 包中的 Authority Snapshot、Teaching Projection、prerequisite publication 与 consumer activation；六个 versioned graph consumers 以该组合运行。Legacy reader、crosswalk 与历史审计证据仍保留，但不再是这六类消费者的生产 authority。

候选 Repository、三项投影（`act.canvas.v2`、`act.node-detail.v2`、`act.migration-review.v1`）、候选图谱与候选态控灵绑定同一聚合 ReleaseSet、`projectionDigest` 与 `sourceDatasetHash`，不混入旧 root-locus 行；方向或谓词与固定合同冲突时在导入或投影契约处失败关闭，不再运行时改写。旧发布身份下的 inventory、crosswalk、candidate、decision 与 binding 输出只保留为 historical/stale 审计记录，不充当当前 readiness。

标准 public Bundle 可经兼容校验后作为显式非生产候选导入（#1131）；导入完成后 ACT 从已往返验证的数据库快照复算 `ReleaseSetDeltaReceipt`（#1132）。当前环境首个标准候选以已接受的 #1125 v0.2 为冻结 base；仅当安装内完全没有已接受 ReleaseSet 时才标记 `BASELINE`。上游 `release-diff` 只作交叉验证，分歧时不落 accepted 信号；纯包装修订只记录 Bundle 身份、不产生语义 signals。通用失效/增量信号只描述对象/关系/Crosswalk/组件/Projection/词表身份与原因，不决定课程角色、资源角色、教学关系，也不移动 candidate/active/Legacy selector。

下游 CourseCoverage 与 ACT structural-unit crosswalk、资源教学角色、RAG/KAQ/SAR、学习路径和学习事实仍分别受各自依赖门禁约束，不在 Delta 计算边界内接线。此次生产切换不提升数据库 candidate、Canonical resource-binding shadow 或 KAQ selector；它只激活已经 READY 的 versioned graph consumer 组合。

## OpenSpec 与工作树协作

本项目使用 OpenSpec 管理功能开发。已完成变更会归档到 `openspec/specs/`，尚未归档的变更位于 `openspec/changes/`。新功能、治理、UI 重构、依赖迁移和智能助教能力都应先形成 proposal、design、tasks 和 spec delta，再进入实现。课程知识基座重建准备系列当前采用 ADR 0045 的边界：只治理当前课程真源、发布图谱、审核映射和活跃引用；历史事实与派生状态保留原图谱修订，切换后新事实才绑定唯一活动的新修订。该系列不以历史事件重放、画像对账或全库 writer 闭包作为 readiness 条件。

工作树是长期隔离边界。基线分支为 `integration`，发布分支为 `main`；具体工作树、分支与授权范围以当前任务上下文和 `git worktree` 实际状态为准，不在长期文档中固化易变化的本机分工。进入永久工作树后，不再为同一任务创建第二层工作树。

Buddy issue 是跨工作树协调记录。一个可执行 change 对应一个 GitHub issue、一个 claim branch、一个 OpenSpec change 和一个 PR。提案批次应设置父 issue、子 issue、Project 状态和依赖关系；实现批次应在 claim 成功后按 issue 边界执行。

## 实验空间对接

原 24 步综合申报实验《面向深远海作业的船舶智能航行与动力定位控制虚拟仿真实验》（`/ilab/deep-sea-control`）已于 2026-11 退役（#2155）：该入口保留退役说明并链接七船独立实验目录；旧创建/提交/完成接口恒定返回 410 与错误码 `LEGACY_EXPERIMENT_RETIRED`；旧运行记录与报告保留鉴权只读读取（生产库 `dsc_` 前缀记录为 0 条）。现行课程形态为 `/simulations` 下七个独立实验。历史 24 步时期的描述见文档历史版本与 `docs/memory/` 归档。

六艘船及055驱逐舰各保留原全屏场景和二十步侧栏，课程满分100。新版课程保留本人运行、冻结模型、独立对照、每次提交和六部分报告，由教师按固定量规确认最终成绩。实验空间核验身份幂等建立ILAB来源学生账号并签发标准会话，实验、控灵和报告绑定该账号及独立轮次。当前标准账号与其他账号遗留grant冲突时，受保护接口核验账号归属。普通平台账号按相同证据结构保存本地平台报告。

草稿、原生检查点和原始采样支持刷新、新票及跨浏览器恢复。首次换票先同步标准账号，再初始化和恢复工作区。并发初始化复用同一活动实验，不同步骤草稿逐项合并，显式新轮次建立独立记录。控灵使用140步课程定义以及服务端本人有来源的观测，真实服务商调用和token用量进入对应实验账本。

私有OSS保存的原始采样支持版本化紧凑编码。浏览器后台线程复用采样字段结构，按原有浮点精度编码。服务端读取历史和紧凑对象，独立核对内容并按同一证据合同执行正式核验。旧页面可以按序从服务端读取采样，新页面直接读取已授权对象。

实验空间课程报告等待教师确认后回传与最终量规一致的成绩、报告附件和AI账本。分项小数保留至总分汇总，成绩和附件状态分别保存。失败后保留本平台结果，附件补传复用已成功成绩，较早报告继续关联原轮次，迟到失败回执不能降级成功状态。正式上游验收及七船部署后的综合容量、应用/ESA带宽和OSS回源测量继续由OpenSpec跟踪。

## 部署与运行

常用命令：

```bash
rtk npm run startup
rtk npm run shutdown
rtk npm run dev
rtk npm run build
rtk npm run lint
rtk npm run test
rtk npm run test:unit
rtk npm run test:integration
rtk npm run test:data-governance
```

构建链路会先执行控制内核 WASM 构建，再执行 Prisma generate 和 Next build。工作树同步脚本会安装依赖、生成 Prisma client，并可安装 Git hooks、初始化 CodeGraph/CRG 与 OpenWolf 知识链接。

远端部署主要通过：

```bash
rtk bash scripts/build.sh
rtk npm run deploy:app -- --skip-build
```

课程 Runtime 走独立 CAS 发布，不要用应用部署脚本同步本地 tree：

```bash
rtk npm run runtime:publish
rtk npm run runtime:activate -- --store-dir /home/projects/act/data/runtime/cas-store --blob-root /home/projects/act/data/runtime/ossfs/blobs --state-dir /home/projects/act/data/runtime/blob-views --release-id <release-id> --smoke '<candidate-view readiness command>' --reload-consumers 'bash /home/projects/act/scripts/4-deploy.sh --runtime-cutover-app-only'
```

回滚交换 `current`/`previous`：`rtk npm run runtime:rollback -- --store-dir <store> --state-dir <state>`。全量校验与回收只走显式 `runtime:doctor` / `runtime:gc`。

教学媒体采用独立的摘要位置目录，公开合格的新正文直接写入现有 `act-course-models/teaching-media/sha256/`，未改媒体跨Runtime复用。物化视图、OSS签名、课堂与开发者网关解析同一规范位置；停用ESA不改变正文归属。正文回收使用显式 `runtime:gc --reclaim-blobs`，保护两指针、课堂、人工pin、开发者与有限发布/签名租约，并与发布及课堂引用写入互斥。v0.7.35已在生产完成规范位置切换及7,247份原桶副本退役，释放6,320,284,091字节；新旧媒体入口、删除后读取、恢复路径及旧镜像门禁已有实际证据。一次性副本迁移、恢复和旧镜像门禁见 [教学媒体存储与回收](./operations/runtime-media-storage.md)及其交付回执。

生产排障需同时检查应用容器、worker、scheduler、PostgreSQL、Redis、systemd 服务和 `/api/readyz`。生产容器从已物化的 OSS blob-view 只读 bind 读取 runtime，默认 `RUNTIME_DELIVERY_MODE=ossfs-blob-view`。`/api/readyz` 在 blob-view 模式下投影最小 active runtime 身份（Release ID 与 digest），供开发工作站发现，不返回对象路径或凭据。应用镜像构建（`scripts/build.sh`）只生成明确未绑定 runtime 的 app-only provenance，应用发布不校验也不绑定本地外置教材资源。`legacy-rsync`、`deploy:runtime` 与 `deploy:all` 已退役；更新 runtime 只能使用 `runtime:publish` 与 `runtime:activate`。合作者在 Linux/WSL2/Lima 中使用 `npm run startup:oss-runtime`，经 ECS 激活网关按需读取签发时的 host-active Release；同一机器上的多个 worktree 共享一份网关 Blob 适配器与磁盘缓存，Release pin 与租约仍按 checkout 独立。凭据是仓库外共享网关令牌，不复用 Publisher、OSS AccessKey 或 SSH。隔离的 `static.adapt-learn.online` ESA PoC 由 `npm run esa-delivery:qualify` 资格合同约束：只用 `act-course-delivery`、禁止 Authority Bucket origin，没有 owner 接受服务角色前不得改 DNS。操作细则见 [OSS runtime 迁移手册](./operations/oss-runtime-migration.md)、[开发 OSS 接入说明](./operations/developer-oss-runtime-access.md)、[共享缓存](./operations/developer-oss-shared-cache.md) 与 [static ESA Delivery](./operations/static-esa-delivery.md)。

## 维护入口

- 项目说明：`docs/ProjectDescription.md`
- ChatGPT/GitHub 连接器入口：`docs/memory/CHATGPT_CONTEXT.md`
- 长期记忆索引：`docs/memory/00-index.md`
- 最近摘要：`docs/memory/02-recent-summary.md`
- 渐进读取地图：`docs/memory/01-reading-map.md`
- OpenSpec：`openspec/changes/` 与 `openspec/specs/`
- 课程作者态：`course-content/authoring/lessons/`
- 课程运行态：`course-content/runtime/`
- 仿真规范：`docs/Simulation_Guidelines.md`
- 统一课程框架：`docs/Unified_Lesson_Framework.md`
- 运行日志：`.logs/`
- 数据模型：`prisma/schema.prisma`

修改核心功能后，应按改动范围运行定向测试、`rtk npm run lint`、`rtk npm run test`、`rtk npm run test:unit` 和 `rtk npm run build`。涉及 Rust/WASM、Prisma schema、课堂同步、数据治理、Arena、课程 runtime 或 OpenSpec 的变更，还应补充对应的定向 Vitest、脚本测试、Playwright 验收或 `rtk openspec validate --changes --strict`。

## 2026-11-16 仿真发布校验补充

0.7.49修正独立构建树的可选数值模块元数据跨分支残留问题。镜像使用提交的身份清单并校验实际模块文件，完整运行结束后的评价与保存纳入生产复验。网络检查分别显示八路应用连接及单次依赖就绪结果。持续并发与综合带宽结果继续按实际负载记录。

## 2026-11-25 七船教学工作台、报告排版与指导书更新

七船仿真实验已完成分步工作台、三阶段表单（预测与坐标轴多模态手绘、仿真控制与结构化观测/一键提取、因果解释核对）及实验空间多船回传升级：iLab-X 回传实验标题自动拼接船型名称，20 步标题自动加注船型短标签前缀并依据首次提交时间戳计算步骤用时；课程 HTML 报告按步序升序整理运行汇总并标明「仿真时长 (s)」。七船指导书与平台操作说明同步升级至 `2026.11.25` 版并写入 `public/supporting/2026.11.25/`，既有 `public/supporting/2026.11.16/` 历史目录完整保留以维持已上传报告外链可用性。

## 2026-12-01 v1.0.0 正式版里程碑

`1.0.0` 版本汇集虚拟仿真、互动课程、自适应学习路径与高并发课堂基础设施的四项阶段性升级：

- **虚拟仿真与实验空间全链路**：七艘纯代码船型升级至 v2.3.0（按需 X-Ray 内部构造透视与 OSS/ESA 静态分发）；20 步工作台完善三层物理隔离流与失配阈值诊断（准确区分全段超阈值、局部持续失配与阈值内拟合良好，消除瞬态尖峰误报）；实验空间回传支持跨日停顿压缩、固定实验 ID 原地进度更新、`model_mismatch`/`invalid_run` 剔除与 `code=18` 并发刷新令牌自动接管。
- **Classroom 2.0 互动课程与全互动讲义**：全 5 卷 31 门课程完成 Manifest v2 迁移，配套 16:9 舞台、双屏教师控制台、共享 Rust/WASM 实验台与全互动 HTML 讲义（`Cmd+K` 检索、三主题阅读、进度与笔记持久化、31 讲 XeLaTeX 出版 PDF）。
- **自适应学习路径 v2**：重建路径规划引擎与达标实证链路，统一七船评估体系并退役旧版规划器，兼容只读 `ossfs-blob-view` 与外部 `RUNTIME_CONTENT_DIR`。
- **ACT 统一身份与课堂高并发治理**：落地中心统一身份映射与过期会话平滑降级机制，配合版本化 JS/CSS/WASM 压缩分发、Redis 候场排队与并发核验队列支撑大班课堂稳定运行。

## 2026-12-02 v1.1.0 竞技场、控制工作台与长恒号仿真升级

`1.1.0` 版本围绕竞技场、控制工作台、控制奥德赛与长恒号 LNG 虚拟仿真交付四项核心升级：

- **统一控制引擎内核与 v2 官方评测协议**：Rust `control-engine/analysis` 新增复合补偿（`composite-compensation`）、有界线性预测控制（`mpc`）与确定性搜索最优 PID（`optimized-pid`）求解；Rust `control-engine/sixdof` 承接黑盒实验、预演与隐藏官方多工况回放；白盒/黑盒官方评测协议升级至 `analysis-whitebox-v2` 与 `blackbox-official-v2`，历史 v1 榜单隔离为显式只读检索。
- **控制工作台与控制奥德赛统一改版及云端持久化**：新增 `ControlWorkbenchState` 与 `ControlWorkbenchSnapshot` Prisma 模型、PostgreSQL 迁移及 `/api/control-workbench/**` 登录态 API；重构控制工作台三区工作室布局，统一共享实时曲线、滑块参数条、指标条与快照对比组件，并将 `/interactive-learning/control-odyssey` 接入统一 `AppShell` 与就地控灵助教。
- **竞技场学生端与教师端界面重构**：精简大厅 Hero 并增加训练阶段/模型公开度快捷筛选及能力映射联动；挑战详情页集成不泄露隐藏参数的就地控灵助教与现行/历史榜单只读切换；教师配置页去除重复顶栏、划分为三段发布步骤，并用中文显示映射替换机读标识。
- **长恒号 LNG 20 步仿真与实验空间稳定性修复**：打通第 1–7 步教学激励、选项与手绘/停船/`forecast` 预判提交流程，修复跨刷新阶段回传累计用时回退问题，补充离线 IndexedDB 预恢复提示条与 3D 极速计算降载模式。

## 2026-12-19 2026 新大纲 38 讲互动讲义与 32 讲 Classroom 2.0 互动课重构

本次里程碑完成《自动控制原理》2026 新版大纲对应的讲义、知识图谱与互动课堂全链路升级：

- **6 单元 32 讲主线 + 6 篇高阶拓展（共 38 讲）讲义与图谱对齐**：全部 38 讲完成电子互动讲义编译（`handout:compile` 38/38）与 XeLaTeX 出版级 PDF 产出，对齐新版 289 项知识点、116 个分类、0 环拓扑知识图谱及五扇枢纽门体系；新增浏览器交付位图统一采用无损 WebP（保留矢量 PDF 与作者原件）。
- **全 32 讲 Classroom 2.0 互动课重构（`1-1` 至 `6-1`）**：全部主线课程完成 Manifest v2（13 幕 `5400s`）契约与运行态对齐，新建 `module-6` 全局收束路由 `unit-6-1-course-kg-capstone-and-self-check` 并注册 `v2026` 身份兼容别名；逐课通过独立双审（≤3 轮、0 P0）与实机浏览器端到端验收。
- **共享运行时防剧透与控制引擎补强**：`student-stage.tsx` 新增 `hasUnrevealedFutureQuizStep`，将当前幕题卡揭晓与后续未揭晓测验/投票幕的讲义章节解锁解耦，杜绝前测揭晓后讲义抽屉提前暴露后续答案；`rust/control-engine` 增补静态巡航分析模块以支撑新版互动实验与数值校核。

## 2026-12-28 v1.4.0 控制奥德赛 v2（深海 AUV 潜航版）全面重构与数据模型收敛

`1.4.0` 版本对 `/interactive-learning/control-odyssey` 进行了从数值内核、数据库模型、服务端解耦到横版潜航视觉体验的全面升级（同步包含 `v1.3.0` 纯代码七船 v2.4.2 与海面渲染升级）：

- **Rust 数值内核与控制器结构体系**：`rust/control-engine/src/control_odyssey_runtime.rs` 新增超前（Lead）、滞后（Lag）与滞后-超前（Lead-Lag）Tustin 离散串联校正器（严格频率不等式约束）、带 Anti-Windup 与可调微分滤波 `T_f` 的实用 PID、2-DOF 设定值前置滤波、测速反馈增益 `K_vfb`（`τ ∈ [0.02, 1.5]`）、执行器饱和/速率限幅、确定性传感器噪声/量化，以及高通量批重放 `replay_odyssey_run`。
- **5 大海域 15 关与硬件升级体系**：`src/features/control-odyssey/domain/` 确立单一真源，包含 5 大海域 15 关、青铜/白银/黄金三档剥夺词条、有界可达 `seedVersion = 2` 随机阶跃序列、3 大虚拟硬件（推进执行器、姿态传感器、飞控航电核心 Lv1–5）及撞壁根因智能诊断。
- **长期数据模型收敛与防丢迁移**：新增 `ControlOdysseyProfile`、`ControlOdysseyRun` 与跨实例幂等表 `ControlOdysseyAiRequest`，将历史 `SimulationLog(controlMode='GAME')` 收敛迁移至统一三表架构，按旧公式全额退还老玩家控制器升级积分并保留全部进度，同时在 Contract 迁移中内置独占表锁与逐档案/逐运行/逐轨迹内容等价 Fail-Closed 守卫。
- **后端解耦与安全加固**：拆分 `src/features/control-odyssey/{adapters,server,public-api.ts}` 职责，新运行强制 v2 校验与持久化硬件快照重放、租约领取与读取同事务原子化、Arena 模式严格隔离固定配置与 `difficultyScale = 1`、`/api/control-odyssey/ai-advice` 经 `ControlOdysseyAiRequest`（含独立 `leaseToken` 与档案读取自动回收过期租约）实现跨实例幂等计费与安全限幅退款，`/api/log/frontend` 落实 401/4KB/429 流式限流防线。
- **横版深海潜航体验**：7 层矢量深海 AUV 潜航渲染与分段碰撞壁精确对齐、海图选关、幽灵航迹、`<150ms` 原地重飞、Web Audio 深海音效、同源串联方框图、接入权威阶跃元数据的实时示波器，以及主动弹出的老账号升级洗点退还公告。

## 2026-12-28 v1.5.0 控制奥德赛高品质横版深海视觉重制与历史实装残影

`1.5.0` 版本围绕中国载人深潜谱系与江科大海工基因，对 `/interactive-learning/control-odyssey` 进行了全套美术资产重制与 6 层视差深海生态渲染升级（零数据库 Schema 变更、物理数值与碰撞包线 100% 保持不变）：

- **中国载人深潜器 5 阶视觉进化与模块化分层装配**：经 Nano Banana 管线生成并通过 `scripts/assets/process-odyssey-art.mjs` 自动化抠图去溢色、统一锚点对齐转透明 WebP（总计 43 项资产、980 KB，全量通过 `verify:image-formats`）。玩家随推进/传感/航电硬件总等级从 `EVO-I 江科原型 · 素壳测试艇`（裸金属铝桁架与仿生蛋形耐压舱）→ `EVO-II 东海海试 · 工程试验艇` → `EVO-III 深海勇士 · 科考作业艇`（红白涂装）→ `EVO-IV 奋斗者号 · 全海深主力艇`（标志性翠绿涂装）→ `EVO-V 奋斗者·江科荣耀 旗舰艇`（钛银鎏金涂装）逐阶进化；串联校正导流鳍（Lead/Lag/Lead-Lag）、测速多普勒腹舱、矢量泵喷与机械臂均独立分层挂载。
- **6 层电影级深海生态航道**：替换平滑灰块通道为五大海域无缝全景视差背景、世界坐标锁定的无缝岩石/玄武岩/火山黑曜石/极地冰层纹理洞壁、随地形确定性锚定的珊瑚/海扇/海带/玻璃海绵/沉船残骸/热液黑烟囱/管虫/极地冰柱、交互式受惊散开鱼群与海龟/水母/鮟鱇鱼/海天使巡游、艇首体积探照灯光锥与连续尾流气泡；碰撞仍严格遵守 `±8px` 包线并在 `<24px` 触发红色声呐近壁警示。
- **真实历史形态全息幽灵残影**：新增 `getPersonalBestGhostReplay`（直接读取已持久化 `ControlOdysseyRun.controllerSummary` 及旧版 `legacyControllerLevels` 映射，零迁移成本），通过离屏 Canvas 合成历史最佳通关当次真实潜航器进化形态与外挂模块，辅以 2 帧递减拖尾与俯仰角插值。
- **沉浸式游戏界面升级**：重制主菜单英雄视觉与在役潜航器展柜、海图五大海域全景横幅、干船坞装备库实时悬停进化预览、任务简报背景与驾驶舱顶栏 HUD，并升级 `/ship` 沙盒支持 Evo 1–5 一键预览。

## 2026-12-29 v1.6.0 七船虚拟仿真分层评价体系（v2-tiered-rubric）与报告置顶 AI 学情分析

`1.6.0` 版本针对七船 20 步虚拟仿真（`seven-vessel-2026.11.14`）重塑客观分级评分体系，并在实验报告最前端新增全过程 AI 生成式学情评语与三张纯矢量图总览：

- **三档分层客观评分与服务端防刷分（`v2-tiered-rubric`）**：保留 20 步固定权重与四维量规上限，补齐 `icebreaker`/`dredger` 步级上限与服务端 140 步独立答案键（`course-step-answer-keys.ts`），对选择题/排序/通道配对实施按学生与轮次区分的确定性洗牌；第 16–19 步引入轮次绑定个性化未见工况与物理扰动核验（严格区分升级前历史静态 `17/29` 与新轮次），驱逐舰/集装箱船/破冰船综合对比增加实质调节幅度校验；服务端对照核验直接从已核验 CAS `SimulationTrace` 与冻结模型经 Rust WASM 重算 `FIT%`，并统一验收与评分的完整运行集合，实现「按手册跟做 `72–82` / 主动调优 `83–91` / 帕累托优异 `92–100`」三档区分与安全硬越限 ≤50% 封顶。
- **混合 AI 量规初评与全过程脱敏学情评语**：关键分析步与第 20 步六部分报告正文启用「60% 确定性实测核验 + 40% 结构化 AI 量规初评」（6s 超时与 CPU ≥ 90% 自动回退）；新增独立 1:1 子表 `VirtualSimulationReportAiAnalysis`（增量迁移 `20261229140000_add_vsim_report_ai_analysis`）与 `EvidenceOutbox` 低负载异步补算，全程不触碰主表 `VirtualSimulationReport.updatedAt` 与历史教师时间窗；发往 LLM 的输入与幂等键均做全链路脱敏与哈希保护。
- **实验报告置顶 Section `00` 三图与教师复核升级**：报告正文最前端注入 KPI 卡片、AI 学情评语卡与三张 A4 打印友好的纯内联 `<svg>`（五维工程能力雷达图、20 步得分/重试/活跃耗时轨迹图、七船专属多目标权衡对比图），Base64 元注释免疫 HTML 逃逸；读视图、教师终审与 iLab 回传动态组合最新 AI 评语，教师复核台支持沙箱 `iframe` 预览完整报告、v2 四维预填及退回归档旧量规；7 册实验指导手册、9 份 PDF 与 `teaching-guides.json` 同步刷新。

## 2026-12-29 v1.6.1 跨域探索自适应布局与「控制奥德赛」现代游戏化全屏界面重构

`1.6.1` 版本针对跨域探索页宽屏偏左问题与「控制奥德赛」浅色适配、命名统一及全流程嵌入空间浪费，实施了全界面现代游戏化重构（零数据库 Schema 变更、物理数值与碰撞包线 100% 不变）：

- **跨域探索自适应排布与直连全屏入口**：`/interactive-learning/cross-domain-exploration` 顶部将「控制奥德赛」重塑为明暗双主题全宽特色横幅并直达 `/interactive-learning/control-odyssey?source=cross-domain-exploration`（绕过通用资源页限高套框）；下方工具与趣味探索资源合并为自适应满宽网格，宽屏对称铺满。
- **双主题适配与全面去“版”字**：新增浅色晴海主视觉及浅/深双套全海域海图 WebP 美术资产（`hero-fendouzhe-light.webp`、`seachart-campaign-light.webp`、`seachart-campaign-dark.webp`），统一清理主标题、公告、AI 顾问与资源目录中的“深海潜航版”及旧中英混杂名；修复平台浅色模式下全局 `.light .text-white` 对按钮及暗色 HUD 文字对比度的覆盖。
- **去嵌入全幅选关海图、整页整备室与零黑边全屏游戏**：`SeaChartLevelSelector` 重构为全幅 15 航点五海域交互路线图（SVG 发光航迹、悬浮进化潜航器、底栏简报舱与按需滑出匿名榜单抽屉）；`MissionBriefingView` 重构为无外层套娃白卡的整页双栏潜航指挥室（顶栏常驻启航 CTA、左侧实时潜航器与同步方框图、右侧调参工作台）；`StageViewportView` 与 `GameRenderer` 支持进入游戏即占满 `100vw × 100dvh` 沉浸视口与浏览器原生全屏（快捷键 `F`）、取消 `2:1` 固定黑边并延展海底岩壁/超宽前瞻地形，配备悬浮半透明 HUD 与 3 态可折叠示波器（快捷键 `O`）。

## 2026-12-29 v1.6.2 「控制奥德赛」V2.3 递进难度重构与各等级首通积分奖励

`1.6.2` 版本原地修订「控制奥德赛」`seedVersion = 2` 走廊生成算法、全 15 关 × 3 难度对象参数与经济循环，解决死关/倒挂/`Kp = 0` 漏洞并建立清晰的五大海域控制器递进阶梯（零数据库 Schema 变更、完整冻结兼容历史 `seedVersion = 1`）：

- **无状态非对称因果斜坡走廊（TS + Rust/WASM 双端零偏差）**：在 `EnvelopeConfig` 引入 `stepHoldPx / stepRampPx / undershootPocketPx` 非对称因果斜坡，彻底替代旧版单切片 `deltaBoost` 塌缩并取消斜坡模式暗流宽罩，反向口袋不随 `difficultyScale` 缩水；经全量验证，全航程满足 `Gold ⊂ Silver`、共享首阶跃前缀满足 `Gold ⊂ Silver ⊂ Bronze`。
- **全 15 关 V2.3 递进模型与嵌套单调序列**：白银/黄金共享从青铜 `e1` 延展的 4 阶跃确定性序列并保留独立水声噪声种子；精修失衡/断崖对象（含补全 `L06`「积分 + 惯性 + 延时」标注与保留 `L10/L11` 标准道温和容错），形成从 `P → PI/PD → +SMITH → PID/LEAD → +FF/VFB → +LEAD+2DOF` 的递进阶梯；实测全 45 工况在 `scale = 1.0`（10 种子 100%）与 `scale = 0.7` 均稳定通关、全 135 工况（45×3 倍率）100% 封堵 `Kp = 0` 躺赢，`L01` `2.80s` 标定与 Arena 评测零误差保持，且 `seedVersion = 1` 完整冻结旧模型/扰动时间常数/青铜 `+60` 阶跃与旧暗流。
- **校正器护栏、不稳定关警示与各等级首通积分奖励**：双端统一强制串联校正器 `compensatorGain ∈ [0.2, 2.5]` 且单级频比 `≤ 10`，开环不稳定关（`L12/L13/L15`）启用 Smith 在 `TuningPanel` 与 AI 顾问中主动提示内部发散风险，碰撞诊断检索窗扩至 `380px`；常规通关积分维持 `floor(score / 100)` 不翻倍，新增每关各等级（青铜 `+350` / 白银 `+550` / 黄金 `+800`）原子事务首通奖励，在同一数据库锁与事务内持久化 `rewardBreakdown` 以保证重试与租约接管准确恢复展示且 0 重复入账，并严格隔离 `arenaAssigned` 及存量 `arenaTaskId != null` Arena 记录。

## 2026-12-29 v1.6.3 第三单元重制数字人导入视频全链路挂载与多模态资产治理

`1.6.3` 版本完成第三单元全部 10 讲（`3-1`～`3-10`）重制数字人导学短片在 Classroom 2.0 互动课入口、互动讲义多模态伴学栏、AI 检索上下文及双节点 Runtime Release 中的端到端同步与挂载（零数据库 Schema 变更）：

- **前端多模态目录扩展与 `3-10` 解禁**：更新 `src/features/interactive/shared/lesson-multimodal-catalog.ts`，将 `3-1`～`3-10` 全面纳入 `ENABLED_INTRO_VIDEO_LESSON_IDS`、`REMADE_DIGITAL_HUMAN_LESSON_IDS`，补齐各讲精确时长与基于真实字幕提炼的故事导语，并将 `3-10` 从 `NO_INTRO_VIDEO_CORE_LESSON_IDS` 移除，统一开启数字人导学卡片、实景封面与 WebVTT 字幕轨。
- **第三单元数据层、封面图与 AI 上下文补齐**：将 `3-2` 2026-12-23 新版导入视频（`10:12`）与 `.srt` 同步至 `runtime` 并重建绑定新 SHA-256 的 `transcript.json`；在 `3-10-media.md` 补登 `3-10-intro-video.mp4`；扩展 `scripts/media/extract-video-posters.mjs` 生成全部 10 张 `3-*-intro-poster.webp` 封面；扩展 `scripts/knowledge/media-transcripts/export_notebook_ai_transcripts.py` 为第三单元重建含 `introVideo` 的 `media-ai-context.json`，并修复原子写文件权限（将全课程 84 处 `0600` runtime JSON 规范为 `0644`）。
- **双通道发布生效**：同步完成 OSS CAS Runtime 增量发布、阿里云 `runtime:activate` 与校内 `runtime:publish:campus` 严格模式激活，并随 `v1.6.3` 应用镜像部署至阿里云与校内双节点。

## 2026-12-30 v1.6.4 实验空间同步权威收拢、教师写入边界加固与构建全链路零警告重构

`1.6.4` 版本基于两轮受控重构与 `astra 6.3` / `kimi 3.1 pro` 双审收口，聚焦可维护性提升、课堂角色数据隔离与构建门禁零警告（零数据库 Schema 变更、保留 `legacy-v1` 历史会话与既有 HTTP 契约兼容）：

- **实验空间（iLab）同步状态唯一权威投影与单调版本写守卫**：新增 `src/features/ilab/sync-state-projection.ts` 统一驱动恢复、会话、生命周期、控灵伴学与审计遥测 6 个消费入口；在 `session-shared.ts`、`ilab-course-upload.ts`、`ilab-session-lifecycle.ts` 与 `ilab-report-sync.ts` 落地同 `originId` 串行队列（`withOriginUploadQueue`）、`FOR UPDATE` 行锁与按 `(stageRank, finalizedReportRevision)` 的单调写守卫，阻断迟到初评回执覆写终审成绩/HTML 及换票重进误建空白轮次缺陷。
- **教师复核台预填统一、跨模块依赖收敛与七船样板收拢**：复核台 `course-report-review-panel.tsx` 统一复用服务端 `selectRepresentativeStepAttempt` 选优逻辑；将 `VesselReportEvidence` 迁入 `report-learning-charts.ts` 消除 `course-report.ts <-> report-overview-builder.ts` 循环依赖，通过模块公开边界清零 `features/ilab <-> features/simulations` 60 条跨模块禁止深层导入与新 SCC；新增 `vessel-session-core.ts` 与 `vessel-simulation-shell.tsx` 收敛双会话入口与七船页面壳 432 行重复样板。
- **非 preview 正式课堂教师写入隔离与受控容量复测**：在 `src/app/api/interactive/events/route.ts` 与 `submission-evidence-commands.ts` 补齐 `actorRole === 'student'` 纵深校验，非 preview 模式下教师触发学生作答、学习事实或越界写请求显式返回 HTTP `403`（`TEACHER_CLASSROOM_WRITE_FORBIDDEN`）且零落库，仅严格白名单放行合法教师课堂遥测；同步完成 4 vCPU / Node 20 / 10 连接池隔离容器 `1×200` vs `4×50` 五轮交错基线复测（`1×200` HTTP P95 均值 `1.26 s`、末人 `1.68 s`，满足达标停止条件）。
- **构建追踪门禁修复与全量零警告收口**：修复 `scripts/build-next-with-trace-check.mjs` 对 Next.js 16.3.4 宽泛追踪告警的 ANSI 剥离与匹配正则，收敛动态文件追踪并排除宿主仅用目录（`data/simulation-evidence`、`deploy/images`），在 `scripts/build.sh` 为专用 Buildx 构建器增加 `30GB` 缓存上限回收；全量 Rust/WASM、`next build`、`typecheck` 与 `eslint --max-warnings=0` 全部零错误、零警告；同步补齐控制奥德赛注册元数据与第三/四单元作者态媒体字幕资产。

## 2027-01-02 v1.6.5 第四单元课程负荷重构、284 节点知识图谱裁剪与多模态运行态隔离

`1.6.5` 版本完成《自动控制原理》2026 大纲第四单元（`4-1`～`4-6`）及联动 `ext-6-1`/`6-1` 的本科难度校准、知识图谱精简、两轮三方围读重构、旧多模态隔离与互动运行态全链路对齐（零数据库 Schema 变更，保持 `64h+16h` 总学时、考核权重与全部既有路由/课次身份不变）：

- **2026 知识图谱精简为 `284` 节点与超星同步表导出**：裁撤 5 个超出本科定位的研究生级鲁棒控制节点（`KP-277..281`：卡里托诺夫、IMC、小增益 $H_\infty$、QFT），轻量化改写 `KP-276` 为工程失配边界，将 `KP-275`（LQR/LQG/LTR 与卡尔曼圆盘）迁至 `ext-6-1`、`KP-179`（典型 I/II 型期望特性）迁至 `4-4`；全图收敛为 `284` 节点（主线 `217` + 拓展 `67`）、`115` 分类、`524` 边、`0` 环且卷四 `0` 反向先修边；在 `.agents/skills/lesson/scripts/kg_prereq_guard.py` 新增 `export-xlsx` 导出超星同步表并反向回读验真。
- **第四单元经典控制拆分为两讲、前沿优化与 AI 合规主线提纯**：`4-4` 聚焦经典串联校正与期望特性（10 节点），`4-5` 聚焦实用 PID 三道防护、经典整定、五维选型矩阵与参数漂移/寄生滞后失配边界（9 节点，并重写教师版讲义），`4-6` 聚焦“从优化视角补齐经典整定直觉”、三代表工况硬约束筛选、SLSQP 可行热启动与 AI 四道合规闸门（3 节点）；`4-1`/`4-2`/`ext-6-1`/`6-1` 同步完成减负、图谱迁移与 `284` 统计更新；全部重构讲义与配图经「主作者 + Astra 6.3 + Kimi 3.1 Pro」两轮三方围读收敛至 `0 P0 / 0 P1` 并导出出版级 XeLaTeX PDF。
- **过期 Notebook 多模态资产隔离与互动运行态收口**：在 `runtime-lesson-media-document.ts`、`course-media-ai-context.ts` 与 `export_runtime.py` 引入 `superseded_pending_regeneration` 隔离机制，将 `4-2`/`4-4`/`4-5`/`4-6` 基于旧讲义生成的 Notebook 音视频、课件与检索台词从活跃运行态彻底排除；同步更新互动契约、课程库、AI 上下文、教师预设、`pbg-skill-definitions.ts` 学习路径索引、知识卡片图链及 38 讲互动讲义编译/出版门禁。

## 2027-01-02 v1.6.6 第四单元配套教师讲义全集补齐、多模态清单与提示词同步

`1.6.6` 版本在 `v1.6.5` 基础上将第四单元所有受影响课次的配套教学与备课资源一次性补齐对齐（零数据库 Schema 变更）：

- **全套 6 课教师版课堂讲义及出版级 PDF 对齐**：同步重写 `4-1`、`4-2`、`4-6`、`4-7` 教师版讲义并新建补齐 `4-4` 教师版讲义（与已重写的 `4-5` 教师版共 6 课全套齐备），全部导出出版级 XeLaTeX PDF（含完整 90 分钟 BOPPPS 节奏表、核心板书、常见误判介入与机器复算的章末练习/考核 5 评分标准）。
- **多模态清单、提示词与契约残余文案清零**：新建 `4-4-multimedia.md` 并重写 `4-4-summary-simulated.md`、`4-5-multimedia.md`、`4-6-multimedia.md` 锁定 2026 成品图 SHA-256 与旧 Notebook 资产隔离清单；更新 `4-2`/`4-4`/`4-5`/`4-6` 封面漫画与导入视频分镜提示词；清除 `4-6-interactive-contract.yaml` 中残余的 6 处“典型 I/II 型”旧表述，同步更新四课 `*-interactive-design-acceptance.json` 并完成运行态重新导出与门禁全检。
