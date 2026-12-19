# Classroom 2.0 互动页面设计蓝图 | 3-10 综合实验：闭环频域指标、三频段塑造与三域映射收束

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-10` 一体化综合实验课 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-10-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-10-handout.md` 及 6 张新增知识卡（`KP-145..KP-150`）对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 四个综合工程问题与统一三阶航向标杆（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶段路线图与 4-1 衔接边界（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 二阶谐振阈值与 `S+T≡1` 复恒等式（2 拍 2 题） | `activity.panel`（`card-pre-3-10-1..2`） |
| `step-04` | P2 推导 | `## 一` / `## 二` | `formula-assembly-theater` | `Mr/ωb`、高阶经验式与五阶弹性模态公式（3 拍） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `## 二` | `split-visual-explain` | 图 3-10-1 精读：闭环指标、三频段与 `S/T` 水床（3 拍） | `3-10-fig-01-closed-loop-specs-and-three-bands.webp` |
| `step-06` | P2 预测 | `### 3.1` | `live-poll-arena` | 随堂预测：弹性模态下正增益引发失稳的机理（2 拍 1 题） | `activity.panel`（`card-qk1-3-10-1`） |
| `step-07` | P2 对比 | `### 4.1` | `dual-compare-stage` | 高阶经验式估算 vs 三阶真实指纹及三域选型（3 拍） | `content.rich`（双栏对比） |
| `step-08` | P2 实验 | `### 3.2` | `compute-lab-stage` | 五阶含弹性模态频域实时实验台（5 拍 `K*=10..36`） | `compute.panel`（频域实验台） |
| `step-09` | P2 揭晓 | `### 4.2` | `split-visual-explain` | 图 3-10-2 揭晓：弹性失稳机理、CO2 四角点与首败时序（3 拍） | `3-10-fig-02-three-domain-and-co2-perturbation.webp` |
| `step-10` | P2 留痕 | `### 4.2b` | `split-visual-explain` | 考核 4 当堂轻量留痕（`2+6+2=10 分钟` 三要素，3 拍） | `3-10-fig-02-three-domain-and-co2-perturbation.webp` |
| `step-11` | P2 演练 | `## 附录` | `code-walkthrough-stage` | 10 行 MATLAB / GNU Octave 双兼容核心脚本（3 拍） | `content.rich`（10 行代码 3 拍） |
| `step-12` | P3 后测 | `### 4.3` | `live-poll-arena` | 3 题全新显式参数化迁移验收（3 拍 3 题） | `activity.panel`（`card-post-3-10-1..3`） |
| `step-13` | S 总结 | `## 本实验关键验收产出` | `summary-infograph-hub` | 四象限全景图、课后随堂核对与 4-1 预告（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 实验导入与核心问题` | 场景问题链 | 四大综合工程问题与统一三阶标杆 | `step-01` | `hero-media-bridge` | 原生三行管线聚焦 | `pipeline` 原生图 | 无前测泄题 |
| `### 0.2 实验目标与课程衔接` | 目标与边界 | 四阶段路线与经验式复核边界声明 | `step-02` | `split-visual-explain` | 四柱路线图与目标列表 | `roadmap` 原生图 | 三视口零溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 二阶谐振阈值与 `S+T≡1` 复恒等式 | `step-03` | `live-poll-arena` | 匿名双题防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、闭环频域指标与二阶/高阶跨界换算桥梁` | 公式推导 | `M(0), Mr, ωb`、二阶闭式与高阶经验式 | `step-04` | `formula-assembly-theater` | 3 行精简公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `## 二、开环三频段塑造原理与灵敏度 $S/T$ 物理贯通` | 曲线精读 | 低中高三频段表与 `S/T` 水床分离 | `step-05` | `split-visual-explain` | 结合图 3-10-1 三拍精读 | `3-10-fig-01-closed-loop-specs-and-three-bands.webp` | 无后续剧透 |
| `### 3.1 随堂预测：弹性模态失稳机理（不含题解提示）` | 随堂预测 | 正增益 `K*` 推高 `-180°` 处幅值引发失稳 | `step-06` | `live-poll-arena` | 匿名预测防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 4.1 时域、复域与频域三类表征映射选型（三域联动与相互校核）` | 双栏对比 | 经验式估算 vs 真值及表 3-10-2/3-10-3 | `step-07` | `dual-compare-stage` | 双栏对比卡片三拍解析 | `content.rich` | 对齐 Octave |
| `### 3.2 五阶含弹性模态实时频域实验台` | 交互实验 | 五阶模型 `K*=10/14.625/24/30/36` | `step-08` | `compute-lab-stage` | 滑块扫动与 5 拍预设 | 频域实时实验台 | 实测 WASM |
| `### 4.2 一体化实验暨考核 4 轻量留痕：CO2 参数范围扰动复算` | 揭晓分析 | 弹性失稳 `2.6476 rad/s` 与 CO2 首败次序 | `step-09` | `split-visual-explain` | 结合图 3-10-2 三拍剖析 | `3-10-fig-02-three-domain-and-co2-perturbation.webp` | 对齐 Octave |
| `### 4.2b 考核 4 当堂轻量留痕三要素（2+6+2 分钟）` | 提交规程 | 角点表、首败判定与机制归因一句总结 | `step-10` | `split-visual-explain` | 教师控节奏单页工作流 | `3-10-fig-02-three-domain-and-co2-perturbation.webp` | 诚实口径 |
| `## 附录：MATLAB/GNU Octave 三域协同复算参考` | 双兼容脚本 | 10 行精简核心脚本与终端实测输出 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍高亮 | `content.rich` | Octave exit=0 |
| `### 4.3 后测综合验收作答须知（不含题解提示）` | 随堂后测 | 新二阶、新模态 `ωf=6` 与新摄动模型 | `step-12` | `live-poll-arena` | 3 节拍切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本实验关键验收产出` | 总结与自测 | 四象限总结图、课后快测与 4-1 衔接 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 项清单 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：把时域、复域与频域拧成一股绳
### 静态承载内容
四个综合工程问题引入统一三阶航向标杆模型。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，无剧透数值。

## step-02｜实验目标、四阶段路线图与 4-1 衔接
### 静态承载内容
四阶段实验路线、经验式复核边界与 4-1 设计篇衔接。
### 互动升级点
原生 `roadmap` 四柱路线图两拍高亮。

## step-03｜先修前测：二阶谐振与复数恒等式辨析
### 静态承载内容
2 道先修诊断选择题。
### 互动升级点
匿名投票与防剧透锁定。

## step-04｜核心公式推导：闭环指标、经验桥与 S/T 约束
### 静态承载内容
闭环 `Mr/ωb`、高阶经验换算式与五阶含弹性模态方程。
### 互动升级点
3 行精简公式剧场逐拍高亮。

## step-05｜图 3-10-1 精读：闭环指标、三频段与水床效应
### 静态承载内容
精读图 3-10-1 三幅子图与表 3-10-1 三频段职责。
### 互动升级点
不含后续弹性模态与 CO2 答案图。

## step-06｜随堂预测：弹性模态失稳机理
### 静态承载内容
投票预测正增益 `K*` 在弹性模态下引发失稳的频域机理。
### 互动升级点
匿名单选与防剧透锁定。

## step-07｜数据对比：经验公式估算 vs 三阶真实指纹
### 静态承载内容
对比高阶经验式误差与表 3-10-2/3-10-3 三域同源指纹。
### 互动升级点
双栏对比卡片三拍剖析。

## step-08｜五阶含弹性模态实时频域实验台（5 拍实测）
### 静态承载内容
五阶模型 `Lf(s)=16K*/[s(s+2)(s+6)(s²+0.8s+16)]` 的增益扫描。
### 互动升级点
滑块与 5 拍预设实测 `K*=10, 14.625, 24, 30, 36`。

## step-09｜图 3-10-2 揭晓：弹性模态失稳与 CO2 四角点时序
### 静态承载内容
揭晓 `ω=2.6476 rad/s` 失稳机理、CO2 四角点与首败时序。
### 互动升级点
图 3-10-2 三拍解析。

## step-10｜考核 4 当堂轻量留痕（2+6+2 分钟三要素工作流）
### 静态承载内容
说明 2 min + 独立留痕 6 min + 提交收口 2 min 三要素清单。
### 互动升级点
教师控节奏单页工作流。

## step-11｜软件实操预览：MATLAB / Octave 双兼容 10 行核心脚本
### 静态承载内容
10 行双兼容核心复算脚本与终端实测输出。
### 互动升级点
三拍高亮代码行。

## step-12｜随堂后测：全新参数独立迁移验收（3 题）
### 静态承载内容
三道全新显式参数化迁移题。
### 互动升级点
匿名投票与防剧透锁定。

## step-13｜总结回顾：四象限全景图与 4-1 设计篇衔接
### 静态承载内容
四象限全景总结、课后随堂核对题与 4-1 预告。
### 互动升级点
原生 `infograph` 四象限与 4 项清单。
