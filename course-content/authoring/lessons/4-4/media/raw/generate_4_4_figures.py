import os
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.gridspec import GridSpec
from mpl_toolkits.axes_grid1.inset_locator import inset_axes

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/4-4/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-4/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

# ============================================================
# Fig 1: (a) Equal-aspect root locus + inset, (b) u(t) jump/derivative-on-y, (c) P1..P4 step comparison
# ============================================================
fig, axes = plt.subplots(1, 3, figsize=(16.0, 4.9), dpi=300)

# (a) Equal-aspect Root Locus + Zoomed Inset for Origin Dipole & Pole Shift
ax = axes[0]
zc = 2.0 + 2.0 * np.sqrt(3) * np.tan(np.radians(15))
pc = 2.0 + 2.0 * np.sqrt(3) * np.tan(np.radians(45))
K_star = 4.0 * 2.0 * np.sqrt(3) * abs(-2 + 1j*2*np.sqrt(3) + pc) / abs(-2 + 1j*2*np.sqrt(3) + zc)

k_scan = np.concatenate([np.linspace(0, 6, 160), np.linspace(6, 65, 200)])
den_lead = np.convolve([1, 2, 0], [1, pc])
num_lead = np.array([1, zc])
for k in k_scan:
    r = np.roots(den_lead + k * np.pad(num_lead, (len(den_lead) - len(num_lead), 0)))
    ax.scatter(r.real, r.imag, color='#93C5FD', s=3.0, alpha=0.65)

ax.scatter([-2, -2], [2 * np.sqrt(3), -2 * np.sqrt(3)], color='#2563EB', marker='o', s=52, zorder=6,
           label='仅超前主导极点 $(-2\\pm j3.464)$')
den_dip = np.convolve(den_lead, [1, 0.005])
num_dip = np.convolve(num_lead, [1, 0.05])
r_dip = np.roots(den_dip + K_star * np.pad(num_dip, (len(den_dip) - len(num_dip), 0)))
ax.scatter(r_dip.real, r_dip.imag, color='#DC2626', marker='x', s=54, lw=1.7, zorder=7,
           label='叠加偶极子闭环极点')
ax.scatter([0, -2, -pc, -0.005], [0, 0, 0, 0], color='#1E293B', marker='x', s=42, zorder=5, label='开环极点')
ax.scatter([-zc, -0.05], [0, 0], facecolors='none', edgecolors='#059669', marker='o', s=46, lw=1.4, zorder=5, label='开环零点')

r_ray = np.linspace(0, 6.2, 50)
ax.plot(-0.5 * r_ray, np.sqrt(3) / 2 * r_ray, color='#64748B', ls='--', lw=0.95, label='$\\zeta=0.5$ 等阻尼射线')
ax.plot(-0.5 * r_ray, -np.sqrt(3) / 2 * r_ray, color='#64748B', ls='--', lw=0.95)
ax.axvline(0, color='#94A3B8', lw=0.8)
ax.axhline(0, color='#94A3B8', lw=0.8)
ax.annotate('微移 $-1.973\\pm j3.453$\n(偏差 $-0.562^\\circ$)', xy=(-1.973, 3.453), xytext=(-5.8, 3.55),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.5, color='#991B1B')

# Zoomed inset for near-origin dipole placed in clean upper-left whitespace
ax_in = inset_axes(ax, width="100%", height="100%", loc='lower left',
                   bbox_to_anchor=(0.05, 0.56, 0.38, 0.22), bbox_transform=ax.transAxes)
ax_in.axvline(0, color='#94A3B8', lw=0.6)
ax_in.axhline(0, color='#94A3B8', lw=0.6)
ax_in.scatter([0, -0.005], [0, 0], color='#1E293B', marker='x', s=32)
ax_in.scatter([-0.05], [0], facecolors='none', edgecolors='#059669', marker='o', s=40, lw=1.4)
ax_in.scatter([-0.050444], [0], color='#DC2626', marker='x', s=38, lw=1.5)
ax_in.text(-0.006, 0.007, '$-0.005$', fontsize=6.4, ha='center', color='#1E293B')
ax_in.text(-0.044, -0.015, '$-0.050$ / $-0.0504$', fontsize=6.1, ha='center', color='#991B1B')
ax_in.set_xlim(-0.072, 0.014)
ax_in.set_ylim(-0.025, 0.021)
ax_in.set_xticks([-0.05, 0.0])
ax_in.set_yticks([])
ax_in.tick_params(labelsize=6.5)
ax_in.set_title('近原点偶极子放大', fontsize=7.0, pad=2)

ax.set_xlim(-6.1, 0.7)
ax.set_ylim(-4.5, 4.5)
ax.set_aspect('equal', adjustable='box')
ax.grid(True, alpha=0.25)
ax.set_xlabel('实部 $\\mathrm{Re}(s)$')
ax.set_ylabel('虚部 $\\mathrm{Im}(s)$')
ax.set_title('(a) 等比例根轨迹超前与滞后偶极子')
ax.legend(loc='lower left', fontsize=6.6, framealpha=0.93)

# (b) Incomplete derivative N=10 vs Derivative-on-y u(t)
ax = axes[1]
t_u = np.linspace(0, 1.8, 600)
# Exact KP-163 params from unrounded analytical calculation
w0 = 2.0
P3_j2 = 1.0 / (2j * (1 + 2j) * (1 + 1j))
C_j2 = np.exp(-1j * np.radians(130)) / P3_j2
Kp = float(np.real(C_j2))
# 2*Kd - Ki/2 = Im(C_j2), Ki*Kd = Kp^2/4 => Kd - (Kp^2/16)/Kd = Im(C_j2)/2
im_c = float(np.imag(C_j2))
Kd = float((im_c/2 + np.sqrt((im_c/2)**2 + Kp**2/4)) / 2)
Ki = float(Kp**2 / (4 * Kd))
N = 10.0
Tf = Kd / (Kp * N)
P3_num = np.array([1.0])
P3_den = np.array([0.5, 1.5, 1.0, 0.0])
C_err_num = np.array([Kp * Tf + Kd, Kp + Ki * Tf, Ki])
C_err_den = np.array([Tf, 1.0, 0.0])
den_cl_b = np.polyadd(np.convolve(C_err_den, P3_den), np.convolve(C_err_num, P3_num))
_, u_err = signal.step(signal.lti(np.convolve(C_err_num, P3_den), den_cl_b), T=t_u)

num_u_dy = np.convolve(np.convolve([Kp, Ki], [Tf, 1.0]), P3_den)
_, u_dy = signal.step(signal.lti(num_u_dy, den_cl_b), T=t_u)
pk_dy = float(np.max(u_dy))
t_pk_dy = float(t_u[np.argmax(u_dy)])

Tf40 = Kd / (Kp * 40.0)
C40_num = np.array([Kp * Tf40 + Kd, Kp + Ki * Tf40, Ki])
C40_den = np.array([Tf40, 1.0, 0.0])
den_cl_40 = np.polyadd(np.convolve(C40_den, P3_den), np.convolve(C40_num, P3_num))
_, u_err40 = signal.step(signal.lti(np.convolve(C40_num, P3_den), den_cl_40), T=t_u)

ax.plot(t_u, u_err40, color='#94A3B8', lw=1.4, ls=':', label=f'高截止滤波 $N=40$ 误差微分 ($u(0^+)={Kp*(1+40):.1f}$)')
ax.plot(t_u, u_err, color='#DC2626', lw=1.8, ls='--', label=f'不完全微分 $N=10$ 误差微分 ($u(0^+)={Kp*(1+10):.2f}$)')
ax.plot(t_u, u_dy, color='#059669', lw=2.2, label=f'微分先行 ($u(0^+)=K_p={Kp:.2f}$, 峰值 ${pk_dy:.2f}$)')
ax.annotate('误差微分引起初始控制量突增\n($u(0^+)=K_p(1+N)$)', xy=(0.02, Kp*(1+N)), xytext=(0.35, 36.0),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.6, color='#991B1B')
ax.annotate(f'微分先行消除设定值跳变冲击\n初值 $K_p={Kp:.2f}$ (峰值 ${pk_dy:.2f}$)', xy=(t_pk_dy, pk_dy), xytext=(0.45, 13.0),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.6, color='#065F46')
ax.axhline(0, color='#94A3B8', lw=0.8)
ax.set_xlim(-0.03, 1.8)
ax.set_ylim(-5, 102)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('控制器输出 $u(t)$')
ax.set_title('(b) 不完全微分与微分先行抑制阶跃突增')
ax.legend(loc='upper right', fontsize=6.6, framealpha=0.93)

# (c) Multi-method comparison (with explicit plant names in legend!)
ax = axes[2]
t_s = np.linspace(0, 14.0, 2000)
P1_num, P1_den = np.array([1.0]), np.convolve([2.0, 1.0], np.convolve([1.0, 1.0], [0.5, 1.0]))
_, y_ol = signal.step(signal.lti(P1_num, P1_den), T=t_s)
ax.plot(t_s, y_ol, color='#475569', lw=1.8, label='$P_1$ 开环 S 形响应')

# Unrounded inflection point on P1
dy_ol = np.gradient(y_ol, t_s)
idx_inf = int(np.argmax(dy_ol))
t_inf = float(t_s[idx_inf])
y_inf = float(y_ol[idx_inf])
Rmax = float(dy_ol[idx_inf])
tau_zn = t_inf - y_inf / Rmax
T_zn = 1.0 / Rmax
t_tan = np.linspace(tau_zn, tau_zn + T_zn, 100)
ax.plot(t_tan, Rmax * (t_tan - tau_zn), color='#F59E0B', lw=1.6, ls='--', label='切线 ($\\tau=0.778, T=4.309$)')
ax.scatter([tau_zn, t_inf, tau_zn + T_zn], [0.0, y_inf, 1.0], color='#D97706', s=24, zorder=5)

# Unrounded Z-N1 PID on P1
Kp1, Ti1, Td1 = 1.2 * T_zn / tau_zn, 2.0 * tau_zn, 0.5 * tau_zn
Tf1 = Td1 / 10.0
C1_num = [Kp1 * (Tf1 + Td1), Kp1 * (1.0 + Tf1 / Ti1), Kp1 / Ti1]
C1_den = [Tf1, 1.0, 0.0]
den_zn1 = np.polyadd(np.convolve(C1_den, P1_den), np.convolve(C1_num, P1_num))
_, y_zn1 = signal.step(signal.lti(np.convolve(C1_num, P1_num), den_zn1), T=t_s)
os_zn1 = (np.max(y_zn1) - 1.0) * 100.0
ax.plot(t_s, y_zn1, color='#DC2626', lw=1.7, label=f'Z-N1 PID (对象 $P_1$, $\\sigma\\%={os_zn1:.2f}\\%$)')

# Z-N2 PID on P2 = 1/(s+1)^3
P2_den = np.array([1.0, 3.0, 3.0, 1.0])
Ku2, Tu2 = 8.0, 2.0 * np.pi / np.sqrt(3)
Kp2, Ti2, Td2 = 0.6 * Ku2, 0.5 * Tu2, 0.125 * Tu2
Tf2 = Td2 / 10.0
C2_num = [Kp2 * (Tf2 + Td2), Kp2 * (1.0 + Tf2 / Ti2), Kp2 / Ti2]
C2_den = [Tf2, 1.0, 0.0]
den_zn2 = np.polyadd(np.convolve(C2_den, P2_den), C2_num)
_, y_zn2 = signal.step(signal.lti(C2_num, den_zn2), T=t_s)
ax.plot(t_s, y_zn2, color='#9333EA', lw=1.5, ls='-.', label='Z-N2 PID (对象 $P_2$, $\\sigma\\%=42.73\\%$)')

# KP-164 Root-locus PID on P4=1/(s^2+7s+7)
P4_den = [1.0, 7.0, 7.0]
C4_num, C4_den = [1.0, 7.0, 12.0], [1.0, 0.0]
den_kp164 = np.polyadd(np.convolve(C4_den, P4_den), C4_num)
_, y_kp164 = signal.step(signal.lti(C4_num, den_kp164), T=t_s)
ax.plot(t_s, y_kp164, color='#2563EB', lw=1.9, label='根轨迹 PID (对象 $P_4$, $\\sigma\\%=5.39\\%$)')

ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.annotate('Z-N1 ($P_1$) 超调 $53.07\\%$', xy=(2.1, 1.531), xytext=(4.8, 1.48),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.5, color='#991B1B')
ax.annotate('$t_{\\mathrm{inf}}=2.01\\,\\mathrm{s}$', xy=(t_inf, y_inf), xytext=(3.8, 0.14),
            arrowprops=dict(arrowstyle='->', color='#B45309', lw=0.9), fontsize=7.5, color='#92400E')
ax.set_xlim(0, 14.0)
ax.set_ylim(-0.04, 1.72)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('单位阶跃输出 $y(t)$')
ax.set_title('(c) S 形切线辨识与三对象闭环响应对比')
ax.legend(loc='lower right', fontsize=6.4, framealpha=0.93)

fig.tight_layout()
fig.savefig(f'{OUT_PUB}/4-4-fig-01-root-locus-pid-and-zn.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-4-fig-01-root-locus-pid-and-zn.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PUB}/4-4-fig-01-root-locus-pid-and-zn.pdf', bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-4-fig-01-root-locus-pid-and-zn.pdf', bbox_inches='tight')
plt.close(fig)

# ============================================================
# Fig 2: (a) Bode Lead & Lag, (b) Hu 6-6 Lag-Lead, (c) Notch & Mismatch (untruncated data)
# ============================================================
fig2 = plt.figure(figsize=(15.8, 5.1), dpi=300)
gs2 = GridSpec(2, 3, height_ratios=[1.0, 1.0], hspace=0.36, wspace=0.26)
w = np.logspace(-1.5, 2.0, 900)
s_jw = 1j * w

ax_am = fig2.add_subplot(gs2[0, 0])
ax_ap = fig2.add_subplot(gs2[1, 0], sharex=ax_am)

G_lead0 = 10.0 / (s_jw * (0.5 * s_jw + 1.0))
a69, T69 = 3.230801, 0.095406
G_lead1 = G_lead0 * (1.0 + a69 * T69 * s_jw) / (1.0 + T69 * s_jw)

G_lag0 = 20.0 / (s_jw * (s_jw + 1.0) * (0.5 * s_jw + 1.0))
b70 = 36.705
T70 = 1.0 / (0.1 * 0.478145)
G_lag1 = G_lag0 * (1.0 + T70 * s_jw) / (1.0 + b70 * T70 * s_jw)

for L, col, ls, lbl in [
    (G_lead0, '#93C5FD', '--', '超前校正前 ($\\gamma_0=25.2^\\circ$)'),
    (G_lead1, '#2563EB', '-', '超前校正后 ($\\omega_c\'=5.83,\\; \\gamma=50.8^\\circ$)'),
    (G_lag0, '#FCA5A5', '--', '滞后校正前 ($\\gamma_0=-40.4^\\circ$)'),
    (G_lag1, '#DC2626', '-', '滞后校正后 ($\\omega_c\'=0.48,\\; \\gamma=45.3^\\circ$)'),
]:
    ax_am.semilogx(w, 20 * np.log10(np.abs(L)), color=col, ls=ls, lw=1.7, label=lbl)
    ph = np.degrees(np.unwrap(np.angle(L)))
    while ph[0] > -45:
        ph -= 360.0
    ax_ap.semilogx(w, ph, color=col, ls=ls, lw=1.7)

ax_am.axhline(0, color='#475569', lw=0.9, ls=':')
ax_ap.axhline(-180, color='#475569', lw=0.9, ls=':')
ax_am.set_ylim(-55, 65)
ax_ap.set_ylim(-260, -75)
ax_am.grid(True, which='both', alpha=0.25)
ax_ap.grid(True, which='both', alpha=0.25)
ax_am.set_ylabel('幅值 $20\\lg|L|$ (dB)')
ax_ap.set_ylabel('相角 $\\angle L$ (deg)')
ax_ap.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_am.set_title('(a) Bode 超前 $\\omega_m$ 对齐与滞后避相对比')
ax_am.legend(loc='upper right', fontsize=6.4, framealpha=0.92)
plt.setp(ax_am.get_xticklabels(), visible=False)

# (b) Hu 6-6 Lag-Lead Bode (KP-171)
ax_bm = fig2.add_subplot(gs2[0, 1])
ax_bp = fig2.add_subplot(gs2[1, 1], sharex=ax_bm)

G71_0 = 180.0 / (s_jw * (0.5 * s_jw + 1.0) * (s_jw / 6.0 + 1.0))
wa, wb, alp = 0.78, 2.0, 50.0
Gc71 = (1.0 + s_jw / wa) * (1.0 + s_jw / wb) / ((1.0 + alp * s_jw / wa) * (1.0 + s_jw / (alp * wb)))
G71_1 = Gc71 * G71_0

for L, col, ls, lbl in [
    (G71_0, '#64748B', '--', '校正前 $G_0$ ($\\omega_{c0}=12.43,\\; \\gamma_0=-55.1^\\circ$)'),
    (G71_1, '#059669', '-', '滞后-超前校正后 ($\\gamma\'=46.5^\\circ, K_g=28.1\\,\\mathrm{dB}$)'),
]:
    ax_bm.semilogx(w, 20 * np.log10(np.abs(L)), color=col, ls=ls, lw=1.9, label=lbl)
    ph = np.degrees(np.unwrap(np.angle(L)))
    while ph[0] > -45:
        ph -= 360.0
    ax_bp.semilogx(w, ph, color=col, ls=ls, lw=1.9)

ax_bm.axhline(0, color='#475569', lw=0.9, ls=':')
ax_bp.axhline(-180, color='#DC2626', lw=1.0, ls='--')
ax_bp.scatter([3.2528], [-133.54], color='#059669', s=32, zorder=5)
ax_bp.annotate('$\\omega_c\'=3.253$\n$\\gamma\'=46.46^\\circ$', xy=(3.253, -133.54), xytext=(6.5, -112),
               arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.6, color='#065F46')
ax_bm.set_ylim(-55, 85)
ax_bp.set_ylim(-270, -75)
ax_bm.grid(True, which='both', alpha=0.25)
ax_bp.grid(True, which='both', alpha=0.25)
ax_bm.set_ylabel('幅值 $20\\lg|L|$ (dB)')
ax_bp.set_ylabel('相角 $\\angle L$ (deg)')
ax_bp.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_bm.set_title('(b) 胡寿松例 6-6 滞后-超前综合前后 Bode 图')
ax_bm.legend(loc='upper right', fontsize=6.4, framealpha=0.92)
plt.setp(ax_bm.get_xticklabels(), visible=False)

# (c) Notch filter + mismatch wf=11.25 (full raw data, natural ylim viewport)
ax_cm = fig2.add_subplot(gs2[0, 2])
ax_ct = fig2.add_subplot(gs2[1, 2])

L168_0 = (3.0 / s_jw) * (225.0 / (s_jw**2 + 1.5 * s_jw + 225.0))
Gn = (s_jw**2 + 1.5 * s_jw + 225.0) / (s_jw**2 + 15.0 * s_jw + 225.0)
L168_1 = Gn * L168_0
L168_mis = Gn * (3.0 / s_jw) * (11.25**2 / (s_jw**2 + 2 * 0.05 * 11.25 * s_jw + 11.25**2))

ax_cm.semilogx(w, 20 * np.log10(np.abs(L168_0)), color='#DC2626', ls='--', lw=1.7, label='未校正 $L_0$ (+6.02 dB 尖峰)')
ax_cm.semilogx(w, 20 * np.log10(np.abs(L168_1)), color='#2563EB', lw=2.0, label='陷波后 $\\omega_0=15$ ($\\gamma=78.0^\\circ$)')
ax_cm.semilogx(w, 20 * np.log10(np.abs(L168_mis)), color='#D97706', ls='-.', lw=1.5, label='谐振漂移 $\\omega_f=11.25$ 尖峰再起')
ax_cm.axhline(0, color='#475569', lw=0.9, ls=':')
ax_cm.set_xlim(0.2, 60.0)
ax_cm.set_ylim(-38, 35)
ax_cm.grid(True, which='both', alpha=0.25)
ax_cm.set_ylabel('开环幅值 (dB)')
ax_cm.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_cm.set_title('(c) 陷波抑振复稳与模态漂移失稳反例')
ax_cm.legend(loc='lower left', fontsize=6.4, framealpha=0.92)

t_n = np.linspace(0, 6.0, 900)
_, y_n_ok = signal.step(signal.lti([675.0], [1.0, 15.0, 225.0, 675.0]), T=t_n)
_, y_n_bad = signal.step(signal.lti([675.0], [1.0, 1.5, 225.0, 675.0]), T=t_n)
n_mis = 3.0 * (11.25**2) * np.array([1.0, 1.5, 225.0])
d_mis_ol = np.convolve([1.0, 0.0], np.convolve([1.0, 1.125, 11.25**2], [1.0, 15.0, 225.0]))
_, y_n_mis = signal.step(signal.lti(n_mis, np.polyadd(d_mis_ol, n_mis)), T=t_n)

ax_ct.plot(t_n, y_n_ok, color='#2563EB', lw=2.0, label='陷波对准 $\\omega_0=15$（全稳定）')
ax_ct.plot(t_n, y_n_mis, color='#D97706', lw=1.6, ls='-.', label='模态漂移 $\\omega_f=11.25$（发散 $+0.134$）')
ax_ct.plot(t_n, y_n_bad, color='#DC2626', lw=1.0, ls='--', alpha=0.55, label='未陷波 $L_0$（剧烈发散出界）')
ax_ct.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax_ct.set_xlim(0, 6.0)
ax_ct.set_ylim(-0.35, 2.35)
ax_ct.grid(True, alpha=0.25)
ax_ct.set_xlabel('时间 $t$ (s)')
ax_ct.set_ylabel('闭环阶跃 $y(t)$')
ax_ct.legend(loc='upper left', fontsize=6.4, framealpha=0.92)

fig2.tight_layout()
fig2.savefig(f'{OUT_PUB}/4-4-fig-02-bode-series-and-notch.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-4-fig-02-bode-series-and-notch.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PUB}/4-4-fig-02-bode-series-and-notch.pdf', bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-4-fig-02-bode-series-and-notch.pdf', bbox_inches='tight')
plt.close(fig2)
print(f"Saved updated 4-4 figures! os_zn1={os_zn1:.4f}%, pk_dy={pk_dy:.4f} at t={t_pk_dy:.4f}s")
