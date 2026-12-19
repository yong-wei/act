# Classroom 2.0 互动页面设计蓝图 | 3-3：闭环零极点效应、主导极点近似与失效反例三步闭环

## 一、全课 13 幕编排与契约映射总览

- 本文件为 `3-3` 课次 Classroom 2.0 互动设计的 2026 版蓝图真源，与 `3-3-interactive-contract.yaml`（`contract_version: 2`，13 幕 `5400s`）、`3-3-handout.md` 及 `KP-075..KP-081` 对齐。

| 幕次 | BOPPPS | 讲义锚点 | 舞台模板 (`stage_layout`) | 教学核心与节拍设计 | 关键交互与媒体模块 |
|---|---|---|---|---|---|
| `step-01` | B 导入 | `### 0.1` | `hero-media-bridge` | 3-2 轨迹到 3-3 二阶安全降阶桥梁问题链（2 拍） | `content.figure`（`pipeline` 3 行） |
| `step-02` | O 目标 | `### 0.2` | `split-visual-explain` | 四阶学习路线图 + 与 3-4/3-8 边界分工（2 拍） | `content.figure`（`roadmap`） |
| `step-03` | P1 前测 | `### 0.3` | `live-poll-arena` | 2-3 二阶指标 + 3-2 闭环零点基线唤醒（2 拍 2 题） | `quiz_group`（`card-pre-3-3-1..2`） |
| `step-04` | P2 推导 | `### 1.2` | `formula-assembly-theater` | 时域指标向 s 平面可行域三边界映射公式（3 拍高亮） | `content.formula`（`eq-1..3`） |
| `step-05` | P2 讲授 | `### 1.1` | `split-visual-explain` | 附加负实极点低通平滑迟滞与 s 平面可行域图谱（3 拍） | `3-3-fig-01-zero-pole-effects-and-region.webp` |
| `step-06` | P2 快检 | `### 1.3` | `live-poll-arena` | 随堂快检 1：s 平面靶区约束与附加负实极点判断 | `single_choice`（`card-qk1-3-3-1`） |
| `step-07` | P2 讲授 | `## 二` | `split-visual-explain` | 左半超调放大、右半逆响应与偶极子留数红线（3 拍） | `3-3-fig-01-zero-pole-effects-and-region.webp` |
| `step-08` | P2 实验 | `### 2.4` | `compute-lab-stage` | `pole_zero_explorer` 4 预设 `(z, ζ)` 动态演化（4 拍） | `pole_zero_explorer`（`hideMargins: true`） |
| `step-09` | P2 对比 | `### 3.1` | `dual-compare-stage` | 四阶标杆尾一保静增益降阶 vs 首一误删对比（3 拍） | `3-3-fig-02-dominant-three-step-counterexamples.webp` |
| `step-10` | P2 剖析 | `<!-- step-sync: step-10 -->` | `split-visual-explain` | 三大失效反例边界剖析（3 拍对照） | `3-3-fig-02-dominant-three-step-counterexamples.webp` |
| `step-11` | P2 演练 | `### 3.3` | `code-walkthrough-stage` | 11 行 MATLAB 与 Octave 双兼容三步校核脚本（3 拍） | `content.rich`（11 行代码 3 拍） |
| `step-12` | P3 后测 | `### 3.4` | `live-poll-arena` | 3 题综合验收：零点/偶极子、尾一保增益、三大反例 | `quiz_group`（`card-post-3-3-1..3`） |
| `step-13` | S 总结 | `## 本讲核心知识清单` | `summary-infograph-hub` | 四象限知识图谱收束与 3-4 / 3-8 衔接预告（2 拍） | `content.figure`（`infograph` 4 象限） |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 课程引入与核心问题` | 场景问题链 | 从 3-2 全部闭环零极点走向高阶二阶等效降阶三步闭环 | `step-01` | `hero-media-bridge` | 原生三行流程卡聚焦 | `pipeline` 原生图 | 无后修术语 |
| `### 0.2 课堂学习目标与衔接边界` | 目标与分工 | 靶区映射、零极点效应、尾一降阶、三大反例及 3-4/3-8 边界 | `step-02` | `split-visual-explain` | 四阶段路线与目标列表 | `roadmap` 原生图 | 对齐大纲 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 2-3 二阶指标估算与 3-2 闭环零点不变性基线唤醒 | `step-03` | `live-poll-arena` | 匿名双题单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `### 1.2 时域指标向 s 平面极点可行域映射` | 公式推导 | $\beta\le\arccos\zeta_{\min}$、$\mathrm{Re}\le -3.5/t_{\max}$、$|\mathrm{Im}|\ge\pi/t_{p,\max}$ | `step-04` | `formula-assembly-theater` | 3 行 Token 公式剧场三拍激活 | `content.formula` | KaTeX 无重叠 |
| `### 1.1 附加闭环负实极点的响应迟滞效应` | 核心概念与图谱 | 附加 $-p$ 低通迟滞（$p=2, 5$）及快衰减不等价于小留数 | `step-05` | `split-visual-explain` | 结合图 3-3-1(a)(b) 三拍讲解 | `3-3-fig-01-zero-pole-effects-and-region.webp` | 数值对齐 Octave |
| `### 1.3 随堂快检核查要点（不含题解提示）` | 随堂快检 | s 平面靶区不等式计算与附加负实极点影响方向 | `step-06` | `live-poll-arena` | 匿名快检单选防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 二、左右半闭环零点效应与偶极子留数相消机理` | 核心概念与表 | 左半零点 $+1/z\dot c_0$、右半零点 $-1/z\dot c_0$ 与偶极子两条红线 | `step-07` | `split-visual-explain` | 结合图 3-3-1(a) 与表 3-3-1 三拍解析 | `3-3-fig-01-zero-pole-effects-and-region.webp` | `R_{-pd}` 准确 |
| `### 2.4 闭环零点与阻尼交互实验追踪` | 交互实验 | 4 组 `(z, ζ)` 预设驱动 `pole_zero_explorer` 实时曲线与指标 | `step-08` | `compute-lab-stage` | `z, ζ` 双滑块联动四拍预设 | `pole_zero_explorer` (`hideMargins`) | 遥测 `[z, zeta]` |
| `## 三、高阶主导极点降阶三步闭环与三大失效反例` | 标杆对比与反例 | 四阶标杆尾一保静增益降阶（1.000 vs 0.500 错删）及 $5\times$ 筛查 | `step-09` | `dual-compare-stage` | 双栏对比流程 + 图 3-3-2(a) | `3-3-fig-02-dominant-three-step-counterexamples.webp` | 对齐 `20.79% vs 20.54%` |
| `### 3.2 四阶标杆算例：“预测 $\to$ 校核 $\to$ 边界对照”三步闭环` | 反例边界 | 反例 1 近主导零点 `10.99%`、反例 2 $5\times$ 大留数 `-0.871`、反例 3 $1.8\times$ | `step-10` | `split-visual-explain` | 结合图 3-3-2(b)–(d) 三拍解剖 | `3-3-fig-02-dominant-three-step-counterexamples.webp` | 三反例数值一致 |
| `### 3.3 软件实操预览（MATLAB 与 GNU Octave 双兼容互校）` | 双兼容脚本互验 | 11 行脚本验证四阶标杆与反例 2 超调 `73.04% vs 20.50%` | `step-11` | `code-walkthrough-stage` | 11 行代码三拍逐段高亮 | `content.rich`（3 拍高亮） | Octave exit=0 |
| `### 3.4 后测综合验收作答须知（不含题解提示）` | 随堂后测 | 零点/偶极子红线、尾一保静增益、三大反例 3 题依次检验 | `step-12` | `live-poll-arena` | 3 节拍自动切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本讲核心知识清单` | 总结与预告 | 四象限知识图谱收束及 3-4 / 3-8 衔接预告 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 条带走卡片 | `infograph` 原生图 | 术语洁净 |

## step-01｜场景导入：高阶零极点共存与二阶安全降阶桥梁
### 静态承载内容
承接 3-2 根轨迹全部闭环极点与固定零点视图，提出“多极点、多零点下何时可用 2-3 二阶公式、何时会把方向算反”的工程主线问题。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，建立效应分解、靶区映射与三步闭环全局地图。

## step-02｜学习目标与能力边界
### 静态承载内容
明确靶区映射、零极点重塑与偶极子红线、尾一保静增益降阶闭环、三大反例四项目标，划清与 3-4（开环校正）及 3-8（综合实战）边界。
### 互动升级点
原生 `roadmap` 分组路线图两拍高亮四项能力目标与两条原则支柱。

## step-03｜先修基线唤醒（P1 前测）
### 静态承载内容
两道匿名单选激活 2-3 标准欠阻尼二阶峰值/调节时间估算式与 3-2 非单位负反馈闭环零点构成。
### 互动升级点
`live-poll-arena` 双拍切题匿名作答，讲义随栏与抽屉锁定单一中性提示节（零剧透）。

## step-04｜时域指标向复 s 平面可行靶区几何映射
### 静态承载内容
三行动态公式分别导出超调上限阻尼锥角 $\beta\le\arccos\zeta_{\min}$、调节时间左界 $\mathrm{Re}(s)\le -3.5/t_{\max}$ 及峰值时间外侧水平带 $|\mathrm{Im}(s)|\ge \pi/t_{p,\max}$。
### 互动升级点
`formula-assembly-theater` 三拍逐行高亮激活，对比 2% 与 5% 误差带及不等号方向。

## step-05｜附加负实极点低通迟滞与可行靶区图谱
### 静态承载内容
结合图 3-3-1(a)(b) 解析附加实极点 $-p$ 低通脉冲核滤波效应（$p=2$ 降超调延慢，$p=5$ 贴近基准）与“快衰减不等价于小留数”警觉。
### 互动升级点
结合 `3-3-fig-01-zero-pole-effects-and-region.webp` 三拍梳理低通平滑曲线与楔形靶区交集。

## step-06｜随堂快检 1：靶区边界计算与实极点效应判断
### 静态承载内容
围绕独立新算例检验可行靶区实部垂线、虚部外侧区与附加负实极点低通效果的准确理解。
### 互动升级点
`live-poll-arena` 匿名四选一随堂快检，讲义锁定单一中性节，提交后等待教师揭晓。

## step-07｜左右半闭环零点效应与偶极子两条硬红线
### 静态承载内容
由 $c(t)=c_0(t)\pm \frac{1}{z}\dot c_0(t)$ 讲清左半放大超调、右半导致逆响应下冲与偶极子留数式 $R_{-p_d}=-\frac{\delta}{z_d}\Phi_0(-p_d)$，明确右半与极近原点两条红线。
### 互动升级点
结合 `3-3-fig-01-zero-pole-effects-and-region.webp` 三拍剖析典型零点阶跃族与偶极子红线。

## step-08｜闭环零点与阻尼实时实验台
### 静态承载内容
依托 `control-stage-lab` 闭环零极点实时实验台固定 $\omega_n=2.0\,\text{rad/s}$，联动调控左半零点 $z\in[0.6,10.0]$ 与阻尼比 $\zeta\in[0.15,1.40]$，实测 $(10,0.50)\to(3,0.50)\to(1.4,0.50)\to(1.4,0.85)$ 动态切换。
### 互动升级点
`pole_zero_explorer`（`hideMargins: true`）四拍预设联动 `[z, zeta]` 遥测，量化近零点前冲与高阻尼抑振协调。

## step-09｜深度对比：尾一保静增益降阶闭环 vs 首一直接硬删陷阱
### 静态承载内容
围绕四阶标杆 $\Phi_{\mathrm{bm}}(s)$ 对比规范尾一保直流增益（$1.000$，预测 $20.79\%$ vs 实测 $20.54\%$）与首一硬删因子导致终值跌至 $0.500$ 的 $50\%$ 谬误。
### 互动升级点
`dual-compare-stage` 双栏对照三拍联动 `3-3-fig-02-dominant-three-step-counterexamples.webp`。

## step-10｜三大典型失效反例边界剖析
### 静态承载内容
结合图 3-3-2(b)–(d) 解剖近主导极点闭环零点（$10.99\%$）、满足 $5\times$ 实部距离但高振大留数（$R_{-5}=-0.871$ 令超调从 $73.04\%$ 跌为 $20.50\%$）及 $1.8\times$ 时间尺度未分离（$5.67\%$）三大陷阱。
### 互动升级点
`split-visual-explain` 三拍聚焦三类实测反例数据与复平面全距离物理本质。

## step-11｜软件实操预览：MATLAB 与 GNU Octave 双兼容三步校核脚本
### 静态承载内容
展示 11 行双兼容脚本同步输出四阶标杆峰值与双静增益（Full=`1.2054` vs Pred=`1.2079`，静增益均为 `1.00`）与反例 2 超调（Pred=`73.04%` vs Full=`20.50%`）。
### 互动升级点
`code-walkthrough-stage` 三拍高亮条件加载 `control` 包、尾一模型验证与反例 2 复现。

## step-12｜后测综合验收：零点红线、保增益降阶与失效反例识别
### 静态承载内容
三道随堂后测分别验收左右零点及偶极子红线、尾一保静增益等效降阶计算、三大失效反例物理归因。
### 互动升级点
`live-poll-arena` 三节拍自动切题、严格防剧透锁定与全组错因分布统计。

## step-13｜本讲总结与 3-4 / 3-8 衔接预告
### 静态承载内容
汇总极点平滑与靶区、左右零点与偶极子红线、尾一保静增益降阶闭环与三大反例边界，预告下一讲 3-4 开环添加校正零极点调轨及 3-8 实操。
### 互动升级点
`summary-infograph-hub` 四象限全景知识图谱与四张带走清单卡片两拍收束。
