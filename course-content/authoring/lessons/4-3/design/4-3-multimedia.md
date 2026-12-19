# 4-3 多模态与媒体资产清单（2026 版）

- **课次**：`4-3`（`unit-4-3-initial-scheme-practice-first-validation`）
- **标题**：`4-3 控制架构选型：前馈复合控制、模型失配边界与局部反馈去敏`
- **更新口径**：2026 版 Classroom 2.0 课程正式媒体仅采用下列 2 组已批准教学成品图（4 份 PNG/PDF 文件），并隔离全部 19 张历史旧版 PNG 与 4 项旧音视频/课件资产。

## 1. 2026 版正式使用成品图（SHA-256 锁定，禁止改写）

| 资产文件 | 用途 / 落点幕次 | SHA-256 |
| --- | --- | --- |
| `media/processed/4-3-fig-01-feedforward-and-mismatch.webp` | `step-05` 精读（按扰动/按输入拓扑、斜坡消差与增益/滞后失配阈值） | `4f8d83c2114fcf343b249ace03b80c6436a3002676496ef3610ea9e7327ba9fe` |
| `media/published/4-3-fig-01-feedforward-and-mismatch.pdf` | 讲义印刷矢量配套版（同 `fig-01`） | `9f4e917e185b3eeb4ae1ed42acb1f31993bec8987b9ca22a0d73d5e1551330d2` |
| `media/processed/4-3-fig-02-local-feedback-desensitization.webp` | `step-09` / `step-10` 揭晓（积分外置拓扑、硬/软局部反馈去敏与外环斜坡误差对比） | `e89b7c914f748bf9526d56358918e3e7bddeebc2bc9c20894d6d0d1c06cac3f3` |
| `media/published/4-3-fig-02-local-feedback-desensitization.pdf` | 讲义印刷矢量配套版（同 `fig-02`） | `de941a9feb5fa33cee20fc2fb83e59a82b82645b033ef3dab2ea0cf2bed468d3` |

## 2. 生成与独立核验脚本（部分覆盖说明）

- **成品出图脚本**：`media/raw/generate_4_3_figures.py`（Python/Matplotlib/SciPy，生成上述已批准成品 PNG/PDF，本轮未重新覆写）。
- **双兼容独立数值核验脚本**：`media/raw/generate_2026_figures.m`（MATLAB/GNU Octave 双兼容，实跑退出码 0，导出 `verify_4_3_feedforward.csv`、`verify_4_3_local_fb.csv` 至 `media/raw/generated-data/`，覆盖扰动/输入前馈对比、增益/滞后失配阈值、`|S(j4)|`、硬/软局部反馈 9 组闭环稳定性与灵敏度及 3 道后测算例）。
- **原生矢量组件**（无外链位图）：
  - `step-01`：`pipeline` 原生三行管线
  - `step-02`：`roadmap` 四柱路线图
  - `step-04`：`content.formula` 精简三行公式剧场（3 拍高亮 `f1/f2/f3`）
  - `step-07`：`content.rich` 双栏对比卡片（欠补偿/反向过补偿 vs 寄生滞后失配边界）
  - `step-08`：`compute.panel` I 型单回路增益 `k` 折衷 Bode/Nyquist 实时实验台（4 拍）
  - `step-11`：`content.rich` MATLAB/GNU Octave 双兼容 10 行核心复算脚本（3 拍高亮 `1–4/5–7/8–10`）
  - `step-13`：`infograph` 四象限总结图（中心 `4-3 / 架构选型`）

## 3. 已隔离的历史旧版资产（2026 版不再挂载，仅留作历史档案）

- **19 张旧 PNG**：`4-3-antiwindup-comparison.png`、`4-3-antiwindup-implementation-structure.png`、`4-3-classic-compound-control-structure.png`、`4-3-cover-comic.png`、`4-3-disturbance-feedforward-comparison.png`、`4-3-disturbance-feedforward-structure.png`、`4-3-heading-case-quad.png`、`4-3-info.png`、`4-3-lag-lead-compound-quad.png`、`4-3-pi-lead-compound-quad.png`、`4-3-pid-compound-quad.png`、`4-3-reference-feedforward-comparison.png`、`4-3-reference-feedforward-structure.png`、`4-3-roll-boundary-compare.png`、`4-3-roll-damping-bode-cropped.png`、`4-3-roll-disturbance-bode.png`、`4-3-roll-fin-compensation-structure.png`、`4-3-setpoint-filter-comparison.png`、`4-3-setpoint-filter-structure.png`。
- **4 项旧音视频与课件**：`4-3-audio.m4a`、`4-3-course.mp4`、`4-3-intro-video.mp4`、`4-3-slides.pdf`。
