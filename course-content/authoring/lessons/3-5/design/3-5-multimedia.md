# 多模态资源设计 | 单元 3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析

本单元新版活跃媒体资产服务于 2026 新版大纲《3-5：灵敏度函数 S/T 约束、系统型别与稳态精度综合分析》。既有活跃成图 `3-5-fig-01-*.png/.pdf` 与 `3-5-fig-02-*.png/.pdf` 在 2026 讲义定稿阶段由 Matplotlib PDF backend 渲染输出（原成图脚本未归档）；现已补齐覆盖全部 4 幅子图的 GNU Octave 复核脚本 `media/raw/generate_2026_figures.m`（导出 4 份数据 CSV 至 `media/raw/generated-data/`）及消费该数据的重建脚本 `media/raw/render_2026_figures.py`。

## 一、2026 版活跃运行态资源清单

| 编号 | 资源 / 组件 | 类型 | 引用位置 | 资源作用 |
|:---:|---|---|---|---|
| 1 | `3-5-fig-01-sensitivity-noise-cruise.webp`（含 `.pdf` 矢量版） | Matplotlib 渲染成图（附 Octave+Matplotlib 完整复现链） | `handout` §1；`interactive-page` `step-05`, `step-07` | (a) 标杆 `P=1/(s+1), C=9` 的 `|S|, |T|, |CS|` 频域对照；(b) 阶跃负载 `-0.2` 与 `-20%` 有限摄动开闭环对比 |
| 2 | `3-5-fig-02-disturbance-integrator-cascade.webp`（含 `.pdf` 矢量版） | Matplotlib 渲染成图（附 Octave+Matplotlib 完整复现链） | `handout` §2–§3；`interactive-page` `step-09`, `step-10` | (a) 同极点 `s^2+s+9=0` 下扰动点上游 vs 下游积分稳态误差；(b) 串级快速副环抑制二次扰动（`0.361 → 0.033`） |
| 3 | 远洋船舶定速巡航工程权衡实验台（`scene: "ship_cruise_static_lab"`） | 平台内置实时计算面板 | `interactive-page` `step-08` | 实测固定开环、纯比例 `K=4.5/10` 与扰动前馈+温和反馈 4 拍的逆风掉速与噪声指令突变权衡 |
| 4 | 原生矢量 `pipeline` / `roadmap` / `infograph` SVG | Classroom 2.0 原生矢量模块 | `interactive-page` `step-01`, `step-02`, `step-13` | 展示课前导入桥接、四阶段路线图与四象限全景总结 |

## 二、历史归档资产隔离声明

- 目录中既有旧“零点引入与动态改善”版留存文件 `3-5-info.png`、`3-5-cover-comic.png`、`3-5-md-01-pd-rate-structure.png`、`3-5-rl-01..05-*.png`、`3-5-slides.pdf`、`3-5-intro-video.mp4`、`3-5-course.mp4`、`3-5-audio.m4a` 及早期 `media/raw/generate_plot_data.m`、`media/raw/render_figures.py` 等均为 2026 改版前历史归档资产。按仓库规则保留原历史文件不做改写，本 2026 版互动课堂（全 13 幕）、讲义与 `UNIT_3_5_MEDIA_BY_STEP_ID` 均**不引用、不展示**上述旧媒体资产。
