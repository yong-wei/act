import os
import subprocess
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/ext-6-1/media/published'
OUT_PROC = 'course-content/authoring/lessons/ext-6-1/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

fig, axes = plt.subplots(1, 2, figsize=(13.2, 4.8), dpi=300)

# (a) Nyquist Kalman Disk vs LQG H=3 Breach vs LTR H=30
ax = axes[0]
w_k = np.logspace(-2, 3, 2500)
s_k = 1j * w_k
L_lqr = 3.0 / (s_k - 1.0)
L_lqg = 9.0 / ((s_k - 1.0) * (s_k + 5.0))
L_h30 = 90.0 / ((s_k - 1.0) * (s_k + 32.0))
theta = np.linspace(0, 2 * np.pi, 400)

ax.plot(-1 + np.cos(theta), np.sin(theta), color='#475569', lw=1.4, ls='--', label='LQR 单位禁区圆 ($r=1, M_s=1$)')
ax.fill(-1 + np.cos(theta), np.sin(theta), color='#94A3B8', alpha=0.14)
ax.plot(L_lqr.real, L_lqr.imag, color='#059669', lw=2.2, label='全状态 LQR ($\\gamma=70.53^\\circ$)')
ax.plot(L_lqg.real, L_lqg.imag, color='#DC2626', lw=2.0, label='观测器 LQG $H=3$ ($M_s=1.512$, 破缺)')
ax.plot(L_h30.real, L_h30.imag, color='#2563EB', lw=1.7, ls='-.', label='高增益恢复 $H=30$ ($M_s=1.078$)')
ax.scatter([-1.0, -1.0 / 0.52], [0.0, 0.0], color=['#DC2626', '#7C3AED'], s=[36, 42], zorder=6)
ax.annotate('$(-1, j0)$', xy=(-1.0, 0.0), xytext=(-1.12, 0.28), fontsize=8.2, color='#991B1B')
ax.annotate('摄动 $k=0.52$ 临界点 $-1/k=-1.923$\n(LQG 未包围该点，极点 $+0.0785$ 失稳)', xy=(-1.923, 0.0), xytext=(-3.12, -1.25),
            arrowprops=dict(arrowstyle='->', color='#7C3AED', lw=1.0), fontsize=7.8, color='#5B21B6',
            bbox=dict(boxstyle='round,pad=0.20', fc='white', ec='#DDD6FE', alpha=0.94))
ax.axhline(0, color='#64748B', lw=0.7)
ax.axvline(0, color='#64748B', lw=0.7)
ax.set_xlim(-3.2, 0.45)
ax.set_ylim(-1.65, 1.55)
ax.set_aspect('equal')
ax.set_xlabel('实部 $\\mathrm{Re}\\,L(j\\omega)$')
ax.set_ylabel('虚部 $\\mathrm{Im}\\,L(j\\omega)$')
ax.set_title('(a) 卡尔曼单位圆盘禁区与 LQG 观测器裕度破缺')
ax.grid(True, ls='--', alpha=0.35)
ax.legend(loc='upper left', fontsize=7.3, framealpha=0.94)

# (b) High-frequency measurement noise amplification |CS(jw)| under H=3 vs H=30
ax = axes[1]
w_n = np.logspace(-1, 3, 1200)
s_n = 1j * w_n
C_lqg = 9.0 / (s_n + 5.0)
C_ltr = 90.0 / (s_n + 32.0)
P_n = 1.0 / (s_n - 1.0)
CS_lqg = C_lqg / (1.0 + P_n * C_lqg)
CS_ltr = C_ltr / (1.0 + P_n * C_ltr)

ax.loglog(w_n, np.abs(CS_lqg), color='#DC2626', lw=2.0, label='观测器 LQG $H=3$ ($|CS(j100)|=0.0900$)')
ax.loglog(w_n, np.abs(CS_ltr), color='#2563EB', lw=2.1, ls='-.', label='高增益恢复 $H=30$ ($|CS(j100)|=0.8643$)')
ax.scatter([100.0, 100.0], [0.0900, 0.8643], color=['#DC2626', '#2563EB'], s=38, zorder=5)
ax.annotate('高频噪声放大近 $10$ 倍\n($0.0900 \\to 0.8643$)', xy=(100.0, 0.8643), xytext=(6.0, 0.14),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=1.0), fontsize=8.0, color='#1E40AF')
ax.set_xlim(0.1, 1000)
ax.set_ylim(0.008, 6.0)
ax.grid(True, which='both', ls='--', alpha=0.32)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('控制灵敏度幅值 $|C(j\\omega)S(j\\omega)|$')
ax.set_title('(b) LTR 提高观测器增益的高频噪声代价')
ax.legend(loc='lower left', fontsize=7.6, framealpha=0.94)

fig.tight_layout()
stem = 'ext-6-1-fig-04-kalman-disk-and-lqg-ltr'
png_tmp = os.path.join(OUT_PUB, f'{stem}.png')
fig.savefig(png_tmp, dpi=300, bbox_inches='tight')
for d in (OUT_PUB, OUT_PROC):
    fig.savefig(os.path.join(d, f'{stem}.pdf'), bbox_inches='tight')
    subprocess.run(['cwebp', '-q', '92', png_tmp, '-o', os.path.join(d, f'{stem}.webp')],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
plt.close(fig)
print('Saved ext-6-1-fig-04 (WebP + PDF) successfully!')
