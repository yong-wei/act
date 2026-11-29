<!-- handout-edition: interactive -->
<!-- handout-subtitle: 给单位阶跃响应装上四把精准量尺，直接把复平面极点坐标读成工程时域品质 -->

# 2-2 | 时域响应基础——从响应曲线到动态性能指标

<!-- step-sync: step-01, step-02, step-03, step-04 -->

## 一、稳定只是及格线：为什么工程师最先盯着阶跃响应？

拿到一个闭环传递函数，首先必须确保它稳定，可实际操舵验收关心的是「转得有多利落」：航向角从 $0^\circ$ 切换到 $30^\circ$，是半分钟才慢吞吞靠过去，还是猛冲到 $42^\circ$ 再左右来回晃荡？这两种截然不同的工程体验，在阶跃时域图上立刻原形毕露。

在各种输入信号里，**单位阶跃 $r(t)=1(t)$** 之所以成为时域标准试金石，原因很直接：突变的跳变沿同时考验系统对高频瞬变的起步能力与对稳态常值的跟踪精度，而且在数学与实船操舵台上最容易统一复现。

:::diagram{id="diag-2-2-inputs" ref="2-2-test-inputs-overview" caption="典型测试输入信号（脉冲、阶跃、斜坡）的物理体检分工与四大时域指标出口"}
:::

先用最干净的一阶惯性系统 $G(s) = \frac{K}{Ts + 1}$（$T > 0$）树立第一把量尺。施加单位阶跃 $R(s)=1/s$ 后，部分分式展开与反变换给出：

$$c(t) = K\bigl(1 - e^{-t/T}\bigr), \qquad t \ge 0$$

只要把 $t = T$ 代入，立即锁定一条与增益 $K$ 无关的铁律：$c(T) = (1 - e^{-1})K \approx 0.6321\,K$。想算它何时彻底进入稳态误差带？由 $e^{-t_s/T} = 0.05$ 或 $0.02$ 可知，$\pm 5\%$ 误差带的精确调节时间为 $-\ln(0.05)T \approx 2.996\,T \approx 3T$，$\pm 2\%$ 精确调节时间为 $-\ln(0.02)T \approx 3.912\,T$（工程估算常简记为 $4T$）。点击词条或拖动滑块在下方验证：{{param|2-2-first-order-lab|K=1.0,T=1.5|默认 T=1.5 s（3.91T ≈ 5.87 s）}}、{{param|2-2-first-order-lab|K=1.0,T=0.6|快速 T=0.6 s（3.91T ≈ 2.35 s）}}、{{param|2-2-first-order-lab|K=2.0,T=2.5|高增益慢滞后 K=2.0, T=2.5 s}}。

:::lab{id="2-2-first-order-lab" scene="first_order_anchor" title="一阶系统实时锚点台：G(s) = K / (Ts + 1)" caption="拖动 K 与时间常数 T：无论如何改变参数，t = T 时刻曲线总精准落在 0.6321 K 处，T 越小整条曲线收敛越快" params="K=1.0,T=1.5"}
preset: 默认标准 (K=1.0, T=1.5) | K=1.0,T=1.5 | t=1.5 s 达 0.632，±2% 调节时间约 5.87 s
preset: 敏捷响应 (K=1.0, T=0.6) | K=1.0,T=0.6 | t=0.6 s 达 0.632，±2% 调节时间约 2.35 s
preset: 慢速大惯性 (K=2.0, T=2.5) | K=2.0,T=2.5 | 终值升为 2.0，±2% 调节时间约 9.78 s
:::

---

<!-- step-sync: step-05, step-06, step-07 -->

## 二、标准二阶系统四态谱与四大动态指标推导

一阶系统永远单调爬升，解释不了「先冲过头、再摆回来」的振荡。为此引入标准无零点单位静态增益二阶系统：

$$\Phi(s) = \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}$$

这里**无阻尼自然频率 $\omega_n$** 负责缩放整条时间轴的快慢尺度，而**阻尼比 $\zeta$** 掌管系统到底冲得多猛。随 $\zeta$ 从 $0$ 逐步放大，响应按极点分布分成清晰四族：$\zeta=0$ 为虚轴极点等幅不衰减振荡；$0 < \zeta < 1$ 为左半平面共轭复极点衰减振荡（**欠阻尼**，工程最常见）；$\zeta = 1$ 为负实轴二重极点（**临界阻尼**，无超调条件下最敏捷）；$\zeta > 1$ 为两个相异负实极点（**过阻尼**，单调但偏慢）。

:::diagram{id="diag-2-2-families" ref="2-2-second-order-families" caption="固定 ωn = 5 rad/s 时，阻尼比 ζ 从 0 到 1.5 的闭环极点迁移与四态阶跃响应家族对照（点击图例可切换曲线）"}
:::

直接在下面极点—波形双联实验台拖拽左图 `×` 极点，或切换参数预设：{{param|2-2-second-order-lab|zeta=0.40,wn=5.00|例题一欠阻尼 (ζ=0.40, ωn=5.00)}}、{{param|2-2-second-order-lab|zeta=0.50,wn=4.00|适中阻尼 (ζ=0.50, ωn=4.00)}}、{{param|2-2-second-order-lab|zeta=0.71,wn=4.00|黄金阻尼近似 (ζ=0.71, ωn=4.00)}}、{{param|2-2-second-order-lab|zeta=1.00,wn=4.00|临界无超调 (ζ=1.00, ωn=4.00)}}。

:::lab{id="2-2-second-order-lab" scene="second_order_spectrum" title="标准二阶系统 s 平面极点 ↔ 时域波形双联直拖实验" caption="拖动左图 s 平面共轭极点，或微调阻尼比 ζ 与 ωn（步长 0.01），实时读出 tr（首次达终值时间）、Mp 与 ±2% 调节时间 ts" params="zeta=0.40,wn=5.00"}
preset: 例题一欠阻尼 (ζ=0.40, ωn=5.00) | zeta=0.40,wn=5.00 | Mp ≈ 25.4%，tp ≈ 0.685 s，精确 ts(2%) ≈ 1.68 s
preset: 工程常用基准 (ζ=0.50, ωn=4.00) | zeta=0.50,wn=4.00 | Mp ≈ 16.3%，精确 ts(2%) ≈ 2.02 s（4/σ = 2.00 s）
preset: 黄金阻尼附近 (ζ=0.71, ωn=4.00) | zeta=0.71,wn=4.00 | Mp ≈ 4.2%，精确 ts(2%) ≈ 1.49 s
preset: 临界无超调 (ζ=1.00, ωn=4.00) | zeta=1.00,wn=4.00 | 重根 s = -4，零超调，±2% 调节时间约 1.46 s
:::

在欠阻尼区间（$0<\zeta<1$）下，记阻尼实部 $\sigma = \zeta\omega_n$、阻尼振荡频率 $\omega_d = \omega_n\sqrt{1-\zeta^2}$ 与阻尼角 $\phi = \arccos\zeta$（满足 $\cos\phi=\zeta,\ \sin\phi=\sqrt{1-\zeta^2}$）。把单位阶跃象函数做部分分式并反演，就能推导出全部四个核心时域指标：

:::derivation{id="2-2-indices-deriv" title="从欠阻尼二阶阶跃响应导出四大时域性能指标"}
step: 第 1 步 · 欠阻尼单位阶跃时域相角式 | c(t) = 1 - \frac{e^{-\zeta\omega_n t}}{\sqrt{1-\zeta^2}}\sin(\omega_d t + \phi), \qquad \phi = \arccos\zeta | 外层指数包络 $e^{-\sigma t}$ 管衰减，内层正弦项管摆动频率
step: 第 2 步 · 首次达终值时间 $t_r$ 与首峰时间 $t_p$ | t_r = \frac{\pi - \arccos\zeta}{\omega_d}, \qquad t_p = \frac{\pi}{\omega_d} | 分别令 $\sin(\omega_d t_r+\phi)=0$ 与导数 $\dot{c}(t_p)=0$ 取首正根
step: 第 3 步 · 超调量 $M_p$ 与 $\pm 2\%$ 调节时间 $t_s$ | M_p = e^{-\frac{\pi\zeta}{\sqrt{1-\zeta^2}}} \times 100\%, \qquad t_s \approx \frac{4}{\zeta\omega_n} = \frac{4}{\sigma} | $M_p$ 仅由 $\zeta$（极点夹角）决定；$4/\sigma$ 为常用工程估算，实际 $t_s$ 还受 $\sqrt{1-\zeta^2}$ 因子与正弦相位影响
:::

{{tip|为什么上升时间 $t_r$ 有两种工程习惯定义？|对于单调无超调系统（如过阻尼二阶或一阶），响应从 $0$ 渐近趋近 $1$ 却永不越过 $1$，必须采用终值的 **$10\%\text{–}90\%$ 上升时间**；而对欠阻尼二阶系统，响应必定穿过终值，经典控制中常取**首次到达终值时间 $0\to 100\%$**（上方实时台对欠阻尼组亦同步显示首次穿越时间）。对比不同文献数据前务必确认所用定义。|2-1}}

:::diagram{id="diag-2-2-indices" ref="2-2-indices-anatomy" caption="标准欠阻尼二阶系统（ωn = 4, ζ = 0.35）阶跃响应上的四大动态指标标注：tr = 0.515 s、tp = 0.839 s、Mp = 30.9%、ts(±2%) = 2.75 s"}
:::

---

<!-- step-sync: step-08, step-09, step-10 -->

## 三、正向算指标与逆向画可行域：两道例题打通工程双向通道

**例题 2-2-1（正向计算）** 已知闭环传递函数 $\Phi(s)=\frac{25}{s^2+4s+25}$。对照标准型直接读出 $\omega_n = 5\,\text{rad/s}$、$2\zeta\omega_n = 4 \implies \zeta = 0.40$，从而 $\omega_d = 5\sqrt{1-0.4^2} \approx 4.583\,\text{rad/s}$。逐一代入得：
- $t_r = \frac{\pi - \arccos 0.4}{4.583} \approx 0.433\,\text{s}$，$t_p = \frac{\pi}{4.583} \approx 0.685\,\text{s}$；
- $M_p = e^{-0.4\pi/\sqrt{0.84}} \times 100\% \approx 25.38\%$；
- 用工程近似公式估算 $\pm 2\%$ 调节时间：$t_s \approx \frac{4}{0.4\times 5} = 2.00\,\text{s}$（真实误差包络 $e^{-\sigma t}/\sqrt{1-\zeta^2}=0.02$ 的交点亦约 $2.000\,\text{s}$，而**实际响应最后一次进入 $\pm 2\%$ 误差带**的精确时刻为 $1.682\,\text{s}$——本例因正弦未在交点处贴紧包络故净结果为 $4/\sigma$ 偏保守；同时注意正弦项与 $1/\sqrt{1-\zeta^2}$ 放大效应方向相反，$4/\sigma$ 并非永远保守，如前述 $\zeta=0.50,\omega_n=4.00$ 的实际 $t_s(2\%)\approx 2.02\,\text{s}$ 反而略高于 $2.00\,\text{s}$）。

:::diagram{id="diag-2-2-ex1" ref="2-2-example1-verified" caption="例题 2-2-1 复平面极点（-2 ± j4.583）与单位阶跃实测指标核对：tr = 0.433 s、tp = 0.685 s、Mp = 25.38%、精确 ts(2%) = 1.682 s"}
:::

**例题 2-2-2（逆向设计）** 现反过来提出硬约束：要求标准欠阻尼二阶系统满足 $M_p \le 10\%$ 且 $\pm 2\%$ 调节时间工程估算 $t_s \approx 4/\sigma \le 2\,\text{s}$。该如何划定极点必须落入的 $s$ 平面区域？
1. **由超调限制极点夹角**：$e^{-\pi\zeta/\sqrt{1-\zeta^2}} \le 0.10 \implies \zeta \ge \frac{\lvert\ln 0.10\rvert}{\sqrt{\pi^2 + (\ln 0.10)^2}} \approx 0.5912$（极点必须待在距负实轴夹角不超过 $\arccos 0.5912 \approx 53.76^\circ$ 的楔形扇区内）；
2. **由调节时间限制极点实部**：$\frac{4}{\zeta\omega_n} \le 2 \implies \sigma = \zeta\omega_n \ge 2.0\,\text{s}^{-1}$（极点必须位于闭半平面 $\operatorname{Re}(s) \le -2$，含该垂线）；
3. 当阻尼比取超调边界值 $\zeta \approx 0.5912$ 时，两条边界交于 $\omega_n \approx \frac{2.0}{0.5912} \approx 3.383\,\text{rad/s}$（即该边界射线上需 $\omega_n \ge 3.383\,\text{rad/s}$；一般欠阻尼可行域条件为 $\omega_n \ge 2.0/\zeta$，例如 $\zeta=0.80,\omega_n=2.50$ 也满足要求）。在拐点 $(\zeta=0.5912,\omega_n=3.383)$ 处回代仿真得超调恰为 $10.0\%$、实际最后进入 $\pm 2\%$ 误差带时间为 $1.752\,\text{s}$。

:::diagram{id="diag-2-2-feasible" ref="2-2-feasible-region-map" caption="例题 2-2-2 s 平面绿色可行域交互探测：滑动探针检验不同极点是否同时满足 σ ≥ 2.0 与 ζ ≥ 0.5912"}
:::

在下方可行域实验台（与例题 2-2-2 严格对齐：要求 $\zeta \ge 0.5912$ 即 $M_p \le 10\%$、$\sigma \ge 2.0$ 即 $4/\sigma \le 2.0\,\text{s}$）亲手拖动极点完成反向设计，也可点击：{{param|2-2-feasible-lab|zeta=0.30,wn=2.20|初始越界工况 (ζ=0.30, ωn=2.20)}}、{{param|2-2-feasible-lab|zeta=0.50,wn=4.00|仅过 σ 仍越超调 (ζ=0.50, ωn=4.00)}} 或 {{param|2-2-feasible-lab|zeta=0.60,wn=3.50|满足例题二严谨约束 (ζ=0.60, ωn=3.50)}}。

:::lab{id="2-2-feasible-lab" scene="feasible_region_challenge" feasibleRegion="10,2,0.5912,2" title="反向设计：s 平面极点可行域挑战台（Mp ≤ 10%, 4/σ ≤ 2.0 s）" caption="拖动左半平面共轭极点进入绿色楔形可行域（ζ ≥ 0.5912 且 σ ≥ 2.0）；注意 ζ = 0.50, ωn = 4.00 虽满足 σ = 2.0，但超调 16.3% 仍超限" params="zeta=0.30,wn=2.20"}
preset: 初始越界 (ζ=0.30, ωn=2.20) | zeta=0.30,wn=2.20 | 超调 37.2% 过大且 σ=0.66 偏右，双项指标均未达标
preset: 仅过实部边界 (ζ=0.50, ωn=4.00) | zeta=0.50,wn=4.00 | σ=2.00 刚过竖线，但 Mp ≈ 16.3% > 10% 仍落在绿色楔形外
preset: 例题二严谨达标 (ζ=0.60, ωn=3.50) | zeta=0.60,wn=3.50 | Mp ≈ 9.48% ≤ 10%，σ = 2.10 ≥ 2.0，精确 ts(2%) ≈ 1.70 s，稳落可行域
:::

:::quickcheck{id="2-2-qc-1" step="step-10" title="工程直觉 · 黄金阻尼 ζ ≈ 0.707 与临界阻尼 ζ = 1.0 该怎么选？"}
prompt: 两艘船在相同 σ 实部约束或相同自然频率尺度下调试自动舵，甲方案按工程黄金阻尼取 ζ = 0.707（超调约 4.3%），乙方案取临界阻尼 ζ = 1.0（零超调）。以下工程判断最贴切的是？
option: A | 因为 ζ = 0.707 总是有超调，任何场景都应无条件选用 ζ = 1.0
option: B | 若允许 4% 左右微幅超调，ζ = 0.707 通常带来更敏捷的起步（tr 更短）且仍几乎无持续摇晃；只有在靠泊防碰等绝不容许过冲的场景才优先选择 ζ ≥ 1
option: C | ζ = 1.0 的系统一定比 ζ = 0.707 先冲过终值线
option: D | 只要增大自然频率 ωn，无需增大 ζ 也能按比例压低超调百分比 Mp
answer: B
explanation: 标准二阶系统超调量 Mp 只由阻尼比 ζ 单独决定，与 ωn 无关（D 错）；ζ = 1.0 单调上升永不越过终值线（C 错）。工程上允许微超调时常首选 ζ ≈ 0.707 兼顾迅速与平稳，严禁过冲碰撞时才选择 ζ ≥ 1。
:::

---

<!-- step-sync: step-11, step-12, step-13 -->

## 四、指标如何随极点与参数联动？代码实证与速查

把三个核心参数映射到极点几何位置，全课最常用的三条联动规律一目了然：
1. **调 $\zeta$（旋转极点与负实轴夹角）**：夹角越小，$\zeta$ 越大，$M_p$ 指数下降；
2. **调 $\omega_n$（等比例径向放大极点模长）**：保持 $\zeta$ 不变而将 $\omega_n$ 加倍，$t_r, t_p, t_s$ **全部减半**，而 **$M_p$ 保持纹丝不动**；
3. **调 $\sigma = \zeta\omega_n$（左右平移极点垂线）**：极点整体左移越深，包络 $e^{-\sigma t}$ 衰减越猛，调节时间 $t_s$ 越短。

:::quickcheck{id="2-2-qc-2" step="step-12" title="尺度律 · 保持阻尼比 ζ 不变而把 ωn 翻倍，四大指标会怎么变？"}
prompt: 对标准无零点二阶系统 Φ(s) = ωn²/(s² + 2ζωn s + ωn²)，若保持 ζ = 0.5 不变，只将自然频率 ωn 从 2 rad/s 提高到 4 rad/s，单位阶跃响应的动态指标变化为？
option: A | Mp 减半，tr、tp、ts 不变
option: B | tr、tp、ts 均缩短为原来的 1/2，超调百分比 Mp 保持不变
option: C | tr 减半，Mp 增大一倍
option: D | 四个指标全部保持不变
answer: B
explanation: ωn 翻倍等同于将时间轴尺度压缩一倍（t 换为 2t），因此所有时间类指标 tr、tp、ts 一律缩为原来的 1/2；而超调量 Mp = exp(-πζ/√(1-ζ²)) 仅是 ζ 的函数，保持约 16.30% 不变。
:::

:::deepdive{id="dd-2-2-matlab-sweep" title="MATLAB/Octave 阻尼比族扫描与例题采样指标验证脚本" summary="展开运行不同 ζ 阶跃族对比与例题一/二采样数值核对代码（兼容 Octave）"}
```matlab
if exist('OCTAVE_VERSION', 'builtin')
    pkg load control
end

s = tf('s');
t = 0:0.002:6;

% 1. 固定 ωn = 5, 扫描 ζ = 0.2 / 0.4(例题一) / 0.707 / 1.0
figure('Name', '不同阻尼比阶跃曲线族');
wn = 5;
for zeta = [0.2, 0.4, 0.707, 1.0]
    G = wn^2 / (s^2 + 2*zeta*wn*s + wn^2);
    y = step(G, t);
    plot(t, y, 'LineWidth', 1.6); hold on;
    mp = max(0, (max(y) - 1) * 100);
    idx_out = find(abs(y - 1) > 0.02, 1, 'last');
    if isempty(idx_out)
        ts2 = 0;
    elseif idx_out < length(t)
        ts2 = t(idx_out + 1);
    else
        ts2 = NaN;
    end
    fprintf('wn=%.1f, zeta=%.3f | Mp=%.2f%% | sampled ts(2%%)=%.3fs\n', wn, zeta, mp, ts2);
end
grid on; legend('zeta=0.2', 'zeta=0.4', 'zeta=0.707', 'zeta=1.0');
title('固定 ωn=5 时不同阻尼比下的单位阶跃响应');

% 2. 例题 2-2-2 拐点参数校验 (zeta=0.5912, sigma=2.0)
zeta2 = 0.5912; wn2 = 2.0 / zeta2;
G2 = wn2^2 / (s^2 + 2*zeta2*wn2*s + wn2^2);
y2 = step(G2, t);
mp2 = max(0, (max(y2) - 1) * 100);
idx2 = find(abs(y2 - 1) > 0.02, 1, 'last');
ts2_ex2 = t(idx2 + 1);
fprintf('Ex2 corner: wn=%.4f, zeta=%.4f | Mp=%.2f%% | sampled ts(2%%)=%.3fs\n', wn2, zeta2, mp2, ts2_ex2);
```
:::

### 分层练习（独立思考后对照解答）

**习题 1（基础 · 一阶辨识与缩放）** 测得某液压舵机在单位阶跃输入下的响应为 $y(t) = 3\bigl(1 - e^{-2t}\bigr)$（$t \ge 0$）。写出其传递函数 $G(s)$，确定直流增益 $K$、时间常数 $T$，以及 $t = T$ 时的输出数值和按 $3T/4T$ 估算的调节时间。

**习题 2（进阶 · 指标反推二阶系统模型）** 某无零点、单位稳态增益的标准二阶航向系统，实测阶跃超调 $M_p = 16.3\%$、峰值时间 $t_p = 1.21\,\text{s}$。反推阻尼比 $\zeta$、自然频率 $\omega_n$、闭环传递函数 $\Phi(s)$，并估算 $\pm 2\%$ 调节时间。

**习题 3（挑战 · 极点加倍平移与比例缩放辨析）** 原标准欠阻尼系统的闭环极点为 $s_{1,2} = -1 \pm j2$。对比以下两种改动分别使 $M_p, t_p, t_s$ 如何变化：（a）只将实部左移至 $-2 \pm j2$；（b）只将虚部拉高至 $-1 \pm j4$。

:::deepdive{id="dd-2-2-exercises" title="核对全部习题参考解答" summary="展开查看习题 1–3 的完整数值演算与极点几何解释"}
1. **习题 1**：对照 $y(t)=K(1-e^{-t/T})$ 得 $K=3$、$1/T=2 \implies T=0.5\,\text{s}$，传递函数 $G(s)=\frac{3}{0.5s+1}=\frac{6}{s+2}$。在 $t=0.5\,\text{s}$ 时输出达到 $3(1-e^{-1})\approx 1.896$；按工程估算 $t_s(5\%)\approx 3T=1.5\,\text{s}$、$t_s(2\%)\approx 4T=2.0\,\text{s}$（精确 $-\ln(0.02)\times 0.5\approx 1.956\,\text{s}$）。
2. **习题 2**：由 $e^{-\pi\zeta/\sqrt{1-\zeta^2}} = 0.163$ 解得 $\zeta \approx 0.50$（$\phi = 60^\circ$）；再由 $t_p = \frac{\pi}{\omega_d} = 1.21\,\text{s}$ 得 $\omega_d = \frac{\pi}{1.21} \approx 2.596\,\text{rad/s}$，故 $\omega_n = \frac{\omega_d}{\sqrt{1-0.5^2}} \approx 3.00\,\text{rad/s}$。闭环传递函数为 $\Phi(s) = \frac{9}{s^2 + 3s + 9}$；工程估算 $\pm 2\%$ 调节时间 $t_s \approx \frac{4}{0.5\times 3} \approx 2.67\,\text{s}$。
3. **习题 3**：原系统 $\sigma=1,\ \omega_d=2 \implies \omega_n=\sqrt{5}\approx 2.236,\ \zeta=1/\sqrt{5}\approx 0.447$。（a）极点左移为 $-2\pm j2$：$\omega_d=2$ 不变故 $t_p=\pi/2$ 不变；但 $\sigma$ 加倍使 $t_s\approx 4/\sigma$ 减半（快一倍收稳），且 $\zeta=2/\sqrt{8}=0.707$ 增大使超调从 $20.79\%$ 剧降到 $4.32\%$。（b）极点虚部拉高至 $-1\pm j4$：$\sigma=1$ 不变故包络衰减时间尺度 $t_s\approx 4\,\text{s}$ 几乎不变，但 $\omega_d$ 翻倍使峰值时间 $t_p$ 减半、同时 $\zeta=1/\sqrt{17}\approx 0.243$ 骤降导致超调猛增至 $45.59\%$。
:::

:::diagram{id="diag-2-2-overview" ref="2-2-interactive-overview" caption="单元 2-2 交互式全景总览：点击支柱卡片跳转对应小节"}
:::

:::symbols{title="本讲核心符号与物理量速查"}
$T$ | 一阶惯性系统时间常数（$t=T$ 达终值的 $63.2\%$） | $\text{s}$
$\omega_n$ | 二阶系统无阻尼自然角频率（控制整体时间尺度） | $\text{rad/s}$
$\zeta$ | 二阶系统阻尼比（无量纲，控制振荡强弱与超调） | —
$\omega_d$ | 有阻尼振荡频率，$\omega_n\sqrt{1-\zeta^2}$ | $\text{rad/s}$
$t_r$ | 上升时间（欠阻尼常取首次达终值时间，单调系统取 $10\%\text{–}90\%$） | $\text{s}$
$t_p$ | 峰值时间，$\pi/\omega_d$ | $\text{s}$
$M_p$ | 百分比超调量，$e^{-\pi\zeta/\sqrt{1-\zeta^2}}\times 100\%$ | $\%$
$t_s$ | 调节时间（进入并保持在 $\pm 2\%$ 或 $\pm 5\%$ 误差带内所需时间） | $\text{s}$
:::

---

**带着问题走进下一讲**：在时间轴上测量一条阶跃响应，让我们对「稳得快不快、冲得猛不猛」有了定量标尺；可真实海上既要响应慢悠悠的操舵指令，又要过滤每秒几十次摆动的传感噪声。怎样一眼看穿同一艘船面对**不同频率正弦波**时究竟放行谁、拦截谁？下一讲（**2-3｜频率响应基础与 Bode 图初步**）我们把 $s$ 请上虚轴 $s=j\omega$，开启频域对数坐标系！
