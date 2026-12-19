# Classroom 2.0 互动页面设计蓝图 | 3-8 实验：根轨迹读图验证与主导极点失效反例实验

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-8` 一体化实验课 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-8-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-8-handout.md` 及 11 张复用知识卡（`KP-048, KP-075..KP-080, KP-106, KP-108, KP-109, KP-119`）对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 近似盲区与独立判断纪律引入（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶实验路线图与 3-9 衔接（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 等阻尼线几何与稳态增益保持（2 拍 2 题） | `quiz_group`（`card-pre-3-8-1..2`） |
| `step-04` | P2 推导 | `## 一` / `## 二` | `formula-assembly-theater` | 四字段纪律、`K*=12K` 与三节点推导（3 拍高亮） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `### 2.2` | `split-visual-explain` | `K*=14.625` 先预测后校核与高频 Bode 分化（3 拍） | `3-8-fig-01-rlocus-window-validation.webp` |
| `step-06` | P2 快检 | `### 2.2b` | `live-poll-arena` | 随堂快检 1：原轨迹根之和约束下的实部比范围 | `single_choice`（`card-qk1-3-8-1`） |
| `step-07` | P2 对比 | `### 2.2c` | `dual-compare-stage` | 双段非连通合规窗 vs 中间超界缺口（3 拍） | `3-8-fig-01-rlocus-window-validation.webp` |
| `step-08` | P2 实验 | `### 2.2d` | `compute-lab-stage` | 三阶航向根轨迹实时实验台（5 拍实测 `K*=5.049..96.0`） | `root_locus_lab` |
| `step-09` | P2 讲授 | `## 三` | `split-visual-explain` | 开关 A（左/右半零点）与开关 B（偶极子残余）（3 拍） | `3-8-fig-02-three-counterexample-switches.webp` |
| `step-10` | P2 剖析 | `### 3.2` | `split-visual-explain` | 开关 C 渐变迟滞与四字段归档规程（3 拍） | `3-8-fig-02-three-counterexample-switches.webp` |
| `step-11` | P2 演练 | `### 3.3` | `code-walkthrough-stage` | 10 行 MATLAB 与 Octave 双兼容复算脚本（3 拍） | `content.rich`（10 行代码 3 拍） |
| `step-12` | P3 后测 | `### 3.4` | `live-poll-arena` | 3 题全新算例：根之和核算、偶极子效应、零点初响应 | `quiz_group`（`card-post-3-8-1..3`） |
| `step-13` | S 总结 | `## 本实验关键验收产出` | `summary-infograph-hub` | 四象限验收清单 + 课后诊断自测与 3-9 预告（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 实验导入与核心问题` | 场景问题链 | 近似校验缺失与三大隐患引入 | `step-01` | `hero-media-bridge` | 原生三行流程卡聚焦 | `pipeline` 原生图 | 无前测泄题 |
| `### 0.2 实验目标与工作纪律` | 目标与纪律 | 先预测后校核再拨开关及四字段证据 | `step-02` | `split-visual-explain` | 四阶段路线与目标列表 | `roadmap` 原生图 | pillars 防溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 等阻尼几何与稳态增益保持 | `step-03` | `live-poll-arena` | 匿名双题单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、实验纪律：四字段独立判断证据与解锁流程` | 规范流程 | 解锁前三字段锁定与解锁后第四字段归档 | `step-04` | `formula-assembly-theater` | 与任务一节点同屏对照 | `content.rich` | 覆盖 `## 一` |
| `## 二、实验任务一：航向对象根轨迹读图与双段合规窗口` | 公式推导 | `K*=12K`、分离点 `-0.9028`、临界 `96`、`ζ=0.5` 点 `14.625` | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `### 2.2 先预测后校核标杆对比` | 标杆校核 | `T2` vs `T3` 误差 `0.49` 百分点及 Bode `-60/-40` 分化 | `step-05` | `split-visual-explain` | 结合图 3-8-1 三拍解析 | `3-8-fig-01-rlocus-window-validation.webp` | 对齐 Octave |
| `### 2.2b 随堂快检核查要点（不含题解提示）` | 随堂快检 | 根之和约束下共轭分支实部比判别 | `step-06` | `live-poll-arena` | 匿名快检单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 2.2c 非连通可用增益窗口警惕` | 方法对比 | `[6.312,9.423]∪[12.100,16.858]` vs 缺口 `4.149s` | `step-07` | `dual-compare-stage` | 双栏对照 + 图 3-8-1 | `3-8-fig-01-rlocus-window-validation.webp` | 对齐 Octave |
| `### 2.2d 三阶航向标杆实时根轨迹实验台` | 交互实验 | `root_locus_lab` 五拍实测 `K*=5.049..96.0` | `step-08` | `compute-lab-stage` | 增益预设与实时波形 | `root_locus_lab` | 实测 WASM |
| `## 三、实验任务二：三大“失效反例开关”机制与实测比对` | 实验主线 | 开关 A `62.24%` / `-0.2505` 与开关 B `15.81%→24.52%` | `step-09` | `split-visual-explain` | 结合图 3-8-2 三拍解析 | `3-8-fig-02-three-counterexample-switches.webp` | 对齐 Octave |
| `### 3.2 开关 C 渐变机制与四字段留痕归档` | 机制实证 | `r=6→5→2.2` 超调 `15.25%→9.28%` 渐变迟滞 | `step-10` | `split-visual-explain` | 结合图 3-8-2 三拍解析 | `3-8-fig-02-three-counterexample-switches.webp` | 对齐 Octave |
| `### 3.3 软件实操预览（MATLAB 与 GNU Octave 双兼容复算）` | 双兼容脚本 | 10 行脚本复现 `T3/A/B/C` 指标 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍逐段高亮 | `content.rich`（3 拍高亮） | Octave exit=0 |
| `### 3.4 后测综合验收作答须知（不含题解提示）` | 随堂后测 | 全新三题：根之和核算、偶极子效应、零点初响应 | `step-12` | `live-poll-arena` | 3 节拍自动切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本实验关键验收产出` | 总结与自测 | 四象限验收清单、课后诊断快检与 3-9 预告 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 条验收卡片 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：为何“先看曲线再凑解释”会失真
### 静态承载内容
从主导极点降阶常见隐患切入，建立独立预测与失效验证意识。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，串联“四字段锁定—双段窗口—三开关反例”。

## step-02｜实验目标、四字段留痕与 3-9 衔接边界
### 静态承载内容
明确四项核心实验目标、分步锁定纪律与 3-9 航向四版本控制器衔接。
### 互动升级点
原生 `roadmap` 分组路线图两拍高亮四阶段目标与两条纪律支柱。

## step-03｜先修基线唤醒（P1 前测）
### 静态承载内容
两道匿名单选唤醒等阻尼线几何与二阶近似稳态增益保持认知。
### 互动升级点
`live-poll-arena` 双拍切题匿名作答，讲义锁定单一中性提示节（零剧透）。

## step-04｜四字段纪律、增益换算与三大关键节点推导
### 静态承载内容
覆盖 `## 一` 与 `## 二` 前半：四字段锁定规程、`K*=12K`、分离点、虚轴临界点与 `ζ=0.5` 标杆点。
### 互动升级点
`formula-assembly-theater` 三拍逐行高亮激活，KaTeX 清晰排版。

## step-05｜实验任务一：先预测后校核与高频 Bode 分化
### 静态承载内容
对照 `K*=14.625` 处二阶预测 `T2` 与完整三阶 `T3` 时域及闭环 Bode 高频斜率差。
### 互动升级点
结合 `3-8-fig-01-rlocus-window-validation.webp` 三拍剖析低阶近似可行性。

## step-06｜随堂快检 1：原开环轨迹实部比约束判别
### 静态承载内容
围绕原开环三阶对象共轭分支根之和与第三极点实部比下限开展匿名单选快检。
### 互动升级点
`live-poll-arena` 匿名四选一随堂快检，讲义锁定单一中性节，提交后等待教师揭晓。

## step-07｜非连通双段合规窗口 vs 超界缺口双栏对照
### 静态承载内容
对照两段可用窗口 `[6.312, 9.423] ∪ [12.100, 16.858]` 与缺口 `(9.423, 12.100)`（`ts5` 达 `4.149s`）。
### 互动升级点
`dual-compare-stage` 双栏对照三拍联动 `3-8-fig-01-rlocus-window-validation.webp`。

## step-08｜三阶航向标杆实时根轨迹实验台（5 拍实测）
### 静态承载内容
依托 `root_locus_lab` 实测 `K*=5.049, 8.0, 11.0, 14.625, 96.0` 的 `±5%` 调节时间与超调演化。
### 互动升级点
切换增益预设 `K*`（`gainRange: [2, 100, 0.5]`）实时观察窗口与缺口切换。

## step-09｜实验任务二：开关 A（附加零点）与开关 B（偶极子残余）
### 静态承载内容
依托图 3-8-2 解剖左半零点飙升 `62.24%`、右半零点 `-0.2505` 逆响应与偶极子稳态 `1.000` 下的超调畸变。
### 互动升级点
`split-visual-explain` 三拍辨析主极点与稳态值不变时的降阶失真。

## step-10｜开关 C 渐变迟滞实证与四字段证据归档
### 静态承载内容
剖析第三实极点比 `r=6→5→2.2` 渐变压低超调与推迟峰值，说明四字段第四项修正依据。
### 互动升级点
`split-visual-explain` 三拍强化“经验门槛非断崖”判断纪律。

## step-11｜软件实操预览：MATLAB 与 GNU Octave 双兼容复算脚本
### 静态承载内容
展示 10 行双兼容脚本复现 `T3`、开关 A、开关 B 与开关 C 关键阶跃指标。
### 互动升级点
`code-walkthrough-stage` 三拍高亮条件加载、开关模型构建与输出核验。

## step-12｜后测综合验收：根之和核算、偶极子效应与零点初响应
### 静态承载内容
三道全新算例检验 `G(s)=K*/[s(s+3)(s+9)]` 根之和、非理想偶极子与左右半零点初响应。
### 互动升级点
`live-poll-arena` 三节拍自动切题、严格防剧透锁定与错因分布统计。

## step-13｜本实验验收清单、课后自测与 3-9 衔接预告
### 静态承载内容
汇总四象限实验验收产出、课后诊断快检 `qc-3-8-counterexamples` 及 3-9 衔接预告。
### 互动升级点
`summary-infograph-hub` 四象限全景知识图谱与四张带走卡片两拍收束。
