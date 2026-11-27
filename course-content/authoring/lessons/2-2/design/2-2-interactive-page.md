# 2-2 时域响应基础：从响应曲线到动态性能指标（Classroom 2.0 互动演播设计）

> 课次版本：`contract_version: 2`｜总幕数：13 幕（适配 90 分钟课堂）｜计算内核：100% Rust/WASM `control-stage-lab`（零 TS 手算）

## 教学主线与双层内容架构

- **主舞台（16:9 零内部滚动）**：从三艘船同受阶跃指令的响应竞赛切入，沿「典型输入 → 一阶 63.2% 锚点 → 二阶四阻尼连续谱与可直拖 s 平面极点 → 四大时域指标图上热区 → Manim 风格公式推导剧场 → 例题一正向验证 → 例题二全班可行域散点 POE 整定挑战 → 快稳矛盾权衡 → 1 幕 MATLAB 聚光灯阻尼比扫描 → 后测与信息图收束」完整演绎。
- **深读讲义抽屉（`handout_drawer`）**：保留完整拉普拉斯反变换、四大指标完整解析推导、符号词典与附录完整 MATLAB 脚本。
- **教师私密讲稿（`speaker_notes`）**：仅教师副屏控制台可见，严格服务端裁剪不向学生泄露。

## step-01｜情景导入：同样稳定，为何有的船慢如蜗牛、有的猛烈震荡？
- **BOPPPS**：Bridge-in + Objectives｜**版式**：`hero-media-bridge`｜**节拍**：3 拍
- **主舞台**：左侧播放 `2-2-intro-video.mp4`（可切 `2-2-ship-01-three-case-time-response-gallery.png`），右侧逐拍浮现核心追问与 3 条学习目标。

## step-02｜课前直觉投票：船舶改向任务中，哪类响应曲线最符合工程需求？
- **BOPPPS**：Pre-assessment｜**版式**：`live-poll-arena`｜**节拍**：2 拍
- **主舞台**：对比缓慢过阻尼、适度欠阻尼、剧烈震荡与等幅振荡四类曲线，防剧透投票后投屏分布。

## step-03｜为什么工程上偏爱用「单位阶跃」给系统做体检？
- **BOPPPS**：Participatory｜**版式**：`split-visual-explain`｜**节拍**：3 拍
- **主舞台**：左侧呈现典型输入对照图 `2-2-td-01-time-domain-input-response-overview.svg`，右侧逐拍解析阶跃、斜坡、脉冲与正弦输入的工程含义。

## step-04｜一阶惯性系统：锁定 $t=T$ 处的 63.2% 黄金锚点
- **BOPPPS**：Participatory｜**版式**：`compute-lab-stage`｜**节拍**：3 拍
- **主舞台**：Rust/WASM 驱动 `first_order_anchor` 画布，实时拖动增益 $K$ 与时间常数 $T$，直观验证 $t=T$ 时恒达终值的 63.2%，并观察 $t_r\approx 2.2T$、$t_s\approx 4T$ 的线性尺度规律。

## step-05｜二阶系统连续谱：直接拖拽 s 平面极点，看穿四种阻尼态
- **BOPPPS**：Participatory｜**版式**：`compute-lab-stage`｜**节拍**：4 拍
- **主舞台**：Rust/WASM 驱动 `second_order_spectrum` 双联画布，**直接拖拽左侧 s 平面共轭极点**，实时改变 $(\zeta,\omega_n)$ 并同步观看右侧阶跃曲线描边、衰减包络线与 $\pm 2\%$ 误差带变化。

## step-06｜四大时域指标图上定位：亲手点出 $t_r, t_p, M_p, t_s$ 的几何位置
- **BOPPPS**：Participatory｜**版式**：`compute-lab-stage`｜**节拍**：3 拍
- **主舞台**：Rust/WASM `curve_hotspot_quiz` 图上热区互动，学生在标准欠阻尼曲线上直接点击目标性能指标位置并提交，教师屏叠加全班热力图圆圈并一键揭晓精确标尺。

## step-07｜Manim 风格公式剧场：从极点位置 $(\sigma,\omega_d)$ 推导出四大指标
- **BOPPPS**：Participatory｜**版式**：`formula-assembly-theater`｜**节拍**：4 拍
- **主舞台**：Token 级公式组装动态演绎：$s_{1,2}=-\zeta\omega_n\pm j\omega_n\sqrt{1-\zeta^2} \to t_p=\frac{\pi}{\omega_d} \to M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}} \to t_s\approx\frac{4}{\zeta\omega_n}$。

## step-08｜例题一正向实战：已知 $G(s)=\frac{16}{s^2+4s+16}$，先算指标再用画布验证
- **BOPPPS**：Participatory｜**版式**：`split-visual-explain`｜**节拍**：4 拍
- **主舞台**：左侧 `second_order_spectrum` 预置 $\omega_n=4,\zeta=0.5$ 实时波形，右侧逐拍核对「读出 $(\omega_n,\zeta)\to$ 算 $\omega_d=3.464\to$ 核对 $t_p=0.91\text{ s}, M_p=16.3\%, t_s=2.0\text{ s}$」。

## step-09｜例题二可行域 POE 挑战：把极点拖进 $M_p\le 16.3\%$ 且 $t_s\le 2\text{ s}$ 绿色楔形区
- **BOPPPS**：Participatory｜**版式**：`compute-lab-stage`｜**节拍**：3 拍
- **主舞台**：Rust/WASM `feasible_region_challenge` 实时渲染 s 平面可行域楔形区（$\zeta\ge 0.5, \sigma\ge 2.0$），学生拖动极点找到可行参数并提交，教师屏实时叠加全班绿/红散点云！

## step-10｜快与稳的永恒权衡：为什么不能无限减小 $\zeta$ 或只增大 $\omega_n$？
- **BOPPPS**：Participatory｜**版式**：`dual-compare-stage`｜**节拍**：3 拍
- **主舞台**：左右并列对比「高阻尼稳健策略 ($\zeta\in[0.7,1.0]$)」与「低阻尼激进策略 ($\zeta<0.3$)」在上升时间、超调量、执行器饱和与能量消耗上的权衡。

## step-11｜聚光灯代码演进：8 行 MATLAB 扫出二阶系统阻尼比族曲线
- **BOPPPS**：Participatory｜**版式**：`code-walkthrough-stage`｜**节拍**：3 拍
- **主舞台**：左侧 8 行聚光灯 MATLAB 脚本（构建传函、`step`、`stepinfo`），逐拍高亮并与右侧 Rust/WASM 实时二阶波形同步联动。

## step-12｜当堂检测：指标变化反向诊断极点移动方向
- **BOPPPS**：Post-assessment｜**版式**：`live-poll-arena`｜**节拍**：2 拍
- **主舞台**：当堂高辨识度单选，检验学生是否真正打通「时域指标 ↔ $(\zeta,\omega_n)$ ↔ s 平面极点几何区域」。

## step-13｜全课收束：时域响应一图总览与下讲预告
- **BOPPPS**：Summary｜**版式**：`summary-infograph-hub`｜**节拍**：3 拍
- **主舞台**：左侧呈现高清知识信息图 `2-2-info.png`，右侧逐拍总结 4 条核心规律并衔接下一讲《2-3 频域响应与 Bode 图入门》。
