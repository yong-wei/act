# 4-5 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`4-5`（`unit-4-5-constraint-aware-parameter-optimization`）
- **标题**：`4-5 鲁棒控制基石与工程虚实校核：不确定性建模、卡里托诺夫定理、内模整定与 QFT 模板`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、23 模块、7 道合约题 + 1 道讲义自测）
- **已批准插图 SHA-256（未改动）**：
  - `4-5-fig-01-uncertainty-and-kharitonov.webp`: `0098589b74e04d5b67b18aa0c4b3e89dd308b0c6f1653c2664460f2a2e367d2c`
  - `4-5-fig-01-uncertainty-and-kharitonov.pdf`: `fb5cdf988f1ac4223da1d56accfe27fecd2dc7ba4863d69687bf6b94710e56ce`
  - `4-5-fig-02-small-gain-and-qft-templates.webp`: `de0d31909c15657bc213442d7dc821c26c0313902e42bee6ac01683dbe774ae1`
  - `4-5-fig-02-small-gain-and-qft-templates.pdf`（`processed/`）: `502a3687acc675709222a6267e69df0b2e7714f9cf24da3d7db4c4bd9a827638`
  - `4-5-fig-02-small-gain-and-qft-templates.pdf`（`published/`）: `efc560520dcf479f7135da225074725aabaad8a11411aa81e081e43e479e7b45`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、不确定性建模与区间多项式卡里托诺夫稳定定理` | 概念+公式 | 乘性包络 `Wm`、卡里托诺夫 `K1..K4` 与 `K3` 失稳 | `step-05` | `split-visual-explain` | 三拍精读子图 (a)(b)(c) | `4-5-fig-01` | 仅挂载 `4-5-fig-01` |
| `## 二、内模控制（IMC）原理与单参数 $\lambda$ 鲁棒 PID 整定` | 方法对照 | IMC 并联残差与 `λ=0.25/0.50/1.00` PID 参数 | `step-07` | `dual-compare-stage` | 双栏对比原理与整定表 | 表 4-5-2 | 标明输入端慢极点 `-0.5` |
| `## 三、小增益鲁棒稳定判据与 QFT 不确定模板思想` | 判据+图像 | 小增益范数、QFT 模板频点间越界与 `CB+F` | `step-09` | `split-visual-explain` | 三拍精读子图 (a)(b)(c) | `4-5-fig-02` | 仅挂载 `4-5-fig-02` |
| `## 四、双实体（船舶/Car Lab）工程校核与虚实残差归因` | 工程校核 | 邮轮/驱逐舰/Car Lab 验证偏差与虚实残差 | `step-10` | `dual-compare-stage` | 双栏对照模型偏差与实测残差 | 表 4-5-3 | 严禁冒充实测曲线 |
| `## 附录：GNU Octave 独立复算参考脚本` | 代码复算 | 10 行脚本复算 `sup/rK3/wt25/MsA/MsB` | `step-11` | `code-walkthrough-stage` | 3 拍代码行高亮 | `lab4_5_robust_benchmark.m` | Octave 实跑 EXIT 0 |

## step-01｜名义模型失灵与鲁棒防线
### 静态承载内容
从桌面名义模型与真船/实车残差的冲突引入鲁棒主线。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮。

## step-02｜学习目标与课堂路线图
### 静态承载内容
4 条学习目标与三大实体残差归因边界。
### 互动升级点
原生四阶段 `roadmap` 图与两根纪律支柱。

## step-03｜随堂前测（3 题）
### 静态承载内容
3 道前置诊断单选题。
### 互动升级点
匿名三题诊断，节拍提示与抽屉均中立防剧透。

## step-04｜三条鲁棒基石方程装配
### 静态承载内容
乘性包络 `Wm`、卡里托诺夫 `K1..K4` 与小增益条件。
### 互动升级点
3 拍逐行高亮公式剧场。

## step-05｜图 4-5-1 乘性包络与卡里托诺夫
### 静态承载内容
`sup=0.9091` 包络与 `K3` 右半平面极点 `+0.0372±j2.0560`。
### 互动升级点
仅挂载 `4-5-fig-01` 三拍精读，绑定 `KP-276/277`。

## step-06｜课堂快投：中心点稳为何不等价全稳
### 静态承载内容
区间多项式顶点失稳辨析题。
### 互动升级点
匿名投票防剧透锁定与闭票讲评。

## step-07｜内模原理与单参数 λ PID
### 静态承载内容
IMC 等效控制器与表 4-5-2 三组 `λ` 参数对照。
### 互动升级点
双栏对比原理与整定，绑定 `KP-279/280`。

## step-08｜QFT 标称对象增益折衷实时实验
### 静态承载内容
`P0=2/[s(s+1)]` 四组增益工况表。
### 互动升级点
`bode_nyquist_lab` 4 拍 `k=0.5/1.0/1.5/2.0` 实时验证。

## step-09｜图 4-5-2 小增益圆盘与 QFT 模板
### 静态承载内容
小增益圆盘、QFT 频点间越界 `Ms=2.3909` 与 `CB+F`。
### 互动升级点
仅挂载 `4-5-fig-02` 三拍精读，绑定 `KP-278/281`。

## step-10｜双实体虚实残差归因
### 静态承载内容
邮轮、驱逐舰与 Car Lab 残差对照（表 4-5-3）。
### 互动升级点
双栏区分模型间验证偏差与仿真—实测虚实残差。

## step-11｜GNU Octave 复算工作坊
### 静态承载内容
10 行核心复算脚本与终端输出。
### 互动升级点
代码三拍行高亮，Octave 实跑 EXIT 0。

## step-12｜随堂后测（3 题）
### 静态承载内容
3 道新工况单选题。
### 互动升级点
匿名三题防剧透锁定与闭票讲评。

## step-13｜单元总结与 4-6 衔接
### 静态承载内容
四大鲁棒支柱收束与 `4-6` 衔接。
### 互动升级点
四象限原生矢量总结图（中心圆「鲁棒基石」）。
