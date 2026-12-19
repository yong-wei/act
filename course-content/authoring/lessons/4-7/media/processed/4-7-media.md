# 4-7 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-7-fig-01-assessment5-gate-and-arch.webp` | `e687b636730e1b36fe62651245329f21d4f8d5ff28e597e04e127caa8d1921c1` | `step-04` | 考核 5 双阶段时钟与闸门示意、三对象动力学特征维度对照与锁前空白拆解卡（注：保留原图哈希未重绘，图中“服务端闸门”当前对应超星提交锁定 + 教师步进放行） |
| `4-7-fig-02-handcalc-baseline-and-ai-iter.webp` | `b50bcd7efa93b238928d13d50fdf472934bd1d13ec7ac5056dafe963dd06e240` | `step-09` | 数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核；**注（保留原图哈希不变）**：图内候选 `(14, 5.8)` 偏离原 `ωn=3` 约束，解锁后仍须复核高频测噪与限幅 |

配套印刷矢量 PDF 与教材版备选图（保留原件未覆写）：
- `4-7-fig-01-assessment5-gate-and-arch.pdf`（`processed/` 与 `published/` 一致）：`111e7d35ae8944da001e81878eadba885e334fde70a6e9cb6ab458546046d2a1`
- `4-7-fig-02-handcalc-baseline-and-ai-iter.pdf`（`processed/` 与 `published/` 一致）：`a388cb164dcd547212d9a08a04cc1b065d4cf87ccd98c2ef4b2088fa94204b20`
- `4-7-fig-01-textbook.webp`（仅 `<!-- pdf-only-start -->` 印刷版使用，`processed/`）：`934a187e32ed208f6fad11a1d34780e640322f765c4ce32c4313c51912655a63`
- `4-7-fig-01-textbook.pdf`（仅 `<!-- pdf-only-start -->` 印刷版使用，`processed/`）：`5a38a5af7c4e129cc5a0e93bfe90fb592b71a1f26a8bc25bd0c53615b8ebf139`
- `4-7-fig-02-textbook.webp`（仅 `<!-- pdf-replace: -->` 印刷版使用，`processed/`）：`2e772ebe1a69f5f20e58a5a9102c722b22339f5957671e47a1bdc63802d47d16`
- `4-7-fig-02-textbook.pdf`（仅 `<!-- pdf-replace: -->` 印刷版使用，`processed/`）：`1d9040987a78dbf67322e8d12a83db0fef40888b075f3bc3fbd3b49497f7ca50`

## 2. 独立核验 CSV

- `raw/generated-data/verify_4_7_cruise.csv`、`raw/generated-data/verify_4_7_carlab.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，**未**覆写上述已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

除上表所列 8 项 `4-7-fig-*` 文件外，`media/processed/` 中其余早期“驱逐舰高保真辨识闭环”版本 PNG 图像与旧音视频/课件（`4-7-audio.m4a`、`4-7-course.mp4`、`4-7-intro-video.mp4`、`4-7-slides.pdf` 等）均作为历史隔离资产留档，2026 版互动课与讲义均不引用。
