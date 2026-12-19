# 单元 3-7 多模态资源与来源说明（2026 版一体化实验）

> 现行课程标题：`3-7 实验：高阶参数稳定域求解与纯时延稳定边界对比`
> 契约版本：`contract_version: 2`（13 幕，5400 秒）

## 一、现行有效配图与复现说明（如实登记）

| 文件 | 落点 | 说明 | 可复现管线覆盖范围 |
| --- | --- | --- | --- |
| `media/processed/3-7-fig-01-routh-region-shifted.webp` | `handout` / `step-05` / `step-07` | (a) 四阶二维 `(a, K)` 绝对稳定域与 `σ0=0.25` 左移收缩域；(b) `a=0` 剖面五点阶跃响应 | `media/raw/generate_2026_figures.m` → `generated-data/2026-routh-*.csv` → `media/raw/render_2026_figures.py`（完整覆盖双子图数据与 `verify-preview/3-7-fig-01-verify.png` 核验图，不覆盖已批准成品哈希） |
| `media/processed/3-7-fig-02-delay-margin-comparison.webp` | `handout` / `step-09` / `step-10` | (a) 纯滞后 `L(s)=2e^(-τs)/[s(0.5s+1)]` 局部 Nyquist 对照；(b) `τ=0.60 s` 真实发散 vs 一阶 Padé 误判收敛 | **部分覆盖说明**：当前 `generate_2026_figures.m` + `render_2026_figures.py` 仅复现并核验左侧 **(a) 频域 Nyquist 轨迹**（输出 `2026-delay-nyquist.csv` 与 `verify-preview/3-7-fig-02-verify.png`）；右侧 **(b) 纯滞后时域阶跃仿真对照**保留既有已批准成品图（未重绘覆盖哈希）。 |

## 二、原生矢量与实时计算组件

- `step-01`：`content.figure` 原生 `pipeline`（3 行流程管线）
- `step-02`：`content.figure` 原生 `roadmap`（4 阶实验路线图）
- `step-04`：`content.formula` 动态公式剧场（3 行 Token 高亮）
- `step-08`：`compute.panel` 共享实验台 `routh_stability_lab`（Rust WASM 实时计算四阶 `a=0` 剖面五点响应，`gainRange: [0.5, 13.0, 0.05]`）
- `step-11`：`content.rich` MATLAB / GNU Octave 双兼容 10 行脚本（3 拍高亮）
- `step-13`：`content.figure` 原生 `infograph`（4 象限全景总结图）

## 三、历史归档资源隔离说明

以下旧版（早期低频补偿课）资源仅作历史留存，**不进入 2026 版学生端视图、交互契约 manifest 或现行讲义正文**：
- `3-7-cover-comic.png`、`3-7-info.png`、`3-7-error-dual-channel.png`、`3-7-example2-structure.png`、`3-7-low-frequency-compensators.png`、`3-7-pi-time-domain-design.png`、`3-7-pi-time-domain-step.png`、`3-7-lag-time-domain-design.png`、`3-7-lag-time-domain-step.png`、`3-7-pi-frequency-design.png`、`3-7-pi-frequency-bode.png`、`3-7-lag-frequency-bode.png`、`3-7-pi-pd-comparison.png`、`3-7-intro-video.mp4`、`3-7-audio.m4a`、`3-7-slides.pdf`、`3-7-course.mp4`。
