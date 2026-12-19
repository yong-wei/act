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

OUT_DIR = 'course-content/authoring/lessons/4-1/media/published'

def sim_tf(num, den, t):
    sys = signal.lti(num, den)
    _, y = signal.step(sys, T=t)
    return y

def calc_ts(t, y, band=0.02):
    idx = np.where(np.abs(y - 1.0) > band)[0]
    return float(t[idx[-1]]) if len(idx) > 0 else 0.0

# Verify Dorf thermal metrics
t_long = np.linspace(0, 10.0, 200001)
den_I = [1.0, 17.5, 215.0, 1000.0]
den_D = [1.0, 19.0, 220.0, 1000.0]
yI_L = sim_tf([1000.0], den_I, t_long)
yD_L = sim_tf([1000.0], den_D, t_long)
uI_L = sim_tf([1000.0, 2000.0, 1000.0], den_I, t_long)
uD_L = sim_tf([1000.0, 2000.0, 1000.0], den_D, t_long)
itae_I = float(np.trapezoid(t_long * np.abs(1.0 - yI_L), t_long))
itae_D = float(np.trapezoid(t_long * np.abs(1.0 - yD_L), t_long))
jdu_I = float(np.trapezoid((uI_L - 1.0)**2, t_long))
jdu_D = float(np.trapezoid((uD_L - 1.0)**2, t_long))

# ---------- Fig 1 (Sections 1-3, NO Section 4 spoiler): (a) ISE vs ITAE 2nd-order, (b) Topologies with +/-, (c) P=1/s^2 cap ----------
fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.6), dpi=300)

# (a) Normalized 2nd-order step curves illustrating ISE (zeta=0.5) vs IAE/ITAE (zeta=0.700)
ax = axes[0]
t_a = np.linspace(0, 12.0, 2401)
y_ise = sim_tf([1.0], [1.0, 1.0, 1.0], t_a)     # zeta = 0.500 (light damping tendency)
y_itae = sim_tf([1.0], [1.0, 1.4, 1.0], t_a)    # zeta = 0.700 (ITAE 2nd-order Table 5.3)
y_over = sim_tf([1.0], [1.0, 2.0, 1.0], t_a)    # zeta = 1.000 (critical damping reference)
ax.axhline(1.0, color='#64748B', ls=':', lw=1.0)
ax.plot(t_a, y_ise, color='#EA580C', lw=2.0, ls='-.', label='轻阻尼/ISE倾向 ($\\zeta=0.500,\\;\\sigma\\%=16.3\\%$)')
ax.plot(t_a, y_itae, color='#2563EB', lw=2.1, label='ITAE二阶原型 ($\\zeta=0.700,\\;\\sigma\\%=4.6\\%$)')
ax.plot(t_a, y_over, color='#059669', lw=1.8, ls='--', label='临界阻尼参照 ($\\zeta=1.000$, 无超调)')
ax.set_xlim(0, 10)
ax.set_ylim(0, 1.26)
ax.set_xlabel('归一化时间 $\\omega_n t$')
ax.set_ylabel('单位阶跃响应 $y(t)$')
ax.set_title('(a) 误差积分准则对应的动态阻尼倾向')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='lower right', fontsize=7.6, framealpha=0.94)

# (b) 3 Topology vector schematics with EXPLICIT +/- summing junction polarity
ax = axes[1]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
ax.set_title('(b) 串联、局部反馈与二自由度负反馈拓扑')

def draw_box(ax, x, y, w, h, text, fc='#EFF6FF', ec='#2563EB'):
    ax.add_patch(plt.Rectangle((x, y), w, h, facecolor=fc, edgecolor=ec, lw=1.2))
    ax.text(x + w/2, y + h/2, text, ha='center', va='center', fontsize=8.0, color='#0F172A')

def draw_arr(ax, x1, y1, x2, y2, col='#334155'):
    ax.annotate('', xy=(x2, y2), xytext=(x1, y1), arrowprops=dict(arrowstyle='->', color=col, lw=1.1))

# Row 1: Series
ax.text(0.2, 8.9, '1. 串联校正', fontsize=8.6, fontweight='bold', color='#1E3A8A')
draw_arr(ax, 0.3, 8.0, 1.5, 8.0)
ax.text(0.45, 8.2, '$r$', fontsize=8.0)
ax.add_patch(plt.Circle((1.75, 8.0), 0.24, fc='white', ec='#334155', lw=1.1))
ax.text(1.33, 8.20, '$+$', fontsize=7.5, color='#334155')
ax.text(1.53, 7.35, '$-$', fontsize=8.2, color='#334155')
draw_arr(ax, 1.99, 8.0, 3.1, 8.0)
draw_box(ax, 3.1, 7.5, 1.8, 1.0, '$C(s)$')
draw_arr(ax, 4.9, 8.0, 6.0, 8.0)
draw_box(ax, 6.0, 7.5, 2.0, 1.0, '$P(s)$', fc='#FEF3C7', ec='#D97706')
draw_arr(ax, 8.0, 8.0, 9.5, 8.0)
ax.plot([8.8, 8.8, 1.75, 1.75], [8.0, 6.9, 6.9, 7.76], color='#334155', lw=1.0)
draw_arr(ax, 1.75, 7.1, 1.75, 7.76)
ax.text(9.3, 8.25, '$y$', fontsize=8.2)

# Row 2: Minor loop feedback
ax.text(0.2, 5.8, '2. 局部负反馈', fontsize=8.6, fontweight='bold', color='#065F46')
draw_arr(ax, 0.3, 5.0, 1.5, 5.0)
ax.add_patch(plt.Circle((1.75, 5.0), 0.24, fc='white', ec='#334155', lw=1.1))
ax.text(1.33, 5.20, '$+$', fontsize=7.5, color='#334155')
ax.text(1.53, 4.35, '$-$', fontsize=8.2, color='#334155')
draw_arr(ax, 1.99, 5.0, 3.0, 5.0)
draw_box(ax, 3.0, 4.5, 1.4, 1.0, '$G_1$')
draw_arr(ax, 4.4, 5.0, 5.1, 5.0)
ax.add_patch(plt.Circle((5.35, 5.0), 0.24, fc='white', ec='#059669', lw=1.1))
ax.text(4.93, 5.20, '$+$', fontsize=7.5, color='#334155')
ax.text(5.13, 4.35, '$-$', fontsize=8.2, color='#059669')
draw_arr(ax, 5.59, 5.0, 6.5, 5.0)
draw_box(ax, 6.5, 4.5, 1.7, 1.0, '$G_2$', fc='#FEF3C7', ec='#D97706')
draw_arr(ax, 8.2, 5.0, 9.5, 5.0)
draw_box(ax, 6.4, 3.45, 1.5, 0.7, '$G_c$', fc='#ECFDF5', ec='#059669')
ax.plot([8.6, 8.6, 7.9], [5.0, 3.8, 3.8], color='#059669', lw=1.0)
ax.plot([6.4, 5.35, 5.35], [3.8, 3.8, 4.76], color='#059669', lw=1.0)
draw_arr(ax, 5.35, 4.1, 5.35, 4.76, col='#059669')
ax.plot([9.0, 9.0, 1.75, 1.75], [5.0, 3.15, 3.15, 4.76], color='#334155', lw=1.0)
draw_arr(ax, 1.75, 3.6, 1.75, 4.76)

# Row 3: 2-DOF prefilter
ax.text(0.2, 2.45, '3. 二自由度前置预滤波', fontsize=8.6, fontweight='bold', color='#7C2D12')
draw_arr(ax, 0.3, 1.6, 1.2, 1.6)
draw_box(ax, 1.2, 1.15, 1.6, 0.9, '$G_p(s)$', fc='#FFF7ED', ec='#EA580C')
draw_arr(ax, 2.8, 1.6, 3.65, 1.6)
ax.add_patch(plt.Circle((3.9, 1.6), 0.24, fc='white', ec='#334155', lw=1.1))
ax.text(3.48, 1.80, '$+$', fontsize=7.5, color='#334155')
ax.text(3.68, 0.95, '$-$', fontsize=8.2, color='#334155')
draw_arr(ax, 4.14, 1.6, 5.0, 1.6)
draw_box(ax, 5.0, 1.15, 1.4, 0.9, '$C(s)$')
draw_arr(ax, 6.4, 1.6, 7.2, 1.6)
draw_box(ax, 7.2, 1.15, 1.5, 0.9, '$P(s)$', fc='#FEF3C7', ec='#D97706')
draw_arr(ax, 8.7, 1.6, 9.6, 1.6)
ax.plot([9.1, 9.1, 3.9, 3.9], [1.6, 0.55, 0.55, 1.36], color='#334155', lw=1.0)
draw_arr(ax, 3.9, 0.85, 3.9, 1.36)

# (c) P(s)=1/s^2 + C_Omega control effort max|u| = 3 R0 wc^2 (legend cleanly in empty mid-right area!)
ax = axes[2]
t_c = np.linspace(0, 1.8, 3601)
colors_c = ['#059669', '#2563EB', '#D97706', '#DC2626']
for om, col in zip([2.0, 4.0, 5.0, 6.0], colors_c):
    x = om * t_c
    u_om = (om**2) * np.exp(-x) * (3.0 - 5.0*x + x**2)
    ax.plot(t_c, u_om, color=col, lw=1.8, label=f'$\\omega_c={om:.0f}$: $\\max|u|={3*om**2:.0f}$')
ax.axhline(75.0, color='#991B1B', ls='--', lw=1.4, label='执行器限幅 $u_{\\max}=75$')
ax.axhspan(75.0, 120.0, color='#EF4444', alpha=0.08)
ax.annotate('$\\omega_c=5\\,\\mathrm{rad/s}$ 触及上限 $75$\n$\\omega_c=6$ 跃升 $108 > 75$ 越界',
            xy=(0.02, 108), xytext=(0.48, 88),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=8.0, color='#991B1B')
ax.set_xlim(0, 1.6)
ax.set_ylim(-24, 120)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('控制信号 $u(t)$')
ax.set_title('(c) 双积分标杆 $\\max|u|=3R_0\\omega_c^2$ 带宽封顶')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='center right', bbox_to_anchor=(0.98, 0.44), fontsize=7.6, framealpha=0.95)

plt.tight_layout()
fig.savefig(os.path.join(OUT_DIR, '4-1-fig-01-integral-criteria-and-bandwidth-cap.png'), dpi=300)
fig.savefig(os.path.join(OUT_DIR, '4-1-fig-01-integral-criteria-and-bandwidth-cap.pdf'))
plt.close(fig)

# ---------- Fig 2 (Section 4): (a) 2-DOF + Deadbeat +-2%/+-5%, (b) Full u(t) [-20, 42], (c) ITAE vs J_du ----------
fig, axes = plt.subplots(1, 3, figsize=(15.5, 4.6), dpi=300)
t = np.linspace(0, 1.4, 28001)
y_I = sim_tf([1000.0], den_I, t)
y_D = sim_tf([1000.0], den_D, t)
y_Ino = sim_tf([15.5, 214.0, 1000.0], den_I, t)

# (a) Combined step responses showing 2-DOF (33.88% -> 1.98%) & Deadbeat settling at EXACT (tsD2, y_D(tsD2))
ax = axes[0]
ax.axhspan(0.98, 1.02, color='#10B981', alpha=0.14, label='$\\pm 2\\%$ 误差带')
ax.axhspan(0.95, 1.05, color='#3B82F6', alpha=0.07, label='$\\pm 5\\%$ 误差带')
ax.axhline(1.0, color='#64748B', ls=':', lw=1.0)
ax.plot(t, y_Ino, color='#EA580C', lw=1.8, ls='-.', label='无预滤波 ($\\sigma\\%=33.88\\%$)')
ax.plot(t, y_I, color='#2563EB', lw=2.0, label='ITAE + 预滤波 ($\\sigma\\%=1.98\\%$)')
ax.plot(t, y_D, color='#DC2626', lw=2.0, ls='--', label='连续无差拍 + 预滤波 ($\\sigma\\%=1.65\\%$)')
# Interpolate exact continuous-time 2% settling boundary crossing for Deadbeat (0.403545s) & ITAE (0.754189s)
def exact_ts(t_arr, y_arr, band=0.02):
    out = np.where(np.abs(y_arr - 1.0) > band)[0]
    i = int(out[-1])
    if i + 1 < len(t_arr):
        e0 = np.abs(y_arr[i] - 1.0) - band
        e1 = np.abs(y_arr[i + 1] - 1.0) - band
        frac = e0 / (e0 - e1) if e0 != e1 else 0.0
        t_c = float(t_arr[i] + frac * (t_arr[i + 1] - t_arr[i]))
        y_c = float(y_arr[i] + frac * (y_arr[i + 1] - y_arr[i]))
        return t_c, y_c
    return float(t_arr[i]), float(y_arr[i])

tsI2, yI_ts = exact_ts(t, y_I, 0.02)
tsD2, yD_ts = exact_ts(t, y_D, 0.02)
pk_no_idx = np.argmax(y_Ino)
ax.scatter([t[pk_no_idx], tsI2, tsD2], [y_Ino[pk_no_idx], yI_ts, yD_ts],
           color=['#EA580C', '#2563EB', '#DC2626'], s=28, zorder=5)
ax.annotate('无 $G_p$ 零点抬高超调\n$y_{\\max}=1.339$ (不改 $S$ 与特征方程)',
            xy=(t[pk_no_idx], y_Ino[pk_no_idx]), xytext=(0.35, 1.24),
            arrowprops=dict(arrowstyle='->', color='#EA580C', lw=1.0), fontsize=7.6, color='#9A3412')
ax.annotate(f'无差拍首次入带\n$({tsD2:.3f},\\,{yD_ts:.3f})$',
            xy=(tsD2, yD_ts), xytext=(0.06, 0.80),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=7.6, color='#991B1B',
            bbox=dict(boxstyle='round,pad=0.16', fc='white', ec='none', alpha=0.88))
ax.annotate(f'ITAE 回落后重新入带\n$t_s(2\\%)={tsI2:.3f}\\,\\mathrm{{s}}$',
            xy=(tsI2, yI_ts), xytext=(0.56, 0.78),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=7.6, color='#1E40AF')
ax.set_xlim(0, 1.2)
ax.set_ylim(0.55, 1.40)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('单位阶跃输出 $y(t)$')
ax.set_title('(a) 预滤波消零点超调与 $\\pm 2\\%$ 误差带反转')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='lower right', fontsize=7.2, framealpha=0.94)

# (b) Full u(t) including negative valleys [-16.349, -13.878] and u_max=36
ax = axes[1]
t_u = np.linspace(0, 0.8, 8001)
uIb = sim_tf([1000.0, 2000.0, 1000.0], den_I, t_u)
uDb = sim_tf([1000.0, 2000.0, 1000.0], den_D, t_u)
ax.axhline(0.0, color='#64748B', ls=':', lw=0.9)
ax.plot(t_u, uIb, color='#2563EB', lw=2.0, label='ITAE + 预滤波 ($u_{\\max}=37.06$)')
ax.plot(t_u, uDb, color='#DC2626', lw=2.0, ls='--', label='连续无差拍 + 预滤波 ($u_{\\max}=35.27$)')
ax.axhline(36.0, color='#991B1B', ls='--', lw=1.3, label='教学归一化硬上限 $u_{\\max}=36$')
ax.axhspan(36.0, 43.0, color='#EF4444', alpha=0.09)
idx_ui = np.argmax(uIb); idx_ud = np.argmax(uDb)
idx_vi = np.argmin(uIb); idx_vd = np.argmin(uDb)
ax.scatter([t_u[idx_ui], t_u[idx_ud]], [uIb[idx_ui], uDb[idx_ud]], color=['#2563EB', '#DC2626'], s=28, zorder=5)
ax.annotate('ITAE 越界 $37.06 > 36$', xy=(t_u[idx_ui], uIb[idx_ui]), xytext=(0.24, 38.0),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=8.0, color='#1E40AF')
ax.annotate('无差拍守住约束 $35.27 \\leq 36$', xy=(t_u[idx_ud], uDb[idx_ud]), xytext=(0.24, 28.5),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=8.0, color='#991B1B')
ax.annotate(f'反制动负向谷值\n({uIb[idx_vi]:.2f} vs {uDb[idx_vd]:.2f})',
            xy=(t_u[idx_vi], uIb[idx_vi]), xytext=(0.40, -14.5),
            arrowprops=dict(arrowstyle='->', color='#475569', lw=1.0), fontsize=7.6, color='#334155')
ax.set_xlim(0, 0.72)
ax.set_ylim(-20, 43)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('控制信号 $u(t)$')
ax.set_title('(b) 预滤波下全时程控制量（含负向反制动）')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='center right', bbox_to_anchor=(0.98, 0.48), fontsize=7.3, framealpha=0.95)

# (c) ITAE vs J_du scatter
ax = axes[2]
ax.scatter([itae_I], [jdu_I], color='#2563EB', s=95, zorder=5, label='三阶 ITAE + 预滤波')
ax.scatter([itae_D], [jdu_D], color='#DC2626', s=95, marker='s', zorder=5, label='三阶连续无差拍 + 预滤波')
ax.annotate(f'ITAE 略优 ({itae_I:.5f})\n但 $J_{{\\Delta u}}={jdu_I:.2f}$\n$\\max|u|=37.06>36$（淘汰）',
            xy=(itae_I, jdu_I), xytext=(0.03146, 178.5),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=8.2, color='#1E40AF')
ax.annotate(f'连续无差拍 ($\\mathrm{{ITAE}}={itae_D:.5f}$)\n$J_{{\\Delta u}}={jdu_D:.2f}$（省 $13\\%$ 暂态代价）\n$\\max|u|=35.27\\leq 36$（达标）',
            xy=(itae_D, jdu_D), xytext=(0.03145, 162.5),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0), fontsize=8.2, color='#991B1B')
ax.set_xlim(0.03138, 0.03172)
ax.set_ylim(155, 192)
ax.set_xlabel('跟踪综合代价 $\\mathrm{ITAE}$')
ax.set_ylabel('暂态控制代价 $J_{\\Delta u} = \\int_0^\\infty [u(t)-u(\\infty)]^2 dt$')
ax.set_title('(c) 跟踪精度与暂态控制代价双指标权衡')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='upper right', fontsize=7.6, framealpha=0.94)

plt.tight_layout()
fig.savefig(os.path.join(OUT_DIR, '4-1-fig-02-topology-and-deadbeat-comparison.png'), dpi=300)
fig.savefig(os.path.join(OUT_DIR, '4-1-fig-02-topology-and-deadbeat-comparison.pdf'))
plt.close(fig)
print('Saved 4-1 figures cleanly.')
