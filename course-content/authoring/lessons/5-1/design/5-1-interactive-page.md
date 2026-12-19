# 5-1 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`5-1`（`unit-5-1-linear-backbone-boundaries`）
- **标题**：`5-1：线性主干的边界：饱和、死区、滞回、切换与模型失配`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、20 模块、7 道客观题 + 1 张 `step-08` `parameter.set` 题卡，`open_browse: "teacher_toggle"`）
- **已批准插图 SHA-256（未改动）**：
  - `5-1-fig-01-nonlinear-taxonomy.webp`: `2bfafcdc0e115f4f0cfd165bdfe6f1d11776734c7a441230287a882c9c362065`
  - `5-1-fig-02-saturation-conditional-loss.webp`: `9e8c4b764287664a529e9709b8e4a9cb3660545f2faa93837655f3f9f3da6225`
  - `5-1-fig-03-windup-vs-antiwindup.webp`: `525dda667b1032f693c3b8f9e52aa7c1b9f709dce8fa0d39771411634ffac1af`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、线性主干何以失效：Car Lab 与船舶实景中的非线性本质` | 实景+概念 | Car Lab ±50°/±12V/PWM 死区与船舶 ±35° 满舵 | `step-01` | `hero-media-bridge` | 三行管线两拍高亮 | 物理硬边界切片 | 中性零剧透 |
| `## 二、五大典型硬非线性特性与工程物理机理` | 公式+图像 | 饱和、死区、齿隙与三类继电开关 | `step-05` | `split-visual-explain` | 三拍精读子图 (a)-(d) | `5-1-fig-01` | 仅挂 `5-1-fig-01` |
| `### 2.5 条件稳定饱和失稳与低速爬行仿真验证` | 仿真图 | 大信号降增益失稳（−55.37）与低速爬行 | `step-07` | `split-visual-explain` | 两拍精读子图 (a)(b) | `5-1-fig-02` | 仅挂 `5-1-fig-02` |
| `## 三、积分饱和（Windup）因果链与双防线抗饱和设计` | 图像+表格 | Windup 85.29% vs Clamping 22.02% vs 回算 `Tt` | `step-09` | `split-visual-explain` | 三拍精读子图 (a)-(c) | `5-1-fig-03` | 仅挂 `5-1-fig-03` |
| `### 3.3 饱和差值回算抗饱和补偿设计` | 双栏对账 | 100s 全时窗 5 组定量对照与纯 PI `Tt>0` | `step-10` | `dual-compare-stage` | 原生 `left/right` 双栏 | 表 5-1-1 | 非空双栏 |
| `## 附录：Octave 核心闭环仿真与数值验证脚本` | 代码复算 | 10 行核心复算脚本与输出 | `step-11` | `code-walkthrough-stage` | 3 拍代码行高亮 | `lab_5_1_boundaries_and_antiwindup.m` | Octave EXIT 0 |

## step-01｜舵机大角度与 Car Lab 物理硬边界导入
### 静态承载内容
两类真实实验对象物理硬边界（中性无剧透）。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮。

## step-02｜学习目标与四阶段课堂路线图
### 静态承载内容
4 条学习目标与四阶段推进路线。
### 互动升级点
原生四阶段 `roadmap` 图。

## step-03｜随堂前测（3 题）
### 静态承载内容
叠加失效与极限环、饱和幅值比、死区静差。
### 互动升级点
匿名三题防剧透。

## step-04｜饱和、死区与双防线抗饱和公式装配
### 静态承载内容
对称饱和、PWM 死区、差值回算积分律。
### 互动升级点
3 拍高亮公式剧场。

## step-05｜图 5-1-1 四类典型硬非线性全景
### 静态承载内容
单值无记忆 vs 双值记忆型硬非线性。
### 互动升级点
仅挂 `5-1-fig-01` 三拍精读。

## step-06｜课堂快投：Clamping 误差反向决策
### 静态承载内容
饱和且误差转负时的停积/放行判断。
### 互动升级点
匿名快投 2 停积 / 2 放行，闭票前零剧透。

## step-07｜图 5-1-2 条件稳定饱和失稳与低速爬行
### 静态承载内容
条件稳定大信号失稳（−55.37）与静摩擦爬行。
### 互动升级点
仅挂 `5-1-fig-02` 两拍精读。

## step-08｜积分对象 G(s)=k/[s(2s+1)] 线性扫频实验
### 静态承载内容
`k=0.5/1.0/2.0/4.0` 线性基线裕度收窄与超调飙升。
### 互动升级点
真实 `bode_nyquist_lab` 4 拍交互 + `allowSubmit: true` + `parameter.set` 快照。

## step-09｜图 5-1-3 积分饱和与双防线对比
### 静态承载内容
Windup 85.29% vs Clamping 22.02% vs 回算 `0.2/0.6/2.0Ti`。
### 互动升级点
仅挂 `5-1-fig-03` 三拍精读。

## step-10｜表 5-1-1 双栏对账
### 静态承载内容
100s 全时窗 5 组定量对照与三条工程防线。
### 互动升级点
原生 `left/right/verdict` 双栏。

## step-11｜GNU Octave 复算工作坊
### 静态承载内容
10 行核心复算脚本与 5 组实跑结果。
### 互动升级点
3 拍代码行高亮。

## step-12｜随堂后测（3 题）
### 静态承载内容
条件稳定降增益失稳、齿隙滞后、纯 PI `Tt>0`。
### 互动升级点
匿名三题防剧透。

## step-13｜单元总结与 5-2 衔接
### 静态承载内容
四象限收束与三条工程铁律，衔接 `5-2` 定量分析入口。
### 互动升级点
原生 `infograph` 四象限。
