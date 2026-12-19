import os
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Circle

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'

t_grid = np.linspace(0.0, 8.0, 1601)
r_sm = 1.0 - np.exp(-t_grid)
sP = signal.lti([0.5], [1.0, 1.0, 0.5])
sPD = signal.lti([1.0, 2.0], [1.0, 2.0, 2.0])
sTach = signal.lti([2.0], [1.0, 2.0, 2.0])
sLead = signal.lti([11.0, 20.0], np.convolve([1.0, 10.0], [1.0, 2.0, 2.0]))
_, yP = signal.step(sP, T=t_grid)
_, yPD = signal.step(sPD, T=t_grid)
_, yTach = signal.step(sTach, T=t_grid)
_, yLead = signal.step(sLead, T=t_grid)

# Smooth r(t)=1-exp(-t) control signals computed directly via scipy.signal.impulse on proper U(s)=C_eq(s)*S(s)*R(s):
_, uP = signal.impulse(signal.lti([0.5], [1.0, 1.0, 0.5]), T=t_grid)
_, uPD = signal.impulse(sPD, T=t_grid)
_, uTach = signal.impulse(sTach, T=t_grid)
_, uLead = signal.impulse(signal.lti([11.0, 20.0], [1.0, 12.0, 22.0, 20.0]), T=t_grid)
fv = np.column_stack([t_grid, yP, yPD, yTach, yLead, uP, uPD, uTach, uLead])

D_cl = [1.0, 2.0, 2.0]
_, yL2 = signal.step(signal.lti([1.0, 2.0], D_cl), T=t_grid)
_, yR4 = signal.step(signal.lti([-0.5, 2.0], D_cl), T=t_grid)
_, yR2 = signal.step(signal.lti([-1.0, 2.0], D_cl), T=t_grid)
_, yR1 = signal.step(signal.lti([-2.0, 2.0], D_cl), T=t_grid)
_, theta_car = signal.impulse(signal.lti([0.1], D_cl), T=t_grid)
_, theta_dot_car = signal.impulse(signal.lti([0.1, 0.0], D_cl), T=t_grid)
u_car = -3.0 * theta_car - 2.0 * theta_dot_car
rc = np.column_stack([t_grid, yL2, yR4, yR2, yR1, theta_car, u_car])

w_c = np.logspace(-2.0, 2.0, 1000)
s_c = 1j * w_c
L_car = (3.0 + 2.0 * s_c) / (s_c**2 - 1.0)
cn = np.column_stack([w_c, np.real(L_car), np.imag(L_car)])

# ==================== FIG 3-9-1 (1x3: step output, smooth control u(t), closed-loop pz map) ====================
fig1, (ax1, ax2, ax3) = plt.subplots(1, 3, figsize=(16.8, 6.7))
fig1.subplots_adjust(left=0.048, right=0.985, top=0.89, bottom=0.28, wspace=0.22)

t = fv[:, 0]
ax1.axhline(1.0, color='#64748b', lw=1.0, ls=':')
ax1.axhspan(0.95, 1.05, color='#dcfce7', alpha=0.45)
ax1.plot(t, fv[:, 1], color='#64748b', lw=2.0, ls=':', label=r'纯比例 $u=0.5e$ ($\sigma\%=4.32\%, t_s=4.14\,\mathrm{s}$)')
ax1.plot(t, fv[:, 2], color='#dc2626', lw=2.4, label=r'误差 PD $u=2e+\dot{e}$ ($\sigma\%=6.70\%, t_s=2.98\,\mathrm{s}$)')
ax1.plot(t, fv[:, 3], color='#059669', lw=2.4, ls='--', label=r'测速局部反馈 $u=2e-\dot{y}$ ($\sigma\%=4.32\%, t_s=2.07\,\mathrm{s}$)')
ax1.plot(t, fv[:, 4], color='#1d4ed8', lw=2.2, ls='-.', label=r'串联超前 $\frac{11s+20}{s+11}$ ($\sigma\%=7.36\%, t_s=3.10\,\mathrm{s}$)')
ax1.annotate('同闭环极点 $-1\\pm j$：\n测速无零点超调更小、$\\pm 5\\%$ 入带更快',
             xy=(3.14, 1.043), xytext=(3.75, 0.24), fontsize=8.5, color='#047857', fontweight='bold',
             bbox=dict(boxstyle='round,pad=0.22', fc='white', ec='#a7f3d0', alpha=0.92),
             arrowprops=dict(arrowstyle='->', color='#059669', lw=1.3))
ax1.set_xlim(0, 8.0)
ax1.set_ylim(0, 1.22)
ax1.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax1.set_ylabel(r'单位阶跃输出 $y(t)$', fontsize=10.5)
ax1.set_title(r'(a) 四版本单位阶跃输出对比 ($\pm 5\%$ 误差带)', fontsize=11.0, fontweight='bold', pad=10)
ax1.grid(True, ls='--', alpha=0.35)
ax1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.3, frameon=True)

# (b) Smooth reference r(t)=1-exp(-t) control efforts
ax2.axhline(0, color='#475569', lw=0.9)
ax2.plot(t, fv[:, 5], color='#64748b', lw=2.0, ls=':', label=r'纯比例：$\max|u|=0.3224$')
ax2.plot(t, fv[:, 6], color='#dc2626', lw=2.4, label=r'误差 PD：$\max|u|=1.0000$ (无滤波冲击最大)')
ax2.plot(t, fv[:, 7], color='#059669', lw=2.4, ls='--', label=r'测速反馈：$\max|u|=0.6448$ (较 PD 压低 $35.5\%$)')
ax2.plot(t, fv[:, 8], color='#1d4ed8', lw=2.2, ls='-.', label=r'串联超前：$\max|u|=0.9682$ (高频受极点限幅)')
ax2.annotate(r'平滑给定 $r(t)=1-e^{-t}$' + '\n' + r'避开理想微分阶跃冲激！',
             xy=(0.15, 0.96), xytext=(2.2, 0.72), fontsize=8.7, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
ax2.set_xlim(0, 6.0)
ax2.set_ylim(-0.08, 1.08)
ax2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax2.set_ylabel(r'控制量 $u(t)$', fontsize=10.5)
ax2.set_title(r'(b) 平滑给定 $r(t)=1-e^{-t}$ 下的有限控制量代价', fontsize=11.0, fontweight='bold', pad=10)
ax2.grid(True, ls='--', alpha=0.35)
ax2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.3, frameon=True)

# (c) Closed-loop pole-zero map comparing alignments
ax3.axhline(0, color='#94a3b8', lw=0.9)
ax3.axvline(0, color='#94a3b8', lw=0.9)
s_ray = np.linspace(0, 2.2, 30)
ax3.plot(-s_ray, s_ray, color='#f59e0b', lw=1.2, ls=':', label=r'等阻尼线 $\zeta=1/\sqrt{2}$')
ax3.plot(-s_ray, -s_ray, color='#f59e0b', lw=1.2, ls=':')
ax3.scatter([-0.5, -0.5], [0.5, -0.5], marker='x', s=85, lw=2.3, color='#64748b', label=r'纯比例极点 $-0.5\pm j0.5$ (仅等阻尼)')
ax3.scatter([-1.0, -1.0], [1.0, -1.0], marker='x', s=110, lw=2.7, color='#059669', zorder=6, label=r'PD / 测速 / 超前主导极点 $-1\pm j$')
ax3.scatter([-10.0], [0.0], marker='x', s=90, lw=2.3, color='#1d4ed8', label=r'串联超前附加极点 $-10$')
ax3.scatter([-2.0], [0.0], marker='o', s=42, facecolors='none', edgecolors='#dc2626', lw=1.8, zorder=6, label=r'PD 闭环零点 $-2$')
ax3.scatter([-20/11], [0.0], marker='d', s=24, facecolors='#1d4ed8', edgecolors='none', zorder=7, label=r'串联超前闭环零点 $-1.818$')
ax3.annotate('PD 零点 $-2$', xy=(-2.0, 0.05), xytext=(-6.4, 0.62), fontsize=8.6, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
ax3.annotate('超前零点 $-1.818$', xy=(-20/11, -0.05), xytext=(-5.35, -0.52), fontsize=8.6, color='#1d4ed8', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
# Zoomed inset around [-2.3, -1.6] so zero marker separation is crystal clear
az = ax3.inset_axes([0.04, 0.07, 0.33, 0.27])
az.axhline(0, color='#94a3b8', lw=0.7)
az.scatter([-2.0], [0.0], marker='o', s=75, facecolors='none', edgecolors='#dc2626', lw=2.0, zorder=6)
az.scatter([-20/11], [0.0], marker='d', s=50, facecolors='#1d4ed8', edgecolors='none', zorder=7)
az.set_xlim(-2.22, -1.64); az.set_ylim(-0.18, 0.18); az.set_yticks([])
az.set_xticks([-2.0, -1.818]); az.set_xticklabels(['-2.0', '-1.818'], fontsize=6.6)
az.set_title('零点局部放大', fontsize=7.4, bbox=dict(boxstyle='round,pad=0.14', fc='white', ec='none', alpha=0.92))
az.grid(True, ls='--', alpha=0.3)
ax3.annotate('超前附加极点 $-10$', xy=(-10.0, 0.05), xytext=(-9.8, 0.85), fontsize=8.7, color='#1d4ed8', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
ax3.set_xlim(-11.2, 0.8)
ax3.set_ylim(-1.6, 1.6)
ax3.set_xlabel(r'实部 $\sigma$', fontsize=10.5)
ax3.set_ylabel(r'虚部 $j\omega$', fontsize=10.5)
ax3.set_title(r'(c) 四版本闭环零极点分布与对齐基准差异', fontsize=11.0, fontweight='bold', pad=10)
ax3.grid(True, ls='--', alpha=0.35)
ax3.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.2, frameon=True)

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'processed'))
os.makedirs(OUT, exist_ok=True)
o91 = os.path.join(OUT, '3-9-fig-01-four-version-comparison')
fig1.savefig(o91 + '.png', dpi=300)
fig1.savefig(o91 + '.pdf')
plt.close(fig1)

# ==================== FIG 3-9-2 (1x3: Car Lab block diagram, Car Lab Nyquist/disturbance, RHP zero) ====================
fig2, (bx1, bx2, bx3) = plt.subplots(1, 3, figsize=(16.8, 6.7))
fig2.subplots_adjust(left=0.048, right=0.985, top=0.89, bottom=0.28, wspace=0.22)

# (a) Vector Block Diagram of Car Lab balance inner loop
bx1.set_xlim(0, 10)
bx1.set_ylim(0, 6)
bx1.axis('off')
bx1.set_title(r'(a) 归一化 Car Lab 平衡内环框图与反馈极性', fontsize=11.0, fontweight='bold', pad=10)

def draw_box(ax, x, y, w, h, text, fc='#eff6ff', ec='#1d4ed8', tc='#0f172a', fs=9.2):
    p = FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.08,rounding_size=0.12', facecolor=fc, edgecolor=ec, lw=1.8)
    ax.add_patch(p)
    ax.text(x+w/2, y+h/2, text, ha='center', va='center', fontsize=fs, color=tc, fontweight='bold')

# Summing junctions
s1 = Circle((1.6, 3.6), 0.25, facecolor='white', edgecolor='#0f172a', lw=1.6)
s2 = Circle((4.5, 3.6), 0.25, facecolor='white', edgecolor='#0f172a', lw=1.6)
bx1.add_patch(s1); bx1.add_patch(s2)
bx1.text(1.6, 3.6, r'$\Sigma$', ha='center', va='center', fontsize=9.5)
bx1.text(4.5, 3.6, r'$\Sigma$', ha='center', va='center', fontsize=9.5)

draw_box(bx1, 2.35, 3.15, 1.4, 0.9, r'$K_p = 3$', fc='#ecfdf5', ec='#059669')
draw_box(bx1, 5.35, 3.10, 2.3, 1.0, r'$P_{\mathrm{car}}(s)=\frac{1}{s^2-1}$' + '\n' + r'(极点 $+1,\;-1$)', fc='#fef2f2', ec='#dc2626')
draw_box(bx1, 5.35, 1.25, 2.3, 0.85, r'角速度阻尼 $K_d s$' + '\n' + r'($K_d = 2$)', fc='#fff7ed', ec='#ea580c')

# Arrows
arr = dict(arrowstyle='->', color='#0f172a', lw=1.5)
bx1.annotate('', xy=(1.35, 3.6), xytext=(0.25, 3.6), arrowprops=arr)
bx1.text(0.45, 3.85, r'$r=0$', fontsize=9.0)
bx1.annotate('', xy=(2.35, 3.6), xytext=(1.85, 3.6), arrowprops=arr)
bx1.text(1.9, 3.85, r'$e$', fontsize=8.8)
bx1.annotate('', xy=(4.25, 3.6), xytext=(3.75, 3.6), arrowprops=arr)
bx1.annotate('', xy=(5.35, 3.6), xytext=(4.75, 3.6), arrowprops=arr)
bx1.text(4.9, 3.85, r'$u$', fontsize=9.0)
bx1.annotate('', xy=(9.55, 3.6), xytext=(7.65, 3.6), arrowprops=arr)
bx1.text(8.95, 3.85, r'$\theta(t)$', fontsize=9.2, fontweight='bold')
# Velocity feedback loop
bx1.plot([8.2, 8.2], [3.6, 1.67], color='#ea580c', lw=1.5)
bx1.annotate('', xy=(7.65, 1.67), xytext=(8.2, 1.67), arrowprops=dict(arrowstyle='->', color='#ea580c', lw=1.5))
bx1.plot([4.5, 5.35], [1.67, 1.67], color='#ea580c', lw=1.5)
bx1.annotate('', xy=(4.5, 3.35), xytext=(4.5, 1.67), arrowprops=dict(arrowstyle='->', color='#ea580c', lw=1.5))
bx1.text(4.65, 3.12, r'$-$', fontsize=11, color='#dc2626', fontweight='bold')
bx1.text(4.05, 3.82, r'$+$', fontsize=9.5, color='#059669', fontweight='bold')
# Outer angle feedback loop
bx1.plot([8.65, 8.65], [3.6, 0.55], color='#059669', lw=1.5)
bx1.plot([1.6, 8.65], [0.55, 0.55], color='#059669', lw=1.5)
bx1.annotate('', xy=(1.6, 3.35), xytext=(1.6, 0.55), arrowprops=dict(arrowstyle='->', color='#059669', lw=1.5))
bx1.text(1.75, 3.12, r'$-$', fontsize=11, color='#dc2626', fontweight='bold')
bx1.text(1.15, 3.82, r'$+$', fontsize=9.5, color='#059669', fontweight='bold')
# Disturbance input label at s2 or initial rate note
bx1.text(5.0, 5.05, r'充要镇定条件：$K_p > 1,\; K_d > 0$', ha='center', fontsize=9.3, color='#1e3a8a',
         bbox=dict(boxstyle='round,pad=0.3', fc='#dbeafe', ec='#3b82f6'))
bx1.text(5.0, 0.12, r'标杆 $(3,2) \Rightarrow \Phi(s)$ 极点 $-1\pm j,\; \omega_c=2,\; \gamma=53.13^\circ$', ha='center', fontsize=8.6, color='#334155')

# (b) Car Lab Nyquist encirclement (left) & disturbance recovery theta(t) & u(t)
# Better: plot disturbance recovery theta(t) and u(t) + small inset of L(s)=(3+2s)/(s^2-1) CCW encirclement!
bx2.axhline(0.0, color='#64748b', lw=0.9)
bx2.axhspan(-0.005, 0.005, color='#dcfce7', alpha=0.65, label=r'$\pm 0.005\,\mathrm{rad}$ 恢复带 ($t_{\mathrm{rec}}=2.49\,\mathrm{s}$)')
bx2.plot(t, rc[:, 5], color='#059669', lw=2.5, label=r'倾角偏差 $\theta(t)$ ($\max=0.0322\,\mathrm{rad}$)')
bx2.plot(t, rc[:, 6], color='#dc2626', lw=2.1, ls='--', label=r'控制量 $u(t)$ ($\max|u|=0.200$)')
bx2.scatter([2.4924], [0.005], color='#047857', s=50, zorder=6)
bx2.annotate(r'恢复时间 $2.492\,\mathrm{s} < 3\,\mathrm{s}$', xy=(2.492, 0.005), xytext=(2.15, 0.088), fontsize=8.8, color='#047857', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#059669', lw=1.3))
# Inset placed in empty bottom-right area so theta(t) & recovery annotation are 100% clear
bx_ins = bx2.inset_axes([0.52, 0.07, 0.44, 0.44])
bx_ins.axhline(0, color='#94a3b8', lw=0.7)
bx_ins.axvline(0, color='#94a3b8', lw=0.7)
bx_ins.plot(cn[:, 1], cn[:, 2], color='#1d4ed8', lw=1.8)
bx_ins.plot(cn[:, 1], -cn[:, 2], color='#60a5fa', lw=1.4, ls='--')
bx_ins.scatter([-1], [0], marker='+', s=65, lw=2.0, color='#dc2626', zorder=7)
# Bottom branch (omega > 0): moving right (CCW); top branch (omega < 0): moving left (CCW)
idx_bot = int(np.argmin(cn[:, 2]))
bx_ins.annotate('', xy=(cn[min(idx_bot+12, len(cn)-1), 1], cn[min(idx_bot+12, len(cn)-1), 2]),
                xytext=(cn[max(idx_bot-12, 0), 1], cn[max(idx_bot-12, 0), 2]),
                arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.8))
bx_ins.annotate('', xy=(cn[max(idx_bot-12, 0), 1], -cn[max(idx_bot-12, 0), 2]),
                xytext=(cn[min(idx_bot+12, len(cn)-1), 1], -cn[min(idx_bot+12, len(cn)-1), 2]),
                arrowprops=dict(arrowstyle='->', color='#60a5fa', lw=1.6))
bx_ins.set_xlim(-3.2, 0.4)
bx_ins.set_ylim(-1.6, 1.6)
bx_ins.set_title(r'Nyquist $R=P=1$ (CCW)', fontsize=7.9)
bx_ins.tick_params(labelsize=6.8)
bx_ins.grid(True, ls='--', alpha=0.3)

bx2.set_xlim(0, 6.0)
bx2.set_ylim(-0.22, 0.14)
bx2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx2.set_ylabel(r'倾角 $\theta\ (\mathrm{rad})$ / 控制量 $u$', fontsize=10.5)
bx2.set_title(r'(b) 扰动恢复 $\dot{\theta}(0)=0.1\,\mathrm{rad/s}$ 与 Nyquist $R=1$', fontsize=11.0, fontweight='bold', pad=10)
bx2.grid(True, ls='--', alpha=0.35)
bx2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.3, frameon=True)

# (c) RHP non-minimum phase zero z=4, 2, 1 fixed-pole inverse response
bx3.axhline(1.0, color='#64748b', lw=1.0, ls=':')
bx3.axhline(0.0, color='#475569', lw=0.9)
bx3.plot(t, rc[:, 1], color='#059669', lw=2.2, ls='--', label=r'左半零点 $T_L$ ($z=2$：无反向欠调，超调 $6.70\%$)')
bx3.plot(t, rc[:, 2], color='#0284c7', lw=2.1, label=r'右半零点 $z=4$ ($\min=-0.046,\ \omega_{c,\max}=1.02$)')
bx3.plot(t, rc[:, 3], color='#d97706', lw=2.3, label=r'右半零点 $z=2$ ($\min=-0.146,\ \omega_{c,\max}=0.79$)')
bx3.plot(t, rc[:, 4], color='#dc2626', lw=2.5, label=r'右半零点 $z=1$ ($\min=-0.406,\ \omega_{c,\max}=0.58$)')
bx3.annotate(r'$z$ 越靠近虚轴，反向欠调越剧烈' + '\n' + r'且闭环稳定增益上限 $K<z$ 同步收窄！',
             xy=(0.45, -0.406), xytext=(1.6, -0.36), fontsize=8.6, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx3.set_xlim(0, 6.0)
bx3.set_ylim(-0.48, 1.28)
bx3.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx3.set_ylabel(r'单位阶跃输出 $y(t)$', fontsize=10.5)
bx3.set_title(r'(c) RHP 非最小相位零点逆响应加剧与带宽夹逼', fontsize=11.0, fontweight='bold', pad=10)
bx3.grid(True, ls='--', alpha=0.35)
bx3.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.3, frameon=True)

o92 = os.path.join(OUT, '3-9-fig-02-car-lab-stabilization-challenge')
fig2.savefig(o92 + '.png', dpi=300)
fig2.savefig(o92 + '.pdf')
plt.close(fig2)
print('Generated 3-9 figures OK')
