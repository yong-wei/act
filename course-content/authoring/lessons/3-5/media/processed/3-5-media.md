# 3-5 多媒体资产说明

## 一、2026 版活跃运行资产

1. `3-5-fig-01-sensitivity-noise-cruise.webp`（及同源 `.pdf`）：既有活跃成图由 Matplotlib PDF backend 渲染输出（原成图脚本未归档）；完整数值复核与重建由 `media/raw/generate_2026_figures.m`（导出 `2026-bode-st.csv`、`2026-cruise-step.csv`）及 `media/raw/render_2026_figures.py` 承担。(a) 标杆 `P=1/(s+1), C=9` 的 `|S|, |T|, |CS|` 频域对照；(b) 同工作点负载 `-0.2` 与 `-20%` 对象摄动的开闭环响应对比。
2. `3-5-fig-02-disturbance-integrator-cascade.webp`（及同源 `.pdf`）：既有活跃成图由 Matplotlib PDF backend 渲染输出（原成图脚本未归档）；完整数值复核与重建由 `media/raw/generate_2026_figures.m`（导出 `2026-disturbance-int.csv`、`2026-cascade-step.csv`）及 `media/raw/render_2026_figures.py` 承担。(a) 同极点 `s^2+s+9=0` 下上游 `G1=9/s` vs 下游 `G2=1/[s(s+1)]` 扰动稳态误差对比；(b) 串级快速副环（含 `10/9` 预标定）抑制二次扰动峰值 `0.361 → 0.033`。
3. 课堂实时实验：远洋船舶定速巡航工程权衡实验台（`scene: "ship_cruise_static_lab"`），对比固定开环、纯比例 `K=4.5/10` 与扰动前馈+反馈的逆风掉速与噪声控制量冲突。

## 二、历史归档资产隔离声明

- 目录中既有旧“零点引入与动态改善”版留存图像、幻灯片、音视频文件以及早期脚本均属 2026 改版前历史档案留存；新版 2026 版 3-5 互动课程（全 13 幕）与讲义均不引用、不展示上述旧资产，总结幕使用原生矢量 SVG 信息图。
