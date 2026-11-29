<!-- handout-edition: interactive -->
<!-- handout-subtitle: 从同图异读到任务表达卡：把分析证据翻译为可落地的硬约束与可行域 -->

<!-- step-sync: step-01, step-02, step-03 -->

# 4-1 | 设计起点：性能指标体系、工程约束与可行域表达

## 一、同一套跨域证据，为什么写出两张截然不同的任务书

前三卷一直都在回答同一个方向的问题：**「给出控制器和对象，这套系统会怎么动？」**——阶跃曲线告诉你它冲不冲、拖不拖，根轨迹画出了闭环极点的去向，Bode 图量化了距离失稳还有几度相角安全垫。一迈入第四卷「工程综合设计」，问题的方向调转过来：**「在真实执行器、乘客舒适度与扰动边界逼迫下，我们到底必须先保什么，再争什么？」**

分析像体检化验单，而设计是从化验单写下处方顺序的决策。最容易踩中的第一只陷阱，就是把所有好听的词并列写进目标书——「既要超调小、又要调节快、带宽大、裕度高、误差为零」。一张没有排序的愿望清单，等于没有给出任何可执行的设计输入。同样面对时域、根轨迹和 Bode 四联图，不同的工程使命会把完全同一批数字读出迥然相异的优先级：**先守住绝不能破的底线，才决定下一步拿哪只旋钮去换软目标。**

:::diagram{id="4-1-design-bridge-diag" ref="4-1-design-bridge" caption="从前三卷跨域分析证据跨入第四卷任务表达卡与可行域漏斗的设计起点"}
:::

---

<!-- step-sync: step-04, step-05, step-06 -->

## 二、同图异读：客船航向主场景与稳定平台对照案例

下面把 3-8 与 3-9 反复检验过的两套实船模型并排摆到工作台前，体会「背景一换，优先级立刻洗牌」到底意味着什么。

1. **主场景 A · 客船航向控制（先保平顺舒适与储备，再谈提速）**。客船从舵角到航向的归一化开环基线（$K_h=2.25$）为：

$$
L_h(s)=K_h P_h(s)=\frac{0.0385875}{s(s+0.1)(s+2.14375)},\qquad P_h(s)=\frac{0.01715}{s(s+0.1)(s+2.14375)}
$$

:::diagram{id="4-1-ship-heading-block-diag" ref="4-1-ship-heading-block" caption="客船航向控制通道结构与舵后海浪外扰进入方式（可点击切换跟踪/抗扰路径）"}
:::

把 $L_h(s)$ 的四格诊断图摊开看（以理论终值 $1$ 细网格复算，并与图中 $160\,\text{s}$ 有限时窗口径对照）：单位阶跃响应 $M_p=31.95\%$（图注 $160\,\text{s}$ 口径为 $32.01\%$）、$t_s(2\%)=83.03\,\text{s}$（图注 $83.24\,\text{s}$）、上升时间 $t_r=10.31\,\text{s}$；开环截止频率 $\omega_c=0.1169\,\text{rad/s}$，相角裕度 $\gamma=37.43^\circ$、幅值裕度 $G_m=21.91\,\text{dB}$。**问题并不在「系统会不会发散」**——极点明明全部留在左半平面——而在客船任务赋予了根轨迹左上方的蓝色可行域约束：

$$
M_p \le 15\%,\qquad t_s(2\%) \le 45\,\text{s}
$$

:::diagram{id="4-1-ship-heading-quad-diag" ref="4-1-ship-heading-quad" caption="主场景 A（客船航向基线 Lh=2.25Ph）跨域四联实测诊断：闭环全稳但双双越出舒适可行域"}
:::

闭环主导极点清楚地停在蓝色可行域边界之外。对满载乘客的船舶而言，修正航向冲过头三成、一摆八十多秒是绝对不可接受的体态恶化；而 $\gamma=37.43^\circ$ 也意味着后续只要盲目加增益提速、就会先把中频相位储备挤压殆尽。**于是主场景 A 的排序立刻明确：先把超调和调节时间拉进可接受区域并稳住（甚至拓宽）相位储备，再去争取更短响应或更小累积偏差。**

您可以在下方「可行域挑战演示台」亲手把闭环主导极点拖进或拖出二阶极点约束阴影（本实验台对应课堂可行域演练环节，采用标准化二阶演示原型 $\omega_n^2/(s^2+2\zeta\omega_n s+\omega_n^2)$，极点边界取 $\zeta\ge 0.50$ 且 $\sigma=\zeta\omega_n\ge 2.00\,\text{s}^{-1}$，时间尺度用于秒级快速演练，与前文客船百秒级模型各自独立）：对比阻尼不足 {{param|4-1-ship-feasible-lab|zeta=0.35, wn=1.80|欠阻尼出界 (ζ=0.35, ωn=1.8)}}（$M_p=30.9\%,\,t_s\approx 6.10\,\text{s}$，稳定但双双越界）、超调擦线但衰减深度不足 {{param|4-1-ship-feasible-lab|zeta=0.50, wn=3.20|阻尼擦线但速率不够 (ζ=0.50, ωn=3.2)}}（$\sigma=1.60 < 2.00,\,t_s\approx 2.52\,\text{s}$），以及满足二阶极点区域条件的工作点 {{param|4-1-ship-feasible-lab|zeta=0.72, wn=2.80|满足极点区域条件 (ζ=0.72, ωn=2.8)}}（$M_p=3.84\%,\,\sigma=2.016\,\text{s}^{-1}$，界面绿牌亮起；注：实际 $2\%$ 调节时间约 $2.12\,\text{s}$，边界点仍须结合完整响应复核）。

:::lab{id="4-1-ship-feasible-lab" scene="feasible_region_challenge" title="设计可行域双边界演练台（二阶标准示范原型）" caption="对应课堂二阶可行域演练：在标准二阶原型（极点边界 ζ≥0.50 且 σ≥2.00 1/s）上拖动 s 平面极点，体会闭环稳定并不代表落入可行域" params="zeta=0.72, wn=2.8"}
preset: 欠阻尼双越界点 (ζ=0.35, ωn=1.80) | zeta=0.35, wn=1.8 | Mp≈30.9%、σ=0.63 (1/s)，闭环稳定但明显落入红色出界风险区
preset: 阻尼擦线但偏慢点 (ζ=0.50, ωn=3.20) | zeta=0.50, wn=3.2 | 擦边 ζ=0.50（Mp≈16.303%），且 σ=1.60 < 2.00 仍被横向约束拒收
preset: 满足二阶极点区域条件 (ζ=0.72, ωn=2.80) | zeta=0.72, wn=2.8 | Mp≈3.84%、σ≈2.02 (1/s)，满足极点区域条件（实测 2% ts≈2.12 s）
:::

2. **对照案例 B · 船载稳定平台（先守高速带宽优势，再整理超调与储备）**。同样把高阶稳定平台（3-8 曾解析的高阶激进工作点 $L_p(s)=5P_p(s)$）摆进来：

$$
P_p(s)=\frac{2960\left(\frac{s}{15}+1\right)}{s\left(\frac{s}{3}+1\right)\left[(1.7s+1)(0.005s+1)(0.001s+1)+100\right]}
$$

:::diagram{id="4-1-platform-pitch-block-diag" ref="4-1-platform-pitch-block" caption="船载稳定平台俯仰角双环伺服控制框图及五阶等效化简（可点击折叠内环）"}
:::

此时 $L_p$ 细网格采样测得：$\omega_c=31.07\,\text{rad/s}$、$t_r=0.032\,\text{s}$、$t_s(2\%)\approx 0.174\,\text{s}$（图注取两位 $0.17\,\text{s}$）；而硬指标在旁边划出严苛可行域 **$M_p\le 10\%,\,t_s\le 0.20\,\text{s}$**，当前 $M_p=37.56\%$（图注 $37.55\%$）、$\gamma=39.69^\circ$（$G_m=12.86\,\text{dB}$）明显「快而不稳健」！如果像客船那样只靠调低比例增益压超调（正如 3-8 曾验证的 $0.2L_p$ 方案，超调虽降至 $20.03\%$，调节时间却慢到 $1.913\,\text{s}$，超出 $0.20\,\text{s}$ 目标近十倍），就会彻底丢失平台跟踪高频浪涌所需的速度优势——**因此对照案例 B 把「维持高响应带宽与速度优势」推上优先栏，进而在本讲选用的超前演练结构中探索「既保高速又不失相位储备」的途径。**

:::diagram{id="4-1-platform-pitch-quad-diag" ref="4-1-platform-pitch-quad" caption="对照案例 B（船载稳定平台 5Pp vs 降增益 0.2Pp）实测对照：仅降增益导致调节时间恶化 10 倍"}
:::

在下方「高速与相角冲突体验台」（对齐课堂高带宽演示演练，使用标准化一阶惯性加积分演示对象 $1/[s(1.2s+1)]$ 与超前结构，与上面多环高阶真实平台各自独立）：对比保守慢速起步 {{param|4-1-platform-speed-lab|gain=1.5, tau=0.45, alpha=0.20|保守慢速但超调低 (K=1.5)}}（$\omega_c=1.03\,\text{rad/s}, \gamma=58.5^\circ, M_p=12.4\%, t_s=4.76\,\text{s}$）、强超前高速兼得方案 {{param|4-1-platform-speed-lab|gain=4.5, tau=0.45, alpha=0.20|保带宽并大幅压低过冲 (K=4.5, α=0.20)}}（$\omega_c=2.20\,\text{rad/s}$ 提速逾倍且相对下述失相位反例把超调压半以上，维持 $\gamma=54.3^\circ,\,M_p=18.1\%,\,t_s=2.46\,\text{s}$），与退化为弱超前后的高速过冲反例 {{param|4-1-platform-speed-lab|gain=4.5, tau=0.45, alpha=0.70|提速未补角致过冲 (K=4.5, α=0.70)}}（$\omega_c=1.98\,\text{rad/s}$ 但 $\gamma$ 跌到 $32.6^\circ$、$M_p$ 跃至 $39.8\%$、$t_s$ 拖回 $5.28\,\text{s}$）！

:::lab{id="4-1-platform-speed-lab" scene="compensator_design_lab" controllerKind="lead" plantNum="1" plantDen="1.2,1,0" title="高速带宽与相角储备冲突演练台（二阶+积分演示对象）" caption="对齐课堂超前演示参数（基于简化对象 1/[s(1.2s+1)]）：观察在保持 K=4.5 高速前提下，减小 α 如何相对 α=0.70 显著压低过冲并守住相角储备" params="gain=4.5, tau=0.45, alpha=0.20"}
preset: 保守低增益偏慢点 (K=1.5, α=0.20) | gain=1.5, tau=0.45, alpha=0.20 | ωc≈1.03 rad/s，PM≈58.5°，Mp≈12.4%，ts≈4.76 s
preset: 默认高带宽保储备方案 (K=4.5, α=0.20) | gain=4.5, tau=0.45, alpha=0.20 | ωc 扩至 2.20 rad/s 且 PM≈54.3°，Mp≈18.1%（相对反例降逾半），ts 缩至 2.46 s
preset: 失相位高超调反例 (K=4.5, α=0.70) | gain=4.5, tau=0.45, alpha=0.70 | PM 跌至 32.6°，Mp 飙至 39.8%，ts 拖回 5.28 s
:::

:::diagram{id="4-1-case-compare-summary-diag" ref="4-1-case-compare-summary" caption="同图异读总图：同一套四联证据如何在客船航向与稳定平台写出相反优先级排序"}
:::

---

<!-- step-sync: step-07, step-08, step-09 -->

## 三、按职能划分指标角色与七字段任务表达卡

进入综合设计后，所有分析名词不再是平行字典，而必须按它们在「筛除与排序」中所扮演的职能重新归类。

### 3.1 时域、频域与三类积分误差指标的互补视角

- **时域指标**（$M_p,\,t_r,\,t_p,\,t_s,\,e_{ss}$）：直接度量运行过程能不能被乘客和机构接受；
- **频域指标**（$\gamma,\,G_m,\,\omega_c,\,\omega_b,\,M_r$）：量化系统离振荡失稳红线的储备厚度、工作频带以及放大噪声/未建模高频动态的风险；
- **积分误差指标**（把整条误差时间历程压缩成单标量累计成本）：

$$
J_{\mathrm{ISE}}=\int_{0}^{\infty} e^2(t)\,\mathrm{d}t,\qquad
J_{\mathrm{IAE}}=\int_{0}^{\infty} \lvert e(t)\rvert\,\mathrm{d}t,\qquad
J_{\mathrm{ITAE}}=\int_{0}^{\infty} t\lvert e(t)\rvert\,\mathrm{d}t
$$

三种积分有着鲜明性格：误差较大时平方项惩罚最重的 $J_{\mathrm{ISE}}$ 最恨初期大超调与大偏差，却对末段小幅长尾巴不敏感；$J_{\mathrm{IAE}}$ 均匀计量总误差绝对面积；而乘以时间因子 $t$ 的 **$J_{\mathrm{ITAE}}$ 对长期迟迟不收敛的拖尾惩罚最严厉**，极适合用来督促迅速进带定住。在有限仿真窗口下，两套基准的数值积分分别为：客船基线（$0\sim 200\,\text{s}$，因约 $83\,\text{s}$ 后已进入稳态带故十分接近无穷积分）测得 $J_{\mathrm{ISE}}\approx 8.47\,\text{s},\,J_{\mathrm{IAE}}\approx 16.49\,\text{s},\,J_{\mathrm{ITAE}}\approx 328.49\,\text{s}^2$；稳定平台基线（$0\sim 2\,\text{s}$）测得 $J_{\mathrm{ISE}}\approx 0.0328\,\text{s},\,J_{\mathrm{IAE}}\approx 0.0595\,\text{s},\,J_{\mathrm{ITAE}}\approx 0.00352\,\text{s}^2$。

:::diagram{id="4-1-indicator-role-matrix-diag" ref="4-1-indicator-role-matrix" caption="硬约束、软目标与观察指标角色矩阵及 ISE / IAE / ITAE 积分性格对比"}
:::

### 3.2 把任务写成可执行表达：七字段任务表达卡

任何设计行动开工前，把证据整理成下面这张**七字段任务表达卡**（以主场景客船航向控制为标准示例），才不会在后面的 4-2 选型、4-3 复合改造与 4-4 方案淘汰中丢掉准绳：

| 任务卡字段 | 核心追问 | 主场景 A（客船航向控制）规范表达 |
| --- | --- | --- |
| 控制对象 | 物理过程及线性化通道是谁 | 客船舵机-船体通道 $P_h(s)=\frac{0.01715}{s(s+0.1)(s+2.14375)}$（基线 $K_h=2.25$） |
| 控制目标 | 期望跟踪与抑扰使命 | 航向平滑切换至目标设定值，并在海浪/洋流扰动下保持航向平稳 |
| 最紧矛盾 | 首要未决冲突在哪里 | 已闭环稳定但过冲大（$31.95\%$）且过慢（$83.03\,\text{s}$），未入可接受区域 |
| **硬约束** | 哪些底线绝不允许突破 | 闭环绝对稳定；$M_p\le 15\%$；$t_s(2\%)\le 45\,\text{s}$；相角裕度不低于基线并避免过激摆舵 |
| **软目标** | 守住底线后还想争取什么 | 在满足舒适与储备前提下，进一步缩短调节时间与累积误差 $J_{\mathrm{ITAE}}$ |
| **观察指标** | 用什么量化记录代价变化 | $\omega_c,\,\gamma,\,G_m,\,\omega_b,\,M_r$、控制量峰值 $u_{\max}$ 及积分误差指标 |
| 证据来源 | 判断依据哪张图与哪个边界 | 阶跃响应、叠加蓝框可行域的根轨迹图、开环 Bode 幅频与相频裕度图 |

:::diagram{id="4-1-task-card-template-diag" ref="4-1-task-card-template" caption="任务表达卡七字段模板：从跨域图谱走向后续 4-2/4-3 设计的共享规范输入"}
:::

---

<!-- step-sync: step-10, step-11 -->

## 四、可行域 $\mathcal{F}$、满意域 $\mathcal{S}$ 与最优域 $\mathcal{O}$ 必须严格分层

把方案按筛选漏斗拆清三层集合边界，是工程判断绝不混淆层次的底线：

:::derivation{id="4-1-region-funnel-deriv" title="从全部闭环稳定集合走向可行域、满意域与最优域的三级漏斗"}
step: 第 1 步 · 先划出全部使闭环渐近稳定的参数全集 | \Theta_{\mathrm{stab}}=\left\{\theta \in \mathbb{R}^m : \max_i \operatorname{Re}\bigl(s_i(\theta)\bigr) < 0\right\} | 极点留在开左半平面只是最低门槛，稳定远不等于「工程可用」
step: 第 2 步 · 再叠入所有硬约束交集得到可行域 $\mathcal{F}$ | \mathcal{F}=\left\{\theta \in \Theta_{\mathrm{stab}} : M_p(\theta)\le M_{p,\max},\; t_s(\theta)\le t_{s,\max},\; \gamma(\theta)\ge \gamma_{\min}\right\} | 若任务书另有执行器幅值上限等底线可一并交入；对客船二阶参考区（$\zeta\ge 0.517,\,\sigma\ge 0.089\,\text{s}^{-1}$）仅作近似引导（边界精确响应 $t_s\approx 45.7\,\text{s}$），验收以完整闭环为准
step: 第 3 步 · 区分满意域 $\mathcal{S}$ 与后续寻优目标域 $\mathcal{O}$ | \mathcal{S}=\{\theta\in\mathcal{F}:\text{满足满意准则}\},\quad \mathcal{O}=\arg\min_{\theta\in\mathcal{S}} J(\theta)\subseteq\mathcal{S}\subseteq\mathcal{F} | 满足全部硬约束并兼顾软目标偏好形成满意域 $\mathcal{S}$；在此之中按明确代价函数 $J(\theta)$ 寻优得到 $\mathcal{O}$（留待 4-4/4-5 结合具体结构展开）
:::

注意这套筛选漏斗所确立的严格工程意识：对客船或平台而言，**「系统稳定」不等于「任务可接受」**（基线 $L_h$ 与 $5P_p$ 全稳定却全被可行域拒之门外）；反过来，**在 4-1 还没确定控制器结构与具体综合代价前，也绝不能轻率宣称某个方案「已经最优」**。先借硬约束把明显不达标的踢出桌面，才是下一步 4-2 选型整定的干净起跑线。

:::diagram{id="4-1-region-layering-diag" ref="4-1-region-layering" caption="可行域、满意域与最优域三层漏斗关系及误判辨析示意图"}
:::

---

<!-- step-sync: step-12, step-13 -->

## 五、随堂自测、代码核验、分层练习与通往 4-2 的桥梁

:::quickcheck{id="4-1-qc-priority-shift" step="step-12" title="双场景同图异读与指标角色判断"}
prompt: 关于把分析阶段得到的四联图翻译成设计「任务表达卡」，下列哪一项说法完全准确？
option: A | 只要把超调小、调节快、带宽大、相角裕度大、误差小全部列作最高硬约束，任务书就算编写完成
option: B | 因为客船与稳定平台都采用时域响应和 Bode 图分析，所以两者的硬约束排序应当完全相同，都应该先把截止频率提高到最大
option: C | 在主场景客船控制中「系统已闭环稳定」即可投入实船运行，无需再单独检验是否满足超调和调节时间可行域边界
option: D | 同一套跨域指标在不同任务背景下角色会重排：客船优先把平顺（低超调与舒适时间）与相位储备写进硬约束而将高带宽视作观察量；稳定平台则保留高响应频带与速度优势为优先前提，再通过合适控制结构把过冲和储备拉回可行边界
answer: D
explanation: A 与 B 都违背了“先定场景矛盾、再排出硬约束/软目标/观察指标等级”的原则；C 把最低门槛“闭环稳定”误作最终合格线；D 正确反映了同图异读带来的优先级重排。
:::

:::quickcheck{id="4-1-qc-region-hierarchy" step="step-13" title="可行域、满意域与最优域三层边界区分"}
prompt: 在设计筛选漏斗 $\mathcal{O}\subseteq\mathcal{S}\subseteq\mathcal{F}$ 中，假设工程师在满足全部硬约束后得到一批候选方案，其中方案 X 刚好擦着所有硬约束上限，而方案 Y 还留有宽裕储备并使软目标更优。下列说法最合理的是？
option: A | 方案 X 已经落入 $\mathcal{F}$，因此同时自动位于最优域 $\mathcal{O}$ 之中
option: B | 只要系统稳定，该参数就必然属于可行域 $\mathcal{F}$，不存在稳定却不可行的系统
option: C | 方案 X 与方案 Y 均属于可行域 $\mathcal{F}$（满足全部硬约束），但方案 Y 更有望进入满意域 $\mathcal{S}$；至于谁属于 $\mathcal{O}$，还必须等到明确控制器结构与综合优化目标函数后再做判断
option: D | 为了直接求出绝对意义上的 $\mathcal{O}$，应当先放弃硬约束边界直接对单一误差面积做无约束极小化
answer: C
explanation: 可行域 $\mathcal{F}$ 只保证不破底线；擦边方案往往毫无鲁棒余量而难以令人满意；无约束极小化极易产生超调过大或控制量饱和失稳等破线解，因此必须坚持先 $\mathcal{F}$、再 $\mathcal{S}$、最后有约束地寻 $\mathcal{O}$。
:::

:::deepdive{id="dd-4-1-matlab-metrics" title="MATLAB/Octave 4-1 双场景核心指标与积分代价复核脚本" summary="展开运行并另存为 verify_lesson_4_1.m：打印客船 Lh 与稳定平台 5Pp 的 wc、PM、GM、Mp、tr、ts 及误差积分 ISE/IAE/ITAE（兼容 Octave）"}
```matlab
if exist('OCTAVE_VERSION', 'builtin')
    pkg load control
end

s = tf('s');

% 1. 主场景 A：客船航向基线
Lh = 0.0385875 / (s * (s + 0.1) * (s + 2.14375));
[Gmh, Pmh, Wcgh, Wcph] = margin(Lh);
th = (0:0.01:200)';
yh = step(feedback(Lh, 1), th); yh = yh(:);
eh = 1 - yh;
mph = max(0, (max(yh) - 1) * 100);
trh = th(find(yh >= 0.9, 1, 'first')) - th(find(yh >= 0.1, 1, 'first'));
tsh = th(min(find(abs(yh - 1) > 0.02, 1, 'last') + 1, length(th)));
fprintf('Ship Lh   | wc=%.4f | PM=%.2f° | GM=%.2f dB | Mp=%.2f%% | tr=%.2fs | ts=%.2fs\n', ...
    Wcph, Pmh, 20*log10(Gmh), mph, trh, tsh);
fprintf('Ship Int  | ISE=%.2f | IAE=%.2f | ITAE=%.2f\n', ...
    trapz(th, eh.^2), trapz(th, abs(eh)), trapz(th, th .* abs(eh)));

% 2. 对照案例 B：船载稳定平台 (K=5 工作点)
Pp = 2960 * (1 + s/15) / (s * (1 + s/3) * ((1 + 1.7*s)*(1 + 0.005*s)*(1 + 0.001*s) + 100));
Lp = 5 * Pp;
[Gmp, Pmp, Wcgp, Wcpp] = margin(Lp);
tp = (0:0.0005:2)';
yp = step(feedback(Lp, 1), tp); yp = yp(:);
ep = 1 - yp;
mpp = max(0, (max(yp) - 1) * 100);
trp = tp(find(yp >= 0.9, 1, 'first')) - tp(find(yp >= 0.1, 1, 'first'));
tsp = tp(min(find(abs(yp - 1) > 0.02, 1, 'last') + 1, length(tp)));
fprintf('Plat 5*Pp | wc=%.2f | PM=%.2f° | GM=%.2f dB | Mp=%.2f%% | tr=%.3fs | ts=%.3fs\n', ...
    Wcpp, Pmp, 20*log10(Gmp), mpp, trp, tsp);
fprintf('Plat Int  | ISE=%.4f | IAE=%.4f | ITAE=%.5f\n', ...
    trapz(tp, ep.^2), trapz(tp, abs(ep)), trapz(tp, tp .* abs(ep)));
```
:::

### 分层练习（独立思考后对照解答）

1. **习题 1（基础 · 二阶可行域边界反推）**：围绕主场景客船任务卡上的两条硬约束 $M_p\le 15\%$ 与 $t_s(2\%)\le 45\,\text{s}$，试用标准二阶原型公式估算：（1）阻尼比下限 $\zeta_{\min}$ 及复平面约束射线与负实轴的最大夹角 $\theta_{\max}=\arccos(\zeta_{\min})$；（2）按 $t_s\approx 4/\sigma$ 反推主导极点衰减速率 $\sigma_{\min}$；并说明为何前文基线极点 $-0.0456\pm j0.1259$ 即使在左半平面也落在此参考区外。
2. **习题 2（进阶 · 三种积分误差指标对拖尾与瞬态的偏好解析）**：设两个单位阶跃误差衰减波形分别取纯单调指数函数 $e_A(t)=e^{-0.5t}$ 与带一半初值却缓慢收敛的长尾函数 $e_B(t)=0.5e^{-0.25t}$（$t\ge 0$）。请直接积分算出两条波形各自的 $J_{\mathrm{ISE}}$、$J_{\mathrm{IAE}}$ 与 $J_{\mathrm{ITAE}}$ 闭式数值，并据结果解释为何二者累计绝对面积 $J_{\mathrm{IAE}}$ 完全相等，$J_{\mathrm{ISE}}$ 却厌恶初值大的 $e_A$、而 $J_{\mathrm{ITAE}}$ 却严厉惩罚拖尾长的 $e_B$。
3. **习题 3（挑战 · 给定硬约束求一维控制器的精确可行域区间 $\mathcal{F}$）**：考察单位反馈二阶系统 $G(s)=\frac{K}{s(s+2)}$（增益参数 $K>0$）。现设定任务表达卡的硬约束为：① 闭环稳定且速度误差系数 $K_v\ge 1.5\,\text{s}^{-1}$；② 阻尼比下界 $\zeta\ge 0.50$（即对应超调上限 $M_p\le e^{-\pi/\sqrt{3}}\approx 16.303\%$，注：若卡死严格 $M_p\le 16.30\%$ 则微缩至 $K\le 3.9993$）；③ $2\%$ 调节时间 $t_s(2\%)\le 5\,\text{s}$（实测 $K\in [3.0, 4.0]$ 内 $2\%$ 带调节时间处于 $3.05\sim 4.07\,\text{s}$ 间）。请严格推算满足全部硬约束的可行参数区间 $\mathcal{F}$，并辨析工程师若还把「超调尽量温和」定为软目标时应偏向哪一侧取值。

:::deepdive{id="dd-4-1-exercises" title="核对全部习题参考解答" summary="展开查看习题 1–3 的完整公式解析、积分运算与区间证明"}
1. **习题 1**：（1）由 $M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}\le 0.15 \implies \zeta_{\min}=\frac{-\ln 0.15}{\sqrt{\pi^2+(\ln 0.15)^2}}\approx 0.5169$，对应阻尼角边界 $\theta_{\max}=\arccos(0.5169)\approx 58.87^\circ$。（2）由 $4/\sigma\le 45 \implies \sigma_{\min}=4/45\approx 0.0889\,\text{s}^{-1}$。主场景基线极点 $-0.0456\pm j0.1259$ 不仅实部衰减只有 $0.0456 < 0.0889$（太慢），阻尼比更仅有 $0.0456/\sqrt{0.0456^2+0.1259^2}\approx 0.341 < 0.517$（太欠阻尼），两项边界全未满足。
2. **习题 2**：利用 $\int_0^\infty e^{-\lambda t}\,\mathrm{d}t=\frac{1}{\lambda}$ 与 $\int_0^\infty t e^{-\lambda t}\,\mathrm{d}t=\frac{1}{\lambda^2}$：
   - 对 $e_A(t)=e^{-0.5t}$：$J_{\mathrm{ISE}}=\int_0^\infty e^{-t}\,\mathrm{d}t=1.0$，$J_{\mathrm{IAE}}=\frac{1}{0.5}=2.0$，$J_{\mathrm{ITAE}}=\frac{1}{0.25}=4.0$。
   - 对 $e_B(t)=0.5e^{-0.25t}$：$J_{\mathrm{ISE}}=0.25\int_0^\infty e^{-0.5t}\,\mathrm{d}t=0.5$，$J_{\mathrm{IAE}}=\frac{0.5}{0.25}=2.0$，$J_{\mathrm{ITAE}}=\frac{0.5}{0.25^2}=8.0$。
   可见 $J_{\mathrm{IAE}}$ 同为 $2.0$ 无法区分两条曲线性格；$J_{\mathrm{ISE}}$ 因平方效应偏向惩罚初值更猛的 $e_A$（$1.0 > 0.5$）；而 $J_{\mathrm{ITAE}}$ 用时间权重 $t$ 放大长尾，一眼揪出收敛太慢的 $e_B$（$8.0 = 2\times 4.0$）。
3. **习题 3**：（1）速度误差系数 $K_v=\lim_{s\to 0}sG(s)=\frac{K}{2}\ge 1.5 \implies K\ge 3.0$。（2）闭环特征方程 $s^2+2s+K=0$ 给出阻尼比 $\zeta=\frac{1}{\sqrt{K}}$，由 $\zeta\ge 0.50 \implies K\le 4.0$（若按严格 $M_p\le 0.1630$ 则是 $K\le 1+(\pi/(-\ln 0.163))^2\approx 3.9993$）。（3）调节时间证明：在 $K>1$ 欠阻尼区有 $\lvert e(t)\rvert\le\sqrt{\frac{K}{K-1}}e^{-t}\le\sqrt{1.5}e^{-t}$，令包络降到 $0.02$ 得全区间一致上界 $t_s\le\ln(50\sqrt{1.5})\approx 4.115\,\text{s} < 5\,\text{s}$（精细扫描 $[3.0, 4.0]$ 测得 $t_s\in [3.053, 4.065]\,\text{s}$）。因此按 $\zeta\ge 0.50$ 边界，精确可行域区间为 **$\mathcal{F}=[3.0,\ 4.0]$**。（4）由于 $K=4.0$ 贴着阻尼边界擦边而过，若软目标偏好低超调与平滑响应，满意域倾向取在靠左些的 $K\in [3.0, 3.5]$（例如 $K=3.0$ 时 $M_p=10.85\%,\,t_s\approx 3.41\,\text{s}$，既达 $K_v=1.5$ 又留有充分超调余量）。
:::

:::diagram{id="4-1-interactive-overview-diag" ref="4-1-interactive-overview" caption="单元 4-1 知识结构全景总览：任务表达卡、指标角色与可行域分层"}
:::

:::symbols{title="本讲核心符号与物理量速查"}
P_h,\,L_h | 客船航向受控对象传递函数与含增益基准开环函数 | —
P_p,\,L_p | 船载稳定平台受控对象传递函数与高增益基线开环函数 | —
\mathcal{F},\,\mathcal{S},\,\mathcal{O} | 可行域、满意域与最优域三层参数集合 | —
J_{\mathrm{ISE}},\,J_{\mathrm{IAE}} | 归一化阶跃下的误差平方积分与绝对值误差积分 | \text{s}
J_{\mathrm{ITAE}} | 归一化阶跃下的时间加权绝对误差积分（严罚长拖尾） | \text{s}^2
\zeta_{\min} | 二阶可行域对应的阻尼比下界 | —
\sigma_{\min} | 二阶可行域对应的闭环实部衰减速度下界 | \text{s}^{-1}
\omega_c | 开环截止频率 | \text{rad/s}
\gamma | 开环相角裕度 | ^\circ
t_s | 闭环 $\pm 2\%$ 稳态带调节时间 | \text{s}
:::

**带着任务表达卡走进下一讲**：在 4-1 这里，我们还没有为客船正式选定并整定出控制器，只把「谁是底线、谁可妥协、哪块区域合法」刻进了任务表达卡。可一旦带着客船这张卡——既嫌 $31.95\%$ 超调太大，又盼把 $83\,\text{s}$ 砍半——走到工程柜台前：P、PI、PD、PID、超前、滞后、超前-滞后、前馈整整八种结构摆成一排，**到底按哪条频域决策树先挑谁，又能用哪套可手算的解析公式定出第一组初值？** 下一讲（**4-2｜控制器选型与单结构整定**）立即让这些结构在客船主案例上同台实测，用真实数据暴露每种单一结构的收益与天花板！
