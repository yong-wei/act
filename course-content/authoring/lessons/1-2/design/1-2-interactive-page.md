# 1-2 互动课程页面设计蓝图（2026 版 Classroom 2.0）

- **课次标识**：`1-2`（路由保留 `unit-1-2-modeling-from-object-to-system`，Preset Key 保留 `unit-1-2-modeling-from-object-to-system-v1`）
- **课程标题**：`1-2：稳快准要求、多域联动直觉与控制工程主线`
- **教学前置护栏**：严格继承 `1-1` 至 `1-2` 知识图谱先后修边界。`极点`仅在本讲作为二维地图特征点概念先行直观引入；**严禁出现** `传递函数`、`拉氏变换`、`s平面`、`微分方程`、`特征方程`、`根轨迹`、`Bode`/`伯德`、`Nyquist`、`相角裕度`、`超调量`、`阻尼比`、`时间常数`、`稳态误差`、`主导极点`、`饱和`、`死区`、`执行器`/`传感器`、`rlocus`/`bode` 等超前术语。
- **课次节奏与时长**：12 幕核心舞台节奏合计 74 分钟，连同约 16 分钟随堂切换、投票等待与提问点评共 90 分钟。
- **三域联动归属口径**：明确区分工业常用单视角通用计算工具与本课程专门教学概念——“**三域联动**”是本课程专门提出的教学概念，仅本课程平台采用专门的三域联动窗口同步刷新时间曲线、极点地图与反馈回路正弦扫频。

## 12 幕 BOPPPS 课堂编排表

| 幕次 | 阶段 | 舞台模板 | 核心主题与多拍编排 | 媒体 / 互动能力 |
| --- | --- | --- | --- | --- |
| `step-01` | B 导入 | `hero-media-bridge` | 货轮改向为何打舵越猛反而摆个不停（b1 现场难题 / b2 核心追问） | `unit-1-2-ship-heading-hero-2026` |
| `step-02` | O 目标 | `split-visual-explain` | 本讲 4 条可观察能力目标（b1 稳快准与流程 / b2 三域诊断与全课主线） | `unit-1-2-engineering-loop-2026` |
| `step-03` | P1 前测 | `live-poll-arena` | 试探“起步快是否等于整体落稳快”的直觉预设（b1 作答 / b2 讲评） | `choice.single`（防剧透 + 误区标签） |
| `step-04` | P2 讲授 | `split-visual-explain` | 为什么不能瞬时完成？稳、快、准三把量化标尺（b1 稳 / b2 快 / b3 准） | `1-2-tradeoff-step-2026.webp` |
| `step-05` | P2 辨析 | `dual-compare-stage` | 阶跃 vs 正弦两类试探输入，以及稳与快的内在牵制（b1 左卡 / b2 右卡 / b3 结论） | `1-2-tradeoff-step-2026.webp` |
| `step-06` | P2 流程 | `split-visual-explain` | 告别盲拧试错：建模-分析-设计六步闭环迭代工程流程（b1 前三步 / b2 后三步与回退） | `unit-1-2-engineering-loop-2026` |
| `step-07` | P2 对比 | `dual-compare-stage` | 通用单视角工具 vs 本课程三域联动教学窗口（b1 单视角工具 / b2 本课程三域联动 / b3 定位） | 对比双卡 |
| `step-08` | P2 导读 | `split-visual-explain` | 三张联动窗口怎么读（零超前术语版：时间历程 / 极点地图左稳右散 / 回路扫频安全余量） | `unit-1-2-loop-sweep-2026` |
| `step-09` | P2 探究 | `compute-lab-stage` | 船舶航向三域联动实时实验台（`den=[1,7,6,0]`，`gainRange=[1,48,1]`，`timeHorizon=65s`，b1 `K=3` / b2 `K=36` / b3 `K=42` / b4 `K=46`） | `control-stage-lab`（`three_domain_ship`, `intuitiveLabels: true`）+ `parameter.set` |
| `step-10` | P2 实证 | `split-visual-explain` | 六档对比案例“起步快六倍、落稳慢七倍”与三套方案同步体检（Tab 切换两张高清大图） | `1-2-three-domain-linkage-2026.webp` & `1-2-ex2-compare-2026.webp` |
| `step-11` | P3 后测 | `live-poll-arena` | 2 道三域交叉诊断与纯比例旋钮局限检验（b1 独立作答 / b2 对照讲评） | 双题 `choice.single`（防剧透） |
| `step-12` | S 总结 | `summary-infograph-hub` | “建模—三域分析—综合”全课学习主线与本讲速查收束（b1 全景图 / b2 清单 / b3 下讲预告） | `unit-1-2-summary-2026` |

## 物理真实性与数值基准（Octave 实算核验）
- 被控船舵开环通道：$K / [s(s+1)(s+6)]$（契约层 `plantNumerator: [1]`、`plantDenominator: [1, 7, 6, 0]`，`settlingBandRatio: 0.05`）。
- 实算六档对照：
  - $K=3$：上升 $2.83\,\text{s}$、冲过头 $7.05\%$、$\pm 5\%$ 落稳 $7.38\,\text{s}$、近轴极点 $-0.452\pm j0.537$、安全余量 $+61.26^\circ$；
  - $K=12$：上升 $0.94\,\text{s}$、冲过头 $45.59\%$、落稳 $8.05\,\text{s}$、近轴极点 $-0.324\pm j1.336$、安全余量 $+27.41^\circ$；
  - $K=24$：上升 $0.62\,\text{s}$、冲过头 $71.25\%$、落稳 $15.47\,\text{s}$、近轴极点 $-0.180\pm j1.893$、安全余量 $+11.64^\circ$；
  - $K=36$：上升 $0.49\,\text{s}$、冲过头 $87.81\%$、落稳 $52.44\,\text{s}$、近轴极点 $-0.056\pm j2.286$、安全余量 $+3.12^\circ$；
  - $K=42$：近轴极点踩上纵轴 $\pm j2.449$、安全余量 $0.00^\circ$、临界等幅振荡；
  - $K=46$：近轴极点越入右半 $+0.036\pm j2.550$、安全余量 $-1.81^\circ$、发散失稳。
