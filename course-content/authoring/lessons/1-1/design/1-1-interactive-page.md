# 1-1 看见控制全貌：从反馈思想到控制全景（Classroom 2.0 互动演播设计）

> 课次版本：`contract_version: 2`｜总幕数：13 幕（适配 90 分钟课堂）｜主线载体：同一艘航向自驾船的八个控制问题

## 教学主线与双层内容架构

- **主舞台（16:9 零内部滚动）**：用「一条船贯穿整门自动控制原理」，从 3 分钟情景短片切入，按「建模 → 时域 → 根轨迹 → 频域 → 闭环反馈公式组装 → 校正权衡 → 2 幕精简 MATLAB 聚光灯代码演进 → 全课地图与后测」推进。
- **深读讲义抽屉（`handout_drawer`）**：承载《一条船，八个问题》完整讲义推导、符号词典与完整可运行 MATLAB 脚本。
- **教师私密讲稿（`speaker_notes`）**：仅教师副屏控制台可见，提供逐幕讲授节奏、板书提示与高频误区预警。

## step-01｜情景导入：一艘船如何穿过自动控制原理整门课？
- **BOPPPS**：Bridge-in + Objectives｜**版式**：`hero-media-bridge`｜**节拍**：3 拍
- **主舞台**：左侧播放 `1-1-intro-video.mp4`（可一键切至 `1-1-cover-comic.png`），右侧依次浮现核心悬念「风浪不断变化时，如何让船持续对准目标航向？」与 3 条本讲学习目标。

## step-02｜课前直觉投票：遭遇侧风偏航时，哪种纠偏逻辑最像自动控制？
- **BOPPPS**：Pre-assessment｜**版式**：`live-poll-arena`｜**节拍**：2 拍
- **主舞台**：4 选 1 轻量化直觉预测投票（按定时死打舵 vs 看误差实时打舵 vs 仅靠船员手扶 vs 增大船体惯性），防剧透提交后教师一键投屏匿名分布。

## step-03｜问题一与二：如何把一条真实的船写成传递函数？
- **BOPPPS**：Participatory｜**版式**：`split-visual-explain`｜**节拍**：3 拍
- **主舞台**：左侧展示船舶动力学框图 `1-1-open-loop-block.png`，右侧逐拍浮现「舵角输入 → 偏航角速度 → 航向积分」三步建模直觉与 Nomoto 传递函数 $G_p(s)=\frac{1}{s(1.2s+1)}$。

## step-04｜问题三：开环 vs 闭环——负反馈究竟改变了什么？
- **BOPPPS**：Participatory｜**版式**：`diagram-topology-stage`｜**节拍**：3 拍
- **主舞台**：动态光脉冲闭环控制拓扑图，依次点亮前向舵机通道、罗经负反馈回路与比较点 $\Sigma$，直观揭示「用误差驱动控制」的本质。

## step-05｜核心公式剧场：从开环传函 $G(s)$ 到闭环传函 $\Phi(s)$
- **BOPPPS**：Participatory｜**版式**：`formula-assembly-theater`｜**节拍**：4 拍
- **主舞台**：Manim 风格 KaTeX Token 级公式组装，从 $E(s)=R(s)-C(s)$ 推导到 $\Phi(s)=\frac{G(s)}{1+G(s)}$，高亮相加/消去项与闭环特征方程 $1+G(s)=0$。

## step-06｜问题四与五：为什么单靠调大增益 $K$ 不能一劳永逸？
- **BOPPPS**：Participatory｜**版式**：`compute-lab-stage`｜**节拍**：3 拍
- **主舞台**：Rust/WASM 驱动 `three_domain_ship` 三域联动画布（s 平面根轨迹 + 时域航向阶跃曲线 + Bode 幅频特性），拖动比例增益 $K$ 同步观察快速性提升与超调/相角裕度下降。

## step-07｜POE 预测投票：当增益 $K$ 翻倍时，闭环极点与相角裕度怎么变？
- **BOPPPS**：Participatory｜**版式**：`live-poll-arena`｜**节拍**：2 拍
- **主舞台**：结合上一幕三域观察进行 4 选 1 因果预测，强化「时域超调 ↔ s 平面极点倾角 ↔ 频域相角裕度」的三域统一观。

## step-08｜问题六与七：比例控制 vs 超前校正——工程设计的权衡艺术
- **BOPPPS**：Participatory｜**版式**：`dual-compare-stage`｜**节拍**：3 拍
- **主舞台**：左右对照纯比例增益方案与加入超前/微分阻尼方案的响应速度、超调与抗高频噪声边界，收束为工程折中结论。

## step-09｜聚光灯代码演进（一）：用 6 行 MATLAB 建立并观察开环/闭环船舶
- **BOPPPS**：Participatory｜**版式**：`code-walkthrough-stage`｜**节拍**：3 拍
- **主舞台**：左侧 6 行精简 MATLAB 代码（`tf` / `feedback` / `step`），逐拍聚光灯高亮并同步驱动右侧 Rust 实时航向阶跃曲线。

## step-10｜聚光灯代码演进（二）：用 6 行 MATLAB 打通根轨迹与 Bode 频域诊断
- **BOPPPS**：Participatory｜**版式**：`code-walkthrough-stage`｜**节拍**：3 拍
- **主舞台**：左侧 6 行 MATLAB（`rlocus` / `bode` / `margin` / `isstable`），逐拍高亮并联动右侧三域画布参数变化。

## step-11｜全课全景地图：五个模块如何拼成完整的自动控制原理？
- **BOPPPS**：Participatory｜**版式**：`split-visual-explain`｜**节拍**：3 拍
- **主舞台**：左侧呈现校正对比图 `1-1-example-correction-triptych.png`，右侧逐拍展开「建模 → 时域 → 根轨迹 → 频域 → 校正与现代控制」整门课路线图。

## step-12｜当堂检测：用三域视角诊断一条航向控制回路
- **BOPPPS**：Post-assessment｜**版式**：`live-poll-arena`｜**节拍**：2 拍
- **主舞台**：紧扣本讲核心概念的当堂诊断单选，检验学生是否建立「负反馈闭环 + 三域等价视角」。

## step-13｜全课收束：一图带走控制全景与下讲预告
- **BOPPPS**：Summary｜**版式**：`summary-infograph-hub`｜**节拍**：3 拍
- **主舞台**：左侧呈现高清知识信息图 `1-1-info.png`，右侧逐拍浮现 4 条核心带走清单与下一讲《1-2 从物理对象到数学模型》预告。
