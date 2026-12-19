# 4-4 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`4-4`（`unit-4-4-fixed-structure-optimization-modeling`）
- **标题**：`4-4 经典控制器设计与整定：串联网络、根轨迹配置、实用 PID 与选型矩阵`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、23 模块、7 道合约题 + 1 道讲义自测）
- **已批准插图 SHA-256（未改动）**：
  - `4-4-fig-01-root-locus-pid-and-zn.webp`: `a74a18c6f7b0a1346996c720799f750bc4114391513578c1d7b909c4eecf9459`
  - `4-4-fig-01-root-locus-pid-and-zn.pdf`: `e00d4889edd6cda8a05a3f42e82dc971c1ae0065ffe3c3c4a867a7cf82106fac`
  - `4-4-fig-02-bode-series-and-notch.webp`: `af45f408f5758c9ae13939846cc718e5fa05b56d834e42e2c702151375593be7`
  - `4-4-fig-02-bode-series-and-notch.pdf`（`processed/`）: `9f292415daf0ababb11f81ee9a1e2880964779c719deb7b0b55db2dcd8903593`
  - `4-4-fig-02-bode-series-and-notch.pdf`（`published/`）: `631443f9b959bd9d69ddd72eb66784167389cfcebb15fdff1d4edaec599b2225`

## 十三幕结构总表

| 幕次 | 阶段 | 时长 | 舞台模板 | `page_type` | 模块数 | 知识卡首绑 | 核心内容 |
| --- | --- | ---: | --- | --- | ---: | --- | --- |
| `step-01` | B | `300s` | `hero-media-bridge` | `theory` | 2 | — | 承接 `4-3`，抛出无精确逆模型下的串联校正与 PID 选型问题 |
| `step-02` | O | `240s` | `split-visual-explain` | `theory` | 2 | — | 四步学习路线图与学习目标 |
| `step-03` | P1 | `360s` | `live-poll-arena` | `quiz` | 1 | — | 前测 3 题（`pre-1..3`，中立提示防剧透） |
| `step-04` | P2 | `420s` | `formula-assembly-theater` | `theory` | 2 | `KP-165/166/167` | 三大串联校正网络传函 3 拍逐行装配（不剧透 `step-06`） |
| `step-05` | P2 | `540s` | `split-visual-explain` | `theory` | 2 | `KP-158/159/172/173/160` | 根轨迹角亏平分线、滞后偶极子与 `4-4-fig-01` 总览 |
| `step-06` | P2 | `360s` | `live-poll-arena` | `quiz` | 1 | — | 课堂快投：偶极子提精 vs 纯拉高 10 倍增益 |
| `step-07` | P2 | `600s` | `dual-compare-stage` | `theory` | 2 | `KP-161/162/163/164` | 实用 PID 防护与四大经典整定对照 |
| `step-08` | P2 | `600s` | `compute-lab-stage` | `practice` | 2 | — | `bode_nyquist_lab`：`G0=10/[s(0.5s+1)]`，4 拍 `k=0.35/0.55/1.00/1.80` |
| `step-09` | P2 | `540s` | `split-visual-explain` | `theory` | 2 | `KP-169/170/168/171` | Bode 超前/滞后/陷波失配/滞后-超前与 `4-4-fig-02` |
| `step-10` | P2 | `360s` | `dual-compare-stage` | `theory` | 2 | `KP-174` | 四类工程场景选型决策矩阵与代价声明 |
| `step-11` | P2 | `360s` | `code-walkthrough-stage` | `practice` | 2 | — | 10 行 Octave 独立复算脚本（3 拍高亮） |
| `step-12` | P3 | `420s` | `live-poll-arena` | `quiz` | 1 | — | 后测 3 题（`post-1..3`，防剧透） |
| `step-13` | S | `300s` | `summary-infograph-hub` | `theory` | 2 | `KP-174/171/163/172` | 核心收束（中心圆「串联整定」）与 `4-5` 预告 |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、三大经典串联校正网络及其频段作用机理` | 概念+公式 | 超前/滞后/滞后-超前传函、转折排序与噪声/拖尾代价 | `step-04` | `formula-assembly-theater` | 3 拍逐行装配公式高亮 | 表 4-4-1 | 无剧透且 `formula_line_ids` 完整 |
| `## 二、PI 提型、根轨迹串联配置、PID 零极点协同与实用结构` | 方法+图像 | PI/PD/PID、角亏平分线法、近原点偶极子与微分先行 | `step-05` | `split-visual-explain` | 三拍聚焦子图 (a)(b)(c) | `4-4-fig-01` | 数值与 Octave CSV 严格一致 |
| `## 三、PID 四大经典整定方法` | 方法对比 | Z-N1/Z-N2 经验初值与频域解析/根轨迹 PID | `step-07` | `dual-compare-stage` | 双栏对照经验与解析 | 表 4-4-2 | 手算示范 2/3 关键方程齐备 |
| `## 四、Bode 图串联校正、陷波器与工程选型决策矩阵` | 方法+图像 | Bode 超前/滞后/例 6-6 及陷波漂移失稳界 | `step-09` | `split-visual-explain` | 三拍聚焦子图 (a)(b)(c) | `4-4-fig-02` | 仅挂载 `4-4-fig-02` |
| `### 4.5 经典控制器选型决策矩阵` | 决策矩阵 | 四类工程场景 A/B/C/D 选型与物理代价 | `step-10` | `dual-compare-stage` | 双栏对照单矛盾与复合场景 | 表 4-4-3 | 必报代价透明交代 |
| `## 附录：GNU Octave 独立复算参考脚本` | 代码复算 | 10 行脚本复算 `Kv_d/wc69/r_1125/Kg` | `step-11` | `code-walkthrough-stage` | 3 拍代码行高亮 | `lab4_4_classical_design.m` | Octave 实跑 EXIT 0 |

## step-01｜经典控制器破局
### 静态承载内容
承接 `4-3` 架构选型，抛出无精确逆模型下的串联设计问题链。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮。

## step-02｜学习目标与课堂路线图
### 静态承载内容
4 条学习目标与三项手算示范分工。
### 互动升级点
原生四阶段 `roadmap` 图与两根工程纪律支柱。

## step-03｜随堂前测（3 题）
### 静态承载内容
3 道前置诊断单选题。
### 互动升级点
匿名三题诊断，节拍提示与抽屉均中立防剧透。

## step-04｜三大串联校正网络
### 静态承载内容
超前、滞后与滞后-超前标准化传函及物理代价。
### 互动升级点
3 拍逐行装配公式剧场，绑定 `KP-165/166/167`。

## step-05｜根轨迹配置与实用 PID
### 静态承载内容
PI/PD/PID、角亏平分线法、近原点偶极子与微分先行。
### 互动升级点
仅挂载 `4-4-fig-01` 三拍精读，绑定 `KP-158/159/172/173/160`。

## step-06｜课堂快投：偶极子 vs 10x 增益
### 静态承载内容
对比两种提精路径对阻尼比的影响。
### 互动升级点
匿名投票防剧透锁定与闭票讲评。

## step-07｜PID 四大经典整定
### 静态承载内容
Z-N1/Z-N2 与频域解析/根轨迹 PID 参数对照。
### 互动升级点
双栏对比经验热启动与解析整定，绑定 `KP-161/162/163/164`。

## step-08｜纯比例扩带宽实时实验
### 静态承载内容
`G0=10k/[s(0.5s+1)]` 四组增益工况表。
### 互动升级点
`bode_nyquist_lab` 4 拍 `k=0.35/0.55/1.00/1.80` 实时验证。

## step-09｜Bode 串联校正与陷波器
### 静态承载内容
Bode 超前/滞后/胡寿松例 6-6 与陷波漂移失稳界。
### 互动升级点
仅挂载 `4-4-fig-02` 三拍精读，绑定 `KP-169/170/168/171`。

## step-10｜经典控制器选型决策矩阵
### 静态承载内容
表 4-4-3 四类工程场景与物理代价。
### 互动升级点
双栏对照单矛盾与复合场景，绑定 `KP-174`。

## step-11｜GNU Octave 复算工作坊
### 静态承载内容
10 行独立复算脚本与终端输出。
### 互动升级点
代码三拍行高亮，Octave 实跑 EXIT 0。

## step-12｜随堂后测（3 题）
### 静态承载内容
3 道新工况单选题。
### 互动升级点
匿名三题防剧透锁定与闭票讲评。

## step-13｜单元总结与 4-5 衔接
### 静态承载内容
四大支柱收束与 `4-5` 硬约束参数优化衔接。
### 互动升级点
四象限原生矢量总结图（中心圆「串联整定」）。

## 约束核验
- `delivery_mode` 全 13 幕为 `hidden_page_context`，`page_type`/`tools` 与 TS 严格一致。
- `step-05` 仅挂载 `4-4-fig-01`；`step-09` 仅挂载 `4-4-fig-02`；`step-08` 严格 4 拍落入 `.slice(0,4)`。
- 13 张历史 PNG 与 4 项旧音视频已在 `media/processed/4-4-media.md` 隔离。
