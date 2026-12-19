# 单元 3-8 多模态资源与来源说明（2026 版一体化实验）

> 现行课程标题：`3-8 实验：根轨迹读图验证与主导极点失效反例实验`
> 契约版本：`contract_version: 2`（13 幕，5400 秒）

## 一、现行有效配图与复现说明（如实登记）

| 文件 | 落点 | 说明 | 可复现管线覆盖范围 |
| --- | --- | --- | --- |
| `media/processed/3-8-fig-01-rlocus-window-validation.webp` | `handout` / `step-05` / `step-07` | (a) `G(s)=K*/[s(s+2)(s+6)]` 根轨迹与两段 `±5%` 合规窗口；(b) `K*=14.625` 时域 `T3 vs T2` 对照；(c) 闭环 Bode 高频斜率分化 | **部分覆盖说明**：当前 `media/raw/generate_2026_figures.m` + `render_2026_figures.py` 仅复现核验 `T3 vs T2` 时域阶跃子图（`verify-preview/3-8-fig-01-verify.png`）；根轨迹与闭环 Bode 子图保留既有已批准成品图（未覆写哈希）。 |
| `media/processed/3-8-fig-02-three-counterexample-switches.webp` | `handout` / `step-09` / `step-10` | (a) 开关 A 左/右半零点超调飙升与逆响应；(b) 开关 B 偶极子残余畸变；(c) 开关 C 第三实极点实部比渐变迟滞 | `media/raw/generate_2026_figures.m` → `generated-data/2026-counterexample-switches.csv` → `media/raw/render_2026_figures.py`（完整覆盖三组开关时域核验图 `verify-preview/3-8-fig-02-verify.png`，不覆盖已批准成品哈希）。 |

## 二、原生矢量与实时计算组件

- `step-01`：`content.figure` 原生 `pipeline`（3 行流程管线）
- `step-02`：`content.figure` 原生 `roadmap`（4 阶实验路线图）
- `step-04`：`content.formula` 动态公式剧场（3 行 Token 高亮）
- `step-08`：`compute.panel` 共享实验台 `root_locus_lab`（Rust WASM 实时计算三阶航向 `[1]/[1, 8, 12, 0]`，`gainRange: [2, 100, 0.5]`，5 拍实测 `K*=5.049, 8.0, 11.0, 14.625, 96.0`）
- `step-11`：`content.rich` MATLAB / GNU Octave 双兼容 10 行脚本（3 拍高亮）
- `step-13`：`content.figure` 原生 `infograph`（4 象限全景总结图）

## 三、历史归档资源隔离说明

以下旧版（早期频域翻译课）资源仅作历史留存，**不进入 2026 版学生端视图、交互契约 manifest 或现行讲义正文**：
- `3-8-cover-comic.png`、`3-8-info.png`、`3-8-bode-example.png`、`3-8-gain-effect.png`、`3-8-heading-baseline.png`、`3-8-heading-case.png`、`3-8-nyquist-example-check.png`、`3-8-nyquist-example.png`、`3-8-nyquist-quickcheck.png`、`3-8-platform-baseline.png`、`3-8-platform-block-diagram.png`、`3-8-platform-case.png`、`3-8-pole-effect.png`、`3-8-rhp-zero-effect.png`、`3-8-three-band-overview.png`、`3-8-zero-effect.png`、`3-8-intro-video.mp4`、`3-8-audio.m4a`、`3-8-slides.pdf`、`3-8-course.mp4`。
