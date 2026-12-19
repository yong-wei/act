import os, csv
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.gridspec import GridSpec
from matplotlib.patches import Circle, Polygon, Rectangle

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/4-5/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-5/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def draw_box(ax, x, y, w, h, text, fc='#EFF6FF', ec='#2563EB', fs=8.0):
    ax.add_patch(Rectangle((x, y), w, h, facecolor=fc, edgecolor=ec, lw=1.15))
    ax.text(x + w / 2, y + h / 2, text, ha='center', va='center', fontsize=fs, color='#0F172A')


def draw_arr(ax, x1, y1, x2, y2, col='#334155'):
    ax.annotate('', xy=(x2, y2), xytext=(x1, y1), arrowprops=dict(arrowstyle='->', color=col, lw=1.05))


# ============================================================
# Figure 1: 1x3 (with (c) split top schematic / bottom step)
# ============================================================
fig = plt.figure(figsize=(15.8, 4.9), dpi=300)
gs = GridSpec(2, 3, height_ratios=[0.95, 1.25], hspace=0.38, wspace=0.26)

# (a) Multiplicative uncertainty |Em(jw)| vs |Wm(jw)|
ax_a = fig.add_subplot(gs[:, 0])
w = np.logspace(-2, 2, 1200)
jw = 1j * w

# Sample family curves
for idx, (k, tau) in enumerate([(0.8, 0.0), (1.2, 0.0), (0.8, 0.25), (1.0, 0.15), (1.2, 0.25)]):
    em = np.abs(k / (1 + jw * tau) - 1.0)
    lbl = '摄动族成员 $\\left|\\frac{k}{1+j\\omega\\tau}-1\\right|$' if idx == 0 else None
    ax_a.loglog(w, em, color='#94A3B8', lw=1.1, alpha=0.85, label=lbl)

emax = np.sqrt((0.04 + 0.0625 * w**2) / (1.0 + 0.0625 * w**2))
wm = np.abs((0.55 * jw + 0.22) / (0.2 * jw + 1.0))

ax_a.loglog(w, emax, color='#DC2626', lw=2.0, linestyle='--', label='最坏上界 $E_{\\max}(\\omega)$')
ax_a.loglog(w, wm, color='#2563EB', lw=2.2, label='权函数 $| W_m(j\\omega)|$')
ax_a.axhline(1.0, color='#64748B', lw=0.9, ls=':')
ax_a.scatter([1.903981], [1.0], color='#2563EB', s=32, zorder=5)
ax_a.annotate('$| W_m|=1$\n$\\omega=1.904$', xy=(1.904, 1.0), xytext=(3.6, 0.56),
              arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=8.3, color='#1E40AF')
ax_a.annotate('$\\sup\\frac{| E_m|}{| W_m|}=0.9091$\n($\\omega=0$ 取得)',
              xy=(0.015, 0.22), xytext=(0.025, 0.075),
              arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=8.3, color='#991B1B')
ax_a.set_xlim(1e-2, 1e2)
ax_a.set_ylim(0.04, 5.5)
ax_a.grid(True, which='both', alpha=0.25)
ax_a.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_a.set_ylabel('相对误差幅值（线性比）')
ax_a.set_title('(a) 乘性摄动族与一阶权函数包络')
ax_a.legend(loc='upper left', fontsize=7.8, framealpha=0.92)

# (b) Kharitonov 4 vertices root map
ax_b = fig.add_subplot(gs[:, 1])
polys = {
    '中心 $(4,5.5,9.5)$': ([1, 4, 5.5, 9.5], '#475569', 's', 44),
    '$K_1(5,4,6)$': ([1, 5, 4, 6], '#2563EB', 'o', 46),
    '$K_2(3,7,13)$': ([1, 3, 7, 13], '#059669', '^', 50),
    '$K_4(5,7,6)$': ([1, 5, 7, 6], '#7C3AED', 'D', 44),
    '$K_3(3,4,13)$ 失稳': ([1, 3, 4, 13], '#DC2626', 'X', 72),
}
ax_b.axvline(0.0, color='#DC2626', lw=1.4, ls='--', label='稳定边界 $\\mathrm{Re}(s)=0$')
ax_b.axvspan(0.0, 0.55, color='#FEE2E2', alpha=0.45)

for name, (coeffs, col, mk, sz) in polys.items():
    r = np.roots(coeffs)
    ax_b.scatter(r.real, r.imag, color=col, marker=mk, s=sz, label=name, zorder=5)

ax_b.annotate('$K_3$ 右半极点\n$+0.0372\\pm j2.056$', xy=(0.0372, 2.056), xytext=(-1.95, 2.38),
              arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0),
              fontsize=8.3, color='#991B1B', fontweight='bold')
ax_b.annotate('中心与 $K_1,K_2,K_4$\n全稳于左半平面', xy=(-0.396, 1.50), xytext=(-3.65, 1.25),
              arrowprops=dict(arrowstyle='->', color='#334155', lw=0.9), fontsize=8.2, color='#1E293B')

ax_b.set_xlim(-4.8, 0.52)
ax_b.set_ylim(-2.95, 2.95)
ax_b.grid(True, alpha=0.28)
ax_b.set_xlabel('实部 $\\mathrm{Re}(s)$')
ax_b.set_ylabel('虚部 $\\mathrm{Im}(s)$')
ax_b.set_title('(b) 卡里托诺夫四顶点极点分布与 $K_3$ 越界')
ax_b.legend(loc='lower left', fontsize=7.6, framealpha=0.93)

# (c) top: IMC block diagram with explicit +/- polarities
ax_ct = fig.add_subplot(gs[0, 2])
ax_ct.set_xlim(0, 10)
ax_ct.set_ylim(0, 5.2)
ax_ct.axis('off')
ax_ct.set_title('(c) IMC 结构与单参数 $\\lambda$ 阶跃折中')

# Input r -> sum1
draw_arr(ax_ct, 0.2, 3.6, 1.15, 3.6)
ax_ct.text(0.45, 3.85, '$r$', fontsize=8.8)
ax_ct.add_patch(Circle((1.4, 3.6), 0.25, fc='white', ec='#334155', lw=1.0))
ax_ct.text(1.12, 3.74, '+', fontsize=8.2, fontweight='bold')
ax_ct.text(1.50, 3.16, '-', fontsize=9.2, fontweight='bold', color='#DC2626')
draw_arr(ax_ct, 1.65, 3.6, 2.35, 3.6)

# Q(s)
draw_box(ax_ct, 2.35, 3.05, 1.45, 1.1, '$Q(s)$', fc='#EFF6FF', ec='#2563EB', fs=8.5)
draw_arr(ax_ct, 3.8, 3.6, 5.25, 3.6)
ax_ct.text(4.35, 3.82, '$u$', fontsize=8.6)
# Branch down from u to G0(s)
ax_ct.plot([4.5, 4.5], [3.6, 1.8], color='#334155', lw=1.05)
draw_arr(ax_ct, 4.5, 1.8, 5.25, 1.8)

# Gp(s) and G0(s)
draw_box(ax_ct, 5.25, 3.05, 1.6, 1.1, '$G_p(s)$', fc='#F8FAFC', ec='#475569', fs=8.5)
draw_box(ax_ct, 5.25, 1.25, 1.6, 1.1, '$G_0(s)$', fc='#F0FDF4', ec='#16A34A', fs=8.5)

# Disturbance d into output of Gp
draw_arr(ax_ct, 6.85, 3.6, 7.65, 3.6)
ax_ct.add_patch(Circle((7.88, 3.6), 0.23, fc='white', ec='#334155', lw=1.0))
ax_ct.text(7.62, 3.74, '+', fontsize=8.0, fontweight='bold')
ax_ct.text(7.98, 4.02, '+', fontsize=8.0, fontweight='bold')
draw_arr(ax_ct, 7.88, 4.65, 7.88, 3.83)
ax_ct.text(8.12, 4.45, '$d$', fontsize=8.6)
draw_arr(ax_ct, 8.11, 3.6, 9.65, 3.6)
ax_ct.text(9.35, 3.85, '$y$', fontsize=8.8)

# Feedback branch y - yhat -> sum2 -> sum1
ax_ct.plot([8.75, 8.75], [3.6, 0.55], color='#334155', lw=1.05)
ax_ct.plot([8.75, 7.6], [0.55, 0.55], color='#334155', lw=1.05)
draw_arr(ax_ct, 7.6, 0.55, 7.45, 0.55)
ax_ct.add_patch(Circle((7.2, 0.55), 0.25, fc='white', ec='#334155', lw=1.0))
ax_ct.text(7.48, 0.68, '+', fontsize=8.2, fontweight='bold')
ax_ct.text(7.28, 0.92, '-', fontsize=9.2, fontweight='bold', color='#DC2626')

# G0 -> yhat -> sum2
ax_ct.plot([6.85, 7.2], [1.8, 1.8], color='#16A34A', lw=1.05)
draw_arr(ax_ct, 7.2, 1.8, 7.2, 0.80, col='#16A34A')
ax_ct.text(7.35, 1.38, '$\\hat{y}$', fontsize=8.4, color='#15803D')

# sum2 back to sum1
ax_ct.plot([6.95, 1.4], [0.55, 0.55], color='#334155', lw=1.05)
draw_arr(ax_ct, 1.4, 0.55, 1.4, 3.35)
ax_ct.text(3.3, 0.72, '失配与扰动残差 $y-\\hat{y}$', fontsize=7.8, color='#334155')

# (c) bottom: step responses for lambda = 0.25, 0.50, 1.00
ax_cb = fig.add_subplot(gs[1, 2])
t = np.linspace(0, 6.0, 500)
for lam, col, ls in [(0.25, '#DC2626', '-'), (0.50, '#2563EB', '--'), (1.00, '#059669', '-.')]:
    y = 1.0 - (1.0 + t / lam) * np.exp(-t / lam)
    ax_cb.plot(t, y, color=col, lw=1.9, ls=ls, label=f'$\\lambda={lam:.2f}\\,\\mathrm{{s}}$')
ax_cb.axhline(1.0, color='#64748B', lw=0.8, ls=':')
ax_cb.set_xlim(0, 6.0)
ax_cb.set_ylim(-0.04, 1.14)
ax_cb.grid(True, alpha=0.28)
ax_cb.set_xlabel('时间 $t$ (s)')
ax_cb.set_ylabel('名义阶跃响应 $y(t)$')
ax_cb.legend(loc='lower right', fontsize=7.8, framealpha=0.92)

fig.tight_layout()
fig.savefig(f'{OUT_PUB}/4-5-fig-01-uncertainty-and-kharitonov.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-5-fig-01-uncertainty-and-kharitonov.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PUB}/4-5-fig-01-uncertainty-and-kharitonov.pdf', bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-5-fig-01-uncertainty-and-kharitonov.pdf', bbox_inches='tight')
plt.close(fig)

# ============================================================
# Figure 2: Small gain + Nyquist disk, QFT templates, Validation/Sim2Real residuals
# ============================================================
fig2 = plt.figure(figsize=(15.8, 5.1), dpi=300)
gs2 = GridSpec(2, 3, height_ratios=[1.0, 1.05], hspace=0.40, wspace=0.28)

# (a) top: |T(jw)| vs 1/|Wm(jw)|
ax2_at = fig2.add_subplot(gs2[0, 0])
w2 = np.logspace(-1.2, 1.5, 800)
jw2 = 1j * w2
inv_wm = 1.0 / np.abs((0.55 * jw2 + 0.22) / (0.2 * jw2 + 1.0))
ax2_at.loglog(w2, inv_wm, 'k--', lw=1.8, label='上限 $1/| W_m|$')
for lam, col, val in [(0.25, '#DC2626', '0.914'), (0.50, '#2563EB', '0.528'), (1.00, '#059669', '0.296')]:
    Tmag = np.abs(1.0 / (lam * jw2 + 1.0)**2)
    ax2_at.loglog(w2, Tmag, color=col, lw=1.8, label=f'$\\lambda={lam:.2f}$ ($|W_m T|_\\infty={val}$)')
ax2_at.set_xlim(1e-1, 25)
ax2_at.set_ylim(0.05, 8.0)
ax2_at.grid(True, which='both', alpha=0.25)
ax2_at.set_ylabel('$| T|$ 与 $1/| W_m|$')
ax2_at.set_title('(a) 小增益判据与 Nyquist 不确定圆盘')
ax2_at.legend(loc='lower left', fontsize=7.0, framealpha=0.92)

# (a) bottom: Nyquist disk for lambda=0.25, L0=Gc*G0
ax2_ab = fig2.add_subplot(gs2[1, 0])
lam = 0.25
w_nyq = np.logspace(-0.45, 1.5, 600)
jw_n = 1j * w_nyq
G0_n = 2.0 / ((2.0 * jw_n + 1.0) * (0.5 * jw_n + 1.0))
Gc_n = (jw_n**2 + 2.5 * jw_n + 1.0) / (2.0 * (lam**2 * jw_n**2 + 2.0 * lam * jw_n))
L0_n = Gc_n * G0_n
Wm_n = (0.55 * jw_n + 0.22) / (0.2 * jw_n + 1.0)
ax2_ab.plot(L0_n.real, L0_n.imag, color='#2563EB', lw=1.8, label='$L_0(j\\omega)=G_c G_0$')
for ww, col in [(1.2, '#F59E0B'), (2.0, '#10B981'), (3.5, '#8B5CF6')]:
    s0 = 1j * ww
    lval = ((s0**2 + 2.5*s0 + 1)/(2*(lam**2*s0**2 + 2*lam*s0))) * (2/((2*s0+1)*(0.5*s0+1)))
    rad = abs((0.55*s0 + 0.22)/(0.2*s0 + 1)) * abs(lval)
    ax2_ab.add_patch(Circle((lval.real, lval.imag), rad, fc=col, ec=col, alpha=0.18, lw=1.1))
    ax2_ab.add_patch(Circle((lval.real, lval.imag), rad, fc='none', ec=col, lw=1.2))
    ax2_ab.scatter([lval.real], [lval.imag], color=col, s=22, zorder=5)
ax2_ab.scatter([-1.0], [0.0], color='#DC2626', marker='+', s=95, lw=2.0, zorder=6, label='临界点 $(-1,j0)$')
ax2_ab.annotate('圆盘避开 $(-1,j0)$', xy=(-1.0, 0.0), xytext=(-2.75, 0.42),
                arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.8, color='#991B1B')
ax2_ab.axhline(0, color='#94A3B8', lw=0.7)
ax2_ab.axvline(0, color='#94A3B8', lw=0.7)
ax2_ab.set_xlim(-2.9, 1.4)
ax2_ab.set_ylim(-2.8, 1.0)
ax2_ab.set_aspect('equal', adjustable='box')
ax2_ab.grid(True, alpha=0.25)
ax2_ab.set_xlabel('$\\mathrm{Re}(L_0)$')
ax2_ab.set_ylabel('$\\mathrm{Im}(L_0)$')
ax2_ab.legend(loc='lower right', fontsize=7.0, framealpha=0.92)

# (b) QFT Nichols templates & Ms=2 boundary
ax2_b = fig2.add_subplot(gs2[:, 1])

# Compute Ms=2 boundary in Nichols chart: |1 + L| = 0.5 => L = -1 + 0.5*e^{j*phi}
phi_b = np.linspace(0, 2 * np.pi, 400)
L_ms2 = -1.0 + 0.5 * np.exp(1j * phi_b)
ph_ms2 = np.degrees(np.unwrap(np.angle(L_ms2))) - 360.0  # wrap near -180
# Correct angle near -180 deg: angle(-1 + 0.5 e^{j phi}) in [-180-30, -180+30]
ph_ms2 = np.degrees(np.angle(L_ms2))
ph_ms2 = np.where(ph_ms2 > 0, ph_ms2 - 360.0, ph_ms2)
db_ms2 = 20.0 * np.log10(np.abs(L_ms2))
ax2_b.fill(ph_ms2, db_ms2, color='#FEE2E2', alpha=0.65, label='$M_s > 2$ 禁区 ($| 1+L| < 0.5$)')
ax2_b.plot(ph_ms2, db_ms2, color='#DC2626', lw=1.6, ls='--')

# Plot templates for C_A=1 at w = 0.5, 2.0, 5.0
K_grid = np.linspace(1.0, 3.0, 25)
T_grid = np.linspace(0.5, 1.5, 25)
for ww, col in [(0.5, '#F59E0B'), (2.0, '#2563EB'), (5.0, '#7C3AED')]:
    # Boundary polygon of rectangle K in [1,3], T in [0.5, 1.5]
    pts_k = np.concatenate([K_grid, np.full(25, 3.0), K_grid[::-1], np.full(25, 1.0)])
    pts_t = np.concatenate([np.full(25, 0.5), T_grid, np.full(25, 1.5), T_grid[::-1]])
    L_poly = pts_k / (1j * ww * (pts_t * 1j * ww + 1.0))
    ph_p = np.degrees(np.angle(L_poly))
    ph_p = np.where(ph_p > 0, ph_p - 360.0, ph_p)
    db_p = 20.0 * np.log10(np.abs(L_poly))
    ax2_b.add_patch(Polygon(np.column_stack([ph_p, db_p]), closed=True, fc=col, ec=col, alpha=0.22, lw=1.2))
    ax2_b.plot(ph_p, db_p, color=col, lw=1.25, label=f'$C_A=1$ 模板 ($\\omega={ww}$)')

# Worst-case corner K=3, T=1.5 curve for C_A=1 vs C_B=0.5
w_nch = np.logspace(-0.5, 1.0, 400)
L_worst_A = 3.0 / (1j * w_nch * (1.5 * 1j * w_nch + 1.0))
ph_wA = np.degrees(np.angle(L_worst_A))
ph_wA = np.where(ph_wA > 0, ph_wA - 360.0, ph_wA)
db_wA = 20.0 * np.log10(np.abs(L_worst_A))
ax2_b.plot(ph_wA, db_wA, color='#991B1B', lw=1.8, label='$C_A=1$ 最坏角点 ($M_s=2.391$)')

L_worst_B = 0.5 * L_worst_A
db_wB = 20.0 * np.log10(np.abs(L_worst_B))
ax2_b.plot(ph_wA, db_wB, color='#059669', lw=2.0, label='$C_B=0.5$ 最坏角点 ($M_s=1.855$)')

# Mark w=1.484 violation point
w_pk = 1.483863
L_pk = 3.0 / (1j * w_pk * (1.5 * 1j * w_pk + 1.0))
ph_pk = np.degrees(np.angle(L_pk))
if ph_pk > 0:
    ph_pk -= 360.0
db_pk = 20.0 * np.log10(np.abs(L_pk))
ax2_b.scatter([ph_pk], [db_pk], color='#991B1B', s=36, zorder=6)
ax2_b.annotate('频点间越界\n$\\omega=1.484$', xy=(ph_pk, db_pk), xytext=(-136, 1.8),
               arrowprops=dict(arrowstyle='->', color='#991B1B', lw=0.9), fontsize=8.0, color='#991B1B')

ax2_b.set_xlim(-188, -98)
ax2_b.set_ylim(-36, 18)
ax2_b.grid(True, alpha=0.28)
ax2_b.set_xlabel('开环相角 $\\angle L(j\\omega)$ (deg)')
ax2_b.set_ylabel('开环对数幅值 $20\\lg| L|$ (dB)')
ax2_b.set_title('(b) Nichols 图 QFT 模板与频点间越界检出')
ax2_b.legend(loc='upper left', fontsize=6.7, framealpha=0.93)

# (c) Unified validation deviation vs Car Lab sim-to-real residual ry(t)
ax2_c = fig2.add_subplot(gs2[:, 2])
t_res = np.linspace(0, 6.0, 400)
# 1. Ship verification deviation: smooth low-freq parameter drift (nominal G0 vs validation tau=0.25, k=1.15)
sys_nom = signal.lti([1], [0.25, 1.0, 1.0])  # lam=0.5 nominal T=1/(0.5s+1)^2
G0_lti = signal.lti([2.0], [1.0, 2.5, 1.0])
# Construct exact closed-loop residual between nominal (k=1, tau=0) and validation (k=1.15, tau=0.22) under lam=0.5
# Gc*Gp/(1+Gc*Gp) with Gp = 1.15*2/((2s+1)(0.5s+1)(0.22s+1)) and Gc=(s^2+2.5s+1)/(2*(0.25s^2+s))
# Reduced loop L_val = 1.15 / (0.25s^2+s)(0.22s+1) = 1.15 / (0.055 s^3 + 0.47 s^2 + s)
den_val = [0.055, 0.47, 1.0, 1.15]
sys_val = signal.lti([1.15], den_val)
_, y_nom = signal.step(sys_nom, T=t_res)
_, y_val = signal.step(sys_val, T=t_res)
r_ship = y_val - y_nom
rmse_ship = np.sqrt(np.mean(r_ship**2))

# 2. Real Car Lab telemetry excerpt from carlab_telemetry_excerpt.csv vs nominal upright bias (-2.012 deg)
csv_path = 'course-content/authoring/lessons/4-5/media/raw/carlab_telemetry_excerpt.csv'
t_car, ang_car = [], []
with open(csv_path, 'r', newline='') as f:
    for row in csv.DictReader(f):
        t_car.append(float(row['t_s']))
        ang_car.append(float(row['angle_deg']))
t_car = np.array(t_car)
r_car = np.array(ang_car) - (-2.012)
rmse_car = np.sqrt(np.mean(r_car**2))

ax2_c.axhline(0.0, color='#64748B', lw=1.0, ls=':')
ln1, = ax2_c.plot(t_res, r_ship, color='#2563EB', lw=2.0, label=f'二阶验证模型偏差（无量纲，RMSE={rmse_ship:.4f}）')
ax2_c.set_xlim(0, 6.15)
ax2_c.set_ylim(-0.135, 0.160)
ax2_c.grid(True, alpha=0.28)
ax2_c.set_xlabel('时间 $t$ (s)')
ax2_c.set_ylabel('船舶教学验证偏差 $r_y(t)$', color='#1E40AF')
ax2_c.tick_params(axis='y', labelcolor='#1E40AF')

ax2_cr = ax2_c.twinx()
ln2, = ax2_cr.plot(t_car, r_car, color='#D97706', lw=1.6, marker='o', markersize=2.6,
                   label=f'Car Lab 实测残差（deg，RMSE={rmse_car:.3f}°）')
ax2_cr.set_ylim(-4.5, 7.2)
ax2_cr.set_ylabel('Car Lab 实测残差 $\\Delta\\theta$ (deg)', color='#B45309')
ax2_cr.tick_params(axis='y', labelcolor='#B45309')

ax2_c.annotate('低频参数失配\n平滑偏移', xy=(0.56, float(np.min(r_ship))), xytext=(1.65, -0.090),
               arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.6, color='#1E40AF')
ax2_cr.annotate('实测延时/启动阈值\n引起往复波动', xy=(t_car[int(np.argmax(r_car))], float(np.max(r_car))), xytext=(3.15, 4.95),
                arrowprops=dict(arrowstyle='->', color='#B45309', lw=0.9), fontsize=7.6, color='#92400E')
ax2_c.set_title('(c) 教学验证偏差与 Car Lab 实测残差对照')
lines_c = [ln1, ln2]
ax2_c.legend(lines_c, [l.get_label() for l in lines_c], loc='lower right', fontsize=6.8, framealpha=0.93)

fig2.tight_layout()
fig2.savefig(f'{OUT_PUB}/4-5-fig-02-small-gain-and-qft-templates.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-5-fig-02-small-gain-and-qft-templates.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PUB}/4-5-fig-02-small-gain-and-qft-templates.pdf', bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-5-fig-02-small-gain-and-qft-templates.pdf', bbox_inches='tight')
plt.close(fig2)
print(f"Saved 4-5 figures! rmse_ship={rmse_ship:.4f}, rmse_car={rmse_car:.4f}")
