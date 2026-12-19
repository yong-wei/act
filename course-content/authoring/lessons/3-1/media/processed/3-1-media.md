# 3-1-fig-01-routh-region-and-boundary.webp

- 分段参数稳定域与纯延迟超越对象禁区对照图：(a) 标杆三阶回路 $G(s)=K(s+1)/[s(Ts+1)(2s+1)]$ 在 $(T,K)$ 平面上当 $T\le 2$ 全正增益稳定、当 $T>2$ 收窄出 $K_c=(T+2)/(T-2)$ 临界振荡边界；(b) 纯延迟 $e^{-\tau s}$ 精确超越界限与 Padé [1/1]、[2/2] 有理近似误判陷阱区对比。
- 本地 2026 真源配图：`media/processed/3-1-fig-01-routh-region-and-boundary.webp`

# 3-1-fig-02-shifted-axis-relative-stability.webp

- 虚轴左移相对稳定检验与暂态衰减对比图：(a) $s=z-\sigma$ 移轴准线 $\mathrm{Re}(s)=-\sigma$ 仅收紧检测门槛、不改变物理极点；(b) 系统 A（$-0.3\pm j1.98$）与系统 B（$-1.3\pm j1.52$）阶跃暂态偏差 $|y(t)-y_\infty|$ 与衰减参考线 $e^{-0.2t},e^{-1.0t}$ 实证对比。
- 本地 2026 真源配图：`media/processed/3-1-fig-02-shifted-axis-relative-stability.webp`

# 3-1-handout.md

- 2026 版《3-1 有限阶劳斯—赫尔维茨稳定判据与参数稳定域》正式讲义，覆盖线性系统稳定充要条件与全局特性、系数严格同号必要条件、赫尔维茨与劳斯表构造、有限阶与纯延迟超越边界、$\varepsilon\to 0^+$ 与全零行辅助方程、$(K,T)$ 双参数分界分析、虚轴左移 $s=z-\sigma$ 相对稳定储备及 Octave 互验脚本。
