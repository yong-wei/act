<!-- handout-edition: interactive -->
# ext-6-1 [高阶拓展] 现代状态空间控制全谱——能控能观、李雅普诺夫稳定、极点配置、观测分离与 LQR 最优设计

经典控制基于零初始条件下的传递函数描述，将系统抽象为“单输入—单输出外部黑箱”；可一旦面对多输入多输出耦合、非零初态自由演化、或隐藏着外部看似稳定实则内部发散的隐患模态时，纯靠外部输入输出传递函数便会失去穿透力。例如一台内部某个不稳部件正随时间指数发散，只要它与输出端口失去联系或与控制器发生零极点对消，外部仪表在短时间内就可能表现得一切如常。

要从内部机理彻底看穿动态系统并开展多变量综合设计，就必须把视角由外部特征方程扩展至系统内部状态。本高阶拓展专题立足收官阶段，严格围绕“状态变量与标准型描述 $\to$ 能控能观与卡尔曼结构分解 $\to$ 平衡态与李雅普诺夫稳定性 $\to$ 状态反馈极点配置、积分跟踪与 MIMO 解耦 $\to$ 龙伯格全维/降维观测分离原理与 LQR/航天综合实战”展开严格阐述。

:::symbols{title="本专题现代状态空间核心符号速查"}
$\mathbf{A},\ \mathbf{B},\ \mathbf{C},\ \mathbf{D}$ | 状态空间系统矩阵、输入矩阵、输出矩阵与直接传递矩阵 | -
$\boldsymbol{\Phi}(t)=e^{\mathbf{A}t}$ | 连续系统状态转移矩阵（离散系统为 $\mathbf{G}=e^{\mathbf{A}T}$） | -
$\mathcal{Q}_c,\ \mathcal{Q}_o$ | 卡尔曼能控判别矩阵 $[\mathbf{B},\mathbf{A}\mathbf{B},\dots]$ 与能观判别矩阵 $[\mathbf{C};\mathbf{C}\mathbf{A};\dots]$ | -
$\mathbf{K},\ N_r$ | 状态反馈增益行向量（$\mathbf{u}=N_r r-\mathbf{K}\mathbf{x}$）与名义参考前馈缩放增益 | -
$\mathbf{L},\ \mathbf{e}$ | 龙伯格状态观测器校正增益矩阵与估计误差 $\mathbf{e}=\mathbf{x}-\hat{\mathbf{x}}$ | -
$\mathbf{Q},\ \mathbf{R},\ \mathbf{P}$ | 二次型性能权阵（$\mathbf{Q}\succeq 0, \mathbf{R}\succ 0$）与代数黎卡提（ARE）正定解矩阵 | -
:::

---

## 一、状态空间表述、标准型变换与系统全响应

### 1.1 状态变量、四矩阵表述与微分方程建模

> **标准定义（状态变量与状态空间内外描述对比）**：状态变量是足以完全表征系统当前运动状态并结合未来输入唯一确定未来行为的最小内部变量组；相比仅描述零初值输入输出关系的传递函数，状态空间模型天然适用于多变量（MIMO）、时变、非线性与非零初值内部模态分析。

> **标准定义（状态空间矩阵方程与系统四矩阵定义）**：线性系统状态空间表达式由状态方程 $\dot{\mathbf{x}}=\mathbf{A}\mathbf{x}+\mathbf{B}\mathbf{u}$ 与输出方程 $\mathbf{y}=\mathbf{C}\mathbf{x}+\mathbf{D}\mathbf{u}$ 构成（离散系统为 $\mathbf{x}(k+1)=\mathbf{G}\mathbf{x}(k)+\mathbf{H}\mathbf{u}(k),\;\mathbf{y}(k)=\mathbf{C}\mathbf{x}(k)+\mathbf{D}\mathbf{u}(k)$），其中 $\mathbf{A}$ 为 $n\times n$ 系统矩阵、$\mathbf{B}$ 为 $n\times r$ 输入矩阵、$\mathbf{C}$ 为 $m\times n$ 输出矩阵、$\mathbf{D}$ 为 $m\times r$ 直接传递矩阵。

> **标准定义（机理建模与含输入导数微分方程建模）**：机理法常选电容电压、电感电流、位移速度等独立储能变量为状态；对高阶微分方程：右端不含输入导数时直接取 $x_1=y,\dots,x_n=y^{(n-1)}$，右端含输入各阶导数时须构造含 $u$ 补偿项的辅助状态 $x_i=y^{(i-1)}-\sum \beta_k u^{(i-1-k)}$ 彻底消去状态方程中的 $\dot{u}$ 项。

> **标准定义（非奇异线性相似变换与特征不变特性）**：同一系统的状态变量选取非唯一：经非奇异变换 $\mathbf{x}=\mathbf{P}\mathbf{z}\;(\det\mathbf{P}\neq 0)$ 得新实现 $(\mathbf{P}^{-1}\mathbf{A}\mathbf{P},\;\mathbf{P}^{-1}\mathbf{B},\;\mathbf{C}\mathbf{P},\;\mathbf{D})$，相似变换严格保持系统特征多项式 $\det(s\mathbf{I}-\mathbf{A})$、全部特征值、传递函数矩阵 $\mathbf{G}(s)$ 以及系统的状态能控性与能观性四大核心性质不变。

### 1.2 状态转移矩阵、规范型、全响应与隐藏模态警告

> **标准定义（状态转移矩阵性质与凯莱-哈密顿求法）**：状态转移矩阵 $\boldsymbol{\Phi}(t)=e^{\mathbf{A}t}$ 满足 $\boldsymbol{\Phi}(0)=\mathbf{I}$、$\boldsymbol{\Phi}(t_1+t_2)=\boldsymbol{\Phi}(t_1)\boldsymbol{\Phi}(t_2)$、$\boldsymbol{\Phi}^{-1}(t)=\boldsymbol{\Phi}(-t)$ 及 $\dot{\boldsymbol{\Phi}}=\mathbf{A}\boldsymbol{\Phi}$；常用拉氏变换法 $\boldsymbol{\Phi}(t)=\mathcal{L}^{-1}[(s\mathbf{I}-\mathbf{A})^{-1}]$ 或基于凯莱-哈密顿（Cayley-Hamilton）定理将 $e^{\mathbf{A}t}$ 化为 $n-1$ 阶有限多项式 $\sum\alpha_k(t)\mathbf{A}^k$ 求解。

> **标准定义（传递函数的能控标准型与能观标准型）**：单输入单输出真分式传递函数 $G(s)$ 可按分母首一特征系数 $a_i$ 与分子系数 $b_i$ 直接写出友矩阵形式的能控标准型（$\mathbf{A}$ 末行填负特征系数，$\mathbf{B}=[0,\dots,0,1]^\top$）及与之矩阵转置对偶的能观标准型（$\mathbf{C}=[0,\dots,0,1]$）。

> **标准定义（传递函数的对角线型与约当标准型）**：当特征根 $\lambda_1,\dots,\lambda_n$ 两两互异时，由部分分式留数展开可直接构造各状态模态完全解耦的对角线并联标准型 $\mathbf{A}=\mathrm{diag}(\lambda_1,\dots,\lambda_n)$；含重特征根时按重根分式展开构造含次对角元 $1$ 的约当（Jordan）块标准型。

> **标准定义（线性定常系统非齐次状态方程全响应）**：连续状态方程全解 $\mathbf{x}(t)=e^{\mathbf{A}t}\mathbf{x}(0)+\int_0^t e^{\mathbf{A}(t-\tau)}\mathbf{B}\mathbf{u}(\tau)\,\mathrm{d}\tau$（$s$ 域为 $\mathbf{X}(s)=(s\mathbf{I}-\mathbf{A})^{-1}\mathbf{x}(0)+(s\mathbf{I}-\mathbf{A})^{-1}\mathbf{B}\mathbf{U}(s)$），清晰分解为仅取决于初态 $\mathbf{x}(0)$ 的零输入响应与仅取决于控制 $\mathbf{u}(t)$ 的零状态卷积响应之和。

> **标准定义（传递函数矩阵计算与内部零极点对消）**：零初值下输入至输出的传递函数矩阵为 $\mathbf{G}(s)=\mathbf{C}(s\mathbf{I}-\mathbf{A})^{-1}\mathbf{B}+\mathbf{D}=[\mathbf{C}\,\mathrm{adj}(s\mathbf{I}-\mathbf{A})\mathbf{B}]/\det(s\mathbf{I}-\mathbf{A})+\mathbf{D}$：$\mathbf{G}(s)$ 的极点必是 $\mathbf{A}$ 的特征值子集；在单输入单输出（SISO）系统中，当且仅当分子与 $\det(s\mathbf{I}-\mathbf{A})$ 发生公因式相消时传递函数阶次严格低于状态维数 $n$（存在隐藏内部模态）；而对一般 MIMO 矩阵（如 $\mathbf{A}=-\mathbf{I}_2,\;\mathbf{B}=\mathbf{C}=\mathbf{I}_2\Rightarrow\mathbf{G}(s)=\mathbf{I}_2/(s+1)$），各元素表面存在约分，但 $\mathrm{rank}(\mathcal{Q}_c)=\mathrm{rank}(\mathcal{Q}_o)=2$，其麦克米伦（McMillan）阶次即最小实现仍为 $2$ 阶。

以可复算三维基准系统揭示传递函数降阶伪装的险恶后果（图 ext-6-1-1(a)）：取
$$
\mathbf{A}=\mathrm{diag}(-1,-2,+1),\qquad \mathbf{B}=\begin{bmatrix}1\\1\\0\end{bmatrix},\qquad \mathbf{C}=\begin{bmatrix}1 & 0 & 1\end{bmatrix},\qquad D=0
$$
尽管其传函 $G(s)=\mathbf{C}(s\mathbf{I}-\mathbf{A})^{-1}\mathbf{B}=\frac{1}{s+1}$ 表面仅为平稳的一阶惯性环节，实则因第三状态 $x_3$（特征根 $+1$）{{tip|隐藏发散模态 vs 麦克米伦阶次|SISO 下传递函数降阶等价于存在不可控或不可观的隐藏模态（本例 $+1$ 极点一旦有初值扰动就从内部失控）；但 MIMO 矩阵各元素单独看似约分时，整体最小实现（麦克米伦阶次）仍可能保持满阶！}}不可控、第二状态 $x_2$（特征根 $-2$）不可观，只要初始时刻 $x_3(0)=0.04\neq 0$，实际输出 $y(t)=x_1(t)+x_3(t)$ 便会随 $0.04e^t$ 迅速失控发散！同时需注意：多维结构拆分允许某些不可控或不可观子空间为零维。

---

## 二、能控性、能观性、离散保持与卡尔曼结构分解

### 2.1 格拉姆、卡尔曼秩阵、精确 ZOH 离散化、PBH 与对偶原理

> **标准定义（状态能控性与能观性定义及格拉姆判据）**：状态完全能控指存在有限时间无约束控制 $\mathbf{u}(t)$ 可将任意初态 $\mathbf{x}(0)$ 转移至原点；状态完全能观指由有限时间输出 $\mathbf{y}(t)$ 与输入 $\mathbf{u}(t)$ 能唯一反推初态 $\mathbf{x}(0)$；充要条件分别为能控格拉姆矩阵 $\mathbf{W}_c(0,t_1)$ 与能观格拉姆矩阵 $\mathbf{W}_o(0,t_1)$ 非奇异（正定）。

> **标准定义（卡尔曼能控能观秩判据与输出能控判据）**：由凯莱-哈密顿定理导出 LTI 代数充要判据：状态完全能控 $\Leftrightarrow$ 能控阵 $\mathcal{Q}_c=[\mathbf{B},\mathbf{A}\mathbf{B},\dots,\mathbf{A}^{n-1}\mathbf{B}]$ 满秩 $n$；状态完全能观 $\Leftrightarrow$ 能观阵 $\mathcal{Q}_o=[\mathbf{C};\mathbf{C}\mathbf{A};\dots;\mathbf{C}\mathbf{A}^{n-1}]$ 满秩 $n$；$m$ 维输出完全能控 $\Leftrightarrow$ $[\mathbf{C}\mathbf{B},\mathbf{C}\mathbf{A}\mathbf{B},\dots,\mathbf{C}\mathbf{A}^{n-1}\mathbf{B},\mathbf{D}]$ 行满秩 $m$。

> **标准定义（连续状态方程精确零阶保持离散化）**：当输入经周期 $T$ 的零阶保持器保持常值 $\mathbf{u}(t)=\mathbf{u}(kT)\;(kT\le t<(k+1)T)$ 时，对连续非齐次解逐拍精确积分得离散状态方程 $\mathbf{x}(k+1)=\mathbf{G}\mathbf{x}(k)+\mathbf{H}\mathbf{u}(k)$，其中离散状态转移阵 $\mathbf{G}=e^{\mathbf{A}T}$，离散输入阵 $\mathbf{H}=\left(\int_0^T e^{\mathbf{A}\tau}\,\mathrm{d}\tau\right)\mathbf{B}$。

> **标准定义（约当规范型判据与PBH特征秩判据）**：约当标准型下完全能控（能观）充要条件是同一特征值各约当块末行对应的 $\mathbf{B}$ 行（首列对应的 $\mathbf{C}$ 列）线性无关（单特征根简化为无全零行/无全零列）；PBH 特征秩判据：对 $\mathbf{A}$ 的任一特征值 $\lambda$ 均有 $\mathrm{rank}[\lambda\mathbf{I}-\mathbf{A},\mathbf{B}]=n$（能控）与 $\mathrm{rank}[\lambda\mathbf{I}-\mathbf{A};\mathbf{C}]=n$（能观）。

> **标准定义（线性系统能控性与能观性的对偶原理）**：原系统 $\Sigma_1=(\mathbf{A},\mathbf{B},\mathbf{C})$ 与其转置对偶系统 $\Sigma_2=(\mathbf{A}^\top,\mathbf{C}^\top,\mathbf{B}^\top)$ 特征多项式完全相同，且 $\Sigma_1$ 完全能控的充要条件是 $\Sigma_2$ 完全能观，$\Sigma_1$ 完全能观的充要条件是 $\Sigma_2$ 完全能控；据此可将状态反馈极点配置算法直接对偶转化为状态观测器设计。

### 2.2 离散采样失秩边界与卡尔曼四子空间最小实现

> **标准定义（离散能控可达性与采样保能控频率条件）**：离散阵 $\mathbf{G}$ 奇异（含零特征根）时状态能控（回原点）弱于状态可达（去任意点），$\mathbf{G}$ 非奇异时二者等价；对 SISO（或非退化单块结构）连续能控能观系统，经采样后不丧失能控能观性的充要条件是：对 $\mathbf{A}$ 任意一对同实部异虚部特征根，采样周期 $T$ 均满足 $\mathrm{Im}(\lambda_i-\lambda_j)\neq\frac{2k\pi}{T}\;(k=\pm 1,\pm 2,\dots)$；在一般 MIMO 情形下该条件仅作避让参考。

> **标准定义（卡尔曼四子空间分解与最小实现定理）**：非奇异变换可将任意 LTI 状态空间规范分解为能控能观、能控不能观、不能控能观、不能控不能观四个子系统：传递函数矩阵 $\mathbf{G}(s)$ 唯独表征能控且能观子系统；状态实现 $(\mathbf{A},\mathbf{B},\mathbf{C})$ 为阶次最低的最小实现 $\Leftrightarrow$ 系统既完全能控又完全能观（SISO 下等价于无零极点对消）。

务必严密校准离散采样条件的多变量适用边界（图 ext-6-1-1(b)）：零阶保持离散化总有 $\mathbf{G}=e^{\mathbf{A}T}$ 恒可逆，因此 ZOH 离散下能控与可达完全等价；而{{tip|采样失秩的 SISO 与 MIMO 分界|同一无阻尼振子在 $T=\pi$ 时仅单输入 SISO 退化降秩至 $1$ 而双通道 MIMO 仍满秩 $2$；但到 $T=2\pi$ 时 $\mathbf{H}=\mathbf{0}$，二者能控秩同时跌至 $0$，切不可把 $T=\pi$ 的经验外推成“MIMO 永不失秩”。}}频域相角条件 $\mathrm{Im}(\lambda_i-\lambda_j)\neq 2k\pi/T$ 在严格单输入/单输出或简单块结构下成立，**对一般多输入多输出（MIMO）系统仅作避让参考条件而非不可违背之必要条件**！对无阻尼振子 $\mathbf{A}=\begin{bmatrix}0&1\\-1&0\end{bmatrix}\;(\omega_n=1)$：
- **在 $T=\pi$ 处**，单输入 SISO（$\mathbf{B}=[0,1]^\top,\mathbf{C}=[1,0]$）离散秩由 $2$ 跌为 $1$ 丧失能控能观性；但改用双通道 MIMO（$\mathbf{B}=\mathbf{C}=\mathbf{I}_2$）时 $\det\mathbf{H}=4\neq 0$，仍然满秩 $2$！
- **但在 $T=2\pi$ 处**，$\mathbf{H}=\mathbf{0}$，此时无论是 SISO 还是上述 MIMO，$\mathrm{rank}(\mathcal{Q}_c^d)$ 与 $\mathrm{rank}(\mathbf{H})$ **均跌至 $0$**（不可误称 MIMO 恒满秩；此时归零的是能控秩，实测 SISO 与 MIMO 的能观秩分别仍为 $1$ 和 $2$）。工程上裁决离散能控性必须直接检验离散秩阵 $\mathcal{Q}_c^d$ 或离散 PBH 矩阵！

![三维卡尔曼隐藏模态与采样失秩SISO及MIMO边界对比](../media/processed/ext-6-1-fig-01-decomposition-and-sampling-loss.webp)

**图 ext-6-1-1** （a）三维系统 $\mathrm{rank}(\mathcal{Q}_c)=\mathrm{rank}(\mathcal{Q}_o)=2$、最小实现为 $1/(s+1)$ 时，不可控但可观的 $+1$ 模态诱发实际输出发散；（b）$T=\pi$ 时仅 SISO 能控降秩至 $1$ 而 MIMO 保持满秩 $2$，$\;T=2\pi$ 时二者能控秩皆退化至 $0$（能观秩分别仍为 $1$ 与 $2$）。

---

## 三、平衡态稳定性与李雅普诺夫第一/第二法

### 3.1 平衡态稳定、反馈保能控界与李雅普诺夫第一/第二法

> **标准定义（平衡态与李雅普诺夫渐近及全局稳定）**：满足 $\mathbf{f}(\mathbf{x}_e,t)=\mathbf{0}$ 的 $\mathbf{x}_e$ 为平衡态：初态受小扰动后轨线始终留在 $\varepsilon$ 球内为李雅普诺夫意义下稳定（含临界等幅振荡），进而随 $t\to\infty$ 收敛回 $\mathbf{x}_e$ 为渐近稳定，吸引域扩展至全状态空间为大范围（全局）渐近稳定；LTI 内部渐近稳定必保证外部 BIBO 稳定。

> **标准定义（状态反馈与输出反馈对能控零极点影响）**：线性状态反馈 $\mathbf{u}=\mathbf{v}-\mathbf{K}\mathbf{x}$ 不改变单输入单输出系统的有限零点且严格保持系统状态能控性不变，但可能因新闭环极点与开环零点重合对消而改变（破坏）能观性；在 $\mathbf{D}=\mathbf{0}$（或更一般地 $\mathbf{I}+\mathbf{H}\mathbf{D}$ 可逆、输出反馈回路适定）的条件下，输出至状态输入反馈 $\mathbf{u}=\mathbf{v}-\mathbf{H}\mathbf{y}$ 同时保持能控与能观性不变，但一般无法任意配置全部极点。

> **标准定义（李雅普诺夫第一法（间接法）与边界）**：李雅普诺夫第一法在非线性平衡点求雅可比矩阵 $\mathbf{A}=\partial\mathbf{f}/\partial\mathbf{x}$：若 $\mathbf{A}$ 全部特征值实部严格小于零则原非线性系统局部渐近稳定；若至少有一个特征值实部大于零则不稳定；若存在{{tip|临界零实部失效边界|如线性化得到纯虚根 $\pm j\omega$（无正实部根）时，原非线性系统的稳定完全由被略去的高阶非线性项决定，第一法失去判别力，必须转用李雅普诺夫第二法构造能量函数。}}零实部特征值（且无正实部）则属临界情形，第一法失效而须求助第二法。

> **标准定义（二次型正定性与李雅普诺夫第二法定理）**：实对称二次型 $V(\mathbf{x})=\mathbf{x}^\top\mathbf{P}\mathbf{x}$ 正定当且仅当 $\mathbf{P}$ 的各阶顺序主子式全大于零（西尔维斯特判据）；李雅普诺夫第二法（直接法）：若存在径向无界正定标量函数 $V(\mathbf{x})$，其沿系统轨线全导数 $\dot{V}(\mathbf{x})$ 负定（或负半定且除原点外任何完整轨线上 $\dot{V}(\mathbf{x})$ 不恒为零），则原点全局渐近稳定。

需明确两处重要适用条件：第一，由内部渐近稳定推出外部有界输入有界输出（BIBO）稳定严格限定于**有限维线性定常（LTI）系统**；第二，李雅普诺夫第二法提供的是**充分判据**，未找到合适 $V(\mathbf{x})$ 并不能反推系统不稳定。

---

## 四、极点配置、李雅普诺夫方程、对称根轨迹与积分跟踪

### 4.1 极点配置、极小值原理、矩阵方程与阿克曼公式

> **标准定义（状态反馈极点任意配置条件与求解）**：通过状态反馈 $\mathbf{u}=\mathbf{v}-\mathbf{K}\mathbf{x}$ 任意配置闭环全部 $n$ 个实或共轭复极点的充要条件是原系统 $(\mathbf{A},\mathbf{B})$ 状态完全能控；低阶系统（$n\le 3$）可直接令 $\det(s\mathbf{I}-\mathbf{A}+\mathbf{B}\mathbf{K})$ 与期望特征多项式 $\alpha^*(s)$ 系数相等联立求 $\mathbf{K}$，通用方法先经相似变换化为能控标准型求 $\mathbf{K}_c$ 再反变换。

> **标准定义（最优控制泛函指标、极小值与时间最优）**：最优控制由状态方程、容许控制集 $U$ 与性能泛函 $J=\Phi(\mathbf{x}(t_f))+\int L(\mathbf{x},\mathbf{u},t)\,\mathrm{d}t$ 构成：无控制约束下由变分法欧拉-拉格朗日方程与终端横截条件求解；控制幅值有界 $\lvert u\rvert\le U_{\max}$ 下由庞特里亚金极小值原理最小化哈密顿函数 $H$，导出时间最优 Bang-Bang 开关控制。

> **标准定义（连续与离散系统李雅普诺夫矩阵方程）**：线性定常连续系统 $\dot{\mathbf{x}}=\mathbf{A}\mathbf{x}$ 渐近稳定的充要条件是：对任意给定的对称正定阵 $\mathbf{Q}$（或 $\mathbf{C}^\top\mathbf{C}$ 且 $(\mathbf{A},\mathbf{C})$ 能观），代数李雅普诺夫方程 $\mathbf{A}^\top\mathbf{P}+\mathbf{P}\mathbf{A}=-\mathbf{Q}$ 存在唯一对称正定解矩阵 $\mathbf{P}$；离散系统 $\mathbf{x}(k+1)=\mathbf{G}\mathbf{x}(k)$ 渐近稳定充要条件为 $\mathbf{G}^\top\mathbf{P}\mathbf{G}-\mathbf{P}=-\mathbf{Q}$ 存在唯一正定解 $\mathbf{P}$。

> **标准定义（极点与观测器配置的阿克曼公式）**：单输入能控系统无需显式化标准型，可直接由阿克曼（Ackermann）公式 $\mathbf{K}=[0,\dots,0,1]\mathcal{Q}_c^{-1}\alpha^*(\mathbf{A})$ 一步算出状态反馈增益行向量（$\alpha^*(\mathbf{A})$ 为将期望闭环特征多项式中的 $s$ 替换为矩阵 $\mathbf{A}$）；对偶地，单输出观测器增益 $\mathbf{L}=\alpha_e^*(\mathbf{A})\mathcal{Q}_o^{-1}[0,\dots,0,1]^\top$。

### 4.2 前馈 $N_r$、MIMO 解耦、对称根轨迹、全维观测器与积分增广

> **标准定义（状态反馈参考输入前馈增益Nr整定）**：标准状态反馈 $\mathbf{u}=N_r r-\mathbf{K}\mathbf{x}$ 仅改造闭环极点而不自动保证单位稳态直流增益；对无积分器的渐近稳定闭环，选取参考前馈缩放增益 $N_r=-1/[\mathbf{C}(\mathbf{A}-\mathbf{B}\mathbf{K})^{-1}\mathbf{B}]$ 可令名义闭环直流增益 $G_{\mathrm{cl}}(0)=1$，消除参考阶跃输入的名义稳态偏差。

> **标准定义（多变量系统前馈与状态反馈解耦控制）**：针对 $m$ 输入 $m$ 输出强耦合多变量（MIMO）系统，可通过串联/前馈动态补偿器 $\mathbf{G}_c(s)$ 使闭环传递函数矩阵 $\boldsymbol{\Phi}(s)=\mathrm{diag}(\phi_1(s),\dots,\phi_m(s))$ 对角化，或在解耦判别矩阵 $\mathbf{B}^*$ 非奇异充要条件下引入状态反馈加输入变换 $\mathbf{u}=\mathbf{F}\mathbf{x}+\mathbf{G}\mathbf{v}$ 实现各通道一对一无耦合独立控制。

> **标准定义（对称根轨迹方程与LQR最优极点选取）**：单输入定常 LQR 泛函 $J=\int(\rho y^2+u^2)\,\mathrm{d}t$ 对应的哈密顿 $2n$ 阶特征根满足关于实轴与虚轴同时对称的对称根轨迹（SRL）方程 $1+\rho G(-s)G(s)=0$（其采用 $180^\circ$ 或 $0^\circ$ 根轨迹规则取决于 $G(-s)G(s)$ 因式分解后的首项符号，如对 $G(s)=1/[(s+1)(s+2)]$ 有 $G(-s)G(s)=1/[(s^2-1)(s^2-4)]$ 仍呈 $180^\circ$ 根轨迹）：严格选取位于左半 $s$ 平面的 $n$ 个稳定根即得随权重比 $\rho$ 演化的 LQR 最优闭环极点。

> **标准定义（全维龙伯格状态观测器设计）**：当内部状态 $\mathbf{x}$ 不可全测时，以受控对象模型副本加输出估计残差校正构建全维龙伯格（Luenberger）观测器 $\dot{\hat{\mathbf{x}}}=(\mathbf{A}-\mathbf{L}\mathbf{C})\hat{\mathbf{x}}+\mathbf{B}\mathbf{u}+\mathbf{L}\mathbf{y}$：估计误差 $\mathbf{e}=\mathbf{x}-\hat{\mathbf{x}}$ 满足 $\dot{\mathbf{e}}=(\mathbf{A}-\mathbf{L}\mathbf{C})\mathbf{e}$，$(\mathbf{A},\mathbf{C})$ 完全能观充要保证 $(\mathbf{A}-\mathbf{L}\mathbf{C})$ 特征根任意配置（工程取控制器极点实部的 $2\sim 5$ 倍）。

> **标准定义（状态反馈跟踪误差积分增广无静差设计）**：为克服前馈增益 $N_r$ 对对象参数摄动和常值负载外扰脆弱的缺陷，根据内模原理增设输出跟踪误差积分状态 $\dot{x}_I=r-y$ 构成 $n+1$ 维增广状态空间，当 $(\mathbf{A},\mathbf{B})$ 能控且 $\mathbf{G}(0)$ 非奇异（无原点零点）时一次性配置 $n+1$ 个极点实现鲁棒无静差跟踪。

必须标明 $N_r$ 与积分增广的严格边界条件：{{tip|前馈 $N_r$ 为何遇摄动即破功|$N_r$ 本质上是名义直流增益的开环倒数，不具备误差累积纠偏能力；只要执行器或对象增益漂移 $20\%$，稳态输出立刻偏离目标 $5.88\%$，而内模积分器却能稳守无静差。}}$N_r=-1/[\mathbf{C}(\mathbf{A}-\mathbf{B}\mathbf{K})^{-1}\mathbf{B}]$ 仅对 SISO、$\mathbf{D}=\mathbf{0}$、闭环渐近稳定且名义直流增益非零成立；一旦模型增益发生摄动，名义 $N_r$ 立即失效。以统一二阶基准 $\mathbf{A}=\begin{bmatrix}0&1\\-2&-3\end{bmatrix},\;\mathbf{B}=\begin{bmatrix}0\\1\end{bmatrix},\;\mathbf{C}=[1,0]$（配置极点 $\{-2,-3\}$ 得 $\mathbf{K}=[4,2]$，名义 $N_r=6.0$）实算对比（图 ext-6-1-2(a)）：当输入矩阵摄动为 $1.2\mathbf{B}$ 而保持 $N_r=6$ 不变时，纯前馈稳态输出偏离至 **$y_\infty=1.05882$**（重整定才得 $N_r=5.66667$）；而引入积分增广 $\mathbf{K}_a=[24,6,-24]$（名义极点 $\{-2,-3,-4\}$）在 $(\mathbf{A},\mathbf{B})$ 能控、原对象无原点零点且摄动后闭环仍渐近稳定（极点移至 $\{-5.652,-2.548,-2\}$ 均在 LHP）前提下，仍精确保持 **$y_\infty=1.00000$** 无静差！

---

## 五、LQR/Riccati、降维观测、双维数分离与航天多回路综合案例

### 5.1 LQR/ARE、降维观测器与全维/降维分离原理

> **标准定义（LQR最优调节器与代数黎卡提方程）**：无限时域定常线性二次型调节器（LQR）最小化 $J=\int_0^\infty(\mathbf{x}^\top\mathbf{Q}\mathbf{x}+\mathbf{u}^\top\mathbf{R}\mathbf{u})\,\mathrm{d}t$（$\mathbf{Q}=\mathbf{Q}^\top\succeq 0,\;\mathbf{R}=\mathbf{R}^\top\succ 0$）：当 $(\mathbf{A},\mathbf{B})$ 能控且 $(\mathbf{A},\mathbf{Q}^{1/2})$ 能观时，代数黎卡提（Riccati）方程 $\mathbf{A}^\top\mathbf{P}+\mathbf{P}\mathbf{A}-\mathbf{P}\mathbf{B}\mathbf{R}^{-1}\mathbf{B}^\top\mathbf{P}+\mathbf{Q}=\mathbf{0}$ 存在唯一对称正定解 $\mathbf{P}=\mathbf{P}^\top\succ 0$，最优控制律 $\mathbf{u}^*=-\mathbf{R}^{-1}\mathbf{B}^\top\mathbf{P}\mathbf{x}$ 必使闭环全局渐近稳定。

> **标准定义（降维状态观测器与可测状态解耦）**：当 $m$ 维输出 $\mathbf{y}=\mathbf{C}\mathbf{x}\;(\mathrm{rank}\mathbf{C}=m)$ 已能由低噪声传感器直接精确测出 $m$ 个独立状态分量时，无须对其重复估计，仅需构造 $n-m$ 维动态降维观测器重构其余不可测状态，降低实时补偿器阶次并减少相位滞后。

> **标准定义（观测状态反馈分离原理与等效补偿器）**：分离特性定理证明：以观测器估计状态 $\hat{\mathbf{x}}$ 代替真实状态实施反馈 $\mathbf{u}=\mathbf{v}-\mathbf{K}\hat{\mathbf{x}}$ 时，$2n$ 阶组合闭环系统特征多项式严格分裂为 $\det(s\mathbf{I}-\mathbf{A}+\mathbf{B}\mathbf{K})\det(s\mathbf{I}-\mathbf{A}+\mathbf{L}\mathbf{C})$，故状态反馈阵 $\mathbf{K}$ 与观测器阵 $\mathbf{L}$ 可互不干扰独立设计，整体对外等效为 $n$ 阶动态输出反馈补偿器。

:::derivation{id="ext-6-1-sep-deriv" title="块上三角变换四步证明：全维龙伯格观测器与状态反馈分离原理"}
step: 第 1 步 · 引入估计误差坐标 | \mathbf{e} = \mathbf{x} - \hat{\mathbf{x}} \implies \hat{\mathbf{x}} = \mathbf{x} - \mathbf{e} | 实施可逆坐标变换 $[\mathbf{x};\hat{\mathbf{x}}]\mapsto[\mathbf{x};\mathbf{e}]$，不改变系统特征值
step: 第 2 步 · 消元得到误差自治方程 | \dot{\mathbf{e}} = (\mathbf{A} - \mathbf{L}\mathbf{C})\mathbf{e} | 控制输入 $\mathbf{B}\mathbf{u}$ 精确对消，误差衰减动力学完全独立于状态反馈阵 $\mathbf{K}$
step: 第 3 步 · 写出 2n 维块上三角增广阵 | \begin{bmatrix}\dot{\mathbf{x}}\\\dot{\mathbf{e}}\end{bmatrix} = \begin{bmatrix}\mathbf{A}-\mathbf{B}\mathbf{K} & \mathbf{B}\mathbf{K}\\\mathbf{0} & \mathbf{A}-\mathbf{L}\mathbf{C}\end{bmatrix}\begin{bmatrix}\mathbf{x}\\\mathbf{e}\end{bmatrix} | 左下角零块揭示单向耦合：误差虽扰动状态，但绝不改变组合特征方程
step: 第 4 步 · 分离闭环特征多项式 | \det(s\mathbf{I}-\mathbf{A}_{\mathrm{aug}}) = \det(s\mathbf{I}-\mathbf{A}+\mathbf{B}\mathbf{K})\det(s\mathbf{I}-\mathbf{A}+\mathbf{L}\mathbf{C}) | 控制器增益 $\mathbf{K}$ 与观测器增益 $\mathbf{L}$ 可彻底解耦独立配置
:::

在工程与手算验证中，务必严格区分**全维观测分离（组合系统 $2n$ 阶）**与**降维观测分离（组合系统 $2n-m$ 阶）**的特征多项式（图 ext-6-1-2(b)）：沿用上述二阶基准及控制器极点 $\{-2,-3\}$：
- **全维观测器**（$2n=4$ 阶）：取 $\mathbf{L}=[14,28]^\top$ 配置观测极点 $\{-8,-9\}$，组合闭环严格给出 $4$ 个特征根 $\{-2,-3,-8,-9\}$；
- **降维观测器**（$2n-m=3$ 阶）：仅估计未测速度 $x_2$（设 $e_z=x_2-\hat{x}_2,\; l_r=5,\; F_r=-8$），由控制律 $u=-4x_1-2(x_2-e_z)$ 代入得严格组合矩阵 $\begin{bmatrix}0&1&0\\-6&-5&+2\\0&0&-8\end{bmatrix}$，精确分解为 $3$ 个特征根 $\{-2,-3,-8\}$（切忌在第二行误按表观状态方程多加 $l_r$ 而算偏根位置！）。

图 ext-6-1-2(c) 同时验证了 $\mathbf{Q}=\rho\mathbf{C}^\top\mathbf{C},\; R=1$ 下 SRL 方程 $s^4-5s^2+4+\rho=0$ 与 ARE 的等价性：在 $\rho\in\{0.1,1.0,2.25,10.0\}$ 全测点特征多项式系数最大偏差（Python 与 Octave 有序实 Schur）仅 $4.44\times 10^{-16}\sim 5.77\times 10^{-15}<10^{-13}$；并注意在{{tip|重根数值敏感度为何比系数|在 $\rho=2.25$ 处出现二重特征根，机器误差 $\epsilon$ 对二重根位置的扰动量级放大至 $\sqrt{\epsilon}\approx 10^{-8}$；因此验证 SRL 与 ARE 等价性时应比较多项式系数而非直接逐根相减。}}重根临界 $\rho=2.25$ 处重根 $-1.581$ 本身存在平方根量级（依赖具体求根器，实算约 $6.47\times 10^{-9}$）数值敏感度，故严格检验一致性应比对多项式系数而非直接逐根相减。

![前馈摄动vs积分、全维与降维观测分离原理及SRL与ARE一致性](../media/processed/ext-6-1-fig-02-pole-placement-observer-integral.webp)

**图 ext-6-1-2** （a）$\mathbf{B}\mapsto 1.2\mathbf{B}$ 下前馈失去零静差（$1.05882$）vs 积分增广无静差（$1$）；（b）全维 $4$ 极点 vs 降维 $3$ 极点组合特征根分离收敛验证；（c）四个权重 $\rho$ 下 SRL 与 ARE 闭环特征多项式系数偏差全部低于 $10^{-13}$。

### 5.2 LQR 返回差恒等式与 LQG/LTR 观测器裕度恢复

将 LQR 全状态最优调节从状态空间转入频域几何审视，即可建立**LQR返回差恒等式与LQG鲁棒裕度恢复**（定义：单输入全状态最优调节器 LQR 满足卡尔曼返回差圆盘不等式 $\lvert 1+KG_x(j\omega)\rvert \ge 1$，保证 $M_s=1$、无穷大上增益裕度、一般严格稳定减益界 $k \in (1/2, \infty)$ 与 $\ge 60^\circ$ 相角裕度；而引入状态观测器构成 LQG 输出反馈后该圆盘保证可能丧失，需借高观测器增益向全状态回路逼近恢复并权衡高频噪声放大代价）。

对连续时间单输入系统 $\dot{\mathbf{x}}=\mathbf{A}\mathbf{x}+\mathbf{B}u$（$\mathbf{Q}\succeq 0,\; R>0$，无状态控制交叉项），记开环状态传递矩阵 $\mathbf{G}_x(s)=(s\mathbf{I}-\mathbf{A})^{-1}\mathbf{B}$，由代数黎卡提方程直接导出**卡尔曼返回差恒等式**：

$$\lvert 1 + \mathbf{K}\mathbf{G}_x(j\omega)\rvert^2 = 1 + \frac{\mathbf{G}_x(j\omega)^*\mathbf{Q}\mathbf{G}_x(j\omega)}{R} \implies \lvert 1 + \mathbf{K}\mathbf{G}_x(j\omega)\rvert \ge 1$$

几何含义极其鲜明：全状态 LQR 的开环 Nyquist 曲线永远被排除在以 $(-1,\;j0)$ 为圆心的**单位圆盘外部**（图 ext-6-1-4），因而必然享有 $M_s=1$、至少 $60^\circ$ 的相角裕度与一般充分减益稳定区间 $k\in(1/2,\infty)$。然而一旦改用含观测器的输出反馈（LQG），尽管分离原理保住了标称闭环极点位置，上述频域圆盘保证仍**可能失效，本例即出现明显裕度损失**。以一阶不稳定标量对象 $\dot{x}=x+u+w,\;y=x+v$（取 $Q=3,\;R=1$，全状态最优增益 $K=3$；卡尔曼滤波增益满足 $H=1+\sqrt{1+W/V}$，下文 $H=3$ 与 $H=30$ 分别对应独立过程/测量噪声强度比 $W/V=3$ 与 $W/V=840$）为例：

- **全状态 LQR**：$L_{\mathrm{LQR}}(s)=\frac{3}{s-1}$，满足 $\lvert 1+L_{\mathrm{LQR}}(j\omega)\rvert^2=1+\frac{3}{\omega^2+1}\ge 1$，$M_s=1,\;\gamma=70.53^\circ$；输入增益下跌至 $k=0.52$ 时闭环极点为 $-0.56$，依然稳定。
- **含观测器 LQG（观测器增益 $H=3$）**：等效开环 $L_{\mathrm{LQG}}(s)=\frac{9}{(s-1)(s+5)}$ 虽具有相同的稳定标称极点 $\{-2,-2\}$，但 Nyquist 轨迹闯入单位禁区圆内（图 ext-6-1-4 红线），峰值抬升至 $M_s=1.5119$、相角裕度跌落至 $38.94^\circ$，实际稳定减益下界急剧收紧至 $k>5/9$——同样遭遇 $k=0.52$ 摄动时，最右闭环极点蹿入右半平面 $+0.0785$ 直接失稳！
- **回路传递恢复（LTR）与噪声代价**：保持 $K=3$ 而把观测器增益拉高至 $H=30$，得 $L_{\mathrm{LTR}}(s)=\frac{90}{(s-1)(s+32)}$，曲线退回单位圆外侧附近（$M_s=1.0779,\;\gamma=64.42^\circ$，$k=0.52$ 时最右极点回到 $-0.4850$ 复稳）；但代价是高频测量噪声到控制量的传递显著放大（$\omega=100\,\text{rad/s}$ 处 $\lvert CS\rvert$ 由 $0.0900$ 飙升近十倍至 $0.8643$），且对非最小相位或一般高阶系统并无无条件全局恢复保证。

![卡尔曼返回差单位圆盘与LQG观测器裕度破缺及LTR噪声权衡](../media/processed/ext-6-1-fig-04-kalman-disk-and-lqg-ltr.webp)

**图 ext-6-1-4** 一阶不稳定对象下全状态 LQR 单位圆盘禁区保证、LQG 观测器（$H=3$）圆盘破缺致 $k=0.52$ 失稳及高增益恢复（$H=30$）与高频控制噪声 $\lvert CS\rvert$ 放大代价对比。

### 5.3 飞行器俯仰与卫星姿态多回路综合基准

> **标准定义（飞行器俯仰与卫星姿态多回路设计案例）**：融合飞行器速率陀螺增阻尼内环加俯仰角 PI 保持外环的分步根轨迹设计，以及航天器刚体姿态系统在喷气推力器开关相平面抛物线制动、全状态 LQR 能量最优调节与大角度逆系统伪线性化控制间的多方案综合对比。

1. **飞行器俯仰双回路分步根轨迹基准（图 ext-6-1-3(a1)(a2)）**：设俯仰速率传函 $\frac{q(s)}{\delta(s)}=\frac{b}{s+a},\;\dot{\theta}=q$（取 $a=b=1$），速率内环 $k_q=2$ 配合俯仰外环 PI（$K_p=2$）得特征方程 $s^3+3s^2+2s+K_i=0$。由劳斯表首列及常数项正定要求可得完整稳定区间为 $0 < K_i < (1+2)\cdot 2 = 6$：从随 $K_i$ 变化的根轨迹可见，$K_i=1$ 时三极点全在左半平面平稳收敛；$K_i=6$ 时共轭分支精准穿越虚轴于 $\{-3,\pm j\sqrt{2}\}$ 出现等幅持续振荡；$K_i=7$ 时跨入右半平面发散失稳（$K_i\le 0$ 亦存在零根或正实根失稳）。

<!-- pdf-exclude-start -->
在下方根轨迹实验台中载入飞行器俯仰双回路等效开环传函 $L(s)=\frac{K_i}{s^3+3s^2+2s}$，拖动外环积分增益 $K_i$ 核验虚轴穿越点 $\pm j\sqrt{2}$ 与劳斯边界 $K_i=6$：{{param|ext-6-1-pitch-rl-lab|gain=1|稳健收敛（Ki=1, PM=53.4°, GM=15.6 dB）}}、{{param|ext-6-1-pitch-rl-lab|gain=3|裕度收缩（Ki=3, PM=20.0°, GM=6.0 dB）}}、{{param|ext-6-1-pitch-rl-lab|gain=6|临界穿越（Ki=6, 极点落于 ±j√2）}}、{{param|ext-6-1-pitch-rl-lab|gain=7|越界失稳（Ki=7, 实部 +0.0434 > 0）}}。

:::lab{id="ext-6-1-pitch-rl-lab" scene="root_locus_lab" title="飞行器俯仰双回路根轨迹边界实验台（特征式 s³+3s²+2s+Ki=0）" caption="调节外环积分增益 Ki（0.5～8），观察两支主导共轭根轨迹如何从实轴分离并在 Ki=6 处精准穿过虚轴 ±j√2 进入右半平面" plantNum="1" plantDen="1,3,2,0" params="gain=1" gainRange="0.5,8,0.5" timeHorizon="20"}
preset: 稳健收敛 | gain=1 | 三极点全在左半平面，PM=53.41°，GM=15.56 dB
preset: 裕度逼近警戒 | gain=3 | 主导极点最大实部 −0.1642，PM 缩至 20.04°
preset: 临界等幅振荡 | gain=6 | 共轭分支精准压在 ±j√2 虚轴上，PM=0°
preset: 右半发散失稳 | gain=7 | 主导实部 +0.0434 > 0，闭环指数发散
:::
<!-- pdf-exclude-end -->
2. **重力梯度非线性卫星姿态统一同口径对比（图 ext-6-1-3(b)）**：严格区分无非线性扰动的双积分基准模型 $J\ddot{\theta}=u$ 与含重力梯度非线性恢复力矩之大角度模型 $J\ddot{\theta}+k_g\sin(2\theta)=u$（固定参数 $J=10,\; k_g=1.0$，初态 $(\theta_0,\omega_0)=(0.8\,\text{rad},0)$，统一硬力矩限幅 $\lvert u\rvert\le 0.8$，调节带 $\pm 0.02\,\text{rad}$，统一观测窗 $[0,15]\,\text{s}$）。因存在非线性项 $k_g\sin(2\theta)$，纯双积分抛物线开关律 $\theta+\frac{J}{2U_{\max}}\omega\lvert\omega\rvert=0$ 此刻仅作参考开关律而不再严格时间最优：实算中为抑制终端高频颤振，在接近平衡小邻域（$\lvert s\rvert<0.005$ 且 $\lvert\theta\rvert<0.015,\;\lvert\omega\rvert<0.02$，首次切换约 $10.1\,\text{s}$）接入局部连续反馈 $u=k_g\sin(2\theta)-6\theta-12\omega$（若全程满幅开关，在 $[0,15]\,\text{s}$ 上必有 $J_u=9.6$ 与燃料代理 $12$）；同时逆系统方案在发生硬限幅饱和（$\lvert u\rvert=0.8$）阶段无法精确对消 $k_g\sin(2\theta)$，而 LQR 双能耗指标最低亦仅限本次三方案同口径 benchmark 比较（均按零阶保持 $3000$ 步完整求和积分）：结果见表 ext-6-1-1。

| 卫星姿态控制方案（统一 $\lvert u\rvert\le 0.8$） | 收敛带调节时间 $t_s$ | 二次控制努力 $J_u=\int_0^{15} u^2\,\mathrm{d}t$ | 燃料代理消耗 $\int_0^{15}\lvert u\rvert\,\mathrm{d}t$ | 工程机理特点 |
| --- | :---: | :---: | :---: | --- |
| 抛物线开关＋局部连续反馈 | $9.62\,\text{s}$ | $6.585$ | $8.315$ | 前期满幅开关制动迅速（小邻域切入局部连续反馈消颤） |
| 线性化点全状态 LQR | $13.68\,\text{s}$ | **$2.686$** | **$4.553$** | 本次三方案对比中二次与燃料能耗均最低，大初角限幅下收敛较慢 |
| 逆系统伪线性化控制（$u=k_g\sin 2\theta+v$） | **$8.98\,\text{s}$** | $3.919$ | $5.891$ | 非饱和段对消非线性项后兼具最快调节与平滑力矩 |

**表 ext-6-1-1** 同一重力梯度非线性卫星模型与严格限幅约束下三类典型状态控制方案性能与双能耗指标同口径比较。

![飞行器俯仰根轨迹及阶跃与重力梯度卫星三方案同口径对比](../media/processed/ext-6-1-fig-03-aerospace-and-satellite-benchmark.webp)

**图 ext-6-1-3** （a1）（a2）飞行器俯仰双回路根轨迹穿越 $\pm j\sqrt{2}$ 与阶跃对比（$K_i=1,6,7$）；（b）重力梯度卫星在统一 $\lvert u\rvert\le 0.8$ 硬限幅下的姿态轨迹及二次能耗/燃料消耗比较。

**参考教材（本单元统一选用）**：
- Gene F. Franklin, J. David Powell, Abbas Emami-Naeini. *Feedback Control of Dynamic Systems* (8th ed.). Pearson, 2019.
- Karl Johan Åström, Richard M. Murray. *Feedback Systems: An Introduction for Scientists and Engineers* (2nd ed.). Princeton University Press, 2021.
- Richard C. Dorf, Robert H. Bishop. *Modern Control Systems* (14th ed.). Pearson, 2022.
- 刘胜 等. 《自动控制原理》（第 3 版）. 华中科技大学出版社, 2021.

---

:::quickcheck {id="qc-ext-6-1-hidden-sampling" title="专题自测 1：隐藏不稳定模态与离散采样失秩边界"}
prompt: 关于三维系统 $\mathbf{A}=\mathrm{diag}(-1,-2,+1),\;\mathbf{B}=[1,1,0]^\top,\;\mathbf{C}=[1,0,1]$ 以及无阻尼振子 $\mathbf{A}=[0,1;-1,0]$ 的 ZOH 离散化，下列论断完全严谨的是（ ）。
option: A | 三维系统存在不可控但可观的 $+1$ 隐藏发散模态（$x_3(0)=0.04$ 即诱发 $0.04e^t$ 发散）；无阻尼振子在 $T=\pi$ 时仅 SISO 失秩至 $1$，而在 $T=2\pi$ 时 $\mathbf{H}=\mathbf{0}$ 使 SISO 与 MIMO 能控秩皆归零
option: B | 三维系统传函为 $G(s)=\frac{1}{s+1}$，因此对任意初值都绝对稳定；MIMO 采样后永不丧失能控性
option: C | 在 $T=2\pi$ 时，SISO 与 MIMO 的能观秩也会同时归零
option: D | 任意非奇异相似变换都会改变系统的特征值与能控性
answer: A
explanation: 传递函数只反映能控且能观子系统，外部降阶无法掩盖内部不稳定隐藏模态；同时对无阻尼振子，$T=\pi$ 与 $T=2\pi$ 展示了频域相角条件在 SISO 与 MIMO 下的精细差异（$T=2\pi$ 时归零的是能控秩，SISO 与 MIMO 能观秩分别仍为 $1$ 与 $2$）。
:::

:::quickcheck {id="qc-ext-6-1-nr-integral" title="专题自测 2：参考前馈 $N_r$ 摄动脆弱性与内模积分增广"}
prompt: 在统一二阶基准上配置极点 $\{-2,-3\}$（名义 $N_r=6.0$）。当输入矩阵发生 $+20\%$ 摄动（$\mathbf{B}\mapsto 1.2\mathbf{B}$）并保持原增益不变时，纯前馈 $N_r$ 与积分增广（$\mathbf{K}_a=[24,6,-24]$）的阶跃稳态输出分别为（ ）。
option: A | 两者均保持精确 $y_\infty=1.00000$
option: B | 纯前馈稳态误差为零，而积分增广反而会产生 $+20\%$ 稳态静差
option: C | 纯前馈偏离至 $y_\infty=1.05882$，而积分增广只要在摄动后闭环仍渐近稳定且无原点零点就仍精确守住 $y_\infty=1.00000$
option: D | 不管系统是否含原点零点或是否闭环稳定，积分增广都必然实现零静差
answer: C
explanation: $N_r$ 仅针对名义模型精确抵消直流增益，模型摄动即失去无静差性；积分增广遵循内模原理，但同样以 $(\mathbf{A},\mathbf{B})$ 能控、无原点零点且摄动后闭环仍渐近稳定为严格前提。
:::

:::quickcheck {id="qc-ext-6-1-separation-srl" title="专题自测 3：全维/降维分离维数与 SRL/ARE 校验口径"}
prompt: 对上述二阶基准（状态维数 $n=2$，标量输出维数 $m=1$），分别配全维龙伯格观测器与降维观测器，并检验 SRL 与 ARE 等价性。下列说法完全正确的是（ ）。
option: A | 全维与降维组合闭环都具有 $4$ 个特征极点，且检验 $\rho=2.25$ 处一致性必须逐根直接相减
option: B | 状态反馈增益 $\mathbf{K}$ 会直接移动全维观测器误差阵 $\mathbf{A}-\mathbf{L}\mathbf{C}$ 的极点位置
option: C | 卫星姿态三方案对比中，LQR 在不考虑任何能耗差异时调节时间也最快
option: D | 全维组合闭环为 $2n=4$ 阶（$\{-2,-3,-8,-9\}$），降维组合闭环为 $2n-m=3$ 阶（$\{-2,-3,-8\}$）；在重根临界 $\rho=2.25$ 处应比对特征多项式系数而非直接逐根相减
answer: D
explanation: 块上三角分离原理保证 $\mathbf{K}$ 与 $\mathbf{L}$ 特征根互不干扰，全维与降维组合阶次分别为 $2n$ 与 $2n-m$；重根处求根存在平方根量级敏感度，故比对特征多项式系数最稳健。另外表 ext-6-1-1 中调节最快的是逆系统伪线性化（$8.98\,\text{s}$），LQR 则是双能耗指标最低。
:::

---

## 本专题要点小结

1. **核心结论**：状态空间法将外部输入输出描述拓展为内部四矩阵模型，通过能控/能观分解、李雅普诺夫判稳、分离原理与 LQR/ARE 构成现代多变量分析与综合主干。
2. **成立条件**：极点任意配置需 $(\mathbf{A},\mathbf{B})$ 完全能控，观测器极点任意配置需 $(\mathbf{A},\mathbf{C})$ 完全能观；LQR 唯一正定解需 $(\mathbf{A},\mathbf{Q}^{1/2})$ 能观；输出反馈保不变性需回路适定。
3. **易错边界**：传递函数零极点相消不能掩盖内部不稳定隐藏模态；采样失秩频率条件在 MIMO 下仅作参考；前馈 $N_r$ 对模型摄动敏感，重根处数值检验应比对特征多项式系数。
4. **工程意义**：为航天姿态、多轴耦合与有约束最优控制提供从内部状态观测到能量最优调节的完整工具链。

<!-- pdf-replace: ## 附录：Octave 状态空间分解、分离极点、SRL/ARE 与卫星验证脚本 -->
:::deepdive {id="dd-ext-6-1-octave" title="验证脚本：Octave 状态空间分解、分离极点、SRL/ARE 与卫星基准" summary="展开获取完整脚本 lab_ext_6_1_state_space.m，复现卡尔曼秩、采样失秩、全/降维分离特征根、ARE 有序实 Schur 与卫星三方案双能耗指标。"}

完整自包含脚本 `lab_ext_6_1_state_space.m` 如下，全部基于基础线性代数运算完成，无需额外工具箱即可复核卡尔曼秩、采样失秩（$T=\pi$ vs $2\pi$）、全/降维分离极点、SRL 与哈密顿阵有序实 Schur 分解求解 ARE（$\max<10^{-13}$）以及卫星三方案全区间 ZOH 双能耗指标：

```matlab
% lab_ext_6_1_state_space.m
clear; clc;

% 1. 3D Kalman decomposition ranks & Sampling loss (SISO vs MIMO)
A_d = diag([-1, -2, 1]); B_d = [1; 1; 0]; C_d = [1, 0, 1];
Qc_d = [B_d, A_d*B_d, A_d^2*B_d]; Qo_d = [C_d; C_d*A_d; C_d*A_d^2];
fprintf('3D rank(Qc)=%d, rank(Qo)=%d\n', rank(Qc_d), rank(Qo_d));

A_osc = [0, 1; -1, 0]; B_siso = [0; 1];
for T = [pi/2, pi, 2*pi]
  G = expm(A_osc * T);
  H = [sin(T), 1-cos(T); cos(T)-1, sin(T)];
  h = H * B_siso;
  fprintf('T=%.4f: SISO rank=%d, MIMO rank=%d\n', T, rank([h, G*h], 1e-12), rank(H, 1e-12));
end

% 2. Full-order (4 poles) & Reduced-order (3 poles) Separation + SRL vs ARE
A = [0, 1; -2, -3]; B = [0; 1]; C = [1, 0]; K = [4, 2]; L = [14; 28];
A_full = [A - B*K, B*K; zeros(2,2), A - L*C];
A_red  = [0, 1, 0; -6, -5, 2; 0, 0, -8];
fprintf('Full poles: %s\n', mat2str(sort(real(eig(A_full))).', 4));
fprintf('Red  poles: %s\n', mat2str(sort(real(eig(A_red))).', 4));

for rho = [0.1, 1.0, 2.25, 10.0]
  % Exact continuous ARE solution via ordered real Schur decomposition of Hamiltonian
  Ham = [A, -B*B.'; -rho*(C.'*C), -A.'];
  [U, S] = schur(Ham, 'real');
  [U, S] = ordschur(U, S, real(ordeig(S)) < 0);
  P = U(3:4, 1:2) / U(1:2, 1:2);
  p_are = poly(A - B*(B.'*P));
  srl = roots([1, 0, -5, 0, 4+rho]);
  p_srl = real(poly(srl(real(srl) < 0)));
  err = max(abs(p_are - p_srl));
  assert(err < 1e-13, sprintf('SRL vs ARE err too large at rho=%g: %.3e', rho, err));
  fprintf('SRL vs ARE rho=%g poly_max_err=%.3e\n', rho, err);
end

% 3. Gravity-gradient satellite benchmark: J=10, kg=1.0, |u|<=0.8, [0,15]s
J = 10.0; kg = 1.0; Umax = 0.8; dt = 0.005; ts_grid = 0:dt:15.0;
Ham_s = [[0, 1; -2*kg/J, 0], -[0; 1/J]*(2)*[0, 1/J]; -diag([4, 2]), -[0, 1; -2*kg/J, 0].'];
[Us, Ss] = schur(Ham_s, 'real'); [Us, Ss] = ordschur(Us, Ss, real(ordeig(Ss)) < 0);
Ps = Us(3:4, 1:2) / Us(1:2, 1:2); K_lqr = 2*[0, 1/J]*Ps;
for mode = {'bangbang_local', 'lqr', 'inv'}
  th = 0.8; om = 0.0; th_h = zeros(size(ts_grid)); u_h = zeros(1, length(ts_grid)-1);
  for k = 1:length(ts_grid)-1
    th_h(k) = th;
    if strcmp(mode{1}, 'bangbang_local')
      s = th + (J/(2*Umax))*om*abs(om);
      if abs(s)<0.005 && abs(th)<0.015 && abs(om)<0.02, u = kg*sin(2*th)-6*th-12*om;
      else u = -Umax*(s>0) + Umax*(s<=0); end
    elseif strcmp(mode{1}, 'lqr'), u = -(K_lqr(1)*th + K_lqr(2)*om);
    else u = kg*sin(2*th) - 6*th - 10*om; end
    u = min(Umax, max(-Umax, u)); u_h(k) = u;
    f_sat = @(t_s, o_s) [o_s; (-kg*sin(2*t_s)+u)/J];
    k1 = f_sat(th, om); k2 = f_sat(th+0.5*dt*k1(1), om+0.5*dt*k1(2));
    k3 = f_sat(th+0.5*dt*k2(1), om+0.5*dt*k2(2)); k4 = f_sat(th+dt*k3(1), om+dt*k3(2));
    th = th + (dt/6)*(k1(1)+2*k2(1)+2*k3(1)+k4(1)); om = om + (dt/6)*(k1(2)+2*k2(2)+2*k3(2)+k4(2));
  end
  th_h(end) = th;
  idx_out = find(abs(th_h) > 0.02); t_set = ts_grid(idx_out(end)+1);
  fprintf('SAT %-14s: ts=%.2fs, Ju=%.3f, fuel=%.3f\n', mode{1}, t_set, dt*sum(u_h.^2), dt*sum(abs(u_h)));
end

% 4. Kalman return-difference disk & LQG (H=3) breach vs LTR (H=30) recovery
k_pert = 0.52;
r_lqr = roots([1, 3*k_pert - 1]);
r_lqg = roots([1, 4, 9*k_pert - 5]);
r_ltr = roots([1, 31, 90*k_pert - 32]);
fprintf('LQG/LTR k=0.52 maxRe: LQR=%+.4f, LQG(H=3)=%+.6f, LTR(H=30)=%+.6f\n', ...
        max(real(r_lqr)), max(real(r_lqg)), max(real(r_ltr)));
fprintf('LQG/LTR |CS(j100)|: LQG(H=3)=%.4f, LTR(H=30)=%.4f\n', ...
        abs((9/(100i+5)) / (1 + 9/((100i-1)*(100i+5)))), ...
        abs((90/(100i+32)) / (1 + 90/((100i-1)*(100i+32)))));
```
<!-- pdf-exclude-line -->
:::
