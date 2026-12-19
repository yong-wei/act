# 4-8 处理后媒体索引与溯源声明（2026 版）

## 1. 2026 版正式挂载图像（SHA-256 64 位已核验）

| 文件名 | SHA-256 | 挂载幕次 | 溯源说明 |
| --- | --- | --- | --- |
| `4-8-fig-01-carlab-sim2real-residuals.webp` | `b81591a89d4192f50a92e6732dde3c8f7d73e4a3fec07a753f2313144cf4a31c` | `step-05` | Car Lab 80 帧蓝牙遥测残差、线性三因素剥离与船舶模型间相频退化 |
| `4-8-fig-02-ai-counterexample-diagnosis.webp` | `e959fa7c4c15aecbbed3983900b03befa5a54044ad6630c9bda5ebb4a651e1ef` | `step-09` | AI 高增益方案延时容限 2.59× 坍塌与 85 ms 同场失稳反例 |

配套印刷矢量 PDF 与教材版备选图（保留原件未覆写）：
- `4-8-fig-01-carlab-sim2real-residuals.pdf`：`f5c303bb7ab5b8a98048c650f094aa0faf88e11ab4e59aa5d906561a166f8f4b`
- `4-8-fig-02-ai-counterexample-diagnosis.pdf`：`f1fc0ca181a9b597687783eefdd9435c9cf496481cd7dc1be729635fadce2dcb`
- `4-8-fig-01-textbook.webp`（印刷备选）：`411a36f971edf23e94190dacff69b9333a984316daf44a8e10bf17a9d0183efa`
- `4-8-fig-01-textbook.pdf`（印刷备选）：`499144ce4d0450e7e66628d32f1d13fbf68c1d242689567682122d55ecdd0e03`

## 2. 原始数据与绘图脚本

- `raw/carlab_4_8_telemetry.csv`（80 帧，历时 `16.645s`，原始 RMS `3.9282°`，相对 `-2.012°` 偏置 RMSE `3.1371°`）
- `raw/generate_4_8_figures.py`（未覆写上述已批准原件）
