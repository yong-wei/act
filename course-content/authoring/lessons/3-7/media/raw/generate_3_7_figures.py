import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'

D = '/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_7'
s1 = np.loadtxt(f'{D}/routh_steps.csv', delimiter=',')
ny = np.loadtxt(f'{D}/delay_nyq.csv', delimiter=',')
s2 = np.loadtxt(f'{D}/delay_steps.csv', delimiter=',')

# ==================== FIG 3-7-1 ====================
fig1, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.6, 6.6))
fig1.subplots_adjust(left=0.06, right=0.97, top=0.90, bottom=0.23, wspace=0.22)

# (a) 2D parameter region (a, K): absolute vs shifted sigma0=0.25
a_abs = np.linspace(-3.0, 4.0, 300)
K_abs_max = (2.0 / 9.0) * (a_abs + 15.0) * (a_abs + 3.0)
a_sh = np.linspace(-25.0/24.0, 4.0, 300)
K_sh_min = 7.0*a_sh/16.0 + 231.0/256.0
K_sh_max = 0.21*a_sh**2 + 2.625*a_sh + 189.0/64.0

ax1.fill_between(a_abs, 0.0, K_abs_max, color='#dbeafe', alpha=0.55, label=r'绝对稳定域 ($a>-3,\; 0<K<K_{\max}(a)$)')
ax1.fill_between(a_sh, K_sh_min, K_sh_max, color='#86efac', alpha=0.65, label=r'左移收缩域 ($\sigma_0=0.25$ 相对稳定储备)')
ax1.plot(a_abs, K_abs_max, color='#dc2626', lw=2.4, ls='--', label=r'临界等幅振荡边界 $K_{\max}(a)=\frac{2}{9}(a+15)(a+3)$')
ax1.plot(a_abs, np.zeros_like(a_abs), color='#475569', lw=1.8, ls=':', label=r'零根退化边界 $K=0$（非振荡边界）')
ax1.plot(a_sh, K_sh_max, color='#059669', lw=2.2)
ax1.plot(a_sh, K_sh_min, color='#059669', lw=2.2)
# Mark a=0 sample points K=2, 2.9531, 4, 10, 12
pts_K = [2.0, 2.953125, 4.0, 10.0, 12.0]
ax1.scatter([0]*5, pts_K, color=['#047857', '#059669', '#1d4ed8', '#dc2626', '#7f1d1d'], s=55, zorder=6)
ax1.annotate(r'$a=0$ 剖面：$K=2$（收缩域）', xy=(0, 2.0), xytext=(1.15, 0.85), fontsize=8.8, color='#047857', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#059669', lw=1.1))
ax1.annotate(r'$K\approx 2.953$（精确 $2.953125$ 上界）', xy=(0, 2.9531), xytext=(-2.95, 6.2), fontsize=8.8, color='#047857',
             arrowprops=dict(arrowstyle='->', color='#059669', lw=1.1))
ax1.annotate(r'$K=10$（等幅临界）', xy=(0, 10.0), xytext=(-2.6, 13.8), fontsize=8.9, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.1))
ax1.annotate(r'$K=12$（失稳发散）', xy=(0, 12.0), xytext=(-1.95, 16.5), fontsize=8.9, color='#7f1d1d', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#7f1d1d', lw=1.1))
ax1.set_xlim(-3.4, 4.0)
ax1.set_ylim(-1.0, 26.5)
ax1.set_xlabel(r'参数 $a$', fontsize=10.5)
ax1.set_ylabel(r'增益 $K$', fontsize=10.5)
ax1.set_title(r'(a) 四阶对象二维 $(a,\; K)$ 绝对稳定域与 $\sigma_0=0.25$ 左移收缩域', fontsize=11.3, fontweight='bold', pad=10)
ax1.grid(True, ls='--', alpha=0.35)
ax1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.16), ncol=2, fontsize=8.5, frameon=True)

# (b) Step responses at a=0
t = s1[:, 0]
ax2.axhline(1.0, color='#64748b', lw=1.0, ls=':')
ax2.plot(t, s1[:, 1], color='#059669', lw=2.5, label=r'$K=2.0$（左移收缩域内：快收于稳态）')
ax2.plot(t, s1[:, 2], color='#0284c7', lw=2.1, ls='-.', label=r'$K=2.9531$（左移上界：仍属衰减振荡）')
ax2.plot(t, s1[:, 3], color='#1d4ed8', lw=2.0, ls='--', label=r'$K=4.0$（绝对稳定但衰减慢）')
ax2.plot(t, s1[:, 4], color='#dc2626', lw=1.8, label=r'$K=10.0$（虚轴临界等幅振荡 $\omega=1$）')
ax2.plot(t, s1[:, 5], color='#7f1d1d', lw=1.7, ls=':', label=r'$K=12.0$（右半极点失稳发散）')
ax2.set_xlim(0, 22)
ax2.set_ylim(-1.30, 3.70)
ax2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax2.set_ylabel(r'闭环单位阶跃仿真输出 $y(t)$', fontsize=10.5)
ax2.set_title(r'(b) $a=0$ 工况不同区域工作点阶跃响应对比（区分左移上界与临界振荡）', fontsize=11.3, fontweight='bold', pad=10)
ax2.grid(True, ls='--', alpha=0.35)
ax2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.16), ncol=2, fontsize=8.5, frameon=True)

o71 = 'course-content/authoring/lessons/3-7/media/processed/3-7-fig-01-routh-region-shifted'
fig1.savefig(o71 + '.png', dpi=300)
fig1.savefig(o71 + '.pdf')
plt.close(fig1)

# ==================== FIG 3-7-2 ====================
fig2, (bx1, bx2) = plt.subplots(1, 2, figsize=(15.6, 6.6))
fig2.subplots_adjust(left=0.06, right=0.97, top=0.90, bottom=0.23, wspace=0.22)

# (a) Nyquist contours around (-1, 0) for delay cases & Pade 1st order at 0.60s
th = np.linspace(0, 2*np.pi, 300)
bx1.axhline(0, color='#334155', lw=1.0)
bx1.axvline(0, color='#334155', lw=1.0)
bx1.plot(np.cos(th), np.sin(th), color='#94a3b8', lw=1.3, ls=':', label=r'单位圆 $|L|=1$')
bx1.plot(ny[:, 1], ny[:, 2], color='#64748b', lw=1.9, ls='--', label=r'无滞后 $\tau=0$ ($\gamma_0=51.83^\circ$)')
bx1.plot(ny[:, 3], ny[:, 4], color='#059669', lw=2.3, label=r'$\tau=0.4602\,\mathrm{s}$ ($0.8\tau_{\max}$，稳定)')
bx1.plot(ny[:, 5], ny[:, 6], color='#d97706', lw=2.2, label=r'临界 $\tau_{\max}=0.5753\,\mathrm{s}$ (恰过 $(-1,j0)$)')
bx1.plot(ny[:, 7], ny[:, 8], color='#dc2626', lw=2.4, label=r'反例 $\tau=0.60\,\mathrm{s}$ (真实已绕中 $(-1,j0)$ 失稳)')
bx1.plot(ny[:, 11], ny[:, 12], color='#7c3aed', lw=2.1, ls='-.', label=r'$\tau=0.60\,\mathrm{s}$ 一阶 Padé (仍未包围，误判稳定！)')
bx1.scatter([-1.0], [0.0], marker='+', s=130, lw=2.6, color='#0f172a', zorder=7)
bx1.annotate(r'真曲线越过 $(-1,j0)$ 交于 $-1.038$（左侧）' + '\n' + r'一阶 Padé 交于 $-0.975$（仍在右侧误报安全）',
             xy=(-1.0, 0.0), xytext=(-1.98, 0.42), fontsize=8.5, color='#7c3aed', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx_ins = bx1.inset_axes([0.53, 0.06, 0.44, 0.36])
bx_ins.set_zorder(10)
bx_ins.axhline(0, color='#64748b', lw=0.8)
bx_ins.plot(ny[:, 5], ny[:, 6], color='#d97706', lw=1.8)
bx_ins.plot(ny[:, 7], ny[:, 8], color='#dc2626', lw=2.0)
bx_ins.plot(ny[:, 11], ny[:, 12], color='#7c3aed', lw=2.0, ls='-.')
bx_ins.scatter([-1.0385, -1.0, -0.975], [0, 0, 0], color=['#dc2626', '#d97706', '#7c3aed'], s=28, zorder=7)
bx_ins.set_xlim(-1.08, -0.93)
bx_ins.set_ylim(-0.07, 0.07)
bx_ins.set_title(r'$(-1,j0)$ 放大：$-1.038$ vs $-0.975$', fontsize=7.9, bbox=dict(boxstyle='round,pad=0.20', fc='white', ec='#cbd5e1', lw=0.7, alpha=0.98))
bx_ins.tick_params(labelsize=6.8)
bx_ins.grid(True, ls='--', alpha=0.35)
bx1.set_xlim(-2.1, 0.6)
bx1.set_ylim(-1.6, 0.85)
bx1.set_aspect('equal')
bx1.set_xlabel(r'实部 $\mathrm{Re}[L(j\omega)]$', fontsize=10.5)
bx1.set_ylabel(r'虚部 $\mathrm{Im}[L(j\omega)]$', fontsize=10.5)
bx1.set_title(r'(a) 奈氏相位消耗与 $\tau=0.60\,\mathrm{s}$ 处一阶 Padé 误判对照', fontsize=11.3, fontweight='bold', pad=10)
bx1.grid(True, ls='--', alpha=0.35)
bx1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.16), ncol=2, fontsize=8.4, frameon=True)

# (b) Closed-loop step simulations
t2 = s2[:, 0]
bx2.axhline(1.0, color='#64748b', lw=1.0, ls=':')
bx2.plot(t2, s2[:, 1], color='#059669', lw=2.4, label=r'$\tau=0.4602\,\mathrm{s}$：双判稳（衰减收敛）')
bx2.plot(t2, s2[:, 2], color='#d97706', lw=2.1, ls='--', label=r'$\tau_{\max}=0.5753\,\mathrm{s}$：真实临界振荡')
bx2.plot(t2, s2[:, 3], color='#dc2626', lw=2.2, label=r'反例 $\tau=0.60\,\mathrm{s}$ 真实通道：右半根发散！')
bx2.plot(t2, s2[:, 5], color='#7c3aed', lw=2.2, ls='-.', label=r'$\tau=0.60\,\mathrm{s}$ 一阶 Padé 模型：误判收敛！')
bx2.annotate(r'误判区反例 $\tau=0.60\,\mathrm{s}$：' + '\n' + r'真通道峰值持续放大发散 vs Padé 收敛',
             xy=(14.70, 2.38), xytext=(4.8, 2.42), fontsize=8.8, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx2.set_xlim(0, 18)
bx2.set_ylim(-0.6, 2.8)
bx2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx2.set_ylabel(r'闭环单位阶跃仿真输出 $y(t)$', fontsize=10.5)
bx2.set_title(r'(b) 纯滞后通道仿真振荡波形与 Padé-劳斯误判验证', fontsize=11.3, fontweight='bold', pad=10)
bx2.grid(True, ls='--', alpha=0.35)
bx2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.16), ncol=2, fontsize=8.4, frameon=True)

o72 = 'course-content/authoring/lessons/3-7/media/processed/3-7-fig-02-delay-margin-comparison'
fig2.savefig(o72 + '.png', dpi=300)
fig2.savefig(o72 + '.pdf')
plt.close(fig2)
print('Generated 3-7 figures OK')
