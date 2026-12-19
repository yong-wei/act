# 4-6 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-6-fig-01-pareto-desired-bode-and-opt.webp` | `63e90df74863be8b6b6256f7bfded1522b2eb5a29cf49b6a48d5b4794b55f328` | `step-05` | 数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核；**注（保留原图哈希不变）**：子图 (a) `P1~P4` 为离散候选集内非支配解（`P4` 为留余代表解，非全局唯一 Pareto 极值）；子图 (c) 四位小数终点 `(1.2159,0.1993,0.6379)` 实算超调 `20.0030%` 略超 `20%`（`J=0.96474`），严格可行签收采用 `P4`；坏初值 `BadSeed` 有限窗口 `30s` 代价为 `J=4890.60`（且局部仍存在下降方向，须由稳定性约束主动拦截；图中 `J→+∞` 仅指无限时域失稳发散） |
| `4-6-fig-02-ai-compliance-and-counterexamples.webp` | `0a943ea7aeb6bd35f3233b20ccc321fb106d29494e9138ff14eebe708a75c9ac` | `step-09` | 数值经 `raw/generate_2026_figures.m` 独立 Octave 复算校核 |

配套印刷矢量 PDF 与教材版备选图（保留原件未覆写）：
- `4-6-fig-01-pareto-desired-bode-and-opt.pdf`（`processed/` 与 `published/` 一致）：`a5b751af065574aef1deab3eb371c3d429e6c8bfde1eda4a7ab758789f3283e4`
- `4-6-fig-02-ai-compliance-and-counterexamples.pdf`（`processed/` 与 `published/` 一致）：`72d238be27f06f081c719d01a4947f6d0c0fadb3780aaec59ba732a31692e70a`
- `4-6-fig-02-textbook.webp`（仅 `<!-- pdf-replace: -->` 印刷版使用，`processed/`）：`8172d7e14541f905f751e3b8b4fcca91f9dff56d30af1c9ff2e247f88a3e4fbc`
- `4-6-fig-02-textbook.pdf`（仅 `<!-- pdf-replace: -->` 印刷版使用，`processed/`）：`81f0fdbf8cc8160df344538e8dd8b4afc08439b8e07843b0a112726f4a0d8251`

## 2. 独立核验 CSV

- `raw/generated-data/verify_4_6_pareto.csv`、`raw/generated-data/verify_4_6_desired_bode.csv`、`raw/generated-data/verify_4_6_ai_audit.csv` 由 `raw/generate_2026_figures.m` 在 GNU Octave 下生成，**未**覆写上述已批准成品图。

## 3. 历史隔离资产（2026 版不再挂载）

以下文件为早期“场景迁移与结构编码”版本历史产物，保留以备追溯，2026 版互动课与讲义均不引用：
- 10 张旧 PNG：`4-6-cover-comic.png`、`4-6-destroyer-mismatch-evidence.png`、`4-6-ga.png`、`4-6-info.png`、`4-6-pso.png`、`4-6-ship-heading-combo-control-effects.png`、`4-6-ship-heading-combo-probe.png`、`4-6-ship-heading-feedforward-probe.png`、`4-6-ship-heading-hybrid-search-comparison.png`、`4-6-ship-heading-hybrid-search-convergence.png`
- 4 项旧音视频与课件：`4-6-audio.m4a`、`4-6-course.mp4`、`4-6-intro-video.mp4`、`4-6-slides.pdf`
