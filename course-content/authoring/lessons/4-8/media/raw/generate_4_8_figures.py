import os, csv, math
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/4-8/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-8/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

# Load authentic Car Lab 80-frame excerpt
t_rel, ang_raw, res_bias = [], [], []
with open('course-content/authoring/lessons/4-8/media/raw/carlab_4_8_telemetry.csv', encoding='utf-8') as f:
    for row in csv.DictReader(f):
        t_rel.append(float(row['t_rel_s']))
        ang_raw.append(float(row['angle_deg']))
        res_bias.append(float(row['residual_vs_bias_deg']))
t_rel = np.array(t_rel)
ang_raw = np.array(ang_raw)
res_bias = np.array(res_bias)
rmse_bias = float(np.sqrt(np.mean(res_bias**2)))

def sim_delay_ic(kp, kd, tau_d, gain_scale=1.0, use_filter=True, T_end=2.5, dt=0.0005):
    N = 10.0
    kp_e, kd_e = gain_scale * kp, gain_scale * kd
    Tf = kd_e / (kp_e * N)
    n_steps = int(round(T_end / dt)) + 1
    d_steps = int(round(tau_d / dt))
    th, thd, xd = 5.0, 0.0, 0.0
    u_hist = [0.0] * (d_steps + n_steps + 5)
    t_arr = np.linspace(0, T_end, n_steps)
    th_arr = np.zeros(n_steps)
    for k in range(n_steps):
        th_arr[k] = th
        if use_filter:
            dxd = (th - xd) / Tf
            u_cmd = -(kp_e * th + kd_e * dxd)
        else:
            dxd = 0.0
            u_cmd = -(kp_e * th + kd_e * thd)
        u_hist[k + d_steps] = u_cmd
        u_act = u_hist[k]
        th_mid = th + 0.5 * dt * thd
        thd_mid = thd + 0.5 * dt * (th + u_act)
        if use_filter:
            xd += dt * dxd
        th += dt * thd_mid
        thd += dt * (th_mid + u_act)
    return t_arr, th_arr

# ============================================================
# Fig 1: (a) Real 80-frame telemetry vs bias, (b) Teaching decomposition, (c) Ship validation drift Bode
# ============================================================
fig, axes = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

ax = axes[0]
ax.plot(t_rel, ang_raw, color='#2563EB', lw=1.6, marker='.', ms=3.5, label=f'实测倾角 ($[-11.82^\\circ, +8.32^\\circ]$)')
ax.plot(t_rel, res_bias, color='#059669', lw=1.3, ls='--', alpha=0.85, label=f'相对偏置残差 ($\\mathrm{{RMSE}}={rmse_bias:.4f}^\\circ$)')
ax.axhline(-2.012, color='#DC2626', ls=':', lw=1.4, label='平台后台直立基准 ($-2.012^\\circ$)')
ax.set_xlim(0, t_rel[-1])
ax.set_ylim(-19.2, 12.0)
ax.grid(True, alpha=0.25)
ax.set_xlabel('相对运行时间 $t_{\\mathrm{rel}}$ (s)')
ax.set_ylabel('倾角与残差 (deg)')
ax.set_title('(a) 实车 80 帧蓝牙遥测与相对偏置残差')
ax.legend(loc='lower left', fontsize=6.4, framealpha=0.93)

ax = axes[1]
t1, y_id = sim_delay_ic(10.0, 3*math.sqrt(2), 0.0, 1.0, False, 2.5)
t1, y_d30 = sim_delay_ic(10.0, 3*math.sqrt(2), 0.030, 1.0, True, 2.5)
t1, y_lowv = sim_delay_ic(10.0, 3*math.sqrt(2), 0.030, 0.85, True, 2.5)
ax.plot(t1, y_id, color='#2563EB', lw=2.0, label='理想名义 PD ($\\tau_{\\max}=0.240$ s, 下冲 $4.32\\%$)')
ax.plot(t1, y_d30, color='#D97706', lw=1.8, ls='--', label='加 $N=10$ + $30$ ms 延时 ($\\gamma=46.18^\\circ$)')
ax.plot(t1, y_lowv, color='#DC2626', lw=1.6, ls='-.', label='再叠加 $-15\\%$ 增益跌落 ($\\gamma=45.58^\\circ$)')
ax.axhline(0, color='#94A3B8', lw=0.8, ls=':')
ax.text(1.45, 2.75, '教学线性剥离模型说明：\n外加恒载偏置 $d_u$ 时\n$-15\\%$ 增益使静差\n由 $1/9$ 放大 $+20\\%$ 至 $1/7.5$',
        ha='center', fontsize=7.0, color='#1E3A8A',
        bbox=dict(boxstyle='round,pad=0.35', facecolor='#EFF6FF', edgecolor='#93C5FD'))
ax.set_xlim(0, 2.5)
ax.set_ylim(-1.9, 5.2)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('扰动恢复角 $\\theta(t)$ (deg)')
ax.set_title('(b) Car Lab 教学机理因素剥离对照')
ax.legend(loc='upper right', fontsize=6.2, framealpha=0.93)

ax = axes[2]
w_s = np.logspace(-1.2, 1.3, 600)
ss = 1j * w_s
Ca = (5 * np.sqrt(5) / 8.0) * (4.0 * ss + 1.0) / (ss + 1.0)
L_cr_nom = Ca * 0.4 / (ss * (4.0 * ss + 1.0))
L_cr_drf = Ca * 0.4 / (ss * (5.2 * ss + 1.0))
Cd = 1.8 * (1.5 * ss + 1.0) / (0.25 * ss + 1.0)
L_ds_nom = Cd * 1.2 / (ss * (1.5 * ss + 1.0) * (0.2 * ss + 1.0))
L_ds_drf = L_ds_nom / (0.15 * ss + 1.0)

for L_v, col, ls, lbl in [
    (L_cr_nom, '#93C5FD', '--', '邮轮名义 $T=4.0$ ($\\gamma=63.4^\\circ$)'),
    (L_cr_drf, '#2563EB', '-', '邮轮漂移 $T=5.2$ ($\\gamma=61.1^\\circ, \\sigma\\%=9.2\\%$)'),
    (L_ds_nom, '#FCD34D', '--', '驱逐舰名义 ($\\gamma=45.1^\\circ, K_g=12.4$ dB)'),
    (L_ds_drf, '#DC2626', '-', '驱逐舰舵机 $\\tau_s=0.15$ ($\\gamma=31.1^\\circ, K_g=6.5$ dB)'),
]:
    ph = np.degrees(np.unwrap(np.angle(L_v)))
    while ph[0] > -45:
        ph -= 360.0
    ax.semilogx(w_s, ph, color=col, ls=ls, lw=1.8, label=lbl)
ax.axhline(-180, color='#475569', ls=':', lw=1.0)
ax.axhline(-135, color='#059669', ls=':', lw=0.9, label='$\\gamma=45^\\circ$ 相角基线 ($-135^\\circ$)')
ax.set_ylim(-240, -85)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('开环相角 $\\angle L(j\\omega)$ (deg)')
ax.set_title('(c) 船舶模型间验证偏差相频裕度退化')
ax.legend(loc='lower left', fontsize=6.1, framealpha=0.93)

fig.tight_layout()
fig.savefig(f'{OUT_PUB}/4-8-fig-01-carlab-sim2real-residuals.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-8-fig-01-carlab-sim2real-residuals.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PUB}/4-8-fig-01-carlab-sim2real-residuals.pdf', bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-8-fig-01-carlab-sim2real-residuals.pdf', bbox_inches='tight')
plt.close(fig)

# ============================================================
# Fig 2: (a) AI Delay Margin Collapse, (b) tau_d=85ms Divergence vs Baseline Convergence, (c) Residual Summary
# ============================================================
fig2, axes2 = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

ax = axes2[0]
w_d = np.logspace(-0.2, 1.5, 700)
sd = 1j * w_d
def car_ol_phase(kp, kd, tau_d):
    tf = kd / (kp * 10.0)
    L = (kp + kd * sd / (tf * sd + 1.0)) * np.exp(-tau_d * sd) / (sd**2 - 1.0)
    ph = np.degrees(np.unwrap(np.angle(L)))
    while ph[0] > -90:
        ph -= 360.0
    return ph

ax.semilogx(w_d, car_ol_phase(10.0, 3*math.sqrt(2), 0.0), color='#93C5FD', ls='--', lw=1.6, label='安全基线 $(10,4.24)$ 无延时 ($\\tau_{\\max}=0.198$ s)')
ax.semilogx(w_d, car_ol_phase(10.0, 3*math.sqrt(2), 0.085), color='#2563EB', lw=2.0, label='安全基线 $+\\tau_d=0.085$ s ($\\gamma>30^\\circ$, 稳定)')
ax.semilogx(w_d, car_ol_phase(45.0, 12.0, 0.0), color='#FCA5A5', ls='--', lw=1.6, label='AI 激进 $(45,12)$ 无延时 ($\\tau_{\\max}=0.0764$ s)')
ax.semilogx(w_d, car_ol_phase(45.0, 12.0, 0.085), color='#DC2626', lw=2.0, label='AI 激进 $+\\tau_d=0.085$ s (穿越处相角跌破 $-180^\\circ$)')
ax.axhline(-180.0, color='#475569', ls=':', lw=1.1)
ax.scatter([4.800, 12.843], [car_ol_phase(10.0, 3*math.sqrt(2), 0.085)[np.argmin(abs(w_d-4.800))],
                             car_ol_phase(45.0, 12.0, 0.085)[np.argmin(abs(w_d-12.843))]],
           color=['#2563EB', '#DC2626'], s=42, zorder=6)
ax.set_ylim(-240, -90)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('含延时开环相角 (deg)')
ax.set_title('(a) AI 高增益方案延时容限坍塌 ($2.59\\times$)')
ax.legend(loc='lower left', fontsize=6.1, framealpha=0.93)

ax = axes2[1]
t2, y_b85 = sim_delay_ic(10.0, 3*math.sqrt(2), 0.085, 1.0, True, 2.5)
t2, y_ai30 = sim_delay_ic(45.0, 12.0, 0.030, 1.0, True, 2.5)
t2, y_ai85 = sim_delay_ic(45.0, 12.0, 0.085, 1.0, True, 2.5)
ax.plot(t2, y_b85, color='#2563EB', lw=2.1, label='退让安全基线 $(10,4.24)+85$ ms 延时 (收敛)')
ax.plot(t2, y_ai30, color='#059669', ls='--', lw=1.6, label='AI $(45,12)+30$ ms ($\\gamma=34.2^\\circ$, 尚收敛)')
ax.plot(t2, y_ai85, color='#DC2626', lw=1.9, label='AI $(45,12)+85$ ms 延时 (越界发散 $>24^\\circ$)')
ax.axhline(0, color='#94A3B8', lw=0.8, ls=':')
ax.set_xlim(0, 2.5)
ax.set_ylim(-27.0, 26.0)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('初倾角 $5^\\circ$ 恢复 $\\theta(t)$ (deg)')
ax.set_title('(b) 同场 $85$ ms 延时下 AI 方案发散 vs 基线收敛')
ax.legend(loc='upper left', fontsize=6.3, framealpha=0.93)

ax = axes2[2]
bars = ['实车相对偏置\n80帧 RMSE', '教学 $30$ ms 延时\n恢复偏差峰值', 'AI $(45,12)$\n容限缩水倍数', '驱逐舰 $\\tau_s=0.15$\n裕度跌落']
vals = [rmse_bias, float(np.max(np.abs(y_d30 - y_id))), 0.1979/0.0764, 45.0669 - 31.1038]
cols = ['#059669', '#D97706', '#DC2626', '#2563EB']
# Normalize or plot clean annotated comparison bars in native units via dual text callouts
x_b = np.arange(len(bars))
# Actually avoid mixing heterogeneous units on one axis! Plot pure dimensionless retention/amplification ratios (%) or phase-margin drop!
pm_labels = ['Car Lab 基线\n(无延时)', 'Car Lab 基线\n+$30$ ms', 'Car Lab 基线\n+$85$ ms', 'AI $(45,12)$\n+$30$ ms', 'AI $(45,12)$\n+$85$ ms', '驱逐舰\n+$0.15$ s']
pm_vals = [54.4325, 46.1823, 54.4325 - np.degrees(4.799723*0.085), 34.1540, 56.2292 - np.degrees(12.8426*0.085), 31.1038]
pm_cols = ['#2563EB', '#3B82F6', '#D97706', '#F59E0B', '#DC2626', '#7C3AED']
xb = np.arange(len(pm_labels))
b_rects = ax.bar(xb, pm_vals, color=pm_cols, width=0.58)
ax.axhline(45.0, color='#059669', ls='--', lw=1.2, label='安全相角裕度推荐门槛 $45^\\circ$')
ax.axhline(0.0, color='#DC2626', ls='-', lw=1.1, label='零裕度失稳界 ($0^\\circ$)')
for r, v in zip(b_rects, pm_vals):
    ax.text(r.get_x() + r.get_width()/2, v + (1.8 if v >= 0 else -4.2), f'{v:.2f}°',
            ha='center', va='bottom' if v >= 0 else 'top', fontsize=7.0, fontweight='bold')
ax.set_xticks(xb)
ax.set_xticklabels(pm_labels, fontsize=6.4)
ax.set_ylim(-14.0, 66.0)
ax.grid(True, axis='y', alpha=0.25)
ax.set_ylabel('有效相角裕度 $\\gamma_{\\mathrm{eff}}$ (deg)')
ax.set_title('(c) 同口径有效相角裕度退化与失稳判定')
ax.legend(loc='upper right', fontsize=6.3, framealpha=0.93)

fig2.tight_layout()
fig2.savefig(f'{OUT_PUB}/4-8-fig-02-ai-counterexample-diagnosis.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-8-fig-02-ai-counterexample-diagnosis.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PUB}/4-8-fig-02-ai-counterexample-diagnosis.pdf', bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-8-fig-02-ai-counterexample-diagnosis.pdf', bbox_inches='tight')
plt.close(fig2)
print("Saved 4-8 figures cleanly! Baseline 85ms pm_eff=", f"{pm_vals[2]:.2f} deg, AI 85ms pm_eff=", f"{pm_vals[4]:.2f} deg")
