# 6-1 互动课页面蓝图（2026 版 Classroom 2.0）

- **课次**：`6-1`（`unit-6-1-course-kg-capstone-and-self-check`，兼容别名 `6-1-v2026` / `unit-6-1-kg-closure-2026`）
- **标题**：`6-1：课程知识图谱全局收束与闭卷综合自诊`
- **契约版本**：`contract_version: 2`（13 幕、`5400s`、7 道客观题 + 1 张 `step-08` `parameter.set` 题卡，`open_browse: "teacher_toggle"`）
- **已批准插图 SHA-256（未改动）**：
  - `6-1-fig-01-course-kg-architecture.webp`: `75d18b5a2bc4cbb6695ef7aaa60b36ebfd224147f2ec88dd92db95891fe0886b`
  - `6-1-fig-02-exam-35-35-30-matrix.webp`: `8b6eb2cfcd95cd2a6d20ef10cba2f7b5c665ae6a16e11722e3fc82e6430fe345`

## 讲义核心内容映射

| handout_anchor | core_item_type | must_appear_content | target_step | page_mode | interaction_upgrade | media_or_table_ref | acceptance_note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `## 一、新版全课知识图谱与“五扇枢纽门”全局贯通` | 公式+架构 | 289 知识点分布、`S+T=1` 与 Bode 水床积分 | `step-04` | `formula-assembly-theater` | 三拍公式 | 门三恒等式 | 区分同频与跨频 |
| `### 1.1 五扇枢纽门架构图` | 架构图 | 主线 223 + 拓展 66 与五扇枢纽门联动 | `step-05` | `split-visual-explain` | 三拍精读 | `6-1-fig-01` | 仅挂 `6-1-fig-01` |
| `## 三、闭卷“十大止损自检矩阵”（先判稳、核口径、查边界）` | 图像+树 | 35/35/30 矩阵与四步止损动作树 | `step-07` | `split-visual-explain` | 三拍精读 | `6-1-fig-02` | 仅挂 `6-1-fig-02` |
| `### 3.1 十大止损自检清单双栏对账` | 双栏对账 | 表 `6-1-2` 十大止损铁律 | `step-09` | `dual-compare-stage` | 原生双栏 | 表 `6-1-2` | 非空双栏 |
| `## 二、闭卷能力权重矩阵（35% + 35% + 30%）与跨目标分解` | 权重表 | 目标一/二/三分解及总评 60 分折算 | `step-10` | `split-visual-explain` | 两拍核对 | 表 `6-1-1` | 含拓展边界声明 |
| `## 附录：Octave 闭环内隐极点核验与 Bode 水床积分复算脚本` | 代码复算 | 10 行 Octave 复核 `+1` 隐极点与 `2π` 水床积分 | `step-11` | `code-walkthrough-stage` | 3 拍高亮 | `lab_6_1_self_check.m` | EXIT 0 |
