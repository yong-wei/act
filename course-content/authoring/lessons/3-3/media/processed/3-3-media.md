# 3-3 多媒体资产说明

## 一、2026 版活跃运行资产

1. `3-3-fig-01-zero-pole-effects-and-region.webp`（及同源 `.pdf`）：GNU Octave 仿真生成，(a) 对比基准二阶 $\Phi_0$ 与附加负实极点（$-2, -5$）、左半闭环零点（$s_z=-1.5$）及右半闭环零点（$s_z=+1.5$）共五条曲线的单位阶跃响应（左半零点 $s_z=-3$、`21.71%` 为正文解析复算及下一幕实验台对照点，未绘入该静态图）；(b) 二阶近似指标（$\sigma\%\le 16.3\%, t_{s5}\le 2.5\text{s}, t_p\le 1.2\text{s}$）向复 $s$ 平面可行靶区的几何交集映射。
2. `3-3-fig-02-dominant-three-step-counterexamples.webp`（及同源 `.pdf`）：GNU Octave 仿真生成，(a) 四阶标杆 $\Phi_{\mathrm{bm}}(s)$ 尾一保静增益降阶对比完整模型及错删因子导致的 $50\%$ 稳态失真；(b)–(d) 三大经典失效反例对比。
3. 课堂实时实验：`control-stage-lab` 复用 `pole_zero_explorer` 场景（`hideMargins: true`），基于系统 Rust WASM 内核实时联动调控 LHP 零点 $z\in[0.6,10.0]$ 与阻尼比 $\zeta\in[0.15,1.40]$。

## 二、历史归档资产隔离声明

- 目录中既有旧版遗留文件 `3-3-info.png`、`3-3-cover-comic.png`、`3-3-slides.pdf`、`3-3-intro-video.mp4`、`3-3-course.mp4`、`3-3-audio.m4a` 及 `raw/3-3-generate-*` 脚本属于 2026 改版前旧根轨迹课次历史留存；新版 2026 版 3-3 互动课程（全 13 幕）与讲义均不引用、不展示上述旧资产，总结幕使用原生矢量 SVG 信息图。
