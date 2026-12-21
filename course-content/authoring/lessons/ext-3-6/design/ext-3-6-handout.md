<!-- handout-edition: interactive -->
# ext-3-6 奈奎斯特判据的复变证明、边界围线绕行与超越推广

在 3-6 中，我们已经学会在工程现场沿虚轴绘制开环频率响应曲线，用“正负穿越计数”加上“右手补画无穷大圆弧”直接判定闭环系统是否稳定。然而一旦追根溯源，下面四个核心问题仅靠操作口诀是回答不了的：

1. **为什么**右半封闭曲线统计 $(-1,\; j0)$ 左侧净穿越的整数配对 $Z = P - 2(N^+ - N^-)$，就能不漏掉哪怕一颗闭环右半平面极点？
2. 当双真系统（$n = m$）的高频增益恰为 $K^* = -1$ 时，为什么书上那句“无穷大圆弧贡献忽略不计”会骤然失效？
3. 为什么教材画 $\omega \ge 0$ Bode 补线时常从 $\varphi(0^+)$ **向上**连线，而我们计穿越时却必须**向下**阅读？遇到 $L(s) = -1/s$ 或 $L(s) = -2s/(s+1)$ 这类端点与负增益情形又该如何处理？
4. 当通道含纯滞后 $e^{-\tau s}$ 时，有限阶多项式劳斯判据彻底失效，奈奎斯特围线在**严格真**（$n>m$）与**双真**（$n=m$）两类超越系统中又各自存在怎样的严格适用边界？

本高阶拓展专题严格基于 3-6 之前已建立的拉氏变换与频域先修，先在正文中给出所需局部复积分与留数的自含定义，依次完成**对数导数与辐角原理严格证明、大圆弧极限退化分析、统一顺时针围线定向下的微半圆补弧与端点半次等价性、以及含纯滞后超越系统四档边界定理**。

:::symbols{title="本专题围线与判据符号速查"}
$\Gamma_{\mathrm{CW}}$ | 标准顺时针奈奎斯特闭合围线（虚轴上行 $-j\rho\to +j\rho$，右大半圆顺时针闭合） | -
$\rho,\ \varepsilon$ | 外侧大型右半圆半径（$\rho\to+\infty$）与虚轴极点避让小半圆半径（$\varepsilon\to 0^+$） | $\text{rad/s}$
$R_{\mathrm{CCW}}$ | 闭合像曲线绕临界点 $(-1,j0)$ 或原点的逆时针净转圈数（顺时针为负） | -
$P,\ Z$ | 开环与闭环传函在围线 $\Gamma_{\mathrm{CW}}$ 内部的极点总重数（不含虚轴极点） | -
$a_{-\nu}$ | 虚轴 $\nu$ 重极点 $s_0$ 邻域最高阶奇异项系数，决定正频补弧起始实轴方向（正/负） | -
$K^*,\ R(s)$ | 双真系统高频极限 $b_m/a_n$ 与纯滞后因子前的有理传递函数主干 | -
:::

---

## 一、记号统一与辐角原理的局部留数自含证明

为了避免与后文传递函数符号混淆，本专题统一约定：

- 记外侧大型右半圆半径为 $\rho \to +\infty$，虚轴极点避让小半圆半径为 $\varepsilon \to 0^+$；
- 记 $R_{\mathrm{CCW}}$ 为闭合像曲线绕目标点**逆时针**净转圈数（顺时针为负）；
- 记 $R(s)$ 专门代表延迟因子前面的**有理传递函数主干**。

同时作出{{tip|互素化无对消前提|若分子与分母存在被人为约掉的右半平面公因式（不可控或不可观不稳定模态），外部开环曲线 $L(s)$ 看不见它，但真实内部闭环仍必然发散，因此应用判据前必须先确保无右半或虚轴对消。}}前提声明：设开环传递函数已约去全部公因式并写为互素有理比 $L(s) = G(s)H(s) = \frac{N(s)}{D(s)}$（不存在被约消的右半平面或虚轴零极点对消——按 3-1 约束，不可控/不可观的右半隐蔽模态本就不允许内部对消而直接决定内部稳定）。于是构造辅助函数：
$$F(s) \triangleq 1 + L(s) = \frac{D(s) + N(s)}{D(s)}$$
$F(s)$ 的零点严格等于闭环特征方程 $D(s) + N(s) = 0$ 的根（闭环极点），$F(s)$ 的极点严格等于开环极点；且映射平移 $L(s) \mapsto F(s) = 1 + L(s)$ 把 $L$ 平面关于临界点 $(-1,\; j0)$ 的绕数等价转化为 $F$ 平面关于原点的绕数。

### 1.1 自含预备定义：闭合解析积分与孤立简单极点留数

不预设高年级复变课程黑盒结论，先以大一微积分与欧拉公式建立所需的两条局部工具：

1. **小圆周幂次复积分公式**：设复数 $a$ 为圆心、$r > 0$ 为半径的闭合圆周，用复数参数 $s - a = r e^{j\theta}$ 代入（则 $\mathrm{d}s = j r e^{j\theta}\mathrm{d}\theta$）。对任意整数 $k \in \mathbb{Z}$ 沿**顺时针**一周（$\theta: 2\pi \to 0$）直接积分：
   $$\oint_{\mathrm{CW},\, |s-a|=r} (s - a)^k\,\mathrm{d}s = \int_{2\pi}^{0} j r^{k+1} e^{j(k+1)\theta}\,\mathrm{d}\theta = \begin{cases} -2\pi j, & k = -1, \\ 0, & k \neq -1. \end{cases}$$
   （若改沿逆时针 $\theta: 0 \to 2\pi$，则 $k=-1$ 时结果为 $+2\pi j$）。
2. **解析域积分为零与简单极点留数**：若复函数 $f(s)=u(x,y)+jv(x,y)$ 在包含简单闭合分段光滑围线及其内部闭区域的某{{tip|单连通域与格林公式|单连通域指区域内部没有“空洞”；把复积分拆成实部与虚部两项实线积分后，柯西—黎曼方程使格林公式被积的偏导差恒为零，从而闭合积分严格归零。}}开域内处处复可导（**解析**），由导数存在给出柯西—黎曼偏微方程 $\partial_x u = \partial_y v,\; \partial_y u = -\partial_x v$，将其代入微积分格林公式 $\oint (u+jv)(\mathrm{d}x+j\mathrm{d}y)$ 立刻证实该闭合复积分为零；进而，若函数 $g(s)$ 在包含闭合围线 $\Gamma_{\mathrm{CW}}$ 及其内部的某开邻域内除**严格位于 $\Gamma_{\mathrm{CW}}$ 内部的**有限个孤立简单极点 $a_1,\dots,a_q$（即形如 $g(s) = \frac{c_r}{s - a_r} + \psi_r(s)$，其中 $\psi_r$ 在 $a_r$ 附近解析，常数 $c_r$ 称为 $g$ 在 $a_r$ 处的**留数** $\operatorname{Res}(g,\; a_r)$）外处处解析，且在路径 $\Gamma_{\mathrm{CW}}$ 本身上不碰极点，则作内部各充分小圆周并与外围线拼接成不含奇点的连通域边界，应用解析闭合零积分后把奇异项化归为各自充分小圆上的顺时针幂次积分，直接得到：
   $$\oint_{\Gamma_{\mathrm{CW}}} g(s)\,\mathrm{d}s = -2\pi j \sum_{r=1}^{q} \operatorname{Res}(g,\; a_r)$$

### 1.2 对数导数分解与 $R_{\mathrm{CCW}} = P - Z$ 严格建立

现设 $F(s) = 1 + L(s)$ 在包含闭合奈奎斯特围线 $\Gamma_{\mathrm{CW}}$ 及其内部闭区域的某开邻域内除有限个极点外解析（对有理函数以及后文整函数因子 $e^{-\tau s}$ 均自然满足），且路径 $\Gamma_{\mathrm{CW}}$ 本身上**无任何极点亦无任何零点**（$F(s)\neq 0,\; \infty$）。

设 $\Gamma_{\mathrm{CW}}$ 内部恰包含 $F(s)$ 的互异零点 $z_i$（重数 $m_i \ge 1$，总计重数 $Z = \sum m_i$）与互异极点 $p_k$（重数 $\nu_k \ge 1$，总计重数 $P = \sum \nu_k$）。由局部因子分解 $F(s) = \frac{\prod_i (s-z_i)^{m_i}}{\prod_k (s-p_k)^{\nu_k}}\, Q(s)$（$Q(s)$ 在围线及内部开域内解析且处处非零），取对数求导立即得到唯一展开：
$$\frac{F'(s)}{F(s)} = \sum_i \frac{m_i}{s - z_i} - \sum_k \frac{\nu_k}{s - p_k} + h(s), \qquad h(s) \triangleq \frac{Q'(s)}{Q(s)}$$
其中余项 $h(s)$ 在包含 $\Gamma_{\mathrm{CW}}$ 及其内部的开邻域内**处处解析**（不含任何奇点），故其沿 $\Gamma_{\mathrm{CW}}$ 的闭合复积分严格满足 $\oint_{\Gamma_{\mathrm{CW}}} h(s)\,\mathrm{d}s = 0$。同时，对数导数 $F'(s)/F(s)$ 在各零点 $z_i$ 与极点 $p_k$ 处**均仅为一阶简单极点**，留数分别为 $+m_i$ 与 $-\nu_k$。

现在同时从**留数积分**与**连续辐角增量**两条路径计算 $\oint_{\Gamma_{\mathrm{CW}}} \frac{F'(s)}{F(s)}\,\mathrm{d}s$：

- **路径一（按留数定理）**：沿**顺时针**闭合围线 $\Gamma_{\mathrm{CW}}$ 分别贡献 $-2\pi j m_i$ 与 $+2\pi j \nu_k$，总计
  $$\frac{1}{2\pi j}\oint_{\Gamma_{\mathrm{CW}}} \frac{F'(s)}{F(s)}\,\mathrm{d}s = -\sum_i m_i + \sum_k \nu_k = P - Z$$
- **路径二（按连续辐角分支直接积分）**：在路径 $\Gamma_{\mathrm{CW}}$ 上对 $s(t)$ 参数化并追踪极坐标写法 $F(s(t)) = |F(s(t))|\,e^{j\arg F(s(t))}$（因路径处处非零连续，存在连续单值辐角函数 $\arg F$），直接积分即有
  $$\oint_{\Gamma_{\mathrm{CW}}} \frac{F'(s)}{F(s)}\,\mathrm{d}s = \Big[\ln\lvert F(s)\rvert + j\arg F(s)\Big]_{\text{起点}}^{\text{终点}} = j\,\Delta_{\Gamma_{\mathrm{CW}}}\arg F(s)$$
  其中首尾重合故 $\ln\lvert F\rvert$ 增量精确为零，而 $\frac{\Delta_{\Gamma_{\mathrm{CW}}}\arg F(s)}{2\pi}$ 恰为像曲线围绕原点的**逆时针**净绕数 $R_{\mathrm{CCW}}$。两路联立即证得统一核心恒等式：
  $$R_{\mathrm{CCW}} = \frac{\Delta_{\Gamma_{\mathrm{CW}}}\arg F(s)}{2\pi} = P - Z$$

:::derivation{id="ext-3-6-arg-deriv" title="两路联立：从对数导数到辐角原理核心恒等式"}
step: 第 1 步 · 对数导数化重根为一阶简单极点 | \frac{F'(s)}{F(s)} = \sum_i \frac{m_i}{s-z_i} - \sum_k \frac{\nu_k}{s-p_k} + \frac{Q'(s)}{Q(s)} | 零点留数 $+m_i$、极点留数 $-\nu_k$，非零解析余项围线积分为零
step: 第 2 步 · 顺时针留数 vs 连续辐角增量 | \frac{1}{2\pi j}\oint_{\Gamma_{\mathrm{CW}}}\frac{F'}{F}\,\mathrm{d}s = P - Z = \frac{\Delta_{\Gamma_{\mathrm{CW}}}\arg F}{2\pi} | 闭合首尾重合使 $\Delta\ln\lvert F\rvert=0$，直接建立 $R_{\mathrm{CCW}}=P-Z$
:::

---

## 二、大型右半圆围线 $\Gamma_\rho$（$\rho\to\infty$）极限与退化边界

在 $s$ 平面构作标准顺时针围线 $\Gamma_{\mathrm{CW}}$（图 ext-3-6-1(a)）：虚轴段自下而上行进（$-j\rho \to +j\rho$），然后沿右半平面外侧大圆弧 $s = \rho e^{j\theta}$ **顺时针扫角 $\theta: +\frac{\pi}{2} \to -\frac{\pi}{2}$** 闭合回到 $-j\rho$。随着 $\rho \to +\infty$，大半圆 $\Gamma_\rho$ 对 $F(s)$ 辐角变分 $\Delta_{\Gamma_\rho}\arg F$ 的贡献按有理传函阶差严谨分为三类：

1. **严格真有理传函（分母次数 $n > m$）**：在大半圆 $\Gamma_\rho$ 上存在常数 $C > 0$ 使一致界 $\sup_{s\in\Gamma_\rho} \lvert L(s)\rvert \le C \rho^{-(n-m)} \to 0$ 成立。只要 $\rho$ 充分大便有 $\lvert L(s)\rvert \le \frac{1}{2}$，故 $\lvert F(s)\rvert = \lvert 1 + L(s)\rvert \ge \frac{1}{2} > 0$ 与原点保持严格正距离，且 $F(\Gamma_\rho)$ 整个落入以 $1$ 为中心半径 $\frac{1}{2}$ 的右半圆盘（从不穿过负实轴或绕原点），从而 $\lim_{\rho\to\infty} \Delta_{\Gamma_\rho}\arg F(s) = 0$（注意有限 $\rho$ 下辐射角变化通常微弱非零，而在极限下精确归零）。
2. **双真有理传函（$n = m$ 且高频极限 $K^* = \frac{b_m}{a_n} \neq -1$）**：当 $\rho\to\infty$ 时，在大半圆上一致收敛 $\lim_{\rho\to\infty} L(\rho e^{j\theta}) = K^*$；由于 $1 + K^* \neq 0$，充分大 $\rho$ 下恒成立 $\lvert F(s)\rvert \ge \frac{\lvert 1+K^*\rvert}{2} > 0$，像段被一致压扁进 $(1+K^*,\; 0)$ 邻近小圆盘，大圆弧贡献同样严格收敛于 $0$。
3. **退化临界边界（$n = m$ 且 $K^* = -1$）**：此时闭环特征多项式 $D(s)+N(s)$ 的最高 $s^n$ 项系数 $a_n + b_m = 0$ 发生抵消，至少有一颗闭环极点随参数趋近该边界而**逃逸至无穷远**，使得临界点 $(-1,\; j0)$ 恰好沦为 $\lvert\omega\rvert\to\infty$ 的渐近极限点。此时**“忽略外大半圆”的简化法则彻底失效**！
   - **解析反例检验**：考察双真开环 $L(s) = -\frac{s}{s+1}$（$n=m=1,\; K^* = -1$，图 ext-3-6-1(c)）。其闭环特征式退化为一阶常数分式 $F(s) = 1 - \frac{s}{s+1} = \frac{1}{s+1}$，在**全复平面上均无任何有限零点**（$Z=0,\; P=0$）。但在虚轴段 $s = j\omega$（$-j\rho \to +j\rho$）上 $\arg F(j\omega) = -\arctan\omega$ 仅共产生 $-2\arctan\rho$ 的辐角变化；其余全部 $+2\arctan\rho \to +\pi$ 的正辐角增量恰恰来自顺时针外大半圆 $\Gamma_\rho$（$\rho F(\rho e^{j\theta}) \to e^{-j\theta}$，随 $\theta: +\frac{\pi}{2}\to -\frac{\pi}{2}$ 逆时针经过 $-j \to +1 \to +j$）：
     $$\Delta_{\Gamma_\rho}\arg F = -\arg(\rho e^{-j\pi/2}+1) + \arg(\rho e^{j\pi/2}+1) = 2\arctan\rho \xrightarrow{\rho\to\infty} +\pi$$
     两者相加总净角仍严格为零，完美印证有限闭合围线上的辐角原理依旧严谨，只是当 $F(s) \sim c s^{-q}$（$q \ge 1$）时大半圆已贡献了 $+q\pi$ 的不可忽视净角！

---

## 三、虚轴极点向右微半圆绕行与正负穿越等价性证明

### 3.1 统一顺时针围线下的右半绕行 $\varepsilon\to 0^+$ 与 $a_{-\nu}$ 起点定向

在 $\Gamma_{\mathrm{CW}}$ 中，虚轴主体线段始终自下而上从 $-j\rho$ 走向 $+j\rho$。当路径迎面撞上原点或虚轴上的 $\nu$ 重开环极点 $s_0 = j\omega_0$ 时，为了将其**严格排除在顺时针围线 $\Gamma_{\mathrm{CW}}$ 之外**（保证 $P$ 严格不计任何虚轴极点），向右半平面凸出的无穷小半圆 $\gamma_\varepsilon$ 必须按自下而上的衔接次序沿**逆时针 $\theta: -\frac{\pi}{2} \to +\frac{\pi}{2}$（总扫角 $\Delta\theta = +\pi$）**行进！

在 $s_0$ 邻域内提取 $L(s)$ 的**最高阶奇异项**（避免与包含完整负幂项的级数主部混淆）：
$$L(s) = \frac{a_{-\nu}}{(s - s_0)^\nu}\big(1 + O(s - s_0)\big) \qquad (a_{-\nu} \neq 0)$$
代入微半圆参数 $s - s_0 = \varepsilon e^{j\theta}$（$\varepsilon \to 0^+$）立刻算得：
$$\arg L(s_0 + \varepsilon e^{j\theta}) = \arg a_{-\nu} - \nu\theta + o(1), \qquad \lvert L\rvert = \frac{\lvert a_{-\nu}\rvert}{\varepsilon^\nu}(1 + o(1)) \to \infty$$
随着 $\theta$ 沿微半圆由 $-\frac{\pi}{2}$ 逆时针增加到 $+\frac{\pi}{2}$，像点 $L$（以及充分小 $\varepsilon$ 下同主导角的 $F = 1 + L$）在无穷大半径圆弧上正好**顺时针**旋转整整 $\nu$ 个半周：
$$\Delta_{\gamma_\varepsilon}\arg L = -\nu\pi + o(1), \qquad \Delta_{\gamma_\varepsilon}\arg F = -\nu\pi + o(1)$$

把该结果截半落到工程最常用的 $\omega \ge 0$ 正频率半支起点（原点极点 $s_0=0$ 对应上半小圆 $\theta: 0 \to +\frac{\pi}{2}$），**补弧的起始实轴方向完全取决于最高阶奇异项系数 $a_{-\nu}$ 的符号**：

- 当 $a_{-\nu} > 0$（常规正增益积分通道）时，$\theta=0$ 给出 $\arg L(\varepsilon) = 0^\circ$，故正频补弧从**正实轴无穷远处**出发，顺时针扫过 $\nu\cdot 90^\circ$ 接向 $L(j0^+)$；
- 当 $a_{-\nu} < 0$（一般反向积分通道）时，$\theta=0$ 给出 $\arg L(\varepsilon) = 180^\circ$，正频补弧必从**负实轴无穷远处**出发，再顺时针扫过 $\nu\cdot 90^\circ$ 连至 $L(j0^+)$（例如对单积分 $\nu=1$ 情形 $L(s) = -\frac{1}{s}$，$a_{-1} = -1$，从负实轴 $180^\circ$ 出发顺时针扫过 $90^\circ$ 接至正虚轴；若忽略 $a_{-\nu}$ 符号而一律从正实轴补弧，半次计数将立即反号！）。

### 3.2 Bode 相位坐标映射与正负穿越公式 $R_{\mathrm{CCW}} = 2(N^+ - N^-)$ 验证

先把上述微半圆补弧严格落入工程 Bode 图相位坐标中（解答开篇第 3 问）：对于常规 $a_{-\nu} > 0$ 的 $\nu$ 重积分通道，真实奈氏曲线的 $\omega \ge 0$ 半支在极坐标平面沿 $\Gamma_{\mathrm{CW}}$ 从正实轴 $0^\circ$ **顺时针（减相）转到 $-\nu\cdot 90^\circ$** 连向 $\varphi(0^+)$。而在直角坐标 Bode 相频图上，曲线实际画出的起点位于横轴下方的 $-\nu\cdot 90^\circ$，教材习惯作图时从 $\varphi(0^+)$ **向上画虚线**连至水平轴 $0^\circ$，其本质只是为了在静态平面上直观标出这“缺失的 $0^\circ$ 到 $-\nu\cdot 90^\circ$ 极坐标扇区”；一旦沿着顺时针奈氏围线 $\Gamma_{\mathrm{CW}}$ 的唯一物理行进次序统计穿越奇数倍 $180^\circ$ 线时，就必须顺着围线方向**从 $0^\circ$ 向下落至 $-\nu\cdot 90^\circ$** 来读取正负穿越（故 $\nu=3$ 时从 $0^\circ \to -270^\circ$ 在虚线上向下跨越 $-180^\circ$ 一次，直接计 $N^- = 1$）。

在 $\Gamma_{\mathrm{CW}}$ 路径不经过临界点 $(-1,\; j0)$ 且大半圆贡献趋零（$n > m$ 或 $n = m$ 且 $K^* \neq -1$）的标准前提下，考虑实系数系统在正负频率间的{{tip|共轭镜像为何同向绕行|负频率支虽是正频率支关于实轴的上下镜像（翻转一次手性），但遍历方向从 $-\infty\to 0$ 与正频率支对称反转（再翻转一次手性），两次反转叠加后对射线 $(-\infty,-1)$ 的穿越方向完全相同。}}共轭对称性 $L(\overline{s}) = \overline{L(s)}$：当 $s$ 走完顺时针上半围线（$\omega \ge 0$ 与原点上半小圆 $\theta: 0 \to \pi/2$）后，下半围线（$\omega \le 0$ 与下半小圆，遍历参数自 $-\infty$ 增至 $0$）像曲线正是上半围线像曲线关于实轴的共轭镜像，并且因共轭与遍历方向双双反转，其相交轨迹保持**完全同向绕行**！

以临界点向左引出的射线 $\mathcal{R} = (-\infty,\; -1)$ 作为分支切割监测线：曲线逆时针绕 $(-1,\; j0)$ 一周等价于从上往下净穿越 $\mathcal{R}$ 一次。由于切向触碰射线两侧进入与退出相抵为零、仅横穿贡献符号：上半支每一次正穿越（由上向下穿过 $\mathcal{R}$ 计 $+1$）在其共轭镜像支上按同向闭合遍历亦必然对应一次**由上向下穿过 $\mathcal{R}$ 的正穿越**（共贡献两次逆时针绕行，即 $+2$；正如 $L(s)=-\frac{16}{(s-1)^3}$ 在 $+j\sqrt{3}$ 与 $-j\sqrt{3}$ 处有 $\mathrm{Im}\,L$ 导数同为 $-1.5 < 0$，两处均严格由上向下穿越 $(-2,\; 0)$！），正负端点亦各自在共轭衔接处合成整数次穿越！于是严格导出：
$$R_{\mathrm{CCW}} = 2(N^+ - N^-) \implies Z = P - 2(N^+ - N^-)$$

**端点半次反例验证**：为什么定义半次穿越时**必须涵盖 $\omega \to +\infty$ 终点（与 $\omega=0^+$ 起点及补弧）**？考察双真系统（图 ext-3-6-1(b)）：
$$L(s) = -\frac{2s}{s+1} \qquad \big(P=0,\; n=m=1,\; K^* = -2 \neq -1\big)$$
直接求闭环特征函数 $F(s) = 1 - \frac{2s}{s+1} = \frac{1 - s}{s + 1}$，一眼看出闭环在右半平面有 $1$ 颗不稳定极点 $s = +1$（$Z = 1$）。若只看有限正频率 $\omega \in (0,\; +\infty)$：
$$L(j\omega) = \frac{-2\omega^2}{1+\omega^2} - j\frac{2\omega}{1+\omega^2}$$
<!-- pdf-replace: 全部分支均严格沉在**下半复平面**（$\mathrm{Im}\,L < 0$），在有限频率段对射线 $(-\infty,\; -1)$ **一次也没穿过**！若分析时漏算终点半次，就会错判 $N^+ = N^- = 0 \implies Z = 0$。然而当我们按定义检查 $\omega \to +\infty$ 终点：曲线恰从下半平面一路上升并**停在 $(-2,\; 0) \in (-\infty,\; -1)$**，严格贡献**向上方到达射线的负半次穿越 $N^- = \frac{1}{2}$**（其负频率共轭镜像随后沿上半圆继续向上离开 $(-2,\; 0)$ 合成整整一圈顺时针绕点！）。代回公式立即精确命中： -->
全部分支均严格沉在**下半复平面**（$\mathrm{Im}\,L < 0$），在有限频率段对射线 $(-\infty,\; -1)$ **一次也没穿过**！如果学生漏算终点半次，就会错判 $N^+ = N^- = 0 \implies Z = 0$。然而当我们按定义检查 $\omega \to +\infty$ 终点：曲线恰从下半平面一路上升并**停在 $(-2,\; 0) \in (-\infty,\; -1)$**，严格贡献**向上方到达射线的负半次穿越 $N^- = \frac{1}{2}$**（其负频率共轭镜像随后沿上半圆继续向上离开 $(-2,\; 0)$ 合成整整一圈顺时针绕点！）。代回公式立即精确命中：
$$R_{\mathrm{CCW}} = 2(0 - \tfrac{1}{2}) = -1 \implies Z = 0 - (-1) = 1$$
另须严格警示：若曲线在某有限频率恰**经过** $(-1,\; j0)$ 本身（而非无穷远极限趋近），闭环特征根已落上虚轴致使绕数未定义，此时应直接检查特征根或改做参数微小摄动分析（对含纯延迟系统切勿回退使用有限阶劳斯表）。

<!-- pdf-exclude-start -->
在下方实时频域双图联动台中，考察标准三阶 I 型开环对象 $L(s)=\frac{K}{s(s+1)^2}$（无开环右半极点，$P=0$；虚轴相位穿越频率 $\omega_{cg}=1\,\text{rad/s}$ 处临界增益为 $K=2$）。切换参数验证穿越与包围的对应关系：{{param|ext-3-6-nyquist-lab|K=0.5|稳定裕度宽松（K=0.5, PM=44.1°）}}、{{param|ext-3-6-nyquist-lab|K=1|裕度收窄（K=1.0, PM=21.4°）}}、{{param|ext-3-6-nyquist-lab|K=2|临界压点（K=2.0, PM=0°）}}、{{param|ext-3-6-nyquist-lab|K=2.5|顺时针包围失稳（K=2.5, PM=−6.2°）}}。

:::lab{id="ext-3-6-nyquist-lab" scene="bode_nyquist_lab" title="奈奎斯特包围与 Bode 稳定裕度同步观察台" caption="拖动增益 K，观察 L(s)=K/[s(s+1)^2] 的正频率支如何随增益缩放跨越临界点 (−1, j0)（对应 K=2），以及 Bode 相角裕度与幅值裕度如何同步由正转负" plantNum="1" plantDen="1,2,1,0" params="K=0.5" gainRange="0.5,3.5,0.25" showNyquist="true" timeHorizon="20"}
preset: 安全稳定 | K=0.5 | GM=12.04 dB，PM=44.06°，未包围 (−1, j0)
preset: 临界边缘 | K=2 | 曲线恰好命中 (−1, j0)，GM=0 dB，PM=0°
preset: 包围失稳 | K=2.5 | GM=−1.94 dB，PM=−6.21°，完整像曲线顺时针净绕临界点 2 圈（R_CCW=−2, Z=2）
:::
<!-- pdf-exclude-end -->

![奈奎斯特顺时针围线、端点半次与退化大圆弧图解](../media/processed/ext-3-6-fig-01-cauchy-contour-proof.webp)
*图 ext-3-6-1 (a) 统一顺时针闭合围线 $\Gamma_{\mathrm{CW}}$ 定向与虚轴极点向右微半圆避让；(b) 双真反例 $L=-2s/(s+1)$ 仅凭 $\omega\to\infty$ 终点贡献负半次命中 $Z=1$；(c) $K^*=-1$ 退化边界 $L=-s/(s+1)$ 下外大半圆仍贡献 $+\pi$ 辐角增量*

---

## 四、纯滞后 $e^{-\tau s}$ 超越传函的围线推广与四档边界定理

工业过程普遍存在的纯滞后传函 $L(s) = R(s)e^{-\tau s}$（$\tau > 0$，$R(s)$ 为有理函数）含有{{tip|整函数因子 $e^{-\tau s}$ 无有限零极点|对任意有限复数 $s$，指数函数既不为零也不发散；闭环产生无穷多个特征根完全是因为超越方程 $1+R(s)e^{-\tau s}=0$ 存在无穷多解，而不是 $e^{-\tau s}$ 自身带有极点。}}指数整函数因子 $e^{-\tau s}$——需要注意整函数 $e^{-\tau s}$ 自身在整个有限复平面处处解析且**绝无任何有限零点或有限极点**，系统之所以出现无穷多个特征根，来源于**闭环超越特征方程 $1 + R(s)e^{-\tau s} = 0$**（方程根数无穷而非指数因子自带有限零极点）。

### 4.1 严格真有理主干下的纯滞后大圆弧一致收缩定理

在闭右半平面 $\mathrm{Re}(s) \ge 0$ 上（当然包含大半圆 $\Gamma_\rho$），超越因子的模值恒满足指数非扩张界：
$$\lvert e^{-\tau s}\rvert = e^{-\tau\,\mathrm{Re}(s)} \le 1 \qquad (\forall\, \mathrm{Re}(s)\ge 0,\; \tau > 0)$$
因此，只要有理主干 $R(s)$ **严格真**（分母阶数 $n > m$），在大半圆 $s \in \Gamma_\rho$ 上便一致成立：
$$\sup_{s\in\Gamma_\rho} \big\lvert R(s)e^{-\tau s}\big\rvert \le \sup_{s\in\Gamma_\rho} \lvert R(s)\rvert \cdot 1 = O(\rho^{-(n-m)}) \xrightarrow{\rho\to\infty} 0$$
这意味着哪怕带有纯滞后因子使得频率响应在虚轴高速旋转成螺线（图 ext-3-6-2(a) 的 $e^{-s}/(s+1)$），在闭右半平面无穷大圆弧上依然被一致压缩向原点；且由于 $1 + R(s)e^{-\tau s}$ 在任意有限有界围线及内部均是亚纯（仅有有限个来自 $R(s)$ 的极点），有限围线辐角原理配合递增半径极限 $\rho\to\infty$ 完全成立，从而严密支撑 3-6 使用 Nyquist 曲线对严格真纯滞后系统判稳（严禁把有限阶多项式劳斯判据误套到此类延迟超越方程）。

### 4.2 双真主干纯滞后 $L(s) = K e^{-\tau s}\frac{s+2}{s+1}$ 的四档精确判稳边界

当有理主干退为**双真**（$n = m$）时，情况发生戏剧性分水岭——在虚轴高频段 $L(j\omega) = K e^{-j\tau\omega}\frac{j\omega+2}{j\omega+1} = K e^{-j\tau\omega}(1 + O(\omega^{-1}))$ **不再存在唯一极限**，其高频聚点集是圆心在原点、半径为 $\lvert K\rvert$ 的圆周，且大圆弧极限在虚轴端点附近亦非一致收敛。以典型双真延迟模型
$$L(s) = K e^{-\tau s}\frac{s+2}{s+1} \qquad (\tau > 0,\; K\in\mathbb{R})$$
为基准考察闭右半平面一致上界：对所有 $\mathrm{Re}(s)\ge 0$，$\left\lvert \frac{s+2}{s+1} \right\rvert = \left\lvert 1 + \frac{1}{s+1} \right\rvert \le 2$（在 $s=0$ 取等号），结合 $\lvert e^{-\tau s}\rvert \le 1$ 精确给出全闭右半平面一致范数 $\sup_{\mathrm{Re}(s)\ge 0} \lvert L(s)\rvert = 2\lvert K\rvert$。

进一步直接写出该双真系统的闭环超越特征方程 $(s+1)e^{\tau s} + K(s+2) = 0$ 并移项取对数，得到高频特征根链（$\lvert s_n\rvert \to \infty$）满足的精确渐近方程：
$$\tau s_n = \ln\lvert K\rvert + j\phi_n + \ln\!\left(1 + \frac{1}{s_n + 1}\right), \qquad \phi_n = \begin{cases} (2n+1)\pi, & K > 0, \\ 2n\pi, & K < 0 \end{cases}$$
由压缩映射原理知对任意充分大的整数 $\lvert n\rvert$ 该分支均存在唯一超越特征根，且：当 $\lvert K\rvert \neq 1$ 时，$\mathrm{Re}(s_n) \to \frac{\ln\lvert K\rvert}{\tau}$；而当 **$\lvert K\rvert = 1$** 时，主项实部 $\ln\lvert K\rvert = 0$ 消失，必须展开次高阶项 $\ln\bigl(1+\frac{1}{s_n+1}\bigr) = \frac{1}{s_n+1} - \frac{1}{2(s_n+1)^2} + O(\lvert s_n\rvert^{-3})$，沿 $s_n \approx j\omega_n$ 取实部立即得出 $\mathrm{Re}\bigl(\frac{1}{1+j\omega_n}\bigr) = \frac{1}{1+\omega_n^2} \approx \frac{1}{\omega_n^2}$ 与 $\mathrm{Re}\bigl(-\frac{1}{2(1+j\omega_n)^2}\bigr) \approx +\frac{1}{2\omega_n^2}$ 同向叠加：
$$\mathrm{Re}(s_n) \sim \frac{3}{2\tau\omega_n^2} > 0 \qquad (\lvert K\rvert = 1,\; \lvert n\rvert\to\infty)$$

:::derivation{id="ext-3-6-delay-root-deriv" title="两步渐近展开：双真纯滞后临界增益的高频根链实部判号"}
step: 第 1 步 · 对超越特征方程取对数至负二次幂 | \tau s_n = j\phi_n + \frac{1}{s_n+1} - \frac{1}{2(s_n+1)^2} + O(\lvert s_n\rvert^{-3}) | 当 $\lvert K\rvert=1$ 使 $\ln\lvert K\rvert=0$ 消去主实部时，必须保留负二次幂项
step: 第 2 步 · 沿高频虚轴提取实部符号 | \mathrm{Re}(s_n) \sim \frac{1}{\tau}\!\left(\frac{1}{\omega_n^2}+\frac{1}{2\omega_n^2}\right) = \frac{3}{2\tau\omega_n^2} > 0 | 证明双真中立模型在 $\lvert K\rvert=1$ 时存在无穷多右半高频不稳定极点，绝非临界稳定
:::

从而严格确立下列**四档分类境界定理**（图 ext-3-6-2(b)(c)）：

| 增益档位 | 高频聚点圆半径 $\lvert K\rvert$ 与右半一致性 | 闭环稳定性物理与数学结论 | 典型示例验证 |
| :---: | :---: | :--- | :--- |
| **第一档**：$\lvert K\rvert < \frac{1}{2}$ | $2\lvert K\rvert < 1$（全右半一致小增益成立） | 对一切 $\mathrm{Re}(s)\ge 0$ 严格成立 $\lvert L(s)\rvert \le 2\lvert K\rvert < 1$，故 $1+L(s)$ 在全闭右半平面**绝无零点**（与时滞 $\tau>0$ 无关的绝对稳定；临界端 $\lvert K\rvert=\frac{1}{2}$ 存在正负符号非对称：$K=+1/2$ 全闭右半仍无零点，而 $K=-1/2$ 满足 $F(0)=0$） | 取 $K = 1/3$（$\tau=1$）：全右半平面恒有 $\lvert L\rvert \le 2/3 < 1$，曲线安全留在单位圆内部 |
| **第二档**：$\frac{1}{2} \le \lvert K\rvert < 1$ | 高频聚点圆落在单位圆内，但一致界 $2\lvert K\rvert \ge 1$ **失效** | 不会形成无穷多高频右半根链，**但绝不可只检“是否命中 $(-1,j0)$”，必须联合核查虚轴穿点与完整闭合围线净绕数**（当 $\omega$ 充分大至 $\lvert L(j\omega)\rvert < 1$ 后高频尾段可安全截断，再于有限主频段算清 $Z$；即使全域不碰 $(-1,j0)$，也可能已包围 $(-1,j0)$ 产生 $Z>0$ 右半不稳定极点！） | 取 $K = \sqrt{2/5} \approx 0.6325$：当 $\tau = \pi - \arctan(1/3) \approx 2.8198$ 时 $\omega=1$ 精确命中 $L(j)=-1$；而当 $\tau = 3.0$ 时全频率均不碰 $(-1,j0)$（$\lvert F(j)\rvert\approx 0.18$），净绕数却直接检出 $Z=2$（右半极点 $+0.0056\pm j0.9426$）！ |
| **第三档**：$\lvert K\rvert = 1$ | 高频聚点圆直径恰穿经临界点 $(-1,\; j0)$ | 由前文二阶渐近展开 $\mathrm{Re}(s_n) \sim \frac{3}{2\tau\omega_n^2} > 0$，针对该双真中立型延迟模型在任意 $\tau>0$ 下均存在**无穷多个从右半平面逼近虚轴的高频不稳定极点**，**必须明确判为闭环不稳定**（绝非临界稳定！） | 如 $K=\pm 1,\; \tau=1$：高阶根实部恒正且由右侧逼近虚轴 |
| **第四档**：$\lvert K\rvert > 1$ | 高频聚点圆严格大于单位圆并**包住 $(-1,\; j0)$** | 由渐近式 $\mathrm{Re}(s_n) \to \frac{\ln\lvert K\rvert}{\tau} > 0$，且像曲线高频沿半径 $\lvert K\rvert > 1$ 圆周**无限次顺时针包围 $(-1,\; j0)$**，高频根链包含**无穷多个远离虚轴的右半平面特征根**（大圆弧忽略彻底失效且闭环剧烈失稳） | 取 $K = 2,\; \tau = 1$：曲线绕半径 $2$ 聚点圆不断缠绕 $(-1,\; j0)$，高频根链实部收敛于 $\ln 2 \approx 0.6931$ |

![超越纯滞后系统严格真收缩与双真四档边界图](../media/processed/ext-3-6-fig-02-nonrational-delay-boundary.webp)
*图 ext-3-6-2 (a) 严格真主干纯滞后 $e^{-s}/(s+1)$ 稳步收缩回原点；(b) 双真延迟 $K=1/3 < 1/2$ 全域安全 vs $K=\sqrt{2/5} \in [1/2,1)$ 有限频命中 $(-1,j0)$ 反例；(c) 双真延迟 $K=2 > 1$ 沿半径 $2$ 聚点圆无限圈包围 $(-1,j0)$*

---

:::quickcheck {id="qc-ext-3-6-contour-dir" title="拓展自测 1：右半微半圆定向、a_{-ν} 符号与双真延迟边界辨析"}
prompt: 关于顺时针围线 $\Gamma_{\mathrm{CW}}$ 上虚轴极点的避让规则，以及双真延迟模型 $L(s) = K e^{-\tau s}\frac{s+2}{s+1}$（$\tau>0$）的稳定性，下列说法完全正确的是（ ）。
option: A | 虚轴段从 $-j\rho \to +j\rho$ 上行，但绕过原点向右微半圆必须也走顺时针 $\theta: +\pi/2 \to -\pi/2$；双真延迟只要 $|K| < 1$ 就保证闭环对一切 $\tau>0$ 绝对稳定
option: B | 为顺次接通 $-j\rho \to +j\rho$ 上行虚轴并排除虚轴极点，向右微半圆必须按 $\theta: -\pi/2 \to +\pi/2$ 走逆时针（导致像点顺时针扫 $\nu\pi$）；正频补弧起点由最高阶奇异项系数 $a_{-\nu}$ 符号决定（负系数从负实轴 $180^\circ$ 出发）；双真模型须 $|K| < 1/2$ 才由一致小增益界保证无条件稳定，而 $1/2 \le |K| < 1$ 仍可能有限频穿点
option: C | $L(s) = -2s/(s+1)$ 在有限正频率不经过负实轴，因此其闭环一定无右半极点（$Z=0$）
option: D | 双真模型 $|K|=1$ 时所有高频特征根必严格落于左半平面，可直接认定临界稳定
answer: B
explanation: 围线分段首尾相接决定了右微半圆必须从 $-j\varepsilon$ 逆时针绕至 $+j\varepsilon$（$\Delta\theta = +\pi$），故像角 $\Delta\arg L = -\nu\pi$；且当 $a_{-\nu}<0$（如 $-1/s$）时，正频起角在 $180^\circ$ 负实轴而非正实轴；对双真延迟模型，右半闭平面一致模上界为 $2|K|$，仅 $|K|<1/2$ 可直接保证无零点，$K=\sqrt{2/5}\in[1/2,1)$ 在 $\tau=\pi-\arctan(1/3)$ 时精确给出 $L(j)=-1$；而 $-2s/(s+1)$ 在 $\omega\to\infty$ 终点处落于 $(-2,0)$ 贡献 $N^-=1/2$ 从而精准检出 $Z=1$。
:::

:::quickcheck {id="qc-ext-3-6-outer-arc" title="拓展自测 2：双真临界 K*=-1 时外大半圆辐角增量"}
prompt: 考察双真开环系统 $L(s) = -\frac{s}{s+1}$（$n=m=1,\; K^*=-1,\; P=0$），其辅助函数退化为 $F(s)=1+L(s)=\frac{1}{s+1}$。沿顺时针标准奈奎斯特闭合围线 $\Gamma_{\mathrm{CW}}$ 取 $\rho\to+\infty$，关于外大半圆 $\Gamma_\rho$ 与虚轴段各自的辐角变化，下列结论严格正确的是（ ）。
option: A | 外大半圆增量仍趋近于 $0$，虚轴段总增量为 $0$，故 $Z=0$
option: B | 外大半圆贡献 $-\pi$，与虚轴段叠加得 $-2\pi$，因此推出闭环存在 $Z=1$ 个不稳定极点
option: C | 虚轴段产生 $-2\arctan\rho \to -\pi$ 的辐角增量，而顺时针外大半圆恰贡献 $+2\arctan\rho \to +\pi$ 的正增量，两者相抵给出总净角 $0$（$Z=P=0$）
option: D | 因 $F(s)$ 最高次项抵消，有限闭合围线上的辐角原理本身不再成立
answer: C
explanation: $F(s)=1/(s+1)$ 在全有限复平面无零点，唯一极点为 $s=-1$（位于左半平面，故在右半奈奎斯特围线内部 $Z=P=0$），有限闭合围线辐角原理依然完全成立。只是因 $K^*=-1$ 使 $F(s)\sim 1/s$，外大半圆不再把像段压扁到非零点，而是逆时针转过 $+\pi$ 恰好与虚轴段的 $-\pi$ 相抵。
:::

:::quickcheck {id="qc-ext-3-6-delay-tier" title="拓展自测 3：双真纯滞后第二档（1/2 ≤ |K| < 1）的判稳陷阱"}
prompt: 对双真纯滞后系统 $L(s) = K e^{-\tau s}\frac{s+2}{s+1}$（取 $K=\sqrt{2/5}\approx 0.6325 \in [\tfrac{1}{2},1)$，$\tau=3.0$），已知全频率 $\omega\in[0,\infty)$ 上轨迹均不碰临界点 $(-1,j0)$。能否据此直接宣称闭环稳定？
option: A | 不能；虽然高频根链位于左半平面，但低中频段轨迹仍可能已顺时针包围 $(-1,j0)$——本例在 $\tau=3.0$ 时净绕数检出 $Z=2$ 个右半不稳定极点，必须截断安全高频尾段后核算完整净绕数
option: B | 可以；只要不经过 $(-1,j0)$ 且高频聚点圆半径 $|K|<1$，闭环就一定稳定
option: C | 不能；因为该系统高频存在无穷多个从右半平面逼近虚轴的不稳定极点
option: D | 可以直接对原超越方程列写三阶劳斯表判定
answer: A
explanation: 高频根链趋向右半平面仅发生在 $|K|\ge 1$（第三、四档）；在第二档 $\frac{1}{2}\le |K|<1$ 时虽无无穷多高频右半根，但全右半小增益界 $2|K|<1$ 失效，轨迹仍可能在有限频段绕过 $(-1,j0)$ 左侧形成净包围。且纯滞后超越方程严禁直接套用有限阶劳斯表。
:::

:::deepdive {id="dd-ext-3-6-local-proof-drill" title="手算检验演练：端点半次与 K*=-1 退化大圆弧复积分复核"}
1. **核验 $L(s) = -s/(s+1)$ 的大圆弧辐角积分**：
   此时 $F(s) = \frac{1}{s+1}$。在大圆弧 $s = \rho e^{j\theta}$（$\theta$ 从 $+\frac{\pi}{2}$ 顺时针走到 $-\frac{\pi}{2}$）上直接写出：
   $$\int_{\Gamma_\rho} \frac{F'(s)}{F(s)}\,\mathrm{d}s = \int_{\Gamma_\rho} \frac{-1}{s+1}\,\mathrm{d}s = \ln(s+1)\Big|_{s = -j\rho}^{s = +j\rho} = \ln\frac{1+j\rho}{1-j\rho} = j\,2\arctan\rho \xrightarrow{\rho\to\infty} j\pi$$
   虚轴段积分 $\int_{-j\rho}^{+j\rho} \frac{-1}{s+1}\,\mathrm{d}s = -j\,2\arctan\rho \to -j\pi$，两者相加精确等于 $0 = 2\pi j(P-Z)$。
2. **核验双真延迟有限频穿点反例 $L(j1) = -1$**：
   在 $s = j$ 处，$\frac{2+j}{1+j} = \frac{(2+j)(1-j)}{2} = \frac{3-j}{2}$，模长 $\sqrt{10}/2 = \sqrt{5/2}$，相角 $-\arctan(1/3)$。乘以 $K = \sqrt{2/5}$ 使幅值积恰好归 $1$，取 $\tau = \pi - \arctan(1/3)$ 使总相角为 $-(\pi - \arctan(1/3)) - \arctan(1/3) = -\pi$，故 $F(j1) = 1 + L(j1) = 0$（复验数值残差 $< 10^{-16}$）。
:::

:::deepdive {id="dd-ext-3-6-octave-script" title="数值检验参考：Octave / Python 复核端点绕数与中立型延迟边界"}
```matlab
pkg load control;

% 1. 验证 K*=-1 退化反例 -s/(s+1) 顺时针外大半圆实际积分/连续辐角增量 vs 理论 pi
rho = 1e4;
th = linspace(pi/2, -pi/2, 2000);
F_arc = 1 ./ (rho * exp(1j * th) + 1);
darg_outer = sum(diff(unwrap(angle(F_arc))));
printf('rho=%.0f 实算 Delta arg F = %.8f rad, 理论 2*atan(rho) = %.8f rad, 误差=%.3e\n', ...
       rho, darg_outer, 2*atan(rho), abs(darg_outer - 2*atan(rho)));

% 2. 验证 1/2 <= |K| < 1 有限频穿点反例 F(j) = 0
K_hit = sqrt(2/5);
tau_hit = pi - atan(1/3);
L_at_j = K_hit * exp(-tau_hit * 1j) * (1j + 2) / (1j + 1);
printf('K=%.6f, tau=%.6f 时 |1 + L(j)| = %.3e\n', K_hit, tau_hit, abs(1 + L_at_j));
```
:::

---

## 本专题要点小结

1. **自含对数导数与留数基础**：在包含顺时针围线 $\Gamma_{\mathrm{CW}}$ 及其内部的开邻域内呈局部孤立奇点分布且围线上 $F\neq 0,\infty$ 时，互素分解 $F'/F$ 在零极点处均为留数 $+m_i$ 与 $-\nu_k$ 的简单极点，解析余项围线积分为零，直接建立 $R_{\mathrm{CCW}} = P - Z$。
2. **大圆弧与微半圆统一定向**：仅在严格真（$n>m$）或非临界双真（$n=m,\; K^*\neq -1$）下大半圆辐角增量趋于 $0$；遇到虚轴极点须在自下而上的虚轴路径上向右走**逆时针微半圆 $\theta: -\pi/2\to +\pi/2$** 将其排出围线，产生顺时针 $-\nu\pi$ 像角旋转，正频半支起点由 $a_{-\nu}$ 符号决定。
3. **半次端点与超越延迟边界**：半次穿越必须覆盖 $\omega\to\infty$ 终点与补弧（如 $-2s/(s+1)$）；严格真有理主干串联纯滞后满足右半非扩张一致收敛，而双真纯滞后模型需按 $\lvert K\rvert < \frac{1}{2}$（绝对稳定）、$\frac{1}{2} \le \lvert K\rvert < 1$（须联合校验虚轴穿点与完整围线净绕数，截断高频尾段后算清 $Z$）、$\lvert K\rvert = 1$（二阶实部为正导致无穷高频右半极点，判为不稳定）与 $\lvert K\rvert > 1$（无穷多右半高频根）四档严谨判别。
