## Why

当前 31 门互动课程（487 课步、54,051 行私有前端代码）将「完整自学讲义网页」直接用作「教室投影课件与课堂互动台」，导致 313 种模板名全部退化为单栏纵向滚动堆叠（最密单页达 13 个模块）、四层壳层与 280px 折叠空列挤占半屏、CSS 主题变量作用域断层、教师缺乏翻页笔/主副双屏与实时聚合反馈、学生手机端体验割裂且下课即锁死复盘，且有 11 门课绕开清单硬编码 TSX 正文与 TS 手算近似曲线。有必要建立面向真实教室授课与多终端学习的新一代 **Classroom 2.0** 互动舞台引擎，并以 `1-1` 与 `2-2` 作为双标杆试点跑通商业级视觉、HTML 原生动效、双屏演播与内容瘦身闭环。

## What Changes

- **16:9 单屏动态舞台与视觉重构**：构建脱离常规 `AppShell` 导航的 `1600×900` 整幅等比自适应主舞台（全屏即铺满、主舞台零内部滚动），建立遵循用户当前深浅色偏好的「精密工程出版风」双色设计令牌体系，彻底废弃孤立的 `.premium-lesson-*` 变量。
- **HTML 原生动效与节拍分镜引擎**：引入 `motion`（Framer Motion v12），实现节拍驱动分镜（每幕 2~5 节拍、翻页笔单键推进）、跨节拍共享元素缩放位移（Magic Move）、Manim 风格公式 Token 级拆解组装/变色/约分，以及 SVG 光流与曲线描边生长，与传统静态 PPT 形成本质区隔。
- **9 套真正生效的语义舞台版式与双层内容模型**：扩展 `interactive-manifest` 至兼容 v1 的 `contract_version: 2`，支持 `stage_layout`（含独立 `code-walkthrough-stage` 与 `formula-assembly-theater`）、`beats[]`、`handout_drawer`（长推导/符号表/完整代码/讲义全文下沉深读抽屉）、`speaker_notes`（教师私密讲稿）与 `media_bridge`（原生接入各课已产出的 `intro-video.mp4` 导入片）。
- **教师主屏 / 副屏双模授课系统**：主屏（投影仪）仅呈现纯净 16:9 动态舞台与一键匿名统计浮层；新增副屏演讲者控制台路由 `/teacher/[sessionId]/console`，同时支持同机扩展屏（`BroadcastChannel` + 会话同步）与跨设备遥控（iPad/手机），提供下一节拍/下一幕预览、私密讲稿、500ms 聚合 SSE 实时学情（柱状图/热力图/可行域散点图）、实名明细、倒计时、随机点名、困惑脉冲温度计与轻量画笔批注。
- **学生端异构自适应与课后自动复盘**：桌面/横屏平板采用「左 16:9 同步舞台 + 右可收起伴随栏（作答/深读讲义/控灵 AI）」；竖屏手机采用「当前节拍聚焦卡片 + 教师发题时自动弹起快答抽屉 + 1 秒懂惑脉冲」；课中大幅削减长文字简答并由教师统一控节奏揭晓防剧透；课堂 `FINISHED` 后自动切换为只读复盘模式（不再锁死页面）。
- **规范化 Rust/WASM 计算内核与 D3/SVG 控制画布**：扩展 `rust/control-engine` WASM 教学分析导出（一/二阶标准解析响应、包络线、误差带、精确时域指标与参数反推可行域），注册共享 `control-stage-lab` 计算能力，彻底移除试点课私有 TS 近似计算与硬编码面板。
- **`1-1` 与 `2-2` 标杆试点与 29 课隔离边界**：修订 `.agents/skills/interactive-design/` 规范，将 `1-1`（13 幕）与 `2-2`（13 幕，清除 2,083 行 G1 硬编码 `step-panels.tsx` 与 `time-response-math.ts`）独立接入 Classroom 2.0 引擎完成商业级验收；试点期间其余 29 门课保持现网路由与组件零干扰运行。

## Capabilities

### New Capabilities

- `interactive-classroom-stage-runtime`: 16:9 基准画布自适应、深浅双色精密工程出版风令牌、9 套语义舞台版式、`motion` 节拍分镜与公式组装/Magic Move 动效引擎、双层内容（舞台层 + 深读讲义抽屉）与统一课程入口/全屏候场壳层。
- `interactive-classroom-dual-screen-teaching`: 教师主屏纯净投影窗与副屏演讲者控制台（同机扩展屏 + 跨设备遥控）、翻页笔快捷键流、`speaker_notes` 角色裁剪、500ms SSE 实时聚合投屏（柱状图/热力图/可行域散点图）、同步倒计时、随机点名、困惑脉冲与轻量画笔批注。
- `interactive-classroom-student-adaptive-replay`: 学生端桌面分栏与手机竖屏聚焦/自动弹起快答抽屉异构适配、1 秒懂惑反馈、教师控节奏防剧透揭晓、已讲幕回看与一键跟回，以及 `FINISHED` 自动切换只读课后复盘态（联动控灵 AI 追问）。
- `interactive-classroom-pilot-1-1-and-2-2`: `1-1 看见控制全貌`（13 幕，整合导入片、三域联动与精简代码逐行演示）与 `2-2 时域响应基础`（13 幕，迁离 G1 硬编码 JSX 与 TS 手算，落地 Rust/WASM 锚点/极点连续谱/图上热区与可行域散点 POE 挑战）双标杆试点及其余 29 课零回归隔离边界。

### Modified Capabilities

- `interactive-module-taxonomy`: 在保持有限标准模块类不变的前提下，为 `compute.panel` 新增共享 Rust/WASM `control-stage-lab` 计算能力注册，并定义与模块类正交的舞台编排元数据（`stage_layout`、`beats`、`handout_drawer`、`speaker_notes`、`media_bridge`）。

## Non-Goals

- 本变更**不在试点阶段批量重写或迁移其余 29 门课程**（`1-2`~`1-5`、`2-1`、`2-3`~`5-6` 与 `cruise-comfort-boppps` 保持原路由与渲染路径不变，待试点验收后再另立收口变更）。
- 本变更**不改动现网生产部署、OSS Runtime 激活指针或教师智能生成课件（`generated-courseware`）既有发布合同**。
- 本变更**不改变既有学生讲义正文（`*-handout.md`）的学术事实与 PDF 导出/RAG 索引职责**，仅在必要时同步修正锚点或公式符号一致性。

## Impact

- **前端运行时与依赖**：新增依赖 `motion`（Framer Motion v12）；新增 `src/features/interactive/classroom-runtime/` 与 `src/app/interactive-learning/courses/[routeSegment]/teacher/[sessionId]/console/page.tsx`；更新 `src/app/globals.css`、`src/features/interactive/shared/batch-a-classroom-pages.tsx`、`src/features/interactive/shared/manifest-runtime/`；试点收口后删除 `unit-2-2-time-response/time-response-math.ts` 与试点课旧硬编码实现。
- **Rust/WASM 计算内核**：扩展 `rust/control-engine/src/analysis/` 并重编 WASM，遵循单真源数值红线。
- **会话与实时通道**：扩展 `teacherSync` 载荷（`activeBeatIndex`、`activeOverlay`、`countdownEndsAt`）及 `/api/session/[sessionId]/stream` 教师端聚合推送与 Redis 懂惑脉冲窗口；严格保留不可变 `CourseBundleRevision`、`manifestHash`、高并发候场限流、幂等 `StudentStepResponse` 水位线与服务端角色投影边界。
- **作者态内容与工具链**：修订 `.agents/skills/interactive-design/`、`course-content/scripts/export_runtime.py`、`review_lesson_content.py` 及 `course-content/authoring/lessons/{1-1,2-2}/` 设计与契约并导出至 `runtime`。
