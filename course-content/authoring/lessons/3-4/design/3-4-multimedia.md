# 多模态资源设计 | 单元 3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界

本单元新版活跃媒体资产服务于 2026 新版大纲《3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界》。既有活跃成图 `3-4-fig-01-*.png/.pdf` 与 `3-4-fig-02-*.png/.pdf` 在 2026 讲义定稿阶段由 Matplotlib PDF backend 3.11.2 渲染输出（原成图脚本未归档）；现已补齐覆盖全部 6 个子图曲线数据的 GNU Octave 复现与交叉验证脚本 `media/raw/generate_2026_figures.m`（导出 4 份完整数据 CSV 至 `media/raw/generated-data/`）及消费该数据的 Matplotlib 重建脚本 `media/raw/render_2026_figures.py`，可在不改动既有定稿哈希的前提下完整复现 6 幅子图。

## 一、2026 版活跃运行态资源清单

| 编号 | 资源 / 组件 | 类型 | 引用位置 | 资源作用 |
|:---:|---|---|---|---|
| 1 | `3-4-fig-01-pd-tach-carl-sensitivity.webp`（含 `.pdf` 矢量版） | Matplotlib 3.11.2 渲染成图（附 Octave+Matplotlib 完整复现链） | `handout` §2；`interactive-page` `step-05`, `step-07` | (a) 标杆 `1/[s(s+1)]` 误差 PD vs 测速与三阶迁移；(b) 三阶 `L0` 零点左拉 vs 极点右推轨迹；(c) Car Lab 归一化内环 `1/(s^2-1)` 负反馈镇定 |
| 2 | `3-4-fig-02-conditional-dipole-marine.webp`（含 `.pdf` 矢量版） | Matplotlib 3.11.2 渲染成图（附 Octave+Matplotlib 完整复现链） | `handout` §4；`interactive-page` `step-09`, `step-10` | (a) 条件稳定窗口 `(1, 3)` 与两次虚轴穿越；(b) 近原点偶极子 `b=10` 短时放大与 `-0.01105` 长尾；(c) 船舶航向/稳定平台超前零点左拉与 `ζ=0.7071` 工作点 |
| 3 | 共享根轨迹零点整形实时实验台（`scene: "root_locus_lab"`，`hideMargins: true`） | 平台内置实时仿真面板 | `interactive-page` `step-08` | 固定三阶基准 `s(s+3)(s+4)`，实时联动开环零点 `z∈[0.5,6.0]` 与增益 `K∈[2.0,80.0]` 绘制 3 支根轨迹与单位阶跃 |
| 4 | 原生矢量 `pipeline` / `roadmap` / `infograph` SVG | Classroom 2.0 原生矢量模块 | `interactive-page` `step-01`, `step-02`, `step-13` | 展示课前导入桥接、四阶段路线图与四象限全景总结 |

## 二、历史归档资产隔离声明

- 目录中既有旧“根轨迹读图与对象化验证”版留存文件 `3-4-info.png`、`3-4-cover-comic.png`、`3-4-bode-compare.png`、`3-4-step-compare.png`、`3-4-conditional-stability-window.png`、`3-4-dominant-pole-selection.png`、`3-4-gain-conversion-card.png`、`3-4-generalized-root-locus*.png`、`3-4-local-feedback-block.png`、`3-4-root-locus-*.png`、`3-4-turning-track-*.png`、`3-4-slides.pdf`、`3-4-intro-video.mp4`、`3-4-course.mp4`、`3-4-audio.m4a` 及早期 `media/raw/generate_figures.m`、`media/raw/render_figures.py` 等均为 2026 改版前历史归档资产。按仓库规则保留原历史文件不做改写，本 2026 版《3-4：附加零极点轨迹整形、等阻尼定参与条件稳定边界》互动课堂（全 13 幕）、讲义与 `UNIT_3_4_MEDIA_BY_STEP_ID` 均**不引用、不展示**上述旧媒体资产。
