# 单元 3-10 多模态资源与来源说明（2026 版综合实验）

> 现行课程标题：`3-10 综合实验：闭环频域指标、三频段塑造与三域映射收束`
> 契约版本：`contract_version: 2`（13 幕，5400 秒）

## 一、现行有效配图与复现说明（如实登记）

| 文件 | 落点 | 说明 | 可复现管线覆盖范围 |
| --- | --- | --- | --- |
| `media/processed/3-10-fig-01-closed-loop-specs-and-three-bands.webp` | `handout`（1.1–2）/ `step-05` | (a) 闭环频域指标 `M(0), Mr, ωb` 与信号频窗；(b) 开环三频段划分；(c) `S/T` 频段分离与水床效应 | **部分覆盖说明**：当前 `media/raw/generate_2026_figures.m`（CSV 写入 `raw/generated-data/`）+ `render_2026_figures.py`（核验图写入 `raw/generated-data/verify-preview/3-10-fig-01-verify.png`）复现核验闭环 `T0`、开环 `L0` 与 `S/T` 分离曲线；三频段色带标注成品保留既有已批准成品图（未覆写哈希）。 |
| `media/processed/3-10-fig-02-three-domain-and-co2-perturbation.webp` | `handout`（3–4.2）/ `step-09` | (a) 弹性模态 `ωf=4 rad/s` 下 `K*=14.625 vs 36` 失稳反例；(b) CO2 四角点阶跃包络；(c) 同向摄动路径指标越界时序 | **部分覆盖说明**：核验脚本复现 `3-10-fig-02-verify.png` 覆盖弹性模态阶跃对比与 CO2 四角点包络；同向越界时序与插图排版保留既有已批准成品图（未覆写哈希）。 |

**已批准成品 SHA-256（未覆写）**：
- `3-10-fig-01-closed-loop-specs-and-three-bands.webp`: `2e55b50fab27e579d9c266edd47303a78465f0d0abc6fbcc959a14c84c50a546`
- `3-10-fig-02-three-domain-and-co2-perturbation.webp`: `bdf7bf6c7c66527f5edff37e672325b54ad67d62d417347b5c471d0073685834`
- `3-10-fig-01-closed-loop-specs-and-three-bands.pdf`: `d326ae0a8f633cab25c4f7d97769cbc4464ac28010929a8210ec3f5890233921`
- `3-10-fig-02-three-domain-and-co2-perturbation.pdf`: `cc8cab68f795a8c0c0a287c0acbc12a6bd69b6873a40513b23e470fd91778c1f`

## 二、原生矢量与实时计算组件

- `step-01`：`content.figure` 原生 `pipeline`（3 行流程管线）
- `step-02`：`content.figure` 原生 `roadmap`（4 阶实验路线图）
- `step-04`：`content.formula` 动态公式剧场（3 行精简 Token 高亮）
- `step-08`：`compute.panel` 共享实验台 `bode_nyquist_lab`（Rust WASM 实时计算五阶含弹性模态模型 `Lf(s)=16K*/[s(s+2)(s+6)(s²+0.8s+16)]`，三元组 `gainRange: [5, 40, 0.5]`，5 拍 `K*=10, 14.625, 24, 30, 36`）
- `step-11`：`content.rich` MATLAB / GNU Octave 双兼容 10 行核心脚本（3 拍高亮）
- `step-13`：`content.figure` 原生 `infograph`（4 象限全景总结图）
