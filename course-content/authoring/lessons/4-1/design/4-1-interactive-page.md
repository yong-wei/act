# 4-1 互动页面设计蓝图（2026 版 Classroom 2.0）

- **课次**：`4-1`（`unit-4-1-design-task-expression`，`BATCH_B` 既有路由）
- **总时长**：`5400` 秒（`13` 幕，`22` 模块）
- **媒体 policy**：`/course-runtime/lessons/4-1/media`（仅挂载已批准成品 `4-1-fig-01` 与 `4-1-fig-02`）

## 13 幕编排总览

| 幕次 | BOPPPS | 讲义锚点 | `stage_layout` | 核心交互 / 视觉 | 挂载模块 |
| --- | :---: | --- | --- | --- | --- |
| `step-01` | B | `### 0.1` | `hero-media-bridge` | 三行管线导入与任务契约问题链（2 拍） | `content.figure`（`pipeline`）+ `content.rich` |
| `step-02` | O | `### 0.2` | `split-visual-explain` | 四柱路线图与目标清单（2 拍） | `content.figure`（`roadmap`）+ `content.rich` |
| `step-03` | P1 | `### 0.3` | `live-poll-arena` | 2 题先修诊断（防剧透锁定，2 拍） | `activity.panel`（`card-pre-4-1-1..2`） |
| `step-04` | P2 | `## 一` | `formula-assembly-theater` | 3 行精简公式剧场与要点速记（3 拍） | `content.formula` + `content.rich` |
| `step-05` | P2 | `## 二` | `split-visual-explain` | 图 4-1-1 三拍精读（不含第 4 节答案） | `content.figure`（`4-1-fig-01`）+ `content.rich` |
| `step-06` | P2 | `### 3.0` | `live-poll-arena` | 1 题二自由度预滤波效果预测（2 拍） | `activity.panel`（`card-qk1-4-1-1`） |
| `step-07` | P2 | `### 3.1` | `dual-compare-stage` | 双栏对比：串联校正 vs 局部反馈校正（3 拍） | `content.rich`（双栏对比） |
| `step-08` | P2 | `### 4.0` | `compute-lab-stage` | 二阶可行域实时挑战台（5 拍） | `compute.panel` + `content.rich` |
| `step-09` | P2 | `### 4.1` | `split-visual-explain` | 图 4-1-2 三拍揭晓温控标杆对决 | `content.figure`（`4-1-fig-02`）+ `content.rich` |
| `step-10` | P2 | `### 4.2` | `split-visual-explain` | 表 4-1-3 双层反转与硬约束一票否决（3 拍） | `content.figure`（`4-1-fig-02`）+ `content.rich` |
| `step-11` | P2 | `## 附录` | `code-walkthrough-stage` | 10 行 MATLAB/GNU Octave 双兼容脚本（3 拍） | `content.rich`（`1–3 / 4–6 / 7–10`）+ `s11-out` |
| `step-12` | P3 | `### 5.1` | `live-poll-arena` | 3 题全新显式参数化迁移验收（3 拍） | `activity.panel`（`card-post-4-1-1..3`） |
| `step-13` | S | `## 本讲关键验收产出` | `summary-infograph-hub` | 四象限总结图、课后快测与 4-2 衔接（2 拍） | `content.figure`（`infograph`）+ `content.rich` |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 导入：从分析能力走向任务表达契约` | 场景问题链 | 标杆过程与硬约束/软目标/观察指标契约 | `step-01` | `hero-media-bridge` | 原生三行管线聚焦 | `pipeline` 原生图 | 无前测泄题 |
| `### 0.2 学习目标与四阶段路线衔接` | 目标与边界 | 四阶段路线与 4-2 衔接 | `step-02` | `split-visual-explain` | 四柱路线图与目标列表 | `roadmap` 原生图 | 三视口零溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | ITAE 原型辨析与硬约束/软目标划分 | `step-03` | `live-poll-arena` | 匿名双题防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、误差积分准则与 ITAE 标准闭环原型表` | 公式推导 | `ISE/IAE/ITSE/ITAE` 与标准原型表（预滤波结构仅列级联式） | `step-04` | `formula-assembly-theater` | 3 行精简公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `## 二、系统校正实质、工程任务表达与拓扑选择` | 曲线精读 | 积分倾向、三大拓扑、表 4-1-2 与图 4-1-1 | `step-05` | `split-visual-explain` | 结合图 4-1-1 三拍精读 | `4-1-fig-01-integral-criteria-and-bandwidth-cap.webp` | 无后续剧透 |
| `### 3.0 随堂预测：二自由度前置预滤波对超调的影响（不含题解提示）` | 随堂预测 | 预滤波对消零点不改反馈特征方程 | `step-06` | `live-poll-arena` | 匿名预测防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 3.1 执行器物理幅值限幅对开环截止频率的严格平方约束` | 双栏对比 | 串联 vs 局部反馈及开环截止频率峰值平方约束 | `step-07` | `dual-compare-stage` | 双栏对比卡片三拍解析 | `content.rich` | 无图 2 剧透 |
| `## 四、二自由度前置预滤波架构与连续无差拍交叉决策` | 交互实验 | 二阶 `ζ=0.50/0.70/0.91/1.00` 可行域 | `step-08` | `compute-lab-stage` | 滑块与 5 拍预设 | 实时二阶实验台 | 实测 WASM |
| `### 4.1 单回路对比与二自由度前置预滤波给定候选` | 揭晓分析 | 消零点 `33.88% -> 1.980%` 与全时程峰值 | `step-09` | `split-visual-explain` | 结合图 4-1-2 三拍剖析 | `4-1-fig-02-topology-and-deadbeat-comparison.webp` | 对齐 Octave |
| `### 4.2 连续无差拍系数表与同口径方案淘汰辨析` | 淘汰裁决 | 表 4-1-3 双层反转与硬约束一票否决 | `step-10` | `split-visual-explain` | 复用图 4-1-2 三拍总结 | `4-1-fig-02-topology-and-deadbeat-comparison.webp` | 对齐 Octave |
| `## 附录：MATLAB/GNU Octave 双兼容复算脚本` | 双兼容脚本 | 10 行精简核心脚本与实测输出 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍高亮 | `content.rich` | Octave exit=0 |
| `## 五、课堂思辨、实践任务与参考复算脚本` | 随堂后测 | `R0=2` 限幅、`ωn=4` 非归一化斜坡原型、新温控对象 | `step-12` | `live-poll-arena` | 3 节拍切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本讲关键验收产出` | 总结与自测 | 四象限总结图、课后快测与 4-2 衔接 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 项清单 | `infograph` 原生图 | 术语洁净 |

## step-01｜任务表达入口：从模糊需求到工程约束契约
### 静态承载内容
引入 Dorf 温控标杆过程与硬约束/软目标/观察指标三分法。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，无剧透数值。

## step-02｜本次课程目标与四阶段路线图
### 静态承载内容
学习目标、四阶段设计路线与 4-2 衔接。
### 互动升级点
原生 `roadmap` 四柱路线图两拍高亮。

## step-03｜先修前测：ITAE 原型与任务角色辨析
### 静态承载内容
2 道先修诊断选择题。
### 互动升级点
匿名投票与防剧透锁定。

## step-04｜核心公式推导：积分准则、带宽平方封顶与预滤波
### 静态承载内容
`ISE/IAE/ITSE/ITAE`、`max|u|=3R0ωc²` 与二自由度预滤波关系。
### 互动升级点
3 行精简公式剧场逐拍高亮。

## step-05｜图 4-1-1 精读：积分倾向、三大拓扑与带宽封顶
### 静态承载内容
精读图 4-1-1 三幅子图与表 4-1-1/4-1-2。
### 互动升级点
不含第 4 节温控双方案答案图。

## step-06｜随堂预测：前置预滤波对超调的影响
### 静态承载内容
预测串联环外预滤波对消稳定左半零点的效果。
### 互动升级点
匿名单选与防剧透锁定。

## step-07｜双栏对比：串联校正与局部反馈校正
### 静态承载内容
对照两类拓扑位置、抗扰特性与真有理峰值边界。
### 互动升级点
双栏对比卡片三拍剖析。

## step-08｜二阶可行域实时探索（5 拍实测）
### 静态承载内容
实时调节阻尼比与自然频率对比 `ζ=0.50/0.70/0.91/1.00`。
### 互动升级点
滑块与 5 拍预设实测超调、调节时间与可行域判定。

## step-09｜图 4-1-2 揭晓：二自由度预滤波与控制峰值
### 静态承载内容
揭晓 `33.88% → 1.980%`、`max|u|=37.055 vs 35.272` 与反制动谷值。
### 互动升级点
图 4-1-2 三拍解析。

## step-10｜连续无差拍系数表与双层反转裁决
### 静态承载内容
表 4-1-3 同口径 hard/soft/observe 对比与 `Jdu` 暂态控制代价降低 `13.0%`。
### 互动升级点
复用图 4-1-2 三拍解析硬约束一票否决。

## step-11｜软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本
### 静态承载内容
10 行双兼容核心复算脚本与实测终端输出。
### 互动升级点
三拍高亮代码行（`1–3 / 4–6 / 7–10`）。

## step-12｜随堂后测：全新参数独立迁移验收（3 题）
### 静态承载内容
三道全新显式参数化迁移题。
### 互动升级点
匿名投票与防剧透锁定。

## step-13｜总结回顾：四象限全景图与 4-2 衔接
### 静态承载内容
四象限总结、课后随堂核对题与 4-2 预告。
### 互动升级点
原生 `infograph` 四象限与 4 项清单。
