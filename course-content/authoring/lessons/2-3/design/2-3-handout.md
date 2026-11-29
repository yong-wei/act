<!-- handout-edition: interactive -->
<!-- handout-subtitle: 把「对快慢节奏的偏好」从抽象复数拆成 Bode 幅频、相频两条曲线与四步手绘骨架 -->

# 2-3 | 频率响应基础与 Bode 图初步——从时域现象到频域图形入口

<!-- step-sync: step-01, step-02, step-03, step-04 -->

## 一、系统为什么会「挑节奏」？从阶跃曲线走进频率选择性

上一讲 2-2 用阶跃响应回答了「转得有多快、冲得多高、何时收稳」。可站上驾驶台观察真船时，立刻会撞见另一件更耐人寻味的事：同一套航向舵系统，面对两种节奏截然不同的刺激，脾气完全不一样。

驾驶员把目标航向从 $10^\circ$ 缓缓调到 $15^\circ$，属于**低频指令**，系统应当老老实实跟紧；可海浪拍击船艏、罗经读数跳动造成的每秒好几次摆动，属于**高频扰动**，舵机如果也拼命跟着乱转，不仅费油磨损，还会把船身晃得更厉害。换句话说，线性系统天生就像一道按「频率 $\omega$」筛选信号的通道：某些节奏畅通无阻，另一些被拦在门外，还有一些虽能过去却慢半拍。

:::diagram{id="diag-2-3-filter" ref="2-3-command-vs-disturbance" caption="船舶通道对慢变舵令与高频海浪噪声的选择性传递对比（可点击追踪不同频段通路）"}
:::

这是否推翻了上节课的阶跃分析？恰恰相反。傅里叶思想告诉我们：周期方波可以分解为不同频率的谐波叠加，阶跃等非周期信号则可借助连续频谱来理解。方波的尖锐边角本质上靠高频谐波撑起来；系统一旦把高频分量压低，波形边缘自然变得圆润平滑。于是时域和频域形成同一枚硬币的两面——**时域看整条时间轨迹的结果，频域看系统逐个频率分量的通行规则。**

:::diagram{id="diag-2-3-harmonics" ref="2-3-square-harmonics" caption="周期方波奇次谐波叠加与一阶惯性低通滤波对照（可切换叠加前 1/3/7/15 项谐波）"}
:::

---

<!-- step-sync: step-05, step-06, step-07, step-08, step-09, step-10 -->

## 二、正弦稳态不变性与虚轴投影 $s = j\omega$

想给系统立一张按频率查账的规则表，必须先选一把最纯粹的「单频探针」——角频率为 $\omega$ 的正弦信号 $r(t) = A\sin(\omega t)$。对于所有极点位于左半平面（渐近稳定）的线性定常系统 $G(s)$，经过足够长时间待暂态模态衰减为零后，稳态输出具有三条铁律：
- **频率丝毫不变**：输出仍然是同一角频率 $\omega$ 的正弦波，绝不会凭空多出新频率；
- **幅值按模缩放**：振幅从 $A$ 变为 $A\lvert G(j\omega)\rvert$；
- **相位按辐角平移**：时间位置相对输入偏移 $\angle G(j\omega)$（负号即滞后）。

$$c_{ss}(t) = A\lvert G(j\omega)\rvert \sin\bigl(\omega t + \angle G(j\omega)\bigr)$$

为什么拉氏变量 $s = \sigma + j\omega$ 突然收窄成了 $s = j\omega$？关键就在于区分「暂态」与「稳态」：$s$ 的实部 $\sigma$ 描述指数增长或衰减，只要系统渐近稳定，自由响应的指数暂态项终究消失；唯一留在稳态里的纯正弦持续激励，对应拉氏平面里 $\sigma = 0$ 的**虚轴**。把系统传函沿着虚轴切片采样，得到的复函数 $G(j\omega)$ 就是**频率特性**，拆成实数就是**幅频特性** $M(\omega)=\lvert G(j\omega)\rvert$ 与**相频特性** $\varphi(\omega)=\angle G(j\omega)$。

:::derivation{id="2-3-sine-steady-deriv" title="从复指数激励到正弦稳态频响公式的三步证明"}
step: 第 1 步 · 复指数作线性系统的特征函数 | r(t)=\operatorname{Im}\bigl(Ae^{j\omega t}\bigr) \implies c_{ss}(t)=\operatorname{Im}\bigl(G(j\omega)Ae^{j\omega t}\bigr) | 渐近稳定系统的指数暂态消逝后，稳态仅剩强迫极点 $s=\pm j\omega$ 的留数贡献
step: 第 2 步 · 复数极坐标分解 | G(j\omega) = \lvert G(j\omega)\rvert e^{j\varphi(\omega)}, \quad \varphi(\omega)=\angle G(j\omega) | 把实虚部合并为单一缩放倍数与单一相角偏移
step: 第 3 步 · 取虚部还原实正弦 | c_{ss}(t) = A\lvert G(j\omega)\rvert \sin\bigl(\omega t + \varphi(\omega)\bigr) | 频率 $\omega$ 守恒，全部频域信息浓缩在 $\lvert G(j\omega)\rvert$ 与 $\varphi(\omega)$
:::

:::diagram{id="diag-2-3-sine" ref="2-3-sine-in-out" caption="一阶系统 G(s)=1/(0.5s+1) 对正弦输入 r(t)=2sin(ωt) 的同频稳态缩放与滞后对照（默认 ω=4 对应例题 2-3-1）"}
:::

拿一阶惯性环节 $G(s) = \frac{K}{0.5s + 1}$ 做第一轮实算（取 $K=1$）。代入 $s=j\omega$ 得 $\lvert G(j\omega)\rvert = \frac{1}{\sqrt{1+(0.5\omega)^2}}$、$\varphi(\omega)=-\arctan(0.5\omega)$：当 $\omega \ll 2\,\text{rad/s}$ 时信号几乎无衰减且滞后微弱；在转折频率 $\omega = 1/0.5 = 2\,\text{rad/s}$ 处幅值降为 $1/\sqrt{2}\approx 0.707$（$-3.01\,\text{dB}$）、相位滞后恰为 $-45^\circ$；到高频 $\omega \gg 2$ 时幅值以 $1/(0.5\omega)$ 跌落，相位逼近 $-90^\circ$。

**例题 2-3-1（单一正弦稳态计算）** 设系统传递函数 $G(s) = \frac{1}{0.5s+1}$，输入正弦舵令 $r(t)=2\sin(4t)$。按「定频率 → 代 $j\omega$ → 算模角 → 写输出」四步链得：
1. 识别 $\omega = 4\,\text{rad/s}$，代入得 $G(j4) = \frac{1}{1 + j2}$；
2. 模 $\lvert G(j4)\rvert = \frac{1}{\sqrt{1+2^2}} = \frac{1}{\sqrt{5}} \approx 0.4472$（分贝值 $20\lg 0.4472 \approx -6.99\,\text{dB}$），相角 $\angle G(j4) = -\arctan 2 \approx -63.43^\circ$；
3. 输入幅值 $A=2$，故稳态输出为 $c_{ss}(t) \approx 0.894\sin(4t - 63.43^\circ)$——节奏仍是 $4\,\text{rad/s}$，振幅却被削掉一半以上且慢了约 $63.4^\circ$。

在下方实时实验台里切换前向增益 $K$，观察左侧开环 Bode 图（对数幅频 $L(\omega)$ 与相频 $\varphi(\omega)$）与右侧对应单位反馈闭环阶跃响应如何联动（实验台标题栏同时预览相位裕度 $\gamma$；本讲先观察它随增益的增减趋势，严格定义与判读留到下一讲）；也可点击：{{param|2-3-inertia-bode-lab|K=1.0|基准 K=1.0（转折 ω=2 rad/s，-3.01 dB）}}、{{param|2-3-inertia-bode-lab|K=2.0|增益翻倍 K=2.0（+6.02 dB）}}、{{param|2-3-inertia-bode-lab|K=4.0|高增益 K=4.0（+12.04 dB）}}、{{param|2-3-inertia-bode-lab|K=0.5|半增益 K=0.5（-6.02 dB）}}。

:::lab{id="2-3-inertia-bode-lab" scene="bode_nyquist_lab" plantNum="1" plantDen="0.5,1" gainRange="0.5,4.0,0.5" settlingBand="0.05" timeHorizon="6" title="一阶惯性环节 Bode 特性验证台：G(s) = K / (0.5s + 1)" caption="固定惯性时间常数 T=0.5 s（转折频率 ω=2 rad/s）：改变增益 K 只把幅频曲线整条上下平移 20 lg K dB，相频曲线 φ(ω)=-arctan(0.5ω) 与转折横坐标保持绝对不变" params="K=1.0"}
preset: 基准一阶惯性 (K=1.0) | K=1.0 | 直流值 0 dB（无正频率 0 dB 交越），ω=2 为 -3.01 dB / -45°，ω=4 为 -6.99 dB / -63.4°
preset: 增益翻倍 (K=2.0) | K=2.0 | 幅频整体上移 +6.02 dB（ωc≈3.46 rad/s，γ=120°），相频曲线完全重合
preset: 高增益追踪 (K=4.0) | K=4.0 | 幅频整体上移 +12.04 dB（ωc≈7.75 rad/s，γ≈104.5°），闭环稳态误差缩小
preset: 低增益衰减 (K=0.5) | K=0.5 | 幅频整体下移 -6.02 dB（直流/低频极限 -6.02 dB，无正频率交越），相频仍不变
:::

{{tip|为什么工程手册既常用「斜率 dB/dec」，又老提起「-3 dB 点」？|因为幅值下降到直流基准的 $1/\sqrt{2}\approx 0.7071$ 倍时，信号功率恰下降一半，$20\lg(1/\sqrt{2}) \approx -3.0103\,\text{dB}$；于是转折频率 $\omega=1/T$ 常被直观叫做「$-3\,\text{dB}$ 截止频率」。}}

:::quickcheck{id="2-3-qc-1" step="step-04" title="正弦稳态物理直觉 · 同频输出究竟变了哪两个量？"}
prompt: 稳定线性定常系统 $G(s)$ 在正弦信号 $r(t)=3\sin(5t)$ 长期激励下进入稳态，关于稳态输出 $c_{ss}(t)$，下列判断正确的是？
option: A | 输出频率会随着 $K$ 或 $T$ 变大而发生偏移
option: B | 输出仍保持角频率 $\omega=5\,\text{rad/s}$，振幅变为 $3\lvert G(j5)\rvert$，相角平移 $\angle G(j5)$
option: C | 若某高频处 $\lvert G(j\omega)\rvert<1$，系统就会产生正相位超前以补偿滞后
option: D | 只有 $\omega=1\,\text{rad/s}$ 时才能代入 $s=j\omega$
answer: B
explanation: 线性定常系统对纯正弦输入的稳态响应严格保频，所有改变仅体现为幅值乘以 $\lvert G(j\omega)\rvert$ 与相角平移 $\angle G(j\omega)$；一阶/纯极点惯性环节在高频虽被衰减，相位反而更滞后（趋近 $-90^\circ$ 或更负）。
:::

---

<!-- step-sync: step-11, step-12, step-13 -->

## 三、为什么要画 Bode 图？对数坐标与四步手绘骨架

如果直接在普通线性坐标轴上画 $\lvert G(j\omega)\rvert$，很快会碰壁：控制系统关心从 $0.01\,\text{rad/s}$ 到 $100\,\text{rad/s}$ 横跨四个数量级的频段，线性横轴会把低频全部挤死在原点边；更麻烦的是多个串联环节总传递函数要连乘，手算曲线极其痛苦。

Bode 图用两个巧思一次解决这两件事：横轴取对数频率 $\lg\omega$（每放大 $10$ 倍占据同等物理宽度，叫做**十倍频程 dec**），幅值纵轴改用**分贝**：

$$L(\omega) = 20\lg\lvert G(j\omega)\rvert \quad (\text{dB}), \qquad L_{\text{总}}(\omega) = \sum_{i} 20\lg\lvert G_i(j\omega)\rvert, \qquad \varphi_{\text{总}}(\omega) = \sum_{i} \varphi_i(\omega)$$

乘法瞬间变成加法——串联环节只要把各自折线与相角逐段上下相加就行！

:::diagram{id="diag-2-3-axes" ref="2-3-linear-vs-log-bode" caption="同一三阶环路 1/[s(s+1)(0.25s+1)] 在线性频率轴与对数 Bode 轴下的清晰度与折线骨架对比"}
:::

因此，先记住五类标准「积木块」（默认参数满足 $T>0,\ \omega_n>0,\ \zeta\in(0,1)$）的低频、拐点与高频渐近斜率，就能搭出典型最小相位系统的首轮 Bode 骨架：

| 典型环节 | 传递函数 $G(s)$ | 幅频 $L(\omega)$ 骨架 | 关键斜率 ($\text{dB/dec}$) | 相频 $\varphi(\omega)$ 范围 | 拐点精确修正 / 特征 |
|---|---|---|---|---|---|
| 比例环节 | $K\ (K>0)$ | 水平线 $20\lg K$ | $0$ | 恒为 $0^\circ$ | 改变整体高低而不改形状与相位 |
| 积分环节 | $1/s$ | 过 $(1, 0\,\text{dB})$ 直线 | $-20$ | 恒为 $-90^\circ$ | $\omega=1$ 处必过 $0\,\text{dB}$，无转折 |
| 微分环节 | $s$ | 过 $(1, 0\,\text{dB})$ 直线 | $+20$ | 恒为 $+90^\circ$ | 对高频噪声呈强烈放大趋势 |
| 一阶惯性 | $\dfrac{1}{Ts+1}\ (T>0)$ | 低频 $0\,\text{dB}$ 转 $-20$ | $0 \to -20$ | $0^\circ \to -90^\circ$ | 拐点 $\omega_1=1/T$ 处误差 $-3.01\,\text{dB}$、$-45^\circ$ |
| 二阶振荡 | $\dfrac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}\ (0<\zeta<1)$ | 低频 $0\,\text{dB}$ 转 $-40$ | $0 \to -40$ | $0^\circ \to -180^\circ$ | $\omega=\omega_n$ 时 $-90^\circ$，精确值 $20\lg\frac{1}{2\zeta}\,\text{dB}$ |

:::diagram{id="diag-2-3-typical" ref="2-3-typical-bode-library" caption="典型环节对数频率特性对比（积分、一阶惯性、二阶欠阻尼，点击图例可逐条叠加核对）"}
:::

手绘由正比例、积分与实一阶零极点构成的最小相位系统 Bode 渐近线骨架（若含二阶欠阻尼因子，则在 $\omega_n$ 处直接加减 $40\,\text{dB/dec}$），只循四步走：（1）**写标准型**：抽出时间常数（$\tau_i, T_j > 0$）与积分阶次 $\nu$，写成 $K \prod (\tau_i s + 1)/\bigl[s^\nu \prod (T_j s + 1)\bigr]$；（2）**标转折点**：将分母转折点 $1/T_j$ 与分子转折点 $1/\tau_i$ 一并从小到大排在横轴上；（3）**定最低频段**：起点由 $K/s^\nu$ 唯一决定，斜率 $-20\nu\,\text{dB/dec}$，在 $\omega=1\,\text{rad/s}$（或其延长线）高度为 $20\lg K\,\text{dB}$；（4）**逐拐点累加斜率**：每跨过一个一阶分母转折点，斜率减 $20\,\text{dB/dec}$（分子一阶转折点则加 $20\,\text{dB/dec}$）。

:::diagram{id="diag-2-3-workflow" ref="2-3-bode-skeleton-workflow" caption="Bode 图四步手绘骨架工作流（点击切换一阶惯性与含积分三阶环路手绘演示）"}
:::

在下方课堂三阶船舶航向环路 $G(s) = \frac{K}{s(Ts+1)(0.25s+1)}$ 实验台同时拖动增益 $K$ 与主惯性常数 $T$，看斜率如何从 $-20 \to -40 \to -60\,\text{dB/dec}$ 分段折转：点击 {{param|2-3-bode-lab|K=1.0,T=1.0|标准基准 (K=1.0, T=1.0)}}、{{param|2-3-bode-lab|K=2.0,T=1.0|增益翻倍 (K=2.0, T=1.0)}}、{{param|2-3-bode-lab|K=1.0,T=0.5|短惯性 (K=1.0, T=0.5)}}、{{param|2-3-bode-lab|K=1.0,T=2.0|大惯性 (K=1.0, T=2.0)}}。

:::lab{id="2-3-bode-lab" scene="bode_nyquist_lab" gainRange="0.5,5.0,0.5" settlingBand="0.05" timeHorizon="14" title="三阶航向环路 Bode 骨架交互实验：G(s) = K / [s(Ts+1)(0.25s+1)]" caption="同时拖动增益 K 与惯性常数 T：K 控制整条幅频曲线垂直升降（斜率与相位全不变）；T 控制第一转折频率 ω1 = 1/T 左右滑动，重塑中频段斜率与相位滞后" params="K=1.0,T=1.0"}
preset: 标准基准 (K=1.0, T=1.0) | K=1.0,T=1.0 | 拐点 ω1=1.0、ω2=4.0 rad/s；ωc≈0.78 rad/s，γ≈41.2°
preset: 增益翻倍 (K=2.0, T=1.0) | K=2.0,T=1.0 | 幅频整体上移 +6.02 dB，拐点仍在 1.0 与 4.0，ωc 推高至 1.22 rad/s，γ 降至 22.5°
preset: 短惯性 (K=1.0, T=0.5) | K=1.0,T=0.5 | 第一拐点 ω1=1/T 右移至 2.0 rad/s，高频滞后推迟，γ 增至 53.4°
preset: 大惯性 (K=1.0, T=2.0) | K=1.0,T=2.0 | 第一拐点左移至 0.5 rad/s，更早折向 -40 dB/dec，γ 降至 30.1°
:::

---

<!-- step-sync: step-14, step-15, step-16, step-17 -->

## 四、多频信号「重塑」、滤波权衡与实战验证

现实输入往往混杂慢变指令与快变扰动。依靠线性叠加原理，我们可以分别计算每个频率分量再合回时域，从而看懂时域波形为何被「重塑」。

**例题 2-3-2（多频叠加重塑）** 设系统 $G(s) = \frac{1}{s+1}$（转折 $\omega_1 = 1\,\text{rad/s}$），双频输入为 $r(t) = \sin(0.2t) + 0.5\sin(5t)$。
- **低频指令**（$\omega_L = 0.2\,\text{rad/s}$）：$\lvert G(j0.2)\rvert = \frac{1}{\sqrt{1+0.2^2}} \approx 0.9806$，$\angle G(j0.2) = -\arctan 0.2 \approx -11.31^\circ$，输出分量 $0.981\sin(0.2t - 11.31^\circ)$——几乎原封不动跟上；
- **高频扰动**（$\omega_H = 5\,\text{rad/s}$）：$\lvert G(j5)\rvert = \frac{1}{\sqrt{1+25}} \approx 0.1961$，$\angle G(j5) = -\arctan 5 \approx -78.69^\circ$，输出振幅降至 $0.5\times 0.1961 \approx 0.0981$；
- **合并稳态输出**：$c_{ss}(t) \approx 0.981\sin(0.2t - 11.31^\circ) + 0.0981\sin(5t - 78.69^\circ)$——锯齿般的高频抖动被大幅抹平，只留下微量滞后残余。

若进一步把扰动换成 $0.5\sin(20t)$，在 $\omega = 20\,\text{rad/s}$ 处 $\lvert G(j20)\rvert = 1/\sqrt{401} \approx 0.0499$，高频输出残幅骤降到 $0.0250$，曲线会比原信号光滑得多。这也解释了工程黄金准则：**舵机系统切忌盲目把高频带宽拉得无限宽**——在足够跟准低频操纵后，让高频幅频自然以 $-20$ 或 $-40\,\text{dB/dec}$ 滚降，才能守住执行机构寿命与传感器抗噪底线。

:::quickcheck{id="2-3-qc-2" step="step-16" title="Bode 图形变化判断 · 仅将开环增益 K 扩大一倍会怎样？"}
prompt: 对于固定结构的三阶环路 $G(s) = \frac{K}{s(s+1)(0.25s+1)}$，若仅将开环比例增益 $K$ 从 $1$ 提高到 $2$，其开环 Bode 图发生的变化是？
option: A | 幅频曲线 $L(\omega)$ 整体上移 $2\,\text{dB}$，相频曲线上移 $2^\circ$
option: B | 幅频曲线 $L(\omega)$ 整体垂直上移约 $6.02\,\text{dB}$，各转折频率与相频曲线 $\varphi(\omega)$ 保持不变
option: C | 第一转折频率从 $1\,\text{rad/s}$ 变为 $2\,\text{rad/s}$
option: D | 高频渐近斜率从 $-60\,\text{dB/dec}$ 变成 $-40\,\text{dB/dec}$
answer: B
explanation: $L(\omega)=20\lg(2\lvert G_0(j\omega)\rvert) = 20\lg\lvert G_0(j\omega)\rvert + 20\lg 2 \approx L_0(\omega) + 6.02\,\text{dB}$；由于 $K>0$ 为正实常数，转折时间常数、高频斜率与 $\angle G(j\omega)$ 均不随 $K$ 改变。
:::

:::deepdive{id="dd-2-3-matlab-bode" title="MATLAB/Octave 正弦滤波对比与三阶 Bode 绘图脚本" summary="展开运行双频滤波稳态对照与三阶环路增益翻倍的 Bode 绘图代码（兼容 Octave）"}
```matlab
if exist('OCTAVE_VERSION', 'builtin')
    pkg load control
end

s = tf('s');
w = logspace(-2, 2, 400);

% 1. 例题 2-3-2 双频滤波时域重构与解析稳态对照
G1 = 1 / (s + 1);
t = (0:0.01:40)';
r = sin(0.2*t) + 0.5*sin(5*t);
c = lsim(G1, r, t);
css = sin(0.2*t - atan(0.2))/sqrt(1.04) + 0.5*sin(5*t - atan(5))/sqrt(26);
figure('Name', '双频滤波时域重构对照');
plot(t, r, 'LineWidth', 1.2); hold on;
plot(t, c, 'LineWidth', 1.6);
plot(t, css, '--', 'LineWidth', 1.6);
grid on; legend('输入 r(t)', '零初态输出 c(t)', '解析稳态 c_{ss}(t)');
idx = t >= 10;
fprintf('G(j0.2) mag=%.4f, G(j5) mag=%.4f, t>=10s 最大偏差=%.3e\n', ...
    abs(1/(1+0.2j)), abs(1/(1+5j)), max(abs(c(idx)-css(idx))));

% 2. 实验台三阶环路 K=1 vs K=2 Bode 对照
G_k1 = 1 / (s * (s + 1) * (0.25*s + 1));
G_k2 = 2 * G_k1;
[mag1, ph1] = bode(G_k1, w);
[mag2, ph2] = bode(G_k2, w);
figure('Name', 'Bode 增益平移与相角不变验证');
subplot(2,1,1);
semilogx(w, 20*log10(squeeze(mag1)), 'LineWidth', 1.7); hold on;
semilogx(w, 20*log10(squeeze(mag2)), '--', 'LineWidth', 1.7);
grid on; ylabel('L(\omega) / dB'); legend('K=1', 'K=2 (+6.02 dB)');
subplot(2,1,2);
semilogx(w, squeeze(ph1), 'LineWidth', 1.7); hold on;
semilogx(w, squeeze(ph2), ':', 'LineWidth', 2.0);
grid on; xlabel('\omega (rad/s)'); ylabel('\varphi(\omega) (deg)');
```
:::

### 分层练习（独立思考后对照解答）

**习题 1（基础 · 一阶稳态与分贝换算）** 已知稳定系统 $G(s)=\frac{4}{0.25s+1}$，输入信号 $r(t)=3\sin(4t)$。求转折频率 $\omega_1$、$\omega=4\,\text{rad/s}$ 处幅频分贝值 $L(4)$ 与相角 $\varphi(4)$，并写出稳态输出 $c_{ss}(t)$。

**习题 2（进阶 · 三阶典型环路 Bode 骨架与精确偏差）** 已知开环传递函数 $G(s)=\frac{10}{s(0.5s+1)(0.1s+1)}$。写出标准型增益 $K$、各转折频率及低/中/高频段渐近线斜率；再分别计算 $\omega=1\,\text{rad/s}$ 与 $\omega=2\,\text{rad/s}$ 处渐近线高度、精确幅频分贝值及二者差值。

**习题 3（挑战 · 滤波时间常数区间设计）** 某船用传感器调理电路简化为 $G(s)=\frac{1}{Ts+1}$，要求 $\omega_L=0.5\,\text{rad/s}$ 慢舵令振幅保留不低于 $95\%$（即 $\lvert G(j0.5)\rvert \ge 0.95$），同时把 $\omega_H=10\,\text{rad/s}$ 海浪噪声压制到 $20\%$ 以下（$\lvert G(j10)\rvert \le 0.20$）。求时间常数 $T$ 的可行取值范围，并对推荐取值 $T=0.6\,\text{s}$ 复核两频点幅值缩放比与滞后相角。

:::deepdive{id="dd-2-3-exercises" title="核对全部习题参考解答" summary="展开查看习题 1–3 的完整数值演算与物理结论"}
1. **习题 1**：时间常数 $T=0.25\,\text{s}$，转折频率 $\omega_1 = 1/0.25 = 4\,\text{rad/s}$。输入频率恰落于转折点，故 $G(j4)=\frac{4}{1+j}$：幅值 $\lvert G(j4)\rvert = \frac{4}{\sqrt{2}} = 2\sqrt{2}\approx 2.8284$，分贝值 $L(4)=20\lg(2\sqrt{2})\approx 9.03\,\text{dB}$，相角 $\varphi(4)=-\arctan 1 = -45^\circ$。稳态输出为 $c_{ss}(t) = 3\times 2\sqrt{2}\sin(4t - 45^\circ) \approx 8.485\sin(4t - 45^\circ)$。
2. **习题 2**：标准型增益 $K=10$，积分阶次 $\nu=1$，两个一阶惯性转折频率依次为 $\omega_1 = 1/0.5 = 2\,\text{rad/s}$、$\omega_2 = 1/0.1 = 10\,\text{rad/s}$。各频段渐近线斜率为：低频（$\omega<2$）$-20\,\text{dB/dec}$、中频（$2<\omega<10$）$-40\,\text{dB/dec}$、高频（$\omega>10$）$-60\,\text{dB/dec}$。在 $\omega=1$ 处渐近线高度 $20\lg(10/1)=20.00\,\text{dB}$，精确值 $20\lg\bigl(10/(\sqrt{1.25}\sqrt{1.01})\bigr)\approx 18.99\,\text{dB}$，差值 $-1.01\,\text{dB}$；在 $\omega=2$ 处渐近线高度 $20\lg(10/2)\approx 13.98\,\text{dB}$，精确值 $20\lg\bigl(10/(2\sqrt{2}\sqrt{1.04})\bigr)\approx 10.80\,\text{dB}$，差值 $-3.18\,\text{dB}$（主要由 $\omega_1$ 的 $-3.01\,\text{dB}$ 与 $\omega_2$ 在 $\omega/\omega_2=0.2$ 处的 $-0.17\,\text{dB}$ 叠加而成）。
3. **习题 3**：由 $\frac{1}{\sqrt{1+(0.5T)^2}}\ge 0.95 \implies T \le 2\sqrt{0.95^{-2}-1}\approx 0.6574\,\text{s}$；由 $\frac{1}{\sqrt{1+(10T)^2}}\le 0.20 \implies T \ge \frac{\sqrt{24}}{10}\approx 0.4899\,\text{s}$，故可行区间为 $0.490\,\text{s} \le T \le 0.657\,\text{s}$。取 $T=0.6\,\text{s}$ 时，$\omega_L=0.5$ 处幅值 $0.9578$（相位 $-16.70^\circ$），$\omega_H=10$ 处幅值 $0.1644$（相位 $-80.54^\circ$），两项约束均满足（低频保留率紧贴 $95\%$ 下限以上，高频抑噪留有较多余量）。
:::

:::diagram{id="diag-2-3-overview" ref="2-3-interactive-overview" caption="单元 2-3 交互式全景总览：点击支柱卡片跳转对应小节"}
:::

:::symbols{title="本讲核心符号与物理量速查"}
$G(j\omega)$ | 频率特性（传递函数 $G(s)$ 在虚轴 $s=j\omega$ 上的复值切片） | —
$\omega$ | 正弦激励或频率分量的角频率（每秒弧度数） | $\text{rad/s}$
$\lvert G(j\omega)\rvert$ | 幅频特性 $M(\omega)$，稳态正弦振幅缩放倍数 | —
$\varphi(\omega)$ | 相频特性 $\angle G(j\omega)$，稳态正弦相位偏移（负值滞后） | $^\circ$
$L(\omega)$ | 对数幅频分贝值，$20\lg\lvert G(j\omega)\rvert$ | $\text{dB}$
$\text{dB/dec}$ | 十倍频程斜率（频率每增大 $10$ 倍时 $L(\omega)$ 的增减分贝数） | $\text{dB/dec}$
$\omega_1$ | 惯性环节转折频率 $1/T$（$-3.01\,\text{dB}$ 点，相位滞后 $45^\circ$） | $\text{rad/s}$
:::

---

**带着问题走进下一讲**：Bode 图把「放大几分贝」和「滞后多少度」拆开画成两张长条图，一眼看清低频跟踪与高频滤波分工；可当闭环系统慢慢加大增益走向失稳边缘时，真正咬住系统命运的是复平面上的关键禁区点 $(-1, j0)$。下一讲（**2-4｜Nyquist 图与频域指标入口**）我们将把幅频与相频重新拧成一条复平面曲线，正式定义并定量读出衡量安全距离的两大裕度指标——**相位裕度 $\gamma$** 与**增益裕度 $K_g$**！
