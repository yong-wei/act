import os
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'

HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, 'data')
OUT = os.path.normpath(os.path.join(HERE, '..', 'processed'))
os.makedirs(OUT, exist_ok=True)

bn = np.loadtxt(f'{D}/bode_nominal.csv', delimiter=',')
be = np.loadtxt(f'{D}/bode_elastic.csv', delimiter=',')
se = np.loadtxt(f'{D}/step_elastic.csv', delimiter=',')
cs = np.loadtxt(f'{D}/co2_corners_step.csv', delimiter=',')
cf = np.loadtxt(f'{D}/co2_corners_freq.csv', delimiter=',')
cp = np.loadtxt(f'{D}/co2_path.csv', delimiter=',')

w = bn[:, 0]

# ==================== FIG 3-10-1 ====================
fig1, (ax1, ax2, ax3) = plt.subplots(1, 3, figsize=(16.8, 6.7))
fig1.subplots_adjust(left=0.048, right=0.985, top=0.89, bottom=0.28, wspace=0.22)

# (a) Closed-loop |Phi(jw)| vs 2nd-order approx, marking M(0), Mr, wr, wb, command/noise bands
ax1.axvspan(0.03, 0.7, color='#dbeafe', alpha=0.45, label=r'有用控制指令主频窗 ($\omega < \omega_b$)')
ax1.axvspan(6.0, 60.0, color='#fee2e2', alpha=0.45, label=r'传感器高频噪声区 ($\omega \gg \omega_b$)')
ax1.semilogx(w, 20*np.log10(bn[:, 3]), color='#1d4ed8', lw=2.5, label=r'标称三阶 $\Phi_0(j\omega)$ ($M_r=1.140,\;\omega_b=1.866$)')
ax1.semilogx(w, 20*np.log10(bn[:, 5]), color='#059669', lw=2.0, ls='--', label=r'匹配二阶 $\Phi_2(j\omega)$ ($\zeta=0.5,\;\omega_n=1.5$)')
ax1.axhline(0.0, color='#64748b', lw=1.0, ls=':')
ax1.axhline(-3.01, color='#94a3b8', lw=1.1, ls='--')
ax1.scatter([1.0398, 1.8661], [20*np.log10(1.1399), -3.01], color=['#dc2626', '#1d4ed8'], s=50, zorder=6)
ax1.annotate(r'$M_r=1.140$ ($+1.14\,\mathrm{dB}$)' + '\n' + r'$\omega_r=1.040\,\mathrm{rad/s}$',
             xy=(1.0398, 1.14), xytext=(0.07, 2.7), fontsize=8.4, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
ax1.annotate(r'$-3\,\mathrm{dB}$ 带宽 $\omega_b=1.866\,\mathrm{rad/s}$',
             xy=(1.8661, -3.01), xytext=(0.12, -13.0), fontsize=8.4, color='#1e40af', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
ax1.set_xlim(0.04, 40.0)
ax1.set_ylim(-26.0, 5.5)
ax1.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
ax1.set_ylabel(r'闭环幅频 $20\lg|\Phi(j\omega)|\ (\mathrm{dB})$', fontsize=10.5)
ax1.set_title(r'(a) 闭环频域指标 $M(0), M_r, \omega_b$ 与信号频谱窗口', fontsize=10.8, fontweight='bold', pad=10)
ax1.grid(True, which='both', ls='--', alpha=0.32)
ax1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.2, frameon=True)

# (b) Open-loop L0(s) Three Bands (Low / Mid / High)
ax2.axvspan(0.03, 0.35, color='#ecfdf5', alpha=0.65)
ax2.axvspan(0.35, 3.0, color='#fef3c7', alpha=0.48)
ax2.axvspan(3.0, 40.0, color='#fee2e2', alpha=0.42)
ax2.axhline(0.0, color='#475569', lw=1.1, ls='--')
ax2.semilogx(w, bn[:, 1], color='#0f172a', lw=2.5, label=r'开环幅频 $| L_0(j\omega)|$ ($\omega_c=1.060,\;\gamma=52.05^\circ$)')
ax2.scatter([1.0603], [0.0], color='#dc2626', s=55, zorder=6)
ax2.text(0.11, 27, '低频段\n(稳态精度/抗扰)', ha='center', fontsize=8.6, color='#047857', fontweight='bold')
ax2.text(1.05, 26, '中频段\n(目标 $-20\\,\\mathrm{dB/dec}$ 渐近)', ha='center', fontsize=8.4, color='#b45309', fontweight='bold')
ax2.text(12.0, 27, '高频段\n(快速滚降抑噪)', ha='center', fontsize=8.6, color='#b91c1c', fontweight='bold')
ax2.annotate(r'$\omega_c=1.060,\;\gamma=52.05^\circ$' + '\n' + r'(局部斜率 $-24.99\,\mathrm{dB/dec}$；转折 $2,\;6$)',
             xy=(1.0603, 0.0), xytext=(0.12, -26.0), fontsize=8.3, color='#dc2626', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
ax2.set_xlim(0.04, 40.0)
ax2.set_ylim(-55.0, 40.0)
ax2.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
ax2.set_ylabel(r'开环对数幅频 $L(\omega)\ (\mathrm{dB})$', fontsize=10.5)
ax2.set_title(r'(b) 开环 $L_0(s)$ Bode 图低/中/高频三频段塑造', fontsize=10.8, fontweight='bold', pad=10)
ax2.grid(True, which='both', ls='--', alpha=0.32)
ax2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.2, frameon=True)

# (c) |S(jw)| and |T(jw)| separation + |S|+|T| >= 1 waterbed
ax3.axhline(1.0, color='#64748b', lw=1.0, ls=':')
ax3.semilogx(w, bn[:, 4], color='#dc2626', lw=2.4, label=r'$| S_0(j\omega)| = | 1/(1+L_0)|$ (误差/扰动通道)')
ax3.semilogx(w, bn[:, 3], color='#1d4ed8', lw=2.4, ls='--', label=r'$| T_0(j\omega)| = | L_0/(1+L_0)|$ (跟踪/噪声通道)')
ax3.semilogx(w, bn[:, 3] + bn[:, 4], color='#7c3aed', lw=1.8, ls=':', label=r'模值之和 $| S_0| + | T_0|$ (在 $\omega_c$ 处高达 $2.28$！)')
idx_wc = int(np.argmin(np.abs(w - 1.0603)))
ax3.scatter([w[idx_wc]], [bn[idx_wc, 3] + bn[idx_wc, 4]], color='#7c3aed', s=50, zorder=6)
ax3.annotate(r'复恒等式 $S+T\equiv 1$' + '\n' + r'不代表 $| S|+| T|=1$!',
             xy=(w[idx_wc], bn[idx_wc, 3]+bn[idx_wc, 4]), xytext=(2.6, 2.05), fontsize=8.4, color='#6d28d9', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#7c3aed', lw=1.2))
ax3.set_xlim(0.04, 40.0)
ax3.set_ylim(0.0, 2.55)
ax3.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
ax3.set_ylabel(r'灵敏度函数幅值 $| S|,\;| T|$', fontsize=10.5)
ax3.set_title(r'(c) 灵敏度 $S(j\omega)/T(j\omega)$ 频段分离与水床效应', fontsize=10.8, fontweight='bold', pad=10)
ax3.grid(True, which='both', ls='--', alpha=0.32)
ax3.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.2, frameon=True)

o1 = os.path.join(OUT, '3-10-fig-01-closed-loop-specs-and-three-bands')
fig1.savefig(o1 + '.png', dpi=300)
fig1.savefig(o1 + '.pdf')
plt.close(fig1)

# ==================== FIG 3-10-2 ====================
fig2, (bx1, bx2, bx3) = plt.subplots(1, 3, figsize=(16.8, 6.7))
fig2.subplots_adjust(left=0.048, right=0.985, top=0.89, bottom=0.28, wspace=0.22)

# (a) Elastic mode Gf(s)=16/(s^2+0.8s+16) open-loop Bode K*=14.625 vs K*=36 (and inset step)
bx1.axhline(0.0, color='#475569', lw=1.0, ls='--')
bx1.axvline(4.0, color='#dc2626', lw=1.0, ls=':')
bx1.semilogx(w, be[:, 1], color='#059669', lw=2.3, label=r'标称 $K^*=14.625$ ($\omega_{c,5}=1.131$, $| L_f(j4)|=-4.93\,\mathrm{dB}$)')
bx1.semilogx(w, be[:, 3], color='#dc2626', lw=2.3, label=r'高带宽 $K^*=36$ ($| L_f(j4)|=+2.89\,\mathrm{dB}$ 失稳！)')
bx1.scatter([4.0, 4.0], [-4.9302, 2.8939], color=['#059669', '#dc2626'], s=50, zorder=6)
bx1.annotate(r'五阶临界 $K^*_{\mathrm{crit}}=33.26$ ($\omega=2.65$)' + '\n' + r'$K^*=36$ 风险突出 ($|L_f(j4)|=+2.89\,\mathrm{dB}$)',
             xy=(4.0, 2.89), xytext=(0.62, 16.5), fontsize=8.3, color='#b91c1c', fontweight='bold',
             bbox=dict(boxstyle='round,pad=0.20', fc='white', ec='#fecaca', alpha=0.95),
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
# Small step inset in bottom-left empty region
bx_ins = bx1.inset_axes([0.09, 0.07, 0.46, 0.39])
bx_ins.plot(se[:, 0], se[:, 1], color='#059669', lw=1.5, label=r'标称 $14.625$')
bx_ins.plot(se[:, 0], se[:, 2], color='#64748b', lw=1.3, ls='--', label=r'去模态 $36$')
bx_ins.plot(se[:, 0], se[:, 3], color='#dc2626', lw=1.4, label=r'含模态 $36$')
bx_ins.set_xlim(0, 7.0); bx_ins.set_ylim(-1.45, 3.85)
bx_ins.legend(loc='upper left', fontsize=5.8, frameon=True, framealpha=0.88, ncol=1, handlelength=1.4)
bx_ins.set_title('时域：去模态稳 vs 含模态发散', fontsize=7.6, bbox=dict(boxstyle='round,pad=0.15', fc='white', ec='none', alpha=0.9))
bx_ins.tick_params(labelsize=6.8); bx_ins.grid(True, ls='--', alpha=0.3)

bx1.set_xlim(0.1, 20.0); bx1.set_ylim(-48.0, 32.0)
bx1.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
bx1.set_ylabel(r'含弹性模态开环幅频 $L_f(\omega)\ (\mathrm{dB})$', fontsize=10.5)
bx1.set_title(r'(a) 带宽与弹性模态 ($\omega_f=4\,\mathrm{rad/s}$) 权衡反例', fontsize=10.8, fontweight='bold', pad=10)
bx1.grid(True, which='both', ls='--', alpha=0.32)
bx1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.2, frameon=True)

# (b) CO2 Corners Step Responses
t_c = cs[:, 0]
bx2.axhspan(0.95, 1.05, color='#dcfce7', alpha=0.45)
bx2.axhline(1.20, color='#ef4444', lw=1.1, ls=':', label=r'超调门槛 $\sigma\% \leq 20\%$ ($y=1.20$)')
bx2.plot(t_c, cs[:, 1], color='#0f172a', lw=2.5, label=r'标称 $(1.0,1.0)$: $\sigma\%=15.81\%,\;t_s=3.68\,\mathrm{s}$')
bx2.plot(t_c, cs[:, 2], color='#059669', lw=1.9, ls='--', label=r'$(0.8,0.8)$: $\sigma\%=6.49\%,\;\gamma=61.48^\circ$')
bx2.plot(t_c, cs[:, 3], color='#0284c7', lw=1.9, ls='-.', label=r'$(0.8,1.2)$: $\sigma\%=13.14\%,\;t_s=4.43\,\mathrm{s}$')
bx2.plot(t_c, cs[:, 4], color='#d97706', lw=1.9, ls=':', label=r'$(1.2,0.8)$: $\sigma\%=16.99\%,\;t_s=3.08\,\mathrm{s}$')
bx2.plot(t_c, cs[:, 5], color='#dc2626', lw=2.4, label=r'$(1.2,1.2)$: $\sigma\%=24.86\%,\;t_s=5.21\,\mathrm{s},\;\gamma=43.78^\circ$')
bx2.set_xlim(0, 7.0); bx2.set_ylim(0, 1.33)
bx2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
bx2.set_ylabel(r'单位阶跃输出 $y(t)$', fontsize=10.5)
bx2.set_title(r'(b) CO2 参数摄动 $g,q\in[0.8,1.2]$ 四角点阶跃包络', fontsize=10.8, fontweight='bold', pad=10)
bx2.grid(True, ls='--', alpha=0.35)
bx2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.0, frameon=True)

# (c) Failure order along g=q=1+delta (normalized to threshold=1.0 -> first crossing >1 or <1)
d_pct = cp[:, 0]
os_norm = cp[:, 1] / 20.0
ts_norm = cp[:, 2] / 4.5
mr_norm = (cp[:, 3] - 1.0) / 0.30
pm_loss = (52.0466 - cp[:, 4]) / (52.0466 - 45.0)
bx3.axhline(1.0, color='#0f172a', lw=1.4, ls='--', label='验收门槛阈值红线 ($1.00$ 对应各指标红线)')
bx3.plot(d_pct, os_norm, color='#dc2626', lw=2.5, label=r'超调 $\sigma\%/20\%$ ($\delta\approx+9.06\%$ 首破！)')
bx3.plot(d_pct, ts_norm, color='#d97706', lw=2.2, ls='--', label=r'调节时间 $t_s/4.5\,\mathrm{s}$ ($\delta\approx+13.56\%$ 越界跳变)')
bx3.plot(d_pct, mr_norm, color='#1d4ed8', lw=2.1, ls='-.', label=r'谐振峰 $(M_r-1)/0.30$ ($\delta\approx+15.95\%$)')
bx3.plot(d_pct, pm_loss, color='#059669', lw=2.1, ls=':', label=r'相角裕度退化 $(\gamma_0-\gamma)/(\gamma_0-45^\circ)$ ($\delta\approx+16.83\%$)')
bx3.scatter([9.0611, 13.5602, 15.9479, 16.8295], [1.0, 1.0, 1.0, 1.0], color=['#dc2626', '#d97706', '#1d4ed8', '#059669'], s=48, zorder=7)
bx3.annotate(r'超调 $\sigma\%$ 在 $\delta=+9.06\%$' + '\n最先失格（裕度尚余 $>48^\circ$）',
             xy=(9.0611, 1.0), xytext=(1.2, 1.15), fontsize=8.4, color='#b91c1c', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
bx3.set_xlim(0.0, 20.0); bx3.set_ylim(0.0, 1.38)
bx3.set_xlabel(r'同向摄动幅度 $\delta\ (\%),\ g=q=1+\delta$', fontsize=10.5)
bx3.set_ylabel(r'相对验收门槛归一化越界比', fontsize=10.5)
bx3.set_title(r'(c) 同向摄动路径指标越界时序对比（CO2 轻量问）', fontsize=10.8, fontweight='bold', pad=10)
bx3.grid(True, ls='--', alpha=0.35)
bx3.legend(loc='upper center', bbox_to_anchor=(0.5, -0.17), ncol=1, fontsize=8.0, frameon=True)

o2 = os.path.join(OUT, '3-10-fig-02-three-domain-and-co2-perturbation')
fig2.savefig(o2 + '.png', dpi=300)
fig2.savefig(o2 + '.pdf')
plt.close(fig2)
print('Generated 3-10 figures OK')
