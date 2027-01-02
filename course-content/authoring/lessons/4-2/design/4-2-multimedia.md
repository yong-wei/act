# 4-2 多模态与媒体资产清单（2026 版）

- **课次**：`4-2`（`unit-4-2-controller-selection-first-start`）
- **标题**：`4-2 灵敏度守恒极限、水床效应与频域回路成形设计`
- **更新口径**：2026 精简重构版 Classroom 2.0 课程正式媒体仅采用下列 2 组已批准教学成品图（4 份 WebP/PDF 文件），并隔离全部历史旧版 PNG 与待重制 Notebook 音视频/课件资产。

## 1. 2026 版正式使用成品图（SHA-256 锁定）

| 资产文件 | 用途 / 落点幕次 | SHA-256 |
| --- | --- | --- |
| `media/processed/4-2-fig-01-waterbed-and-bandwidth-squeeze.webp` | `step-05` 精读（线性角频率轴水床积分、RHP 零极点带宽夹逼与 $M_s$ 圆盘禁区） | `21c650044a326ecc926cd56054cb2947003d6a0f4df50da6e467960ad74e5f94` |
| `media/published/4-2-fig-01-waterbed-and-bandwidth-squeeze.pdf` | 讲义印刷矢量配套版（同 `fig-01`） | `e8d238fb3a4f916d10470fae56e20619def7fba6a5c4f4c05ef6fef0b28c8781` |
| `media/processed/4-2-fig-02-loop-shaping-and-gang-of-four.webp` | `step-09` / `step-10` 揭晓（Loop Shaping 三频段包络、Gang of Four 四灵敏度校核与 $0.5C/1.0C/2.0C$ 权衡） | `9e7d48f00a9d649e4d37c9481b94069826d3e5bd4a5fc07ede29428ece659fe2` |
| `media/published/4-2-fig-02-loop-shaping-and-gang-of-four.pdf` | 讲义印刷矢量配套版（同 `fig-02`） | `bbebb317eb28de3d7af66d626c6baa29d5098ab850abef229503fdfadc99e848` |

## 2. 生成与独立核验脚本

- **成品出图脚本**：`media/raw/generate_4_2_figures.py`（Python/Matplotlib/SciPy，生成上述成品 WebP/PDF；`KP-275` 卡尔曼圆盘已迁出至 `ext-6-1`）。
- **双兼容独立数值核验脚本**：`media/raw/generate_2026_figures.m`（MATLAB/GNU Octave 双兼容，覆盖水床全频积分、倒立摆夹逼下界、`Ms=1.4/1.5/1.6/2.0` 双裕度界与 Loop Shaping 四灵敏度）。
- **原生矢量组件**（无外链位图）：
  - `step-01`：`pipeline` 原生三行管线
  - `step-02`：`roadmap` 四柱路线图
  - `step-04`：`content.formula` 精简三行公式剧场
  - `step-07`：`content.rich` 双栏机制对比卡片
  - `step-08`：`compute.panel` 三阶航向标杆 Loop Shaping Bode/Nyquist 实时实验台
  - `step-11`：`content.rich` MATLAB/GNU Octave 双兼容 10 行核心复算脚本（3 拍高亮）
  - `step-13`：`infograph` 四象限总结图

## 3. 已隔离的历史旧版资产（2026 版不再挂载，仅留作历史档案）

- **18 张旧 PNG**：`4-2-controller-frequency-characteristics.png`、`4-2-controller-selection-decision-tree.png`、`4-2-cover-comic.png`、`4-2-disturbance-feedforward-quad.png`、`4-2-disturbance-feedforward-structure-compare.png`、`4-2-example-5-1-correction-quadrants.png`、`4-2-example-5-2-correction-quadrants.png`、`4-2-example-5-3-correction-quadrants.png`、`4-2-example-5-4-correction-quadrants.png`、`4-2-example-5-4-zn-steps.png`、`4-2-example-5-5-feedforward-comparison.png`、`4-2-feedforward-block-diagram.png`、`4-2-info.png`、`4-2-input-feedforward-quad.png`、`4-2-input-feedforward-vs-pd-structure.png`、`4-2-ship-controller-candidates-bode.png`、`4-2-ship-controller-candidates-step-disturbance.png`、`4-2-ship-controller-candidates-summary.png`。
- **4 项旧音视频与课件**：`4-2-audio.m4a`、`4-2-course.mp4`、`4-2-intro-video.mp4`、`4-2-slides.pdf`（原 `generate_controller_tuning_data.m` / `render_controller_tuning_figures.py` / `generate_feedforward_panels_data.m` / `render_feedforward_panels.py` 属旧控制器选型版管线）。
