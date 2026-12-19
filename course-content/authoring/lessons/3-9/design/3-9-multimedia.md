# 单元 3-9 多模态资源与来源说明（2026 版一体化实验）

> 现行课程标题：`3-9 实验：零点改善、局部负反馈与 Car Lab 平衡内环挑战`
> 契约版本：`contract_version: 2`（13 幕，5400 秒）

## 一、现行有效配图与复现说明（如实登记）

| 文件 | 落点 | 说明 | 可复现管线覆盖范围 |
| --- | --- | --- | --- |
| `media/processed/3-9-fig-01-four-version-blind.webp` | `handout`（1.2）/ `step-05` | 投票前无答案观察版：保留四版本阶跃曲线与 ±5% 误差带、平滑控制量与零极点分布，不含 `σ%`、`ts`、`max|u|`、`35.5%` 或答案标注 | 完整由 `media/raw/generate_2026_figures.m` → `generated-data/2026-four-versions.csv` → `media/raw/render_2026_figures.py` 生成（防 `step-06` 剧透）。 |
| `media/processed/3-9-fig-01-four-version-comparison.webp` | `handout`（1.2c）/ `step-07` | 揭晓版完整标注成品图：(a) 四版本单位阶跃输出与 ±5% 误差带；(b) 平滑给定 `r(t)=1-e^-t` 控制量代价；(c) 闭环零极点分布与对齐基准差异 | **部分覆盖说明**：当前 `media/raw/generate_2026_figures.m` + `render_2026_figures.py` 复现核验 (a)(b) 两幅曲线（`raw/generated-data/verify-preview/3-9-fig-01-verify.png`）；(c) 零极点标注成品保留既有已批准成品图（未覆写哈希）。 |
| `media/processed/3-9-fig-02-car-lab-stabilization-challenge.webp` | `handout` / `step-09` / `step-10` | (a) 归一化 Car Lab 内环框图与反馈极性；(b) 标杆 `(3,2)` 初始速度扰动恢复与 Nyquist `R_CCW=P=1`；(c) RHP 非最小相位零点逆响应对照 | **部分覆盖说明**：当前 `media/raw/generate_2026_figures.m` + `render_2026_figures.py` 复现核验 (b) 扰动恢复与 Nyquist 曲线及 (c) RHP 零点阶跃对照（`verify-preview/3-9-fig-02-verify.png`）；(a) 框图子图保留既有已批准成品图（未覆写哈希）。 |

**已批准成品 SHA-256（未覆写）**：
- `3-9-fig-01-four-version-comparison.webp`: `9c91cd8e55c2ba4a8fda80f3f569fa4dfd792ce416171e66fd029dc55a6925c8`
- `3-9-fig-02-car-lab-stabilization-challenge.webp`: `4dbbc1d6a6001650eff18f884aba30720549d62c419d978604b3fa197c0aea29`
- `3-9-fig-01-four-version-comparison.pdf`: `ae4dec7634812d6767482d857ce803528cc4b8d78d2c19e0b690584c88100074`
- `3-9-fig-02-car-lab-stabilization-challenge.pdf`: `39a49ffc4bf84b02290fccbe6279923996a912fc95ed445143041b960715fca5`

## 二、原生矢量与实时计算组件

- `step-01`：`content.figure` 原生 `pipeline`（3 行流程管线）
- `step-02`：`content.figure` 原生 `roadmap`（4 阶实验路线图）
- `step-04`：`content.formula` 动态公式剧场（3 行 Token 高亮）
- `step-08`：`compute.panel` 共享实验台 `bode_nyquist_lab`（Rust WASM 实时计算 Car Lab 比例缩放开环回路 `L(s)=k(2s+3)/(s²-1)`，三元组 `gainRange: [0.2, 2.5, 0.05]`，5 拍 `k=0.30/0.50/1.00/1.50/2.00`）
- `step-11`：`content.rich` MATLAB / GNU Octave 双兼容 10 行脚本（3 拍高亮）
- `step-13`：`content.figure` 原生 `infograph`（4 象限全景总结图）

## 三、历史归档资源隔离说明

以下旧版（早期四联图综合映射课）资源仅作历史留存，**不进入 2026 版学生端视图、交互契约 manifest 或现行讲义正文**：
- `3-9-cover-comic.png`、`3-9-info.png`、`3-9-baseline-quad.png`、`3-9-zero-line-quad.png`、`3-9-integral-weak-quad.png`、`3-9-integral-strong-quad.png`、`3-9-integral-corrected-quad.png`、`3-9-lag-quad.png`、`3-9-intro-video.mp4`、`3-9-audio.m4a`、`3-9-slides.pdf`、`3-9-course.mp4`。
