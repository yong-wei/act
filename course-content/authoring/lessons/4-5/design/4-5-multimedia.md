# 4-5 多模态与媒体资产清单（2026 精简重构版）

- **课次**：`4-5`（`unit-4-5-constraint-aware-parameter-optimization`）
- **标题**：`4-5 实用 PID 控制、经典整定、工程失配边界与选型决策`
- **更新口径**：2026 平衡化重构版 Classroom 2.0 课程正式媒体仅采用下列 2 组重绘教学成品图（4 份 WebP/PDF 文件），彻底清除已裁撤的卡里托诺夫/IMC/小增益/QFT 旧图与 CSV，并隔离旧版 Notebook 音视频/课件资产（`superseded_pending_regeneration`）。

## 1. 2026 版正式使用成品图（SHA-256 锁定）

| 资产文件 | 用途 / 落点幕次 | SHA-256 |
| --- | --- | --- |
| `media/processed/4-5-fig-01-practical-pid-and-tuning.webp` | `step-05` 精读（实用 PID 三道工程防护：不完全微分 $N=10$、微分先行压低初值、遇限停积前导及 Z-N / 频域解析 PID 阶跃对比） | `540e41a424669576b6970c4302bc7efd2da7d7c18f95f3fbe64668917017aac7` |
| `media/published/4-5-fig-01-practical-pid-and-tuning.pdf` | 讲义印刷矢量配套版（同 `fig-01`） | `f63da89b600f8131e8941ece049ea4242cb754cbd6bf2f2bb27d252a88b5ab0d` |
| `media/processed/4-5-fig-02-mismatch-and-sim2real-residuals.webp` | `step-09` 揭晓（同一实用滤波 PID 叠加 $+30\%$ 增益漂移、一阶寄生惯性 $T_a=0.15\,\text{s}$ 与纯延时 $\tau_d=0.15\,\text{s}$ 的退化演化，以及大型邮轮高保真与 Car Lab 实车虚实残差对照） | `c6af05931f14f661363f10d35f48227c0fbeed4be4148b07a0af3d6b409b35e8` |
| `media/published/4-5-fig-02-mismatch-and-sim2real-residuals.pdf` | 讲义印刷矢量配套版（同 `fig-02`） | `5c4d0b1ab43bbae0c7040a7fb1e70d3fb2f31f215165a93b5983ac4a01f0b6d9` |

## 2. 生成与独立核验脚本

- **成品出图与数值核验脚本**：`media/raw/generate_4_5_figures.py` 与 `media/raw/generate_4_5_data.m`（GNU Octave / Python 双复算，覆盖 Z-N1/Z-N2、频域 PID 滤波掉角 $50.00^\circ\to 34.90^\circ$、三阶段工程失配扣角至 $-5.36^\circ$ 发散与双实体残差标杆）。
- **原生矢量组件与交互实验**：
  - `step-02`：`roadmap` 四阶段路线图
  - `step-04`：`content.formula` 实用 PID 防护与失配扣角三条核心式
  - `step-08`：`compute.panel` 积分惯性对象 $P_0(s)=2k/[s(s+1)]$ 增益漂移与裕度退化实时实验台（`bode_nyquist_lab`，4 拍）
  - `step-10`：`native-table` 经典控制器五维选型决策矩阵（表 4-5-4）
  - `step-11`：`content.rich` GNU Octave 10 行核心复算脚本（`lab4_5_pid_and_mismatch.m`）
  - `step-13`：`infograph` 四象限总结图

## 3. 已隔离的历史旧版资产（`superseded_pending_regeneration`）

- **旧版 Notebook 多模态资产**：`4-5-audio.m4a`、`4-5-course.mp4`、`4-5-slides.pdf`、`4-5-info.webp` 及 `4-5-notebook-transcripts.md`（原内容涉及已裁撤的卡里托诺夫/IMC/QFT，已在 `4-5-media.md` 标为 `superseded_pending_regeneration` 并彻底排除出运行态媒体与 AI 检索）。
- **已删除/隔离的旧版图件与 CSV**：原 `4-5-fig-01-uncertainty-and-kharitonov.*`、`4-5-fig-02-small-gain-and-qft-templates.*`、`verify_4_5_{kharitonov,imc_sg,qft}.csv` 与早期历史 PNG 均已退出活跃路径。
