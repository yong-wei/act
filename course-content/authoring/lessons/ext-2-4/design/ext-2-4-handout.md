<!-- handout-edition: interactive -->
# ext-2-4 频响与阶跃响应互推严格证明

在 2-4 中，我们打通了“阶跃—脉冲—正弦”的因果桥梁，明确频率特性 $G(j\omega)$ 的物理直觉建立在内部渐近稳定的基石之上。本高阶拓展专题完成这套时频等价理论的最后一块严格拼图：**双向积分互推定理**。

:::symbols{title="本专题核心符号与函数空间速查"}
$D,\ G_r(s)$ | 直接前馈直通系数 $\lim_{s\to\infty}G(s)\in\mathbb{R}$ 与严格真分式有理部分 | -
$h(t),\ e_y(t)$ | 正则脉冲响应核与阶跃稳态余项 $e_y(t)=y_\infty - y(t)=\int_t^\infty h(\tau)\,\mathrm{d}\tau$ | $\text{s}^{-1},\ -$
$U(\omega),\ V(\omega)$ | 频率特性的实频特性与虚频特性，$G(j\omega)=U(\omega)+jV(\omega)$ | -
$R(\omega)$ | 剥离直通项后的残余实频特性，$R(\omega)=U(\omega)-D$ | -
$h_e(t),\ h_o(t)$ | 正则核在实轴上的偶延拓 $\frac{h(t)+h(-t)}{2}$ 与奇延拓 $\frac{h(t)-h(-t)}{2}$ | $\text{s}^{-1}$
$\mathrm{Si}(x)$ | 标准正弦积分函数，$\mathrm{Si}(x)=\int_0^x \frac{\sin u}{u}\,\mathrm{d}u$ | -
:::

我们将严格证明：对于因果、实系数、有限维、内部渐近稳定且带可选直通项的线性定常系统，**时域阶跃响应与频域实频特性 $U(\omega)$ 之间存在严格可逆、不损失任何信息的双射桥梁**——正向可通过分部积分避免数值微分放大噪声算得 $G(j\omega)$，逆向甚至只需知道实频特性 $U(\omega)$ 一侧的信息就能唯一重建整条阶跃曲线！

---

## 一、公理条件、直通分离与正则核衰减

为杜绝将有理系统与广义无界算子混用，本专题证明严格限定在如下**公理前提**之内：
- **系统性质**：零初始状态、实系数、有限维、因果、适当有理线性定常（LTI）系统；
- **内部渐近稳定与直通分离**：设系统无隐藏不可控或不可观不稳定模态（最小实现或全部内部特征根实部严格小于零），将其传递函数按多项式带余除法唯一分解为：
  $$G(s) = D + G_r(s)$$
  其中 $D = \lim_{s\to\infty}G(s) \in \mathbb{R}$ 为直接前馈直通系数，$G_r(s)$ 为**严格真分式**（分母阶次 $n$ 严格高于分子阶次 $m$），且 $G_r(s)$ 全部极点满足 $\mathrm{Re}(p_i) < 0$（注意：这排除了 2-4 讨论过的积分器 $1/s$ 与右半平面不稳定对象）。
- **正则核性质**：由 2-1 的广义脉冲响应分解，系统完整脉冲响应核为 $g(t) = D\delta(t) + h(t)1(t)$。正则脉冲响应核 $h(t)$ 在 $t<0$ 时恒为 $0$（**正则核的因果性**；而整体 $G(s)$ 允许在 $t=0$ 存在 $D\delta(t)$ 瞬时直通），且在 $t > 0$ 上满足：
  $$h(t) = \sum_{i,k} c_{ik} t^k e^{p_i t}$$
  因所有极点满足 $\mathrm{Re}(p_i) < 0$，必存在正常数 $C > 0$ 与衰减下界 $\alpha > 0$（取 $\alpha < \min_i |\mathrm{Re}(p_i)|$），使得对一切 $t > 0$ 成立一致性指数衰减估计：
  $$|h(t)| \le C e^{-\alpha t}$$
  从而立即可得 $h \in L^1(0,\infty) \cap L^2(0,\infty)$；同理，阶跃响应在 $t > 0$ 时满足 $y(t) = D + \int_0^t h(\tau)\,\mathrm{d}\tau$，具有有界终值 $y_\infty = G(0) = D + \int_0^\infty h(\tau)\,\mathrm{d}\tau$，且{{tip|稳态余项函数 $e_y(t)$|阶跃响应本身因平台终值 $y_\infty\neq 0$ 不绝对可积，改用“终值减瞬态”的余项 $e_y(t)=y_\infty-y(t)$ 才能获得指数衰减包络并安全进入傅里叶积分框架。}} $e_y(t) = y_\infty - y(t) = \int_t^\infty h(\tau)\,\mathrm{d}\tau$ 同样指数衰减：
  $$|e_y(t)| \le \frac{C}{\alpha} e^{-\alpha t} \implies e_y \in L^1(0,\infty)$$

> **为何不能直接对阶跃响应做傅里叶变换？** 因为只要直流增益 $y_\infty \neq 0$，阶跃信号 $y(t)$ 本身并不随 $t\to\infty$ 衰减为零（不满足绝对可积条件 $\int_0^\infty |y(t)|\,\mathrm{d}t < \infty$）。必须依靠正则核 $h(t)$ 或稳态偏差余项 $e_y(t)=y_\infty - y(t)$，才能够严格踏入绝对可积与傅里叶逆变换的数学安全区！

---

## 二、正向定理（时域 $\to$ 频域）：无微分分部积分恒等式

由 2-4 的频率特性与脉冲响应关系，直通项贡献常数实部 $D$，而绝对可积的正则核贡献傅里叶积分：
$$G(j\omega) = D + \int_0^\infty h(t)e^{-j\omega t}\,\mathrm{d}t$$
分离实部与虚部，立即给出脉冲核表达的实频与虚频积分：
$$U(\omega) = D + \int_0^\infty h(t)\cos(\omega t)\,\mathrm{d}t, \qquad V(\omega) = -\int_0^\infty h(t)\sin(\omega t)\,\mathrm{d}t$$

**工程难题与分部积分转化**：当手头只有实测阶跃响应 $y(t)$（满足 $y(0^+)=D,\; y(\infty)=y_\infty$）时，直接用数值差分 $\dot y(t) \approx \frac{y(t+\Delta t)-y(t)}{\Delta t}$ 近似 $h(t)$ 会把测量高频噪声剧烈放大。注意到对一切 $t > 0$ 恒有 $\frac{\mathrm{d}}{\mathrm{d}t} e_y(t) = -h(t)$ 且 $e_y(0^+) = y_\infty - D$、$\lim_{t\to\infty} e_y(t)e^{-j\omega t} = 0$，对正则核积分施用一次分部积分：
$$\int_0^\infty h(t)e^{-j\omega t}\,\mathrm{d}t = \Bigl[-e_y(t)e^{-j\omega t}\Bigr]_{0^+}^{\infty} - j\omega\int_0^\infty e_y(t)e^{-j\omega t}\,\mathrm{d}t = (y_\infty - D) - j\omega\int_0^\infty \bigl(y_\infty - y(t)\bigr)e^{-j\omega t}\,\mathrm{d}t$$
两边同加 $D$ 立刻抵消直通项，导出极其整洁的**无微分正向计算恒等式**：
$$G(j\omega) = y_\infty - j\omega \int_0^\infty \bigl(y_\infty - y(t)\bigr)e^{-j\omega t}\,\mathrm{d}t$$
再把 $e^{-j\omega t} = \cos(\omega t) - j\sin(\omega t)$ 代入分离实虚部，得到完全无需对原始阶跃数据求导的实频、虚频公式：
$$U(\omega) = y_\infty - \omega \int_0^\infty \bigl(y_\infty - y(t)\bigr)\sin(\omega t)\,\mathrm{d}t, \qquad V(\omega) = -\omega \int_0^\infty \bigl(y_\infty - y(t)\bigr)\cos(\omega t)\,\mathrm{d}t$$
提示注意数学诚实边界：分部积分只是**避免了直接数值求导在高频测量噪声下产生的局部导数尖峰爆炸**，而非消除一切观测误差；若实际有限观测时长 $L$ 内噪声残差 $n(t)$ 不衰减或 $y_\infty$ 估计存在偏差 $\delta$，仍会通过积分微扰 $\Delta G(j\omega)=\delta e^{-j\omega L}+j\omega\int_0^L n(t)e^{-j\omega t}\,\mathrm{d}t$ 在有限截断窗口与高频处引入误差。

---

## 三、逆向定理（频域 $\to$ 时域）：因果偶奇延拓与 Fubini 重建

现在挑战真正惊艳的反问题：**只已知实频特性 $U(\omega)$，如何反推出整条脉冲响应 $h(t)$ 与单位阶跃响应 $y(t)$？**

### 3.1 因果偶奇延拓的唯一锁死机制

将定义在 $t > 0$ 的正则核 $h(t)$（记住 $t<0$ 时因因果性 $h(t)\equiv 0$）构造为定义在整个实轴 $(-\infty, +\infty)$ 上的**偶延拓函数**与**奇延拓函数**（图 ext-2-4-1）：
$$h_e(t) = \frac{h(t) + h(-t)}{2}, \qquad h_o(t) = \frac{h(t) - h(-t)}{2}$$
奇迹在于因果律带来的半轴为零性质——对任意正时刻 **$t > 0$**，对称负半轴点必满足 $h(-t) = 0$，因而无需任何假设即在所有正时间域恒成立：
$$h(t) = 2 h_e(t) = 2 h_o(t) \qquad (t > 0)$$
同时对偶延拓 $h_e(t)$ 取傅里叶变换（记残余实频为 $R(\omega) = U(\omega) - D$）：
$$\int_{-\infty}^{\infty} h_e(t)e^{-j\omega t}\,\mathrm{d}t = \frac{1}{2}\int_0^\infty h(t)(e^{-j\omega t} + e^{j\omega t})\,\mathrm{d}t = \int_0^\infty h(t)\cos(\omega t)\,\mathrm{d}t = U(\omega) - D = R(\omega)$$
这说明：**残余实频特性 $R(\omega) = U(\omega) - D$ 恰好就是偶延拓核 $h_e(t)$ 的完整（实值）傅里叶变换！** 对实值、分段光滑且属于 $L^1$ 的 $h_e(t)$ 直接应用傅里叶逆变换（利用 $R(\omega)$ 为偶函数），立即在一切 $t > 0$ 逐点收敛得到：
$$h(t) = 2h_e(t) = \frac{1}{\pi}\int_{-\infty}^{\infty} R(\omega)e^{j\omega t}\,\mathrm{d}\omega = \frac{2}{\pi}\int_0^\infty \bigl(U(\omega) - D\bigr)\cos(\omega t)\,\mathrm{d}\omega \qquad (t > 0)$$
同理若把奇延拓 $h_o(t)$ 做傅里叶变换得 $jV(\omega)$，则在同样条件（详见 3.2 节收敛注记）下对 $t>0$ 可得纯虚频反演式 $h(t) = -\frac{2}{\pi}\int_0^\infty V(\omega)\sin(\omega t)\,\mathrm{d}\omega$。由于因果系统唯一确定同一个 $h(t)$，这同时从时频深处揭示了一个核心定理：**对于因果渐近稳定系统，实频特性 $U(\omega)-D$ 与虚频特性 $V(\omega)$ 并不相互独立，知道完整 $U(\omega)$（由于 $D = \lim_{\omega\to\infty} U(\omega)$ 亦可由实频高频极限唯一确定）就已经锁定了系统的全部输入—输出因果信息！**

![因果偶奇延拓反演原理图](../media/processed/ext-2-4-fig-01-causal-even-odd.webp)
*图 ext-2-4-1 (a) 正则脉冲核与偶延拓加倍 $2h_e(t)$ 在 $t>0$ 严格重合；(b) 奇延拓加倍 $2h_o(t)$ 与因果互锁几何直觉*

### 3.2 高频阶数、Fubini 绝对可积换序与阶跃响应反演公式

先严格检验 $R(\omega) = U(\omega) - D$ 的高频衰减速率：
将严格真分式 $G_r(s)$ 在 $s \to \infty$ 处按降幂展开为实系数洛朗级数（$a_k \in \mathbb{R}$）：
$$G_r(s) = \frac{a_1}{s} + \frac{a_2}{s^2} + \frac{a_3}{s^3} + \cdots$$
代入 $s = j\omega$ 并按实虚部分离，发现奇数负幂项全部落入虚部、偶数负幂项全部落入实部：
$$R(\omega) = U(\omega) - D = -\frac{a_2}{\omega^2} + \frac{a_4}{\omega^4} - \cdots = O(\omega^{-2}), \qquad V(\omega) = -\frac{a_1}{\omega} + \frac{a_3}{\omega^3} - \cdots = O(\omega^{-1})$$
（特别地，对典型一阶系统 $\frac{1}{Ts+1}$，实频满足 $R(\omega)=\frac{1}{1+T^2\omega^2}$，故被积函数 $\frac{R(\omega)}{\omega} = \frac{1}{\omega(1+T^2\omega^2)} \sim \frac{1}{T^2\omega^3}$ 为精确 $\Theta(\omega^{-3})$ 量级；对相对阶次为 $r \ge 1$ 的一般实系数严格真分式，普遍上界可达 $R(\omega)=O(\omega^{-2\lceil r/2\rceil})$。）

因为 $R(\omega)$ 在 $\omega=0$ 处有界连续、在 $\omega\to\infty$ 至少以 $O(\omega^{-2})$ 衰减，从而 **$R \in L^1(0,\infty)$**！于是对任意固定 $t > 0$，二重积分满足 Fubini 绝对可积检验：
$$\int_0^t \int_0^\infty \bigl|R(\omega)\cos(\omega r)\bigr|\,\mathrm{d}\omega\,\mathrm{d}r \le t \|R\|_{L^1(0,\infty)} < \infty$$
这保证了如下{{tip|Fubini 合法换序|因 $R(\omega)=O(\omega^{-2})$ 在零频连续且高频绝对可积，二重绝对积分被 $t\|R\|_{L^1}$ 严格控界，交换积分次序无需依赖条件收敛技巧。}}**Fubini 合法交换积分次序**，并将直通跳变 $y(0^+) = D$ 计入：
$$y(t) = D + \int_0^t h(r)\,\mathrm{d}r = D + \frac{2}{\pi}\int_0^\infty R(\omega)\left(\int_0^t \cos(\omega r)\,\mathrm{d}r\right)\mathrm{d}\omega$$
积出内层得到最终的**实频反推阶跃响应严格公式**：
$$y(t) = D + \frac{2}{\pi}\int_0^\infty \frac{U(\omega) - D}{\omega}\sin(\omega t)\,\mathrm{d}\omega \qquad (t > 0)$$

:::derivation{id="ext-2-4-inv-deriv" title="四步打通因果反演：仅凭实频 U(ω) 唯一重建阶跃响应 y(t)"}
step: 第 1 步 · 因果偶延拓唯一确定正则核 | h(t) = 2h_e(t) = h(t) + h(-t) \qquad (t > 0) | 因因果系统在 $t<0$ 恒有 $h(-t)=0$，正时间半轴上正则核由偶延拓唯一确定
step: 第 2 步 · 偶延拓傅里叶变换得 R(ω) | \int_{-\infty}^{\infty} h_e(t)e^{-j\omega t}\,\mathrm{d}t = \int_0^\infty h(t)\cos(\omega t)\,\mathrm{d}t = U(\omega)-D = R(\omega) | 剥离直通项 $D=\lim_{\omega\to\infty}U(\omega)$ 后，$R(\omega)$ 恰好是偶延拓核的实值全轴谱
step: 第 3 步 · 傅里叶逆变换回正则核 | h(t) = \frac{2}{\pi}\int_0^\infty \big(U(\omega)-D\big)\cos(\omega t)\,\mathrm{d}\omega \qquad (t > 0) | 由 $R(\omega)=O(\omega^{-2})\in L^1(0,\infty)$ 保证逐点绝对收敛
step: 第 4 步 · Fubini 积分还原阶跃响应 | y(t) = D + \frac{2}{\pi}\int_0^\infty \frac{U(\omega)-D}{\omega}\sin(\omega t)\,\mathrm{d}\omega \qquad (t > 0) | 一般有 $R(\omega)=O(\omega^{-2})$，故被积核满足 $O(\omega^{-3})$ 高频上界、实际截断误差满足 $O(\Omega^{-2})$ 上界（当 $a_2\neq 0$ 时，非振荡包络为 $\Theta(\omega^{-3})$，固定 $t>0$ 的绝对尾积分为 $\Theta(\Omega^{-2})$），且 $y(0^+)=D$
:::

请务必把握该公式的三项数学精微细节：
1. {{tip|$\omega=0$ 的可去奇点|虽然分母含有 $\omega$，但分子 $\sin(\omega t)$ 在 $\omega\to 0$ 时以 $\omega t$ 同阶趋零，补定义为连续极限 $t$ 即可消除假奇性，数值求积切忌直接用 `0/0`。}} **$\omega=0$ 的可去奇点**：当 $\omega\to 0$ 时 $\frac{\sin(\omega t)}{\omega} \to t$，按连续极限补定义，被积函数在零频处光滑无奇性；
2. **绝对收敛与初值验证**：因 $\frac{U(\omega)-D}{\omega} = O(\omega^{-3})$，分离直通项后的阶跃反演积分**绝对收敛**（在频率截断 $\Omega$ 处剩余绝对尾积分呈 $O(\Omega^{-2})$ 迅速消退）；且由上述 Fubini 估计立即可见 $|y(t)-D| \le \frac{2t}{\pi}\|R\|_1 \xrightarrow{t\to 0^+} 0$，精确还原初值跳变 $y(0^+)=D$！
3. **纯虚频反演与未分离直通时的收敛差别（{{tip|Dirichlet 条件收敛与 Gibbs 振荡|衰减仅为 $O(\omega^{-1})$ 的振荡积分不满足绝对可积；在有限频带截断 $\Omega$ 下，未分离直通项的阶跃积分首次峰值达 $1.17898D$，超出平台的绝对过冲约为 $\lvert D\rvert$ 的 $17.90\%$（等价于经典奇延拓跳变量 $2\lvert D\rvert$ 的 $8.949\%$），提高截断频率只会把振荡向 $t=0^+$ 推挤而不会压低峰值。}}）**：相比之下，当 $a_1 \neq 0$ 时 $V(\omega) = -\frac{a_1}{\omega} + O(\omega^{-3})$ 仅呈 $1/\omega$ 衰减，因此纯虚频脉冲反演 $-\frac{2}{\pi}\int_0^\infty V(\omega)\sin(\omega t)\,\mathrm{d}\omega$ 通常**仅在固定 $t>0$ 下按 Dirichlet 判别法条件收敛**；同理，若含 $D \neq 0$ 时偷懒不先减去 $D$，虽有恒等式 $\frac{2}{\pi}\int_0^\infty \frac{D}{\omega}\sin(\omega t)\,\mathrm{d}\omega = D$（$t>0$），但该 Dirichlet 积分在 $t=0$ 邻域**不一致收敛**，一旦进行有限频带截断，在 $t=0^+$ 附近必然爆出不随 $\Omega$ 增大而消退的严重 Gibbs 振荡（如图 ext-2-4-2(b) 红线在首采样点 $t=0.005\,\text{s}$ 实测偏差高达 $0.405$；对 $D=0.5$ 而言，连续时间首次绝对过冲约 $0.0894$，即约为 $\lvert D\rvert$ 的 $17.90\%$、等价于奇延拓跳变量 $2\lvert D\rvert$ 的 $8.949\%$）！

---

## 四、Floyd 梯形折线逼近与 Octave 双向实验核验

### 4.1 经典 Floyd 实频梯形分解算法

工程上在试验台测得一条实频曲线后，如果不想做数值辛普森求积，早期航空控制先驱 Floyd 提出了一种解析优雅的手算/编程两用方法：先把已分离直通项后的实频差 $R(\omega) = U(\omega) - D$（在截断高频段 $[0, \Omega]$ 外置零）用若干相连线段近似为带符号（允许正负叠加）的{{tip|Floyd 基准直角梯形|任意分段折线都可以拆成若干个从零频出发、平坦段保持常数 $A$ 并在 $[a,b]$ 上斜降到零的带符号直角梯形叠加，从而统一复用同一套正弦积分闭合解析表。}}直角梯形之和，其中每个基准梯形在 $[0, a]$ 上保持常高度 $A$、在 $[a, b]$（$b > a$）上线性斜坡降至 $0$。将该梯形代入逆向公式，即可借助标准正弦积分 $\mathrm{Si}(x) = \int_0^x \frac{\sin u}{u}\,\mathrm{d}u$ 与初等三角函数精确封闭积出解析贡献：
$$\Delta y_{\mathrm{trap}}(t) = \frac{2A}{\pi(b-a)}\left[ b\,\mathrm{Si}(bt) - a\,\mathrm{Si}(at) + \frac{\cos(bt) - \cos(at)}{t} \right]$$
（在负梯形算例 $A=-0.5,\;a=1,\;b=2,\;t=1$ 下经 Octave 独立核验，该闭合解析公式用内置 `sinint` 计算与分段自适应 `quadgk` 求积的绝对差为 $1.67\times 10^{-16}$（以全数值积分计算 $\mathrm{Si}$ 亦为 $5.55\times 10^{-17}$），同属双精度机器精度量级！）

### 4.2 Octave 双向数值互推三组对照实验

选取包含直接直通项 $D=0.5$ 的稳定二阶系统 $G(s) = 0.5 + \frac{2}{s^2 + 1.2s + 2}$（极点为 $-0.6 \pm j1.281$，稳态终值 $y_\infty = 1.5$），分设三组明确界定误差与容差的对比实验（见图 ext-2-4-2）：

1. **实验 A（无噪、充分采样步长 $\Delta t = 0.005\,\text{s}, L=20\,\text{s}$ 正向分部积分）**：用无微分分部积分恒等式在 120 点离散频网 $\omega \in [0.05, 8.0]\,\text{rad/s}$ 上重构频率特性，该频网上的实频最大偏差为 $1.36\times 10^{-4}$、虚频最大偏差为 $8.93\times 10^{-6}$；
2. **实验 B（含高频正弦测噪 $n(t)=0.01\sin(60t)$ 正向对比）**：取 $t\ge 0$ 等步长阶跃响应采样（`step(G,t)` 首点已含 $y(0^+)=D$，故不含 $t=0$ 理想脉冲项），直接前向差分 $\Delta y/\Delta t$ 在时域出现高达 $1.428$ 的剧烈求导尖峰（超出真实正则脉冲峰值 $0.832$ 近一倍），而分部积分形式平稳输出低频实频特性（上述 120 点频网局部最大偏差 $1.36\times 10^{-3}$），清晰印证避免微分尖峰之效；
3. **实验 C（自适应 `quadgk` 逆向截断与高精度收敛边界）**：在 $t \in [0.005, 6.005]\,\text{s}$（步长 $0.015\,\text{s}$）均匀网格上与精确阶跃解作最大绝对偏差比较：分离 $D$ 时，截断带宽 $\Omega = 5, 15, 60\,\text{rad/s}$ 的全局最大误差依次按 $O(\Omega^{-2})$ 阶梯降至 $1.98\times 10^{-2}$、$2.16\times 10^{-3}$、$1.24\times 10^{-4}$；当扩大到 $\Omega = 300\,\text{rad/s}$ 时，理论截断上界 $|E_\Omega(t)| \le \frac{2}{\pi(\Omega^2 - 2)} < 7.08\times 10^{-6}$，实算最大误差恰为 $3.89\times 10^{-6}$！而不分离 $D$ 直接积分即使截断取 $\Omega=60$ 仍在首采样点 $t=0.005\,\text{s}$ 处残留 $0.405$ 的 Gibbs 偏差（连续时间首次过冲约 $0.0894$，离散网格最大正偏差约 $0.0884$）。

<!-- pdf-exclude-start -->
拖动下方二阶系统谱分析交互台的参数，定性感受{{tip|阻尼比与高频衰减尾部|欠阻尼系统 $\zeta$ 越小时，实频特性在 $\omega_n$ 附近起伏越陡峭，高频有效能量延伸更远；数值逆变换反演时必须把截断频率 $\Omega$ 推得足够高才能准确还原峰谷与超调。}}：切换 {{param|ext-2-4-second-order-lab|zeta=0.25,wn=1|欠阻尼尖峰（ζ=0.25, ωn=1）}}、{{param|ext-2-4-second-order-lab|zeta=0.5,wn=1|中等阻尼（ζ=0.50, ωn=1）}} 与 {{param|ext-2-4-second-order-lab|zeta=0.707,wn=1|临界最优平顶（ζ=0.707, ωn=1）}}。

:::lab{id="ext-2-4-second-order-lab" scene="second_order_spectrum" title="标准二阶系统时频响应联动观察台" caption="调节阻尼比 ζ 与无阻尼固有频率 ωn，实时对照时域阶跃响应波形超调与对应复平面特征根衰减包络，理解稳定内部模态如何决定实频 R(ω) 与正则核 h(t) 的衰减速率" params="zeta=0.5,wn=1" timeHorizon="12"}
preset: 弱阻尼振荡 | zeta=0.25,wn=1 | 理论超调 44.43%，衰减慢，高频截断须放宽
preset: 中等阻尼 | zeta=0.5,wn=1 | 理论超调 16.30%，峰谷平衡
preset: 工程常用平顶 | zeta=0.707,wn=1 | 理论超调 4.33%，衰减迅速
:::
<!-- pdf-exclude-end -->

![Octave 双向数值互推对照实验](../media/processed/ext-2-4-fig-02-octave-roundtrip.webp)
*图 ext-2-4-2 $G(s)=0.5+\frac{2}{s^2+1.2s+2}$ 双向验证：(a) 无噪与含噪下正向分部积分对比；(b) 分离 $D$ 下 $O(\Omega^{-2})$ 高精度收敛 vs 未分离 $D$ 的 Gibbs 振荡*

:::quickcheck {id="qc-ext-2-4-bounds" title="专题自测 1：因果互推收敛条件与直通项分离必要性"}
prompt: 为用实频特性反演公式精确复现含直通项稳定系统 $G(s) = D + G_r(s)$（$D \neq 0$）在 $(0, T]$ 上的阶跃响应，下列陈述**在数学与数值上完全严谨**的是（ ）。
option: A | 若预先分离出 $D$ 对被积核 $(U(\omega)-D)\sin(\omega t)/\omega$ 积分，截断频率 $\Omega$ 增大时绝对截断尾误差呈 $O(\Omega^{-2})$ 收敛，且在 $t\to 0^+$ 极限恰好还原 $y(0^+)=D$
option: B | 因阶跃响应本身是绝对可积函数，直接对其做傅里叶逆变换即可导出互推公式
option: C | 即使系统含有右半平面极点，只要取截断频带 $\Omega=300$ 一样能反演出真实的时域波形
option: D | 对因果系统而言，必须同时测出全部 $U(\omega)$ 和 $V(\omega)$ 才能够唯一反演脉冲响应 $h(t)$
answer: A
explanation: B 错在当阶跃稳态 $y_\infty \neq 0$（以及一般稳定非零平台阶跃信号，注意 $D\neq 0$ 并不能自动保证 $y_\infty \neq 0$）时，$y(t)$ 并不在 $[0,\infty)$ 上绝对可积；C 错在右半平面极点系统正则核 $h(t)$ 指数发散不属于 $L^1$，虚轴积分不再反映时域脉冲核；D 错在由于因果性导致 $h(t)=2h_e(t)$（$t>0$），单凭 $U(\omega)$（含极限 $D$）即可唯一重建脉冲与阶跃响应。只有 A 精确表述了分离直通项后的 Fubini 绝对可积积分核 $(U-D)\sin(\omega t)/\omega$ 的收敛阶数与零点直通跳变。
:::

:::quickcheck {id="qc-ext-2-4-first-order" title="专题自测 2：由一阶惯性实频 U(ω)=1/(1+T^2ω^2) 反演阶跃响应"}
prompt: 已知某无直通项（$D=0$）因果渐近稳定一阶系统的实频特性为 $U(\omega) = \frac{1}{1 + T^2\omega^2}$（$T > 0$）。在固定 $t > 0$ 下对其施用实频阶跃反演公式 $y(t)=\frac{2}{\pi}\int_0^\infty \frac{U(\omega)}{\omega}\sin(\omega t)\,\mathrm{d}\omega$，关于其被积函数高频渐近阶数与积出结果，完全正确的是（ ）。
option: A | 被积函数在 $\omega\to\infty$ 按 $O(\omega^{-1})$ 衰减，仅条件收敛，积出 $1 - e^{-t/T}$
option: B | 被积函数在 $\omega=0$ 处发散至无穷大，必须剔除零频邻域后才可积分
option: C | 由于缺少虚频特性 $V(\omega)$，该积分只能还原出稳态终值 $1$ 而无法确定时间常数 $T$
option: D | 被积函数在 $\omega\to\infty$ 按 $O(\omega^{-3})$ 衰减，其幅值包络 $1/[\omega(1+T^2\omega^2)]$ 为精确 $\Theta(\omega^{-3})$ 量级，积分绝对收敛，积出精确阶跃响应 $1 - e^{-t/T}$
answer: D
explanation: 被积函数为 $\frac{\sin(\omega t)}{\omega(1+T^2\omega^2)}$：在 $\omega\to 0$ 时极限为有限值 $t$（可去奇点）；因含振荡因子 $\sin(\omega t)$（在 $\omega_k=k\pi/t$ 处取零），整项仅成立 $O(\omega^{-3})$，但其非振荡包络 $\frac{1}{\omega(1+T^2\omega^2)} \sim \frac{1}{T^2\omega^3}$ 为精确 $\Theta(\omega^{-3})$ 量级，故满足绝对可积！利用部分分式 $\frac{1}{\omega(1+T^2\omega^2)}=\frac{1}{\omega}-\frac{T^2\omega}{1+T^2\omega^2}$ 及标准积分 $\int_0^\infty \frac{\sin\omega t}{\omega}\mathrm{d}\omega=\frac{\pi}{2}$ 与 $\int_0^\infty \frac{\omega\sin\omega t}{\omega^2+1/T^2}\mathrm{d}\omega=\frac{\pi}{2}e^{-t/T}$，立刻严谨算得 $y(t)=\frac{2}{\pi}(\frac{\pi}{2}-\frac{\pi}{2}e^{-t/T})=1-e^{-t/T}$！
:::

:::quickcheck {id="qc-ext-2-4-ibp-noise" title="专题自测 3：无微分分部积分与 Floyd 梯形分解适用机理"}
prompt: 当工程师在试验台上测得一段包含高频测量噪声 $n(t)$ 与有限观测截断窗口 $L$ 的稳定阶跃响应 $y(t)$，准备正向重构频率特性 $G(j\omega)$ 并进一步逆向校验时，下列判断最严谨的是（ ）。
option: A | 直接对含噪阶跃数据做前向数值差分 $\Delta y/\Delta t$ 即可无损还原真实脉冲响应 $h(t)$
option: B | 分部积分恒等式 $G(j\omega)=y_\infty - j\omega\int_0^\infty (y_\infty - y(t))e^{-j\omega t}\,\mathrm{d}t$ 能够消除一切观测误差与截断偏差
option: C | 分部积分避开了直接数值微分在高频噪声下的尖峰放大效应，但若观测窗口 $L$ 有限或稳态终值 $y_\infty$ 估计存在偏差 $\delta$，仍会在高频与截断边界引入积分微扰
option: D | Floyd 梯形分解仅适用于全正值的实频特性，绝不能用正负带符号梯形叠加逼近负实频段
answer: C
explanation: 正如实验 B 所示，直接差分把高频正弦噪声放大至 $1.428$（远超真实脉冲峰 $0.832$）；分部积分将求导转为带平滑积分的运算从而规避局部尖峰，但数学上仍受有限观测时长 $L$ 与终值偏差 $\delta$ 的微扰限制（$\Delta G=\delta e^{-j\omega L}+j\omega\int_0^L n e^{-j\omega t}\mathrm{d}t$）。至于 Floyd 梯形逼近允许正负带符号叠加，完全适用于含负值段的二阶及高阶系统实频曲线。
:::

:::deepdive {id="dd-ext-2-4-octave" title="验证脚本：Octave 实验 A/B/C 与 Floyd 负梯形全流程复现代码" summary="完整复现实验 A 正向无噪 IBP、实验 B 含噪求导尖峰对比、实验 C quadgk 截断及未分离 Gibbs、以及 Floyd 负梯形精度验证。"}
在 GNU Octave（`pkg load control`）中直接运行以下完整脚本，即可复现主要实验结果及机器精度量级核验：
```matlab
pkg load control;
D = 0.5; wd = sqrt(2 - 0.36); y_inf = 1.5;
G = tf([0.5, 0.6, 3], [1, 1.2, 2]);
U_fn = @(w) D + 2 * (2 - w.^2) ./ ((2 - w.^2).^2 + (1.2 * w).^2);
R_fn = @(w) 2 * (2 - w.^2) ./ ((2 - w.^2).^2 + (1.2 * w).^2);
V_fn = @(w) -2.4 * w ./ ((2 - w.^2).^2 + (1.2 * w).^2);

% 实验 A & B：正向无微分 IBP vs 含噪差分
t_fwd = (0:0.005:20)'; [y_true, ~] = step(G, t_fwd);
y_noisy = y_true + 0.01 * sin(60 * t_fwd);
h_diff_noisy = diff(y_noisy) ./ diff(t_fwd);
w_grid = linspace(0.05, 8.0, 120)';
U_ibp_c = zeros(size(w_grid)); V_ibp_c = zeros(size(w_grid)); U_ibp_n = zeros(size(w_grid));
for i = 1:length(w_grid)
  wi = w_grid(i);
  U_ibp_c(i) = y_inf - wi * trapz(t_fwd, (y_inf - y_true) .* sin(wi * t_fwd));
  V_ibp_c(i) = -wi * trapz(t_fwd, (y_inf - y_true) .* cos(wi * t_fwd));
  U_ibp_n(i) = y_inf - wi * trapz(t_fwd, (y_inf - y_noisy) .* sin(wi * t_fwd));
end
printf('Exp A/B: dU=%.3e, dV=%.3e, noisy dU=%.3e, diff spike=%.4f\n', ...
  max(abs(U_ibp_c - U_fn(w_grid))), max(abs(V_ibp_c - V_fn(w_grid))), ...
  max(abs(U_ibp_n - U_fn(w_grid))), max(abs(h_diff_noisy)));

% 实验 C：逆向 quadgk 截断与未分离 D 的 Gibbs 对照
t_inv = (0.005:0.015:6.005)';
y_ref = y_inf - exp(-0.6 * t_inv) .* (cos(wd * t_inv) + (0.6 / wd) * sin(wd * t_inv));
for Omega = [5, 15, 60, 300]
  y_rec = arrayfun(@(tk) D + (2/pi)*quadgk(@(w) R_fn(w).*sin(w*tk)./w, 0, Omega, 'RelTol', 1e-10, 'AbsTol', 1e-12), t_inv);
  printf('Exp C Omega=%3d -> max |err| = %.3e\n', Omega, max(abs(y_rec - y_ref)));
end
y_unsep60 = arrayfun(@(tk) (2/pi)*quadgk(@(w) U_fn(w).*sin(w*tk)./w, 0, 60, 'RelTol', 1e-10, 'AbsTol', 1e-12), t_inv);
printf('Exp C unsep Omega=60 -> t0 err=%.3e\n', abs(y_unsep60(1) - y_ref(1)));

% Floyd 负梯形解析式 vs 分段自适应 quadgk 精度校验 (A=-0.5, a=1, b=2, t=1)
A = -0.5; a = 1; b = 2; t = 1;
y_floyd = 2*A/(pi*(b-a)) * (b*sinint(b*t) - a*sinint(a*t) + (cos(b*t)-cos(a*t))/t);
y_num = (2/pi) * (quadgk(@(w) A*sin(w*t)./w, 0, a, 'RelTol', 1e-13, 'AbsTol', 1e-14) + ...
  quadgk(@(w) (A*(b-w)/(b-a)).*sin(w*t)./w, a, b, 'RelTol', 1e-13, 'AbsTol', 1e-14));
printf('Floyd check diff = %.3e\n', abs(y_floyd - y_num));
```
:::

---

<!-- pdf-replace: ## 本专题要点小结 -->
## 本专题要点小结

1. **前置封闭域**：因果性、实系数适当有理传函与内部渐近稳定（$G=D+G_r$ 且正则核指数衰减）保证 $h \in L^1\cap L^2$ 及稳态余项 $e_y \in L^1$。
2. **双向恒等式与因果唯一性**：正向无微分公式 $G(j\omega) = y_\infty - j\omega\int_0^\infty (y_\infty - y(t))e^{-j\omega t}\mathrm{d}t$ 规避数值微分尖峰；逆向因果偶延拓 $h(t)=2h_e(t)$（$t>0$）与 Fubini 换序导出的 $y(t) = D + \frac{2}{\pi}\int_0^\infty \frac{U(\omega)-D}{\omega}\sin(\omega t)\mathrm{d}\omega$ 揭示“单凭实频特性即可唯一锁死因果响应”。
3. **直通分离护城河**：必须预先剥离 $D = \lim_{\omega\to\infty}U(\omega)$，使被积函数达到 $O(\omega^{-3})$ 绝对可积并消除零点处的 Gibbs 剧烈振荡。
