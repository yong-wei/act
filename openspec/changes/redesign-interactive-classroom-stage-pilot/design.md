## Context

当前互动课程运行态存在结构性断层（动机与量化事实见 `proposal.md`）：
- 31 门课共享的 `LessonRuntimeShell` 嵌套在常规 `AppShell` 中，叠加 4 层顶部信息与永久占位 280px 折叠空列；
- `layout-renderer.tsx` 的 12 个注册模板全部映射至单列纵向堆叠 `renderStackedTemplate`；
- `globals.css` 中的 `--premium-lesson-*` 变量仅作用域绑定在旧 `.premium-lesson-shell` / `.premium-lesson-theme-scope`，在现网运行态未生效；
- 31 门课中有 11 门（含 `2-2`）绕开 `interactive-manifest.json` 在 `unit-*/step-panels.tsx` 中硬编码 1,300~2,500 行 TSX 正文与 TS 手算近似曲线；
- 教师端缺少主副双屏分离、翻页笔单键节拍推进、私密讲稿与低延迟聚合统计，学生端在课堂 `FINISHED` 后被锁死为 `mode="invalid"`。

本设计需同时满足项目既有硬约束：
- 数值计算严格统一在 `rust/control-engine` WASM（`docs/Simulation_Guidelines.md`）；
- 不可变 `CourseBundleRevision` / `manifestHash` 绑定与角色投影隔离；
- 现有高并发入场候场（Redis 队位 + CPU 90% 限流）、SSE/HTTP 回退通道、幂等 `StudentStepResponse` 事务及 `acceptedSubmissionWatermark` 水位线（`classroom-live-state-submission-evidence`）；
- `course-content/authoring/` → `review_lesson_content.py` → `course-content/runtime/` 单一内容真源链路。

## Goals / Non-Goals

**Goals:**
- 构建独立、可复用的 **Classroom 2.0** 运行时引擎（`src/features/interactive/classroom-runtime/`），实现严格 `1600×900` 16:9 零滚动单屏自适应画布与深浅双色「精密工程出版风」视觉系统。
- 引入 `motion`（Framer Motion v12）实现节拍驱动分镜（Beat Choreography）、跨节拍共享元素缩放位移（Magic Move）及 Manim 风格公式 Token 级拆解组装动效。
- 落地 9 套真正具有空间拓扑与字号预算的语义舞台版式，并实现「主舞台精炼层 + 深读讲义抽屉」双层内容消费。
- 落地教师主屏纯净投影窗与副屏演讲者控制台（同机扩展屏 + iPad/手机跨设备遥控双支持），配套 500ms 节流 SSE 实时学情聚合与 Redis 困惑脉冲。
- 落地学生端桌面 65/35 分栏与竖屏手机行动聚焦/快答抽屉异构视图，以及 `FINISHED` 自动切换的只读课后复盘态。
- 扩展 `rust/control-engine` 教学分析 WASM 接口并注册共享 `control-stage-lab` 能力，在 `1-1` 与 `2-2` 两门标杆课上完整跑通 13 幕试点并清除 `2-2` 遗留硬编码实现。

**Non-Goals:**
- 不在本次变更中迁移其余 29 门互动课（保持原路由与渲染路径零干扰运行）。
- 不改造 `generated-courseware` 教师智能生成课件既有发布流程或生产 Runtime OSS 激活指针。
- 不修改现有学生讲义（`*-handout.md`）的学术正文、PDF 导出或 RAG 索引结构。

## Decisions

### 1. 严格 `1600×900` 基准画布整幅等比自适应 + 深读抽屉分流
- **选择**：主舞台固定采用 `1600×900` 逻辑坐标，通过容器查询 / `ResizeObserver` 计算 `scale = min(vw / 1600, vh / 900)` 等比居中缩放，周围以同主题画布底色无缝融边；全屏 API（`requestFullscreen`）直接将舞台容器铺满整屏。主舞台严格禁止内部纵向滚动；超出单屏预算的长推导细节、符号词典、完整 MATLAB 附录和讲义正文统一写入 `handout_drawer`，通过一键滑出抽屉查阅。
- **理由**：动效坐标、公式 Token 飞入轨迹、s 平面与曲线对齐标尺以及教室 10 米外最小字号（正文 ≥ 24px、公式 ≥ 36px）都强依赖确定性画布几何；同时深读抽屉保证自学完备性不退化。
- **备选方案与否决**：流式 100% 拉伸会破坏 16:10/4:3 投影下的公式排版比例与动效锚点；允许局部滚动会退回“长网页讲义”老路。

### 2. 深浅双色「精密工程出版风」独立令牌作用域
- **选择**：在 `src/app/globals.css` 新增独立 `[data-classroom-stage]` 作用域令牌，读取根元素 `html.light` / `html.dark`（由既有 `ThemeProvider` 管理）。浅色以暖瓷白 `#F8FAFC` + 深墨 `#0F172A` + 航海蓝/琥珀/翡翠高对比信号色为主，深色以深海石墨黑 `#0B1120` + 冷瓷白 `#F1F5F9` + 荧光青/信号橙/碧绿发光层级为主；彻底移除厚重卡片套卡片，改用 1px 精密发丝线、坐标点阵微纹与语义角色色（`known / transform / cancel / target / result`）。
- **理由**：彻底根治 `.premium-lesson-*` 变量在 `AppShell` 下丢失的历史缺陷，同时在开灯教室投影与暗室大屏下均达到出版级对比度。

### 3. `motion`（Framer Motion v12）驱动节拍分镜与公式 Token 组装
- **选择**：新增 `motion` 依赖并通过 `<LazyMotion features={domMax}>` 局部加载，将每幕组织为 `beats: StageBeat[]`（每幕 2~5 节拍）。
  - **Magic Move 区域变形**：通过共享 `layoutId` 声明不同节拍下同一模块的槽位归宿与缩放权重（如聚焦居中放大 vs 缩小退居角落锚点）。
  - **公式组装引擎（`FormulaAssemblyStage`）**：每个公式表达式在 Manifest v2 中拆为带稳定 `tokenId`、`latex`、`colorRole`、`strikeThrough` 的 Token 序列，跨节拍时共享 `tokenId` 自动以物理弹簧平滑移动、变色、缩放或约分划去，新 Token 渐入、旧 Token 淡出。
  - **无障碍兜底**：全局接入 `<MotionConfig reducedMotion="user">`，在尊重系统减动效偏好的同时保持节拍逻辑状态完全一致。
- **备选方案与否决**：手写原生 FLIP 在多公式块、条件挂载与 SVG 联动场景维护成本过高；ECharts 内置过渡无法覆盖公式与空间排版变形。

### 4. 教师主/副双屏双模同步架构（BroadcastChannel + 服务端 SSE）
- **选择**：
  - **主屏投影窗**（`/interactive-learning/courses/[routeSegment]/teacher/[sessionId]`）：脱离 `AppShell`，默认仅显示 16:9 舞台与极简自动弱化顶/底细条；支持键盘/翻页笔单键流（先推进节拍再翻幕）及 `R/A/P/T/Q/B/G/F` 热键与 SVG 批注层。
  - **副屏演讲者控制台**（`/interactive-learning/courses/[routeSegment]/teacher/[sessionId]/console`）：支持主屏一键弹出同机副窗（优先走 `BroadcastChannel('act-classroom:<sessionId>')` 实现 <16ms 零延迟联动）与跨设备扫描教师认证遥控码在 iPad/手机打开（通过同一服务端 `PATCH /api/session/[sessionId]` + `POST /api/session/[sessionId]/state` + SSE 双向同步）。
  - **角色安全裁剪**：`speaker_notes`、参考答案与学生实名明细仅由服务端校验 `TEACHER | ADMIN` 后在教师态接口返回，学生/访客端与主屏默认投影态绝不暴露学生实名或私密讲稿。
  - **低延迟学情聚合**：扩展 `src/features/classroom/session/adapters/sse.ts`，在 Redis 通道上为教师端提供 500ms 节流合并的聚合帧（各题选项分布、图上热区坐标桶、参数可行域散点列表及 Redis 滑动窗口懂惑脉冲计数），替代原有 5 秒盲轮询。

### 5. 学生端异构自适应与 `FINISHED` 自动复盘态
- **选择**：
  - **桌面 / 横屏平板（≥1024px）**：左侧 65% 渲染同步 16:9 主舞台（可操作仿真并同步播放教师推进的节拍动效），右侧 35% 为可收起伴随栏（当前作答 / 本页深读讲义 / 控灵 AI 与个人疑点笔记）。
  - **竖屏手机（<768px）**：基于同一 `beats[activeBeatIndex]` 数据渲染竖屏优化的「当前节拍聚焦卡」（避免 16:9 在 375px 宽下字号过小），并在教师释放作答时底部自动平滑弹起「课堂快答抽屉」；设备横屏时可一键展开完整 16:9 舞台。
  - **防剧透与防迷路**：正式课堂（`mode === 'student'`）默认提交后显示「已提交 · 等待教师揭晓」，由教师点击揭晓后全班同步展示正误与解析；允许回看已讲幕（`index <= teacherIndex`）并在顶条提供一键跳回按钮；禁止偷看未讲幕除非教师开启 `openBrowse`。
  - **课后自动复盘（`ClassroomReplayView`）**：当 `sessionInfo.status === 'FINISHED'` 时，学生页不再渲染 `mode="invalid"` 阻断页，而是无缝切入只读复盘态，加载该学生已持久化的 `StudentStepResponse` 与参考解析对照展示，并支持一键带入当前幕上下文向全局 `GlobalAI` 发起追问，且严格不向已关闭会话写入新 `ACTIVE` 提交或改写 `acceptedSubmissionWatermark`。

### 6. Rust/WASM 统一教学计算内核与 D3/SVG 控制画布
- **选择**：扩展 `rust/control-engine/src/analysis/time.rs`（及 `lib.rs` `compute_analysis` 请求模型），提供标准化的教学分析响应结构：
  - 一阶系统 $G(s)=K/(Ts+1)$ 阶跃曲线 + 63.2% 锚点 + $2.2T/4T$ 标记；
  - 标准二阶系统（全阻尼谱 $\zeta \ge 0$）精确阶跃曲线 + 指数包络线 + $\pm 2\%/\pm 5\%$ 误差带 + 解析指标（$t_r, t_p, M_p, t_s, \omega_d, \sigma$）+ s 平面极点坐标；
  - 性能约束反推可行域边界几何（最大超调 $\Rightarrow \zeta_{\min}$ 射线、最大调节时间 $\Rightarrow \sigma_{\max}$ 竖线、可选 $\omega_n$ 圆弧）及点落入判定；
  - 三域联动（s 平面根轨迹 + 时域阶跃 + Bode 幅相）统一输出，用于 `1-1` 与 `2-2`。
- 前端在 `src/features/interactive/shared/manifest-runtime/plugins/` 注册共享能力 `control-stage-lab`（`kind: compute.panel`），由 D3/SVG 渲染支持直接拖拽极点/参数句柄的 60fps 控制画布；同步删除 `unit-2-2-time-response/time-response-math.ts` 与硬编码面板。

### 7. Manifest v2 向前兼容演进与 29 课零干扰隔离
- **选择**：在 `src/lib/interactive-lesson-manifest.ts` 扩展规范化解析器支持 `contract_version: 2` 新增可选字段（`stage_layout`、`beats`、`handout_drawer`、`speaker_notes`、`media_bridge`），保持对现有 v1 清单 100% 兼容。在 `batch-a-classroom-pages.tsx` 仅将 `1-1` 与 `2-2` 路由指向全新 `Classroom 2.0` 入口/教师/副屏/学生组件，其余 29 门课不切换路由、不触碰旧代码，零回归风险。

## Risks / Trade-offs

- **[Risk] 高密度 16:9 舞台在部分推导页内容超载导致文字裁切或字号过小** → **Mitigation**：在导出校验脚本与 Playwright 浏览器验收中引入字号与边界溢出断言（零 `scrollHeight > clientHeight`、正文基准字号 ≥ 24px），超额内容强制拆节拍或转入 `handout_drawer`。
- **[Risk] 200 人并发课堂下，新增教师端实时统计与懂惑脉冲可能增大数据库与网络压力** → **Mitigation**：懂惑脉冲与在线人数仅写 Redis 滑动窗口键（TTL 过期，不落库）；教师端聚合帧在服务端按 500ms 合并节流推送，复用既有 Redis pub/sub 单连接与断线 HTTP 轮询回退机制。
- **[Risk] 同机双屏弹出副窗可能被浏览器拦截弹窗或断连** → **Mitigation**：副窗由教师主动点击按钮同步触发 `window.open` 规避拦截，并在拦截时降级展示「复制副屏链接 / 扫遥控二维码」指引；`BroadcastChannel` 与服务端 SSE 双通道互为冗余。
- **[Risk] `motion` 动画在低配教室一体机或远程桌面出现掉帧** → **Mitigation**：仅对 `transform` / `opacity` 合成层属性做动画，D3 曲线拖动使用 `requestAnimationFrame` 合并渲染并直接更新 SVG path，同时提供一键「极速/减动效模式」开关。
- **[Risk] 引入 `motion` 依赖扩大客户端首屏包体积** → **Mitigation**：仅在 Classroom 2.0 客户端壳层使用 `LazyMotion` + `domMax` 异步分包，并通过 Next.js 动态路由隔离，不影响非试点课程及站内其他页面。

## Migration Plan

1. **Stage 1（基础设施与引擎）**：安装 `motion`，扩展 `rust/control-engine` 并运行 `npm run wasm:build:control-engine` 与 Rust 单测；建立 `classroom-runtime/`（16:9 舞台、深浅双色令牌、9 套语义版式、节拍与公式组装引擎、`control-stage-lab` 插件与 D3/SVG 控制画布）。
2. **Stage 2（双屏、学生端与复盘态）**：扩展 `teacherSync` 与 SSE 教师聚合/懂惑脉冲通道；实现教师主屏投影窗、副屏控制台路由、精简课程入口/全屏等待页、学生端异构视图与 `FINISHED` 自动复盘态。
3. **Stage 3（规范更新与 `1-1`/`2-2` 双试点）**：修订 `.agents/skills/interactive-design/` 及导出/校验脚本支持 `contract_version: 2`；重写 `1-1`（13 幕）与 `2-2`（13 幕）作者态与运行态清单，切换两课路由至 Classroom 2.0，删除 `2-2` 遗留硬编码 `step-panels.tsx` 与 `time-response-math.ts`。
4. **Stage 4（验证与回滚预案）**：执行 `typecheck`、Rust 单测、Vitest 契约测试、双角色/双屏/深浅双色/手机 375px 与 1920×1080 全屏 Playwright 验收；若试点出现阻塞问题，仅需在 `batch-a-classroom-pages.tsx` 切回两课路由配置即可无损回滚，其余 29 课全程不受影响。
