# Classroom 2.0 互动页面设计蓝图 | 3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-7` 一体化实验课 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-7-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-7-handout.md` 及 `KP-088, KP-089, KP-139, KP-144` 对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 两类工程判稳失误引入（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶实验路线图 + 考核 3 与 3-8 衔接（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 判稳工具选型 + 虚轴左移代换符号检验（2 拍 2 题） | `quiz_group`（`card-pre-3-7-1..2`） |
| `step-04` | P2 推导 | `## 一` / `### 2.1` | `formula-assembly-theater` | 工具体检、绝对稳定域与 `σ0=0.25` 左移域推导（3 拍高亮） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `### 2.2` | `split-visual-explain` | 四阶 `a=0` 剖面三类边界与五点响应分化（3 拍） | `3-7-fig-01-routh-region-shifted.webp` |
| `step-06` | P2 快检 | `### 2.2b` | `live-poll-arena` | 随堂快检 1：区分零根界、左移上界与等幅振荡界 | `single_choice`（`card-qk1-3-7-1`） |
| `step-07` | P2 对比 | `### 2.2c` | `dual-compare-stage` | 绝对稳定域 `0<K<10` vs 左移相对稳定域 `0.9023<K<2.9531`（3 拍） | `3-7-fig-01-routh-region-shifted.webp` |
| `step-08` | P2 实验 | `### 2.2d` | `compute-lab-stage` | 四阶 `a=0` 剖面实时实验台（5 拍实测 `K=2..12`） | `routh_stability_lab` |
| `step-09` | P2 讲授 | `## 三` | `split-visual-explain` | 纯滞后 `L(s)=2e^(-τs)/[s(0.5s+1)]` 真界 vs 一阶 Padé 界（3 拍） | `3-7-fig-02-delay-margin-comparison.webp` |
| `step-10` | P2 剖析 | `### 3.2` | `split-visual-explain` | 反例 `τ=0.60 s` 收尾 + 考核 3 当堂闭卷窗口（10 min） | `3-7-fig-02-delay-margin-comparison.webp` |
| `step-11` | P2 演练 | `### 3.3` | `code-walkthrough-stage` | 10 行 MATLAB 与 Octave 双兼容验证脚本（3 拍） | `content.rich`（10 行代码 3 拍） |
| `step-12` | P3 后测 | `### 3.4` | `live-poll-arena` | 3 题综合验收：左移代换、边界物理辨析与纯滞后误判机理 | `quiz_group`（`card-post-3-7-1..3`） |
| `step-13` | S 总结 | `## 本实验关键验收产出` | `summary-infograph-hub` | 四象限验收清单 + 课后诊断自测与 3-8 预告（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 实验导入与核心问题` | 场景问题链 | 左移界混淆与一阶 Padé—劳斯误判两类典型失误 | `step-01` | `hero-media-bridge` | 原生三行流程卡聚焦 | `pipeline` 原生图 | 无后修越界词 |
| `### 0.2 实验目标与模块分工` | 目标与分工 | 四阶二维稳定域、纯滞后反例对比与考核 3 规程 | `step-02` | `split-visual-explain` | 四阶段路线与目标列表 | `roadmap` 原生图 | pillars 防溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 判稳工具选型与虚轴左移代换符号 | `step-03` | `live-poll-arena` | 匿名双题单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、实验前工具核验与物理边界声明` | 工具体检表 | 有限阶多项式劳斯法 vs 纯滞后频域判稳路线 | `step-04` | `formula-assembly-theater` | 与 `2.1` 同屏要点对照 | `content.rich` | 覆盖 `## 一` |
| `### 2.1 实验模型设定与三类边界严格求解` | 公式推导 | 绝对域 `a>-3, 0<K<2(a+15)(a+3)/9` 与 `σ0=0.25` 左移域 | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `### 2.2 参数拖动与固定 $a=0$ 典型点阶跃仿真对比` | 典型工况 | `K=2, 2.953125, 4, 10, 12` 最右极点与响应对照 | `step-05` | `split-visual-explain` | 结合图 3-7-1 三拍解析 | `3-7-fig-01-routh-region-shifted.webp` | 对齐 Octave |
| `### 2.2b 随堂快检核查要点（不含题解提示）` | 随堂快检 | 区分零根退化界、左移衰减界与等幅振荡界 | `step-06` | `live-poll-arena` | 匿名快检单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 2.2c 绝对稳定域与左移收缩域对照` | 方法对比 | `0<K<10` vs `0.90234375<K<2.953125` 极点与响应对比 | `step-07` | `dual-compare-stage` | 双栏对照 + 图 3-7-1 | `3-7-fig-01-routh-region-shifted.webp` | 对齐 Octave |
| `### 2.2d 四阶标杆实时参数拖动实验` | 交互实验 | `routh_stability_lab` 五拍实测 `K=2, 2.953, 4, 10, 12` | `step-08` | `compute-lab-stage` | 增益预设与实时波形 | `routh_stability_lab` | 实测 WASM |
| `## 三、实验任务二：纯滞后频域判稳边界与 Padé—劳斯误判核验` | 实验主线 | `ωc=1.5723, γ0=51.827°, τmax=0.5753 s` vs `τ_pade=0.6180 s` | `step-09` | `split-visual-explain` | 结合图 3-7-2 三拍解析 | `3-7-fig-02-delay-margin-comparison.webp` | 对齐 Octave |
| `### 3.2 关键反例与考核 3 规范` | 反例与考核 | `τ=0.60 s` 真 `-1.0385` 发散 vs Padé `-0.9750` 误判与考核 3 | `step-10` | `split-visual-explain` | 结合图 3-7-2 三拍解析 | `3-7-fig-02-delay-margin-comparison.webp` | 对齐 Octave |
| `### 3.3 软件实操预览（MATLAB 与 GNU Octave 双兼容互校）` | 双兼容脚本 | 10 行脚本复现四阶典型极点、纯滞后界与 `τ=0.60` Padé 极点 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍逐段高亮 | `content.rich`（3 拍高亮） | Octave exit=0 |
| `### 3.4 后测综合验收作答须知（不含题解提示）` | 随堂后测 | 左移代换、三类边界辨析与纯滞后误判机理 3 题 | `step-12` | `live-poll-arena` | 3 节拍自动切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本实验关键验收产出` | 总结与自测 | 四象限验收清单、课后诊断快检与 3-8 预告 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 条验收卡片 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：两类反复出现的工程判稳失误
### 静态承载内容
引入四阶边界混淆与一阶 Padé—劳斯假稳定误判两大工程试错痛点。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，串联“工具体检—四阶左移域—纯滞后反例”。

## step-02｜实验目标、考核 3 与 3-8 衔接边界
### 静态承载内容
明确四阶参数稳定域、纯滞后边界对比、考核 3 限时手写规范与 3-8 衔接。
### 互动升级点
原生 `roadmap` 分组路线图两拍高亮四阶段目标与两条纪律支柱。

## step-03｜先修基线唤醒（P1 前测）
### 静态承载内容
两道匿名单选唤醒劳斯/频域工具选型与虚轴左移代换基础。
### 互动升级点
`live-poll-arena` 双拍切题匿名作答，讲义锁定单一中性提示节（零剧透）。

## step-04｜工具体检、四阶绝对稳定域与左移收缩域推导
### 静态承载内容
覆盖 `## 一` 与 `### 2.1`：工具选择对照表、四阶特征方程、绝对域与 `σ0=0.25` 左移域推导。
### 互动升级点
`formula-assembly-theater` 三拍逐行高亮激活，KaTeX 清晰排版。

## step-05｜实验任务一：a=0 剖面三类边界与五点响应分化
### 静态承载内容
结合图 3-7-1 解剖 `K=2, 2.953125, 4, 10, 12` 最右极点与阶跃波形演化。
### 互动升级点
结合 `3-7-fig-01-routh-region-shifted.webp` 三拍剖析三类边界本质。

## step-06｜随堂快检 1：区分零根界、左移上界与等幅振荡界
### 静态承载内容
围绕 `K=2.953125` 与 `K=10.0` 极点属性开展匿名单选快检。
### 互动升级点
`live-poll-arena` 匿名四选一随堂快检，讲义锁定单一中性节，提交后等待教师揭晓。

## step-07｜绝对稳定域与左移收缩域双栏对照
### 静态承载内容
对照 `0<K<10` 与 `0.90234375<K<2.953125` 的工程判据与波形差异。
### 互动升级点
`dual-compare-stage` 双栏对照三拍联动 `3-7-fig-01-routh-region-shifted.webp`。

## step-08｜四阶标杆实时参数拖动实验台（5 拍实测）
### 静态承载内容
依托 `routh_stability_lab` 实测 `a=0` 剖面 `K=2, 2.953125, 4, 10, 12` 的实时响应与稳定徽标。
### 互动升级点
切换增益预设 `K` 与滑块联动实时阶跃、根轨迹与超调/调节时间读数。

## step-09｜实验任务二：纯滞后真频域界 vs 一阶 Padé 近似界
### 静态承载内容
依托图 3-7-2 对照 `τmax=0.575307 s` 与 `τ_pade=0.618034 s`（高估 `7.43%`）。
### 互动升级点
`split-visual-explain` 三拍厘清单位弧度制换算与误判危险区间。

## step-10｜关键反例 τ=0.60 s 解剖与考核 3 闭卷实施（10 分钟）
### 静态承载内容
剖析 `τ=0.60 s` 下真系统 `-1.0385` 发散 vs Padé `-0.9750` 误判收敛，并宣贯考核 3 规程。
### 互动升级点
`split-visual-explain` 本幕共 10 分钟（前 2 分钟收口反例，随后 8 分钟执行考核 3：6 min 无工具手写 + 2 min 拍照上传）。

## step-11｜软件实操预览：MATLAB 与 GNU Octave 双兼容校核脚本
### 静态承载内容
展示 10 行双兼容脚本输出四阶极点、纯滞后 `τmax` 与 `τ=0.60` 一阶 Padé 极点。
### 互动升级点
`code-walkthrough-stage` 三拍高亮条件加载 `control` 包、四阶极点与纯滞后核验。

## step-12｜后测综合验收：左移代换、边界属性与纯滞后上界
### 静态承载内容
三道全新算例后测检验左移边界计算、三类边界辨析与高估风险判断。
### 互动升级点
`live-poll-arena` 三节拍自动切题、严格防剧透锁定与错因分布统计。

## step-13｜本实验验收清单、课后自测与 3-8 衔接预告
### 静态承载内容
汇总四象限实验验收产出、课后诊断快检 `qc-3-7-delay-misjudgment` 及 3-8 衔接预告。
### 互动升级点
`summary-infograph-hub` 四象限全景知识图谱与四张带走卡片两拍收束。
