# 4-1 多模态与媒体资产清单（2026 版）

- **课次**：`4-1`（`unit-4-1-design-task-expression`）
- **标题**：`4-1 工程设计任务与约束表达：积分准则、物理限幅与二自由度架构`
- **更新口径**：2026 版 Classroom 2.0 课程正式媒体仅采用下列 2 组已批准教学成品图（4 份 PNG/PDF 文件），并隔离全部历史旧版图像与音视频资产。

## 1. 2026 版正式使用成品图（SHA-256 锁定，禁止改写）

| 资产文件 | 用途 / 落点幕次 | SHA-256 |
| --- | --- | --- |
| `media/processed/4-1-fig-01-integral-criteria-and-bandwidth-cap.webp` | `step-05` 精读（误差积分倾向、三大拓扑框图与双积分带宽封顶，**不含**第 4 节答案） | `3aaffcc068215136b5dcb6ae43c98cf5c9db1470b942cf27fb33843ef913a29e` |
| `media/published/4-1-fig-01-integral-criteria-and-bandwidth-cap.pdf` | 讲义印刷矢量配套版（同 `fig-01`） | `5c9f1c5040c25da23de8a7e9e3bd8791331a4a9ca819deb1c0cfc4bfe4757185` |
| `media/processed/4-1-fig-02-topology-and-deadbeat-comparison.webp` | `step-09` / `step-10` 揭晓（预滤波消零点、全时程控制峰值与双指标散点权衡） | `c288018e500b30b3d1230b7d1aa1a46ac6e8dfa05830c35b8362c64ec79fc357` |
| `media/published/4-1-fig-02-topology-and-deadbeat-comparison.pdf` | 讲义印刷矢量配套版（同 `fig-02`） | `373e8c1d1cb1d52536e3ad4f6e43b094c28d85597709de166a800b946377eb0e` |

## 2. 生成与独立核验脚本（部分覆盖说明）

- **成品出图脚本**：`media/raw/generate_4_1_figures.py`（Python/Matplotlib/SciPy，生成上述已批准成品 PNG/PDF，本轮未重新覆写）。
- **双兼容独立数值核验脚本**：`media/raw/generate_2026_figures.m`（MATLAB / GNU Octave 双兼容，实跑退出码 0，导出两份核验 CSV 至 `media/raw/generated-data/verify_4_1_thermal.csv` 与 `verify_4_1_cap.csv`，覆盖 Dorf 标杆 `No-Gp / ITAE+Gp / Deadbeat+Gp`、双积分限幅、后测新对象 `P=1/(s+2)^2` 与 Dorf Table 12.3 校核）。
- **原生矢量组件**（无外链位图）：
  - `step-01`：`pipeline` 原生三行管线
  - `step-02`：`roadmap` 四柱路线图
  - `step-04`：`content.formula` 精简三行公式剧场
  - `step-07`：`content.rich` 双栏对比卡片
  - `step-08`：`compute.panel` 二阶可行域实时挑战台
  - `step-11`：`content.rich` MATLAB/GNU Octave 双兼容 10 行核心脚本（3 拍高亮）
  - `step-13`：`infograph` 四象限总结图

## 3. 已隔离的历史旧版资产（2026 版不再挂载，仅留作历史档案）

- **11 张旧 PNG**：`4-1-cover-comic.png`、`4-1-info.png`、`4-1-case-compare-summary.png`、`4-1-indicator-role-matrix.png`、`4-1-platform-pitch-block.png`、`4-1-platform-pitch-quad.png`、`4-1-platform-pitch-rlocus-octave.png`、`4-1-region-layering.png`、`4-1-ship-heading-block.png`、`4-1-ship-heading-quad.png`、`4-1-task-card-template.png`。
- **4 项旧音视频与课件**：`4-1-intro-video.mp4`、`4-1-audio.m4a`、`4-1-course.mp4`、`4-1-slides.pdf`（原 `generate_case_data.m` / `render_case_figures.py` / `render_summary_infographics.py` 属旧双案例版管线）。
