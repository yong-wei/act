<!-- handout-edition: interactive -->
<!-- step-sync: step-01 -->
<!-- pdf-replace: # 4-9 带约束多目标参数寻优、反例交叉核验与工程安全决策 -->
# 4-9 一体化实践：约束多目标寻优、AI 交叉验证与工程安全裁决（考核 6）

<!-- pdf-replace: 经历了第 4 章前几节的物理建模回顾、三频段回路成形、三层控制结构选型、解析初设基准建立以及虚实偏差多源归因，本节收束于**固定结构下的带约束多目标参数寻优、候选方案反例交叉排查与工程安全决策**。 -->
经历了第四单元前置课次的物理建模回顾、三频段回路成形、三层控制结构选型、无工具手写初设（考核 5）以及虚实偏差多源归因，现在迈入第四单元的终局收官实践——**考核 6：固定结构下的带约束多目标参数寻优、AI 候选方案反例交叉排查与教师安全裁决收束**。

<!-- step-sync: step-02 -->
工程实践绝不是单一追求“超调更小、上升更快”的无约束数值竞赛，而是在严格守住相角裕度、灵敏度峰值、高频噪声放大与物理执行幅度/变化率五道硬边界的前提下，在相互冲突的控制目标之间做出透明、可审计、可追溯的权衡裁决。

<!-- step-sync: step-03 -->
<!-- pdf-exclude-line -->
> **课前自检**：什么叫多目标优化中的非支配解？为什么对含零点的超前网络常先采用光滑参考指令再校核变化率？灵敏度峰值过高通常对应 Nyquist 曲线与临界点怎样的距离？

---

<!-- step-sync: step-04 -->
<!-- pdf-replace: ## 一、第 4 章综合设计全流程贯通 -->
## 一、第四单元全动作链贯通与考核 6 分维度独立评分规范

<!-- pdf-replace: ### 1.1 “六步综合设计链路”收束位置 -->
### 1.1 第四单元“六步全动作链”收束位置

<!-- pdf-replace: 本节将第 4 章全部设计动作串成闭环：① **任务与硬约束数学化** $\to$ ② **三频段回路成形与三层架构定位** $\to$ ③ **串联/PID 解析初设基准确定** $\to$ ④ **虚实残差与延时容限归因** $\to$ ⑤ **复用热启动锚点的约束多目标寻优** $\to$ ⑥ **反例交叉排查与工程安全定型**。 -->
考核 6 将第四单元全部动作串成闭环：① **任务与硬约束数学化** $\to$ ② **三频段回路成形与三层架构定位** $\to$ ③ **串联/PID 初设实现与无工具手写基准锁定（考核 5）** $\to$ ④ **虚实残差与延时容限归因** $\to$ ⑤ **复用热启动锚点的约束多目标寻优** $\to$ ⑥ **AI 反例交叉排查与安全终局裁决（考核 6）**。

<!-- pdf-exclude-start -->
### 1.2 考核 6 分项独立评分契约与课外阶段二直通机制

按照单元考核设计，考核 6 满分 **$7.00$ 分**，实行严格双维度独立评价（互不替代、拒绝单维分数机械复制）：

- **CO3（工程设计与权衡，$3.00$ 分）**：考核能否锁定可复用结构锚点、精确求解全部五项工程硬约束可行域、构造非支配 Pareto 前沿并依据场景优先级权衡给出选型理由；
- **CO4（人机分工与反例裁决，$4.00$ 分）**：考核能否在统一物理口径下对 AI 生成候选方案执行“高频噪声放大—慢极点漂移—联合参数摄动”三步反例排雷，明确拦截缺陷方案并填写可审计安全裁决签署单。

> **当堂留痕、阶段二直接复用契约**：考核 6 课堂产生的约束寻优参数快照、反例交叉排查记录与教师安全裁决签署单，直接作为后续课外**阶段二自主系统综合设计**的合规输入证据，不另设额外冗长书面报告。
<!-- pdf-exclude-end -->

---

<!-- step-sync: step-05 -->
## 二、邮轮航向固定结构带约束寻优与真实 Pareto 前沿

### 2.1 模型结构固定与统一光滑变化率验收口径

延续大型邮轮航向标称传递函数 $G_{\mathrm{cruise}}(s)=\frac{0.4}{s(4s+1)}$，并在 $+30\%$ 吃水时间常数漂移工况 $T=4.0\to 5.2\,\text{s}$（即 $G_{\mathrm{drift}}(s)=\frac{0.4}{s(5.2s+1)}$）下同口径复核。控制器固定采用热启动对消慢极点锚点 $T_z=4.0\,\text{s}$ 的一阶串联超前网络：

$$
C(s) = K\,\frac{4s+1}{T_p s + 1}, \qquad K \in [0.6,\; 2.4]\;(\Delta K = 0.05),\quad T_p \in [0.35,\; 1.25]\;(\Delta T_p = 0.05). \tag{4-9-1}
$$

**统一光滑输入与双口径变化率验收**：若直接对含高阶零点的超前环节输入理想数学阶跃，控制器高频直通通道将在 $t=0$ 引发物理不可实现的无限大变化率脉冲。因此全组统一施加平滑参考指令 $r(t)=1-e^{-2t}$（即 $R(s)=\frac{2}{s(s+2)}$），使控制初值 $u(0)=0$ 且 $\dot{u}(t)$ 全程连续有界（时域离散差分统一按 $\Delta t=0.002\,\text{s}$、积分窗口 $[0,25]\,\text{s}$ 核算），并同步以解析初值公式校核 $t=0^+$ 精确初始变化率：

$$
\lvert \dot{u}(0^+) \rvert = \lim_{s\to\infty} s^2 U(s) = \lim_{s\to\infty} s^2\,\frac{C(s)}{1+C(s)G(s)}\cdot \frac{2}{s(s+2)} = \frac{8K}{T_p}. \tag{4-9-2}
$$

<!-- step-sync: step-06 -->
<!-- pdf-exclude-line -->
> **课堂快投提示**：遇到离散差分峰值略低于物理上限的候选解时，应如何判定其是否真正满足变化率硬约束？闭票后再揭晓双口径实例。

### 2.2 五项硬约束可行域

对全体 $37\times 19 = 703$ 组网格候选参数同时施加以下 **5 项工程硬约束**（所有相角裕度 $\gamma$ 均通过连续交越频率求根算得）：

1. $\gamma \ge 48^\circ$（充足稳态阻尼与延时抗扰裕度）；
2. $M_s = \max_\omega \lvert S(j\omega)\rvert \le 1.60$（抑制中频局部灵敏度放大）；
3. 高频控制灵敏度 $\lvert CS\rvert_{\mathrm{hf}} = \max_{\omega\in[10,\, 316.23]} \lvert C(j\omega)S(j\omega)\rvert \le 25$（压制高频传感噪声放大）；
4. 执行器指令幅值 $\lvert u(t)\rvert \le 10.0$；
5. 执行器变化率全口径约束 $\max\{\lvert\dot{u}\rvert_{\mathrm{grid}},\; \frac{8K}{T_p}\} \le 25.0$。

<!-- step-sync: step-07 -->
### 2.3 双口径防漏检实例与 88 组严格非支配前沿

**双口径防漏检效果显著**：网格内例如 $(K=2.35,\; T_p=0.75)$ 的候选解，其离散中点差分峰值仅为 $24.9895 < 25$，极易在粗略差分验收中侥幸过关；但解析初始斜率式 (4-9-2) 精确算出 $8\times 2.35/0.75 = 25.0667 > 25$，予以自动剔除（同时保留等号临界点 $(1.25, 0.40)$ 其斜率恰好等于 $25.0000$）。最终 $703$ 组候选中共有 **$576$ 组满足全部 5 项硬约束**；进而在误差加权指标 $\mathrm{ITAE}=\int_0^{25} t\lvert r(t)-y(t)\rvert\,\mathrm{d}t$ 与控制能耗指标 $J_u=\int_0^{25} u^2(t)\,\mathrm{d}t$ 上作严格非支配筛选，精确收敛出 **$88$ 组真实 Pareto 前沿解**（表 4-9-1 与图 4-9-1）。

| 代表方案 $(K, T_p)$ | Pareto 性质 | 名义 $\gamma$ / $M_s$ | $\mathrm{ITAE}$ | 能耗 $J_u$ | $\lvert u\rvert_{\max}$ / $\lvert\dot{u}\rvert_{\max}$(解析) | $\lvert CS\rvert_{\mathrm{hf}}$ | $+30\%T$ 漂移 $\gamma$ / $\sigma\%$ |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **S1 舒适前沿解** $(0.80, 1.20)$ | 是（合法） | $70.14^\circ$ / $1.220$ | $9.0525$ | $3.8315$ | $1.57$ / $5.33$ | $2.67$ | $65.18^\circ$ / $5.78\%$ |
| **S2 均衡推荐解** $(1.20, 0.80)$ | 是（合法） | $70.14^\circ$ / $1.220$ | $4.3478$ | $9.4859$ | $2.90$ / $12.00$ | $6.00$ | $66.67^\circ$ / $5.34\%$ |
| **S3 敏捷前沿解** $(1.70, 0.55)$ | 是（合法） | $70.57^\circ$ / $1.215$ | $2.3250$ | $20.7797$ | $4.86$ / $24.73$ | $12.36$ | $68.59^\circ$ / $4.53\%$ |
| **越界激进解** $(2.20, 0.45)$ | 否（淘汰） | $69.63^\circ$ / $1.226$ | $1.5164$ | $35.3269$ | $6.77$ / **$39.11>25$** | $19.56$ | $68.86^\circ$ / $4.22\%$ |

**表 4-9-1** 邮轮航向固定结构约束寻优典型 Pareto 前沿解（S1/S2/S3）与越界淘汰解全指标定量对比（注：图 4-9-1(c) 图例括号内给出 $\Delta t=0.002\,\text{s}$ 网格差分峰值 $5.32, 11.96, 24.64, 38.96$，表中同时列出 $t=0^+$ 解析初始变化率 $\frac{8K}{T_p}=5.33, 12.00, 24.73, 39.11$）。

**工程权衡解读**：S1 能耗最低、操舵最柔和但追踪误差偏大；S3 将 $\mathrm{ITAE}$ 压降至 $2.3250$ 却已紧贴 $\lvert\dot{u}\rvert\le 25$ 红线（解析初始变化率达 $24.7273$，毫无面对海况加剧的物理余量）；**S2（$K=1.20,\; T_p=0.80$）** 将舵速控制在安全线一半以下、高频抑噪 $\lvert CS\rvert_{\mathrm{hf}}=6.00 \ll 25$ 且漂移后超调仅 $5.34\%$，是兼顾安全余量与跟踪响应的最佳推荐主选方案。

<!-- step-sync: step-08 -->
![邮轮五硬约束可行域、88组非支配Pareto前沿与+30%漂移舵速验证](../media/processed/4-9-fig-01-constrained-opt-and-pareto.webp)

**图 4-9-1** 邮轮带约束多目标寻优实证：（a）$703$ 组网格中 $576$ 组五约束可行域与 $88$ 组非支配脊线；（b）$\mathrm{ITAE}$ vs $J_u$ 真实 Pareto 前沿与越界激进解淘汰位置；（c）$+30\%$ 吃水漂移下的舵速时域差分峰值校验曲线。

---

<!-- step-sync: step-09 -->
<!-- pdf-replace: ## 三、AI 候选方案“三步反例排雷”交叉验证 -->
## 三、AI 候选方案“三步反例排雷”交叉验证（CO4 核心实战）

在寻优工程中，AI 助手常会给出看似具备 $50^\circ$ 以上优异名义相角裕度的推荐方案。必须执行“**高频抑噪 $\lvert CS\rvert_{\mathrm{hf}}$ 核验 $\to$ 慢极点对消漂移核验 $\to$ 最坏联合摄动核验**”三步排雷（图 4-9-2）：

1. **反例 A（高频噪放爆表与未对消慢极点漂移，$C_A(s)=2.5\frac{s+1}{0.05s+1}$）**：
   - 在邮轮对象未光滑阶跃基准下，AI 方案呈现名义 $\gamma=51.70^\circ,\; M_s=1.263$ 达标假象（看似还算充裕）；
   - **排雷证据一**：该超前环节高频增益比达 $2.5\times (1/0.05)=50$，致使 $[10,\; 316.23]\,\text{rad/s}$ 高频控制灵敏度飙至 **$\lvert CS\rvert_{\mathrm{hf}} = 49.903 > 25$**（阶跃瞬间控制量由 $0$ 跃至 $50.0$，变化率含理想阶跃冲击项；跳变后解析右导数为 $-950.0$，按 $\Delta t=0.002\,\text{s}$ 步长计算的首区间差分幅值约为 $931.49$），实际传感噪声将被急剧放大近 $50$ 倍；
   - **排雷证据二**：其分子零点 $(s+1)$ 漏消了对象固有的 $(4s+1)$ 慢极点，一旦遭遇 $+30\%$ 吃水时间常数漂移，超调立恶化至 **$25.18\%$**，且首次持续进入 $\pm 2\%$ 误差带的调节时间拉长至 **$18.11\,\text{s}$**（精确值 $18.112\,\text{s}$）。
2. **反例 B（名义高裕度掩盖的联合摄动崩溃，$C_B(s)=2.8\frac{1.5s+1}{0.05s+1}$）**：
   - 面对驱逐舰标称对象 $G_{\mathrm{dest}}(s)=\frac{1.2}{s(1.5s+1)(0.2s+1)}$，AI 方案表面拥有 **$\gamma=51.85^\circ$（超过 $50^\circ$）**、$M_s=1.562$、超调 $15.97\%$ 优异单点指标；
   - **排雷证据**：高速机动下对象同时发生 $+25\%$ 增益漂移、$+30\%$ 主惯性漂移，并叠加 $\tau_s=0.15\,\text{s}$ 舵机寄生惯性后，连续交越求根相角裕度瞬间崩塌至 **$\gamma=29.52^\circ$（跌破 $30^\circ$ 危险线）**、灵敏度峰值急窜至 **$M_s=2.608$（深入 $M_s=2.2$ 禁忌圆内部）**、阶跃超调暴增至 **$46.62\%$**（且高频控制灵敏度 $\lvert CS\rvert_{\mathrm{hf}}=83.833$）。

<!-- pdf-replace: ![AI反例A噪放与反例B联合摄动崩溃及工程安全决策闭环](../media/processed/4-9-fig-02-textbook.webp) -->
![AI反例A噪放与反例B联合摄动崩溃及考核6闭环流程](../media/processed/4-9-fig-02-ai-cross-check-and-signoff.webp)

<!-- pdf-replace: **图 4-9-2** 候选方案交叉排查与工程决策闭环：（a）反例 A 高频 $\lvert CS\rvert_{\mathrm{hf}}=49.90$ 越限与慢极点拖尾隐患；（b）反例 B 名义 $\gamma=51.85^\circ$ vs 联合摄动 $\gamma=29.52^\circ, M_s=2.608$ 穿过禁忌圆崩溃对比；（c）约束多目标寻优与三步反例核验工程闭环。 -->
**图 4-9-2** AI 候选交叉排查与考核 6 收束：（a）反例 A 高频 $\lvert CS\rvert_{\mathrm{hf}}=49.90$ 越限与慢极点拖尾隐患；（b）反例 B 名义 $\gamma=51.85^\circ$ vs 联合摄动 $\gamma=29.52^\circ, M_s=2.608$ 穿过禁忌圆崩溃对比；（c）考核 6 安全裁决闭环与 CO3/CO4 评分链。

---

<!-- step-sync: step-10 -->
<!-- pdf-replace: ## 四、工程方案综合定型结论与线性理论适用边界声明 -->
## 四、考核 6 教师安全裁决收束签署单与边界声明

<!-- pdf-replace: 综合本节优化与交叉核验结果，将主选方案参数、驳回反例证据与已知物理边界汇总为表 4-9-2 所示工程定型结论： -->
每位学生提交考核 6 终局成果时，必须按以下标准格式当堂签署安全裁决收束单（表 4-9-2，证据直接复用于课外阶段二）：

<!-- pdf-replace: | 定型栏目 | 核心结论与定量依据 | -->
| 裁决栏目 | 填写要求与核心定量依据 |
| --- | --- |
<!-- pdf-replace: | **1. 推荐采纳方案** | 采纳 Pareto 前沿均衡解 **S2（$K=1.20, T_p=0.80$）**，固定锚点 $T_z=4.0\,\text{s}$；名义 $\gamma=70.14^\circ,\; M_s=1.220,\; \lvert CS\rvert_{\mathrm{hf}}=6.00,\; \lvert\dot{u}\rvert_{\max}=12.00$，兼顾能耗与鲁棒性 | -->
| **1. 推荐采纳方案（CO3）** | 采纳 Pareto 前沿均衡解 **S2（$K=1.20, T_p=0.80$）**，固定锚点 $T_z=4.0\,\text{s}$；名义 $\gamma=70.14^\circ,\; M_s=1.220,\; \lvert CS\rvert_{\mathrm{hf}}=6.00,\; \lvert\dot{u}\rvert_{\max}=12.00$，兼顾能耗与鲁棒性 |
<!-- pdf-replace: | **2. 驳回越界解与反例 A/B** | 驳回越界解（$\lvert\dot{u}\rvert_{\max}=39.11>25$）；驳回 AI 反例 A（$\lvert CS\rvert_{\mathrm{hf}}=49.903>25$，漂移后超调 $25.18\%, t_s=18.11\,\text{s}$）；驳回 AI 反例 B（联合摄动后 $\gamma=29.52^\circ<30^\circ, M_s=2.608>2.2, \sigma\%=46.62\%$） | -->
| **2. 驳回越界解与反例 A/B（CO4）** | 驳回越界解（$\lvert\dot{u}\rvert_{\max}=39.11>25$）；驳回 AI 反例 A（$\lvert CS\rvert_{\mathrm{hf}}=49.903>25$，漂移后超调 $25.18\%, t_s=18.11\,\text{s}$）；驳回 AI 反例 B（联合摄动后 $\gamma=29.52^\circ<30^\circ, M_s=2.608>2.2, \sigma\%=46.62\%$） |
| **3. 已知残余风险与线性理论边界** | 当外界突现强海况风暴流迫使控制指令持续顶至物理极限，或存在显著未建模低速机构摩擦与非理想开关特性时，纯线性多目标设计将触及理论适用天花板，此时必须转入第五单元非线性边界分析及抗越界保护策略加以兜底 |

<!-- pdf-replace: **表 4-9-2** 邮轮航向优化方案综合定型、反例驳回与线性边界声明汇总表。 -->
**表 4-9-2** 考核 6 教师安全裁决收束标准签署单（兼作课外阶段二合规输入真源）。

**参考教材与规范依据**：
- Karl Johan Åström, Richard M. Murray. *Feedback Systems: An Introduction for Scientists and Engineers* (2nd ed.). Princeton University Press, 2021.
- Gene F. Franklin, J. David Powell, Abbas Emami-Naeini. *Feedback Control of Dynamic Systems* (8th ed.). Pearson, 2019.
- Richard C. Dorf, Robert H. Bishop. *Modern Control Systems* (14th ed.). Pearson, 2022.

---

<!-- step-sync: step-11 -->
## 附录：Octave 代表方案与 AI 反例复算脚本

完整验证脚本 `lab_4_9_pareto_and_crosscheck.m` 如下，可在 GNU Octave 命令行一键复核代表方案 S1/S2/S3、越界解与反例 A/B 的连续交越相角裕度、$M_s$、高频 $\lvert CS\rvert_{\mathrm{hf}}$ 及漂移超调指标：

```matlab
% lab_4_9_pareto_and_crosscheck.m
clear; clc;

function [pm, Ms, cshf, os, ts] = eval_ctrl(numC, denC, numG, denG, smoothed_r)
  numL = conv(numC, numG); denL = conv(denC, denG);
  Ljw = @(w) polyval(numL, 1i*w) ./ polyval(denL, 1i*w);
  wc = fzero(@(w) abs(Ljw(w)) - 1.0, [0.02, 20.0]);
  ph = angle(Ljw(wc)) * 180/pi; if ph > 0, ph = ph - 360; end
  pm = 180 + ph;
  w = logspace(-2, log10(316.23), 2500);
  H = Ljw(w); S = 1 ./ (1 + H); C = polyval(numC, 1i*w) ./ polyval(denC, 1i*w);
  Ms = max(abs(S));
  cshf = max(abs(C(w >= 10.0) .* S(w >= 10.0)));
  % Construct continuous state-space for T(s) = numL / (denL + numL) using exact ZOH discretization
  m = length(denL) - 1; nL = [zeros(1, length(denL)-length(numL)), numL];
  denCL = denL + nL;
  if smoothed_r
    % Y(s)/step = numL*2 / (denCL * (s+2))
    numY = 2 * nL; denY = conv(denCL, [1, 2]);
  else
    numY = nL; denY = denCL;
  end
  numY = [zeros(1, length(denY)-length(numY)), numY];
  % Observable companion ODE integration dt=0.002 over [0,25]
  a = denY(2:end) / denY(1); b = numY(2:end) / denY(1);
  ord = length(a); A = [-a(:), [eye(ord-1); zeros(1, ord-1)]]; B = b(:);
  dt = 0.002; N = round(25.0/dt) + 1; t = (0:N-1)*dt;
  Ad = expm(A*dt); Bd = A \ ((Ad - eye(ord)) * B);
  x = zeros(ord, 1); y = zeros(N, 1);
  for k = 1:N, y(k) = x(1); x = Ad*x + Bd*1.0; end
  os = (max(y) - 1.0) * 100.0;
  idx = find(abs(y - 1.0) > 0.02);
  if isempty(idx), ts = 0; elseif idx(end)+1 <= N, ts = t(idx(end)+1); else, ts = t(idx(end)); end
end

numG0 = 0.4; denG0 = [4, 1, 0]; denGd = [5.2, 1, 0];
for row = {{'S1', 0.80, 1.20}, {'S2', 1.20, 0.80}, {'S3', 1.70, 0.55}, {'Infeas', 2.20, 0.45}}
  r = row{1}; K = r{2}; Tp = r{3};
  [pm0, Ms0, cs0] = eval_ctrl([4*K, K], [Tp, 1], numG0, denG0, true);
  [pmd, ~, ~, osd] = eval_ctrl([4*K, K], [Tp, 1], numG0, denGd, true);
  fprintf('%-7s: du0=%.2f | NOM PM=%.2f, Ms=%.3f, CShf=%.2f | DRIFT PM=%.2f, OS=%.2f%%\n', ...
          r{1}, 8*K/Tp, pm0, Ms0, cs0, pmd, osd);
end
[pmA0, MsA0, csA0] = eval_ctrl([2.5, 2.5], [0.05, 1], numG0, denG0, false);
[pmAd, ~, ~, osAd, tsAd] = eval_ctrl([2.5, 2.5], [0.05, 1], numG0, denGd, false);
fprintf('AI_A: NOM PM=%.2f, Ms=%.3f, CShf=%.3f | DRIFT PM=%.2f, OS=%.2f%%, ts=%.3fs\n', pmA0, MsA0, csA0, pmAd, osAd, tsAd);

denGd0 = conv([1,0], conv([1.5,1], [0.2,1]));
denGd1 = conv([1,0], conv([1.95,1], conv([0.2,1], [0.15,1])));
[pmB0, MsB0, ~, osB0] = eval_ctrl([4.2, 2.8], [0.05, 1], 1.2, denGd0, false);
[pmBd, MsBd, csBd, osBd] = eval_ctrl([4.2, 2.8], [0.05, 1], 1.5, denGd1, false);
fprintf('AI_B: NOM PM=%.2f, Ms=%.3f, OS=%.2f%% | DRIFT PM=%.2f, Ms=%.3f, OS=%.2f%%, CShf=%.3f\n', ...
        pmB0, MsB0, osB0, pmBd, MsBd, osBd, csBd);
```

<!-- step-sync: step-12 -->
<!-- pdf-exclude-line -->
> **考核复盘自检**：请独立完成本页三道中性复盘题，闭票后再对照课堂基准讲评与考核 6 签署单。

<!-- step-sync: step-13 -->
<!-- pdf-exclude-line -->
> **第四单元收官与衔接**：至此第四单元“约束综合—虚实归因—多目标裁决”全部闭环，下一步进入第五单元非线性系统特征分析与工程边界（饱和、死区、齿隙与抗积分饱和）。
<!-- interactive-upgrade-2026 -->
<!-- pdf-exclude-start -->
---

## 约束多目标 PID 实时权衡实验台

切换三组比例、积分与微分整定参数，同步比较稳态精度、阶跃超调量、调节时间与相角裕度之间的多目标约束权衡：{{param|4-9-pid-lab|kp=2.0,ki=0.3,kd=0.8|保守低冲击（Kp=2, Ki=0.3, Kd=0.8）}}、{{param|4-9-pid-lab|kp=3.5,ki=0.6,kd=1.4|均衡多目标解（Kp=3.5, Ki=0.6, Kd=1.4）}}、{{param|4-9-pid-lab|kp=6.0,ki=1.8,kd=0.5|激进高超调警示（Kp=6, Ki=1.8, Kd=0.5）}}。

关键概念速查：{{tip|光滑变化率约束|除幅值限幅外还需限制相邻控制拍之间执行指令的跳变速度，防止阀体或舵机因高频冲击产生机械磨损。}}、{{tip|实用滤波微分|在微分通道串联一阶低通滤波器以封顶高频增益上限，避免传感器高频白噪声被无限放大。}}、{{tip|工程安全裁决|当算法推荐方案触及执行器物理极限或相位安全红线时，总师必须依据安全优先原则拒绝激进解并留存降级预案。}}。

:::lab{id="4-9-pid-lab" scene="compensator_design_lab" controllerKind="pid" title="约束多目标 PID 整定与安全裕度权衡实验台" caption="调节 Kp、Ki、Kd，同步查看闭环阶跃响应超调、相角裕度与控制强度权衡。" plantNum="1" plantDen="2.4,1.4,1" params="kp=3.5,ki=0.6,kd=1.4" gainRange="1,15,0.5" timeHorizon="12"}
preset: 保守低冲击 | kp=2.0,ki=0.3,kd=0.8 | 执行动作平缓、裕度充足，调节过程略长
preset: 均衡推荐解 | kp=3.5,ki=0.6,kd=1.4 | 兼顾收稳速度、抑超调与鲁棒相角裕度
preset: 激进警示解 | kp=6.0,ki=1.8,kd=0.5 | 积分偏强微分偏弱，诱发大幅超调与控制透支风险
:::

:::derivation{id="4-9-filtered-pid-deriv" title="三步推演：实用滤波 PID 如何封顶高频噪声放大倍数"}
step: 第 1 步 · 写出理想并行 PID 结构 | C_{\mathrm{id}}(s) = K_p + \frac{K_i}{s} + K_d s | 高频下幅值随 ω 线性发散趋近无穷大
step: 第 2 步 · 为微分项串联一阶低通滤波 | C(s) = K_p + \frac{K_i}{s} + \frac{K_d s}{1 + T_f s} | 通常取滤波常数 Tf = Kd/(N·Kp)，其中 N 取 5～20
step: 第 3 步 · 计算高频极限增益上限 | \lim_{\omega\to\infty} \lvert C(j\omega)\rvert = K_p + \frac{K_d}{T_f} = (1 + N)K_p | 有效锁死传感器高频噪声向执行机构传播的峰值倍率
:::

:::deepdive{id="dd-4-9-ai-audit" title="工程深潜：复核智能寻优候选参数时的三步安全排雷" summary="绝不直接采信最优目标函数值，先核物理限幅，再核延时裕度，最后核噪声增益。"}
当数值优化器给出看似惊艳的超低误差积分参数时，必须依次核验三关：第一关核对阶跃起始拍的控制峰值与变化率是否突破执行器硬限位；第二关核对叠加实测延迟后的剩余相角裕度是否守住底线；第三关检查高频灵敏度与微分增益是否把传感器噪点放大成机械颤振。
:::

:::quickcheck{id="qc-4-9-integral-risk" title="安全裁决自检 · 积分增益盲目加大的典型风险"}
prompt: 在已存在限幅与相角滞后的二阶受控对象上，若为更快压平稳态误差而盲目把积分增益 $K_i$ 提高数倍，最可能引发哪类不良后果？
option: A | 系统相位裕度大幅提升，彻底消除振荡
option: B | 低频额外滞后与积分累积加剧，造成显著超调、长尾晃动甚至触发失稳
option: C | 执行器高频变化率自动归零
option: D | 系统阶数从二阶降为一阶
answer: B
explanation: 积分环节自带 $-90^\circ$ 相位滞后，过大积分增益抬高其影响频段，削减相角裕度并加剧超调与饱和拖尾。
:::

:::quickcheck{id="qc-4-9-diff-filter" title="实现规范自检 · 微分通道串联一阶低通的主要目的"}
prompt: 在工业实用 PID 控制器中，为微分项串联一阶低通滤波环节 $1/(1+T_f s)$ 的核心工程目的是什么？
option: A | 把系统改成纯开环控制
option: B | 限制高频段增益发散，抑制测量高频噪声并保护执行机构
option: C | 消除所有稳态位置误差
option: D | 使系统在原点处再增加一个积分极点
answer: B
explanation: 理想微分高频幅值无界上升，加一阶滤波可将高频增益封顶在有限倍数，防止毛刺噪声冲击执行器。
:::
<!-- pdf-exclude-end -->
