# 多模态资源设计 | 单元 3-3：闭环零极点效应、主导极点近似与失效反例三步闭环

本单元新版活跃媒体资产服务于 2026 新版大纲《3-3：闭环零极点效应、主导极点近似与失效反例三步闭环》，全部控制仿真图统一由 GNU Octave 与平台 Rust WASM 内核生成或实时计算。

## 一、2026 版活跃运行态资源清单

| 编号 | 资源 / 组件 | 类型 | 引用位置 | 资源作用 |
|:---:|---|---|---|---|
| 1 | `3-3-fig-01-zero-pole-effects-and-region.webp`（含 `.pdf` 矢量版） | Octave/PDF 双模核心图 | `handout` §1–§2；`interactive-page` `step-05`, `step-07` | (a) 基准二阶 $\Phi_0$ 与附加实极点 $p=2,5$、左半零点 $s_z=-1.5$ 及右半零点 $s_z=+1.5$ 阶跃族；(b) 二阶指标向 $s$ 平面可行域几何映射 |
| 2 | `3-3-fig-02-dominant-three-step-counterexamples.webp`（含 `.pdf` 矢量版） | Octave/PDF 双模核心图 | `handout` §3；`interactive-page` `step-09`, `step-10` | (a) 四阶标杆尾一保静增益降阶对比完整模型及错删失真；(b)–(d) 三大经典失效反例 |
| 3 | `control-stage-lab`（`scene: "pole_zero_explorer"`，`hideMargins: true`） | Rust WASM 实时仿真面板 | `interactive-page` `step-08` | 固定 $\omega_n=2\,\text{rad/s}$，实时调控 $z\in[0.6,10.0]$ 与 $\zeta\in[0.15,1.40]$ |
| 4 | 原生矢量 `pipeline` / `roadmap` / `infograph` SVG | Classroom 2.0 原生矢量模块 | `interactive-page` `step-01`, `step-02`, `step-13` | 展示三步闭环桥接结构、四阶段路线图与四象限全景总结 |

## 二、历史归档资产隔离声明

- 目录中既有 `3-3-info.png`、`3-3-cover-comic.png`、`3-3-slides.pdf`、`3-3-intro-video.mp4`、`3-3-course.mp4`、`3-3-audio.m4a` 均属于 2026 改版前旧“根轨迹完整法则”课次的历史归档文件。按仓库规则保留原历史文件不做改写，本 2026 版《3-3：闭环零极点效应、主导极点近似与失效反例三步闭环》互动课堂（全 13 幕）、讲义与 `UNIT_3_3_MEDIA_BY_STEP_ID` 均**不引用、不展示**上述旧媒体资产。
