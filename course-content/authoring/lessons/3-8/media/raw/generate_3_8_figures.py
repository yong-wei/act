import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'

D = '/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_8'
rl = np.loadtxt(f'{D}/rlocus.csv', delimiter=',')
st = np.loadtxt(f'{D}/val_steps.csv', delimiter=',')
bd = np.loadtxt(f'{D}/val_bode.csv', delimiter=',')
sw = np.loadtxt(f'{D}/switches.csv', delimiter=',')

# ==================== FIG 3-8-1 (1x3 layout: rlocus, step validation, Bode validation) ====================
fig1, (ax1, ax2, ax3) = plt.subplots(1, 3, figsize=(16.8, 6.6))
fig1.subplots_adjust(left=0.048, right=0.985, top=0.89, bottom=0.27, wspace=0.22)

# (a) Root locus & valid windows
ax1.axhline(0, color='#334155', lw=1.0)
ax1.axvline(0, color='#334155', lw=1.0)
K = rl[:, 0]
w1 = (K >= 6.312) & (K <= 9.423)
w2 = (K >= 12.100) & (K <= 16.858)
for b in range(3):
    ax1.plot(rl[:, 1+2*b], rl[:, 2+2*b], color='#94a3b8', lw=1.8, label=r'全部轨迹 ($0\leq K^* \leq 140$)' if b == 0 else None)
    ax1.plot(rl[w1, 1+2*b], rl[w1, 2+2*b], color='#0284c7', lw=3.2, label=r'合规段1 $[6.31,\; 9.42]$' if b == 0 else None)
    ax1.plot(rl[w2, 1+2*b], rl[w2, 2+2*b], color='#059669', lw=3.2, label=r'合规段2 $[12.10,\; 16.86]$' if b == 0 else None)
s_ray = np.linspace(0, 3.8, 40)
ax1.plot(-0.5*s_ray, (np.sqrt(3)/2)*s_ray, color='#f59e0b', lw=1.4, ls=':', label=r'等阻尼射线 $\zeta=0.5$')
ax1.plot(-0.5*s_ray, -(np.sqrt(3)/2)*s_ray, color='#f59e0b', lw=1.4, ls=':')
ax1.scatter([0, -2, -6], [0, 0, 0], marker='x', s=85, lw=2.3, color='#0f172a', zorder=6)
ax1.scatter([-0.9028], [0], marker='^', s=70, color='#7c3aed', zorder=7)
ax1.scatter([-0.75, -0.75], [1.299, -1.299], marker='s', s=75, color='#059669', zorder=7, label=r'标杆 $K^*=14.625$ ($s_3=-6.5$)')
ax1.scatter([0, 0], [2*np.sqrt(3), -2*np.sqrt(3)], marker='o', s=65, color='#dc2626', zorder=7, label=r'虚轴临界 $K_{\max}^*=96$')
ax1.annotate(r'分离点 $-0.903$ ($K^*=5.05$)', xy=(-0.903, 0), xytext=(-5.6, -1.8), fontsize=8.7, color='#6d28d9', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#7c3aed', lw=1.2))
ax1.annotate(r'标杆 $-0.75\pm j1.30$' + '\n' + r'($8.67\times > 5\times$)', xy=(-0.75, 1.299), xytext=(-5.6, 2.2), fontsize=8.8, color='#047857', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#059669', lw=1.2))
ax1.set_xlim(-7.2, 1.2)
ax1.set_ylim(-4.2, 4.2)
ax1.set_xlabel(r'实部 $\sigma$', fontsize=10.5)
ax1.set_ylabel(r'虚部 $j\omega$', fontsize=10.5)
ax1.set_title(r'(a) $G=\frac{K^*}{s(s+2)(s+6)}$ 关键节点与双段合规窗口', fontsize=11.0, fontweight='bold', pad=10)
ax1.grid(True, ls='--', alpha=0.35)
ax1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=2, fontsize=8.1, frameon=True)

# (b) Time-domain validation at K*=14.625
ax2.axhline(1.0, color='#64748b', lw=1.0, ls=':')
ax2.axhspan(0.95, 1.05, color='#dcfce7', alpha=0.55, label=r'$\pm 5\%$ 误差带 ($t_s=3.68\,\mathrm{s}$ vs $3.53\,\mathrm{s}$)')
ax2.plot(st[:, 0], st[:, 1], color='#1d4ed8', lw=2.5, label=r'完整三阶 $T_3(s)$（$\sigma\%=15.81\%$）')
ax2.plot(st[:, 0], st[:, 2], color='#ea580c', lw=2.2, ls='--', label=r'降阶二阶 $T_2(s)$ 预测（$\sigma\%=16.30\%$）')
ax2.annotate(r'满足 $>5\times$ 时低阶预测精准：' + '\n' + r'仅因 $-6.5$ 滞后使峰值后移 $0.17\,\mathrm{s}$',
             xy=(2.589, 1.158), xytext=(2.8, 0.52), fontsize=8.8, color='#1e3a8a', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
ax2.set_xlim(0, 7.5)
ax2.set_ylim(0, 1.25)
ax2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax2.set_ylabel(r'单位阶跃响应 $y(t)$', fontsize=10.5)
ax2.set_title(r'(b) $K^*=14.625$ 时域对照（完整模型 vs 二阶预测）', fontsize=11.0, fontweight='bold', pad=10)
ax2.grid(True, ls='--', alpha=0.35)
ax2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.5, frameon=True)

# (c) Frequency-domain Bode magnitude match/mismatch
ax3.axhline(0, color='#64748b', lw=1.0, ls=':')
ax3.axhline(-3, color='#dc2626', lw=1.0, ls=':')
ax3.semilogx(bd[:, 0], bd[:, 1], color='#1d4ed8', lw=2.5, label=r'完整三阶 $|T_3(j\omega)|$（高频 $-60\,\mathrm{dB/dec}$）')
ax3.semilogx(bd[:, 0], bd[:, 3], color='#ea580c', lw=2.2, ls='--', label=r'降阶二阶 $|T_2(j\omega)|$（高频 $-40\,\mathrm{dB/dec}$）')
ax3.annotate(r'低中频几乎完全重合；' + '\n' + r'$\omega > 6.5$ 高频迅速拉开斜率差',
             xy=(12.0, -34.0), xytext=(0.15, -52.0), fontsize=8.8, color='#1e3a8a', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
ax3.set_xlim(0.1, 100)
ax3.set_ylim(-85, 8)
ax3.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
ax3.set_ylabel(r'闭环对数幅频 $20\lg|T|\ (\mathrm{dB})$', fontsize=10.5)
ax3.set_title(r'(c) 频域对照组：低中频吻合 vs 高频斜率分离', fontsize=11.0, fontweight='bold', pad=10)
ax3.grid(True, which='both', ls='--', alpha=0.35)
ax3.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.5, frameon=True)

o81 = 'course-content/authoring/lessons/3-8/media/processed/3-8-fig-01-rlocus-window-validation'
fig1.savefig(o81 + '.png', dpi=300)
fig1.savefig(o81 + '.pdf')
plt.close(fig1)

# ==================== FIG 3-8-2 (1x3 switches A, B, C) ====================
fig2, (bx1, bx2, bx3) = plt.subplots(1, 3, figsize=(16.8, 6.6))
fig2.subplots_adjust(left=0.048, right=0.985, top=0.89, bottom=0.27, wspace=0.22)
t = sw[:, 0]

# Switch A: LHP zero vs RHP zero
bx1.axhline(1.0, color='#64748b', lw=1.0, ls=':')
bx1.axhline(0.0, color='#475569', lw=0.9)
bx1.plot(t, sw[:, 1], color='#475569', lw=2.0, ls='--', label=r'原完整模型 $T_3$ ($\sigma\%=15.81\%$)')
bx1.plot(t, sw[:, 3], color='#dc2626', lw=2.4, label=r'左半零点 $1+s/0.8$ ($\sigma\%=62.24\%$)')
bx1.plot(t, sw[:, 4], color='#0284c7', lw=2.4, label=r'右半零点 $1-s/1.5$ (逆响应 $-0.2505$)')
bx1.annotate(r'超调暴涨至 $62.24\%$', xy=(1.35, 1.622), xytext=(2.8, 1.48), fontsize=8.8, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx1.annotate(r'初始逆响应 $-0.251$', xy=(0.35, -0.2505), xytext=(2.3, -0.24), fontsize=8.8, color='#0369a1', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#0284c7', lw=1.2))
bx1.set_xlim(0, 7.5)
bx1.set_ylim(-0.36, 1.75)
bx1.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx1.set_ylabel(r'单位阶跃输出 $y(t)$', fontsize=10.5)
bx1.set_title(r'(a) 开关 A：同主导极点注入未对消零点', fontsize=11.0, fontweight='bold', pad=10)
bx1.grid(True, ls='--', alpha=0.35)
bx1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.4, frameon=True)

# Switch B: non-ideal dipole T_B(s) = T3 * (1+s/z)/(1+s)
bx2.axhline(1.0, color='#64748b', lw=1.0, ls=':')
bx2.plot(t, sw[:, 1], color='#059669', lw=2.3, label=r'$z=1.0$ 精确对消 ($\sigma\%=15.81\%$)')
bx2.plot(t, sw[:, 5], color='#d97706', lw=2.2, ls='--', label=r'$z=0.9$ 微偏 ($\sigma\%=19.50\%$)')
bx2.plot(t, sw[:, 6], color='#dc2626', lw=2.4, label=r'$z=0.8$ 破线 ($\sigma\%=24.52\% > 20\%$)')
bx2.annotate(r'稳态终值同为 $1.000$，' + '\n' + r'残余却悄然把超调推破 $20\%$！',
             xy=(2.2, 1.245), xytext=(2.8, 0.52), fontsize=8.8, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx2.set_xlim(0, 7.5)
bx2.set_ylim(0, 1.35)
bx2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx2.set_ylabel(r'单位阶跃输出 $y(t)$', fontsize=10.5)
bx2.set_title(r'(b) 开关 B：非理想偶极子残余 ($T_B(s)$ 稳态一致假象)', fontsize=11.0, fontweight='bold', pad=10)
bx2.grid(True, ls='--', alpha=0.35)
bx2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.4, frameon=True)

# Switch C: scale separation ratio r=6, 5, 2.2 on T_r(s)
bx3.axhline(1.0, color='#64748b', lw=1.0, ls=':')
bx3.plot(t, sw[:, 2], color='#475569', lw=1.9, ls=':', label=r'降阶二阶参考 $T_2$ ($\sigma\%=16.30\%, t_p=2.42\,\mathrm{s}$)')
bx3.plot(t, sw[:, 7], color='#059669', lw=2.2, label=r'$r=6$ ($-4.50$：$\sigma\%=15.25\%, t_p=2.68\,\mathrm{s}$)')
bx3.plot(t, sw[:, 8], color='#d97706', lw=2.2, ls='--', label=r'$r=5$ ($-3.75$：$\sigma\%=14.77\%, t_p=2.73\,\mathrm{s}$)')
bx3.plot(t, sw[:, 9], color='#dc2626', lw=2.4, label=r'$r=2.2$ ($-1.65$：$\sigma\%=9.28\%, t_p=3.20\,\mathrm{s}$)')
bx3.annotate(r'随实部比收窄，渐进迟滞、' + '\n' + r'峰移并偏离 $T_2$（无突变悬崖）',
             xy=(3.197, 1.093), xytext=(2.8, 0.50), fontsize=8.7, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx3.set_xlim(0, 7.5)
bx3.set_ylim(0, 1.25)
bx3.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx3.set_ylabel(r'单位阶跃输出 $y(t)$', fontsize=10.5)
bx3.set_title(r'(c) 开关 C：第三极点实部比 $r$ 渐变效应 ($T_r(s)$)', fontsize=11.0, fontweight='bold', pad=10)
bx3.grid(True, ls='--', alpha=0.35)
bx3.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.3, frameon=True)

o82 = 'course-content/authoring/lessons/3-8/media/processed/3-8-fig-02-three-counterexample-switches'
fig2.savefig(o82 + '.png', dpi=300)
fig2.savefig(o82 + '.pdf')
plt.close(fig2)
print('Generated 3-8 figures OK')
