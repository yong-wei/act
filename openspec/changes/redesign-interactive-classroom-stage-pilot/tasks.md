## 1. 契约、依赖与 Rust/WASM 统一计算内核

- [x] 1.1 安装 `motion`（兼容 React 19）并配置按需加载边界（`LazyMotion` + `domMax`），运行 `rtk npm run typecheck` 验证依赖与类型基线通过
- [x] 1.2 扩展 `src/lib/interactive-lesson-manifest.ts` 与相关 schema 支持兼容 v1 的 `contract_version: 2` 字段（`stage_layout`、`beats`、`handout_drawer`、`speaker_notes`、`media_bridge`、公式 Token 序列），并新增单元测试验证 v1 现有 32 份清单零破坏解析与 v2 字段校验通过
- [x] 1.3 扩展 `rust/control-engine/src/analysis/`（一/二阶标准解析响应、包络线、$\pm 2\%/\pm 5\%$ 误差带、精确时域指标、s 平面极点-波形与性能约束可行域几何、三域联动），运行 `cargo test` 与 `rtk npm run wasm:build:control-engine` 验证数值精度与 WASM 构建通过
- [x] 1.4 在 `src/features/interactive/shared/manifest-runtime/` 与模块注册表门禁中注册共享 `control-stage-lab` 计算能力（归属 `compute.panel`），运行 `interactive-module-taxonomy` 与 `interactive-module-registry-gate` 单元测试验证通过

## 2. Classroom 2.0 16:9 舞台引擎、深浅双色视觉与动效系统

- [x] 2.1 在 `src/app/globals.css` 建立独立 `[data-classroom-stage]` 精密工程出版风深浅双色设计令牌（同步响应 `ThemeProvider` 的 `html.light` / `html.dark`，含 `known/transform/cancel/target/result/stable/unstable` 语义角色色），补充主题测试验证无缺失变量与对比度合规
- [x] 2.2 在 `src/features/interactive/classroom-runtime/` 实现 `1600×900` 整幅等比自适应舞台容器（含原生全屏铺满、零主舞台内部滚动与一键滑出深读讲义抽屉），并通过单测验证不同视口比例缩放与无滚动约束
- [x] 2.3 实现节拍分镜状态机与 HTML 原生动效原语（跨节拍文字淡入/非焦点柔暗、`MagicMoveRegion` 空间缩放位移、`FormulaAssemblyStage` KaTeX Token 级组装/变形/约分划去、SVG 光流与 `reducedMotion` 无障碍兼容），通过组件单测验证节拍推进与回退状态机正确
- [x] 2.4 实现全部 9 套注册语义 16:9 舞台版式（`hero-media-bridge`、`split-visual-explain`、`formula-assembly-theater`、`compute-lab-stage`、`code-walkthrough-stage`、`diagram-topology-stage`、`dual-compare-stage`、`live-poll-arena`、`summary-infograph-hub`），并验证未注册版式显式 fail-closed 报错
- [x] 2.5 基于 Rust/WASM `control-stage-lab` 与 D3/SVG 构建商业级直接操控控制画布（可直拖 s 平面极点、曲线描边生长、动态误差带与 $t_r/t_p/M_p/t_s$ 呼吸标尺、图上热区点击热力图与可行域全班散点叠加层），通过组件单测验证零 TS 手算与交互状态输出

## 3. 教师主/副双屏演播与实时聚合通道

- [x] 3.1 扩展会话同步载荷（`activeBeatIndex`、`activeOverlay`、`countdownEndsAt`）与服务端角色投影（严格裁剪学生/访客端 `speaker_notes`、实名明细与未揭晓参考答案），通过服务端单测验证零泄露与权限拦截
- [x] 3.2 扩展 `src/features/classroom/session/adapters/sse.ts` 与 Redis 滑动窗口，支持教师端 500ms 节流聚合 SSE 推送（选项柱状图、热区桶、参数散点与懂惑脉冲计数）及断线 HTTP 轮询回退，通过单测验证高并发合并与断线恢复
- [x] 3.3 实现教师主屏纯净投影窗（`teacher-stage.tsx`，脱离 `AppShell`、支持翻页笔单键节拍→翻幕推进、`R/A/P/T/Q/B/G/F` 快捷键、匿名统计投屏浮层与轻量 SVG 画笔批注）及全屏高对比候场等待页，验证键盘/翻页笔流与零实名泄露
- [x] 3.4 新增教师副屏演讲者控制台路由 `/interactive-learning/courses/[routeSegment]/teacher/[sessionId]/console` 与 `teacher-console.tsx`（支持同机 `BroadcastChannel` 副窗弹出 + iPad/手机扫码跨设备遥控，展示下一节拍/下一幕预览、`speaker_notes`、实时统计、实名明细、随机点名与困惑温度计），通过双窗/跨会话同步测试验证双向即时联动

## 4. 学生端异构自适应、课后复盘态与统一课程入口

- [x] 4.1 实现学生端课中异构运行时（`student-stage.tsx`：桌面/横屏平板 65/35 分栏 + 可收起伴随栏；竖屏手机当前节拍聚焦卡 + 教师发题自动弹起快答抽屉 + 1 秒懂惑脉冲；默认同步且允许回看已讲幕与一键跟回），清除冗余顶栏与原始 `sessionId` 卡片并通过响应式组件测试
- [x] 4.2 实现正式课堂防剧透提交反馈（提交后显示已收到/可修改，等待教师揭晓后全班同步高亮正误与解析）与访客演示自检分支，验证 canonical `StudentStepResponse` 幂等落库与 `InteractionLog` 分类边界不变
- [x] 4.3 实现 `FINISHED` 会话自动切换只读复盘态（`student-replay-view.tsx`：全幕节拍自由演播、深读讲义、个人作答对照解析、课中疑点书签与全局 `GlobalAI` 精准上下文追问），验证绝不锁死为 `invalid` 且不向已关闭会话写新 `ACTIVE` 提交或改写水位线
- [x] 4.4 实现 Classroom 2.0 精简角色化课程入口页（`UnifiedCourseEntry`：首屏单一角色主行动区 + 3-Tab 微预习/路线/播客资料区），通过教师/学生/访客三态渲染测试

## 5. 作者态规范修订与 `1-1` / `2-2` 标杆试点落地

- [x] 5.1 修订 `.agents/skills/interactive-design/` 规范与 `course-content/scripts/export_runtime.py`、`review_lesson_content.py` 以支持 Manifest v2 校验与导出，并运行脚本自测验证对现有 29 门 v1 课程零破坏
- [x] 5.2 重构 `1-1 看见控制全貌` 作者态设计、Manifest v2 契约与运行态导出（13 幕：整合 `1-1-intro-video.mp4`、Rust/WASM 三域联动与 2 幕 `code-walkthrough-stage` 精简 MATLAB 代码演进），通过严格导出与清单审计闸门
- [x] 5.3 重构 `2-2 时域响应基础` 作者态设计、Manifest v2 契约与运行态导出（13 幕：一阶 63.2% 锚点、二阶极点-波形连续谱、四大指标图上热区、Manim 风格分步推导剧场、例题二全班可行域散点 POE 挑战与 1 幕代码复现），通过严格导出与清单审计闸门
- [x] 5.4 在 `src/features/interactive/shared/batch-a-classroom-pages.tsx` 仅将 `1-1` 与 `2-2` 路由接入 Classroom 2.0（保持其余 29 课原路径零干扰），并删除 `unit-2-2-time-response/time-response-math.ts` 与 `1-1`/`2-2` 遗留硬编码 `step-panels.tsx`、`teacher-page.tsx`、`student-page.tsx`

## 6. 全量门禁与商业级双角色/双屏浏览器验收

- [x] 6.1 运行 `rtk npm run typecheck`、`rtk npm run lint`、受影响 Vitest 单元测试与 `test:course-data-quality-gates`，确认全绿且零新增 TypeScript/ESLint 错误
- [x] 6.2 编写并运行 Playwright 端到端验收覆盖 `1-1` 与 `2-2`：1920×1080 教师主屏与全屏无滚动溢出检查、浅色/深色双模式实拍截图、双屏控制台同步与隐私裁剪、375px 竖屏手机自动弹起快答与懂惑脉冲、提交-揭晓防剧透、`FINISHED` 自动转复盘态，以及抽检 2 门非试点课程（如 `1-2`、`3-2`）确认零回归
