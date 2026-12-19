import os
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 10

OUT_DIR = 'course-content/authoring/lessons/4-3/media/published'

def sim_ramp_err(num_er, den_er, t):
    # E(s)/R(s) for R(s)=1/s^2 => e(t) = step of E(s)/(s*R(s))? Wait: L{r(t)}=1/s^2, so E(s)=[E(s)/R(s)]/s * (1/s)
    # Specifically, ramp error response is step response of [E(s)/R(s)] / s! Or lsim of E(s)/R(s) with u=t.
    sys = signal.lti(num_er, den_er)
    _, y, _ = signal.lsim(sys, U=t, T=t)
    return y

# ---------- Fig 1: (a) Dual feedforward block diagram, (b) Ramp error vs Gr, (c) Mismatch 1-g & 2|sin(theta/2)| ----------
fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.6), dpi=300)

# (a) Topology diagrams
ax = axes[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
ax.set_title('(a) 按扰动前馈与按输入顺馈拓扑')

def draw_box(ax, x, y, w, h, text, fc='#EFF6FF', ec='#2563EB'):
    ax.add_patch(plt.Rectangle((x, y), w, h, facecolor=fc, edgecolor=ec, lw=1.2))
    ax.text(x+w/2, y+h/2, text, ha='center', va='center', fontsize=8.0, color='#0F172A')

def draw_arr(ax, x1, y1, x2, y2, col='#334155'):
    ax.annotate('', xy=(x2, y2), xytext=(x1, y1), arrowprops=dict(arrowstyle='->', color=col, lw=1.1))

# Top: Disturbance FF
ax.text(0.2, 8.9, '1. 按扰动补偿 ($G_n=-1/G_1$)', fontsize=8.6, fontweight='bold', color='#1E3A8A')
draw_arr(ax, 0.3, 6.9, 1.3, 6.9)
ax.add_patch(plt.Circle((1.55, 6.9), 0.23, fc='white', ec='#334155', lw=1.0))
ax.text(1.55, 6.9, '+', ha='center', va='center', fontsize=8)
draw_arr(ax, 1.78, 6.9, 2.5, 6.9)
ax.text(0.5, 7.12, '$R$', fontsize=8.2)
ax.text(1.12, 7.10, '$+$', fontsize=7.5, color='#334155')
ax.text(1.36, 6.20, '$-$', fontsize=8.0, color='#334155')
ax.add_patch(plt.Circle((2.73, 6.9), 0.23, fc='white', ec='#D97706', lw=1.0))
ax.text(2.35, 7.10, '$+$', fontsize=7.5, color='#334155')
ax.text(2.90, 7.38, '$+$', fontsize=7.5, color='#DC2626')
draw_arr(ax, 2.96, 6.9, 3.6, 6.9)
draw_box(ax, 3.6, 6.45, 1.4, 0.9, '$G_1(s)$')
draw_arr(ax, 5.0, 6.9, 5.7, 6.9)
ax.add_patch(plt.Circle((5.93, 6.9), 0.23, fc='white', ec='#DC2626', lw=1.0))
ax.text(5.55, 7.10, '$+$', fontsize=7.5, color='#334155')
ax.text(6.10, 7.38, '$+$', fontsize=7.5, color='#DC2626')
draw_arr(ax, 6.16, 6.9, 6.9, 6.9)
draw_box(ax, 6.9, 6.45, 1.4, 0.9, '$G_2(s)$', fc='#FEF3C7', ec='#D97706')
draw_arr(ax, 8.3, 6.9, 9.6, 6.9)
ax.plot([8.9, 8.9, 1.55, 1.55], [6.9, 5.7, 5.7, 6.67], color='#334155', lw=1.0)
draw_arr(ax, 1.55, 6.0, 1.55, 6.67)
# Disturbance N
ax.text(5.93, 8.75, '$N(s)$', ha='center', fontsize=8.3, color='#991B1B')
draw_arr(ax, 5.93, 8.55, 5.93, 7.13, col='#DC2626')
draw_box(ax, 3.55, 7.7, 1.5, 0.72, '$G_n(s)$', fc='#FEF2F2', ec='#DC2626')
ax.plot([5.93, 5.05], [8.06, 8.06], color='#DC2626', lw=1.0)
ax.plot([3.55, 2.73, 2.73], [8.06, 8.06, 7.13], color='#DC2626', lw=1.0)
draw_arr(ax, 2.73, 7.6, 2.73, 7.13, col='#DC2626')

# Bottom: Input FF
ax.text(0.2, 4.3, '2. 按输入顺馈 ($U=E+G_r R$)', fontsize=8.6, fontweight='bold', color='#065F46')
draw_arr(ax, 0.3, 2.3, 1.8, 2.3)
ax.text(0.5, 2.55, '$R$', fontsize=8.2)
ax.add_patch(plt.Circle((2.05, 2.3), 0.23, fc='white', ec='#334155', lw=1.0))
ax.text(1.65, 2.50, '$+$', fontsize=7.5, color='#334155')
ax.text(1.85, 1.60, '$-$', fontsize=8.0, color='#334155')
draw_arr(ax, 2.28, 2.3, 3.4, 2.3)
ax.add_patch(plt.Circle((3.63, 2.3), 0.23, fc='white', ec='#059669', lw=1.0))
ax.text(3.23, 2.50, '$+$', fontsize=7.5, color='#334155')
ax.text(3.80, 2.75, '$+$', fontsize=7.5, color='#059669')
draw_arr(ax, 3.86, 2.3, 5.0, 2.3)
draw_box(ax, 5.0, 1.85, 2.5, 0.9, '$G(s)=\\frac{4}{s(0.2s+1)}$', fc='#FEF3C7', ec='#D97706')
draw_arr(ax, 7.5, 2.3, 9.6, 2.3)
ax.plot([8.7, 8.7, 2.05, 2.05], [2.3, 1.1, 1.1, 2.07], color='#334155', lw=1.0)
draw_arr(ax, 2.05, 1.4, 2.05, 2.07)
draw_box(ax, 2.1, 3.1, 1.5, 0.72, '$G_r(s)$', fc='#ECFDF5', ec='#059669')
ax.plot([1.0, 1.0, 2.1], [2.3, 3.46, 3.46], color='#059669', lw=1.0)
ax.plot([3.6, 3.63, 3.63], [3.46, 3.46, 2.53], color='#059669', lw=1.0)
draw_arr(ax, 3.63, 2.9, 3.63, 2.53, col='#059669')

# (b) Unit ramp tracking error e(t)
ax = axes[1]
t_r = np.linspace(0, 4.0, 2001)
D = [0.2, 1.0, 4.0]
e_no = sim_ramp_err([0.2, 1.0, 0.0], D, t_r)
e_id = sim_ramp_err([0.2, 0.0, 0.0], D, t_r)
den_f = np.convolve([0.02, 1.0], D)
e_real = sim_ramp_err([0.004, 0.22, 0.0, 0.0], den_f, t_r)

ax.axhline(0.25, color='#64748B', ls=':', lw=1.0, label='理论斜坡静差 $1/K_v=0.25$')
ax.axhline(0.0, color='#475569', ls=':', lw=0.8)
ax.plot(t_r, e_no, color='#EA580C', lw=2.0, ls='-.', label='无前馈 ($e_{ss}=0.25$)')
ax.plot(t_r, e_id, color='#2563EB', lw=2.0, label='理想速度前馈 $0.25s$ ($e_{ss}=0$)')
ax.plot(t_r, e_real, color='#059669', lw=2.0, ls='--', label='可实现滚降 $\\frac{0.25s}{0.02s+1}$ ($e_{ss}=0$)')
ax.annotate('不改 $D(s)$ 极点即等效 II 型\n残余速度静差清零', xy=(2.2, 0.0), xytext=(1.5, 0.11),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=1.0), fontsize=8.2, color='#065F46')
ax.set_xlim(0, 4.0)
ax.set_ylim(-0.04, 0.34)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('单位斜坡跟踪误差 $e(t)$')
ax.set_title('(b) 按输入速度前馈消去斜坡静差')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='upper right', fontsize=7.6, framealpha=0.92)

# (c) Mismatch ratio |1 - g| and |1 - e^{-j theta}|
ax = axes[2]
g_arr = np.linspace(0.4, 2.25, 400)
ratio_g = 1.0 - g_arr
ax.axhline(1.0, color='#991B1B', ls='--', lw=1.2, label='无前馈基准比 $|E_{\\mathrm{ff}}/E_{\\mathrm{no\\,ff}}|=1$')
ax.axhline(0.0, color='#64748B', lw=0.8)
ax.plot(g_arr, np.abs(ratio_g), color='#2563EB', lw=2.0, label='纯增益失配 $|1-g|$')
ax.scatter([0.7, 1.3, 2.0, 2.1], [0.3, 0.3, 1.0, 1.1], color=['#059669', '#D97706', '#DC2626', '#DC2626'], s=28, zorder=5)
ax.annotate('欠补偿 $g=0.7$\n($+0.3$, 仍小于 $1$)', xy=(0.7, 0.3), xytext=(0.43, 0.80),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=1.0), fontsize=7.6, color='#065F46')
ax.annotate('反向过补偿 $g=1.3$\n($-0.3$, 幅值仍 $0.3$)', xy=(1.3, 0.3), xytext=(1.42, 0.12),
            arrowprops=dict(arrowstyle='->', color='#D97706', lw=1.0), fontsize=7.6, color='#92400E')
ax.annotate('$g>2$ 放大误差\n($g=2.1\\to 1.1>1$)', xy=(2.1, 1.1), xytext=(1.55, 0.66),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=7.6, color='#991B1B',
            bbox=dict(boxstyle='round,pad=0.18', fc='white', ec='none', alpha=0.90))
# Secondary x-axis note for delay at top
ax2 = ax.twiny()
th_deg = np.linspace(0, 120, 400)
ratio_th = 2.0 * np.abs(np.sin(np.radians(th_deg)/2.0))
ax2.plot(th_deg, ratio_th, color='#7C3AED', lw=1.8, ls='-.', label='滞后失配 $2|\\sin(\\theta/2)|$')
ax2.scatter([60, 90], [1.0, np.sqrt(2)], color='#7C3AED', s=28, zorder=5)
ax2.annotate('滞后 $\\theta>60^\\circ$ 越界\n($90^\\circ\\to 1.414$)', xy=(90, np.sqrt(2)), xytext=(72, 1.56),
             arrowprops=dict(arrowstyle='->', color='#7C3AED', lw=1.0), fontsize=7.6, color='#5B21B6')
ax2.set_xlim(0, 120)
ax2.set_xlabel('纯滞后失配角 $\\theta$ (度)', color='#5B21B6', fontsize=8.8)
ax.set_xlim(0.4, 2.25)
ax.set_ylim(-0.05, 1.85)
ax.set_xlabel('实际/名义增益比 $g$')
ax.set_ylabel('前馈相对无前馈误差幅值比')
ax.set_title('(c) 增益与滞后失配下的过补偿阈值')
ax.grid(True, ls='--', alpha=0.35)
h1, l1 = ax.get_legend_handles_labels()
h2, l2 = ax2.get_legend_handles_labels()
ax.legend(h1 + h2, l1 + l2, loc='upper left', fontsize=6.9, framealpha=0.92)

plt.tight_layout()
fig.savefig(os.path.join(OUT_DIR, '4-3-fig-01-feedforward-and-mismatch.png'), dpi=300)
fig.savefig(os.path.join(OUT_DIR, '4-3-fig-01-feedforward-and-mismatch.pdf'))
plt.close(fig)

# ---------- Fig 2: Local Feedback Desensitization (Gm = Km/(s^2+s+1), Go = 1/(8s)) ----------
fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.6), dpi=300)

# (a) Minor loop topology diagram
ax = axes[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
ax.set_title('(a) 积分外置 $G_o=\\frac{1}{8s}$ 与局部去敏拓扑')
draw_arr(ax, 0.3, 6.2, 1.3, 6.2)
ax.text(0.4, 6.5, '$R$', fontsize=8.5)
ax.add_patch(plt.Circle((1.55, 6.2), 0.25, fc='white', ec='#334155', lw=1.1))
ax.text(1.15, 6.45, '$+$', fontsize=8.0, color='#334155')
ax.text(1.33, 5.48, '$-$', fontsize=8.5, color='#334155')
draw_arr(ax, 1.8, 6.2, 2.6, 6.2)
draw_box(ax, 2.6, 5.7, 1.7, 1.0, '$G_o=\\frac{1}{8s}$')
draw_arr(ax, 4.3, 6.2, 5.0, 6.2)
ax.add_patch(plt.Circle((5.25, 6.2), 0.25, fc='white', ec='#059669', lw=1.1))
ax.text(4.85, 6.45, '$+$', fontsize=8.0, color='#334155')
ax.text(5.03, 5.48, '$-$', fontsize=8.5, color='#059669')
draw_arr(ax, 5.5, 6.2, 6.2, 6.2)
draw_box(ax, 6.2, 5.7, 2.2, 1.0, '$G_m=\\frac{K_m}{s^2+s+1}$', fc='#FEF3C7', ec='#D97706')
draw_arr(ax, 8.4, 6.2, 9.6, 6.2)
ax.text(9.3, 6.5, '$Y$', fontsize=8.5)
# Inner minor loop
draw_box(ax, 6.4, 4.4, 1.8, 0.85, '$H(s)$', fc='#ECFDF5', ec='#059669')
ax.plot([8.7, 8.7, 8.2], [6.2, 4.82, 4.82], color='#059669', lw=1.2)
ax.plot([6.4, 5.25, 5.25], [4.82, 4.82, 5.95], color='#059669', lw=1.2)
draw_arr(ax, 5.25, 5.2, 5.25, 5.95, col='#059669')
# Outer loop (stays above y=3.3 so bottom info box never touches it)
ax.plot([9.1, 9.1, 1.55, 1.55], [6.2, 3.35, 3.35, 5.95], color='#334155', lw=1.1)
draw_arr(ax, 1.55, 4.0, 1.55, 5.95)
ax.text(0.4, 0.85, '无反馈: $H=0$\n硬反馈: $H=2$（直流强去敏、降 $K_v$）\n软测速: $H=0.25s$（保 $K_v=0.5$、提阻尼）',
        fontsize=7.9, color='#0F172A', bbox=dict(boxstyle='round,pad=0.35', fc='#F8FAFC', ec='#CBD5E1'))

# (b) Bode magnitude spread under Km in {2.4, 4.0, 5.6}
ax = axes[1]
w_b = np.logspace(-1, 1.5, 800)
s_b = 1j * w_b
kms = [2.4, 4.0, 5.6]
lss = [':', '-', '--']
for km, ls_k in zip(kms, lss):
    M_no = km / (s_b**2 + s_b + 1.0)
    M_hard = km / (s_b**2 + s_b + 1.0 + 2.0*km)
    M_soft = km / (s_b**2 + (1.0 + 0.25*km)*s_b + 1.0)
    lbl_no = '无反馈 ($K_m\\pm 40\\%$ 离散大)' if km == 4.0 else None
    lbl_hard = '硬反馈 $H=2$ (直流强去敏收束)' if km == 4.0 else None
    lbl_soft = '软测速 $H=0.25s$ (保直流且平抑峰)' if km == 4.0 else None
    ax.semilogx(w_b, 20*np.log10(np.abs(M_no)), color='#EA580C', ls=ls_k, lw=1.5 if km==4 else 1.1, label=lbl_no)
    ax.semilogx(w_b, 20*np.log10(np.abs(M_hard)), color='#2563EB', ls=ls_k, lw=1.7 if km==4 else 1.2, label=lbl_hard)
    ax.semilogx(w_b, 20*np.log10(np.abs(M_soft)), color='#059669', ls=ls_k, lw=1.7 if km==4 else 1.2, label=lbl_soft)
ax.annotate('硬反馈收束于\n$0.414\\sim 0.459$\n(约 $-7\\,\\mathrm{dB}$)', xy=(0.15, -7.0), xytext=(0.11, -18.5),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=7.9, color='#1E40AF')
ax.annotate('软测速恒有 $M(0)=K_m$\n（标称 $K_m=4$ 为 $12.04\\,\\mathrm{dB}$）并消峰', xy=(0.15, 12.04), xytext=(0.11, 19.3),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=1.0), fontsize=7.6, color='#065F46')
ax.text(1.75, 19.2, '线型: 虚线 $K_m=5.6$ | 实线 $4.0$ | 点线 $2.4$', fontsize=7.4, color='#334155',
        bbox=dict(boxstyle='round,pad=0.22', fc='white', ec='#CBD5E1', alpha=0.92))
ax.set_xlim(0.1, 15)
ax.set_ylim(-32, 26)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('局部等效环节幅值 $20\\lg|M(j\\omega)|$ (dB)')
ax.set_title('(b) $K_m\\pm 40\\%$ 漂移下幅频簇去敏对比')
ax.grid(True, which='both', ls='--', alpha=0.32)
ax.legend(loc='lower left', fontsize=7.2, framealpha=0.92)

# (c) Outer closed-loop ramp error e(t) for nominal Km=4 + sensitivity comparison
ax = axes[2]
t_o = np.linspace(0, 24.0, 2401)
e_o_no = sim_ramp_err([1.0, 1.0, 1.0, 0.0], [1.0, 1.0, 1.0, 0.5], t_o)
e_o_hard = sim_ramp_err([1.0, 1.0, 9.0, 0.0], [1.0, 1.0, 9.0, 0.5], t_o)
e_o_soft = sim_ramp_err([1.0, 2.0, 1.0, 0.0], [1.0, 2.0, 1.0, 0.5], t_o)

ax.axhline(18.0, color='#94A3B8', ls=':', lw=1.0)
ax.plot(t_o, e_o_no, color='#EA580C', lw=1.8, ls='-.', label='无局部反馈 ($e_{ss}=2$, 振荡)')
ax.plot(t_o, e_o_hard, color='#2563EB', lw=1.8, label='硬反馈 $H=2$ ($e_{ss}\\to 18$, 降阻尼)')
ax.plot(t_o, e_o_soft, color='#059669', lw=2.0, ls='--', label='软测速 $H=0.25s$ ($\\zeta=1.0$, 保 $e_{ss}=2$)')
ax.annotate('硬反馈牺牲低频增益\n斜坡误差趋向 $18$', xy=(16.0, e_o_hard[1600]), xytext=(3.0, 12.0),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=8.0, color='#1E40AF')
ax.annotate('软测速阻尼加倍且稳态保持 $e_{ss}=2$', xy=(14.0, 2.0), xytext=(8.5, 4.8),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=1.0), fontsize=8.0, color='#065F46')
ax.set_xlim(0, 24)
ax.set_ylim(0, 19.2)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('外环单位斜坡误差 $e(t)$')
ax.set_title('(c) 软测速 vs 硬反馈外环斜坡误差与阻尼')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='upper left', fontsize=7.3, framealpha=0.92)

plt.tight_layout()
fig.savefig(os.path.join(OUT_DIR, '4-3-fig-02-local-feedback-desensitization.png'), dpi=300)
fig.savefig(os.path.join(OUT_DIR, '4-3-fig-02-local-feedback-desensitization.pdf'))
plt.close(fig)
print('Saved 4-3 figures successfully.')
