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

OUT_DIR = 'course-content/authoring/lessons/4-2/media/published'

# ---------- Fig 1: Waterbed (LA vs LB), Bandwidth Squeeze (Pendulum), Ms Disk ----------
fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.6), dpi=300)

# (a) Bode sensitivity integral on linear omega axis
ax = axes[0]
w_lin = np.linspace(0.0, 12.0, 2400)
s = 1j * w_lin
SA = (s**2 + 4*s + 3) / (s**2 + 4*s + 11)
SB = (s**2 + 2*s - 3) / (s**2 + 2*s + 5)
lnSA = np.log(np.abs(SA))
lnSB = np.log(np.abs(SB))

ax.axhline(0.0, color='#475569', lw=1.0, ls=':')
ax.plot(w_lin, lnSA, color='#2563EB', lw=2.0, label='$L_A$（开环稳定，净面积 $=0$）')
ax.plot(w_lin, lnSB, color='#DC2626', lw=2.0, ls='--', label='$L_B$（含 $p=1$，净面积 $=\\pi$）')
ax.fill_between(w_lin, 0, lnSA, where=(lnSA < 0), color='#3B82F6', alpha=0.18)
ax.fill_between(w_lin, 0, lnSA, where=(lnSA > 0), color='#60A5FA', alpha=0.22)
ax.fill_between(w_lin, 0, lnSB, where=(lnSB > 0), color='#EF4444', alpha=0.14)
ax.annotate('模型 A: 负 $-1.792$ 与正 $+1.792$ 抵消', xy=(1.0, -0.75), xytext=(2.6, -1.05),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=8.0, color='#1E40AF')
ax.annotate('模型 B ($p=1$): 正面积 $+3.464$\n净恶化 $+\\pi\\approx 3.1416$', xy=(2.34, 0.722), xytext=(4.4, 0.56),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=8.0, color='#991B1B')
ax.set_xlim(0, 10)
ax.set_ylim(-1.35, 0.86)
ax.set_xlabel('线性角频率 $\\omega$ (rad/s)')
ax.set_ylabel('$\\ln|S(j\\omega)|$')
ax.set_title('(a) 线性轴水床全频 $[0,\\infty)$ 积分对比')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='lower right', fontsize=7.8, framealpha=0.92)

# (b) Bandwidth squeeze for inverted pendulum (p=2.68, z=2.09) vs normal well-separated case (p=0.5, z=10)
ax = axes[1]
ax.set_xscale('log')
w_b = np.logspace(-1, 2, 500)
# Top row y=1.5: Normal plant p=0.5, z=10 -> viable window [1.0, 5.0]
ax.axvspan(1.0, 5.0, ymin=0.52, ymax=0.88, color='#10B981', alpha=0.25)
ax.hlines(0.72, 1.0, 5.0, color='#059669', lw=5.0, label='可行窗口示例 ($p=0.5, z=10$: $1.0\\sim 5.0$)')
ax.scatter([1.0, 5.0], [0.72, 0.72], color='#059669', s=35, zorder=5)
ax.text(2.2, 0.80, '宽裕可调窗\n$[2p, z/2]=[1.0, 5.0]$', ha='center', fontsize=8.2, color='#065F46')

# Bottom row y=0.28: Inverted pendulum cart pos p=2.68, z=2.09 -> upper z/2=1.045 < lower 2p=5.36
ax.axvspan(0.1, 1.045, ymin=0.10, ymax=0.45, color='#3B82F6', alpha=0.15)
ax.axvspan(5.36, 100, ymin=0.10, ymax=0.45, color='#EF4444', alpha=0.15)
ax.axvline(1.045, color='#2563EB', ls='--', lw=1.4)
ax.axvline(5.36, color='#DC2626', ls='--', lw=1.4)
ax.annotate('', xy=(1.045, 0.28), xytext=(0.18, 0.28), arrowprops=dict(arrowstyle='<->', color='#2563EB', lw=1.6))
ax.annotate('', xy=(35.0, 0.28), xytext=(5.36, 0.28), arrowprops=dict(arrowstyle='<->', color='#DC2626', lw=1.6))
ax.text(0.42, 0.34, '零点上界\n$\\omega_c\\lesssim 1.045$', ha='center', fontsize=8.0, color='#1E40AF')
ax.text(14.5, 0.34, '极点下界\n$\\omega_c\\gtrsim 5.36$', ha='center', fontsize=8.0, color='#991B1B')
ax.text(2.35, 0.24, '无交集冲突区\n$M_s \\geq \\frac{p+z}{|p-z|}=8.08$', ha='center', va='center',
        fontsize=8.2, color='#7F1D1D', bbox=dict(boxstyle='round,pad=0.25', fc='#FEF2F2', ec='#DC2626', lw=1.0))

ax.set_xlim(0.1, 60)
ax.set_ylim(0, 1.0)
ax.set_yticks([0.28, 0.72])
ax.set_yticklabels(['倒立摆车位\n$p=2.68,z=2.09$', '常规可调\n$p=0.5,z=10$'], fontsize=8.3)
ax.set_xlabel('截止频率 $\\omega_c$ (rad/s)')
ax.set_title('(b) RHP 零极点双侧带宽窗口夹逼')
ax.grid(True, which='both', ls='--', alpha=0.30)

# (c) Nyquist plane 1/Ms disk & margins for L(s)=14.625/[s(s+2)(s+6)]
ax = axes[2]
w_n = np.logspace(-0.4, 1.5, 1500)
L_n = 14.625 / (1j*w_n * (1j*w_n + 2.0) * (1j*w_n + 6.0))
theta = np.linspace(0, 2*np.pi, 400)
# Unit circle & Ms=1.6 disk (r=0.625) & actual d_min=1/1.57597=0.6345
ax.plot(np.cos(theta), np.sin(theta), color='#94A3B8', ls=':', lw=1.1, label='单位圆 $|L|=1$')
r_lim = 1.0 / 1.6
ax.plot(-1 + r_lim*np.cos(theta), r_lim*np.sin(theta), color='#DC2626', ls='--', lw=1.5, label='$M_s=1.6$ 禁区圆 ($r=0.625$)')
ax.fill(-1 + r_lim*np.cos(theta), r_lim*np.sin(theta), color='#EF4444', alpha=0.08)
ax.plot(L_n.real, L_n.imag, color='#2563EB', lw=2.0, label='标杆 $L(j\\omega)$ 轨迹')
# Closest point w=1.673925
w_ms = 1.673925
L_ms = 14.625 / (1j*w_ms * (1j*w_ms + 2.0) * (1j*w_ms + 6.0))
ax.scatter([-1.0, L_ms.real], [0.0, L_ms.imag], color=['#DC2626', '#2563EB'], s=30, zorder=5)
ax.plot([-1.0, L_ms.real], [0.0, L_ms.imag], color='#059669', lw=1.8)
ax.annotate('$d_{\\min}=\\frac{1}{M_s}=0.6345$\n($M_s=1.576\\leq 1.6$)', xy=((L_ms.real-1)/2, L_ms.imag/2),
            xytext=(-1.62, -0.52), arrowprops=dict(arrowstyle='->', color='#059669', lw=1.0), fontsize=8.0, color='#065F46',
            bbox=dict(boxstyle='round,pad=0.18', fc='white', ec='none', alpha=0.92))
ax.annotate('$(-1, j0)$', xy=(-1.0, 0.0), xytext=(-1.55, 0.14), fontsize=8.3, color='#991B1B')
ax.axhline(0, color='#64748B', lw=0.7)
ax.axvline(0, color='#64748B', lw=0.7)
ax.set_xlim(-1.75, 0.45)
ax.set_ylim(-1.35, 0.65)
ax.set_aspect('equal')
ax.set_xlabel('实部 $\\mathrm{Re}\\,L(j\\omega)$')
ax.set_ylabel('虚部 $\\mathrm{Im}\\,L(j\\omega)$')
ax.set_title('(c) 临界点最短距离 $1/M_s$ 鲁棒圆盘')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='lower right', fontsize=7.6, framealpha=0.92)

plt.tight_layout()
fig.savefig(os.path.join(OUT_DIR, '4-2-fig-01-waterbed-and-bandwidth-squeeze.png'), dpi=300)
fig.savefig(os.path.join(OUT_DIR, '4-2-fig-01-waterbed-and-bandwidth-squeeze.pdf'))
plt.close(fig)

# ---------- Fig 2: Loop Shaping Envelopes, Gang of Four, LQR/LQG Return Difference ----------
fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.6), dpi=300)

# (a) Loop Shaping Bode magnitude & boundaries
ax = axes[0]
w_ls = np.logspace(-2, 2, 1500)
s_ls = 1j * w_ls
P_ls = 1.0 / (s_ls * (1.0 + 0.5*s_ls) * (1.0 + s_ls/6.0))
C_ls = 1.21875
L_ls = P_ls * C_ls
mag_dB = 20.0 * np.log10(np.abs(L_ls))
ax.semilogx(w_ls, mag_dB, color='#2563EB', lw=2.2, label='$|L(j\\omega)|$（实算 $\\omega_c=1.060,\\,\\gamma=52.05^\\circ$）')
# Low freq spec: w <= 0.1, |L| >= 10 (20 dB)
ax.fill_between([0.01, 0.1], -60, 20, color='#F59E0B', alpha=0.18, label='低频下界禁区 ($|L|<20\\,\\mathrm{dB}$)')
ax.plot([0.01, 0.1], [20, 20], color='#D97706', lw=1.6, ls='--')
# High freq spec: w >= 10, |L| <= 0.02 (-33.979 dB)
ub_dB = 20.0 * np.log10(0.02)
ax.fill_between([10.0, 100.0], ub_dB, 55, color='#EF4444', alpha=0.14, label='高频上界禁区 ($|L|>-33.98\\,\\mathrm{dB}$)')
ax.plot([10.0, 100.0], [ub_dB, ub_dB], color='#DC2626', lw=1.6, ls='--')
# Mid freq crossover window [0.9, 1.2]
ax.axvspan(0.9, 1.2, color='#10B981', alpha=0.14, label='目标中频穿越窗 $[0.9, 1.2]$')
ax.axhline(0, color='#475569', lw=0.9, ls=':')
ax.scatter([0.1, 1.0603, 10.0], [20*np.log10(12.1706), 0.0, 20*np.log10(0.012297)], color=['#D97706', '#059669', '#DC2626'], s=28, zorder=5)
ax.annotate('$21.71\\,\\mathrm{dB}>20$', xy=(0.1, 21.71), xytext=(0.14, 31),
            arrowprops=dict(arrowstyle='->', color='#D97706', lw=1.0), fontsize=8.0, color='#92400E')
ax.annotate('$-38.20\\,\\mathrm{dB}<-33.98$', xy=(10.0, -38.20), xytext=(1.5, -45),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=8.0, color='#991B1B')
ax.set_xlim(0.01, 100)
ax.set_ylim(-60, 50)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('开环幅值 $20\\lg|L(j\\omega)|$ (dB)')
ax.set_title('(a) 回路成形三频段包络与裕度窗口')
ax.grid(True, which='both', ls='--', alpha=0.32)
ax.legend(loc='lower left', fontsize=7.2, framealpha=0.92)

# (b) Gang of Four magnitudes (log-log)
ax = axes[1]
S_ls = 1.0 / (1.0 + L_ls)
T_ls = L_ls * S_ls
PS_ls = P_ls * S_ls
CS_ls = C_ls * S_ls
ax.loglog(w_ls, np.abs(S_ls), color='#2563EB', lw=2.0, label='$|S|$（抗扰，峰 $M_s=1.576$）')
ax.loglog(w_ls, np.abs(T_ls), color='#DC2626', lw=2.0, ls='--', label='$|T|$（跟踪/高频抑噪）')
ax.loglog(w_ls, np.abs(PS_ls), color='#059669', lw=1.8, ls='-.', label='$|PS|$（输入扰动传至输出）')
ax.loglog(w_ls, np.abs(CS_ls), color='#7C3AED', lw=1.8, ls=':', label='$|CS|$（噪声/参考至控制量）')
ax.axhline(1.6, color='#991B1B', lw=1.1, ls='--')
ax.scatter([1.6739], [1.5760], color='#2563EB', s=28, zorder=5)
ax.annotate('$M_s=1.576\\leq 1.6$\n($\\omega=1.674$)', xy=(1.6739, 1.5760), xytext=(3.0, 2.3),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=8.0, color='#1E40AF')
ax.set_xlim(0.02, 50)
ax.set_ylim(0.008, 6.5)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('幅值（对数坐标）')
ax.set_title('(b) 四灵敏度矩阵 (Gang of Four) 联合校核')
ax.grid(True, which='both', ls='--', alpha=0.32)
ax.legend(loc='upper left', fontsize=7.2, framealpha=0.94)

# (c) LQR unit disk vs LQG breach (H=3) vs LTR demo (H=30)
ax = axes[2]
w_k = np.logspace(-2, 3, 2500)
s_k = 1j * w_k
L_lqr = 3.0 / (s_k - 1.0)
L_lqg = 9.0 / ((s_k - 1.0) * (s_k + 5.0))
L_h30 = 90.0 / ((s_k - 1.0) * (s_k + 32.0))
theta = np.linspace(0, 2*np.pi, 400)
ax.plot(-1 + np.cos(theta), np.sin(theta), color='#475569', lw=1.4, ls='--', label='LQR 单位禁区圆 ($r=1, M_s=1$)')
ax.fill(-1 + np.cos(theta), np.sin(theta), color='#94A3B8', alpha=0.14)
ax.plot(L_lqr.real, L_lqr.imag, color='#059669', lw=2.2, label='全状态 LQR ($\\gamma=70.53^\\circ$)')
ax.plot(L_lqg.real, L_lqg.imag, color='#DC2626', lw=2.0, label='观测器 LQG $H=3$ ($M_s=1.512$, 破缺)')
ax.plot(L_h30.real, L_h30.imag, color='#2563EB', lw=1.6, ls='-.', label='高增益恢复 $H=30$ ($M_s=1.078$)')
# Perturbed k=0.52 scaled critical point -1/k = -1/0.52 = -1.9231
ax.scatter([-1.0, -1.0/0.52], [0.0, 0.0], color=['#DC2626', '#7C3AED'], s=[32, 38], zorder=6)
ax.annotate('$(-1, j0)$', xy=(-1.0, 0.0), xytext=(-1.12, 0.25), fontsize=8.0, color='#991B1B')
ax.annotate('摄动 $k=0.52$ 临界点\n$-1/k=-1.923$\n(LQG 未包围该点，闭环失稳)', xy=(-1.923, 0.0), xytext=(-3.12, 0.24),
            arrowprops=dict(arrowstyle='->', color='#7C3AED', lw=1.0), fontsize=7.6, color='#5B21B6',
            bbox=dict(boxstyle='round,pad=0.18', fc='white', ec='none', alpha=0.90))
ax.axhline(0, color='#64748B', lw=0.7)
ax.axvline(0, color='#64748B', lw=0.7)
ax.set_xlim(-3.2, 0.45)
ax.set_ylim(-1.65, 1.55)
ax.set_aspect('equal')
ax.set_xlabel('实部 $\\mathrm{Re}\\,L(j\\omega)$')
ax.set_ylabel('虚部 $\\mathrm{Im}\\,L(j\\omega)$')
ax.set_title('(c) 卡尔曼圆盘禁区与观测器裕度破缺')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='upper left', fontsize=6.9, framealpha=0.94)

plt.tight_layout()
fig.savefig(os.path.join(OUT_DIR, '4-2-fig-02-loop-shaping-and-kalman-disk.png'), dpi=300)
fig.savefig(os.path.join(OUT_DIR, '4-2-fig-02-loop-shaping-and-kalman-disk.pdf'))
plt.close(fig)
print('Saved 4-2 figures successfully.')
