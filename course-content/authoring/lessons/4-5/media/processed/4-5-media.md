# 4-5 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-5-fig-01-uncertainty-and-kharitonov.webp` | `0098589b74e04d5b67b18aa0c4b3e89dd308b0c6f1653c2664460f2a2e367d2c` | `step-05` | 数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |
| `4-5-fig-02-small-gain-and-qft-templates.webp` | `de0d31909c15657bc213442d7dc821c26c0313902e42bee6ac01683dbe774ae1` | `step-09` | 数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核；**注（保留原图哈希不变）**：子图 (c) 右轴标注「实测延时/启动阈值引起往复波动」仅示意候选物理因素（IMU 偏置噪声、PWM 启动阈值 3.18%、机械间隙延时、2S 压降），非已证实的单因素因果归因，各分量将在 4-8 剥离 |

配套印刷矢量 PDF：
- `4-5-fig-01-uncertainty-and-kharitonov.pdf`（`processed/` 与 `published/` 一致）：`fb5cdf988f1ac4223da1d56accfe27fecd2dc7ba4863d69687bf6b94710e56ce`
- `4-5-fig-02-small-gain-and-qft-templates.pdf`（`processed/`）：`502a3687acc675709222a6267e69df0b2e7714f9cf24da3d7db4c4bd9a827638`
- `4-5-fig-02-small-gain-and-qft-templates.pdf`（`published/`）：`efc560520dcf479f7135da225074725aabaad8a11411aa81e081e43e479e7b45`（保留原件未覆写）

## 2. 独立核验 CSV（部分覆盖声明）

- `raw/generated-data/verify_4_5_kharitonov.csv`、`raw/generated-data/verify_4_5_imc_sg.csv`、`raw/generated-data/verify_4_5_qft.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，**未**覆写上述已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

以下文件为早期“约束感知参数优化”版本历史产物，保留以备追溯，2026 版互动课与讲义均不引用：
- 7 张旧 PNG：`4-5-cover-comic.png`、`4-5-info.png`、`4-5-ship-heading-constraint-closure-compare.png`、`4-5-ship-heading-pid-vs-leadlag-compare.png`、`4-5-ship-heading-same-weight-constraint-compare.png`、`4-5-ship-heading-unconstrained-failure-compare.png`、`4-5-weight-sweep-constrained-summary.png`
- 4 项旧音视频与课件：`4-5-audio.m4a`、`4-5-course.mp4`、`4-5-intro-video.mp4`、`4-5-slides.pdf`
