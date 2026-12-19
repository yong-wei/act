# 4-2 互动页面设计蓝图（2026 版 Classroom 2.0）

- **课次**：`4-2`（`unit-4-2-controller-selection-first-start`，`BATCH_B` 既有路由）
- **总时长**：`5400` 秒（`13` 幕，`22` 模块）
- **媒体 policy**：`/course-runtime/lessons/4-2/media`（仅挂载已批准成品 `4-2-fig-01` 与 `4-2-fig-02`）

## 13 幕编排总览

| 幕次 | BOPPPS | 讲义锚点 | `stage_layout` | 核心交互 / 视觉 | 挂载模块 |
| --- | :---: | --- | --- | --- | --- |
| `step-01` | B | `### 0.1` | `hero-media-bridge` | 三行管线导入与两个工程追问（2 拍） | `content.figure`（`pipeline`）+ `content.rich` |
| `step-02` | O | `### 0.2` | `split-visual-explain` | 四柱路线图与目标清单（2 拍） | `content.figure`（`roadmap`）+ `content.rich` |
| `step-03` | P1 | `### 0.3` | `live-poll-arena` | 3 题先修诊断（防剧透锁定，3 拍） | `activity.panel`（`pre-1..3`） |
| `step-04` | P2 | `## 一` | `formula-assembly-theater` | 3 行精简公式剧场预览（3 拍，零剧透） | `content.formula` + `content.rich` |
| `step-05` | P2 | `### 1.2` | `split-visual-explain` | 图 4-2-1 三拍精读（水床、夹逼与圆盘） | `content.figure`（`4-2-fig-01`）+ `content.rich` |
| `step-06` | P2 | `### 2.0` | `live-poll-arena` | 1 题观测器反馈减益预测投票（2 拍） | `activity.panel`（`pred-1`） |
| `step-07` | P2 | `## 二` | `dual-compare-stage` | 双栏对比：带宽夹逼 vs `Ms` 兜底界（3 拍） | `content.rich`（双栏对比） |
| `step-08` | P2 | `## 三` | `compute-lab-stage` | 标量 LQG 增益摄动 Bode/Nyquist 实验台（5 拍） | `compute.panel` + `content.rich` |
| `step-09` | P2 | `### 3.1` | `split-visual-explain` | 图 4-2-2 揭晓：回路成形与四灵敏度（3 拍） | `content.figure`（`4-2-fig-02`）+ `content.rich` |
| `step-10` | P2 | `### 3.2` | `split-visual-explain` | 卡尔曼圆盘破缺与恢复代价（3 拍） | `content.figure`（`4-2-fig-02`）+ `content.rich` |
| `step-11` | P2 | `## 附录` | `code-walkthrough-stage` | 10 行 MATLAB/GNU Octave 双兼容脚本（3 拍） | `content.rich`（`1–4 / 5–7 / 8–10`）+ `s11-out` |
| `step-12` | P3 | `## 四` | `live-poll-arena` | 3 题新工况独立迁移后测（3 拍） | `activity.panel`（`post-1..3`） |
| `step-13` | S | `## 本讲关键验收产出` | `summary-infograph-hub` | 四象限总结图、课后核对与 4-3 衔接（2 拍） | `content.figure`（`infograph`）+ `content.rich` |

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
|---|---|---|---|---|---|---|---|
| `### 0.1 导入：拿掉执行器限幅后，性能还自由吗？` | 场景问题链 | 拿掉限幅后的线性反馈守恒律与本讲范围 | `step-01` | `hero-media-bridge` | 原生三行管线聚焦 | `pipeline` 原生图 | 无后续剧透 |
| `### 0.2 学习目标与四阶段路线衔接` | 目标与边界 | 四项递进目标与高阶拓展边界 | `step-02` | `split-visual-explain` | 四柱路线图与目标列表 | `roadmap` 原生图 | 三视口零溢出 |
| `### 0.3 先修基线测试作答须知` | 先修前测 | 高频噪声、纯滞后与双裕度基线 | `step-03` | `live-poll-arena` | 匿名三题防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 一、四灵敏度函数矩阵与 Bode 灵敏度积分水床效应` | 公式推导 | `S+T≡1`、水床积分与 `Ms` 双裕度预览（无剧透） | `step-04` | `formula-assembly-theater` | 3 行精简公式剧场高亮 | `content.formula` | KaTeX 无重叠 |
| `### 1.2 Bode 灵敏度积分水床效应与不稳定极点的净恶化代价` | 曲线精读 | 模型 A/B 水床积分、倒立摆夹逼与圆盘禁区 | `step-05` | `split-visual-explain` | 结合图 4-2-1 三拍精读 | `4-2-fig-01-waterbed-and-bandwidth-squeeze.webp` | 无后续剧透 |
| `### 2.0 随堂预测：全状态最优圆盘保证能传给观测器吗？（先投票再揭晓）` | 随堂预测 | 观测器替代全状态反馈后 `k=0.52` 演化预测 | `step-06` | `live-poll-arena` | 匿名预测防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 二、带宽夹逼、临界点距离 $M_s$ 与双裕度底线` | 双栏对比 | 经验夹逼尺度 vs 内插下界及表 4-2-2 | `step-07` | `dual-compare-stage` | 双栏对比卡片三拍解析 | `content.rich` | 无 LQG 剧透 |
| `## 三、频域回路成形（Loop Shaping）与 LQR/LQG 鲁棒衔接` | 交互实验 | 标量 LQG `H=3` 增益摄动 5 拍演化 | `step-08` | `compute-lab-stage` | 滑块与 5 拍预设 | 实时 Bode/Nyquist 台 | 实测 WASM |
| `### 3.1 Loop Shaping 频段包络与四灵敏度矩阵联合校核` | 揭晓分析 | 三阶航向标杆四频点与 Gang of Four | `step-09` | `split-visual-explain` | 结合图 4-2-2 三拍剖析 | `4-2-fig-02-loop-shaping-and-kalman-disk.webp` | 对齐 Octave |
| `### 3.2 卡尔曼返回差与 LQG 观测器圆盘破缺验证` | 破缺对照 | LQR、LQG(`H=3`) 与 LTR(`H=30`) 噪声代价 | `step-10` | `split-visual-explain` | 复用图 4-2-2(c) 三拍对照 | `4-2-fig-02-loop-shaping-and-kalman-disk.webp` | 对齐 Octave |
| `## 附录：MATLAB/GNU Octave 双兼容复算脚本` | 双兼容脚本 | 10 行精简核心脚本与实测输出 | `step-11` | `code-walkthrough-stage` | 10 行代码三拍高亮 | `content.rich` | Octave exit=0 |
| `## 四、课堂思辨、实战检查与结课后测` | 随堂后测 | `p=2,z=3` 下界、`Ms=1.50` 双裕度与 `H=6` 门限 | `step-12` | `live-poll-arena` | 3 节拍切题与防剧透锁定 | 无图纯题卡 | 选项去偏 |
| `## 本讲关键验收产出` | 总结与自测 | 四象限总结图、课后核对题与 4-3 衔接 | `step-13` | `summary-infograph-hub` | 四象限全景与 4 项清单 | `infograph` 原生图 | 术语洁净 |

## step-01｜守恒极限入口：拿掉限幅后性能自由吗？
### 静态承载内容
引入拿掉执行器幅值限幅后的线性反馈守恒律主线。
### 互动升级点
原生 `pipeline` 三行管线两拍高亮，无后续预测剧透。

## step-02｜学习目标与四阶段路线
### 静态承载内容
学习目标、四阶段路线与高阶拓展边界。
### 互动升级点
原生 `roadmap` 四柱路线图两拍高亮。

## step-03｜先修基线测试（3 题）
### 静态承载内容
高频噪声冲突、纯滞后与双裕度 3 道先修诊断题。
### 互动升级点
匿名投票与防剧透锁定。

## step-04｜四灵敏度恒等式与三大守恒律预览
### 静态承载内容
预览 `S+T≡1`、Bode 水床积分与 `Ms` 双裕度兜底式（不含具体观测器答案）。
### 互动升级点
3 行精简公式剧场逐拍高亮。

## step-05｜图 4-2-1 精读：水床积分、夹逼与圆盘
### 静态承载内容
精读图 4-2-1 三幅子图与表 4-2-1。
### 互动升级点
不含第 6 幕投票答案与 `4-2-fig-02`。

## step-06｜随堂预测：观测器反馈能继承圆盘吗？
### 静态承载内容
预测观测器替代全状态反馈后在 `k=0.52` 下的闭环演化。
### 互动升级点
匿名单选与防剧透锁定。

## step-07｜双栏对比：经验带宽夹逼 vs 最大灵敏度兜底界
### 静态承载内容
对照经验夹逼界与内插下界，以及表 4-2-2。
### 互动升级点
双栏对比卡片三拍剖析。

## step-08｜标量 LQG 增益摄动实时探索（5 拍）
### 静态承载内容
实时调节增益 `k∈[0.40, 1.40]` 观察 `L=9/[(s−1)(s+5)]` 包围演化。
### 互动升级点
滑块与 5 拍预设实测稳定状态、截止频率与相角裕度。

## step-09｜图 4-2-2 揭晓：回路成形与四灵敏度
### 静态承载内容
揭晓三阶航向标杆低/高频包络、局部斜率与 Gang of Four。
### 互动升级点
图 4-2-2 三拍解析。

## step-10｜卡尔曼圆盘破缺与恢复代价
### 静态承载内容
揭晓全状态 LQR、`H=3` 破缺与 `H=30` 高频噪声代价。
### 互动升级点
复用图 4-2-2(c) 三拍对照。

## step-11｜软件实操预览：MATLAB/GNU Octave 双兼容 10 行核心脚本
### 静态承载内容
10 行双兼容核心复算脚本与实测终端输出。
### 互动升级点
三拍高亮代码行（`1–4 / 5–7 / 8–10`）。

## step-12｜随堂后测：新工况独立迁移验收（3 题）
### 静态承载内容
三道新参数条件下的计算与辨析题。
### 互动升级点
匿名投票与防剧透锁定。

## step-13｜总结回顾：四象限全景图与 4-3 衔接
### 静态承载内容
四象限总结、课后随堂核对题与 4-3 预告。
### 互动升级点
原生 `infograph` 四象限与 4 项清单。
