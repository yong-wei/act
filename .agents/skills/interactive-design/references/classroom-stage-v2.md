# Classroom 2.0 舞台演播与 Manifest v2 设计规范

> 适用于采用 `contract_version: 2` 的互动课程（首个试点为 `1-1` 与 `2-2`）。现有 v1 课程保持向后兼容，不强制迁移。

## 1. 16:9 整幅单屏双层内容解耦

每幕（step）拆分为两层，严禁把长篇讲义原文整段铺到投影主舞台：

1. **主舞台层（1600×900 零内部滚动）**：
   - 仅保留核心问题、分步动态公式、Rust/WASM 交互画布、聚光灯精简代码（≤12 行）或高信号 POE 投票卡片。
   - 每幕配置 2–5 个教学**节拍（`beats`）**，供教师翻页笔单键推进（每按一次右键触发一拍动效：文字渐显、非焦点柔暗、Magic Move 空间缩放、公式 Token 飞入/着色/划去约分、代码高亮行联动波形）。
2. **深读讲义抽屉（`handout_drawer`）**：
   - 承载完整教材级推导、符号词典（`symbols`）、工程边界说明与完整 MATLAB/Python 脚本，由师生一键从舞台右上角滑出查阅。
3. **教师私密讲稿（`speaker_notes`）**：
   - 仅在教师副屏演讲者控制台显示（`talking_points` / `board_cues` / `timing_hint` / `misconception_watch`）；服务端在学生/访客路由中严格裁剪，绝不泄露。

## 2. 注册的 9 套 16:9 语义舞台版式（`stage_layout`）

未注册版式将在渲染期显式 fail-closed 报错，严禁自由拼装未注册模板：

| `stage_layout` | 适用场景 |
| --- | --- |
| `hero-media-bridge` | 第 1 幕引入：整合 3 分钟导入短片（`media_bridge.intro_video_filename`）+ 漫画切换 + 本课悬念与目标 |
| `split-visual-explain` | 左 60% 图表/实验/公式 + 右 40% 节拍递进要点 |
| `formula-assembly-theater` | Manim 风格 KaTeX Token 级公式组装、变形、抵消划去与物理意义条 |
| `compute-lab-stage` | 左 72% `control-stage-lab`（Rust/WASM 直拖极点/曲线/三域联动/可行域挑战）+ 右 28% 任务栏 |
| `code-walkthrough-stage` | 左 52% ≤12 行聚光灯代码演进 + 右 48% 实时 Rust 仿真结果同步联动 |
| `diagram-topology-stage` | 动态光流闭环方块图 / 信号流拓扑诊断 |
| `dual-compare-stage` | 左右 50/50 工程方案对比（如开环 vs 闭环、快 vs 稳矛盾）+ 底部结论 |
| `live-poll-arena` | 课前直觉投票、POE 预测与当堂检测（大屏选项 + 教师匿名柱状图联动） |
| `summary-infograph-hub` | 知识信息图（`<unit>-info.png`）+ 核心带走清单 + 下讲预告 |

## 3. 课中互动减负与 POE 微互动原则

- 全课控制在 **12–14 幕**（适配 90 分钟双节连堂节奏）。
- 课堂中大幅减少手机端长篇文字输入（`text.short` / `text.long`），优先采用：
  - 单选直觉预测（`choice.single`）
  - 曲线特征热区点击（`control-stage-lab` `curve_hotspot_quiz`）
  - s 平面极点直拖可行域整定挑战（`control-stage-lab` `feasible_region_challenge`）
- 所有数值曲线、极点、误差带、包络线与性能指标统一走 `compute.panel` + `capabilityRef: control-stage-lab`（Rust/WASM 权威计算），严禁新增 TypeScript 物理计算代码。
