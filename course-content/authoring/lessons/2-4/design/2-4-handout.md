<!-- handout-edition: interactive -->
<!-- handout-subtitle: 把 Bode 两张分立曲线重新拧成复平面 Nyquist 轨迹，首次读出相位裕度 γ、增益裕度 Kg 与闭环带宽入口 -->

# 2-4 | Nyquist 图与频域指标入口——从双线分解到复平面安全边界

<!-- step-sync: step-01, step-02, step-03, step-04, step-05 -->

## 一、同一个 $G(j\omega)$：Bode 拆开看，Nyquist 合起来看

在 2-3 里，我们把频率特性 $G(j\omega)$ 拆成了一对长条图：上面一张画分贝幅值 $L(\omega)$，下面一张画相角 $\varphi(\omega)$。这么拆的好处是串联叠加瞬间变成折线相加；可一旦把系统连成单位负反馈闭环，光分开看上下两张图就不够直观——工程师还想知道：**当角频率 $\omega$ 从 $0^+$ 一路扫向 $+\infty$ 时，复数点 $G(j\omega)$ 在复平面上到底走出了一条怎样的运动轨迹？**

把 $\omega$ 当作隐藏参数，将每个频率点的模长与辐角合成复平面坐标 $\bigl(\operatorname{Re}\{G(j\omega)\},\ \operatorname{Im}\{G(j\omega)\}\bigr)$ 画出来，就得到 **Nyquist 图**（极坐标轨迹）：

$$G(j\omega) = \lvert G(j\omega)\rvert e^{j\varphi(\omega)} = \operatorname{Re}\{G(j\omega)\} + j\operatorname{Im}\{G(j\omega)\}, \qquad \omega \in (0, +\infty)$$

它和 Bode 图观测的是**同一个** $G(j\omega)$——低频滞后、转折弯曲与高频衰减必须在两张图上严丝合缝地讲同一个故事。需要牢记本讲的课堂边界：**本课把 Nyquist 轨迹与频域指标当作「读图、画骨架、量出安全距离」的图形对象，暂不展开 Nyquist 稳定判据的包围圈数计数与频域校正设计**（那些留待第三卷深入）。

:::diagram{id="diag-2-4-consistency" ref="2-4-bode-nyquist-consistency" caption="同一开环对象 4/[s(0.5s+1)(0.2s+1)] 的 Bode 双图、Nyquist 轨迹与闭环阶跃四联一致对照"}
:::

---

<!-- step-sync: step-06, step-07, step-08 -->

## 二、Nyquist 四步读法与纯极点旋转规律

初次面对一张 Nyquist 曲线，最稳妥的读图顺序永远只有四步：**看起点**（$\omega\to 0^+$ 从哪里出发）→ **看终点**（$\omega\to +\infty$ 收敛去哪里）→ **看方向**（$\omega$ 升高时箭头往哪侧绕）→ **看总转角**（全频段累积滞后多少角度）。

先看最干净的一阶惯性环节 $G(s)=\frac{1}{Ts+1}$（$T>0$）：把 $G(j\omega)=\frac{1-j\omega T}{1+(\omega T)^2}$ 画成轨迹，恰好是以 $(1/2,\,0)$ 为圆心、半径 $1/2$ 的下半圆——起点在实轴 $(1,0)$（低频几乎等幅零相移），随 $\omega$ 升高顺时针向下弯曲穿过 $(1/2,\,-1/2)$（恰好在 $\omega=1/T$ 处滞后 $45^\circ$），最后沿负虚轴切向收敛到原点 $(0,0)$（总转角 $-90^\circ$）。

:::diagram{id="diag-2-4-first" ref="2-4-first-order-nyquist" caption="一阶惯性环节 G(s)=1/(Ts+1) 的下半圆 Nyquist 轨迹与不同 T 的相频曲线（改变 T 仅移动频率刻度而不改变半圆几何）"}
:::

多加极点会怎样？对无零点纯极点系统而言，左半平面每多一个实惯性极点，高频极限就多累计 $-90^\circ$ 相位滞后，复平面轨迹整体就会多转过一个象限；若含有积分环节 $1/s$，轨迹低频起点将落在 $-90^\circ$ 方向的无穷远处。

| 纯极点典型对象（$T_i>0$） | $\omega\to 0^+$ 起点 / 渐近走向 | $\omega\to+\infty$ 终点 | 相角 $\varphi(\omega)$ 总跨度 |
|---|---|---|---|
| 一阶惯性 $\dfrac{1}{Ts+1}$ | $(1, 0)$ | $(0, 0)$（第四象限切负虚轴） | $0^\circ \to -90^\circ$ |
| 积分环节 $\dfrac{1}{s}$ | 沿负虚轴从 $-j\infty$ 出发 | $(0, 0)$（沿负虚轴） | 恒为 $-90^\circ$ |
| 二阶纯实极点 $\dfrac{1}{(T_1s+1)(T_2s+1)}$ | $(1, 0)$ | $(0, 0)$（第三象限切负实轴） | $0^\circ \to -180^\circ$ |
| 含积分二阶 $\dfrac{1}{s(Ts+1)}$ | 竖直渐近线 $\operatorname{Re}=-T$（$-j\infty$） | $(0, 0)$（第三象限切负实轴） | $-90^\circ \to -180^\circ$ |

:::diagram{id="diag-2-4-purepoles" ref="2-4-pure-pole-nyquist" caption="一阶、二阶与三阶纯实极点对象的 Nyquist 轨迹旋转深度对照（每多一个极点多转一象限）"}
:::

:::quickcheck{id="2-4-qc-1" step="step-08" title="双图一致性 · 从纯极点个数预判 Nyquist 高频总转角"}
prompt: 对于严格真分式无零点对象 $G(s)=\frac{1}{(s+1)(0.5s+1)(0.2s+1)}$（三个左半平面实极点），当 $\omega$ 从 $0^+$ 扫向 $+\infty$ 时，其正频率 Nyquist 轨迹的终点逼近哪一个象限与轴向？
option: A | 在第一象限切于正实轴进入原点
option: B | 从正实轴 $(1,0)$ 出发，累计滞后 $-270^\circ$，依次穿过第四、第三象限后进入第二象限切于正虚轴回到原点
option: C | 始终停在第四象限，总转角不超过 $-90^\circ$
option: D | 沿负虚轴从无穷远处下降，最终停在 $(-1, j0)$
answer: B
explanation: 系统在 $\omega=0$ 处 $G(j0)=1$；含三个一阶实极点时 $\varphi(\omega)=-\arctan\omega-\arctan(0.5\omega)-\arctan(0.2\omega)$，从 $0^\circ$ 单调减至 $-270^\circ$，即轨迹按顺时针穿过第四、第三象限，随后进入第二象限并从第二象限切于正虚轴趋近原点。
:::

---

<!-- step-sync: step-09, step-10 -->

## 三、五大频域指标入口：量化距离 $(-1, j0)$ 还有多远

为什么整个控制系统紧盯着复平面上那颗红点 $(-1, j0)$ 不放？因为单位负反馈闭环特征方程是 $1 + G(s) = 0$，一旦正频率轨迹恰好踩进 $G(j\omega) = -1 + j0$（即模为 $1$ 且相角为 $-180^\circ$），环路就能维持同频等幅自激！即使暂不讲包围数判据，光凭常识也能体会：**正常轨迹离 $(-1, j0)$ 越远，系统通常越从容；越贴近 $(-1, j0)$，裕量越紧绷。**

为了把「离危险点有多远」和「闭环能跟多快」写成可对比的数，定义四个开环指标与一个闭环入口指标：

1. **增益截止频率 $\omega_c$（$\text{rad/s}$）**：开环幅频图首次穿过 $0\,\text{dB}$ 线的频率，满足 $\lvert G(j\omega_c)\rvert = 1$（对应 Nyquist 轨迹与**单位圆**的交点）；
2. **相位穿越频率 $\omega_g$（$\text{rad/s}$）**：开环相频图到达 $-180^\circ$ 的频率，满足 $\angle G(j\omega_g) = -180^\circ$（对应 Nyquist 轨迹与**负实轴**的交点）；
3. **相位裕度 $\gamma$（$^\circ$）**：在 $\omega_c$ 处按连续相角计算的有符号角度差，$\gamma = 180^\circ + \angle G(j\omega_c)$（Nyquist 图上对应单位圆交点相对负实轴的相角偏移：$\gamma>0$ 表示尚有相位缓冲，$\gamma<0$ 表示已越过 $-180^\circ$）；
4. **增益裕度 $K_g$（倍数或 $\text{dB}$）**：在 $\omega_g$ 处幅值还可以整体放大多少倍才撞上 $1$，$K_g = \frac{1}{\lvert G(j\omega_g)\rvert}$（即 $K_g(\text{dB}) = -20\lg\lvert G(j\omega_g)\rvert$，对应负实轴交点 $(-1/K_g,\,0)$ 到原点的倒数）；
5. **闭环带宽频率 $\omega_b$（$\text{rad/s}$）**：闭环幅频 $\lvert \Phi(j\omega)\rvert$ 从零频值下降 $3.01\,\text{dB}$（至 $1/\sqrt{2}$ 倍，对单位静态增益 I 型系统即 $\lvert \Phi(j\omega_b)\rvert = 1/\sqrt{2}$）时的频率，刻画闭环允许跟踪的最高节奏上限。

在下方实验台观察 $G(s)=\frac{K}{s(0.5s+1)(0.2s+1)}$（即 $G(s)=\frac{K}{0.1s^3+0.7s^2+s}$），左侧默认进入 Nyquist 轨迹视图并标出单位圆与红色禁区点 $(-1,j0)$，右侧同步显示单位反馈闭环阶跃响应（右上角可随时切到 Bode 对比 $\omega_c$ 与 $\gamma$）；点击以下工况对比安全距离变化：{{param|2-4-nyquist-lab|K=2.0|充裕基准 K=2.0（γ≈35.8°, Kg=3.50）}}、{{param|2-4-nyquist-lab|K=4.0|例题二工况 K=4.0（γ≈15.3°, Kg=1.75）}}、{{param|2-4-nyquist-lab|K=6.0|逼近禁区 K=6.0（γ≈4.1°, Kg=1.17）}}、{{param|2-4-nyquist-lab|K=7.0|临界压线 K=7.0（恰压 (-1, j0)）}}。

:::lab{id="2-4-nyquist-lab" scene="bode_nyquist_lab" showNyquist="true" plantNum="1" plantDen="0.1,0.7,1,0" gainRange="0.5,7,0.5" settlingBand="0.05" timeHorizon="14" title="开环 Nyquist 轨迹、双裕度与闭环阶跃联动台：G(s) = K / [s(0.5s+1)(0.2s+1)]" caption="拖动增益 K，观察正频率轨迹在单位圆内外按比例扩张并逼近 (-1, j0)，右侧同步联动单位反馈闭环阶跃响应：当 K 从 2.0 增至 7.0，穿负实轴点从 (-0.286, 0) 左移至 (-1, 0)，可随时切换右上角 Bode/Nyquist 双图对照" params="K=4.0"}
preset: 较充裕工况 (K=2.0) | K=2.0 | ωc≈1.52 rad/s，γ≈35.8°，Kg=3.50 (10.88 dB)，闭环 ωb≈2.59 rad/s
preset: 例题二默认工况 (K=4.0) | K=4.0 | ωc≈2.35 rad/s，γ≈15.3°，Kg=1.75 (4.86 dB)，闭环 ωb≈3.68 rad/s
preset: 紧张逼近 (K=6.0) | K=6.0 | ωc≈2.92 rad/s，γ≈4.1°，Kg=1.17 (1.34 dB)，闭环 ωb≈4.38 rad/s（强振荡）
preset: 临界撞点 (K=7.0) | K=7.0 | ωc=ωg=√10≈3.162 rad/s，γ=0°，Kg=1.00 (0 dB)，闭环呈持续振荡（不入 5% 误差带）
:::

:::diagram{id="diag-2-4-scaling" ref="2-4-nyquist-gain-scaling" caption="K = 2, 4, 6, 7 递增下 Nyquist 轨迹径向扩张逼近 (-1, j0) 与闭环阶跃从收稳走向等幅自激的联动对照"}
:::

---

<!-- step-sync: step-11, step-12, step-13, step-14, step-15, step-16, step-17 -->

## 四、手绘入口、含积分渐近线推导与反向识别

手绘组合对象遵循**双图互校**流水线：画 Bode 时先定 $K/s^\nu$ 基线再按转折频率顺次改斜率；画 Nyquist 时先用实部展开锁住低频渐近线，再解 $\operatorname{Im}\{G(j\omega)\}=0$ 找负实轴交点、对照相对阶次定原点进入角度。

:::diagram{id="diag-2-4-checklist" ref="2-4-dual-sketch-checklist" caption="Bode 折线与 Nyquist 轨迹手绘双检查单（点击切换无积分纯极点与含积分 I 型三阶对象核对路径）"}
:::

对于含单个积分环节的一般三阶系统 $G(s)=\frac{K}{s(T_1 s+1)(T_2 s+1)}$（$K,T_1,T_2>0$），以下三步解析推导可直接用于验证上方实验台：

:::derivation{id="2-4-nyquist-asymptote-deriv" title="I 型三阶系统 Nyquist 低频渐近线与负实轴交点的三步解析"}
step: 第 1 步 · 低频洛朗展开求竖直渐近线 | G(s) = \frac{K}{s}\bigl(1 - (T_1+T_2)s + O(s^2)\bigr) \implies \operatorname{Re}\{G(j0^+)\} = -K(T_1+T_2) | 轨迹并非沿虚轴垂直向下，而是紧贴 $\operatorname{Re}=-K(T_1+T_2)$ 从 $-j\infty$ 上行
step: 第 2 步 · 令虚部归零锁定穿越频率 $\omega_g$ | G(j\omega) = \frac{K}{j\omega\bigl[(1-T_1T_2\omega^2)+j(T_1+T_2)\omega\bigr]} \implies 1 - T_1T_2\omega_g^2 = 0,\ \omega_g = \frac{1}{\sqrt{T_1T_2}} | 当方括号内实部归零（该因子为纯虚）时，再乘 $j\omega$ 使整个分母化为负实数 $-(T_1+T_2)\omega_g^2<0$，故落回负实轴
step: 第 3 步 · 回代实轴截距与增益裕度 | G(j\omega_g) = -\frac{K T_1 T_2}{T_1 + T_2}, \qquad K_g = \frac{T_1 + T_2}{K T_1 T_2} | 分母比分子高 $3$ 阶（相对阶次 $3$），故 $\omega\to\infty$ 从第二象限切正虚轴回到原点
:::

**例题 2-4-1（含积分对象 Nyquist 关键点）** 对 $G_1(s)=\frac{1}{s(s+1)^2}$（$K=1,\ T_1=T_2=1$）套用上式：低频沿渐近线 $\operatorname{Re}=-1(1+1)=-2$ 从 $-j\infty$ 出发；在 $\omega_g=1/\sqrt{1\times 1}=1\,\text{rad/s}$ 处穿过负实轴，交点为 $\bigl(-\frac{1}{2},\,0\bigr)$；由于 $\operatorname{Re}\{G_1(j\omega)\}=\frac{-2}{(1+\omega^2)^2}<0$ 恒负，轨迹不存在有限频率的虚轴交点，始终留在左半平面，最终因分母阶次比分子高 $3$ 阶而从第三→第二象限切入原点。

**例题 2-4-2（读出实验台五大频域指标）** 对 $G_2(s)=\frac{4}{s(0.5s+1)(0.2s+1)}$（即上方实验台默认参数 $K=4.0,\ T_1=0.5,\ T_2=0.2$）：由公式立刻算得 $\omega_g = 1/\sqrt{0.1}=\sqrt{10}\approx 3.162\,\text{rad/s}$、交点 $G_2(j\omega_g)=-4\times 0.1/0.7 = -4/7 \approx -0.5714$，故 $K_g = 7/4 = 1.750$（$4.86\,\text{dB}$）；再解模为 $1$ 得 $\omega_c \approx 2.348\,\text{rad/s}$，对应 $\gamma = 90^\circ - \arctan(1.174) - \arctan(0.470) \approx 15.27^\circ$；数值求得闭环 $-3.01\,\text{dB}$ 带宽 $\omega_b \approx 3.684\,\text{rad/s}$（约 $3.68\,\text{rad/s}$）。当前仅读出这组指标说明裕度偏窄，尚不据此直接下闭环综合设计结论。

**例题 2-4-3（Bode 图最小反向识别）** 若测得某开环对象 Bode 幅频低频水平约 $+6\,\text{dB}$，在 $\omega\approx 2\,\text{rad/s}$ 附近转折下降，相频从 $0^\circ$ 单调降至 $-90^\circ$ 且无谐振峰，则可优先采用一阶惯性环节作近似识别，估算静态增益 $K\approx 10^{6/20}\approx 2$、时间常数 $T\approx 1/2=0.5\,\text{s}$，即 $G(s)\approx\frac{2}{0.5s+1}$。

{{tip|最小反向识别做到哪一步为止？|在本课阶段只需先认清「有无积分斜率、有几个主要转折、是否有谐振峰」来定对象骨架，再把低频高度和转折点换算成 $K$ 与 $T$ 的量级估算即可，不必陷入高阶曲线拟合。}}

:::quickcheck{id="2-4-qc-2" step="step-14" title="裕度读取 · 当负实轴交点比 (-1, j0) 更靠近原点时说明什么？"}
prompt: 对于相角随频率升高单调减小的典型三阶 I 型开环系统 $G(s)=\frac{K}{s(0.5s+1)(0.2s+1)}$，若已知其正频率 Nyquist 轨迹与负实轴交于 $(-0.40,\,0)$，则其增益裕度 $K_g$ 为多少？
option: A | $K_g = 0.40$（即 $-7.96\,\text{dB}$），无法再提高增益
option: B | $K_g = 2.50$（即 $+7.96\,\text{dB}$），意味着开环比例增益还可再放大 $2.50$ 倍才撞上 $(-1,j0)$
option: C | 相位裕度必然小于 $0^\circ$
option: D | 此时 $\omega_c$ 一定等于 $2.50\,\text{rad/s}$
answer: B
explanation: 根据定义 $K_g = 1/\lvert G(j\omega_g)\rvert = 1/0.40 = 2.50$（折合 $20\lg 2.50 \approx 7.96\,\text{dB}$）；交点在 $(-1,j0)$ 右侧说明增益仍有 $2.50$ 倍空间（A 倒置了分子分母，C 混淆交点方向，D 把增益裕度当成截止频率）。
:::

:::deepdive{id="dd-2-4-matlab-nyquist" title="MATLAB/Octave Nyquist 轨迹绘制与五大频域指标核对脚本" summary="展开运行实验台参数 K=2,4,6,7 轨迹对比、解析裕度与闭环带宽验证代码（兼容 Octave）"}
```matlab
if exist('OCTAVE_VERSION', 'builtin')
    pkg load control
end

s = tf('s');
w = logspace(-1, 2, 1600);
G0 = 1 / (s * (0.5*s + 1) * (0.2*s + 1));
H0 = squeeze(freqresp(G0, w));
wg = sqrt(10);

figure('Name', 'Nyquist 轨迹随增益扩张并逼近 (-1,j0)');
for K = [2.0, 4.0, 6.0, 7.0]
    H = K * H0;
    plot(real(H), imag(H), 'LineWidth', 1.7); hold on;
    mag = abs(H);
    ph = unwrap(angle(H)) * 180 / pi;
    ph = ph - 360 * round((ph(1) + 90) / 360);
    i_wc = find(mag(1:end-1) >= 1.0 & mag(2:end) < 1.0, 1, 'last');
    wc = w(i_wc) + (1.0 - mag(i_wc)) * (w(i_wc+1) - w(i_wc)) / (mag(i_wc+1) - mag(i_wc));
    gamma = 180 + interp1(w, ph, wc);
    Kg = 7.0 / K;
    if K < 7.0
        Hcl = H ./ (1 + H);
        mcl = abs(Hcl);
        i_wb = find(mcl(1:end-1) >= 1/sqrt(2) & mcl(2:end) < 1/sqrt(2), 1, 'last');
        wb = w(i_wb) + (1/sqrt(2) - mcl(i_wb)) * (w(i_wb+1) - w(i_wb)) / (mcl(i_wb+1) - mcl(i_wb));
        fprintf('K=%.1f | wc=%.3f, gamma=%.2f deg, wg=%.3f, Kg=%.3f (%.2f dB), wb=%.3f\n', ...
            K, wc, gamma, wg, Kg, 20*log10(Kg), wb);
    else
        fprintf('K=%.1f | 临界状态: wc=wg=%.3f, gamma=%.2f deg, Kg=%.3f (0.00 dB)\n', K, wc, gamma, Kg);
    end
end
plot(-1, 0, 'rx', 'MarkerSize', 10, 'LineWidth', 2);
axis([-2.0, 0.4, -1.6, 0.4]); grid on;
xlabel('Re\{G(j\omega)\}'); ylabel('Im\{G(j\omega)\}');
legend('K=2.0', 'K=4.0', 'K=6.0', 'K=7.0', '(-1,j0)');
```
:::

### 分层练习（独立思考后对照解答）

**习题 1（基础 · 无积分纯极点 Nyquist 轮廓对比）** 写出 $G_a(s)=\frac{2}{0.5s+1}$ 与 $G_b(s)=\frac{1}{(s+1)(0.5s+1)}$ 在 $\omega=0^+$ 的起点，判断两者能否在有限频率到达相角 $-90^\circ$（若能，求该频率及精确复坐标），并说明 $\omega\to+\infty$ 进入原点的方向与极点个数怎样改变总转角。

**习题 2（进阶 · 含积分三阶对象的渐近线、穿越点与增益裕度）** 设开环系统 $G(s)=\frac{K}{s(s+1)(0.25s+1)}$，先取 $K=2$：（1）求低频垂直渐近线位置 $\operatorname{Re}\{G(j0^+)\}$；（2）求相位穿越频率 $\omega_g$ 与负实轴交点坐标；（3）求增益裕度 $K_g$（倍数与分贝）；（4）将增益调到多少时轨迹恰穿过临界点 $(-1, j0)$？

**习题 3（挑战 · 由双裕度约束反推允许增益上限）** 延续习题 2 的结构 $G(s)=\frac{K}{s(s+1)(0.25s+1)}$（$K>0$）：若工程要求增益裕度至少 $K_g \ge 2.0$（约 $6.02\,\text{dB}$）且相位裕度 $\gamma \ge 35^\circ$（满足 $90^\circ - \arctan\omega_c - \arctan(0.25\omega_c) \ge 35^\circ$，对应截止频率上限 $\omega_{c,\max}\approx 0.9074\,\text{rad/s}$），求同时满足两项约束的最大允许开环增益 $K_{\max}$。

:::deepdive{id="dd-2-4-exercises" title="核对全部习题参考解答" summary="展开查看习题 1–3 的解析推演与精确数值验证"}
1. **习题 1**：$G_a(s)=\frac{2}{0.5s+1}$ 为一阶惯性：起点 $(2,\,0)$，无有限频率到达 $-90^\circ$，随 $\omega\to+\infty$ 相角渐近 $-90^\circ$，从第四象限切负虚轴回到原点（下半圆直径为 $2$）。$G_b(s)=\frac{1}{(s+1)(0.5s+1)}$ 含两个实极点：起点 $(1,\,0)$；令实部 $1-0.5\omega^2=0$ 得 $\omega=\sqrt{2}\approx 1.414\,\text{rad/s}$ 处穿过负虚轴，坐标为 $-j\frac{\sqrt{2}}{3}\approx -0.4714j$；继续升高频率后转入第三象限，最终总转角达到 $-180^\circ$ 切负实轴进入原点——每多一个左半平面实极点，高频总转角多滞后 $90^\circ$。
2. **习题 2**：代入推导卡片（$T_1=1,\ T_2=0.25,\ K=2$）：（1）低频渐近线 $\operatorname{Re}\{G(j0^+)\} = -2(1+0.25) = -2.5$；（2）由 $1 - 0.25\omega_g^2 = 0$ 得 $\omega_g = 2\,\text{rad/s}$，交点为 $G(j2) = -\frac{2\times 0.25}{1.25} = -0.40$，即 $(-0.40,\,0)$；（3）增益裕度 $K_g = 1/0.40 = 2.50$（$20\lg 2.50 \approx 7.96\,\text{dB}$）；（4）令 $G(j2) = -K/5 = -1$ 得临界增益 $K_{\text{cr}} = 5.0$。
3. **习题 3**：由增益裕度 $K_g = 5/K \ge 2.0$ 得第一条约束 $K \le 2.50$；由相位裕度约束 $\omega_c \le \omega_{c,\max}\approx 0.9074\,\text{rad/s}$，代回模长方程 $\lvert G(j\omega_c)\rvert = 1$ 得 $K \le \omega_{c,\max}\sqrt{1+\omega_{c,\max}^2}\sqrt{1+(0.25\omega_{c,\max})^2} \approx 1.256$。取两者交集，相位裕度约束更严苛，因此最大允许增益为 $K_{\max} \approx 1.256$。
:::

:::diagram{id="diag-2-4-overview" ref="2-4-interactive-overview" caption="单元 2-4 交互式全景总览：点击支柱卡片跳转对应小节"}
:::

:::symbols{title="本讲核心符号与物理量速查"}
$G(j\omega)$ | 开环频率特性复函数，随 $\omega$ 画出 Nyquist 轨迹 | —
$\omega_c$ | 增益截止频率，满足 $\lvert G(j\omega_c)\rvert = 1$（$0\,\text{dB}$ 交点） | $\text{rad/s}$
$\omega_g$ | 相位穿越频率，满足 $\angle G(j\omega_g) = -180^\circ$（负实轴交点） | $\text{rad/s}$
$\gamma$ | 相位裕度，$180^\circ + \angle G(j\omega_c)$ | $^\circ$
$K_g$ | 增益裕度，$1/\lvert G(j\omega_g)\rvert$（倍数无量纲，对数形式 $-20\lg\lvert G(j\omega_g)\rvert$ 以 $\text{dB}$ 计） | —
$\omega_b$ | 闭环带宽频率，闭环幅频降至低频基准 $1/\sqrt{2}$ 倍（$-3.01\,\text{dB}$）处的频率 | $\text{rad/s}$
:::

---

**第二卷收束与第三卷预告**：至此，第二卷为你立起了理解线性系统的**三把完整语言尺**——2-1 的传递函数结构图、2-2 的时域阶跃指标、以及 2-3 与 2-4 打通的 Bode／Nyquist 频域图与双裕度。可「能画图、会量距离」还只是起点；当把系统摆上闭环稳定性与根轨迹手术台时，极点凭什么决定稳定生死？零点又靠什么扭转动态局面？第三卷首课（**3-1｜纯极点系统的稳定性与动态特性主导规律**）将直入第三卷核心机理！
