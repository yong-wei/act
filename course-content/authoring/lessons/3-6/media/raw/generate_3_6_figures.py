import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'

# ================= 3-5 FIG 1 =================
D5 = '/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_5'
st = np.loadtxt(f'{D5}/st_bode.csv', delimiter=',')
cs5 = np.loadtxt(f'{D5}/cruise_steps.csv', delimiter=',')

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.4, 6.6))
fig.subplots_adjust(left=0.06, right=0.97, top=0.90, bottom=0.30, wspace=0.22)

w = st[:, 0]
ax1.loglog(w, st[:, 1], color='#dc2626', lw=2.4, label=r'灵敏度 $|S(j\omega)|=\left|\frac{1}{1+L}\right|$（低频压至 $0.1$）')
ax1.loglog(w, st[:, 2], color='#1d4ed8', lw=2.4, ls='--', label=r'互补灵敏度 $|T(j\omega)|=\left|\frac{L}{1+L}\right|$（高频抑噪滚降）')
ax1.loglog(w, st[:, 3], color='#d97706', lw=2.2, ls='-.', label=r'控制量噪声传递 $|C(j\omega)S(j\omega)|\to 9$（高频仍激励执行器）')
ax1.axhline(1.0, color='#64748b', lw=1.0, ls=':')
ax1.annotate(r'复恒等式 $S+T\equiv 1$' + '\n' + r'（注：$|S|+|T|\neq 1$）', xy=(10.0, 0.67), xytext=(1.2, 0.08),
             fontsize=9.3, color='#0f172a', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#475569', lw=1.2))
ax1.annotate(r'高频 $S\approx 1$ 时 $|CS|\to 9$' + '\n' + r'传感噪声仍强力激励控制量', xy=(150, 8.98), xytext=(10, 2.3),
             fontsize=9.2, color='#b45309', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#d97706', lw=1.2))
ax1.set_xlim(1e-2, 1e3)
ax1.set_ylim(5e-3, 18)
ax1.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
ax1.set_ylabel(r'闭环传函幅值（对数坐标）', fontsize=10.5)
ax1.set_title(r'(a) 标杆 $P=\frac{1}{s+1},\; C=9$ 的 $|S|,\; |T|$ 与控制激励 $|CS|$', fontsize=11.5, fontweight='bold', pad=10)
ax1.grid(True, which='both', ls='--', alpha=0.35)
ax1.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=1, fontsize=8.8, frameon=True)

t = cs5[:, 0]
ax2.axhline(0.0, color='#64748b', lw=0.9)
ax2.plot(t, cs5[:, 5], color='#dc2626', lw=2.3, ls='--', label=r'输入端负载 $-0.2$ 开环增量跌落（$-0.200$）')
ax2.plot(t, cs5[:, 6], color='#059669', lw=2.5, label=r'同负载闭环增量跌落（$-0.020$，精确压缩 $1/(1+K)$ 倍）')
# Inset or dual lines on upper region for -20% plant perturbation
ax2.plot(t, cs5[:, 1], color='#64748b', lw=1.7, ls=':', label=r'开环参考名义 ($1.000$) / $-20\%$ 摄动 ($0.800$)')
ax2.plot(t, cs5[:, 2], color='#94a3b8', lw=1.5, ls=':')
ax2.plot(t, cs5[:, 3], color='#1d4ed8', lw=2.3, label=r'闭环名义稳态 $0.900$')
ax2.plot(t, cs5[:, 4], color='#0284c7', lw=2.1, ls='-.', label=r'闭环 $-20\%$ 摄动稳态 $0.8780$（相对变 $-1/41$）')
ax2.annotate(r'$-20\%$ 有限摄动：精确变 $-2.439\%$' + '\n' + r'（小摄动线性灵敏度近似为 $-2.00\%$）',
             xy=(2.2, 0.878), xytext=(1.4, 0.45), fontsize=9.1, color='#1d4ed8', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
ax2.annotate(r'闭环负载跌落 $-0.02$' + '\n' + r'vs 开环 $-0.20$', xy=(3.6, -0.02), xytext=(2.8, -0.15),
             fontsize=9.1, color='#047857', fontweight='bold',
             arrowprops=dict(arrowstyle='->', color='#059669', lw=1.2))
ax2.set_xlim(0, 5.5)
ax2.set_ylim(-0.26, 1.08)
ax2.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax2.set_ylabel(r'归一化速度/转速响应或增量 $y(t)$', fontsize=10.5)
ax2.set_title(r'(b) 巡航与调速标杆：负载跌落压缩 vs 对象 $-20\%$ 有限摄动', fontsize=11.5, fontweight='bold', pad=10)
ax2.grid(True, ls='--', alpha=0.35)
ax2.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=1, fontsize=8.8, frameon=True)

o51 = 'course-content/authoring/lessons/3-5/media/processed/3-5-fig-01-sensitivity-noise-cruise'
fig.savefig(o51 + '.png', dpi=300)
fig.savefig(o51 + '.pdf')
plt.close(fig)

# ================= 3-5 FIG 2 =================
dc = np.loadtxt(f'{D5}/dist_cascade.csv', delimiter=',')
fig2, (ax_a, ax_b) = plt.subplots(1, 2, figsize=(15.4, 6.5))
fig2.subplots_adjust(left=0.06, right=0.97, top=0.90, bottom=0.24, wspace=0.22)

t2 = dc[:, 0]
ax_a.axhline(0.0, color='#64748b', lw=1.0, ls=':')
ax_a.axhline(-1.0/9.0, color='#dc2626', lw=1.0, ls=':')
ax_a.plot(t2, dc[:, 1], color='#059669', lw=2.5, label=r'积分置扰动上游 $G_1=9/s$：稳态输出误差归 $0$')
ax_a.plot(t2, dc[:, 2], color='#dc2626', lw=2.3, ls='--', label=r'积分仅置下游 $G_2=1/[s(s+1)]$：稳态残差 $-1/9$')
ax_a.annotate('两者极点同为 $s^2+s+9=0$\n仅因积分相对扰动点位置不同而稳态分化！',
              xy=(4.2, -0.111), xytext=(3.6, 0.14), fontsize=9.3, color='#b91c1c', fontweight='bold',
              arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
ax_a.set_xlim(0, 10)
ax_a.set_ylim(-0.34, 0.30)
ax_a.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax_a.set_ylabel(r"阶跃扰动下输出端跟踪误差 $e'_d(t)=-y_d(t)$", fontsize=10.5)
ax_a.set_title('(a) 相同极点下扰动上游 vs 下游积分的稳态效应对比', fontsize=11.5, fontweight='bold', pad=10)
ax_a.grid(True, ls='--', alpha=0.35)
ax_a.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=1, fontsize=9.0, frameon=True)

ax_b.axhline(0.0, color='#64748b', lw=1.0, ls=':')
ax_b.plot(t2, dc[:, 3], color='#ea580c', lw=2.3, ls='--', label=r'单回路无副环（二次扰动峰值 $0.361$）')
ax_b.plot(t2, dc[:, 4], color='#1d4ed8', lw=2.5, label=r'加快速比例副环 $K_i=9$（峰值降至 $0.033$，外环稳界拓宽 $9.2\times$）')
ax_b.annotate('快速内环在扰动传出主对象前\n' + r'先行就地抑制 $90\%+$！', xy=(0.8, 0.033), xytext=(2.8, 0.22),
              fontsize=9.3, color='#1d4ed8', fontweight='bold',
              arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=1.2))
ax_b.set_xlim(0, 8.0)
ax_b.set_ylim(-0.30, 0.40)
ax_b.set_xlabel(r'时间 $t\ (\mathrm{s})$', fontsize=10.5)
ax_b.set_ylabel(r'二次扰动下主输出响应 $y(t)$', fontsize=10.5)
ax_b.set_title('(b) 串级快速副环抑制二次扰动效应（外环稳定域 $0<k<101$）', fontsize=11.5, fontweight='bold', pad=10)
ax_b.grid(True, ls='--', alpha=0.35)
ax_b.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=1, fontsize=9.0, frameon=True)

o52 = 'course-content/authoring/lessons/3-5/media/processed/3-5-fig-02-disturbance-integrator-cascade'
fig2.savefig(o52 + '.png', dpi=300)
fig2.savefig(o52 + '.pdf')
plt.close(fig2)

# ================= 3-6 FIG 1 =================
D6 = '/Users/YW/.gemini/antigravity/brain/937619f1-af9b-4284-b645-7740e8b9a12/scratch/data_3_6'
nb = np.loadtxt(f'{D6}/nyquist_bode.csv', delimiter=',')
w6, re4, im4, re7, im7, red, imd, mag4, ph4 = nb[:,0], nb[:,1], nb[:,2], nb[:,3], nb[:,4], nb[:,5], nb[:,6], nb[:,7], nb[:,8]

fig3, (ax3a, ax3b) = plt.subplots(1, 2, figsize=(15.4, 6.6))
fig3.subplots_adjust(left=0.06, right=0.97, top=0.90, bottom=0.29, wspace=0.22)

# (a) Unit circle & margin geometry + Gamma_s small detour schematic inset
th = np.linspace(0, 2*np.pi, 300)
ax3a.axhline(0, color='#334155', lw=1.0)
ax3a.axvline(0, color='#334155', lw=1.0)
ax3a.plot(np.cos(th), np.sin(th), color='#94a3b8', lw=1.4, ls=':', label=r'单位圆 $|GH|=1$')
# Plot K=4 omega>=0 branch near (-1,j0)
ax3a.plot(re4, im4, color='#1d4ed8', lw=2.5, label=r'标杆 $K=4$（$\omega\geq 0$ 半支）')
ax3a.plot(re4, -im4, color='#93c5fd', lw=1.5, ls='--', label=r'共轭对称负频率半支（$\omega<0$）')
# Mark wc point & gamma arc on K=4
wc_idx = np.argmin(np.abs(np.hypot(re4, im4) - 1.0))
xw, yw = re4[wc_idx], im4[wc_idx]
ax3a.plot([0, xw], [0, yw], color='#059669', lw=1.6)
ang_w = np.arctan2(yw, xw) # around -164.7 deg
ang_arc = np.linspace(-np.pi, ang_w, 60)
ax3a.plot(0.45*np.cos(ang_arc), 0.45*np.sin(ang_arc), color='#059669', lw=2.2)
ax3a.text(-0.62, -0.25, r'$\gamma=15.27^\circ$', fontsize=9.8, color='#047857', fontweight='bold')
ax3a.scatter([-1.0], [0.0], marker='+', s=130, lw=2.6, color='#dc2626', zorder=7, label=r'临界点 $(-1,\; j0)$')
ax3a.scatter([-4.0/7.0], [0.0], marker='s', s=65, color='#ea580c', zorder=6)
ax3a.annotate(r'截距 $-4/7\Rightarrow h=\frac{7}{4}=1.75$', xy=(-4/7, 0), xytext=(-1.25, 0.45),
              fontsize=9.3, color='#c2410c', fontweight='bold',
              arrowprops=dict(arrowstyle='->', color='#ea580c', lw=1.2))
ax3a.annotate(r'$\omega_c=2.35$ 单位圆交点', xy=(xw, yw), xytext=(-1.35, -0.75),
              fontsize=9.3, color='#047857', fontweight='bold',
              arrowprops=dict(arrowstyle='->', color='#059669', lw=1.2))
ax3a.set_xlim(-1.45, 0.65)
ax3a.set_ylim(-1.15, 1.15)
ax3a.set_aspect('equal')
ax3a.set_xlabel(r'实部 $\mathrm{Re}[GH]$', fontsize=10.5)
ax3a.set_ylabel(r'虚部 $\mathrm{Im}[GH]$', fontsize=10.5)
ax3a.set_title(r'(a) $(-1,\; j0)$ 附近双裕度几何标尺（$K=4$ 工作点）', fontsize=11.5, fontweight='bold', pad=10)
ax3a.grid(True, ls='--', alpha=0.35)
ax3a.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=2, fontsize=8.6, frameon=True)

# (b) Benchmark K=4 vs Critical K=7 vs Delay tau_crit + CW 90 deg infinite arc schematic
ax3b.axhline(0, color='#334155', lw=1.0)
ax3b.axvline(0, color='#334155', lw=1.0)
ax3b.plot(re4, im4, color='#1d4ed8', lw=2.4, label=r'$K=4$（$0<K<7$ 稳定，低频渐近实部 $-2.8$）')
ax3b.plot(re7, im7, color='#dc2626', lw=2.2, ls='--', label=r'临界增益 $K=7$（截距恰过 $(-1,\; j0)$）')
ax3b.plot(red, imd, color='#d97706', lw=2.1, ls='-.', label=r'$K=4$ 串入 $\tau_{\mathrm{crit}}\approx 0.1135\,\mathrm{s}$（恰过 $(-1,\; j0)$）')
# Draw infinite-radius CW 90 deg dashed arc schematic from +Re to G(j0+) at radius ~4.8
arc_th = np.linspace(0, -np.pi/2, 80)
R_inf = 3.9
ax3b.plot(R_inf*np.cos(arc_th) - 2.8, R_inf*np.sin(arc_th), color='#475569', lw=1.8, ls=':', label=r'顺时针 $90^\circ$ 无穷大补弧（有限半径示意）')
i_arr = np.argmin(np.abs(w6 - 2.2))
ax3b.annotate('', xy=(re4[i_arr+8], im4[i_arr+8]), xytext=(re4[i_arr], im4[i_arr]), arrowprops=dict(arrowstyle='->', color='#1d4ed8', lw=2.0))
ax3b.text(-1.2, -2.55, r'$\omega$ 递增 $\to$', fontsize=9.0, color='#1d4ed8', fontweight='bold')
ax3b.annotate('', xy=(-2.8, -R_inf), xytext=(-2.4, -R_inf + 0.05),
              arrowprops=dict(arrowstyle='->', color='#475569', lw=1.8))
ax3b.scatter([-1.0], [0.0], marker='+', s=130, lw=2.8, color='#dc2626', zorder=7)
ax3b.text(-2.35, -3.55, r'顺时针补弧 $90^\circ$', fontsize=9.2, color='#334155', fontweight='bold')
ax3b.set_xlim(-5.6, 2.0)
ax3b.set_ylim(-5.2, 1.5)
ax3b.set_xlabel(r'实部 $\mathrm{Re}[GH]$', fontsize=10.5)
ax3b.set_ylabel(r'虚部 $\mathrm{Im}[GH]$', fontsize=10.5)
ax3b.set_title(r'(b) 标杆 $\frac{K}{s(0.5s+1)(0.2s+1)}$ 补弧、临界 $K=7$ 与纯滞后旋转', fontsize=11.5, fontweight='bold', pad=10)
ax3b.grid(True, ls='--', alpha=0.35)
ax3b.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15), ncol=1, fontsize=8.6, frameon=True)

o61 = 'course-content/authoring/lessons/3-6/media/processed/3-6-fig-01-nyquist-contour-and-margins'
fig3.savefig(o61 + '.png', dpi=300)
fig3.savefig(o61 + '.pdf')
plt.close(fig3)

# ================= 3-6 FIG 2 =================
fig4, (ax4a, ax4b) = plt.subplots(2, 1, figsize=(13.8, 7.6), sharex=True)
fig4.subplots_adjust(left=0.08, right=0.96, top=0.93, bottom=0.10, hspace=0.22)

# Unwrap phase cleanly from -90 deg down to -270 deg
ph_unwrapped = np.rad2deg(np.unwrap(np.deg2rad(ph4)))
ax4a.axhline(0.0, color='#334155', lw=1.2, ls='--')
ax4a.fill_between(w6, 0, np.maximum(mag4, 0), color='#dbeafe', alpha=0.55, label=r'$L(\omega)>0\,\mathrm{dB}$ 需判穿越频段')
ax4a.semilogx(w6, mag4, color='#1d4ed8', lw=2.5, label=r'对数幅频 $L(\omega)$（$K=4$）')
ax4a.scatter([2.3479, 3.1623], [0.0, -4.8608], color=['#059669', '#dc2626'], s=70, zorder=6)
ax4a.annotate(r'$\omega_c=2.35\,\mathrm{rad/s}$ ($0\,\mathrm{dB}$)', xy=(2.3479, 0.0), xytext=(3.8, 12.0),
              fontsize=9.5, color='#047857', fontweight='bold',
              arrowprops=dict(arrowstyle='->', color='#059669', lw=1.3))
ax4a.plot([3.1623, 3.1623], [0.0, -4.8608], color='#dc2626', lw=2.4)
ax4a.scatter([3.1623, 3.1623], [0.0, -4.8608], color='#dc2626', marker='_', s=120, lw=2.4, zorder=7)
ax4a.annotate(r'$K_g=4.86\,\mathrm{dB}$ ($h=1.75$)', xy=(3.1623, -2.4), xytext=(5.5, -9.5), fontsize=9.5, color='#b91c1c', fontweight='bold', arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.3))
ax4a.set_ylim(-38, 34)
ax4a.set_ylabel(r'对数幅值 $L(\omega)\ (\mathrm{dB})$', fontsize=10.5)
ax4a.set_title(r'标杆 $G(s)H(s)=\frac{4}{s(0.5s+1)(0.2s+1)}$ 对数频率判据与双裕度（$\gamma<30^\circ,\; K_g<6\,\mathrm{dB}$ 警示）',
               fontsize=11.5, fontweight='bold', pad=10)
ax4a.grid(True, which='both', ls='--', alpha=0.35)
ax4a.legend(loc='upper right', fontsize=9.2, frameon=True)

ax4b.axhline(-180.0, color='#dc2626', lw=1.4, ls='--', label=r'$-180^\circ$ 相位基准线')
ax4b.semilogx(w6, ph_unwrapped, color='#0284c7', lw=2.5, label=r'相频曲线 $\varphi(\omega)$（$L>0$ 段内无 $-180^\circ$ 穿越：$N=0$）')
# Low-freq upward 90 deg dashed line at w_min from -90 deg up to 0 deg (or -180 reference note)
w_patch = w6[0] * 1.18
ax4b.plot([w_patch, w_patch], [ph_unwrapped[0], ph_unwrapped[0] + 90.0], color='#475569', lw=2.4, ls=':', label=r'低频 $\nu=1$ 向上补作 $90^\circ$ 虚直线（顺围线自上向下读）')
ax4b.annotate('', xy=(w_patch, ph_unwrapped[0]), xytext=(w_patch, ph_unwrapped[0]+90.0), arrowprops=dict(arrowstyle='->', color='#475569', lw=1.6))
ax4b.plot([2.3479, 2.3479], [-180.0, -164.73], color='#059669', lw=2.4)
ax4b.scatter([2.3479, 2.3479], [-180.0, -164.73], color='#059669', marker='_', s=120, lw=2.4, zorder=7)
ax4b.annotate(r'$\gamma=15.27^\circ$', xy=(2.3479, -172.0), xytext=(1.05, -132.0), fontsize=9.6, color='#047857', fontweight='bold', arrowprops=dict(arrowstyle='->', color='#059669', lw=1.3))
ax4b.scatter([3.1623], [-180.0], color='#dc2626', s=70, zorder=6)
ax4b.annotate(r'$\omega_g=3.162\,\mathrm{rad/s}$ ($L<0\,\mathrm{dB}$，不计入判稳穿越)', xy=(3.1623, -180.0), xytext=(5.2, -160.0), fontsize=9.2, color='#b91c1c', arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2))
ax4b.set_xlim(w6[0], w6[-1])
ax4b.set_ylim(-275, 10)
ax4b.set_xlabel(r'角频率 $\omega\ (\mathrm{rad/s})$', fontsize=10.5)
ax4b.set_ylabel(r'相角 $\varphi(\omega)\ (^\circ)$', fontsize=10.5)
ax4b.grid(True, which='both', ls='--', alpha=0.35)
ax4b.legend(loc='lower left', fontsize=9.0, frameon=True)

o62 = 'course-content/authoring/lessons/3-6/media/processed/3-6-fig-02-bode-criterion-and-dual-margins'
fig4.savefig(o62 + '.png', dpi=300)
fig4.savefig(o62 + '.pdf')
plt.close(fig4)
print('Generated 3-5 and 3-6 figures OK!')
