import os
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/ext-4-6/media/published'
OUT_PROC = 'course-content/authoring/lessons/ext-4-6/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

# ============================================================
# Fig 1: Proof 1 (1DOF vs 2DOF), Proof 2 (PID vs Notch Bandwidth), Drift Mismatch
# ============================================================
fig, axes = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

# (a) Proof 1: 1DOF 48.46% vs 2DOF 0.75% with identical S / PS
ax = axes[0]
t1 = np.linspace(0, 8.0, 1000)
# P1 = 1/(s(s+1)), C = 4 + 2.5/s + 0.8s/(0.05s+1)
# C(s) = [0.2*s + 0.8*s -> (4*0.05+0.8)s^2 + (4+2.5*0.05)s + 2.5] / [s*(0.05s+1)] = [s^2 + 4.125s + 2.5]/[s(0.05s+1)]
c1_num = [1.0, 4.125, 2.5]
c1_den = [0.05, 1.0, 0.0]
p1_den = [1.0, 1.0, 0.0]
cl1_den = np.polyadd(np.convolve(c1_den, p1_den), c1_num)
# T(s) = c1_num / cl1_den
_, y_1dof = signal.step(signal.lti(c1_num, cl1_den), T=t1)
# Gp(s) = 2.5 / (s^2 + 4.125s + 2.5) cancels PID zero! So H(s) = 2.5 / cl1_den
_, y_2dof = signal.step(signal.lti([2.5], cl1_den), T=t1)
# Input load disturbance step/impulse comparison (identical PS)
ps_num = np.convolve(c1_den, [1.0])  # P*S = c1_den / cl1_den (wait: 1/(s(s+1)) * s(0.05s+1)*s(s+1) / cl1_den = [0.05, 1, 0])
_, y_dist = signal.step(signal.lti([0.05, 1.0, 0.0], cl1_den), T=t1)

ax.plot(t1, y_1dof, color='#DC2626', lw=2.0, label=f'1DOF 阶跃响应 ($\\sigma\\%={(np.max(y_1dof)-1)*100:.2f}\\%, e_{{\\mathrm{{ramp}}}}=0$)')
ax.plot(t1, y_2dof, color='#2563EB', lw=2.0, label=f'2DOF 加预滤阶跃 ($\\sigma\\%={(np.max(y_2dof)-1)*100:.2f}\\%, M_s=1.912$)')
ax.plot(t1, y_dist, color='#059669', ls='--', lw=1.7, label='输入负载扰动阶跃 $P_1 S$ (两方案完全重合)')
ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.annotate('消除 PID 闭环零点\n压降超调 $48.46\\%\\to 0.75\\%$\n($S/P_1S$ 纹丝不动)', xy=(1.0, y_2dof[125]), xytext=(3.1, 0.48),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.5, color='#1E40AF')
ax.set_xlim(0, 8.0)
ax.set_ylim(-0.05, 1.62)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('响应输出')
ax.set_title('(a) 证明一：2DOF 预滤波与 1DOF 扰动不变性')
ax.legend(loc='upper right', fontsize=6.5, framealpha=0.93)

# (b) Proof 2: Closed-loop |T(jw)| Fixed PID vs Notch+DF
ax = axes[1]
w2 = np.logspace(-0.5, 1.6, 12000)
s2 = 1j * w2
P2 = (2.0 / (s2 * (s2 + 2.0))) * (225.0 / (s2**2 + 1.2 * s2 + 225.0))
C_pid = 2.70 + 0.05 / s2 + 0.10 * s2 / (0.02 * s2 + 1.0)
L_pid = P2 * C_pid
T_pid = L_pid / (1.0 + L_pid)

G_notch = (s2**2 + 1.2 * s2 + 225.0) / (s2**2 + 15.0 * s2 + 225.0)
C_ndf = 3.50 + 0.30 / s2 + 1.70 * s2 / (0.02 * s2 + 1.0)
L_ndf = P2 * G_notch * C_ndf
T_ndf = L_ndf / (1.0 + L_ndf)

ax.semilogx(w2, 20 * np.log10(np.abs(T_pid)), color='#DC2626', lw=2.0, label='固定 PID 上界 ($\\omega_c=1.97, \\omega_b=3.16$)')
ax.semilogx(w2, 20 * np.log10(np.abs(T_ndf)), color='#2563EB', lw=2.0, label='陷波+DF 破局 ($\\omega_c=3.59, \\omega_b=6.75$)')
ax.axhline(-3.0103, color='#475569', ls='--', lw=1.1, label='$-3$ dB 闭环带宽线')
ax.scatter([3.1647, 6.7533], [-3.0103, -3.0103], color=['#DC2626', '#2563EB'], s=38, zorder=6)
ax.annotate('带宽翻倍\n$2.13\\times$ 破局', xy=(6.7533, -3.01), xytext=(9.5, 4.0),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.6, color='#1E40AF')
ax.annotate('未加陷波遇 $\\omega_f=15$ 谐振', xy=(15.0, 20*np.log10(abs(T_pid[np.argmin(abs(w2-15))]))),
            xytext=(1.5, -18), arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.3, color='#991B1B')
ax.set_ylim(-25, 10)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('闭环幅频 $20\\lg|T(j\\omega)|$ (dB)')
ax.set_title('(b) 证明二：固定 PID 天花板 vs 陷波扩频')
ax.legend(loc='lower left', fontsize=6.6, framealpha=0.93)

# (c) Proof 2 drift warning (-15% wf=12.75, zf=0.04)
ax = axes[2]
P2_drift = (2.0 / (s2 * (s2 + 2.0))) * (162.5625 / (s2**2 + 1.02 * s2 + 162.5625))
L_drift = P2_drift * G_notch * C_ndf
S_nom = 1.0 / (1.0 + L_ndf)
S_drift = 1.0 / (1.0 + L_drift)
ax.semilogx(w2, np.abs(S_nom), color='#2563EB', lw=2.0, label='对准标称 $\\omega_f=15$ ($M_s=1.491$)')
ax.semilogx(w2, np.abs(S_drift), color='#DC2626', lw=2.0, ls='--', label='$-15\\%$ 漂移 $\\omega_f=12.75$ ($M_s=4.665$)')
ax.axhline(1.50, color='#475569', ls=':', lw=1.1, label='硬鲁棒上限 $M_s\\leq 1.50$')
idx_pk = int(np.argmax(np.abs(S_drift)))
ax.scatter([w2[idx_pk]], [abs(S_drift[idx_pk])], color='#DC2626', s=42, zorder=6)
ax.annotate(f'峰值 $M_s={abs(S_drift[idx_pk]):.3f}$\n(@ $\\omega={w2[idx_pk]:.2f}$ rad/s,\n回退为 3 次穿越)',
            xy=(w2[idx_pk], abs(S_drift[idx_pk])), xytext=(1.2, 3.3),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.4, color='#991B1B')
ax.set_ylim(0, 5.2)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('灵敏度幅值 $|S(j\\omega)|$')
ax.set_title('(c) 固定陷波 $-15\\%$ 模态漂移失配警告')
ax.legend(loc='upper left', fontsize=6.6, framealpha=0.93)

fig.tight_layout()
fig.savefig(f'{OUT_PUB}/ext-4-6-fig-01-dof-and-flex-ceilings.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/ext-4-6-fig-01-dof-and-flex-ceilings.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PUB}/ext-4-6-fig-01-dof-and-flex-ceilings.pdf', bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/ext-4-6-fig-01-dof-and-flex-ceilings.pdf', bbox_inches='tight')
plt.close(fig)

# ============================================================
# Fig 2: Proof 3 Empty Set, Gain Schedule + Feedforward, Decision Flowchart
# ============================================================
fig2, axes2 = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

# (a) Proof 3 empty intersection
ax = axes2[0]
k_vals = np.linspace(0.5, 2.5, 80)
# Lower bound at each k? Wait: show fixed gain K axis vs Ms(2.5) and wc(0.5)
K_scan = np.linspace(0.05, 3.6, 500)
# At k=0.5, wc >= 1.2 => |P(j1.2; 0.5)*K| = 0.5 * K * 0.694846
wc_gain_low = 0.5 * K_scan * abs(1.0 / (1.2j * (0.6j + 1.0) * (0.24j + 1.0)))
# At k=2.5, Ms(K) over frequency
w_p3 = np.logspace(-1, 1.5, 600)
s_p3 = 1j * w_p3
P_unit = 1.0 / (s_p3 * (0.5 * s_p3 + 1.0) * (0.2 * s_p3 + 1.0))
ms_high = np.array([np.max(np.abs(1.0 / (1.0 + 2.5 * Kv * P_unit))) for Kv in K_scan])
ms_high = np.clip(ms_high, 0, 4.5)

ax.axvspan(0.0, 0.502467, color='#DBEAFE', alpha=0.65, label='高端 $k=2.5$ 可行域 $(0, 0.502]$')
ax.axvspan(2.878336, 3.6, color='#FEF3C7', alpha=0.75, label='低端 $k=0.5$ 响应域 $[2.878, \\infty)$')
ax.plot(K_scan, wc_gain_low, color='#D97706', lw=2.0, label='$k=0.5$ 处 $|0.5 K P(j1.2)|$ (须 $\\geq 1$)')
ax.plot(K_scan, ms_high, color='#2563EB', lw=2.0, label='$k=2.5$ 处 $M_s$ (须 $\\leq 1.65$)')
ax.axhline(1.0, color='#D97706', ls=':', lw=1.0)
ax.axhline(1.65, color='#2563EB', ls='--', lw=1.0)
ax.axvline(2.8000, color='#DC2626', ls='-.', lw=1.1, label='劳斯失稳界 $K_{\\mathrm{crit}}=2.800$')
ax.text(1.68, 2.55, '两可行区间无交集\n$[2.878,\\infty)\\cap(0,0.502]=\\varnothing$\n固定纯比例严格无解',
        ha='center', fontsize=7.6, color='#991B1B',
        bbox=dict(boxstyle='round,pad=0.38', facecolor='#FEF2F2', edgecolor='#FCA5A5'))
ax.set_xlim(0.05, 3.55)
ax.set_ylim(0.0, 3.8)
ax.grid(True, alpha=0.25)
ax.set_xlabel('固定比例增益 $K$')
ax.set_ylabel('约束指标值')
ax.set_title('(a) 证明三：宽速域纯比例可行域空集')
ax.legend(loc='upper left', fontsize=6.4, framealpha=0.92)

# (b) Gain schedule + feedforward mismatch
ax = axes2[1]
t3 = np.linspace(0, 6.0, 700)
# C0 = 1.6 + 0.25/s + 0.8s/(0.02s+1)
# C0*P_unit open loop has num = [(1.6*0.02+0.8), (1.6+0.25*0.02), 0.25] = [0.832, 1.605, 0.25]
# den = s*(0.02s+1) * s*(0.5s+1)*(0.2s+1) = [0.02, 1, 0] * [0.1, 0.7, 1, 0]
c0_num = [0.832, 1.605, 0.25]
c0_den = [0.02, 1.0, 0.0]
p3_den = [0.1, 0.7, 1.0, 0.0]
l_sched_num = c0_num
l_sched_den = np.convolve(c0_den, p3_den)
cl_sched_den = np.polyadd(l_sched_den, l_sched_num)
# Unscheduled C0 at k=0.5 (low speed slow) and k=2.5 (high speed peak)
cl_k05_den = np.polyadd(l_sched_den, [0.5 * x for x in l_sched_num])
cl_k25_den = np.polyadd(l_sched_den, [2.5 * x for x in l_sched_num])

_, y_sched = signal.step(signal.lti(l_sched_num, cl_sched_den), T=t3)
_, y_k05 = signal.step(signal.lti([0.5 * x for x in l_sched_num], cl_k05_den), T=t3)
_, y_k25 = signal.step(signal.lti([2.5 * x for x in l_sched_num], cl_k25_den), T=t3)

ax.plot(t3, y_sched, color='#059669', lw=2.3, label='冻结调度 $C_0/k$ ($k=0.5,1,2.5$ 完全重合)')
ax.plot(t3, y_k05, color='#D97706', ls='--', lw=1.6, label='未调度 $C_0$ ($k=0.5$: $\\omega_c=0.755 < 1.2$)')
ax.plot(t3, y_k25, color='#DC2626', ls='-.', lw=1.6, label='未调度 $C_0$ ($k=2.5$: 超调增大 $17.17\\%$)')
ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.text(3.3, 0.34, '前馈失配兜底定理：\n$PG_n=-(1+\\delta)P_d$\n$\\delta=\\pm20\\%\\Rightarrow -\\delta S P_d D$\n由强内环反馈承担 $20\\%$ 残余',
        ha='center', fontsize=7.2, color='#065F46',
        bbox=dict(boxstyle='round,pad=0.38', facecolor='#ECFDF5', edgecolor='#6EE7B7'))
ax.set_xlim(0, 6.0)
ax.set_ylim(-0.05, 1.75)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('闭环单位阶跃 $y(t)$')
ax.set_title('(b) 增益调度标称不变性与前馈兜底')
ax.legend(loc='upper right', fontsize=6.4, framealpha=0.92)

# (c) Structural Search Decision Flow
ax = axes2[2]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
boxes = [
    (8.3, '#EFF6FF', '#2563EB', '1. 固定结构可行热启动寻优', '用 SLSQP 压榨现有阶次参数极限'),
    (6.2, '#FFFBEB', '#D97706', '2. 判别主导失效边界', '自由度冲突 / 高频弹性峰 / 大倍乘漂移'),
    (4.1, '#ECFDF5', '#059669', '3. 最小递增结构升维', '2DOF 预滤 / 陷波器 / 增益调度 / 复合前馈'),
    (2.0, '#FEF2F2', '#DC2626', '4. 全域失配与安全底线复核', '核查漂移角点裕度与 AI 合规四道闸门'),
]
for y0, fc, ec, t_txt, s_txt in boxes:
    rect = patches.FancyBboxPatch((0.5, y0 - 0.65), 9.0, 1.4, boxstyle='round,pad=0.18',
                                  facecolor=fc, edgecolor=ec, linewidth=1.4)
    ax.add_patch(rect)
    ax.text(5.0, y0 + 0.25, t_txt, ha='center', va='center', fontsize=8.2, fontweight='bold', color='#0F172A')
    ax.text(5.0, y0 - 0.25, s_txt, ha='center', va='center', fontsize=7.2, color='#334155')
for y_top, y_bot in [(7.65, 6.95), (5.55, 4.85), (3.45, 2.75)]:
    ax.annotate('', xy=(5.0, y_bot), xytext=(5.0, y_top),
                arrowprops=dict(arrowstyle='->', color='#475569', lw=1.4))
ax.set_title('(c) 约束驱动的控制器结构寻优决策流', pad=8)

fig2.tight_layout()
fig2.savefig(f'{OUT_PUB}/ext-4-6-fig-02-gain-schedule-and-arch-search.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/ext-4-6-fig-02-gain-schedule-and-arch-search.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PUB}/ext-4-6-fig-02-gain-schedule-and-arch-search.pdf', bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/ext-4-6-fig-02-gain-schedule-and-arch-search.pdf', bbox_inches='tight')
plt.close(fig2)
print("Saved ext-4-6 figures cleanly!")
