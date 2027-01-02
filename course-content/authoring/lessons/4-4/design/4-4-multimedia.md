# 4-4 多模态与媒体资产清单（2026 精简重构版）

- **课次**：`4-4`（`unit-4-4-fixed-structure-optimization-modeling`）
- **标题**：`4-4 经典串联校正设计：校正网络机理、Bode 频域整形、期望特性与根轨迹配置`
- **更新口径**：2026 平衡化重构版 Classroom 2.0 课程正式媒体仅采用下列 2 组重绘教学成品图（4 份 WebP/PDF 文件），并隔离全部历史旧版 PNG 与待重制 Notebook 音视频/课件资产（`superseded_pending_regeneration`）。

## 1. 2026 版正式使用成品图（SHA-256 锁定）

| 资产文件 | 用途 / 落点幕次 | SHA-256 |
| --- | --- | --- |
| `media/processed/4-4-fig-01-series-networks-and-root-locus.webp` | `step-05` 精读（超前/滞后/滞后-超前三大串联网络 Bode 特性、根轨迹角亏平分线与近原点偶极子几何、陷波器抑振预览） | `6774cc1a25c486502978a6f14edf4387ca63968575ee6822f94716f923f5ad58` |
| `media/published/4-4-fig-01-series-networks-and-root-locus.pdf` | 讲义印刷矢量配套版（同 `fig-01`） | `05f23ac58bffca72bc4730e939883d1f4270cc8177387f6a04f522b38f5c1f6d` |
| `media/processed/4-4-fig-02-bode-desired-and-notch.webp` | `step-09` 揭晓（Bode 串联超前 $\omega_m$ 对齐与滞后避相、典型 I/II 型期望对数特性折中、滞后-超前胡寿松例 6-6 对比） | `0d4a1f1fe8e945af0261aba9c0b29e7f8cd552c6e83d01a8ecb6c6138b71637f` |
| `media/published/4-4-fig-02-bode-desired-and-notch.pdf` | 讲义印刷矢量配套版（同 `fig-02`） | `91c519aa7b3c29869bec461be49d83a88619a28d6ed22c1aa3651fe413136859` |

## 2. 生成与独立核验脚本

- **成品出图与数值核验脚本**：`media/raw/generate_4_4_figures.py` 与 `media/raw/generate_4_4_data.m`（GNU Octave / Python 双复算，覆盖例 4-4-1 超前对齐、滞后避相、滞后-超前胡寿松例 6-6、典型 I/II 型期望特性、角亏平分线法、近原点偶极子与陷波器频率下漂反例）。
- **原生矢量组件与交互实验**：
  - `step-02`：`roadmap` 四阶段路线图
  - `step-04`：`content.formula` 三大串联网络标准化传函与最大超前角公式剧场
  - `step-08`：`compute.panel` 积分惯性对象 $G_0(s)=10k/[s(0.5s+1)]$ 串联超前实时对比实验台（`bode_nyquist_lab`，4 拍）
  - `step-11`：`content.rich` GNU Octave 10 行核心复算脚本（`lab4_4_series_compensation.m`）
  - `step-13`：`infograph` 四象限总结图

## 3. 已隔离的历史旧版资产（`superseded_pending_regeneration`）

- **旧版 Notebook 多模态资产**：`4-4-audio.m4a`、`4-4-course.mp4`、`4-4-slides.pdf`、`4-4-info.webp` 及 `4-4-notebook-transcripts.md`（原内容混杂旧版 PID 与无约束优化叙事，已在 `4-4-media.md` 标为 `superseded_pending_regeneration` 并从活跃运行态与 AI 检索排除，待讲义定稿后统一重制）。
- **已清理/隔离的旧版数值图**：原 `4-4-fig-01-root-locus-pid-and-zn.*`、`4-4-fig-02-bode-series-and-notch.*` 及早期无约束优化历史 PNG 均不再挂载。
