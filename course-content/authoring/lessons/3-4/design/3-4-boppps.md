# 单元 3-4 BOPPPS 教学设计（2026 版 Classroom 2.0）

- **课程单元**：`3-4`（`unit-3-4-root-locus-reading-validation`）
- **课名**：`3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界`
- **总学时**：90 分钟（`5400` 秒，`13` 幕完整互动节奏：`B 5m + O 4m + P1 5m + P2 60m + P3 11m + S 5m`）
- **先修与后修衔接**：承接 `3-2`（根轨迹八大法则与广义延伸）和 `3-3`（闭环零极点效应与主导极点三步闭环）；为 `3-5`（多频段误差跟踪、扰动与噪声权衡专题，本讲严守时域/s域边界，不提前引入频域裕度、复平面开环频响判据或非线性专有名词）与 `3-8`/`3-9` 综合实战及 Car Lab 实车平衡内环调参奠定轨迹整形与条件稳定判据基础。

## 一、BOPPPS 六段课时与 13 幕结构

| 阶段 | 幕次 | 时长 | 核心内容与教学活动 | 版式 |
|---|---|---|---|---|
| **Bridge-in** | `step-01` | 5 min (`300s`) | 场景导入：同为 $-1\pm j$ 极点却分化出不同超调、以及开环右半极点负反馈镇定之问 | `hero-media-bridge` |
| **Objective** | `step-02` | 4 min (`240s`) | 四阶学习目标（根灵敏度、零极点整形/PD vs 测速/Car Lab、等阻尼定参、条件稳定/近原点偶极子/船舶阻尼）与 3-5/3-8/3-9 衔接边界 | `split-visual-explain` |
| **Pre-assessment** | `step-03` | 5 min (`300s`) | P1 先修基线双题（根轨迹基本分支规律与闭环零点动态方向，严格防剧透） | `live-poll-arena` |
| **Participatory (P2-A 22m)** | `step-04` | 8 min (`480s`) | 闭环特征根灵敏度 $S_K^{(s_i)}$ 与 $l$ 重根分离点 $\|\Delta s\|\propto\|\Delta K\|^{1/l}$ 分数幂脆弱性（3 行公式剧场 + $s^2+s+K=0$ 实算） | `formula-assembly-theater` |
| **Participatory (P2-A 22m)** | `step-05` | 9 min (`540s`) | 附加开环零点左拉增稳与极点右推降稳机理及两大物理极限（`3-4-fig-01(b)`） | `split-visual-explain` |
| **Participatory (P2-A 22m)** | `step-06` | 5 min (`300s`) | 随堂快检 1：特征根灵敏度与附加零极点轨迹整形边界判定 | `live-poll-arena` |
| **Participatory (P2-B 16m)** | `step-07` | 8 min (`480s`) | 深度对照：贯穿标杆 $P=1/[s(s+1)]$ 误差 PD vs 输出测速局部负反馈，及归一化 Car Lab $1/(s^2-1)$ 镇定（`3-4-fig-01(a)(c)`） | `dual-compare-stage` |
| **Participatory (P2-B 16m)** | `step-08` | 8 min (`480s`) | 实时实验台：三阶对象 $L_0(s)=K(1+s/z)/[s(s+3)(s+4)]$ 开环零点 $z$ 与增益 $K$ 联动整形 4 拍对比（零频域裕度显示；关注零超调与慢尾权衡） | `compute-lab-stage` |
| **Participatory (P2-C 22m)** | `step-09` | 8 min (`480s`) | 等阻尼射线 $\beta=\arccos\zeta$ 定参与三阶校验、条件稳定开区间 $(1,3)$ 与执行器限幅降增益失稳风险（`3-4-fig-02(a)`） | `split-visual-explain` |
| **Participatory (P2-C 22m)** | `step-10` | 6 min (`360s`) | 近原点偶极子 $b=z_c/p_c$ 直流放大与慢模态 $-0.01105$ 长尾，及船舶航向/稳定平台超前零点增稳实战（`3-4-fig-02(b)(c)`） | `split-visual-explain` |
| **Participatory (P2-C 22m)** | `step-11` | 8 min (`480s`) | MATLAB 与 GNU Octave 双兼容 10 行（按 3 个代码块讲解）验证脚本：同步复现 PD/测速超调、条件稳定极点实部变号与近原点偶极子极点/终值 | `code-walkthrough-stage` |
| **Post-assessment** | `step-12` | 11 min (`660s`) | P3 后测综合三题（全新算例检验 PD vs 测速结构对照、等阻尼定参与第三极点求解、条件稳定下界与近原点偶极子工程行为），严格去偏与防剧透 | `live-poll-arena` |
| **Summary** | `step-13` | 5 min (`300s`) | 四象限全景收束（根灵敏度、零极点与拓扑对照、等阻尼与条件稳定、近原点偶极子与船舶实战）与 3-5/3-8/3-9 预告 | `summary-infograph-hub` |
