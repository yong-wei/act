<!-- handout-edition: interactive -->
<!-- step-sync: step-01 -->
<!-- pdf-replace: # 4-8 自平衡车虚实偏差多源归因与延时容限诊断 -->
# 4-8 一体化实践：Car Lab 虚实偏差归因与 AI 协同诊断实战

<!-- pdf-replace: 即使在标称模型上完成了控制器解析初设，许多设计一旦接入真实硬件样机与蓝牙遥测数据，实测曲线仍可能出现预期之外的偏置抖动、滞后过冲甚至闭环失稳。从理论传递函数走向物理样机的关键能力，正是在不盲从“调大增益即可提速”建议的前提下，科学定位理想仿真与物理实测之间的**结构性偏差根因**。 -->
在考核 5 中完成无工具手写初设并锁定参数后，许多设计在理想标称模型上看似“完美收官”，可一旦接入真实硬件平台与蓝牙遥测数据，实测曲线却往往出现预期之外的偏置抖动、滞后过冲甚至闭环失稳。从理论传递函数走向物理样机的关键能力，正是在不盲从 AI“调大增益即可提速”建议的前提下，科学定位理想仿真与物理实测之间的**结构性偏差根因**。

<!-- step-sync: step-02 -->
<!-- pdf-replace: 本节围绕 **Car Lab 智能平衡车 80 帧实测遥测数据与教学机理剥离模型**，串联船舶吃水漂移与舵机寄生惯性跨对象偏差，展开规范的“虚实残差归因—延时容限量化—激进方案反例诊断”。 -->
本专题聚焦第四单元一体化实践第 2 讲：**基于 Car Lab 智能平衡车 80 帧实测遥测数据与教学机理剥离模型，串联船舶吃水漂移与舵机寄生惯性跨对象偏差，开展规范的“虚实残差归因—延时容限量化—AI 激进方案反例诊断”实战**。

<!-- step-sync: step-03 -->
<!-- pdf-exclude-line -->
> **课前自检**：实测倾角相对于固定直立偏置参考角的离散幅度，是否可直接等同于动力学模型轨迹预测误差？存在纯传输滞后时，开环相角会随频率如何变化？

---

<!-- step-sync: step-04 -->
## 一、三层边界澄清：实车实测、教学剥离模型与船舶域迁移

开展虚实偏差诊断前，首要原则是**严禁混淆不同口径的物理数据与仿真模型**。必须清晰划定以下三类证据界限：

<!-- pdf-replace: 1. **Car Lab 实测蓝牙遥测基准（真实硬件物理采样）**：源自桌面平衡车真实运行区间，以完整连续运行状态（80 帧连续采样，历时 $16.645\,\text{s}$）记录车体倾角序列； -->
1. **Car Lab 实测蓝牙遥测基准（真实硬件物理采样）**：源自桌面平衡车真实运行区间，以完整连续运行状态（80 帧连续采样，历时 $16.645\,\text{s}$）记录车体倾角序列；自动化专业可选用实车蓝牙联调，电气专业通过数字孪生端与统一实测数据集等价完成同一诊断链路；
2. **Car Lab 教学线性机理剥离模型（理论因果拆解）**：为了在经典线性框架下孤立定量剥离“微分滤波时间常数、采样/蓝牙延时、增益漂移”三项要素各自贡献，课堂采用理想倒立摆教学传递函数 $P_{\mathrm{car}}(s)=\frac{1}{s^2-1}$ 进行受控参数剥离实验（明确其与包含完整非线性的实车多体动力学之间的模型抽象距离，不可把实车动态偏移误当成简化线性模型的轨迹预测误差）；
3. **船舶对象域迁移失配验证（参数 drift 与阶次漏建模）**：分别在大型邮轮吃水时间常数漂移（$T=4.0\to 5.2\,\text{s}$）与驱逐舰舵机未建模寄生惯性（$\tau_s=0.15\,\text{s}$）场景下，同口径检验标称设计向真实工况外推时的性能退化规律。

---

<!-- step-sync: step-05 -->
## 二、Car Lab 实测残差统计与机理三因素逐层剥离

### 2.1 实车 80 帧遥测统计与“偏置残差”口径界定

以标准采样文件记录的 Car Lab 连续运行 80 帧倾角数据为统一基准，首先区分**原始倾角波动**与**相对后台直立偏置参考角的残差**：

- **原始倾角统计**：全段 80 帧原始倾角均值为 $-2.3951^\circ$，均方根值为 **$\mathrm{RMS}=3.9282^\circ$**，观测极值区间为 **$[-11.82^\circ,\; +8.32^\circ]$**；
<!-- pdf-replace: - **固定直立偏置残差**：取标定直立参考基准为 $\theta_{\mathrm{bias}}=-2.012^\circ$，计算逐帧相对残差 $\Delta\theta_k=\theta_k-\theta_{\mathrm{bias}}$，得残差均值为 $-0.3831^\circ$，均方根误差为 **$\mathrm{RMSE}=3.1371^\circ$**，波动范围 **$[-9.8052^\circ,\; +10.3345^\circ]$**。 -->
- **固定直立偏置残差**：取平台后台校准直立参考基准为 $\theta_{\mathrm{bias}}=-2.012^\circ$，计算逐帧相对残差 $\Delta\theta_k=\theta_k-\theta_{\mathrm{bias}}$，得残差均值为 $-0.3831^\circ$，均方根误差为 **$\mathrm{RMSE}=3.1371^\circ$**，波动范围 **$[-9.8052^\circ,\; +10.3345^\circ]$**。

> **口径防呆警告**：$\mathrm{RMSE}=3.1371^\circ$ 反映的是实车运行倾角相对固定物理校准基准角度 $-2.012^\circ$ 的离散散布幅度，**不可将这一静态偏置残差直接等同于动力学模型轨迹预测误差**。

<!-- step-sync: step-06 -->
<!-- pdf-exclude-line -->
> **课堂快投提示**：观察实测偏置残差与三因素剥离曲线后，先独立评估“盲目调大 PD 增益压缩误差”在存在硬件滞后时的影响，闭票后再揭晓定量对照。

### 2.2 教学线性模型上的三因素剥离定量规律

在教学线性对象 $P_{\mathrm{car}}(s)=\frac{1}{s^2-1}$ 上以初角 $\theta_0=5^\circ$（$\dot{\theta}_0=0$）依次叠加工程真实非理想要素（图 4-8-1(b) 与表 4-8-1）：

1. **理想 PD 基准**：选用 $C_0(s)=10+3\sqrt{2}\,s\approx 10+4.2426s$，剪切频率 $\omega_c=4.5571\,\text{rad/s}$，相角裕度 $\gamma=62.65^\circ$，理论纯延时容限高达 **$\tau_{\max}=0.240\,\text{s}$**，初始扰动恢复仅出现 $4.32\%$ 轻微反向过调（下冲）；
2. **引入物理可行高频滤波（$N=10$，滤波时间常数 $\tau_f=k_d/(10\,k_p)\approx 0.0424\,\text{s}$）**：实用控制器 $C_{\mathrm{base}}(s)=10+\frac{3\sqrt{2}\,s}{0.04243s+1}$ 将延时容限略微收窄至 **$\tau_{\max}=0.198\,\text{s}$（$197.9\,\text{ms}$）**，名义 $\omega_c=4.7997\,\text{rad/s},\; \gamma=54.43^\circ$；
3. **叠加 $30\,\text{ms}$ 采样/传输滞后**：交越相角因 $-\omega_c\tau_d$ 扣减约 $8.25^\circ$，有效相角裕度立即跌至 **$\gamma_{\mathrm{eff}}=46.18^\circ$**；
4. **再叠加 $-15\%$ 开环增益跌落**：有效相角裕度进一步微降至 **$\gamma_{\mathrm{eff}}=45.58^\circ$**；若同时存在恒定负载力矩偏置 $d_u$，$-15\%$ 增益缩水会使系统静态抗偏刚度同步减弱，稳态偏置残余由 $1/9$ 放大 $+20\%$ 至 **$1/7.5$**（图 4-8-1(b) 右侧示意盒）。

<!-- step-sync: step-07 -->
| 诊断对象与验证工况 | 剪切频率 $\omega_c$ (rad/s) | 有效相角裕度 $\gamma_{\mathrm{eff}}$ | 关键延时 / 漂移边界结论 |
| --- | :---: | :---: | --- |
| Car Lab 理想 PD（无滤波、无滞后） | $4.5571$ | $62.65^\circ$ | 延时容限 $\tau_{\max}=0.240\,\text{s}$，反向下冲 $4.32\%$ |
| Car Lab 滤波基线 $C_{\mathrm{base}}(s)$（$N=10$） | $4.7997$ | $54.43^\circ$ | 延时容限 $\tau_{\max}=0.198\,\text{s}$ |
| 基线叠加 $\tau_d=30\,\text{ms}$ 滞后 | $4.7997$ | $46.18^\circ$ | 裕度尚处 $45^\circ$ 安全推荐线以上 |
| 基线叠加 $30\,\text{ms}$ 滞后与 $-15\%$ 增益 | $4.1549$ | $45.58^\circ$ | 若外加恒载偏置，稳态偏差同步放大 $+20\%$ |
| 邮轮航向（$T=4.0\to 5.2\,\text{s}$ 吃水漂移） | — | $63.43^\circ \to 61.07^\circ$ | 阶跃超调由 **$5.93\%$ 恶化至 $9.24\%$** |
| 驱逐舰航向（叠加舵机 $\tau_s=0.15\,\text{s}$） | — | $45.07^\circ \to 31.10^\circ$ | 幅值裕度由 $12.40\,\text{dB}$ 跌至 **$6.50\,\text{dB}$** |

**表 4-8-1** Car Lab 线性剥离试验与船舶对象虚实失配定量诊断对照汇总。

<!-- step-sync: step-08 -->
<!-- pdf-replace: ![CarLab遥测残差与三因素剥离及船舶偏差对照](../media/processed/4-8-fig-01-textbook.webp) -->
![CarLab遥测残差与三因素剥离及船舶偏差对照](../media/processed/4-8-fig-01-carlab-sim2real-residuals.webp)

**图 4-8-1** 虚实偏差多源归因验证：（a）Car Lab 实车 80 帧蓝牙遥测原始倾角（RMS $3.9282^\circ$）与相对直立基准 $-2.012^\circ$ 的偏置残差（RMSE $3.1371^\circ$）；（b）教学线性模型三因素逐层剥离时域对照与恒载静差 $+20\%$ 放大原理；（c）邮轮参数漂移及驱逐舰未建模舵机寄生惯性下的开环相频退化曲线。

---

<!-- step-sync: step-09 -->
## 三、AI 激进方案反例诊断：高频增宽如何摧毁延时容限

<!-- pdf-replace: 在调试虚拟样机或蓝牙台架时，若针对“实测发现系统有静态残差且纠偏较慢”盲目采取“直接调大 PD 增益压缩误差”策略，AI 辅助或经验估算极易生成一套**仅看名义标称零延时阶跃貌似优秀、实则彻底失守硬件延时安全线的危险建议**（图 4-8-2）。 -->
在调试虚拟样机或蓝牙台架时，若学生向 AI 询问“实测发现系统有静态残差且纠偏较慢，能否直接调大 PD 增益压缩误差”，AI 极易生成一套**仅看名义标称零延时阶跃貌似优秀、实则彻底失守硬件延时安全线的危险建议**（图 4-8-2）。

### 3.1 名义幻觉 vs 延时容限 2.59 倍坍塌

考虑某套 AI 建议的高增益快速方案 $C_{\mathrm{AI}}(s)=45+\frac{12s}{(12/450)s+1}$（保持同比例高频截断倍率 $N=10$，即 $\tau_f=0.0267\,\text{s}$，将比例与微分增益放大至基线的 $4.5$ 倍与 $2.83$ 倍；其高频极限增益达到 $K_c(\infty)=45+450=495$，较大的误差跳变可能使控制电压超过 $\pm 12\,\text{V}$，并显著放大高频测量噪声）：

- **名义零延时指标看似诱人**：闭环响应更快，且在 $\tau_d=30\,\text{ms}$ 轻度滞后下仍保留正相角裕度 $\gamma_{\mathrm{eff}}=34.15^\circ$，初看貌似“还能稳定收敛”（图 4-8-2(b) 绿虚线）；
- **高频剪切扩张吞噬延时容限**：因增益大幅推高了开环剪切频率 $\omega_c=12.8426\,\text{rad/s}$，理论最大纯延时容限 $\tau_{\max}=\frac{\gamma(\omega_c)}{\omega_c}$ 从稳健基线的 **$0.1979\,\text{s}$ 断崖跌落至 $0.0764\,\text{s}$（收缩达 $2.59$ 倍）**！

### 3.2 同场 85 ms 滞后硬碰硬反例

将硬件总延时设定为本课恶劣验证工况 **$\tau_d=85\,\text{ms}$**（图 4-8-2(a)(b)(c)；时域对比统一按初角 $\theta_0=5^\circ,\;\dot{\theta}_0=0$、滤波与延时线零初态、未限幅与 `dt=0.0005s` 中点步进求解，见绘图脚本 `generate_4_8_figures.py`，参考连续精确求解器绝对峰值约 $25.56^\circ$、趋势一致）：

1. **AI 高增益方案瞬间跌破失稳红线**：在 $\omega_c$ 处 $-\omega_c\tau_d$ 负相移直接击穿 $-180^\circ$ 临界线，有效相角裕度坍塌为负值 **$\gamma_{\mathrm{eff}}=-6.32^\circ$**，在 $5^\circ$ 初倾角测试下出现强烈增幅振荡（在 $t=2.3715\,\text{s}$ 达到负向绝对峰值 **$25.7890^\circ$**，至窗口末端 $t=2.5\,\text{s}$ 瞬时值为 $+1.5481^\circ$，振幅持续扩大无法收敛）；
2. **退让安全基线仍稳健收拢**：采用保守比例与合理高频滤波的安全基线 $C_{\mathrm{base}}(s)$ 在同样 $85\,\text{ms}$ 恶劣延时下仍保有 **$\gamma_{\mathrm{eff}}=+31.06^\circ$** 的正稳定裕度，倾角最低仅摆至 $-2.67^\circ$ 随即光滑衰减归零（末值稳定在 $0.003^\circ$ 附近）。

<!-- step-sync: step-10 -->
> **工程三步诊断铁律**：凡遭遇实测振幅意外放大或周期抖振，严禁不加排查直接增大比例/微分增益，必须按“**先核采集与执行总延时 $\tau_d$ $\to$ 再核剪切频率与延时容限比 $\tau_{\max}=\gamma/\omega_c$ $\to$ 最后核算未建模高频寄生极点与增益漂移**”三步排查。

![AI高增益方案延时容限坍塌与85ms同场失稳反例](../media/processed/4-8-fig-02-ai-counterexample-diagnosis.webp)

**图 4-8-2** AI 激进方案反例全视角诊断：（a）安全基线（$\tau_{\max}=0.198\,\text{s}$）与 AI 方案（$\tau_{\max}=0.0764\,\text{s}$）叠加 $85\,\text{ms}$ 滞后后的开环相频穿越对照；（b）同场 $85\,\text{ms}$ 延时下基线收敛（末值 $0.003^\circ$）vs AI 激进方案越界增幅发散（末段 $>24^\circ$）；（c）各验证工况同口径有效相角裕度与 $45^\circ / 0^\circ$ 门槛对比柱状图。

---

<!-- step-sync: step-11 -->
<!-- pdf-exclude-line -->
> **实操复算**：下方附录脚本 `lab_4_8_sim2real_residuals.m` 可在 GNU Octave 中复算本讲 Car Lab 频域指标及船舶失配工况（`85 ms` 时域曲线由 `generate_4_8_figures.py` 另行生成）。

## 四、向多目标硬约束寻优与安全裁决闭环衔接

虚实偏差归因揭示了一个深刻设计矛盾：本例通过提高比例增益减小恒载静差，但在相角裕度未同步提高的增益提升或相近回路相频形状下，提高剪切频率通常会压缩允许的采样延时容限 $\tau_{\max}$ 并放大未建模高频噪声/寄生极点冲击；反之盲目压低带宽又会导致响应迟缓、航迹跟踪误差剧增。

<!-- pdf-replace: 因此，单靠经验试错调参难以系统平衡这组互斥冲突。下一节将把经本次虚实偏差验证所确认的物理安全底线（最小有效相角裕度、最大高频控制灵敏度以及硬件执行幅值/速率硬限幅）转化为显式多目标优化不等式约束，构建固定控制器结构下的真实非支配 Pareto 前沿，并完成候选设计方案的反例拦截与工程安全决策。 -->
因此，单靠“拍脑袋试错调参”绝无法系统平衡这组互斥冲突。下一步将把经本次虚实偏差验证所确认的物理安全底线（最小有效相角裕度、最大高频控制灵敏度以及硬件执行幅值/速率硬限幅）转化为显式多目标优化不等式约束，构建固定控制器结构下的真实非支配 Pareto 前沿，并完成对候选 AI 设计方案的反例拦截与考核 6 终局安全裁决。

**参考教材与规范依据**：
- Karl Johan Åström, Richard M. Murray. *Feedback Systems: An Introduction for Scientists and Engineers* (2nd ed.). Princeton University Press, 2021.
- Gene F. Franklin, J. David Powell, Abbas Emami-Naeini. *Feedback Control of Dynamic Systems* (8th ed.). Pearson, 2019.
- 刘胜 等. 《自动控制原理》（第 3 版）. 华中科技大学出版社, 2021.

---

<!-- step-sync: step-12 -->
<!-- pdf-exclude-line -->
> **随堂复盘自检**：请先独立完成本页三道中性复盘题，闭票后再对照讲评与实测统计。

<!-- step-sync: step-13 -->
<!-- pdf-exclude-line -->
> **本课收束与衔接**：下一讲 4-9 将把本次确认的最小相角裕度、高频敏感度及幅值/速率硬限幅转化为显式多目标优化不等式约束，构建真实 Pareto 前沿与安全裁决闭环。

## 附录：Octave 延时容限与虚实偏差同口径复算脚本

完整频域与船舶失配验证脚本 `lab_4_8_sim2real_residuals.m` 如下，可在 GNU Octave 一键复现 Car Lab 基线 vs AI 延时容限、$85\,\text{ms}$ 有效相角裕度及船舶参数/寄生极点退化数值（$85\,\text{ms}$ 时域初值响应曲线由 `media/raw/generate_4_8_figures.py` 另行生成）：

```matlab
% lab_4_8_sim2real_residuals.m
clear; clc;

function [wc, pm0, tau_max, pm30, pm85] = calc_car_margin(kp, kd, use_filt, g_scale)
  if use_filt
    tf = kd / (kp * 10.0);
    numL = g_scale * [kp*tf + kd, kp];
    denL = conv([tf, 1], [1, 0, -1]);
  else
    numL = g_scale * [kd, kp];
    denL = [1, 0, -1];
  end
  magL = @(w) abs(polyval(numL, 1i*w) ./ polyval(denL, 1i*w));
  angL = @(w) angle(polyval(numL, 1i*w) ./ polyval(denL, 1i*w)) * 180/pi;
  wc = fzero(@(w) magL(w) - 1.0, [2.0, 25.0]);
  ph = angL(wc); if ph > 0, ph = ph - 360; end
  pm0 = 180 + ph;
  tau_max = deg2rad(pm0) / wc;
  pm30 = pm0 - rad2deg(wc * 0.030);
  pm85 = pm0 - rad2deg(wc * 0.085);
end

[wc_i, pm_i0, tm_i, ~, ~]          = calc_car_margin(10, 3*sqrt(2), false, 1.0);
[wc_b, pm_b0, tm_b, pm_b30, pm_b85] = calc_car_margin(10, 3*sqrt(2), true, 1.0);
[wc_m, ~, ~, pm_m30, ~]             = calc_car_margin(10, 3*sqrt(2), true, 0.85);
[wc_a, pm_a0, tm_a, pm_a30, pm_a85] = calc_car_margin(45, 12.0, true, 1.0);

fprintf('Car Ideal (10,4.24): wc=%.4f, pm0=%.2f, tau_max=%.4fs\n', wc_i, pm_i0, tm_i);
fprintf('Car Base  (N=10)   : wc=%.4f, pm0=%.2f, tau_max=%.4fs, pm@30ms=%.2f, pm@85ms=%.2f\n', wc_b, pm_b0, tm_b, pm_b30, pm_b85);
fprintf('Car Base  (-15%%K)  : wc=%.4f, pm@30ms=%.2f\n', wc_m, pm_m30);
fprintf('Car AI    (45,12)  : wc=%.4f, pm0=%.2f, tau_max=%.4fs, pm@30ms=%.2f, pm@85ms=%.2f (ratio=%.2fx)\n', wc_a, pm_a0, tm_a, pm_a30, pm_a85, tm_b/tm_a);

for T_c = [4.0, 5.2]
  numC_c = (5*sqrt(5)/8.0) * [4.0, 1.0]; denC_c = [1.0, 1.0];
  numL_c = 0.4 * numC_c; denL_c = conv(denC_c, [T_c, 1.0, 0.0]);
  wc_c = fzero(@(w) abs(polyval(numL_c,1i*w)./polyval(denL_c,1i*w)) - 1.0, [0.1, 5.0]);
  ph_c = angle(polyval(numL_c,1i*wc_c)./polyval(denL_c,1i*wc_c))*180/pi; if ph_c > 0, ph_c = ph_c - 360; end
  denCL_c = denL_c + [zeros(1, length(denL_c)-length(numL_c)), numL_c];
  a = denCL_c(2:end)/denCL_c(1); b = [zeros(1, length(denCL_c)-length(numL_c)-1), numL_c]/denCL_c(1);
  ord = length(a); A = [-a(:), [eye(ord-1); zeros(1,ord-1)]]; B = b(:);
  dt = 0.002; N = round(25/dt)+1; Ad = expm(A*dt); Bd = A\((Ad-eye(ord))*B);
  x = zeros(ord,1); ys = zeros(N,1);
  for k = 1:N, ys(k) = x(1); x = Ad*x + Bd; end
  fprintf('Cruise T=%.1f: PM=%.2f deg, OS=%.2f%%\n', T_c, 180+ph_c, (max(ys)-1)*100);
end

function [pm, gm_db] = dest_margin(tau_s)
  numL = 1.8 * 1.2 * [1.5, 1];
  den1 = conv([0.25, 1], conv([1, 0], conv([1.5, 1], [0.2, 1])));
  if tau_s > 0
    denL = conv(den1, [tau_s, 1]);
  else
    denL = den1;
  end
  wc = fzero(@(x) abs(polyval(numL, 1i*x)./polyval(denL, 1i*x)) - 1.0, [0.5, 5.0]);
  ph_wc = angle(polyval(numL, 1i*wc)./polyval(denL, 1i*wc))*180/pi;
  if ph_wc > 0, ph_wc = ph_wc - 360; end
  pm = 180 + ph_wc;
  ang_unw = @(x) angle(polyval(numL, 1i*x)./polyval(denL, 1i*x))*180/pi - 360*(angle(polyval(numL, 1i*x)./polyval(denL, 1i*x)) > 0);
  wg = fzero(@(x) ang_unw(x) + 180.0, [1.5, 12.0]);
  gm_db = -20*log10(abs(polyval(numL, 1i*wg)./polyval(denL, 1i*wg)));
end

[pm_d0, gm_d0] = dest_margin(0.0);
[pm_d1, gm_d1] = dest_margin(0.15);
fprintf('Destroyer nom: PM=%.2f deg, GM=%.2f dB | +0.15s lag: PM=%.2f deg, GM=%.2f dB\n', pm_d0, gm_d0, pm_d1, gm_d1);
```
<!-- interactive-upgrade-2026 -->
<!-- pdf-exclude-start -->
---

## 虚实偏差与延时容限实时诊断台

通过调节增益对比不同带宽水平下，无线遥测传输延时与寄生惯性对相角裕度的吞噬速率差异：{{param|4-8-res-lab|K=1.5|低带宽耐延时强（K=1.5）}}、{{param|4-8-res-lab|K=4|中带宽延时容限折中（K=4）}}、{{param|4-8-res-lab|K=9|高带宽易被延时击穿（K=9）}}。

关键概念速查：{{tip|虚实残差|真实物理样机实测曲线与标称数学模型仿真输出之间的逐点差值，是定位未建模延迟、摩擦死区与传感器噪声的直接证据。}}、{{tip|带宽陷阱|盲目提高控制器增益拉宽截止频率虽在理想模型下看似提速，但在真实链路延时下会成倍放大相位亏损并诱发剧烈振荡。}}、{{tip|寄生惯性|建模时被忽略的电机电枢电感、通信缓冲或低通滤波器等极小时间常数环节，在高频段会持续叠加额外相位滞后。}}。

:::lab{id="4-8-res-lab" scene="bode_nyquist_lab" title="采样链路延时容限与虚实残差诊断实验台" caption="观察增益 K 增大使截止频率 ωc 右移后，相同物理通信延迟 τd 吞噬的相角裕度 Δφ=ωcτd 如何急速放大。" plantNum="1" plantDen="1,4,0" params="K=4" gainRange="0.5,12,0.5" timeHorizon="12"}
preset: 宽延时容限 | K=1.5 | 截止频率较低，链路小延时仅损耗数度相位
preset: 常规折中 | K=4 | 兼顾响应速度与典型蓝牙遥测延时容限
preset: 带宽陷阱预警 | K=9 | 截止频率偏高，数毫秒延时即显著压低实测阻尼
:::

:::derivation{id="4-8-delay-loss-deriv" title="三步推演：通信延迟与寄生惯性吞噬相角裕度核算"}
step: 第 1 步 · 写出实际回路与标称模型差异 | L_{\mathrm{real}}(j\omega) = L_0(j\omega)\frac{e^{-j\omega\tau_d}}{1 + j\omega T_p} | τd 为通信与采样保持等效延迟，Tp 为未建模寄生小惯性
step: 第 2 步 · 在截止频率 ωc 计算总附加滞后 | \Delta\varphi = -\omega_c\tau_d - \arctan(\omega_c T_p) | 两者均随截止频率升高单调加剧相位损耗
step: 第 3 步 · 反求系统崩溃前的最大允许总延迟 | \tau_{d,\max} = \frac{\gamma_0(\omega_c)\cdot\pi/180 - \arctan(\omega_c T_p)}{\omega_c} | 解释了为何理想模型相角裕度充足的激进参数上实车仍会自激抖动
:::

:::deepdive{id="dd-4-8-residual-order" title="工程深潜：虚实曲线不一致时应按什么顺序排查根因" summary="先核时间对齐与纯延迟，再查静态增益/限幅，最后核查高阶阻尼失配。"}
面对仿真与实车波形偏差，切忌一上来就盲目增加模型阶数。规范排查顺序是：第一步核查采样时间戳与初始起跳延迟（区分纯传输延迟与惯性）；第二步对比稳态终值与饱和拐点（区分静态增益偏移与执行器限幅）；第三步再检查上升沿与振荡周期残差，定位阻尼或未建模弹性模态。
:::

:::quickcheck{id="qc-4-8-delay-bandwidth" title="虚实归因自检 · 同一延迟在不同增益下的破坏力"}
prompt: 当真实控制链路中存在固定的 $30\,\text{ms}$ 无线通信纯延迟时，将截止频率从 $2\,\text{rad/s}$ 强行提高到 $10\,\text{rad/s}$，额外损耗的相角会怎样变化？
option: A | 维持不变，约 $3.4^\circ$
option: B | 由约 $3.4^\circ$ 骤增至约 $17.2^\circ$（放大 5 倍）
option: C | 自动缩小为原来的五分之一
option: D | 只要比例增益为正就不会损耗相位
answer: B
explanation: 纯延迟造成的相位亏损 $\omega_c\tau_d$ 与截止频率严格成正比；频率提高 5 倍，相位损耗同步放大 5 倍。
:::

:::quickcheck{id="qc-4-8-root-cause" title="诊断规范自检 · 实测波形起跳晚于仿真但形状相近"}
prompt: 若某物理样机实测阶跃响应的形状、终值与仿真几乎完全一致，只是整体向右平移了固定时间间隔，最优先怀疑哪种未建模因素？
option: A | 静态推进增益严重偏小
option: B | 传感、通信或零阶保持链路中的等效纯延迟
option: C | 系统出现了两个右半平面实极点
option: D | 采样时间记录错误导致负阻尼
answer: B
explanation: 整体波形形状不变而纯粹滞后平移，正是前向或反馈链路存在固定纯时间延迟的典型指纹。
:::
<!-- pdf-exclude-end -->
