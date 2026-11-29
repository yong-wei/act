<!-- handout-edition: interactive -->
# 单元 5-2｜非线性系统的最小分析入口：局部线性化、相平面与描述函数

- **课程**：自动控制原理　｜　**卷次**：第五卷 非线性、自主系统与前沿方法　｜　**前置**：5-1 线性主干的边界（饱和、死区、滞回、切换与失配）
- **核心问题**：走出第 5-1 讲的线性边界之后，面对工作点偏移、二阶相轨迹绕圈以及开关/饱和引发的自持振荡，最小而有效的三把非线性分析工具各自看什么、算什么、什么时候不能硬套？

:::diagram{id="5-2-nonlinear-roadmap-diag" ref="5-2-nonlinear-roadmap" caption="单元 5-2 学习路线：雅可比局部线性化、相平面与描述函数分析闭环"}
:::

<!-- step-sync: step-01, step-02, step-03 -->
## 一、面对非线性边界：先选对观察显微镜

小信号下表现稳健的控制器，遇到大角度指令、传动间隙或阈值切换后会表现出三类截然不同的“异常”：有时只是增益随工作点变软或变硬；有时初始偏差稍大轨迹便被推向完全不同的分支；有时零外输入下输出却停在固定幅值附近周期摆动。只靠一条线性传递函数无法同时解释这三件事，而工程上经典的“最小三件套”恰好各有明确分工：

:::diagram{id="5-2-nonlinear-tool-comparison-diag" ref="5-2-nonlinear-tool-comparison" caption="三大最小非线性边界工具（雅可比、相平面、描述函数）的分工与失效界定"}
:::

1. **局部线性化（雅可比矩阵）**：围绕某个平衡工作点检验一阶小扰动，判断小幅微调还能否继续使用传递函数与特征值结论。
2. **相平面（状态与速度平面）**：把二阶微分方程的时间轴隐去，直接画出全平面向量场与多条初值轨迹，一眼看清平衡点吸引域和闭合周期轨道（极限环）。
3. **描述函数法（基波谐波近似）**：把高次谐波交给线性部分的低通特性滤掉，只保留非线性环节对正弦输入的基波等效增益 $N(A)$，从而回到 Nyquist 平面用几何交点 $G(j\omega)=-1/N(A)$ 预判自振频率与幅值。

:::quickcheck{id="5-2-qc-pre" step="step-03" title="三类非线性分析入口的分工直觉"}
prompt: 一套舵机闭环控制系统在零参考输入下出现了持续的等幅周期摆动，系统包含饱和与死区，线性主干具有三阶低通特性。为了快速判断该周期振荡是否与回路增益及执行器阈值交点有关，优先选用哪种最小分析入口？
option: A | 只在零点求一次局部雅可比斜率即可算出极限环最终幅值
option: B | 采用描述函数法绘制 $G(j\omega)$ 与 $-1/N(A)$ 的几何交点预测候选自振频率与幅值，再做微小扰动判稳与时域复核
option: C | 用一维输入输出曲线直接替代三阶动力学做稳定判定
option: D | 忽略低通滤波假设，将高次谐波全部叠加进单条传递函数
answer: B
explanation: 局部线性化无法给出远离平衡点的稳定极限环幅值；面对含三阶低通特性与典型非线性的闭环自振问题，描述函数法是频域预判自振交点与整改方向的最小入口。
:::

<!-- step-sync: step-04, step-05 -->
## 二、局部线性化：平衡点导数与雅可比矩阵

局部线性化从平衡工作点 $x_0$ 出发。若静态非线性关系为 $y=f(x)$ 且在 $x_0$ 可微，取一阶泰勒展开并引入增量 $\Delta x=x-x_0$、$\Delta y=y-f(x_0)$，便得到小信号线性近似 $\Delta y\approx f'(x_0)\Delta x$。**同一条光滑曲线在不同工作点会给出完全不同的小信号增益**——例如执行环节 $y=\tanh x$（其导数 $f'(x)=1-\tanh^2 x$）：

- 在 $x_0=0$ 处：$f(0)=0,\; f'(0)=1$，局部增量为 $\Delta y\approx \Delta x$；
- 在 $x_0=1$ 处：$f(1)=\tanh 1\approx 0.7616,\; f'(1)=1-\tanh^2 1\approx 0.4200$，小信号等效斜率已跌至零点的一半以下，即 $y\approx 0.7616+0.4200(x-1)$。

对于二阶乃至高阶非线性自治动力学 $\dot{x}_1=x_2,\;\dot{x}_2=f(x_1,x_2)$，先解 $x_2^\ast=0$ 且 $f(x_1^\ast,0)=0$ 找到平衡点 $x^\ast$，再计算该点处的雅可比矩阵：

:::derivation{id="5-2-jacobian-derivation" title="二阶非线性状态方程工作点雅可比线性化"}
step: 提取状态增量动力学 | \Delta\dot{x} = \begin{bmatrix}\Delta\dot{x}_1 \\ \Delta\dot{x}_2\end{bmatrix} \approx A\begin{bmatrix}\Delta x_1 \\ \Delta x_2\end{bmatrix} | 将 $\Delta x = x - x^\ast$ 在平衡点附近展开并略去二阶及以上高阶小量
step: 计算工作点雅可比矩阵 | A = \left.\begin{bmatrix} \dfrac{\partial \dot{x}_1}{\partial x_1} & \dfrac{\partial \dot{x}_1}{\partial x_2} \\ \dfrac{\partial \dot{x}_2}{\partial x_1} & \dfrac{\partial \dot{x}_2}{\partial x_2} \end{bmatrix}\right\rvert_{x=x^\ast} | 当 $A$ 的特征值全部位于复平面左半部时，平衡点邻域渐近稳定；若有右半平面特征值，小扰动即离开 $x^\ast$
note: 雅可比矩阵的特征值结论仅保证工作点足够小邻域内的局部行为，无法预测大偏差下是否触及饱和、死区或落入其它吸引子。
:::

<!-- step-sync: step-06 -->
## 三、相平面分析：方向场、平衡点与极限环轨道

对二阶自治系统 $\dot{x}_1=x_2,\;\dot{x}_2=f(x_1,x_2)$，把两式相除消去显式时间 $t$，就在 $(x_1,x_2)$ 平面上得到一条**状态方向场**（$x_2\ne 0$）：

$$
\frac{\mathrm{d}x_2}{\mathrm{d}x_1}=\frac{f(x_1,x_2)}{x_2}.
$$

相平面同时把初始位置 $x_1(0)$、初始速度 $x_2(0)$ 与演进方向放进一张几何地图里。除了线性课程熟悉的结点、焦点、中心与鞍点，非线性相平面最引人注目的现象是**孤立闭合轨道（极限环）**：即使从微小的初值 $(0.2,\,0.2)$ 出发，或从较大的偏移 $(2.5,\,0)$、$(-2,\,1.5)$、$(0,\,-2.5)$ 出发，轨迹也会一内一外地同步螺旋收拢到同一条闭环上，例如无外激的 Van der Pol 振子 $\dot{x}_1=x_2,\;\dot{x}_2=(1-x_1^2)x_2-x_1$（如从内侧初值 $(0.2,\,0.2)$ 进入极限环末段 $t\ge 12\,\mathrm{s}$ 后稳态偏移约 $2.01\sim 2.02$、最大速度约 $2.68$）：

:::diagram{id="5-2-phase-plane-limit-cycle-diag" ref="5-2-phase-plane-limit-cycle" caption="Van der Pol 振子相平面极限环机制：内外多条初值轨线收敛至同一闭合轨道"}
:::

相平面胜在直观呈现初值敏感性与吸引域，但维数升到三阶及以上就必须降阶或投影，因此高阶系统判断周期自振时常进一步交由描述函数法处理。

<!-- step-sync: step-07, step-08, step-09 -->
## 四、描述函数法：七类典型非线性基波等效谱与滤波条件

将非线性环节输入设为单频正弦 $e(t)=A\sin(\omega t)$，把周期稳态输出 $u_A(\theta)$（$\theta=\omega t$；对滞环、间隙等含记忆环节须包含上下行切换支路）展开成傅里叶级数，保留其基波分量 $u_1(t)=B_1\sin\theta+A_1\cos\theta$，就定义了**只与输入幅值 $A$ 有关的复等效增益——描述函数 $N(A)$**：

$$
N(A)=\frac{B_1 + j A_1}{A}=\frac{2}{\pi A}\int_{0}^{\pi} u_A(\theta)\sin\theta\,\mathrm{d}\theta + j\frac{2}{\pi A}\int_{0}^{\pi} u_A(\theta)\cos\theta\,\mathrm{d}\theta\quad(\text{奇对称无偏置周期稳态}).
$$

:::diagram{id="5-2-static-nonlinearity-characteristics-diag" ref="5-2-static-nonlinearity-characteristics" caption="七类工程常见非线性环节静态/滞回特性统一符号图谱（死区继电阈值统一记作 d）"}
:::

*表 5-2-1　七类典型非线性环节的描述函数 $N(A)$ 与负倒曲线 $-1/N(A)$ 走向速查（设辅助函数 $F(q)=\sin^{-1}q+q\sqrt{1-q^2}$）*

| 非线性类型与参数域 | 描述函数核心表达式 $N(A)$ | $-1/N(A)$ 在复平面轨迹与特征 |
| --- | --- | --- |
| 饱和（斜率 $k>0$，拐点 $a>0$） | $A\le a: k$；$A>a:\dfrac{2k}{\pi}F\!\left(\dfrac{a}{A}\right)$ | 从 $-1/k$ 起沿负实轴向左延伸（$-1/k$ 到 $-\infty$） |
| 死区（斜率 $k>0$，半宽 $\Delta>0$） | $A\le\Delta:0$；$A>\Delta:\dfrac{2k}{\pi}\!\left(\dfrac{\pi}{2}-F\!\left(\dfrac{\Delta}{A}\right)\right)$ | 仅 $A>\Delta$ 导通，随 $A$ 增大从 $-\infty$ 向 $-1/k$ 靠近 |
| 理想继电（输出 $\pm M, M>0$） | $\dfrac{4M}{\pi A}\quad(A>0)$ | $-\dfrac{\pi A}{4M}$，随 $A$ 增大从原点附近沿负实轴向左移动 |
| 死区继电（幅值 $M>0$，半宽 $d>0$） | $A\le d:0$；$A>d:\dfrac{4M}{\pi A}\sqrt{1-\dfrac{d^2}{A^2}}$ | $N(A)$ 在 $A=\sqrt{2}d$ 处取极大值 $\dfrac{2M}{\pi d}$，$-1/N(A)$ 沿负实轴先右进后折返 |
| 滞环继电（幅值 $M>0$，半宽 $h>0$） | $\dfrac{4M}{\pi A}\!\left(\sqrt{1-\dfrac{h^2}{A^2}}-j\dfrac{h}{A}\right)\quad(A>h)$ | 负倒曲线为第三象限水平线，虚部恒为 $-\dfrac{\pi h}{4M}$ |
| 机械间隙（斜率 $k>0$，半隙 $b>0$） | $A>b$ 时实部随 $b/A$ 增大而**递减**；虚部 $\operatorname{Im}N(A)=\dfrac{4kb}{\pi A}\!\left(\dfrac{b}{A}-1\right)<0$ | 引入相位滞后，$N(A)$ 位于第四象限，而负倒曲线 $-1/N(A)$ 实虚部均负，进入**第三象限** |
| 死区饱和（$0<\Delta<a,\;k>0$） | $\Delta<A\le a$ 同死区；$A>a$ 时 $N(A)=\dfrac{2k}{\pi}\!\left[F\!\left(\dfrac{a}{A}\right)-F\!\left(\dfrac{\Delta}{A}\right)\right]$ | $-1/N(A)$ 从 $-\infty$ 向右折返后再退回 $-\infty$，存在最右峰值点 |

描述函数法要想准确，**前提是串联的线性部分 $G(s)$ 具有足够强的高频低通衰减**，把继电器或限幅产生的三倍频、五倍频高次谐波压低。下方**线性频率特性实验台**演示三阶 I 型线性对象 $G(s)=\frac{K}{s(1.2s+1)(0.25s+1)}$（采样窗 $0\sim 14\,\mathrm{s}$ 共 $351$ 点）的 Nyquist 曲线与 $-60\,\mathrm{dB/dec}$ 高频滚降（注意实验台不含非线性环节，用来观察线性部分如何衰减高次谐波并穿过负实轴 $G(j\omega_{cg})=-0.2069K$）：

:::lab{id="5-2-df-lowpass-lab" title="描述函数前提核验与 G(jw) 负实轴穿越实验台" scene="bode_nyquist_lab" showNyquist="true" params="gain=2.5, T=1.2" caption="——在线性三阶 I 型对象上观察相角交界处 G(j1.826) 位置与高频滚降过滤谐波的能力"}
preset: 低增益远临界 | gain=1.0, T=1.2 | wc=0.737, PM=38.08°, GM=13.68 dB, G(j1.826)=-0.207, Mp=31.49%
preset: 合约默认增益 | gain=2.5, T=1.2 | wc=1.291, PM=14.97°, GM=5.73 dB, G(j1.826)=-0.517, Mp=65.12%
preset: 高增益逼近 -1 点 | gain=4.0, T=1.2 | wc=1.659, PM=4.15°, GM=1.64 dB, G(j1.826)=-0.828, Mp=85.07%
preset: 越过 -1 临界点 | gain=5.5, T=1.2 | wc=1.946, PM=-2.77°, GM=-1.12 dB, G(j1.826)=-1.138, 14 s 有限窗峰值偏离 147.49%（线性发散）
:::

<!-- step-sync: step-10, step-11, step-12 -->
## 五、负倒描述函数交点、微小扰动判稳与相位躲避策略

当单个等效非线性环节 $N(A)$ 与线性通道 $G(s)$ 构成零输入单位负反馈闭环时，基波谐波平衡方程为 $1+G(j\omega)N(A)=0$，整理即得**复平面交点条件**：

$$
G(j\omega)=-\frac{1}{N(A)}.
$$

:::diagram{id="5-2-nonlinear-feedback-block-diag" ref="5-2-nonlinear-feedback-block" caption="非线性环节与线性低通通道串联构成的零输入负反馈等效闭环可化简框图"}
:::

并非所有几何交点都会成为持续摆动！必须沿 $A$ 增大方向用**微小扰动法**检查 $-1/N(A)$ 穿越 $G(j\omega)$ 包围区域的方向：如图示，若随着 $A$ 增大曲线由外侧稳定区域穿入 $G(j\omega)$ 包围的**不稳定区域**（点 $A_1$，由外向内穿入），则扰动后幅值会继续衰减或继续放大，对应**非稳定平衡交点**；只有随着 $A$ 增大**由不稳定区域穿出至稳定区域**（点 $A_2$，由内向外穿出），略小于 $A_2$ 时发散放大、略大于 $A_2$ 时收敛回缩，才是**稳定自振极限环**。

:::diagram{id="5-2-small-perturbation-method-diag" ref="5-2-small-perturbation-method" caption="微小扰动法判稳：严格区分包围区内侧（不稳定发散）与稳定外侧穿越方向"}
:::

:::diagram{id="5-2-negative-inverse-summary-diag" ref="5-2-negative-inverse-summary" caption="七类非线性环节负倒描述函数 -1/N(A) 象限轨迹与参数避险方向总览（含 Q3 滞环/间隙）"}
:::

观察总览图可见一条清晰的整改原则：对饱和、死区饱和等负倒曲线离开原点的环节，降增益缩小 $G(j\omega)$ 或加超前校正提供正相位、让 $G(j\omega)$ 绕开危险区可尝试切断交点（注意理想继电 $-1/N(A)$ 从原点 $0^-$ 出发，仅降正增益只会缩小振幅而无法消除交点，因此每次改参都必须重新求交并核验）。下方**超前校正线性对比实验台**（纯线性替代演示 $1/[s(1.2s+1)]$，$0\sim 12\,\mathrm{s}$ 共 $220$ 点、细网格 $0.0005\,\mathrm{s}$ 算 $E_u$；默认按合约置 $\alpha=0.22$ 对应 $\omega_c=1.665,\,\gamma=61.58^\circ,\,M_p=10.35\%,\,t_s=3.29\,\mathrm{s}$，拖动滑块会对齐到 $0.05$ 步距，下文四个预设已全部落于精确滑块步距上）：

:::lab{id="5-2-lead-escape-lab" title="超前校正提升相角储备远离危险象限对比实验台" scene="compensator_design_lab" controllerKind="lead" params="gain=2.5, tau=0.7, alpha=0.22" caption="——在 1/[s(1.2s+1)] 上比较弱超前低储备与强超前高储备对相角裕度及控制峰值的权衡"}
preset: 低增益大储备 | gain=1.0, tau=0.7, alpha=0.5 | wc=0.797, PM=59.85°, Mp=9.61%, ts=5.81 s, 峰值 2.00（Eu=1.43 s）
preset: 弱超前低储备 | gain=2.5, tau=0.7, alpha=0.8 | wc=1.406, PM=36.99°, Mp=33.09%, ts=7.07 s, 峰值 3.13（Eu=5.46 s）
preset: 网格对照超前 | gain=2.5, tau=0.7, alpha=0.25 | wc=1.653, PM=59.78°, Mp=11.47%, ts=3.23 s, 峰值 10.00（Eu=11.25 s）
preset: 强超前深储备 | gain=2.5, tau=0.7, alpha=0.2 | wc=1.672, PM=62.81°, Mp=9.67%, ts=3.29 s, 峰值 12.50（Eu=13.42 s）
:::

<!-- step-sync: step-13, step-14, step-15, step-16 -->
## 六、定量计算与船舶航向舵机死区饱和实战

先用两道典型算例校对描述函数预判与四阶龙格库塔（统一步长 $\Delta t=0.002\,\mathrm{s}$）全非线性时域仿真的吻合度，再剖析以船舶舵机为工程背景的归一化死区饱和双交点现象：

:::diagram{id="5-2-example-relay-limit-cycle-diag" ref="5-2-example-relay-limit-cycle" caption="理想继电与三阶线性通道闭环交点 G(j2)=-0.625 实时 Nyquist 与相频验证"}
:::

:::diagram{id="5-2-example-saturation-gain-compare-diag" ref="5-2-example-saturation-gain-compare" caption="单位饱和闭环中 K=4 无交点收敛 vs K=9 越过临界引发自持振荡实时对比"}
:::

*表 5-2-2　三组闭环案例的描述函数候选交点预测与四阶龙格库塔全非线性时域仿真（$\Delta t=0.002\,\mathrm{s}$）对比*

| 案例与线性通道 $G(s)$ | 非线性参数与交点求根过程 | DF 预测 $(\omega^\ast,\,A^\ast)$ | 高精度时域仿真实测（短脉冲触发）与整改结论 |
| --- | --- | --- | --- |
| 理想继电（$M=1$）$G(s)=\dfrac{10}{s(s+2)^2}$ | 令 $\operatorname{Im}G(j\omega)=0\Rightarrow \omega=2$，$G(j2)=-0.625$；$-\dfrac{\pi A}{4}=-0.625$ | $\omega^\ast=2.000\,\mathrm{rad/s}$；$A^\ast=\dfrac{2.5}{\pi}\approx 0.796$ | 峰值约 $0.8228$，$T\approx 3.21\,\mathrm{s}$，约 $3\%$ 偏差来自方波三倍频谐波透传 |
| 单位饱和（$k=1,\,a=1$）$G(s)=\dfrac{K}{s(s+1)(0.2s+1)}$ | $\omega_{cg}=\sqrt{5}\approx 2.236$，$G(j\sqrt{5})=-\dfrac{K}{6}$；$K=4$ 无交点，$K=9$ 得 $N(A)=2/3$ | $K=4$：无交点；$K=9$：$A^\ast\approx 1.807$ | $K=4$ 末段 $\lvert c\rvert\le 0.0095$ 衰减停稳；$K=9$ 自振峰值约 $1.838$ |
| 舵机背景归一化死区饱和（$\Delta=0.30,\,a=1.00,\,k=1$）$G(s)=\dfrac{K}{s(s+1)(0.2s+1)}$ | $-1/N(A)$ 最右端仅达 $-1.590$（$A=1.045$）；$K=10$ 时 $G=-1.667$ 与曲线**两次相交** | 非稳定近似分界 $A_1\approx 0.938$；稳定极限环 $A_2\approx 1.223$ | $K=10$ 脉宽 $0.5\,\mathrm{s}$ 激发后落入约 $\pm 1.234$ 自振；降益至 $K=5$（$G=-0.833$）无交点，迅速衰减停于死区偏置 $0.2553$ |

:::diagram{id="5-2-ship-rudder-actuator-case-diag" ref="5-2-ship-rudder-actuator-case" caption="船舶航向舵机控制链（死区+饱和串联 I 型三阶通道）可化简方框图"}
:::

:::diagram{id="5-2-ship-rudder-actuator-case-sim-diag" ref="5-2-ship-rudder-actuator-case-sim" caption="舵机归一化死区饱和闭环双交点门限 (-1.590) 与降增益 K=5 消除自振对比"}
:::

注意到上表 $K=5$ 整改后，自持极限环虽已消除，归一化输出却停在稳态小偏置 $0.2553$ 附近而非精确零点——这正是死区宽度 $\Delta=0.30$ 留下的静差死锁。因此工程整改必须协同推进：降增益或补超前以避开 $-1/N(A)$ 危险区、加入抗积分饱和、配合死区补偿或机械消隙减小静差。

<!-- step-sync: step-17, step-18 -->
## 七、边界陷阱、随堂验算与分层练习

:::deepdive{id="5-2-method-limits" title="三大最小入口的失效边界与协同复核流程"}
1. **局部线性的陷阱**：只在原点或当前平衡点邻域成立；同时要留意，$A_1\approx 0.938$ 是基波近似下的**非稳定周期解振幅分界**，并非任意瞬时脉冲幅值的标量门限——例如同样 $K=10$、脉冲幅值取 $2>A_1$ 但宽度缩至 $0.005\,\mathrm{s}$ 时，闭环仍停回死区而不会激发自振，是否激发取决于完整状态轨迹与吸引域。
2. **描述函数的失效场景**：当非线性存在直流偏置、多处硬非线性紧密耦合或线性部分缺乏高频滚降时，基波预测可能出现明显振幅与频率偏差，必须回归时域仿真。
3. **标准核验链路**：用**雅可比/描述函数**给出初始参数调整方向 $\to$ 用含实际执行约束的**四阶龙格库塔全时域仿真**核对幅值、残差与调节时间 $\to$ 再上台架与实船试验闭环确认。
:::

```octave
% verify_lesson_5_2.m —— 统一使用 dt=0.002s 与较高 ode45 容差，独立复现 Van der Pol、三案例交点、全非线性自振与 Lab1/Lab2
if exist('OCTAVE_VERSION', 'builtin'); pkg load control; endif
clear; clc; s = tf('s');

fprintf('tanh(1)=%.4f, f''(1)=%.4f\n', tanh(1), 1 - tanh(1)^2);
opts = odeset('RelTol', 1e-8, 'AbsTol', 1e-10);
[tv, zv] = ode45(@(t, x) [x(2); (1 - x(1)^2)*x(2) - x(1)], linspace(0, 20, 2001)', [0.2; 0.2], opts);
fprintf('VdP 0~20s 窗极值: |x1|max=%.4f, |x2|max=%.4f\n', max(abs(zv(tv>=12,1))), max(abs(zv(tv>=12,2))));

Nsat = @(A) (2/pi)*(asin(1./A) + (1./A).*sqrt(1-(1./A).^2));
Ndzsat = @(A) (2/pi)*(asin(min(1,1./A)) - asin(0.3./A) + min(1,1./A).*sqrt(1-min(1,1./A).^2) - (0.3./A).*sqrt(1-(0.3./A).^2));
As = linspace(0.31, 4.0, 2000); [Nmax, imax] = max(arrayfun(Ndzsat, As));
fprintf('例2 K=9 A*=%.4f | 舵机最右端=-1/%.4f=%.4f, K=10 双交点 A1=%.4f, A2=%.4f\n', ...
  fzero(@(A) Nsat(A)-2/3, [1.01, 5.0]), Nmax, -1/Nmax, ...
  fzero(@(A) Ndzsat(A)-0.6, [0.31, As(imax)]), fzero(@(A) Ndzsat(A)-0.6, [As(imax), 4.0]));

function out = sim_df(K, nl, Tend, dt)
  n = floor(Tend/dt)+1; out = zeros(n, 2); x = [0;0;0];
  for ii = 1:n
    t = (ii-1)*dt; out(ii,:) = [t, x(1)];
    if ii < n
      if strcmp(nl,'relay'), rhs=@(tau,z)[z(2);z(3);10*(1*((0.8*(tau<=0.08)-z(1))>=0)-1*((0.8*(tau<=0.08)-z(1))<0))-4*z(3)-4*z(2)];
      elseif strcmp(nl,'sat'), rhs=@(tau,z)[z(2);z(3);5*K*min(max(2*(tau<=0.5)-z(1),-1),1)-6*z(3)-5*z(2)];
      else rhs=@(tau,z)[z(2);z(3);5*K*((2*(tau<=0.5)-z(1)>0.3)*min(2*(tau<=0.5)-z(1)-0.3,0.7)+(2*(tau<=0.5)-z(1)<-0.3)*max(2*(tau<=0.5)-z(1)+0.3,-0.7))-6*z(3)-5*z(2)];
      endif
      k1=rhs(t,x); k2=rhs(t+dt/2,x+dt*k1/2); k3=rhs(t+dt/2,x+dt*k2/2); k4=rhs(t+dt,x+dt*k3); x=x+dt*(k1+2*k2+2*k3+k4)/6;
    endif
  endfor
endfunction
sr = sim_df(1,'relay',35,0.002); sss = sr(sr(:,1)>=20,:); zc = sss(find(sss(1:end-1,2)<=0 & sss(2:end,2)>0),1);
fprintf('例1 继电四阶积分(dt=0.002): |c|max=%.4f, T=%.4fs | 例2 K=9 |c|max=%.4f | 舵机 K=5 偏置=%.4f, K=10 |c|max=%.4f\n', ...
  max(abs(sss(:,2))), mean(diff(zc)), max(abs(sim_df(9,'sat',45,0.002)(:,2)(end-5000:end))), ...
  sim_df(5,'dzsat',55,0.002)(end,2), max(abs(sim_df(10,'dzsat',55,0.002)(:,2)(end-10000:end))));

t351 = linspace(0,14,351)';
for K = [1.0, 2.5, 4.0, 5.5]
  L1 = K/(s*(1.2*s+1)*(0.25*s+1)); [gm,pm,~,wc] = margin(L1); y = step(feedback(L1,1), t351);
  fprintf('Lab1-351pt (K=%.1f): wc=%.3f PM=%.2f GM=%.2fdB Mp=%.2f%%\n', K, wc, pm, 20*log10(gm), max(0,max(y)-1)*100);
endfor
P2 = 1/(s*(1.2*s+1)); t220 = linspace(0,12,220)'; tf = (0:0.0005:12)';
for p = [1.0,0.7,0.5; 2.5,0.7,0.8; 2.5,0.7,0.22; 2.5,0.7,0.25; 2.5,0.7,0.2]'
  C = p(1)*(p(2)*s+1)/(p(2)*p(3)*s+1); [~,pm,~,wc] = margin(C*P2); y = step(feedback(C*P2,1), t220); u = step(feedback(C,P2), tf);
  fprintf('Lab2-220pt (%.1f,%.2f,%.2f): wc=%.3f PM=%.2f Mp=%.2f%% ts=%.2fs umax=%.2f Eu=%.2f\n', ...
    p(1),p(2),p(3), wc, pm, max(0,max(y)-1)*100, t220(min(end,find(abs(y-1)>0.02,1,'last')+1)), max(abs(u)), trapz(tf,u.^2));
endfor
```

:::quickcheck{id="5-2-qc-post" step="step-17" title="死区饱和双交点与描述函数边界辨析"}
prompt: 某死区饱和舵机闭环负倒曲线 $-1/N(A)$ 在实轴上存在最右拐点 $-1.590$，当线性通道交叉点位于 $-1.667$ 时出现大小两个交点 $A_1\approx 0.938$ 与 $A_2\approx 1.223$。下列物理判断哪一项准确？
option: A | 两个交点必然都是稳定极限环，系统会同时以两种振幅振荡
option: B | $A_1$ 对应非稳定近似振幅分界，$A_2$ 对应稳定自振极限环；只有把增益降到使交叉点右移到 $-1.590$ 右侧才能清除该双交点区间，之后仍需时域复核死区静差
option: C | 描述函数给出精确的真实时域方波高次谐波响应，不需要时域仿真复核
option: D | 只要降低参考信号速度，非线性闭环就不会经过任何开关边界
answer: B
explanation: 随着振幅 $A$ 增大，$-1/N(A)$ 先从稳定区穿入包围区给出非稳定近似振幅分界 $A_1$，再穿出包围区给出稳定极限环 $A_2$；清除交点需使线性交界点右移越过 $-1.590$，且需以四阶高精度时域仿真核验残差。
:::

### 分层练习与解答要点

1. **【分段描述函数推导】** 已知某执行机构近似为理想继电器，开关输出幅值 $M=2$。请写出其描述函数 $N(A)$ 与负倒曲线 $-1/N(A)$ 的解析式，并说明当正弦输入幅值 $A$ 从小变大时，$-1/N(A)$ 在复平面上沿什么方向移动？
   > **要点解析**：由 $N(A)=\frac{4M}{\pi A}$ 得 $N(A)=\frac{8}{\pi A}$，$-\frac{1}{N(A)}=-\frac{\pi A}{8}$（无虚部）。随着 $A>0$ 增大，$-1/N(A)$ 从原点 $0^-$ 出发沿着负实轴不断向左延伸至 $-\infty$。
2. **【临界增益与边界区分】** 对例题二对象 $G(s)=\frac{K}{s(s+1)(0.2s+1)}$ 串联单位饱和（$k=1,a=1$），若将增益取为 $K=6$，试计算相角交界 $\omega_{cg}=\sqrt{5}$ 处的 $G(j\sqrt{5})$ 数值，并对比 $K=6$ 与 $K=9$ 的饱和自振风险。
   > **要点解析**：固定 $K=6$ 时线性交叉点停在 $G(j\sqrt{5})=-1.000$，此时对任意 $0<A\le 1$ 均有 $N(A)=1$（对应一族非孤立临界周期解，尚未出现 $-1/N(A)$ 的左移饱和分支）；只有当扰动将振幅推大时 $-1/N(A)$ 本身向左侧 $-1$ 以左延伸，而增至 $K=9$ 时 $G(j\sqrt{5})=-1.500$ 才明确穿过饱和分支并在 $A^\ast\approx 1.807$ 处形成孤立稳定极限环。
3. **【工程排故设计】** 某船载稳像云台地面台架静止平滑，但装船海试后出现低频周期摆动且电机发烫。请给出一份涵盖三种最小工具与后续整改验证的工程判断链条。
   > **要点解析**：先用**局部线性化**核对海试载荷变动是否改变了对象惯量与等效静态工作点；再用二阶简化的**相平面**检查大摇摆初始速度是否使轨迹脱离吸引域或落入极限环；随后借助**描述函数**把传动间隙 $b$ 与力矩饱和纳入 $-1/N(A)$（$N(A)$ 处于第四象限、$-1/N(A)$ 进入第三象限），通过降中频增益、补超前校正及机械消隙避开交点，并用含间隙与饱和的全非线性时域仿真核验闭环残差与功耗。

:::symbols{title="本讲核心符号与物理量速查"}
$x_0,\,x^\ast$ | 静态工作点或动态平衡点状态向量 | —
$A$ | 雅可比矩阵，或在描述函数语境中表示正弦输入幅值 | —
$N(A)$ | 幅值依赖的非线性环节基波等效描述函数 | —
$-1/N(A)$ | 非线性环节在复平面中的负倒描述函数轨迹 | —
$a,\,k$ | 饱和线性区半宽阈值与线性斜率 | —
$\Delta,\,d$ | 死区与死区继电环节的半宽度阈值 | —
$M,\,h$ | 继电开关恒定幅值与滞环切换半宽度 | —
$b$ | 机械间隙环节的单侧半间隙 | —
$A_1,\,A_2$ | 负倒曲线与 Nyquist 交点的非稳定门限与稳定极限环幅值 | —
$\omega_{cg},\,\omega^\ast$ | 线性部分 $-180^\circ$ 相角交界频率与候选自振角频率 | \text{rad/s}
$E_u$ | 控制量平方在 $0\sim 12\,\mathrm{s}$ 细网格上的时间积分能量 | \text{s}
:::

:::diagram{id="5-2-interactive-overview-diag" ref="5-2-interactive-overview" caption="单元 5-2 全景知识图谱：局部线性化、相平面与描述函数三大入口"}
:::

> **下一讲衔接（5-3｜多智能体协同、状态估计与系统链路：从单回路到 MASS 协同链路）**：把单通道里的物理边界刻画清楚之后，真实智能船舶还要同时运行感知滤波、路径规划、局部避碰与多艇编队指令。下一讲我们把单闭环扩展到整个多智能体（MASS）自主协同链路，在感知滞后、执行器限幅与规划可行域冲突中寻找“全链条可解边界”。