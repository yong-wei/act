# 4-6 多模态与媒体资产清单（2026 精简重构版）

- **课次**：`4-6`（`unit-4-6-fixed-structure-boundary-structural-encoding`）
- **标题**：`4-6 前沿工程设计范式：多目标约束权衡、多工况热启动寻优与 AI 合规复核`
- **更新口径**：2026 平衡化重构版 Classroom 2.0 课程正式媒体仅采用下列 2 组已批准教学成品图（4 份 WebP/PDF 文件），并隔离全部历史旧版 PNG 与待重制 Notebook 音视频/课件资产（`superseded_pending_regeneration`）。

## 1. 2026 版正式使用成品图（SHA-256 锁定）

| 资产文件 | 用途 / 落点幕次 | SHA-256 |
| --- | --- | --- |
| `media/processed/4-6-fig-01-pareto-multiscenario-and-opt.webp` | `step-05` 精读（名义可行 Pareto 前沿 vs $\{S_0,S_+,S_-\}$ 多工况筛选重算前沿、$P_4$ 漂移出局与 $P_2\to P_{\mathrm{rob}}$ SLSQP 热启动收敛轨迹） | `f86958a624d2f8b9c681a00f55fb0607c69558c577184548ec0e972eb25e245f` |
| `media/published/4-6-fig-01-pareto-multiscenario-and-opt.pdf` | 讲义印刷矢量配套版（同 `fig-01`） | `a415546b5aa2dc108e9f544c825f9ac21039ef7ecfee41a6b159e7702371dd3e` |
| `media/processed/4-6-fig-02-ai-compliance-and-counterexamples.webp` | `step-09` 揭晓（AI 辅助设计五要素输入契约与四道强制合规闸门，及非正则 PD 高频爆噪与 RHP 极点对消内部发散反例） | `2a64db5076c8ed4f1bb7cfc5a609fc80eca0f026d26d04188d334c33bc63c79a` |
| `media/published/4-6-fig-02-ai-compliance-and-counterexamples.pdf` | 讲义印刷矢量配套版（同 `fig-02`） | `c37167062a6c071d46d64feee3cc3003a30fc58cd6c28fffaf0daa88fbbdf7a1` |

## 2. 生成与独立核验脚本

- **成品出图与寻优核验脚本**：`media/raw/generate_4_6_figures.py` 与 `media/raw/generate_4_6_data.m`（Python/SciPy SLSQP + GNU Octave 独立验证，覆盖光滑参考 $\dot{u}(0^+)$、$P_1\sim P_4$ 与 $P_{\mathrm{rob}}$ 在 $\{S_0,S_+,S_-\}$ 三工况七项硬约束校验、坏初值与 Z-N 初值越界分析、以及两项 AI 违规反例）。
- **原生矢量组件与交互实验**：
  - `step-02`：`roadmap` 四阶段路线图
  - `step-04`：`content.formula` 约束综合与优化热启动三条核心式
  - `step-08`：`compute.panel` 三阶积分标杆对象 $P_0(s)=k/[s(s+1)(0.2s+1)]$ 裕度与超调权衡实时实验台（`bode_nyquist_lab`，4 拍）
  - `step-10`：`dual-compare` 缺陷 AI 候选器贯穿四道闸门留痕与合规留余解对照
  - `step-11`：`content.rich` GNU Octave 10 行核心复算脚本（`lab4_6_multiscenario_and_ai_audit.m`）
  - `step-13`：`infograph` 四象限总结图

## 3. 已隔离的历史旧版资产（`superseded_pending_regeneration`）

- **旧版 Notebook 多模态资产**：`4-6-audio.m4a`、`4-6-course.mp4`、`4-6-slides.pdf`、`4-6-info.webp` 及 `4-6-notebook-transcripts.md`（原内容混有已迁往 `4-4` 的典型 I/II 型期望特性主讲段，已在 `4-6-media.md` 标为 `superseded_pending_regeneration` 并从活跃运行态与 AI 检索排除，待定稿后重制）。
- **已删除/隔离的旧版图件**：原 `4-6-fig-01-pareto-desired-bode-and-opt.*` 与早期驱逐舰迁移/GA/PSO 历史 PNG 均不再挂载。
