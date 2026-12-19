# 3-4 多媒体资产说明

## 一、2026 版活跃运行资产

1. `3-4-fig-01-pd-tach-carl-sensitivity.webp`（及同源 `.pdf`）：既有活跃成图由 Matplotlib PDF backend 3.11.2 渲染输出（原成图脚本未归档）；完整数值复核与重建由 `media/raw/generate_2026_figures.m`（导出 `2026-step-compare.csv`、`2026-rlocus-branches.csv`）及 `media/raw/render_2026_figures.py` 承担。(a) 对比标杆 $1/[s(s+1)]$ 在误差 PD 与测速局部负反馈及三阶模型下的阶跃演化；(b) 三阶 $L_0=K/[s(s+3)(s+4)]$ 附加零点左拉与附加极点右推轨迹；(c) 归一化 Car Lab 平衡内环 $1/(s^2-1)$ 测速镇定轨迹。
2. `3-4-fig-02-conditional-dipole-marine.webp`（及同源 `.pdf`）：既有活跃成图由 Matplotlib PDF backend 3.11.2 渲染输出（原成图脚本未归档）；完整数值复核与重建由 `media/raw/generate_2026_figures.m`（导出 `2026-rlocus-branches.csv`、`2026-dipole-short.csv`、`2026-dipole-long.csv`、`2026-step-compare.csv`）及 `media/raw/render_2026_figures.py` 承担。(a) 条件稳定窗口 $(1,3)$ 与两次穿越虚轴；(b) 近原点偶极子 $b=10$ 短时（$0\text{–}5\,\text{s}$）近似与长时（$0\text{–}400\,\text{s}$）新增慢极点 $-0.01105$ 长尾对照；(c) 船舶航向/稳定平台引入 $(1+s/14)$ 轨迹左移与 $\zeta=0.7071$ 工作点定参。
3. 课堂实时实验：共享根轨迹零点整形实时实验台（`hideMargins: true`），基于平台内置数值内核固定基准分母 $s(s+3)(s+4)$ 实时调节开环零点 $z\in[0.5,6.0]$ 与增益 $K\in[2.0,80.0]$。

## 二、历史归档资产隔离声明

- 目录中既有旧“根轨迹读图与对象化验证”版留存图像、幻灯片、音视频文件以及早期 `media/raw/generate_figures.m` / `media/raw/render_figures.py` 等均属 2026 改版前历史档案留存；新版 2026 版 3-4 互动课程（全 13 幕）与讲义均不引用、不展示上述旧资产，总结幕使用原生矢量 SVG 信息图。
