<!-- handout-edition: interactive -->
<!-- handout-subtitle: 先让性能指标定出目标位置或相角，再动手选 PD、测速反馈或超前网络，最后跨三域核验并审视右半零点边界 -->

# 3-6 | 零点作用与动态改善实验：从性能目标到校正设计

<!-- step-sync: step-01, step-02, step-03, step-04, step-05 -->

## 一、目标先于工具：统一对象、五任务链与纯比例天花板

3-5 讲清了零点如何掰弯根轨迹、为什么 PD 和测速反馈长得像却不同脾气、超前网络怎样在关键频带补角并锁死高频增益，以及右半平面零点如何拉低带宽上限。可真把一张写着「$M_p\le 20\%$、$t_s(2\%)\le 4\,\text{s}$」或「$\gamma\ge 50^\circ$、$\omega_c\approx 3\,\text{rad/s}$」的工程设计任务书交到手上，第一步究竟看根轨迹图还是 Bode 图？参数是一步算出来还是靠试凑蒙出来？

答案是沿着**目标驱动设计链**前进：先将时域或频域指标翻译成具体目标点/目标角，再据此选择校正结构并反算参数，最后把控制器装回完整系统进行三域核验。为了不靠换对象偷换难度，任务 A 到 D 全部围绕同一个基准对象展开，任务 E 则把右半平面零点正式接入同一对象：

$$
G_p(s)=\frac{4}{s(s+0.8)},\qquad G_{\text{nmp}}(s)=\frac{4(1-0.3s)}{s(s+0.8)}
$$

:::diagram{id="diag-3-6-map" ref="3-6-design-map" title="目标驱动的五任务校正设计总图" caption="先由时域 (Mp, ts) 或频域 (γ, ωc) 确定计算入口与目标区域，再对比五项实战任务与右半零点撤退路径。"}
:::

动手引入校正之前，先证明一条硬事实：**只拧比例增益 $K$ 为什么永远完不成任务 A/B 的时域指标？** 任务 A/B 要求闭环系统同时满足 $M_p\le 20\%$ 与 $t_s(2\%)\le 4\,\text{s}$。按标准主导二阶关系 $M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}$ 与 $t_s(2\%)\approx 4/(\zeta\omega_n)=4/\sigma$ 翻译，指标立刻变为两组几何边界：阻尼比必须达到 $\zeta\ge 0.456$，且主导极点实部必须落在 $\operatorname{Re}(s)\le -1$ 左侧。可检验纯比例闭环特征方程 $s^2+0.8s+4K=0$：一旦跨过分离点成为共轭复根，闭环极点就被死死锁在 $s=-0.4\pm j\sqrt{4K-0.16}$ 这条竖直线上——无论怎么调 $K$，实部永远卡在 $-0.4$，进不去 $\operatorname{Re}(s)\le -1$ 的可行域！即便退一步把比例增益降到刚好踩线满足 $M_p=20.0\%$ 的 $K\approx 0.1924$，调节时间也要拖到 $t_s\approx 9.49\,\text{s}$，远慢于指标要求。想要进入目标可行域，必须用结构校正重塑特征方程。

---

<!-- step-sync: step-06, step-07 -->

## 二、任务 A：时域指标翻译与 PD 根轨迹反推设计

任务 A 要求用前向 PD 控制器 $G_{PD}(s)=K(1+T_d s)=KT_d\left(s+\frac{1}{T_d}\right)$ 让闭环满足 $M_p\le 20\%$、$t_s(2\%)\le 4\,\text{s}$。由于前向 PD 会在闭环传递函数分子留下一颗零点 $s=-1/T_d$ 从而略微垫高阶跃超调，设计点千万别贴着边界 $\zeta=0.456,\,\sigma=1.0$ 选取，而是向可行域内部适度多留裕量：取设计阻尼比 $\zeta_d=0.55$、衰减系数 $\sigma_d=1.10$（于是 $\omega_{n,d}=\sigma_d/\zeta_d=2\,\text{rad/s}$，$\omega_{d,d}=\omega_{n,d}\sqrt{1-\zeta_d^2}\approx 1.6703\,\text{rad/s}$），锁定目标主导极点

$$
s_d=-1.1\pm j1.6703
$$

接下来分两步不靠试凑直接反算参数：第一步用**相角条件**锁定零点位置 $z_c=1/T_d$（零点位于 $s=-z_c$）。算出原对象极点 $0$ 与 $-0.8$ 对上半支目标点 $s_d$ 的矢量角分别为 $\theta_1=\angle s_d\approx 123.37^\circ$、$\theta_2=\angle(s_d+0.8)\approx 100.18^\circ$，于是要求零点补足角度 $\theta_z=\theta_1+\theta_2-180^\circ\approx 43.55^\circ$。由几何正切关系 $\tan\theta_z=\frac{1.6703}{z_c-1.1}$ 解得 $z_c\approx 2.857$，故微分时间常数

$$
T_d=\frac{1}{z_c}=0.35\,\text{s}
$$

第二步把 $T_d=0.35\,\text{s}$ 代回**模值条件**直接求增益：

$$
K=\frac{\left\lvert s_d(s_d+0.8)\right\rvert}{4T_d\left\lvert s_d+\frac{1}{T_d}\right\rvert}=1.00
$$

将 $G_{PD}(s)=1.00(1+0.35s)$ 装回系统，闭环传递函数成为 $T_{PD}(s)=\frac{4(1+0.35s)}{s^2+2.2s+4}$，极点恰落 $s_d=-1.1\pm j1.6703$，完整阶跃验收得到 $M_p\approx 17.68\%$、$t_s(2\%)\approx 3.56\,\text{s}$，双项指标留有充裕裕量地全部达标！

:::diagram{id="diag-3-6-pd" ref="3-6-pd-design" title="任务 A：PD 根轨迹反推 (sd=-1.1±j1.6703) 与阶跃验收" caption="纯比例轨迹实部锁死 -0.4；前向 PD 加入 s=-2.857 零点将分支吸左，阶跃超调由 52.7% 降至 17.68%、ts=3.56 s。"}
:::

可在下方「PD / PID 工程调参实验室」中亲手验证任务 A（讲义实验台显式加载本讲对象 $4/[s(s+0.8)]$ 并从推荐工况起调；内置工程高频微分滤波极点 $T_f=0.05\,\text{s}$，控制律为 $K_p+K_i/s+\frac{K_d s}{0.05s+1}$，保持 $K_i=0$）。对比三组预设：未校正纯比例 {{param|3-6-pd-design-lab|kp=1.0,ki=0.0,kd=0.0|纯比例工况 (kp=1.0, kd=0.0)}}（$M_p\approx 52.7\%, t_s\approx 9.80\,\text{s}, \gamma\approx 22.6^\circ$）、任务 A 工程滤波版本 {{param|3-6-pd-design-lab|kp=1.0,ki=0.0,kd=0.35|任务 A 达标点 (kp=1.0, kd=0.35)}}（由于带 $T_f=0.05\,\text{s}$ 极点，实测 $M_p\approx 18.4\%, t_s\approx 3.35\,\text{s}, \gamma\approx 55.1^\circ$，与理想 PD 仅差微弱滤波效应），以及后文任务 D 的频域邻近参数 {{param|3-6-pd-design-lab|kp=1.8,ki=0.0,kd=0.45|高增益频域对照 (kp=1.8, kd=0.45)}}（$\omega_c\approx 3.06\,\text{rad/s}, \gamma\approx 48.5^\circ, M_p\approx 25.0\%, t_s\approx 2.71\,\text{s}$）。

:::lab{id="3-6-pd-design-lab" scene="compensator_design_lab" controllerKind="pid" plantNum="4" plantDen="1,0.8,0" title="任务 A 与任务 D 实时验证台：带实际高频滤波极点的 PD 设计" caption="固定对象 4/[s(s+0.8)] 并保持 Ki=0：调节比例系数 Kp 与微分系数 Kd 同步观察 Bode 相角裕度与阶跃超调（实验台内置 Tf=0.05 s）" params="kp=1.0, ki=0.0, kd=0.35"}
preset: 未校正纯比例 (kp=1.0, kd=0) | kp=1.0, ki=0.0, kd=0.0 | 欠阻尼剧烈振荡：Mp≈52.7%，ts≈9.80 s，PM≈22.6°
preset: 任务 A 工程滤波版本 (kp=1.0, kd=0.35) | kp=1.0, ki=0.0, kd=0.35 | 带 Tf=0.05 s 实测 Mp≈18.4%，ts≈3.35 s，PM≈55.1°（稳定达标）
preset: 高增益频域邻近对照 (kp=1.8, kd=0.45) | kp=1.8, ki=0.0, kd=0.45 | 交叉频率推至 ωc≈3.06 rad/s，PM≈48.5°，但超调回升至 Mp≈25.0%
:::

---

<!-- step-sync: step-08, step-09 -->

## 三、任务 B：测速反馈的广义根轨迹设计与双案对比

现在换成另一种约束：如果任务要求**在不往前向通道显式增加闭环零点**的前提下满足同级时域指标，就改用局部测速反馈 $U(s)=KE(s)-K_t sY(s)$。写回原对象闭环：

$$
T_v(s)=\frac{4K}{s^2+(0.8+4K_t)s+4K}\quad\Longleftrightarrow\quad 1+\frac{4K}{s(s+0.8+4K_t)}=0
$$

:::diagram{id="diag-3-6-pdrate-struct" ref="3-6-pd-rate-structure" title="前向 PD 与局部测速反馈通道对比（点击折叠内环）" caption="折叠测速内环 Kt=0.35s 后，外环等效变为无有限零点的 Leq(s)=4K/[s(s+2.2)]，因此从源头消除了微分突冲。"}
:::

这一步瞬间把测速反馈转成了一道清晰的广义根轨迹题：**测速反馈系数 $K_t$ 并不直接改变外环增益 $K$，而是等效地把原来的开环极点 $-0.8$ 往左搬到了 $-(0.8+4K_t)$**。既然沿用任务 A 的同一目标极点 $s_d=-1.1\pm j1.6703$（对应特征多项式 $s^2+2.2s+4=0$），只需令一次项系数

$$
0.8+4K_t=2.2\implies K_t=0.35\,\text{s}
$$

再由等效开环 $L_{\text{eq}}(s)=\frac{4K}{s(s+2.2)}$ 配合模值条件求得 $K=\frac{\lvert s_d(s_d+2.2)\rvert}{4}=1.00$。最终闭环传递函数干净得没有半颗有限零点：$T_v(s)=\frac{4}{s^2+2.2s+4}$。因为甩掉了分子零点的前段突冲效应，实测阶跃指标反倒比任务 A 更柔和：$M_p\approx 12.63\%$、$t_s(2\%)\approx 2.92\,\text{s}$，双项更深地扎进可行域安全腹地！

:::diagram{id="diag-3-6-rate" ref="3-6-rate-feedback-design" title="任务 B：测速反馈等效极点配置与双方案阶跃对照" caption="K=1.0 时同样命中 sd=-1.1±j1.6703，甩掉闭环零点后超调降为 12.63%、2% 调节时间缩至 2.92 s。"}
:::

| 时域方案 | 控制器设计抓手 | 闭环零点 | 闭环极点 | 实测超调 $M_p$ | 2% 调节时间 $t_s$ |
| --- | --- | --- | --- | --- | --- |
| 任务 A：前向 PD | 靠零点 $-2.857$ 吸弯轨迹 | 有（$-2.857$） | $-1.1\pm j1.6703$ | $17.68\%$ | $3.56\,\text{s}$ |
| 任务 B：测速反馈 | 靠 $K_t$ 左移等效极点至 $-2.2$ | 无有限零点 | $-1.1\pm j1.6703$ | $12.63\%$ | $2.92\,\text{s}$ |

---

<!-- step-sync: step-10, step-11 -->

## 四、任务 C：频域指标驱动的一级超前校正设计

如果客户或系统辨识工程师拿来的是频域指标任务书——要求补偿后满足相角裕度 $\gamma\ge 50^\circ$ 且开环交叉频率 $\omega_c^\ast\approx 3\,\text{rad/s}$，工具立刻切换到 Bode 图。先量出未校正对象 $G_p(s)=\frac{4}{s(s+0.8)}$ 在目标频率 $\omega=3\,\text{rad/s}$ 处的底牌：

$$
\left\lvert G_p(j3)\right\rvert\approx 0.42944,\qquad \angle G_p(j3)\approx -165.07^\circ
$$

倘若只用纯比例增益 $K_g=1/\lvert G_p(j3)\rvert\approx 2.329$ 把交叉频率硬抬到 $3\,\text{rad/s}$，此时剩余相角裕度只有可怜的 $\gamma_g=180^\circ-165.07^\circ=14.93^\circ$，离 $50^\circ$ 差了整整三十多度！于是放入标准一级超前网络完成精确补角与增益配平（下方推导同时标清教材常用的 $a>1$ 与仿真器常用的 $\alpha=1/a<1$ 两种等价记法）：

:::derivation{id="3-6-lead-freq-deriv" title="任务 C 一级超前校正三步频域解析设计流程"}
step: 第 1 步 · 算出所需最大超前角并定出比例因子 | \psi_m=\gamma_d-\gamma_g+\delta=50^\circ-14.93^\circ+8^\circ=43.07^\circ \implies a=\frac{1+\sin\psi_m}{1-\sin\psi_m}\approx 5.307 | 预留 $\delta=8^\circ$ 防交叉点右移失角；若写成 $\frac{\tau s+1}{\alpha\tau s+1}$ 则 $\alpha=1/a\approx 0.1884$
step: 第 2 步 · 将超前峰中心频率对准目标 $\omega_c^\ast$ | \omega_m=\frac{1}{T\sqrt{a}}=\omega_c^\ast=3 \implies T=\frac{1}{3\sqrt{5.307}}\approx 0.1447\,\text{s} | 零点 $\omega_z=\frac{1}{aT}\approx 1.302\,\text{rad/s}$ 与极点 $\omega_p=\frac{1}{T}\approx 6.911\,\text{rad/s}$ 夹住目标交叉频率（对应 $\tau=aT\approx 0.7679\,\text{s}$）
step: 第 3 步 · 用幅值条件配平串联静态增益 $K_c$ | K_c=\frac{1}{\left\lvert G_p(j\omega_c^\ast)\right\rvert\sqrt{a}}=\frac{1}{0.42944\times\sqrt{5.307}}\approx 1.011 | 因超前网络在几何中心 $\omega_m$ 处幅值恰为 $\sqrt{a}$，除以 $\sqrt{a}$ 即可精确卡住 $\lvert L(j3)\rvert=1$
:::

由此得出任务 C 补偿器 $G_{\text{lead}}(s)=1.011\frac{0.768s+1}{0.145s+1}$（由前述精确解保留三位小数得到）。把解析设计参数代回闭环全量验收：开环交叉频率恰落在 $\omega_c=3.00\,\text{rad/s}$、相角裕度达到 $\gamma=58.0^\circ$，连带转回时域阶跃一看，$M_p\approx 13.34\%$（若代入三位舍入参数则约 $13.37\%$）、$t_s(2\%)\approx 1.92\,\text{s}$，既满足频域规范又交出了比任务 A 更短促干脆的时域响应！

:::diagram{id="diag-3-6-lead" ref="3-6-lead-design" title="任务 C：一级超前网络 Bode 精准补角 (58.0°) 与阶跃回查" caption="预留 8° 余量设计得 Glead=1.011(0.768s+1)/(0.145s+1)，在 ωc=3.00 拿下 PM=58.0°，时域 Mp 仅 13.34%、ts=1.92 s。"}
:::

请在下方超前校正实验台观察 $\tau$ 与 $\alpha$ 如何夹住期望穿越频段（讲义实验台显式加载本讲对象 $4/[s(s+0.8)]$ 并以接近精确解的滑块栅格参数起调；注意实验台采用 $G_c(s)=K\frac{\tau s+1}{\alpha\tau s+1}$ 记法，即 $\tau=aT$）：先点选最贴近任务 C 解答的栅格工况 {{param|3-6-lead-design-lab|gain=1.0,tau=0.75,alpha=0.20|任务 C 推荐工况 (K=1.0, τ=0.75, α=0.20)}}（$\omega_c\approx 2.91\,\text{rad/s}, \gamma\approx 57.2^\circ, M_p\approx 14.2\%, t_s\approx 1.95\,\text{s}$），对比 3-5 讲义旧工况 {{param|3-6-lead-design-lab|gain=1.0,tau=0.30,alpha=0.20|中心偏高对照 (K=1.0, τ=0.30, α=0.20)}}（$\omega_c\approx 2.09\,\text{rad/s}, \gamma\approx 45.9^\circ, M_p\approx 25.7\%$）以及过激高增益 {{param|3-6-lead-design-lab|gain=2.4,tau=0.75,alpha=0.25|增益过大工况 (K=2.4, τ=0.75, α=0.25)}}（交叉点漂向右段，$\omega_c\approx 5.24\,\text{rad/s}$，相角裕度退至 $\gamma\approx 39.9^\circ$、超调回升至 $31.7\%$）。

:::lab{id="3-6-lead-design-lab" scene="compensator_design_lab" controllerKind="lead" plantNum="4" plantDen="1,0.8,0" title="任务 C 频域超前校正实验台：Gc(s) = K(τs+1)/(ατs+1)" caption="调节 K、零点时间常数 τ 与极零比 α，观察把最大超前峰对准 3 rad/s 时 Bode 裕度与时域超调的协同跃升" params="gain=1.0, tau=0.75, alpha=0.20"}
preset: 任务 C 推荐参数 (K=1.0, τ=0.75, α=0.20) | gain=1.0, tau=0.75, alpha=0.20 | 对准期望频段：ωc≈2.91 rad/s，PM≈57.2°，Mp≈14.2%，ts≈1.95 s
preset: 补角中心偏高对照 (K=1.0, τ=0.30, α=0.20) | gain=1.0, tau=0.30, alpha=0.20 | ωc 降为 2.09 rad/s，PM≈45.9°，超调升至 Mp≈25.7%
preset: 增益过大引发裕度回落 (K=2.4, τ=0.75, α=0.25) | gain=2.4, tau=0.75, alpha=0.25 | 穿越频点滑过超前峰右肩（ωc≈5.24 rad/s），PM 跌至 39.9°、Mp≈31.7%
:::

---

<!-- step-sync: step-12, step-13 -->

## 五、任务 D：同频域目标下的 PD 设计与高频代价对照

若仍把目标锁死在 $\omega_c^\ast=3\,\text{rad/s}$、$\gamma_d=50^\circ$，改用理想 PD 控制器 $G_{PD,\omega}(s)=K(1+T_d s)$ 能不能照样凑出来？（注：任务 C 为抵消交叉点滑移预留了 $\delta=8^\circ$，从而做到了 $58.0^\circ$；本节任务 D 直接按净缺口 $\delta=0^\circ$ 精确卡线到 $50.0^\circ$ 来观察极限行为。）因为理想 PD 不引入额外极点，在 $\omega_c^\ast=3$ 处正好需要补角 $\phi_d=50^\circ-14.93^\circ=35.07^\circ$，由相角和幅值方程一气算出

$$
T_d=\frac{\tan 35.07^\circ}{3}\approx 0.2340\,\text{s}\ (z_c\approx 4.274),\qquad K=\frac{1}{\left\lvert G_p(j3)\right\rvert\,\left\lvert 1+j3T_d\right\rvert}\approx 1.906
$$

复算得到 $G_{PD,\omega}(s)=1.906(1+0.234s)$：频域精确命中 $\omega_c=3.00\,\text{rad/s}$、$\gamma=50.0^\circ$。可回头检查时域与高频代价就显出了结构约束——本组参数下阶跃超调达到 $M_p\approx 24.57\%$（比预留了 $8^\circ$ 安全裕量的任务 C 高出 11 个百分点，调节时间 $t_s\approx 2.80\,\text{s}$），而且更本质的差异在于高频端：理想 PD 在高频没有任何极点去限制噪声放大。正因超前网络天然提供有界的高频增益上限，当需要关键频带补角并约束传感器高频噪声时，一级超前是工程上更稳健的实现结构。

:::diagram{id="diag-3-6-pdfreq" ref="3-6-pd-frequency-design" title="任务 D：同交叉频率 (ωc=3) 下理想 PD 与超前的频时代价对照" caption="对照 ωc=3 处的开环高频幅频衰减与单位阶跃超调：超前 (-40 dB/dec, Mp=13.34%) 显著优于理想 PD (-20 dB/dec, Mp=24.57%)。"}
:::

---

<!-- step-sync: step-14, step-15 -->

## 六、任务 E：右半平面零点边界重审、保守样例与全课收束

最后一关把对象换成带右半零点 $z_0=1/0.3\approx 3.333$（位于 $s=+3.333$）的非最小相位系统 $G_{\text{nmp}}(s)=\frac{4(1-0.3s)}{s(s+0.8)}$。若还机械套用任务 C/D 那套「先把 $\omega_c$ 推到 $3\,\text{rad/s}$」的指标，只算出幅值 $K=1/\lvert G_{\text{nmp}}(j3)\rvert\approx 1.731$，结果相角裕度已跌成**负的 $\gamma\approx -27.06^\circ$**，系统直接发散失稳！原因很明白：右半平面零点本身带来额外相位滞后，工程上常用 $z_0/2$ 到 $z_0/3$ 一类的保守上限来压低带宽；本讲统一采取更稳妥的 $z_0/3$ 设计基准，即期望 $\omega_c\lesssim 3.333/3\approx 1.11\,\text{rad/s}$。

把目标撤回安全区后，我们对比两组按 $\omega_c^\ast=1.0\,\text{rad/s}$（原相角裕度 $\gamma_{g1}=21.96^\circ$）设计的频域方案（理想 PD、一级超前），以及一组刻意选得更保守、交叉频率仅 $0.492\,\text{rad/s}$ 的测速反馈参数：

| 非最小相位保守样例 | 控制器参数与实际交叉频率 | 相角裕度 $\gamma$ | 阶跃逆响应极值 $y_{\min}$ | 超调 $M_p$ | 2% 调节时间 $t_s$ |
| --- | --- | --- | --- | --- | --- |
| 理想 PD | $0.271(1+0.533s)$（$\omega_c=1.00\,\text{rad/s}$） | $50.0^\circ$ | $-0.209$（$0^+$ 跳变） | $16.52\%$ | $6.30\,\text{s}$ |
| 一级超前（$\delta=8^\circ$） | $0.156\frac{1.964s+1}{0.509s+1}$（$\omega_c=1.00\,\text{rad/s}$） | $58.0^\circ$ | $-0.081$ | $6.96\%$ | $5.86\,\text{s}$ |
| 测速反馈（低带宽参数组） | $K=0.20,\,K_t=0.20$（$\omega_c=0.492\,\text{rad/s}$） | $68.4^\circ$ | $-0.035$ | $0.38\%$ | $4.55\,\text{s}$ |

仔细留意表格第一行与第三行的差别：在相对阶仅为 1 的 $G_{\text{nmp}}$ 前直串无滤波极点的理想 PD 时，闭环成为分子分母同次的真有理函数，$s^2$ 项系数比 $-1.2KT_d/(1-1.2KT_d)$ 直接决定了 $t=0^+$ 瞬间就发生向负方向跳变的直接馈通 $y(0^+)=-0.209$（也再次印证工程上必须配带极点的物理可实现超前或滤波微分）；同在 $\omega_c=1.00\,\text{rad/s}$ 下，一级超前把逆响应深度削减到 $-0.081$；而第三行测速反馈凭借较低的外环交叉频率（$0.492\,\text{rad/s}$）且不增前向零点，在当前低带宽参数下把反向凹陷进一步压在了 $-0.035$（几乎无超调）。因此遇非最小相位系统选型思路很清澈：**先降带宽，追求不激化高频与前向突冲时可用较低带宽测速反馈，需要在既定安全频带精准补角并挡住高频噪声优先选超前。**

:::diagram{id="diag-3-6-rhp" ref="3-6-rhp-boundary" title="任务 E：右半零点 z0=3.333 失稳红线与三装置保守方案对比" caption="强冲 ωc=3 致相角跌为 -27.06° 发散；下调带宽至安全区后对比无滤波 PD (0+ 负跳 -0.209)、一级超前 (-0.081) 与低带宽测速 (-0.035)。"}
:::

:::quickcheck{id="3-6-qc-pure-gain" step="step-15" title="纯比例天花板与 PD / 测速反馈抓手识别"}
prompt: 面对基准对象 $G_p(s)=\frac{4}{s(s+0.8)}$ 与时域目标 $M_p\le 20\%$、$t_s(2\%)\le 4\,\text{s}$，为什么单独调整比例增益 $K$ 永远无法达标，而任务 A 的 PD 与任务 B 的测速反馈都能达标？
option: A | 因为纯比例控制下闭环共轭复极点的实部永远锁定在 $-0.4$，无法跨越指标所要求的 $\operatorname{Re}(s)\le -1$ 边界；PD 通过引入前向零点将根轨迹向左拉弯，测速反馈则利用 $K_t$ 把等效开环极点向左搬移
option: B | 因为纯比例无法改变系统的开环直流增益
option: C | 因为测速反馈引入了一个比 PD 更靠近虚轴的前向闭环零点
option: D | 因为纯比例在任何 $K>0$ 下都会立刻进入右半平面失稳
answer: A
explanation: 特征方程 $s^2+0.8s+4K=0$ 在复根区实部恒定为 $-0.4$（故 $t_s$ 停在 $9\sim 10\,\text{s}$ 量级且正增益全稳定）；PD 与测速反馈虽然都能把极点实部推到 $-1.1$（达标可行域内部），但抓手迥异——前者靠前向零点重塑轨迹，后者靠内环速度反馈直接改写等效开环极点而不增闭环零点。
:::

:::quickcheck{id="3-6-qc-nmp-choice" step="step-15" title="非最小相位对象结构选型与边界重审"}
prompt: 当对象意外带有一颗右半平面零点 $s=+3.333$ 时，下列工程决策链哪一项最合理？
option: A | 先用高增益 PD 把交叉频率推到 $5\,\text{rad/s}$ 以上，再指望高频能量抵消逆响应
option: B | 先下调目标交叉频率到明显低于右半零点的安全区间（如 $\omega_c \lesssim 1.1\,\text{rad/s}$）；若优先抑制逆响应与超调则考虑测速反馈，若需要频域补角同时约束高频则优先选一级超前网络
option: C | 右半零点只影响稳态误差，对相角裕度和带宽没有任何制约
option: D | 把右半零点替换为同等频率的高频放大滤波器即可将其直接抵消
answer: B
explanation: 右半平面零点禁止用控制器在右半平面同位置配置不稳定极点去强行对消（隐藏的不稳定极零对消会导致系统内部模态发散），且在交叉频率接近零点处造成巨大额外相位滞后与剧烈逆响应。必须首先下调目标带宽，再按侧重点选用较低带宽的测速反馈或带高频滚降极点的一级超前。
:::

:::deepdive{id="dd-3-6-matlab-all" title="MATLAB/Octave 任务 A 到 E 既定参数闭环步响应与频域指标复核脚本" summary="展开验算五项任务选定参数下的 Mp、ts(2%)、wc、PM、E 在 ω=3 失稳边界及保守逆响应深度（兼容 Octave）"}
```matlab
if exist('OCTAVE_VERSION', 'builtin')
    pkg load control
end

s = tf('s');
Gp = 4 / (s * (s + 0.8));

% 1. 任务 A (PD) 与任务 B (测速反馈)
T_A = feedback(1.0 * (1 + 0.35*s) * Gp, 1);
T_B = 4 / (s^2 + 2.2*s + 4);

% 2. 任务 C (超前) 与任务 D (频域 PD)
L_C = 1.0109 * ((0.7679*s + 1) / (0.1447*s + 1)) * Gp;
L_D = 1.9059 * (1 + 0.2340*s) * Gp;
T_C = feedback(L_C, 1);
T_D = feedback(L_D, 1);

Ts = {T_A, T_B, T_C, T_D};
names = {'任务A(PD时域)', '任务B(测速)', '任务C(超前)', '任务D(PD频域)'};
t_vec = 0:0.002:10;
for i = 1:4
    [y, t] = step(Ts{i}, t_vec);
    mp = max(0, (max(y) - 1) * 100);
    lo = find(abs(y - 1) > 0.02, 1, 'last');
    ts = t(min(lo + 1, length(t)));
    fprintf('%-14s | Mp=%.2f%% | ts(2%%)=%.2fs\n', names{i}, mp, ts);
end

% 3. 任务 C 与 D 频域验证 (safe freqresp 寻交叉)
w_grid = logspace(-1, 2, 3000);
for pair = {{'任务C', L_C}, {'任务D', L_D}}
    item = pair{1};
    H = squeeze(freqresp(item{2}, w_grid));
    mag = abs(H); ph = unwrap(angle(H)) * 180 / pi;
    ci = find(mag(1:end-1) >= 1 & mag(2:end) < 1, 1, 'first');
    frac = (1 - mag(ci)) / (mag(ci+1) - mag(ci));
    wc = w_grid(ci) + frac * (w_grid(ci+1) - w_grid(ci));
    PM = 180 + ph(ci) + frac * (ph(ci+1) - ph(ci));
    fprintf('%s 频域 | wc=%.3f rad/s | PM=%.2f deg\n', item{1}, wc, PM);
end

% 4. 任务 E 非最小相位对象在 w=3 失稳校验与三种保守参数复核
Gnmp = 4 * (1 - 0.3*s) / (s * (s + 0.8));
K_fail = 1 / abs(squeeze(freqresp(Gnmp, 3.0)));
ph_fail = mod(angle(squeeze(freqresp(Gnmp, 3.0))) * 180 / pi, 360) - 360;
PM_fail = 180 + ph_fail;
fprintf('E-强推w=3 | K=%.3f | PM=%.2f deg (失稳)\n', K_fail, PM_fail);
T_E_pd   = feedback(0.2707 * (1 + 0.5326*s) * Gnmp, 1);
T_E_rate = 4 * 0.2 * (1 - 0.3*s) / (s*(s+0.8) + 4*(0.2*s + 0.2)*(1 - 0.3*s));
T_E_lead = feedback(0.1561 * ((1.9643*s + 1)/(0.5091*s + 1)) * Gnmp, 1);
for pair = {{'E-PD', T_E_pd}, {'E-测速', T_E_rate}, {'E-超前', T_E_lead}}
    item = pair{1};
    [y, t] = step(item{2}, 0:0.002:20);
    lo = find(abs(y - 1) > 0.02, 1, 'last');
    fprintf('%-8s | ymin=%.3f | Mp=%.2f%% | ts=%.2fs\n', ...
        item{1}, min(y), max(0, (max(y)-1)*100), t(min(lo+1, length(t))));
end
```
:::

### 分层练习（独立思考后对照解答）

1. **习题 1（基础 · 时域目标翻译及 PD 与测速双方案设计）**：已知被控对象 $G_p(s)=\frac{9}{s(s+1)}$，要求闭环主导极点配置在可行域内部 $s_d=-2\pm j2\sqrt{3}$（$\omega_{n,d}=4\,\text{rad/s},\,\zeta_d=0.5$）。（1）说明为什么纯比例控制永远无法到达该实部位置；（2）分别用相角/模值条件设计前向 PD $G_{PD}(s)=K(1+T_d s)$（$K,T_d$）与局部测速反馈 $U(s)=KE(s)-K_t sY(s)$（$K,K_t$）；（3）比较两者实测阶跃差异：PD 为 $M_p\approx 23.4\%, t_p\approx 0.675\,\text{s}, t_s\approx 1.89\,\text{s}$，而测速反馈为 $M_p\approx 16.3\%, t_p\approx 0.907\,\text{s}, t_s\approx 2.02\,\text{s}$。
2. **习题 2（进阶 · 频域规范串联一级超前完整设计）**：已知对象 $G_p(s)=\frac{5}{s(s+1)}$，要求采用标准一级超前 $G_{\text{lead}}(s)=K_c\frac{aTs+1}{Ts+1}\ (a>1)$ 实现期望交叉频率 $\omega_c^\ast=4\,\text{rad/s}$ 且相角裕度 $\gamma\ge 50^\circ$（预留裕量 $\delta=6^\circ$，按 $56^\circ$ 设计）。（1）计算原对象在 $\omega=4\,\text{rad/s}$ 的幅值与未补角裕度 $\gamma_g$；（2）依次求出 $a$（以及对应 $\alpha=1/a$）、$T$、补偿器零极点转折频率 $\omega_z, \omega_p$ 与增益 $K_c$；（3）给出完整传函，验证在此参数下系统实测 $\omega_c=4.00\,\text{rad/s},\,\gamma=56.0^\circ$，阶跃 $M_p\approx 15.6\%,\,t_s(2\%)\approx 1.44\,\text{s}$。
3. **习题 3（挑战 · 右半平面零点带宽撤退与保守超前重设计）**：面对非最小相位对象 $G_{\text{nmp}}(s)=\frac{2(1-0.25s)}{s(s+1)}$（右半零点 $s=+4$）。（1）检验若盲目沿用原激进目标 $\omega_c=4\,\text{rad/s}$，单靠比例增益拉升交叉频率后的相角裕度 $\gamma$（验证已跌破 $0^\circ$ 失稳）；（2）将目标安全撤退至 $\omega_c^\ast=1.2\,\text{rad/s}\lesssim z/3$，要求相角裕度 $\gamma\ge 55^\circ$（取 $\delta=5^\circ$ 按 $60^\circ$ 设计一级超前 $K_c\frac{aTs+1}{Ts+1}$），逐步求得 $a, T, K_c$；（3）说明保守校正后系统如何实现 $\gamma=60.0^\circ$、仅 $M_p\approx 4.81\%$ 与轻度逆响应 $y_{\min}\approx -0.0826$。

:::deepdive{id="dd-3-6-exercises" title="核对全部习题参考解答" summary="展开查看习题 1–3 的全步骤解析推导与验证数值"}
1. **习题 1**：（1）纯比例下特征方程 $s^2+s+9K=0$，一旦入复平面实部恒锁在 $-0.5$，永不达 $\operatorname{Re}(s)=-2$。（2）目标特征多项式 $(s+2)^2+12=s^2+4s+16=0$。对 PD：闭环多项式 $s^2+(1+9KT_d)s+9K=0 \implies 9K=16 \Rightarrow K=\frac{16}{9}\approx 1.778$，且 $1+16T_d=4 \implies T_d=\frac{3}{16}=0.1875\,\text{s}$（前向零点 $s=-16/3\approx -5.333$；用相角条件在 $s_d$ 同样算得 $\theta_z=120^\circ+106.10^\circ-180^\circ=46.10^\circ \Rightarrow z_c=2+2\sqrt{3}/\tan 46.10^\circ=5.333$）。对测速反馈：等效特征多项式 $s^2+(1+9K_t)s+9K=0 \implies K=\frac{16}{9}\approx 1.778$，$K_t=\frac{3}{9}=\frac{1}{3}\approx 0.3333\,\text{s}$。（3）测速反馈闭环无零点，恰好兑现 $\zeta=0.5$ 的理论 $16.3\%$ 超调；PD 在分子中带入 $(1+0.1875s)$ 推动前段更快达峰但将超调垫高到 $23.4\%$。
2. **习题 2**：（1）$G_p(j4)=\frac{5}{j4(1+j4)}$，算得 $\lvert G_p(j4)\rvert=\frac{5}{4\sqrt{17}}\approx 0.30317$，相角 $-90^\circ-\arctan 4\approx -165.96^\circ$，故 $\gamma_g=180^\circ-165.96^\circ=14.04^\circ$。（2）需补最大超前角 $\psi_m=50^\circ-14.04^\circ+6^\circ=41.96^\circ$，于是 $a=\frac{1+\sin 41.96^\circ}{1-\sin 41.96^\circ}\approx 5.036$（即 $\alpha=1/a\approx 0.1986$）；对准 $\omega_m=\omega_c^\ast=4$ 得 $T=\frac{1}{4\sqrt{5.036}}\approx 0.1114\,\text{s}$，零点 $\omega_z=\frac{1}{aT}\approx 1.782\,\text{rad/s}$、极点 $\omega_p=\frac{1}{T}\approx 8.977\,\text{rad/s}$；由幅值配平 $K_c=\frac{1}{0.30317\sqrt{5.036}}\approx 1.470$。（3）最终控制器 $G_{\text{lead}}(s)=1.470\frac{0.561s+1}{0.111s+1}$，复算精确穿过 $\omega_c=4.00\,\text{rad/s}$ 且 $\gamma=56.0^\circ$，闭环阶跃 $M_p\approx 15.6\%$、$t_s\approx 1.44\,\text{s}$。
3. **习题 3**：（1）在 $\omega=4$ 处，$G_{\text{nmp}}(j4)=\frac{2(1-j)}{j4(1+j4)}$，分子再滞后 $45^\circ$、总相角 $-90^\circ-75.96^\circ-45^\circ=-210.96^\circ$（需 $K=1/\lvert G_{\text{nmp}}(j4)\rvert\approx 5.831$），此时 $\gamma=180^\circ-210.96^\circ=-30.96^\circ<0$，闭环彻底失稳。（2）下调目标至 $\omega_c^\ast=1.2\,\text{rad/s}$：算得 $\lvert G_{\text{nmp}}(j1.2)\rvert=\frac{2\sqrt{1+0.3^2}}{1.2\sqrt{1+1.2^2}}\approx 1.1140$，相角 $-90^\circ-\arctan 1.2-\arctan 0.3\approx -156.89^\circ$（$\gamma_g=23.11^\circ$）。取目标 $55^\circ+5^\circ=60^\circ$，需补角 $\psi_m=60^\circ-23.11^\circ=36.89^\circ \implies a=\frac{1+\sin 36.89^\circ}{1-\sin 36.89^\circ}\approx 4.004$；$T=\frac{1}{1.2\sqrt{4.004}}\approx 0.4165\,\text{s}$；$K_c=\frac{1}{1.1140\sqrt{4.004}}\approx 0.4486$。（3）代入 $G_{\text{lead}}(s)=0.4486\frac{1.668s+1}{0.416s+1}$ 后精确命中 $\omega_c=1.20\,\text{rad/s}$ 与 $\gamma=60.0^\circ$，逆响应限制在 $y_{\min}\approx -0.0826$，超调仅 $4.81\%$，$t_s(2\%)\approx 5.01\,\text{s}$。
:::

:::diagram{id="diag-3-6-overview" ref="3-6-interactive-overview" title="单元 3-6 全景知识总览：目标先于工具的五任务设计链" caption="点击卡片直达对应小节：贯穿时域反推、测速广义配置、频域超前与 PD 代价对比及右半平面零点边界重审。"}
:::

:::symbols{title="本讲核心符号与物理量速查"}
$s_d$ | 时域指标约束下选定的闭环主导极点目标位置 | $\text{s}^{-1}$
$\zeta_d$ | 设计点选用的闭环目标阻尼比 | —
$\sigma_d$ | 设计主导极点衰减系数（实部绝对值 $\zeta_d\omega_{n,d}$） | $\text{s}^{-1}$
$\omega_c^\ast$ | 频域设计中指定的期望开环 $0\,\text{dB}$ 交叉频率 | $\text{rad/s}$
$\delta,\,\psi_m$ | 超前设计预留的相角安全余量与最大所需超前补角 | $^\circ$
$a$ | 一级超前网络极零频率比（$a=\omega_p/\omega_z=1/\alpha>1$） | —
$T$ | 超前分母转折时间常数（对应极点 $\omega_p=1/T$） | $\text{s}$
$K_c$ | 串联超前校正器静态前向增益系数 | —
$y_{\min}$ | 非最小相位系统阶跃响应初始反向偏移极值 | —
:::

**带着问题走进下一讲**：到此为止，3-5 与 3-6 共同走完了「用零点、微分和超前改善**动态品质**」的完整篇章：阻尼提上去、超调降下来、交叉频带精准补角、非最小相位边界看清底线。可有一桩紧迫的问题始终还没正面处理——**如果控制器的动态摆平得很好看，但稳态时输出死活追不上设定值（存在去不掉的稳态位置误差或等速斜坡滞后），零点与纯超前网络往往无能为力！** 这时候该请谁登场？下一讲（**3-7｜型别、积分环节与稳态改善**）将正式把主线切入**极点积分与滞后校正**，看看稳态精度是怎样靠增加开环积分型别一步步拉满的！
