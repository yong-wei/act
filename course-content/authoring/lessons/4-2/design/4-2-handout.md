<!-- handout-edition: interactive -->
<!-- handout-subtitle: 控制器选型决策树、频域/Z-N/SIMC 解析整定与客船同台实测对比 -->

<!-- step-sync: step-01, step-02, step-03, step-04, step-05, step-06 -->

# 4-2 | 控制器选型与单结构整定——让频域证据开口挑出第一张处方

## 一、控制器名称本身没有价值，频域分工与代价才有

拿着 4-1 写完的客船任务表达卡——硬约束卡死 $M_p\le 15\%$ 与 $t_s(2\%)\le 45\,\text{s}$——走到工程选型桌前，P、PI、PD、PID、超前、滞后、超前-滞后与前馈整整八类单结构控制器一字排开。**决定挑谁的从不是「越复杂越高级」，而是你手头的矛盾到底落在了哪一段频率上**：

| 核心频域体检量 | 它回答的问题 | 主要瓶颈对应候选结构 | 连带必须防范的代价 |
| --- | --- | --- | --- |
| 低频增益与型别 | 静差与缓变外扰压得住吗 | PI 控制器或纯滞后网络 | 相角滞后导致超调增大、调节拖慢 |
| 截止频率 $\omega_c$ | 主环路响应速度与带宽大致多快 | 比例调整或超前抬高交叉频率 | $\omega_c$ 右移挤压裕度、放大噪声与控制峰值 |
| 相角裕度 $\gamma$ | 阻尼是否充裕、离振荡边界有多远 | PD（加滤波）、测速反馈或超前网络 | 中高频放大倍数抬高、微分冲击与噪声毛刺 |
| 高频幅值滚降 | 传感噪声与未建模弹性模态会被放大多少 | 控制量限幅、微分滤波 $N$ 或降低带宽 | $N$ 过小（滤波极点过近截止频率）会额外带来中频相位滞后；$N$ 过大则放行高频噪声 |

:::diagram{id="4-2-controller-frequency-characteristics-diag" ref="4-2-controller-frequency-characteristics" caption="六类典型反馈校正结构自身的频域幅相指纹对照（PI/滞后改低频、PD/超前补中频、双段组合协同）"}
:::

拿上面这张频域指纹对照下面的 **结构选型决策树**，四条路径立刻分明：
1. **稳态误差大但动态已经平顺**：要严格零静差请上 PI；若允许有限残差且盼尽量少动原有中频骨架，选纯滞后更温和。
2. **超调猛、相角裕度吃紧、稳态尚可**：优先投入带滤波 PD、测速反馈或超前网络在中频正相角补角。
3. **低频精度与中频动态双双不达标**：PID 或超前-滞后才有出场的必要。
4. **已知给定斜率或可测外扰**：把参考/扰动前馈作为开环旁路提前抵消，但主环路仍需反馈兜底鲁棒性与未测扰动。

:::diagram{id="4-2-controller-selection-decision-tree-diag" ref="4-2-controller-selection-decision-tree" caption="从任务卡主要矛盾走向单结构候选的选型决策树（按频段与通道分流）"}
:::

---

<!-- step-sync: step-07, step-08, step-09, step-10 -->

## 二、四套经典解析整定流水线（拿到数据即可手算初值）

选准结构之后，第一步不再是盲拧旋钮，而是按规范套出第一组可验证的初始参数。

:::derivation{id="4-2-analytic-tuning-deriv" title="频域 PI、超前、滞后与 SIMC-PI 四套核心整定公式汇总"}
step: 第 1 步 · 频域 PI（先保零点远离 $\omega_c$ 再解幅值） | T_i=\frac{1}{\omega_z}\ (\omega_z=\frac{\omega_c}{5}\sim\frac{\omega_c}{10}),\quad K_p=\frac{1}{\lvert G(j\omega_c)\rvert\sqrt{1+1/(\omega_c T_i)^2}} | 零点下潜足够深则中频相角损耗很小，再微调 $\omega_c$ 守住裕度
step: 第 2 步 · 频域一级超前（最大超前角正对目标 $\omega_c$） | \alpha=\frac{1-\sin\phi_{\max}}{1+\sin\phi_{\max}},\quad T=\frac{1}{\omega_c\sqrt{\alpha}},\quad K_c=\frac{\sqrt{\alpha}}{\lvert G(j\omega_c)\rvert} | 取 $\phi_{\max}=-180^\circ+PM^\star-\angle G(j\omega_c)+(5^\circ\sim 12^\circ)$ 留出增益右移余量
step: 第 3 步 · 一级滞后与前馈通道（保中频改低频或加旁路） | \beta\approx\frac{e_{ss}}{e_{ss}^\star}\ (K_{\mathrm{pos},0}\gg 1),\quad T=\frac{10}{\omega_c};\qquad F_d(s)=-\frac{G_d(s)}{G(s)},\ F_r(s)\approx G^{-1}(s) | 滞后 $C_{\text{lag}}(s)=\beta\frac{Ts+1}{\beta Ts+1}$ 零点取在 $\omega_c/10$；对 0 型对象精确倍数须由 $1/(1+\beta K_{\mathrm{pos},0})=e_{ss}^\star$ 反解；前馈先取 $50\%\sim 80\%$ 并加低通
step: 第 4 步 · FOPDT 过程 SIMC-PI 与 Z-N 临界比例法 | K_p=\frac{\tau}{K(\lambda+L)},\ T_i=\min\{\tau,\,4(\lambda+L)\};\qquad K_p=0.6K_u,\ T_i=\frac{P_u}{2},\ T_d=\frac{P_u}{8} | 含纯滞后 $K e^{-Ls}/(\tau s+1)$ 可调单参数 $\lambda$ 换取快慢与鲁棒性；Z-N 法通常偏激，常需把 $K_p$ 降至 $70\%\sim 85\%$
:::

实际接入微分或超前环节时，理想微分项 $K_p T_d s$ 必须串联高极点变为 $K_p\frac{T_d s}{1+(T_d/N)s}$（滤波系数通常取 $N=5\sim 20$），消除无穷大高频噪声放大；需注意阶跃瞬间微分支路仍会给出有限初始峰值 $K_p N$，大跃变指令常须配合给定滤波或输出微分进一步削峰。

---

<!-- step-sync: step-11, step-12, step-13, step-14, step-15 -->

## 三、五类单结构整定实战例题与交互验证

1. **例题 4-2-1（频域 PI 整定）**：一阶惯性对象 $G_1(s)=\frac{1}{s+1}$，定 $\omega_c=1.0\,\text{rad/s}$、零点 $\omega_z=0.25\,\text{rad/s} \implies T_i=4\,\text{s}$。由 $\lvert G_1(j1)\rvert=0.707$ 与 $\lvert 1+1/(j4)\rvert=1.031$ 得 $K_p=1.372,\,K_i=0.343$；实测精确 $\omega_c=1.00\,\text{rad/s},\,\gamma=121.0^\circ,\,M_p=0\%$，彻底消去阶跃静差。

:::diagram{id="4-2-example-1-pi-quad-diag" ref="4-2-example-1-pi-quad" caption="例题 4-2-1 频域 PI 校正消除阶跃稳态误差的相频与阶跃对照"}
:::

2. **例题 4-2-2（频域超前整定）**：积分二阶对象 $G_2(s)=\frac{1.183}{s(1.072s+1)}$ 在 $\omega_c=2\,\text{rad/s}$ 处测得 $\lvert G_2(j2)\rvert=0.2500,\,\angle G_2(j2)=-154.99^\circ$。要求 $PM^\star=55^\circ$ 并预加 $8^\circ$ 裕量：$\phi_{\max}=38^\circ \implies \alpha=0.238,\,T=1.025\,\text{s},\,K_c=1.95$，即 $C_{\text{lead}}(s)=1.95\frac{1.025s+1}{0.244s+1}$；实测 $\omega_c=2.00\,\text{rad/s},\,\gamma=63.0^\circ,\,M_p=6.53\%,\,t_s=2.10\,\text{s}$。

:::diagram{id="4-2-example-2-lead-quad-diag" ref="4-2-example-2-lead-quad" caption="例题 4-2-2 频域超前校正拓宽中频并显著抬升相角裕度（γ 47.1°→63.0°, Mp 21.1%→6.53%）"}
:::

在下方「超前参数中频补角实验台」直观验证 $\alpha$ 与增益对中频的塑形机制（采用标准演示对象 $1/[s(1.2s+1)]$ 并对照课堂超前演示工作点，与上面例题 4-2-2 对象尺度各自独立）：对比低增益平稳态 {{param|4-2-lead-tuning-lab|gain=1.0, tau=0.60, alpha=0.25|低增益温和点 (K=1.0, α=0.25)}}（$\omega_c=0.80\,\text{rad/s}, \gamma=65.0^\circ, M_p=6.88\%$）、课堂超前推荐点 {{param|4-2-lead-tuning-lab|gain=2.8, tau=0.60, alpha=0.25|课堂超前推荐 (K=2.8, α=0.25)}}（$\omega_c=1.70\,\text{rad/s}, \gamma=57.4^\circ, M_p=13.95\%, t_s=3.11\,\text{s}$）与强迫退化极零比的失相位反例 {{param|4-2-lead-tuning-lab|gain=2.8, tau=0.60, alpha=0.80|失去超前补角 (K=2.8, α=0.80)}}（$\gamma$ 跌落至 $35.4^\circ$、超调猛涨至 $35.17\%$、$t_s$ 拖慢至 $6.80\,\text{s}$）。

:::lab{id="4-2-lead-tuning-lab" scene="compensator_design_lab" controllerKind="lead" plantNum="1" plantDen="1.2,1,0" title="超前校正中频相位与增益协同整定台（演示对象 1/[s(1.2s+1)]）" caption="对齐课堂超前演练默认参数：调节 K、τ 与 α，体会高增益提速必须配合足够小的极零比 α 才不损坏相角裕度" params="gain=2.8, tau=0.60, alpha=0.25"}
preset: 保守低增益点 (K=1.0, α=0.25) | gain=1.0, tau=0.60, alpha=0.25 | ωc≈0.80 rad/s，PM≈65.0°，Mp≈6.88%，ts≈5.89 s
preset: 课堂默认推荐整定 (K=2.8, α=0.25) | gain=2.8, tau=0.60, alpha=0.25 | ωc≈1.70 rad/s 且保持 PM≈57.4°，Mp≈13.95%，ts≈3.11 s
preset: 极零比过近失裕度 (K=2.8, α=0.80) | gain=2.8, tau=0.60, alpha=0.80 | 相角补充不足导致 PM 降至 35.4°，Mp 跃升至 35.17%，ts≈6.80 s
:::

3. **例题 4-2-3（0 型对象滞后整定）**：一阶 0 型对象 $G_3(s)=\frac{9}{s+1}$，单位反馈下静态位置误差系数 $K_{\mathrm{pos},0}=9 \implies e_{ss,\text{step}}=1/(1+9)=0.10$；注意未校正开环的 $0\,\text{dB}$ 实际截止频率在 **$\omega_c=\sqrt{9^2-1}\approx 8.944\,\text{rad/s}$**（并非转折极点频率 $1\,\text{rad/s}$，实测 $\gamma=96.38^\circ$）。若按 $\beta=0.10/0.04=2.5$ 估算并取低频零点 $\omega_z=0.1\,\text{rad/s}\ll\omega_c$（$T=10\,\text{s},\,\omega_p=0.04\,\text{rad/s}$），得到 $C_{\text{lag}}(s)=2.5\frac{10s+1}{25s+1}$：校正后 $K_{\mathrm{pos}}=22.5 \implies e_{ss,\text{step}}=1/23.5\approx 0.0426$（按精确关系 $1/(1+\beta K_{\mathrm{pos},0})\le 0.04$ 需取 $\beta\ge 24/9\approx 2.67$），同时 $\omega_c\approx 8.945\,\text{rad/s},\,\gamma\approx 95.99^\circ$ 几乎丝毫未损。

:::diagram{id="4-2-example-3-lag-quad-diag" ref="4-2-example-3-lag-quad" caption="例题 4-2-3 一级滞后网络保留高频穿越位置 8.94 rad/s 并压低 0 型静差"}
:::

4. **例题 4-2-4（Ziegler-Nichols 临界比例整定）**：三阶对象 $G_4(s)=\frac{1}{s(s+1.221)(s+2.021)}$ 关掉积分和微分纯比例推高，实测在 $K_u=8.00,\,\omega_g\approx 1.571\,\text{rad/s}$ 出现临界等幅振荡（$P_u=2\pi/\omega_g\approx 4.00\,\text{s}$）。直接查表得 $K_p=0.6K_u=4.8,\,T_i=2\,\text{s},\,T_d=0.5\,\text{s}$（即 $K_i=K_d=2.4$，在 $s=-1$ 处形成二重零点 $(s+1)^2$ 提供强中频正相位超前）。Z-N 参数典型特点是**响应急进、超调较大**（理想 PID 复算 $\gamma=25.2^\circ,\,M_p=59.18\%,\,t_s=11.56\,\text{s}$），工业现场通常在起步后将 $K_p$ 下调至 $70\%\sim 85\%$ 或加大 $T_i$ 做平顺收口。

:::diagram{id="4-2-example-4-zn-quad-diag" ref="4-2-example-4-zn-quad" caption="例题 4-2-4 Z-N 临界比例整定前后的闭环根轨迹与 59.2% 高超调阶跃特征对照"}
:::

5. **例题 4-2-5（扰动前馈）**：被控对象 $G(s)=\frac{1}{s+1}$ 配单位反馈 $C=1$，可测外扰通道 $G_d(s)=\frac{0.4}{s+1}$。理想全抵消 $F_d^\ast=-G_d/G=-0.4$，工程试凑保守先取 $80\%$ 即 $F_d=-0.32$，单位阶跃扰动下的单调稳态输出峰值由无前馈时的 $0.200$ 顺势压低 $80\%$ 至 $0.040$，在模型稍有偏差时也能避免过度反向补偿。

:::diagram{id="4-2-example-5-feedforward-diag" ref="4-2-example-5-feedforward" caption="例题 4-2-5 扰动前馈加入后对可测外扰峰值的 80% 抑制实证 (0.200 → 0.040)"}
:::

在下方「PID 整定与增益回撤演练台」（基于标准演示对象 $1/[s(1.2s+1)]$ 与实际滤波 $T_f=0.05\,\text{s}$）对比：纯 PI 因缺阻尼导致严重过冲 {{param|4-2-zn-pid-lab|kp=1.8, ki=0.50, kd=0.00|缺阻尼 PI 剧烈过冲 (kp=1.8, ki=0.5)}}（$\gamma=22.8^\circ,\,M_p=59.9\%,\,t_s\approx 14.74\,\text{s}$ 已超出默认 $12\,\text{s}$ 视窗右端）、课堂 Z-N 风格强 PID 点 {{param|4-2-zn-pid-lab|kp=3.2, ki=0.60, kd=1.00|默认较激进 PID (kp=3.2, ki=0.6, kd=1.0)}}（$\gamma=47.6^\circ,\,M_p=27.7\%,\,t_s=6.94\,\text{s}$），与按工程口诀回调比例/积分增益后的平顺版 {{param|4-2-zn-pid-lab|kp=2.4, ki=0.40, kd=1.00|降增益平顺化 (kp=2.4, ki=0.4, kd=1.0)}}（$\gamma$ 升至 $54.7^\circ$、超调降至 $21.9\%$、$t_s\approx 7.96\,\text{s}$）。

:::lab{id="4-2-zn-pid-lab" scene="compensator_design_lab" controllerKind="pid" plantNum="1" plantDen="1.2,1,0" title="Z-N 初整定后增益平顺化修正演练台（演示对象 1/[s(1.2s+1)]）" caption="对齐课堂 PID 演练参数：观察纯 PI 过冲剧烈后补入微分拉稳、以及回调 Kp 与 Ki 进一步放大相角裕度的常规工程修正手法" params="kp=3.2, ki=0.60, kd=1.00"}
preset: 缺阻尼纯 PI 对照 (kp=1.8, ki=0.50) | kp=1.8, ki=0.50, kd=0.00 | PM≈22.8°，Mp≈59.9%，ts≈14.74 s（已越出默认 12 s 视窗右端）
preset: 默认较激进 PID (kp=3.2, ki=0.60, kd=1.00) | kp=3.2, ki=0.60, kd=1.00 | ωc≈1.62 rad/s，PM≈47.6°，Mp≈27.7%，ts≈6.94 s
preset: 降增益增裕度平顺版 (kp=2.4, ki=0.40, kd=1.00) | kp=2.4, ki=0.40, kd=1.00 | PM 抬高至 54.7°，Mp 降至 21.9%，ts≈7.96 s
:::

---

<!-- step-sync: step-16, step-17 -->

## 四、客船航向主案例同台大考：四类单结构的收益与天花板

带着 4-1 客船对象 $G_h(s)=\frac{0.01715}{s(s+0.1)(s+2.14375)}$（基线 $C_0=2.25$）与硬约束 $M_p\le 15\%,\,t_s\le 45\,\text{s}$，按第二节四套公式分别算出四位候选单结构（其中超前-滞后先在 $\omega_c=0.11\,\text{rad/s}$ 按 $PM^\star=55^\circ+8^\circ$ 整定超前，再串联 $\beta=1.8,\,\omega_z=0.11/12\approx 0.00917\,\text{rad/s}$ 滞后环节，精确时间常数为 $109.09\,\text{s}/196.36\,\text{s}$，下式沿用参数表近似值 $109.05/196.29$，且完整控制器计入 $\beta=1.8$ 后总低频系数为 $K_c\beta=1.338\times 1.8=2.408$）：

$$
\begin{aligned}
C_{\text{lag}}(s)&=5.625\frac{83.33s+1}{208.33s+1},\qquad C_{PI}(s)=1.164\left(1+\frac{1}{106.67s}\right),\\
C_{\text{lead}}(s)&=1.576\frac{13.03s+1}{4.54s+1},\qquad C_{\text{ll}}(s)=2.408\frac{(13.91s+1)(109.05s+1)}{(5.94s+1)(196.29s+1)}
\end{aligned}
$$

:::diagram{id="4-2-ship-candidates-bode-diag" ref="4-2-ship-candidates-bode" caption="客船航向五套候选单结构控制器的开环 Bode 实时对照"}
:::

:::diagram{id="4-2-ship-candidates-step-dist-diag" ref="4-2-ship-candidates-step-dist" caption="客船航向五套候选结构的单位阶跃给定响应与舵机输入端外扰响应实测对照"}
:::

以理论稳态 $1.0$ 连续细网格核算并给出全部量化数据（上方实时曲线与下表均按统一理论稳态 $1.0$ 口径核验；舵机前外扰通道取 $T_d=G_h/(1+L)$）：

| 候选结构 | 截止频率 $\omega_c$ ($\text{rad/s}$) | 相角裕度 $\gamma$ | 超调 $M_p$ | 调节时间 $t_s(2\%)$ | 舵前扰动峰 | 低频灵敏度 $\lvert S(j0.01)\rvert$ | 控制量峰 $u_{\max}$ | 工程界定与瓶颈 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 基准 P（$C_0$） | $0.1169$ | $37.43^\circ$ | $31.95\%$ | $83.04\,\text{s}$ | $0.586$ | $0.056$ | $2.25$ | 稳定但过冲、偏慢 |
| 滞后（$C_{\text{lag}}$） | $0.1172$ | $33.85^\circ$ | $39.14\%$ | $89.32\,\text{s}$ | $0.565$ | $0.040$ | $2.26$ | 略降灵敏度与慢扰幅值（I 型阶跃静差本为零），动态更差 |
| 频域 PI（$C_{PI}$） | $0.0750$ | $44.00^\circ$ | $29.71\%$ | $171.26\,\text{s}$ | $0.930$ | $0.084$ | $1.17$ | 保守 $\omega_c$ 伴随 $K_p=1.164$ 偏低、$0.01\,\text{rad/s}$ 抑扰恶化 |
| 超前（$C_{\text{lead}}$） | $0.1300$ | $63.00^\circ$ | $4.77\%$ | $40.34\,\text{s}$ | $0.635$ | $0.079$ | $4.52$ | **五组中动态最优**，控制峰值与低频抑扰待改善 |
| 超前-滞后（$C_{\text{ll}}$） | $0.1103$ | $60.83^\circ$ | $8.27\%$ | $82.66\,\text{s}$ | $0.651$ | $0.079$ | $3.13$ | 兼顾裕度与较低控制峰，慢模态拖长 $t_s$ |

:::diagram{id="4-2-ship-candidates-summary-diag" ref="4-2-ship-candidates-summary" caption="客船五方案首轮整定指标收益与短板瓶颈决策汇总图"}
:::

在这组选型指标与五套首轮候选参数下，**每一款单回路串联配置都留下了一项显著短板**：超前压低了超调（$4.77\%,\,40.34\,\text{s}$），却把归一化瞬时控制量峰值放大到 $4.52$ 且未能拉高 $0.01\,\text{rad/s}$ 低频抑扰；超前-滞后把峰值收至 $3.13$ 并守住 $60.83^\circ$ 裕度，却因滞后慢模态将调节时间留在 $82.66\,\text{s}$；保守初算的 PI 又同时放慢了响应并把扰动峰值拱上 $0.930$。这迫使下一步在反馈主环路外研究「前馈旁路 + 滤波限幅 + 抗饱和」复合架构。

---

<!-- step-sync: step-18, step-19, step-20 -->

## 五、随堂自测、脚本核验、分层练习与通往 4-3 的桥梁

:::quickcheck{id="4-2-qc-structure-choice" step="step-19" title="由主要矛盾与代价选配单结构控制器"}
prompt: 某被控对象稳态精度已基本满足要求，但单位阶跃超调达到 $38\%$ 且相角裕度不足 $34^\circ$，同时执行器对高频毛刺敏感。工程师应当采用下列哪项首轮结构与保护措施？
option: A | 再接入一台时间常数很小的强积分 PI 控制器，依靠提高低频增益直接消除 $38\%$ 超调
option: B | 优先采用带滤波的 PD（或合适极零比的超前网络）在中频补正相角、抬高阻尼，同时严控滤波系数 $N$（或限制 $\alpha$ 不过小）并检查控制量峰值
option: C | 在主环路前再叠加一个大倍数滞后网络来把截止频率推到最低
option: D | 直接撤掉全部反馈主结构，仅靠一阶倒数前馈完成闭环调节
answer: B
explanation: 相角裕度不足、超调偏大是典型中频动态缺口，应采用 PD 或超前补角；同时加微分滤波或限制高频增益以防执行器抖振。A 会额外损失相角加剧超调；C 只会继续压缩中频相角；D 失去反馈闭环稳定性。
:::

:::quickcheck{id="4-2-qc-ship-lessons" step="step-20" title="客船候选单结构首轮结果辨析"}
prompt: 结合第四节客船航向五套方案的同台对照表，关于「为何不能停在单结构首轮结果就宣布定型」的判断，下列哪一项最准确？
option: A | 因为超前方案已经把超调降到 $4.77\%$ 且满足 $t_s=40.34\,\text{s}$，所以控制量峰值翻倍到 $4.52$ 和抗扰变弱完全不需要理会
option: B | 因为频域 PI 把斜坡阶次提高了一型，所以即使带宽降到 $0.075\,\text{rad/s}$ 也必定使阶跃调节时间缩短、扰动峰值减小
option: C | 这五组首轮整定候选都在某一项上留下短板：超前牺牲了低频抑扰与控制峰值，超前-滞后因慢极零拖尾使 $t_s$ 停在 $82.66\,\text{s}$，单独 PI 若 $\omega_c$ 选得过保守还会同时放慢响应与恶化扰动峰——后续仍需结合前馈与通道保护破局
option: D | 滞后结构虽然把 $\gamma$ 从 $37.43^\circ$ 降到 $33.85^\circ$，却能够把客船超调直接压低到 $5\%$ 以下
answer: C
explanation: 五套实测证明这五组首轮串联整定参数各有权衡，改善一部分指标时常常伤及控制峰值、抑扰或末端拖尾，因此需要推进到 4-3 复合控制探索解耦改善。
:::

:::deepdive{id="dd-4-2-matlab-tuning" title="MATLAB/Octave 4-2 五道例题与客船五方案全指标复核脚本" summary="展开运行并另存为 verify_lesson_4_2.m：复核例题 4-2-1/2/3/4/5 与客船 P/Lag/PI/Lead/Lead-Lag 五方案全指标（兼容 Octave）"}
```matlab
if exist('OCTAVE_VERSION', 'builtin')
    pkg load control
end

s = tf('s');

% 1. 验证例题 4-2-1, 4-2-2, 4-2-3, 4-2-4 与 4-2-5 (与绘图 C5=1 一致)
G1 = 1/(s+1); C1 = 1.372*(1+1/(4*s));
G2 = 1.183/(s*(1.072*s+1)); C2 = 1.95*(1.025*s+1)/(0.244*s+1);
G3 = 9/(s+1); C3 = 2.5*(10*s+1)/(25*s+1);
L4 = tf([2.4, 4.8, 2.4], conv([1, 0, 0], conv([1, 1.221], [1, 2.021])));
exs = {C1*G1, C2*G2, C3*G3, L4}; exN = {'Ex1-PI', 'Ex2-Lead', 'Ex3-Lag', 'Ex4-ZNPID'};
for k = 1:4
    [~, Pm, ~, Wcp] = margin(exs{k});
    T = feedback(exs{k}, 1);
    yss = dcgain(T);
    [y, t] = step(T, 0:0.005:25);
    mp = max(0, (max(y)/yss - 1)*100);
    if abs(yss - 1) > 0.02
        ts_str = sprintf('Inf (yss=%.4f, ess=%.4f)', yss, 1 - yss);
    else
        lo = find(abs(y - 1) > 0.02, 1, 'last');
        if isempty(lo), ts_str = '0.00s'; elseif lo >= length(t), ts_str = '>25s'; else ts_str = sprintf('%.2fs', t(lo+1)); end
    end
    fprintf('%-9s | wc=%.3f | PM=%6.2f° | Mp=%5.2f%% | ts_vs_1=%s\n', exN{k}, Wcp, Pm, mp, ts_str);
end
G5 = 1/(s+1); Gd5 = 0.4/(s+1); C5 = 1.0; Fd5 = -0.32;
Td5 = (G5*Fd5 + Gd5)/(1 + C5*G5);
fprintf('Ex5-FF    | dist_peak=%.4f (vs no-FF %.4f)\n', max(abs(step(Td5, 0:0.02:20))), max(abs(step(Gd5/(1+C5*G5), 0:0.02:20))));

% 2. 客船 Gh 五套候选方案同台复核
Gh = 0.01715 / (s*(s+0.1)*(s+2.14375));
Cp = 2.25;
Clag = 2.25 * 2.5 * (83.33*s+1)/(208.33*s+1);
Cpi = 1.164 * (1 + 1/(106.67*s));
Clead = 1.576 * (13.03*s+1)/(4.54*s+1);
Cll = 1.338 * 1.8 * (13.91*s+1)/(5.94*s+1) * (109.05*s+1)/(196.29*s+1);
Cs = {Cp, Clag, Cpi, Clead, Cll}; Ns = {'P', 'Lag', 'PI', 'Lead', 'LeadLag'};
tvec = 0:0.02:250;
for k = 1:5
    L = Cs{k} * Gh; [~, Pm, ~, Wcp] = margin(L);
    y = step(feedback(L,1), tvec); u = step(feedback(Cs{k}, Gh), tvec); yd = step(feedback(Gh, Cs{k}), tvec);
    mp = max(0,(max(y)-1)*100);
    lo = find(abs(y-1)>0.02,1,'last');
    if isempty(lo), ts_str='0.00s'; elseif lo>=length(tvec), ts_str='>250s'; else ts_str=sprintf('%.2fs', tvec(lo+1)); end
    S001 = abs(squeeze(freqresp(feedback(1, L), 0.01)));
    fprintf('%-7s | wc=%.4f | PM=%5.2f° | Mp=%5.2f%% | ts=%6s | yd=%.3f | |S|=%.3f | umax=%.2f\n', ...
        Ns{k}, Wcp, Pm, mp, ts_str, max(abs(yd)), S001, max(abs(u)));
end
```
:::

### 分层练习（独立思考后对照解答）

1. **习题 1（基础 · 0 型对象真实截止频率判定与滞后设计）**：已知 0 型对象 $G_a(s)=\frac{12}{s+2}$。（1）先算出未校正时的静态位置误差系数 $K_{\mathrm{pos},0}$、单位阶跃稳态误差 $e_{ss}$ 与真实的 $0\,\text{dB}$ 截止频率 $\omega_c$（注意不可把转折极点 $2\,\text{rad/s}$ 误当成 $\omega_c$！）；（2）若要求将单位阶跃稳态误差压低至 $e_{ss}^\star\le 0.05$，按 $\beta=3.2$ 并把滞后零点设在 $\omega_z=\omega_c/10$，写出完整滞后校正器 $C_{\text{lag}}(s)$ 并核对校正后实测 $e_{ss}$、$\omega_c$ 与 $\gamma$ 的变化幅度。
2. **习题 2（进阶 · 按 Bode 频域三步法手工计算一级超前网络）**：已知被控对象在目标截止频率 $\omega_c^\ast=1.5\,\text{rad/s}$ 处测得 $\lvert G(j1.5)\rvert=0.40$、相角 $\angle G(j1.5)=-150^\circ$，期望相角裕度 $PM^\star=55^\circ$ 并预留 $8^\circ$ 设计余量。（1）求所需最大补角 $\phi_{\max}$、极零频率比 $\alpha$、时间常数 $T$ 与超前环节高/低频系数 $K_c$；（2）写出完整一级超前传递函数 $C_{\text{lead}}(s)$ 并指出它把高频处的噪声增益相对低频直流多放大了多少倍。
3. **习题 3（挑战 · 含纯滞后一阶对象的 SIMC-PI 整定与客船权衡分析）**：针对一阶惯性加纯滞后过程对象 $G(s)=\frac{2 e^{-0.5s}}{4s+1}$，采用 SIMC-PI 整定公式并令期望闭环时间常数 $\lambda=1.5\,\text{s}$。（1）求所需 $K_p$ 与 $T_i$；（2）若把 $\lambda$ 从 $1.5\,\text{s}$ 刻意改小为 $0.5\,\text{s}$，试结合公式定性说明反馈响应速度与相角/抗扰鲁棒性各自如何权衡。

:::deepdive{id="dd-4-2-exercises" title="核对全部习题参考解答" summary="展开查看习题 1–3 的完整公式解析与数值验算"}
1. **习题 1**：（1）静态位置误差系数 $K_{\mathrm{pos},0}=G_a(0)=6$，稳态误差 $e_{ss}=1/(1+6)\approx 0.1429$；令 $\frac{12}{\sqrt{\omega_c^2+4}}=1 \implies \omega_c=\sqrt{140}\approx 11.832\,\text{rad/s}$（实测相角裕度 $\gamma=180^\circ-\arctan(11.832/2)\approx 99.59^\circ$）。（2）要求 $e_{ss}^\star\le 0.05 \implies K_{\mathrm{pos}}\ge 19 \implies \beta\ge 19/6=3.167$；取 $\beta=3.2$、$\omega_z=1.183\,\text{rad/s}$（$T=1/1.183\approx 0.845\,\text{s}$、$\omega_p=\omega_z/3.2\approx 0.370\,\text{rad/s}$），得 $C_{\text{lag}}(s)=3.2\frac{0.845s+1}{2.705s+1}$；实测新 $K_{\mathrm{pos}}=19.2 \implies e_{ss}=1/20.2\approx 0.0495 < 0.05$，同时 $\omega_c\approx 11.89\,\text{rad/s}$、$\gamma\approx 95.65^\circ$（中频仅损失约 $3.9^\circ$）。
2. **习题 2**：（1）所需相位补偿 $\phi_{\text{need}}=-180^\circ+55^\circ-(-150^\circ)=25^\circ$，叠加 $8^\circ$ 余量得 $\phi_{\max}=33^\circ$；代入 $\alpha=\frac{1-\sin 33^\circ}{1+\sin 33^\circ}\approx 0.2948$；$T=\frac{1}{1.5\sqrt{0.2948}}\approx 1.228\,\text{s}$（$\alpha T\approx 0.362\,\text{s}$）；$K_c=\frac{\sqrt{0.2948}}{0.40}\approx 1.357$。（2）完整控制器 $C_{\text{lead}}(s)=1.357\frac{1.228s+1}{0.362s+1}$；其在高频端相对低频直流的增益放大倍数为 $1/\alpha\approx 3.39$ 倍（对数提升 $10.6\,\text{dB}$）。
3. **习题 3**：（1）由 SIMC-PI 公式：$K_p=\frac{\tau}{K(\lambda+L)}=\frac{4}{2\times(1.5+0.5)}=1.0$，$T_i=\min\{\tau,\,4(\lambda+L)\}=\min\{4,\,8\}=4.0\,\text{s}$（即 $C(s)=1+\frac{1}{4s}$；以四阶帕德延迟复算得 $\omega_c=0.500\,\text{rad/s},\,\gamma=75.7^\circ,\,G_m=15.96\,\text{dB},\,M_p=0\%,\,t_s=6.09\,\text{s}$）。（2）若改小期望时间常数 $\lambda=0.5\,\text{s}$，$K_p$ 将成倍升至 $2.0$，闭环加速而 $\omega_c$ 右移接近延迟相角急坠区，相角/幅值裕度与噪声容限同步收窄，且更容易顶穿执行器限幅。
:::

:::diagram{id="4-2-interactive-overview-diag" ref="4-2-interactive-overview" caption="单元 4-2 知识结构全景总览：决策树、四套整定流水线与客船候选边界"}
:::

:::symbols{title="本讲核心符号与物理量速查"}
K_u | Z-N 临界比例实验的等幅临界增益 | —
P_u | Z-N 临界比例实验的临界振荡周期 | \text{s}
\phi_{\max} | 一级超前网络最大相角补偿角 | ^\circ
\alpha | 一级超前网络极零频率比（$0<\alpha<1$，高频放大倍数为 $1/\alpha$） | —
\beta | 一级滞后直流增幅比（$\beta>1$） | —
N | 实际微分滤波系数（滤波时间常数 $T_d/N$） | —
\lambda,\,L | SIMC 期望闭环时间常数与对象纯滞后时间 | \text{s}
\lvert S(j0.01)\rvert | 低频 $0.01\,\text{rad/s}$ 处闭环灵敏度模值（衡量抑低频扰能力） | —
u_{\max} | 归一化单位阶跃指令下的控制器输出峰值（实船需换算执行器物理量纲） | —
F_r,\,F_d | 参考通道前馈与扰动通道前馈传递函数 | —
:::

**带着未平之问走进下一讲**：在 4-2 的同台实测里，客船最亮眼的超前初算方案虽然把超调压到了 $4.77\%$、把 $t_s$ 压进 $40.34\,\text{s}$，却把归一化控制峰值推到了 $4.52$，更未利用可测波浪偏流前馈，也不曾面对物理舵角限幅与积分饱和的约束。下一讲（**4-3｜经典复合控制的初始方案落地**）正式跳出单回路串联框架，在反馈主环外搭建「扰动/参考双前馈 + 二自由度给定滤波 + 限幅/斜率保护与反算抗饱和」，打造真正可以在真实执行器上运行的经典复合架构！
