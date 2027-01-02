import os
import csv
import subprocess
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.gridspec import GridSpec

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/4-5/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-5/media/processed'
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


# Analytical frequency-domain PID params on P3 = 1/[s(s+1)(0.5s+1)]
P3_j2 = 1.0 / (2j * (1 + 2j) * (1 + 1j))
C_j2 = np.exp(-1j * np.radians(130)) / P3_j2
Kp3 = float(np.real(C_j2))
im3 = float(np.imag(C_j2))
Kd3 = float((im3 / 2.0 + np.sqrt((im3 / 2.0) ** 2 + Kp3 ** 2 / 4.0)) / 2.0)
Ki3 = float(Kp3 ** 2 / (4.0 * Kd3))
Tf3 = Kd3 / (Kp3 * 10.0)
P3_num = np.array([1.0])
P3_den = np.array([0.5, 1.5, 1.0, 0.0])

# ============================================================
# Fig 1: Practical PID Three Protections + Classical Tuning Comparison
# (a) Noise filter N=10 vs N=40 & Derivative-on-y u(t)
# (b) Actuator amplitude limit |u|<=1.2: Integral accumulation vs clamping preview
# (c) Z-N1 (P1), Z-N2 (P2) & Frequency-domain Filtered PID (P3) step comparison
# ============================================================
fig1, axes1 = plt.subplots(1, 3, figsize=(16.0, 4.8), dpi=300)

# (a) Incomplete derivative & Derivative-on-y u(t)
ax = axes1[0]
t_u = np.linspace(0, 1.8, 600)
C_err_num = np.array([Kp3 * Tf3 + Kd3, Kp3 + Ki3 * Tf3, Ki3])
C_err_den = np.array([Tf3, 1.0, 0.0])
den_cl = np.polyadd(np.convolve(C_err_den, P3_den), np.convolve(C_err_num, P3_num))
_, u_err10 = signal.step(signal.lti(np.convolve(C_err_num, P3_den), den_cl), T=t_u)

num_u_dy = np.convolve(np.convolve([Kp3, Ki3], [Tf3, 1.0]), P3_den)
_, u_dy = signal.step(signal.lti(num_u_dy, den_cl), T=t_u)
pk_dy = float(np.max(u_dy))

Tf40 = Kd3 / (Kp3 * 40.0)
C40_num = np.array([Kp3 * Tf40 + Kd3, Kp3 + Ki3 * Tf40, Ki3])
C40_den = np.array([Tf40, 1.0, 0.0])
den_cl40 = np.polyadd(np.convolve(C40_den, P3_den), np.convolve(C40_num, P3_num))
_, u_err40 = signal.step(signal.lti(np.convolve(C40_num, P3_den), den_cl40), T=t_u)

ax.plot(t_u, u_err40, color='#94A3B8', lw=1.4, ls=':', label=f'高截止 $N=40$ 误差微分 ($u(0^+)={Kp3*41:.1f}$)')
ax.plot(t_u, u_err10, color='#DC2626', lw=1.8, ls='--', label=f'不完全微分 $N=10$ 误差微分 ($u(0^+)={Kp3*11:.2f}$)')
ax.plot(t_u, u_dy, color='#059669', lw=2.2, label=f'微分先行 ($u(0^+)={Kp3:.2f}$, 峰值 ${pk_dy:.2f}$)')
ax.annotate('误差微分阶跃冲激\n($N=10$ 压低近 $4$ 倍)', xy=(0.03, Kp3 * 11), xytext=(0.38, 42.0),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.6, color='#991B1B')
ax.annotate('微分先行消除设定跳变尖峰', xy=(0.10, pk_dy), xytext=(0.45, 16.0),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.6, color='#065F46')
ax.axhline(0, color='#94A3B8', lw=0.8)
ax.set_xlim(-0.03, 1.8)
ax.set_ylim(-4, 102)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('控制器输出 $u(t)$')
ax.set_title('(a) 防护一与二：不完全微分与微分先行')
ax.legend(loc='upper right', fontsize=6.8, framealpha=0.93)

# (b) Actuator amplitude limit |u|<=0.8: Integral accumulation vs clamping
ax = axes1[1]
dt_m = 0.002
t_aw = np.arange(0.0, 14.0001, dt_m)
Ap3, Bp3, Cp3, _ = signal.tf2ss(P3_num, P3_den)

def sim_limited(use_clamping):
    xp = np.zeros(Ap3.shape[0])
    int_e = 0.0
    xf = 0.0
    u_lim = 0.8
    ys = np.zeros(len(t_aw))
    us = np.zeros(len(t_aw))
    for k in range(len(t_aw)):
        y_now = float((Cp3 @ xp)[0])
        ys[k] = y_now
        e_now = 1.0 - y_now
        u_raw = Kp3 * e_now + Ki3 * int_e - (Kd3 / Tf3) * (y_now - xf)
        u_act = max(-u_lim, min(u_lim, u_raw))
        us[k] = u_act
        b_vec = Bp3[:, 0] * u_act
        k1 = Ap3 @ xp + b_vec
        k2 = Ap3 @ (xp + 0.5 * dt_m * k1) + b_vec
        k3 = Ap3 @ (xp + 0.5 * dt_m * k2) + b_vec
        k4 = Ap3 @ (xp + dt_m * k3) + b_vec
        xp = xp + (dt_m / 6.0) * (k1 + 2 * k2 + 2 * k3 + k4)
        if not use_clamping or not (abs(u_raw) > u_lim and (e_now * u_raw > 0)):
            int_e += dt_m * e_now
        xf += dt_m * (y_now - xf) / Tf3
    return ys, us

y_nolim = signal.step(signal.lti(np.convolve([Kp3, Ki3], np.convolve([Tf3, 1.0], P3_num)), den_cl), T=t_aw)[1]
y_wind, _ = sim_limited(False)
y_clamp, _ = sim_limited(True)
os_wind = (np.max(y_wind) - 1.0) * 100.0
os_clamp = (np.max(y_clamp) - 1.0) * 100.0

ax.plot(t_aw, y_nolim, color='#94A3B8', lw=1.4, ls=':', label='无限幅参考响应 ($\\sigma\\%=18.1\\%$)')
ax.plot(t_aw, y_wind, color='#DC2626', lw=1.9, ls='--', label=f'幅值受限无停积防护 ($\\sigma\\%={os_wind:.1f}\\%$)')
ax.plot(t_aw, y_clamp, color='#2563EB', lw=2.1, label=f'遇限停积前导对照 ($\\sigma\\%={os_clamp:.1f}\\%$)')
ax.axhline(1.0, color='#64748B', lw=0.8, ls=':')
ax.annotate('积分持续累积导致\n解除限幅后恢复迟缓与大过冲', xy=(t_aw[np.argmax(y_wind)], np.max(y_wind)),
            xytext=(4.8, 1.30), arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9),
            fontsize=7.4, color='#991B1B')
ax.set_xlim(0, 14.0)
ax.set_ylim(-0.04, 1.55)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('单位阶跃输出 $y(t)$')
ax.set_title('(b) 防护三：执行器幅值受限 ($|u|\\leq 0.8$) 积分累积警示')
ax.legend(loc='lower right', fontsize=6.8, framealpha=0.93)

# (c) Z-N1 S-curve + Z-N1 / Z-N2 / FreqPID closed-loop step comparison
ax = axes1[2]
t_s = np.linspace(0, 14.0, 2000)
P1_den = np.convolve([2.0, 1.0], np.convolve([1.0, 1.0], [0.5, 1.0]))
_, y_ol = signal.step(signal.lti([1.0], P1_den), T=t_s)
dy_ol = np.gradient(y_ol, t_s)
idx_inf = int(np.argmax(dy_ol))
t_inf, y_inf, Rmax = float(t_s[idx_inf]), float(y_ol[idx_inf]), float(dy_ol[idx_inf])
tau_zn, T_zn = t_inf - y_inf / Rmax, 1.0 / Rmax

Kp1, Ti1, Td1 = 1.2 * T_zn / tau_zn, 2.0 * tau_zn, 0.5 * tau_zn
Tf1 = Td1 / 10.0
C1_num = [Kp1 * (Tf1 + Td1), Kp1 * (1.0 + Tf1 / Ti1), Kp1 / Ti1]
C1_den = [Tf1, 1.0, 0.0]
_, y_zn1 = signal.step(signal.lti(C1_num, np.polyadd(np.convolve(C1_den, P1_den), C1_num)), T=t_s)

P2_den = np.array([1.0, 3.0, 3.0, 1.0])
Ku2, Tu2 = 8.0, 2.0 * np.pi / np.sqrt(3.0)
Kp2, Ti2, Td2 = 0.6 * Ku2, 0.5 * Tu2, 0.125 * Tu2
Tf2 = Td2 / 10.0
C2_num = [Kp2 * (Tf2 + Td2), Kp2 * (1.0 + Tf2 / Ti2), Kp2 / Ti2]
C2_den = [Tf2, 1.0, 0.0]
_, y_zn2 = signal.step(signal.lti(C2_num, np.polyadd(np.convolve(C2_den, P2_den), C2_num)), T=t_s)

_, y_fpid = signal.step(signal.lti(np.convolve([Kp3, Ki3], [Tf3, 1.0]), den_cl), T=t_s)
os_fpid = (np.max(y_fpid) - 1.0) * 100.0

t_tan = np.linspace(tau_zn, tau_zn + T_zn, 80)
ax.plot(t_s, y_ol, color='#64748B', lw=1.6, label='$P_1$ 开环 S 形曲线')
ax.plot(t_tan, Rmax * (t_tan - tau_zn), color='#F59E0B', lw=1.5, ls='--', label='切线 ($\\tau=0.778, T=4.309$)')
ax.plot(t_s, y_zn1, color='#DC2626', lw=1.7, label=f'Z-N1 PID ($P_1$, $\\sigma\\%={(np.max(y_zn1)-1)*100:.1f}\\%$)')
ax.plot(t_s, y_zn2, color='#9333EA', lw=1.5, ls='-.', label=f'Z-N2 PID ($P_2$, $\\sigma\\%={(np.max(y_zn2)-1)*100:.1f}\\%$)')
ax.plot(t_s, y_fpid, color='#059669', lw=2.1, label=f'频域微分先行 PID ($P_3$, $\\sigma\\%={os_fpid:.1f}\\%$)')
ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.set_xlim(0, 14.0)
ax.set_ylim(-0.04, 1.68)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('单位阶跃输出 $y(t)$')
ax.set_title('(c) Z-N 经验整定 vs 频域解析滤波 PID 对比')
ax.legend(loc='lower right', fontsize=6.5, framealpha=0.93)

fig1.tight_layout()
save_webp_and_pdf(fig1, '4-5-fig-01-practical-pid-and-tuning')

# ============================================================
# Fig 2: Continuous Mismatch Chain on Same Practical PID + Model Deviation vs Car Lab Sim2Real Residual
# (a) Open-loop Bode phase & margin erosion (Nominal -> Drift -> +Parasitic Ta -> +Delay tau_d)
# (b) Closed-loop step degradation under the same 4 mismatch stages
# (c) Model Validation Deviation vs Real Car Lab Telemetry Residual (dual-axis)
# ============================================================
fig2 = plt.figure(figsize=(16.0, 5.0), dpi=300)
gs2 = GridSpec(2, 3, height_ratios=[1.0, 1.0], hspace=0.34, wspace=0.28)

w_b = np.logspace(-1.0, 1.5, 6000)
s_b = 1j * w_b
C_jw = Kp3 + Ki3 / s_b + (Kd3 * s_b) / (Tf3 * s_b + 1.0)
P_nom_jw = 1.0 / (s_b * (s_b + 1.0) * (0.5 * s_b + 1.0))
P_drf_jw = 1.3 / (s_b * (1.3 * s_b + 1.0) * (0.5 * s_b + 1.0))
P_par_jw = P_drf_jw / (0.15 * s_b + 1.0)
P_del_jw = P_par_jw * np.exp(-0.15 * s_b)

ax_bm = fig2.add_subplot(gs2[0, 0])
ax_bp = fig2.add_subplot(gs2[1, 0], sharex=ax_bm)

def calc_pm_ms(L_jw):
    mags = np.abs(L_jw)
    ph = np.degrees(np.unwrap(np.angle(L_jw)))
    while ph[0] > -45:
        ph -= 360.0
    # Linear interpolation around exact |L|=1 crossover for exact phase margin matching Octave
    cross = np.where((mags[:-1] >= 1.0) & (mags[1:] <= 1.0))[0]
    if len(cross) > 0:
        i0 = int(cross[0])
        frac = (mags[i0] - 1.0) / (mags[i0] - mags[i0 + 1])
        ph_wc = ph[i0] + frac * (ph[i0 + 1] - ph[i0])
    else:
        ph_wc = ph[int(np.argmin(np.abs(mags - 1.0)))]
    pm = 180.0 + ph_wc
    ms = float(np.max(np.abs(1.0 / (1.0 + L_jw))))
    return pm, ms, ph

for L_jw, col, ls, name in [
    (C_jw * P_nom_jw, '#2563EB', '-', '名义滤波 $N=10$'),
    (C_jw * P_drf_jw, '#059669', '--', '参数漂移 $+30\\%$'),
    (C_jw * P_par_jw, '#D97706', '-.', '+ 寄生惯性 $T_a=0.15$ s'),
    (C_jw * P_del_jw, '#DC2626', '-', '+ 纯延时 $\\tau_d=0.15$ s'),
]:
    pm_v, ms_v, ph = calc_pm_ms(L_jw)
    lbl = f'{name} ($\\gamma={pm_v:.1f}^\\circ$)' if pm_v < 0 else f'{name} ($\\gamma={pm_v:.1f}^\\circ,\\;M_s={ms_v:.2f}$)'
    ax_bm.semilogx(w_b, 20.0 * np.log10(np.abs(L_jw)), color=col, ls=ls, lw=1.8, label=lbl)
    ax_bp.semilogx(w_b, ph, color=col, ls=ls, lw=1.8)

ax_bm.axhline(0, color='#475569', lw=0.8, ls=':')
ax_bp.axhline(-180, color='#DC2626', lw=1.0, ls='--')
ax_bm.set_ylim(-35, 35)
ax_bp.set_ylim(-250, -90)
ax_bm.grid(True, which='both', alpha=0.25)
ax_bp.grid(True, which='both', alpha=0.25)
ax_bm.set_ylabel('开环幅值 (dB)')
ax_bp.set_ylabel('开环相角 (deg)')
ax_bp.set_xlabel('角频率 $\\omega$ (rad/s)')
ax_bm.set_title('(a) 同一实用 PID 遇漂移与滞后的裕度侵蚀')
ax_bm.legend(loc='upper right', fontsize=6.1, framealpha=0.93)
plt.setp(ax_bm.get_xticklabels(), visible=False)

# (b) Closed-loop step degradation across 4 stages (spans both rows)
ax_b = fig2.add_subplot(gs2[:, 1])
t_m = np.arange(0.0, 10.0001, dt_m)
P_drf_den = np.convolve([1.3, 1.0], np.convolve([0.5, 1.0], [1.0, 0.0]))
den_cl_d1 = np.polyadd(np.convolve(C_err_den, P_drf_den), np.convolve(C_err_num, [1.3]))
_, y_nom_m = signal.step(signal.lti(np.convolve([Kp3, Ki3], [Tf3, 1.0]), den_cl), T=t_m)
_, y_d1_m = signal.step(signal.lti(np.convolve([Kp3, Ki3], np.convolve([Tf3, 1.0], [1.3])), den_cl_d1), T=t_m)

P_par_den = np.convolve(P_drf_den, [0.15, 1.0])
den_cl_d2 = np.polyadd(np.convolve(C_err_den, P_par_den), np.convolve(C_err_num, [1.3]))
_, y_d2_m = signal.step(signal.lti(np.convolve([Kp3, Ki3], np.convolve([Tf3, 1.0], [1.3])), den_cl_d2), T=t_m)

# Stage 3: exact RK4 with exact 75-step delay buffer (tau_d=0.150 s)
Ap_par, Bp_par, Cp_par, _ = signal.tf2ss([1.3], P_par_den)
xp = np.zeros(Ap_par.shape[0])
d_steps = int(round(0.15 / dt_m))
u_buf = np.zeros(d_steps)
int_e = 0.0
xf = 0.0
y_d3_m = np.zeros(len(t_m))
for k in range(len(t_m)):
    y_now = float((Cp_par @ xp)[0])
    y_d3_m[k] = y_now
    e_now = 1.0 - y_now
    u_now = Kp3 * e_now + Ki3 * int_e - (Kd3 / Tf3) * (y_now - xf)
    u_del = u_buf[-1]
    u_buf[1:] = u_buf[:-1]
    u_buf[0] = u_now
    b_vec = Bp_par[:, 0] * u_del
    k1 = Ap_par @ xp + b_vec
    k2 = Ap_par @ (xp + 0.5 * dt_m * k1) + b_vec
    k3 = Ap_par @ (xp + 0.5 * dt_m * k2) + b_vec
    k4 = Ap_par @ (xp + dt_m * k3) + b_vec
    xp = xp + (dt_m / 6.0) * (k1 + 2 * k2 + 2 * k3 + k4)
    int_e += dt_m * e_now
    xf += dt_m * (y_now - xf) / Tf3

ax_b.plot(t_m, y_nom_m, color='#2563EB', lw=2.0, label=f'名义工况 ($\\sigma\\%={(np.max(y_nom_m)-1)*100:.1f}\\%$)')
ax_b.plot(t_m, y_d1_m, color='#059669', lw=1.7, ls='--', label=f'参数漂移 $+30\\%$ ($\\sigma\\%={(np.max(y_d1_m)-1)*100:.1f}\\%$)')
ax_b.plot(t_m, y_d2_m, color='#D97706', lw=1.7, ls='-.', label=f'+ 寄生惯性 $T_a=0.15$ s ($\\sigma\\%={(np.max(y_d2_m)-1)*100:.1f}\\%$)')
ax_b.plot(t_m, y_d3_m, color='#DC2626', lw=1.8, label='+ 纯延时 $\\tau_d=0.15$ s ($\\gamma=-5.4^\\circ$ 发散)')
ax_b.axhline(1.0, color='#64748B', lw=0.8, ls=':')
ax_b.annotate('寄生滞后叠加纯延时\n相角裕度转负致增幅发散', xy=(5.55, 1.69),
              xytext=(0.45, 1.63), arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9),
              fontsize=7.6, color='#991B1B')
ax_b.set_xlim(0, 10.0)
ax_b.set_ylim(-0.05, 1.88)
ax_b.grid(True, alpha=0.25)
ax_b.set_xlabel('时间 $t$ (s)')
ax_b.set_ylabel('闭环阶跃输出 $y(t)$')
ax_b.set_title('(b) 贯穿失配案例的闭环阶跃退化曲线')
ax_b.legend(loc='lower right', fontsize=6.7, framealpha=0.93)

# (c) Dual-axis: Model Validation Deviation (left) vs Real Car Lab Telemetry Residual (right)
ax_c = fig2.add_subplot(gs2[:, 2])
r_model = y_d2_m - y_nom_m
rmse_model = float(np.sqrt(np.mean(r_model[:3001] ** 2)))  # first 6s window matching Car Lab 6.1s
ax_c.plot(t_m[:3001], r_model[:3001], color='#2563EB', lw=2.0,
          label=f'模型验证偏差 $r_y$ (左轴, RMSE={rmse_model:.3f})')
ax_c.axhline(0, color='#94A3B8', lw=0.8, ls=':')
ax_c.set_xlim(0, 6.2)
ax_c.set_ylim(-0.28, 0.36)
ax_c.set_xlabel('时间 $t$ (s)')
ax_c.set_ylabel('模型间验证偏差（无量纲）', color='#1E40AF')
ax_c.tick_params(axis='y', labelcolor='#1E40AF')
ax_c.grid(True, alpha=0.25)

csv_path = 'course-content/authoring/lessons/4-5/media/raw/carlab_telemetry_excerpt.csv'
t_car, r_car = [], []
with open(csv_path, 'r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    for row in reader:
        t_car.append(float(row['t_s']))
        r_car.append(float(row['angle_deg']) - (-2.012))
t_car = np.array(t_car)
r_car = np.array(r_car)
rmse_car = float(np.sqrt(np.mean(r_car ** 2)))

ax_c2 = ax_c.twinx()
ax_c2.plot(t_car, r_car, color='#DC2626', lw=1.6, marker='o', markersize=3.2, ls='--',
           label=f'Car Lab 实测残差 (右轴, RMSE={rmse_car:.2f}°)')
ax_c2.set_ylabel('Car Lab 实测倾角残差 (deg)', color='#991B1B')
ax_c2.tick_params(axis='y', labelcolor='#991B1B')
ax_c2.set_ylim(-6.5, 8.2)
ax_c.set_title('(c) 模型验证偏差 vs Car Lab 实测虚实残差')

h1, l1 = ax_c.get_legend_handles_labels()
h2, l2 = ax_c2.get_legend_handles_labels()
ax_c.legend(h1 + h2, l1 + l2, loc='upper right', fontsize=6.4, framealpha=0.93)

fig2.tight_layout()
save_webp_and_pdf(fig2, '4-5-fig-02-mismatch-and-sim2real-residuals')
print(f'Saved 4-5 figures (WebP + PDF)! rmse_model_6s={rmse_model:.4f}, rmse_car={rmse_car:.4f} deg')
