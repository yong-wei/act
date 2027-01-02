import os
import subprocess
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


def save_webp_and_pdf(fig, stem):
    png_tmp = os.path.join(OUT_PUB, f'{stem}.png')
    fig.savefig(png_tmp, dpi=300, bbox_inches='tight')
    for d in (OUT_PUB, OUT_PROC):
        fig.savefig(os.path.join(d, f'{stem}.pdf'), bbox_inches='tight')
        webp_path = os.path.join(d, f'{stem}.webp')
        subprocess.run(['cwebp', '-q', '92', png_tmp, '-o', webp_path], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    plt.close(fig)


# ============================================================
# Fig 1: (a) Three Series Networks Bode, (b) Root Locus Lead + Dipole, (c) Notch Filter & Drift
# ============================================================
fig1 = plt.figure(figsize=(16.0, 5.1), dpi=300)
gs1 = GridSpec(2, 3, height_ratios=[1.0, 1.0], hspace=0.36, wspace=0.28)

# (a) Three Classic Series Networks Normalized Bode (mag + phase)
ax_am = fig1.add_subplot(gs1[0, 0])
ax_ap = fig1.add_subplot(gs1[1, 0], sharex=ax_am)
w1 = np.logspace(-2.0, 2.5, 900)
s1 = 1j * w1

a_n = 3.230801
T_lead = 1.0 / np.sqrt(a_n)  # wm = 1 rad/s
G_lead_net = (1.0 + a_n * T_lead * s1) / (1.0 + T_lead * s1)

b_n = 10.0
T_lag = 1.0  # zero at 1 rad/s, pole at 0.1 rad/s
G_lag_net = (1.0 + T_lag * s1) / (1.0 + b_n * T_lag * s1)

# Lag-lead: pole 0.03, zero 0.3, zero 3, pole 30
G_ll_net = ((1.0 + s1 / 0.3) * (1.0 + s1 / 3.0)) / ((1.0 + s1 / 0.03) * (1.0 + s1 / 30.0))

for G, col, ls, lbl in [
    (G_lead_net, '#2563EB', '-', '超前网络 ($a=3.23,\\;\\varphi_m=+31.8^\\circ$)'),
    (G_lag_net, '#DC2626', '--', '滞后网络 ($b=10,\\;-20\\,\\mathrm{dB}$ 高频衰减)'),
    (G_ll_net, '#059669', '-.', '滞后-超前网络（双频段补偿）'),
]:
    ax_am.semilogx(w1, 20.0 * np.log10(np.abs(G)), color=col, ls=ls, lw=1.9, label=lbl)
    ax_ap.semilogx(w1, np.degrees(np.angle(G)), color=col, ls=ls, lw=1.9)

ax_am.axhline(0, color='#64748B', lw=0.8, ls=':')
ax_ap.axhline(0, color='#64748B', lw=0.8, ls=':')
ax_am.scatter([1.0], [10.0 * np.log10(a_n)], color='#2563EB', s=28, zorder=5)
ax_am.annotate('$+10\\lg a$\n($+5.09\\,\\mathrm{dB}$)', xy=(1.0, 5.09), xytext=(2.8, 12.5),
               arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.6, color='#1E40AF')
ax_am.annotate('高频渐近 $+20\\lg a$', xy=(80, 10.18), xytext=(15, 14.5),
               arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.8), fontsize=7.3, color='#1E40AF')
ax_ap.annotate('滞后全频负相角\n（靠降频避相）', xy=(0.316, -54.9), xytext=(2.2, -55.0),
               arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.4, color='#991B1B')
ax_am.set_ylim(-24, 20)
ax_ap.set_ylim(-68, 52)
ax_am.grid(True, which='both', alpha=0.25)
ax_ap.grid(True, which='both', alpha=0.25)
ax_am.set_ylabel('幅值 $20\\lg|G_c|$ (dB)')
ax_ap.set_ylabel('相角 $\\angle G_c$ (deg)')
ax_ap.set_xlabel('归一化角频率 $\\omega$ (rad/s)')
ax_am.set_title('(a) 三大经典串联校正网络 Bode 机理对比')
ax_am.legend(loc='lower left', fontsize=6.7, framealpha=0.93)
plt.setp(ax_am.get_xticklabels(), visible=False)

# (b) Root Locus Lead (Angle-Deficiency Bisector) + Near-Origin Dipole (spans both rows)
ax_b = fig1.add_subplot(gs1[:, 1])
zc = 2.0 + 2.0 * np.sqrt(3) * np.tan(np.radians(15))
pc = 2.0 + 2.0 * np.sqrt(3) * np.tan(np.radians(45))
sd = -2.0 + 1j * 2.0 * np.sqrt(3)
K_star = abs(sd) * abs(sd + 2.0) * abs(sd + pc) / abs(sd + zc)

k_scan = np.concatenate([np.linspace(0, 6, 160), np.linspace(6, 65, 220)])
den_lead = np.convolve([1, 2, 0], [1, pc])
num_lead = np.array([1, zc])
for k in k_scan:
    r = np.roots(den_lead + k * np.pad(num_lead, (len(den_lead) - len(num_lead), 0)))
    ax_b.scatter(r.real, r.imag, color='#93C5FD', s=2.8, alpha=0.65)

# Bisector geometry rays from sd
ax_b.plot([-2.0, -5.8], [2*np.sqrt(3), 2*np.sqrt(3)], color='#94A3B8', ls=':', lw=1.0)
ax_b.plot([-2.0, 0.0], [2*np.sqrt(3), 0.0], color='#94A3B8', ls=':', lw=1.0)
ax_b.plot([-2.0, -zc], [2*np.sqrt(3), 0.0], color='#059669', ls='--', lw=1.15, label='角亏平分线 $\\pm\\varphi/2$ 射线')
ax_b.plot([-2.0, -pc], [2*np.sqrt(3), 0.0], color='#059669', ls='--', lw=1.15)

ax_b.scatter([-2, -2], [2 * np.sqrt(3), -2 * np.sqrt(3)], color='#2563EB', marker='o', s=54, zorder=6,
             label='超前目标极点 $(-2\\pm j3.464)$')
den_dip = np.convolve(den_lead, [1, 0.005])
num_dip = np.convolve(num_lead, [1, 0.05])
r_dip = np.roots(den_dip + K_star * np.pad(num_dip, (len(den_dip) - len(num_dip), 0)))
ax_b.scatter(r_dip.real, r_dip.imag, color='#DC2626', marker='x', s=56, lw=1.7, zorder=7,
             label='加偶极子闭环极点 ($K_v\\times 10$)')
ax_b.scatter([0, -2, -pc, -0.005], [0, 0, 0, 0], color='#1E293B', marker='x', s=42, zorder=5, label='开环极点')
ax_b.scatter([-zc, -0.05], [0, 0], facecolors='none', edgecolors='#059669', marker='o', s=46, lw=1.4, zorder=5, label='开环零点')

ax_b.axvline(0, color='#94A3B8', lw=0.8)
ax_b.axhline(0, color='#94A3B8', lw=0.8)
ax_b.annotate('微移 $-1.973\\pm j3.453$\n(偏角仅 $-0.562^\\circ$)', xy=(-1.973, 3.453), xytext=(-5.85, 2.35),
              arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.4, color='#991B1B')

ax_in = inset_axes(ax_b, width="100%", height="100%", loc='lower left',
                   bbox_to_anchor=(0.05, 0.06, 0.42, 0.22), bbox_transform=ax_b.transAxes)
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

ax_b.set_xlim(-6.1, 0.7)
ax_b.set_ylim(-4.5, 4.5)
ax_b.set_aspect('equal', adjustable='box')
ax_b.grid(True, alpha=0.25)
ax_b.set_xlabel('实部 $\\mathrm{Re}(s)$')
ax_b.set_ylabel('虚部 $\\mathrm{Im}(s)$')
ax_b.set_title('(b) 根轨迹角亏平分线超前与近原点偶极子')
ax_b.legend(loc='lower right', fontsize=6.5, framealpha=0.93)

# (c) Notch filter Bode magnitude (top) + Step response (bottom)
ax_cm = fig1.add_subplot(gs1[0, 2])
ax_ct = fig1.add_subplot(gs1[1, 2])
w_n = np.logspace(-0.7, 1.8, 900)
s_n = 1j * w_n

L68_0 = (3.0 / s_n) * (225.0 / (s_n**2 + 1.5 * s_n + 225.0))
Gn = (s_n**2 + 1.5 * s_n + 225.0) / (s_n**2 + 15.0 * s_n + 225.0)
L68_1 = Gn * L68_0
L68_mis = Gn * (3.0 / s_n) * (11.25**2 / (s_n**2 + 2 * 0.05 * 11.25 * s_n + 11.25**2))

ax_cm.semilogx(w_n, 20 * np.log10(np.abs(L68_0)), color='#DC2626', ls='--', lw=1.7, label='未校正 $L_0$ (+6.02 dB 尖峰)')
ax_cm.semilogx(w_n, 20 * np.log10(np.abs(L68_1)), color='#2563EB', lw=2.0, label='陷波对准 $\\omega_0=15$ ($\\gamma=78.0^\\circ$)')
ax_cm.semilogx(w_n, 20 * np.log10(np.abs(L68_mis)), color='#D97706', ls='-.', lw=1.5, label='模态漂移 $\\omega_f=11.25$ 尖峰再起')
ax_cm.axhline(0, color='#475569', lw=0.9, ls=':')
ax_cm.set_xlim(0.2, 60.0)
ax_cm.set_ylim(-38, 35)
ax_cm.grid(True, which='both', alpha=0.25)
ax_cm.set_ylabel('开环幅值 (dB)')
ax_cm.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_cm.set_title('(c) 陷波抑振复稳与模态漂移失稳边界')
ax_cm.legend(loc='lower left', fontsize=6.4, framealpha=0.92)

t_n = np.linspace(0, 6.0, 900)
_, y_n_ok = signal.step(signal.lti([675.0], [1.0, 15.0, 225.0, 675.0]), T=t_n)
_, y_n_bad = signal.step(signal.lti([675.0], [1.0, 1.5, 225.0, 675.0]), T=t_n)
num_mis = np.convolve([3.0 * 11.25**2], [1.0, 1.5, 225.0])
den_mis_ol = np.convolve([1.0, 0.0], np.convolve([1.0, 1.125, 11.25**2], [1.0, 15.0, 225.0]))
den_mis_cl = np.polyadd(den_mis_ol, num_mis)
_, y_n_mis = signal.step(signal.lti(num_mis, den_mis_cl), T=t_n)

ax_ct.plot(t_n, y_n_bad, color='#DC2626', ls='--', lw=1.4, label='未陷波（发散越出视口）')
ax_ct.plot(t_n, y_n_ok, color='#2563EB', lw=2.0, label='陷波对准 $\\omega_0=15$（平稳收敛）')
ax_ct.plot(t_n, y_n_mis, color='#D97706', ls='-.', lw=1.6, label='漂移 $\\omega_f=11.25$（再次发散）')
ax_ct.axhline(1.0, color='#64748B', lw=0.8, ls=':')
ax_ct.set_xlim(0, 6.0)
ax_ct.set_ylim(-0.35, 2.35)
ax_ct.grid(True, alpha=0.25)
ax_ct.set_xlabel('时间 $t$ (s)')
ax_ct.set_ylabel('阶跃输出 $y(t)$')
ax_ct.legend(loc='upper left', fontsize=6.4, framealpha=0.92)

fig1.tight_layout()
save_webp_and_pdf(fig1, '4-4-fig-01-series-networks-and-root-locus')

# ============================================================
# Fig 2: (a) Bode Lead & Lag, (b) Typical I & II Desired Log Characteristics (KP-179), (c) Hu 6-6 Lag-Lead
# ============================================================
fig2 = plt.figure(figsize=(16.0, 5.1), dpi=300)
gs2 = GridSpec(2, 3, height_ratios=[1.0, 1.0], hspace=0.36, wspace=0.28)
w = np.logspace(-1.5, 2.0, 900)
s_jw = 1j * w

# (a) Bode Lead & Lag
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
    (G_lead0, '#93C5FD', '--', '超前前 ($\\gamma_0=25.2^\\circ$)'),
    (G_lead1, '#2563EB', '-', '超前后 ($\\omega_c\'=5.83,\\; \\gamma=50.8^\\circ$)'),
    (G_lag0, '#FCA5A5', '--', '滞后前 ($\\gamma_0=-40.4^\\circ$)'),
    (G_lag1, '#DC2626', '-', '滞后后 ($\\omega_c\'=0.48,\\; \\gamma=45.3^\\circ$)'),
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

# (b) Typical I and II Desired Log Characteristics (KP-179) — Bode Mag + Step Tradeoff
ax_bm = fig2.add_subplot(gs2[0, 1])
ax_bt = fig2.add_subplot(gs2[1, 1])
wb = np.logspace(-1.2, 2.0, 700)
sb = 1j * wb
Ld1 = 2.5 / (sb * (0.2 * sb + 1.0))
G01 = 1.0 / (sb * (0.8 * sb + 1.0))
Ld2 = 8.944272 * (0.5 * sb + 1.0) / (sb**2 * (0.1 * sb + 1.0))
G02 = 2.0 / (sb * (sb + 1.0))

ax_bm.semilogx(wb, 20 * np.log10(np.abs(G01)), color='#93C5FD', ls='--', lw=1.4, label='原对象 $G_{0,\\mathrm{I}}$')
ax_bm.semilogx(wb, 20 * np.log10(np.abs(Ld1)), color='#2563EB', lw=2.0, label='典型 I 型 $L_{d,\\mathrm{I}}$ ($\\gamma=65.5^\\circ$)')
ax_bm.semilogx(wb, 20 * np.log10(np.abs(G02)), color='#A7F3D0', ls='--', lw=1.4, label='原对象 $G_{0,\\mathrm{II}}$')
ax_bm.semilogx(wb, 20 * np.log10(np.abs(Ld2)), color='#059669', lw=2.0, label='典型 II 型 $L_{d,\\mathrm{II}}$ ($h=5,\\;\\gamma=41.8^\\circ$)')
ax_bm.axhline(0, color='#475569', lw=0.9, ls=':')
ax_bm.scatter([2.275449, 4.472136], [0, 0], color=['#2563EB', '#059669'], s=28, zorder=6)
ax_bm.annotate('$\\omega_{c,\\mathrm{I}}=2.28$', xy=(2.275, 0), xytext=(5.5, -22),
               arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.4, color='#1E40AF')
ax_bm.annotate('$\\omega_{m,\\mathrm{II}}=4.47$', xy=(4.472, 0), xytext=(9.5, 16),
               arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.4, color='#065F46')
ax_bm.set_ylim(-55, 65)
ax_bm.grid(True, which='both', alpha=0.25)
ax_bm.set_ylabel('开环幅值 (dB)')
ax_bm.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_bm.set_title('(b) 期望对数特性：典型 I 型与典型 II 型综合')
ax_bm.legend(loc='lower left', fontsize=6.2, framealpha=0.93)

t_d = np.linspace(0, 4.5, 600)
_, yd1 = signal.step(signal.lti([2.5], [0.2, 1.0, 2.5]), T=t_d)
_, yd2 = signal.step(signal.lti([8.944272 * 0.5, 8.944272], [0.1, 1.0, 8.944272 * 0.5, 8.944272]), T=t_d)
ax_bt.plot(t_d, yd1, color='#2563EB', lw=2.0, label='典型 I 型 ($\\sigma\\%=4.32\\%$, 阶跃零静差)')
ax_bt.plot(t_d, yd2, color='#059669', lw=2.0, ls='--', label='典型 II 型 $h=5$ ($\\sigma\\%=37.30\\%$, 斜坡零静差)')
ax_bt.axhline(1.0, color='#64748B', lw=0.8, ls=':')
ax_bt.set_xlim(0, 4.5)
ax_bt.set_ylim(-0.04, 1.52)
ax_bt.grid(True, alpha=0.25)
ax_bt.set_xlabel('时间 $t$ (s)')
ax_bt.set_ylabel('闭环阶跃输出 $y(t)$')
ax_bt.legend(loc='lower right', fontsize=6.4, framealpha=0.93)

# (c) Hu 6-6 Lag-Lead Bode (KP-171)
ax_cm = fig2.add_subplot(gs2[0, 2])
ax_cp = fig2.add_subplot(gs2[1, 2], sharex=ax_cm)

G71_0 = 180.0 / (s_jw * (0.5 * s_jw + 1.0) * (s_jw / 6.0 + 1.0))
wa, wb_ll, alp = 0.78, 2.0, 50.0
Gc71 = (1.0 + s_jw / wa) * (1.0 + s_jw / wb_ll) / ((1.0 + alp * s_jw / wa) * (1.0 + s_jw / (alp * wb_ll)))
G71_1 = Gc71 * G71_0

for L, col, ls, lbl in [
    (G71_0, '#64748B', '--', '校正前 $G_0$ ($\\omega_{c0}=12.43,\\; \\gamma_0=-55.1^\\circ$)'),
    (G71_1, '#059669', '-', '滞后-超前校正后 ($\\gamma\'=46.5^\\circ, K_g=28.1\\,\\mathrm{dB}$)'),
]:
    ax_cm.semilogx(w, 20 * np.log10(np.abs(L)), color=col, ls=ls, lw=1.9, label=lbl)
    ph = np.degrees(np.unwrap(np.angle(L)))
    while ph[0] > -45:
        ph -= 360.0
    ax_cp.semilogx(w, ph, color=col, ls=ls, lw=1.9)

ax_cm.axhline(0, color='#475569', lw=0.9, ls=':')
ax_cp.axhline(-180, color='#DC2626', lw=1.0, ls='--')
ax_cp.scatter([3.2528], [-133.54], color='#059669', s=32, zorder=5)
ax_cp.annotate('$\\omega_c\'=3.253$\n$\\gamma\'=46.46^\\circ$', xy=(3.253, -133.54), xytext=(6.5, -112),
               arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.6, color='#065F46')
ax_cm.set_ylim(-55, 85)
ax_cp.set_ylim(-270, -75)
ax_cm.grid(True, which='both', alpha=0.25)
ax_cp.grid(True, which='both', alpha=0.25)
ax_cm.set_ylabel('幅值 $20\\lg|L|$ (dB)')
ax_cp.set_ylabel('相角 $\\angle L$ (deg)')
ax_cp.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_cm.set_title('(c) 滞后-超前综合前后 Bode 对照（例 6-6）')
ax_cm.legend(loc='upper right', fontsize=6.4, framealpha=0.92)
plt.setp(ax_cm.get_xticklabels(), visible=False)

fig2.tight_layout()
save_webp_and_pdf(fig2, '4-4-fig-02-bode-desired-and-notch')
print('Saved 4-4 figures (WebP + PDF) successfully!')
