# 4-3 互动页面设计蓝图（2026 版 Classroom 2.0）

- **课次**：`4-3`（`unit-4-3-initial-scheme-practice-first-validation`，`BATCH_B` 既有路由）
- **总时长**：`5400` 秒（`13` 幕，`22` 模块）
- **媒体 policy**：`/course-runtime/lessons/4-3/media`（仅挂载已批准成品 `4-3-fig-01` 与 `4-3-fig-02`）

## 13 幕编排总览

| 幕次 | BOPPPS | 讲义锚点 | `stage_layout` | 核心交互 / 视觉 | 挂载模块 |
| --- | :---: | --- | --- | --- | --- |
| `step-01` | B | `### 0.1` | `hero-media-bridge` | 三行管线导入与架构破局问题链（2 拍） | `content.figure`（`pipeline`）+ `content.rich` |
| `step-02` | O | `### 0.2` | `split-visual-explain` | 四柱路线图与 4 项目标（2 拍） | `content.figure`（`roadmap`）+ `content.rich` |
| `step-03` | P1 | `### 0.3` | `live-poll-arena` | 3 题先修诊断（防剧透锁定，3 拍） | `activity.panel`（`pre-1..3`） |
| `step-04` | P2 | `## 一` | `formula-assembly-theater` | 3 行精简公式剧场（3 拍高亮 `f1/f2/f3`） | `content.formula` + `content.rich` |
| `step-05` | P2 | `## 二` | `split-visual-explain` | 图 4-3-1 三拍精读（拓扑、斜坡消差、失配） | `content.figure`（`4-3-fig-01`）+ `content.rich` |
| `step-06` | P2 | `### 2.0` | `live-poll-arena` | 1 题硬反馈误包积分环节预测投票（2 拍） | `activity.panel`（`pred-1`） |
| `step-07` | P2 | `## 三` | `dual-compare-stage` | 双栏对比：增益失配 vs 滞后失配边界（3 拍） | `content.rich`（双栏对比） |
| `step-08` | P2 | `### 3.0` | `compute-lab-stage` | I 型单回路增益 `k` 折衷实验台（4 拍） | `compute.panel` + `content.rich` |
| `step-09` | P2 | `## 四` | `split-visual-explain` | 图 4-3-2 揭晓：硬/软局部反馈去敏（3 拍） | `content.figure`（`4-3-fig-02`）+ `content.rich` |
| `step-10` | P2 | `## 五` | `split-visual-explain` | 三层选型收束卡与投票揭晓（3 拍） | `content.figure`（`4-3-fig-02`）+ `content.rich` |
| `step-11` | P2 | `## 附录` | `code-walkthrough-stage` | 10 行 MATLAB/GNU Octave 脚本（3 拍高亮） | `content.rich`（`1–4 / 5–7 / 8–10`）+ `s11-out` |
| `step-12` | P3 | `### 5.2` | `live-poll-arena` | 3 题新工况独立迁移后测（3 拍） | `activity.panel`（`post-1..3`） |
| `step-13` | S | `## 本讲关键验收产出` | `summary-infograph-hub` | 四象限总结图与 4-4 衔接（2 拍） | `content.figure`（`infograph`）+ `content.rich` |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 导入：单回路天花板与架构级破局` | 场景问题链 | 单回路拉增益瓶颈与架构级选型主线 | `step-01` | `hero-media-bridge` | 原生三行管线聚焦 | `pipeline` 原生图 | 无后续剧透 |
| `### 0.2 学习目标与四阶段路线衔接` | 目标与边界 | 四项能力目标与 `4-4` 衔接 | `step-02` | `split-visual-explain` | 四柱路线图与 4 项目标 | `roadmap` 原生图 | 三视口零溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 前馈协同、积分位置与局部反馈概念 | `step-03` | `live-poll-arena` | 匿名三题防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、按扰动补偿复合控制与核心公式预览` | 公式推导 | 三条核心结构式与表 `4-3-1` 四配置 | `step-04` | `formula-assembly-theater` | 3 行精简公式剧场逐拍高亮 | `content.formula` | KaTeX 无重叠 |
| `## 二、按输入补偿复合控制与等效型别跃升` | 曲线精读 | 拓扑、斜坡消差与 `fig-01` | `step-05` | `split-visual-explain` | 结合图 4-3-1 三拍精读 | `4-3-fig-01-feedforward-and-mismatch.webp` | 无后续剧透 |
| `### 2.0 随堂预测：硬比例局部反馈直接包围积分环节会怎样？（先投票再揭晓）` | 随堂预测 | 硬反馈误包积分环节的型别变化 | `step-06` | `live-poll-arena` | 匿名预测防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 三、前馈模型失配过补偿边界与闭环兜底机理` | 双栏对比 | 增益失配 `1-g` vs 滞后失配 `2|sin(θ/2)|` | `step-07` | `dual-compare-stage` | 双栏对比卡片三拍解析 | `content.rich` | 无图 2 剧透 |
| `### 3.0 实时对比：靠硬拉单回路增益 $k$ 压静差会付出什么代价？` | 交互实验 | `L=4k/[s(0.2s+1)]` 四拍折衷 | `step-08` | `compute-lab-stage` | 滑块与 4 拍预设 | 实时 Bode/Nyquist 台 | 实测 WASM |
| `## 四、局部负反馈校正（硬软测速）与去敏对比` | 揭晓分析 | 硬/软反馈表 `4-3-2` 与 `fig-02` | `step-09` | `split-visual-explain` | 结合图 4-3-2 三拍剖析 | `4-3-fig-02-local-feedback-desensitization.webp` | 对齐 Octave |
| `## 五、三层控制选型交互收束与课堂辨析` | 收束与揭晓 | 表 `4-3-3` 三层选型卡与投票揭晓 | `step-10` | `split-visual-explain` | 复用图 4-3-2 三拍收束 | `4-3-fig-02-local-feedback-desensitization.webp` | 对齐 Octave |
| `## 附录：MATLAB/GNU Octave 双兼容复算脚本` | 双兼容脚本 | 10 行精简核心脚本与实测输出 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍高亮 | `content.rich` | Octave exit=0 |
| `### 5.2 课堂辨析与结课后测` | 随堂后测 | 低通滚降、失配阈值、新参数局部去敏 | `step-12` | `live-poll-arena` | 3 节拍切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本讲关键验收产出` | 总结与自测 | 四象限总结图与 `4-4` 衔接 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 项清单 | `infograph` 原生图 | 术语洁净 |

## step-01｜单回路天花板与架构级破局
### 静态承载内容
从前两课题单回路局限引出复合架构选型主线。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮。

## step-02｜学习目标与四阶段路线
### 静态承载内容
4 项学习目标与 `4-4` 衔接边界。
### 互动升级点
原生 `roadmap` 四柱路线图两拍高亮。

## step-03｜先修基线测试（3 题）
### 静态承载内容
3 道先修诊断单选题。
### 互动升级点
匿名投票与中性提示锁定。

## step-04｜按扰动补偿与三条核心公式预览
### 静态承载内容
`Yn/N`、`E/R` 与 `M(s)` 三条结构式。
### 互动升级点
3 行精简公式剧场逐拍高亮（`f1/f2/f3`）。

## step-05｜图 4-3-1 精读：前馈拓扑、斜坡消差与失配
### 静态承载内容
精读图 4-3-1 与表 `4-3-1` 四种扰动前馈配置。
### 互动升级点
不含 `4-3-fig-02` 与局部反馈结果。

## step-06｜随堂预测：硬反馈误包积分环节
### 静态承载内容
预测硬比例局部反馈直接包围积分环节的型别变化。
### 互动升级点
匿名单选防剧透锁定。

## step-07｜双栏对比：增益失配 vs 寄生滞后失配
### 静态承载内容
对照 `1-g` 与 `2|sin(θ/2)|` 及闭环兜底边界。
### 互动升级点
双栏对比卡片三拍解析。

## step-08｜I 型单回路增益折衷实时探索（4 拍）
### 静态承载内容
实测 `L=4k/[s(0.2s+1)]` 下 `k=0.50/1.00/1.50/2.25` 的裕度与超调代价。
### 互动升级点
滑块与 4 拍预设全部可见。

## step-09｜图 4-3-2 揭晓：硬/软局部反馈去敏
### 静态承载内容
揭晓表 `4-3-2` 与 `Km±40%` 漂移幅频簇。
### 互动升级点
图 4-3-2 三拍解析。

## step-10｜三层选型收束卡与投票揭晓
### 静态承载内容
揭晓 `step-06` 投票并收束表 `4-3-3` 三层选型卡。
### 互动升级点
复用图 4-3-2 三拍解析。

## step-11｜软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本
### 静态承载内容
10 行双兼容核心复算脚本与实测终端输出。
### 互动升级点
三拍高亮代码行（`1–4 / 5–7 / 8–10`）。

## step-12｜随堂后测：新工况独立迁移验收（3 题）
### 静态承载内容
3 道新参数条件计算与辨析单选题。
### 互动升级点
匿名投票与防剧透锁定。

## step-13｜总结回顾：四象限全景图与 4-4 衔接
### 静态承载内容
四象限总结与 `4-4` 预告。
### 互动升级点
原生 `infograph` 四象限（中心 `4-3 / 架构选型`）。
