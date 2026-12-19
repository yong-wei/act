import os
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/ext-5-3/media/published'
OUT_PROC = 'course-content/authoring/lessons/ext-5-3/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


# ==============================================================================
# Fig 1: Sampling Spectrum Replication, s->z Geometry & ZOH Phase Lag
# ==============================================================================
fig, axes = plt.subplots(1, 3, figsize=(15.4, 4.6))

ax = axes[0]
w_norm = np.linspace(-3.4, 3.4, 1000)  # in multiples of omega_b (assuming omega_b = 1 rad/s, bandlimited w_max = 1.5*w_b)
def tri_spec(w, wc):
    return np.maximum(0.0, 1.0 - np.abs(w - wc) / 1.5)

base = tri_spec(w_norm, 0.0)
alias_ws = tri_spec(w_norm, 2.2) + tri_spec(w_norm, -2.2)  # ws = 2.2 < 2*1.5 = 3.0 -> aliasing!
safe_ws = tri_spec(w_norm, 15.0)  # far outside [-3.4, 3.4], clean!
ax.fill_between(w_norm, 0, base, color='#bfdbfe', alpha=0.65, label=r'基带频谱 ($\omega_{\max}=1.5\,\omega_b$)')
ax.plot(w_norm, base, color='#2563eb', lw=2.0)
ax.plot(w_norm, tri_spec(w_norm, 2.2), color='#dc2626', ls='--', lw=1.7, label=r'欠采样混叠旁瓣 ($\omega_s=2.2\,\omega_b < 2\omega_{\max}$)')
ax.plot(w_norm, tri_spec(w_norm, -2.2), color='#dc2626', ls='--', lw=1.7)
ax.axvline(1.5, color='#16a34a', ls=':', lw=1.3, label=r'基带边界 $\omega_{\max}=1.5\,\omega_b$（临界要求 $\omega_s\geq 3\,\omega_b$）')
ax.annotate(r'工程抗混叠选率' + '\n' + r'$\omega_s \approx 15\sim 30\,\omega_b$' + '\n旁瓣远移、前置低通洁净',
            xy=(2.7, 0.05), xytext=(0.45, 0.72),
            arrowprops=dict(arrowstyle='->', color='#15803d', lw=1.3),
            fontsize=8.0, color='#14532d', bbox=dict(boxstyle='round,pad=0.25', fc='#f0fdf4', ec='#16a34a', lw=0.9))
ax.set_xlabel(r'归一化角频率 $\omega / \omega_b$ （设闭环目标带宽 $\omega_b$ 固定）')
ax.set_ylabel('归一化频谱幅值')
ax.set_title('(a) 采样周期延拓、混叠临界与工程选率')
ax.set_ylim(0, 1.18)
ax.legend(loc='upper left', fontsize=7.2)
ax.grid(alpha=0.25)

ax = axes[1]
th = np.linspace(0, 2 * np.pi, 400)
ax.plot(np.cos(th), np.sin(th), color='#111827', lw=2.0, label=r'单位圆 $|z|=1$ ($\sigma=0$)')
for r_val, lbl in [(0.75, r'等 $\sigma$ 圆 $|z|=0.75$'), (0.50, r'等 $\sigma$ 圆 $|z|=0.50$')]:
    ax.plot(r_val * np.cos(th), r_val * np.sin(th), color='#2563eb', ls='--', lw=1.3, label=lbl)
wT = np.linspace(0, np.pi, 300)
for zt, col in [(0.2, '#dc2626'), (0.5, '#d97706')]:
    r_sp = np.exp(-zt / np.sqrt(1 - zt**2) * wT)
    ax.plot(r_sp * np.cos(wT), r_sp * np.sin(wT), color=col, lw=1.9, label=f'等 $\\zeta={zt}$ 对数螺线')
    ax.plot(r_sp * np.cos(wT), -r_sp * np.sin(wT), color=col, lw=1.9)
ax.set_aspect('equal')
ax.set_xlim(-1.25, 1.25)
ax.set_ylim(-1.18, 1.18)
ax.set_xlabel(r'$\mathrm{Re}(z)$')
ax.set_ylabel(r'$\mathrm{Im}(z)$')
ax.set_title(r'(b) $s\to z$ 映射：等 $\sigma$ 同心圆 vs 等 $\zeta$ 对数螺线')
ax.legend(loc='lower left', fontsize=7.0)
ax.grid(alpha=0.25)

ax = axes[2]
# Benchmark Gp(s) = 4/(s*(s+2)), crossover wc = sqrt(-2 + 2*sqrt(5)) = 1.5723 rad/s -> continuous PM = 51.8 deg
w_b = np.logspace(-1, 1.5, 400)
Gp = 4.0 / (1j * w_b * (1j * w_b + 2.0))
idx_wc = np.argmin(np.abs(np.abs(Gp) - 1.0))
wc_c = w_b[idx_wc]
pm_c = 180.0 + np.rad2deg(np.angle(Gp[idx_wc]))
ax.semilogx(w_b, np.rad2deg(np.unwrap(np.angle(Gp))), color='#2563eb', lw=2.0, label=f'连续对象 ($\\gamma={pm_c:.1f}^\\circ$)')
for Ts, col, ls in [(0.05, '#16a34a', '--'), (0.20, '#d97706', '-.'), (0.50, '#dc2626', '-')]:
    Gz = np.array([(signal.cont2discrete(([4.0], [1.0, 2.0, 0.0]), Ts, method='zoh')[0].flatten() @ (np.exp(1j * w * Ts) ** np.arange(len(signal.cont2discrete(([4.0], [1.0, 2.0, 0.0]), Ts, method='zoh')[0].flatten()) - 1, -1, -1))) for w in []])
    num_d, den_d, _ = signal.cont2discrete(([4.0], [1.0, 2.0, 0.0]), Ts, method='zoh')
    num_d = num_d.flatten()
    mask = w_b <= np.pi / Ts
    z_v = np.exp(1j * w_b[mask] * Ts)
    Hz = np.polyval(num_d, z_v) / np.polyval(den_d, z_v)
    pm_z = 180.0 + np.rad2deg(np.angle(Hz[np.argmin(np.abs(np.abs(Hz) - 1.0))]))
    lag_approx = np.rad2deg(wc_c * Ts / 2.0)
    ph = np.rad2deg(np.unwrap(np.angle(Hz)))
    ax.semilogx(w_b[mask], ph, color=col, ls=ls, lw=1.9, label=f'ZOH $T={Ts:.2f}$ s ($\\gamma={pm_z:.1f}^\\circ$, 扣约 ${lag_approx:.1f}^\\circ$)')
ax.axhline(-180.0, color='#991b1b', ls=':', lw=1.3)
ax.set_ylim(-235, -85)
ax.set_xlabel(r'角频率 $\omega$ (rad/s)')
ax.set_ylabel('开环相角 (deg)')
ax.set_title(r'(c) ZOH 半拍相角滞后 $-\omega T/2$ 扣减裕度')
ax.legend(loc='lower left', fontsize=7.1)
ax.grid(alpha=0.25, which='both')

fig.tight_layout()
save_fig(fig, 'ext-5-3-fig-01-sampling-zmap-and-margin')

# ==============================================================================
# Fig 2: Minimal-Prototype Ripple vs Ripple-Free vs Static Instability & 8-bit Limit Cycle
# Plant: Gp(s) = (0.05s + 1.9)/s^2, T = 1.0 s -> G(x) = x(1 + 0.9x)/(1 - x)^2
# ==============================================================================
def sim_cont_zoh(u_seq, dt_sub=0.02):
    # Exact state space: x1_dot = x2 + 0.05*u, x2_dot = 1.9*u
    x1, x2 = 0.0, 0.0
    t_arr, y_arr = [0.0], [0.0]
    n_sub = int(round(1.0 / dt_sub))
    for k, u in enumerate(u_seq):
        for s in range(n_sub):
            x1_new = x1 + (x2 + 0.05 * u) * dt_sub + 0.5 * 1.9 * u * (dt_sub ** 2)
            x2_new = x2 + 1.9 * u * dt_sub
            x1, x2 = x1_new, x2_new
            t_arr.append(k + (s + 1) * dt_sub)
            y_arr.append(x1)
    return np.array(t_arr), np.array(y_arr)


# (1) Minimal-prototype with ripple: D(z) = (2 - x)/(1 + 0.9x)
N_beat = 8
u_min, y_min_s = [], []
x1, x2, up, ep = 0.0, 0.0, 0.0, 0.0
for k in range(N_beat):
    y_min_s.append(x1)
    e = 1.0 - x1
    u = 2.0 * e - 1.0 * ep - 0.9 * up
    u_min.append(u)
    x1_n = x1 + (x2 + 0.05 * u) * 1.0 + 0.5 * 1.9 * u * 1.0
    x2_n = x2 + 1.9 * u * 1.0
    x1, x2, up, ep = x1_n, x2_n, u, e
t_min, y_min_c = sim_cont_zoh(u_min)

# (2) Internally-stable 3-step ripple-free deadbeat:
# D_rf(x) = (470 - 280*x)/(361 + 252*x), u = [470, -750, 280, 0, ...]/361, no z=1 pole cancellation!
u_rf, y_rf_s = [], []
x1, x2, up, ep = 0.0, 0.0, 0.0, 0.0
for k in range(N_beat):
    y_rf_s.append(x1)
    e = 1.0 - x1
    u = (470.0 * e - 280.0 * ep - 252.0 * up) / 361.0
    u_rf.append(u)
    x1_n = x1 + (x2 + 0.05 * u) * 1.0 + 0.5 * 1.9 * u * 1.0
    x2_n = x2 + 1.9 * u * 1.0
    x1, x2, up, ep = x1_n, x2_n, u, e
t_rf, y_rf_c = sim_cont_zoh(u_rf)

# Verify internal stability of D_rf under plant-input step disturbance d=1:
x1d, x2d, upd, epd = 0.0, 0.0, 0.0, 0.0
y_rf_dist = []
for _ in range(10):
    ed = -x1d
    ud = (470.0 * ed - 280.0 * epd - 252.0 * upd) / 361.0
    u_tot = ud + 1.0
    x1d_n = x1d + (x2d + 0.05 * u_tot) + 0.5 * 1.9 * u_tot
    x2d = x2d + 1.9 * u_tot
    x1d, upd, epd = x1d_n, ud, ed
    y_rf_dist.append(x1d)
assert abs(y_rf_dist[-1] - y_rf_dist[-2]) < 1e-10, f'Expected disturbance rejection, got {y_rf_dist}'

# (3) Naive static ringing replacement: D_rep(z) = (2 - x)/1.9 (UNSTABLE |z|=1.096845!)
u_rep, y_rep_s = [], []
x1, x2, ep = 0.0, 0.0, 0.0
for k in range(N_beat):
    y_rep_s.append(x1)
    e = 1.0 - x1
    u = (2.0 * e - 1.0 * ep) / 1.9
    u_rep.append(u)
    x1_n = x1 + (x2 + 0.05 * u) * 1.0 + 0.5 * 1.9 * u * 1.0
    x2_n = x2 + 1.9 * u * 1.0
    x1, x2, ep = x1_n, x2_n, e
t_rep, y_rep_c = sim_cont_zoh(u_rep)

# (4) Exact integer-scaled 8-bit fixed point (4 frac bits, step 1/16, tie-to-even, 0.9->0.875)
# Scale X1=160*x1, X2=160*x2, U=16*u, E=16*e (all pure Python arbitrary-precision ints, zero float drift!)
def qfx_div_even(num, den):
    q, r = divmod(abs(num), den)
    if 2 * r > den or (2 * r == den and (q % 2 == 1)):
        q += 1
    iv = -q if num < 0 else q
    return max(-128, min(127, iv))

X1, X2, Up, Ep = 0, 0, 0, 0
y_fx_s, u_fx_s = [], []
seen_states = {}
first_cycle_k = None
for k in range(28):
    st_key = (X1, X2, Up, Ep)
    if st_key in seen_states and first_cycle_k is None:
        first_cycle_k = (seen_states[st_key], k, k - seen_states[st_key])
    seen_states[st_key] = k
    y_fx_s.append(X1 / 160.0)
    Yq = qfx_div_even(X1, 10)
    E = max(-128, min(127, 16 - Yq))
    U = max(-128, min(127, 2 * E - Ep - qfx_div_even(7 * Up, 8)))
    u_fx_s.append(U / 16.0)
    X1, X2, Up, Ep = X1 + X2 + 10 * U, X2 + 19 * U, U, E

print(f'ext-5-3 verify: y_min(2.5)={y_min_c[np.argmin(np.abs(t_min-2.5))]:.6f}, u_min[:4]={np.round(u_min[:4],3)}, u_rf[:4]={np.round(u_rf[:4],4)}, dist_ss={y_rf_dist[-1]:.4f}')
print(f'ext-5-3 exact integer fixed-pt cycle enter->repeat={first_cycle_k}, k=18..21 y={y_fx_s[18:22]}, u={u_fx_s[18:22]}')

fig, axes = plt.subplots(1, 3, figsize=(15.4, 4.6))

ax = axes[0]
ax.plot(t_min, y_min_c, color='#dc2626', lw=2.0, label='有纹波最少拍连续波形 $y(t)$')
ax.scatter(np.arange(N_beat), y_min_s, color='#dc2626', s=42, zorder=5, label=r'有纹波采样点 ($k\geq 2$ 为 $1$)')
ax.plot(t_rf, y_rf_c, color='#16a34a', lw=2.0, label=r'内稳无纹波 3 拍 ($k\geq 3$ 恒为 $1$)')
ax.scatter(np.arange(N_beat), y_rf_s, color='#16a34a', marker='s', s=36, zorder=5)
idx_25 = np.argmin(np.abs(t_min - 2.5))
ax.scatter([2.5], [y_min_c[idx_25]], color='#991b1b', marker='X', s=75, zorder=6)
ax.annotate(f'采样间深坑\n$y(2.5)={y_min_c[idx_25]:.4f}$', xy=(2.5, y_min_c[idx_25]), xytext=(3.1, -0.32),
            arrowprops=dict(arrowstyle='->', color='#991b1b', lw=1.2), fontsize=8.0, color='#991b1b', fontweight='bold')
ax.axhline(1.0, color='#64748b', ls=':', lw=1.0)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('连续输出 $y(t)$')
ax.set_title('(a) 采样点零误差 vs 采样间隐藏波纹')
ax.set_ylim(-0.55, 2.85)
ax.legend(loc='upper right', fontsize=7.2)
ax.grid(alpha=0.25)

ax = axes[1]
ks = np.arange(N_beat)
ax.step(ks, u_min, where='post', color='#d97706', ls='--', lw=1.9, label='有纹波 $D(z)$ 振铃控制量 $u(k)$')
ax.step(ks, u_rf, where='post', color='#16a34a', lw=2.1, label='无纹波 $D_{rf}(z)$ 有限拍归零')
ax.step(ks, u_rep, where='post', color='#dc2626', lw=2.0, label='静态消振替换 $D_{rep}(z)$ ($|z|=1.097$ 失稳)')
ax.set_ylim(-5.6, 7.4)
ax.set_xlabel('采样拍 $k$ ($T=1$ s)')
ax.set_ylabel('保持器控制量 $u(k)$')
ax.set_title('(b) 振铃极点 $(-0.9)$ 消去 vs 静态替换失稳反例')
ax.legend(loc='upper left', fontsize=7.1)
ax.grid(alpha=0.25)

ax = axes[2]
kf = np.arange(14, 28)
ax.plot(kf, y_fx_s[14:], 'o-', color='#2563eb', lw=1.9, markersize=5, label='8-bit 定点输出 $y(k)$')
ax2 = ax.twinx()
ax2.step(kf, u_fx_s[14:], where='post', color='#dc2626', ls='--', lw=1.6, label='定点控制量 $u(k)$ ($\\pm 0.125$)')
ax.text(14.5, 1.0132, r'周期-2 量化极限环 ($k\geq 18$):' + '\n' + r'$[y,u]=[1.01250,-0.125]\leftrightarrow[1.00625,+0.125]$',
        fontsize=7.6, color='#1e3a8a', bbox=dict(boxstyle='round,pad=0.25', fc='#eff6ff', ec='#2563eb', lw=0.8))
ax.set_xlabel('采样拍 $k$')
ax.set_ylabel('输出 $y(k)$', color='#2563eb')
ax2.set_ylabel('定点控制量 $u(k)$', color='#dc2626')
ax.set_ylim(1.003, 1.0165)
ax2.set_ylim(-0.22, 0.25)
ax.set_title('(c) 8-bit 定点量化（$1/16$ 步长）数字极限环')
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, 'ext-5-3-fig-02-deadbeat-ripple-and-ringing')

# ==============================================================================
# Fig 3: Ship Fin Stabilizer (KP-283) & HDD Precision Track Following (KP-284)
# ==============================================================================
# (a) Ship roll fin stabilizer: G_roll(s) = 0.32 / (s^2 + 0.18*s + 0.49), encounter wave peak ~0.68-0.86 rad/s
Ts_f = 0.1
N_f = 300  # 30 s
t_f = np.arange(N_f + 1) * Ts_f
w1, w2 = 0.68, 0.86
d_wave = 2.6 * np.sin(w1 * t_f) + 1.4 * np.sin(w2 * t_f + 0.7) + 0.45 * np.sin(1.45 * t_f + 1.9)

# Helper: exact rational bilinear conversion via polynomial substitution P(s_num/s_den)
def poly_bilinear(b_in, a_in, s_num, s_den):
    """Substitute x = s_num(v)/s_den(v) into sum b_k x^(deg-k) / sum a_k x^(deg-k)."""
    n_b, n_a = len(b_in) - 1, len(a_in) - 1
    deg = max(n_b, n_a)
    b_pad = np.pad(b_in, (deg - n_b, 0))
    a_pad = np.pad(a_in, (deg - n_a, 0))
    def expand(coeffs):
        res = np.array([0.0])
        for k, c in enumerate(coeffs):
            term = np.array([c], dtype=float)
            for _ in range(deg - k):
                term = np.convolve(term, s_num)
            for _ in range(k):
                term = np.convolve(term, s_den)
            if len(res) < len(term):
                res = np.pad(res, (len(term) - len(res), 0))
            elif len(term) < len(res):
                term = np.pad(term, (len(res) - len(term), 0))
            res = res + term
        return res
    num_out, den_out = expand(b_pad), expand(a_pad)
    lead = den_out[0]
    return num_out / lead, den_out / lead

# Continuous roll plant P(s) = 0.32/(s^2 + 0.18s + 0.49) -> exact ZOH G_fin(z)
bf_z, af_z, _ = signal.cont2discrete(([0.32], [1.0, 0.18, 0.49]), Ts_f, method='zoh')
bf_z = bf_z.flatten()
# Transform G_fin(z) -> G_fin(w') using z = (1 + Ts/2 * w') / (1 - Ts/2 * w')
hT = Ts_f / 2.0
bf_w, af_w = poly_bilinear(bf_z, af_z, np.array([hT, 1.0]), np.array([-hT, 1.0]))
zeros_gw = np.roots(bf_w)
print(f'Fin G(w\') RHP/LHP zeros: {np.round(zeros_gw, 3)} (ZOH non-minimum phase zero at 2/Ts={2/Ts_f:.1f})')

# Path 1: True w'-domain direct design: lead + encounter PI C_w(w') = Kp*(w'+z_d)/(w'+p_d) * (w'+z_i)/w'
Cw_num = 24.0 * np.convolve([1.0, 0.90], [1.0, 0.35])
Cw_den = np.convolve([1.0, 14.0], [1.0, 0.0])
# Inverse transform C_w(w') -> C_z_wp(z) via w' = (2/Ts)*(z-1)/(z+1)
Cwp_z_b, Cwp_z_a = poly_bilinear(Cw_num, Cw_den, (2.0 / Ts_f) * np.array([1.0, -1.0]), np.array([1.0, 1.0]))

# Path 2: Continuous lead-PI Cc(s) mapped by Prewarped Tustin at crossover wc = 2.6 rad/s
wc_warp = 2.6
k_warp = wc_warp / np.tan(wc_warp * Ts_f / 2.0)
Cc_num = 23.0 * np.convolve([1.0, 0.85], [1.0, 0.35])
Cc_den = np.convolve([1.0, 14.0], [1.0, 0.0])
Ctus_z_b, Ctus_z_a = poly_bilinear(Cc_num, Cc_den, k_warp * np.array([1.0, -1.0]), np.array([1.0, 1.0]))

def discrete_margins(Cz_b, Cz_a, Gz_b, Gz_a, Ts):
    w_grid = np.logspace(-2, np.log10(np.pi / Ts * 0.99), 2000)
    z_grid = np.exp(1j * w_grid * Ts)
    L_val = (np.polyval(Cz_b, z_grid) / np.polyval(Cz_a, z_grid)) * (np.polyval(Gz_b, z_grid) / np.polyval(Gz_a, z_grid))
    idx_gc = int(np.argmin(np.abs(np.abs(L_val) - 1.0)))
    wc = float(w_grid[idx_gc])
    pm = float(180.0 + np.rad2deg(np.angle(L_val[idx_gc])))
    ph = np.unwrap(np.angle(L_val))
    idx_pc = int(np.argmin(np.abs(ph + np.pi)))
    gm_db = float(-20.0 * np.log10(max(abs(L_val[idx_pc]), 1e-12)))
    cl_poles = np.roots(np.polyadd(np.convolve(Cz_b, Gz_b), np.convolve(Cz_a, Gz_a)))
    assert np.all(np.abs(cl_poles) < 1.0), f'Unstable discrete poles: {cl_poles}'
    return wc, pm, gm_db, float(np.max(np.abs(cl_poles)))

wc_wp, pm_wp, gm_wp, rmax_wp = discrete_margins(Cwp_z_b, Cwp_z_a, bf_z, af_z, Ts_f)
wc_tu, pm_tu, gm_tu, rmax_tu = discrete_margins(Ctus_z_b, Ctus_z_a, bf_z, af_z, Ts_f)
print(f'Fin w\'-domain: wc={wc_wp:.2f}, PM={pm_wp:.1f} deg, GM={gm_wp:.1f} dB, max|z|={rmax_wp:.4f}')
print(f'Fin Prewarped Tustin: wc={wc_tu:.2f}, PM={pm_tu:.1f} deg, GM={gm_tu:.1f} dB, max|z|={rmax_tu:.4f}')

def sim_fin(mode, b_c=None, a_c=None):
    ph, phd = 0.0, 0.0
    ph_hist, fin_hist, rate_hist = [0.0], [], []
    fin_prev = 0.0
    x_buf = np.zeros(len(b_c)) if b_c is not None else np.zeros(1)
    y_buf = np.zeros(len(a_c)) if a_c is not None else np.zeros(1)
    sub = 5
    dt = Ts_f / sub
    for k in range(N_f):
        e = -ph
        if mode == 'open':
            fin = 0.0
        else:
            x_buf = np.roll(x_buf, 1); x_buf[0] = e
            fin_raw = float(np.dot(b_c, x_buf) - np.dot(a_c[1:], y_buf[:-1]))
            # Fin rate limit +-35 deg/s and deflection limit +-25 deg with anti-windup state clamp
            max_step = 35.0 * Ts_f
            fin_rate_sat = float(np.clip(fin_raw, fin_prev - max_step, fin_prev + max_step))
            fin = float(np.clip(fin_rate_sat, -25.0, 25.0))
            y_buf = np.roll(y_buf, 1); y_buf[0] = fin
        rate_hist.append(abs(fin - fin_prev) / Ts_f)
        fin_prev = fin
        fin_hist.append(fin)
        for _ in range(sub):
            ddph = -0.18 * phd - 0.49 * ph + d_wave[k] + 0.32 * fin
            phd += ddph * dt
            ph += phd * dt
        ph_hist.append(ph)
    return np.array(ph_hist), np.array(fin_hist), np.array(rate_hist)

ph_open, _, _ = sim_fin('open')
ph_wp, u_wp, rt_wp = sim_fin('wp', Cwp_z_b, Cwp_z_a)
ph_tu, u_tu, rt_tu = sim_fin('tustin', Ctus_z_b, Ctus_z_a)
rms_open = float(np.sqrt(np.mean(ph_open**2)))
rms_wp = float(np.sqrt(np.mean(ph_wp**2)))
rms_tu = float(np.sqrt(np.mean(ph_tu**2)))
print(f'Fin RMS: open={rms_open:.2f} deg | w\'={rms_wp:.2f} deg (red {(1-rms_wp/rms_open)*100:.1f}%, max|fin|={np.max(np.abs(u_wp)):.2f} deg, max_rate={np.max(rt_wp):.1f} deg/s) | Tustin={rms_tu:.2f} deg (max_rate={np.max(rt_tu):.1f} deg/s)')

# (b) HDD Track-Following (KP-284): Full 4-state plant [p, v, z, zd], Ts=0.05 ms, resonance wn=10.0 rad/ms
Ts_h = 0.05
N_h = 180  # 9.0 ms
t_h = np.arange(N_h + 1) * Ts_h
wn_r, zt_r, b_res = 10.0, 0.04, -1.25
A_hdd = np.array([
    [0.0, 1.0, 0.0, 0.0],
    [0.0, 0.0, 0.0, 0.0],
    [0.0, 0.0, 0.0, 1.0],
    [0.0, 0.0, -(wn_r**2), -2.0 * zt_r * wn_r],
])
B_hdd = np.array([[0.0], [1.2], [0.0], [b_res]])
C_hdd = np.array([[1.0, 0.0, 1.0, 0.0]])
Phi_h, Gamma_h, C_h, _, _ = signal.cont2discrete((A_hdd, B_hdd, C_hdd, [[0.0]]), Ts_h, method='zoh')

# Full-order discrete observer placing all 4 eigenvalues inside unit disk
L_obs = signal.place_poles(Phi_h.T, C_h.T, np.array([0.40, 0.46, 0.58 + 0.22j, 0.58 - 0.22j])).gain_matrix.T
obs_eigs = np.abs(np.linalg.eigvals(Phi_h - L_obs @ C_h))
# Filtered discrete PD controller C(z) + narrow discrete notch N(z) at w_n*Ts_h = 0.50 rad
kp_h, kd_h, pf_h = 1.6, 1.1, 0.45
cz_b = np.array([kp_h + kd_h / Ts_h, -(kp_h * pf_h + kd_h / Ts_h)])
cz_a = np.array([1.0, -pf_h])
wn_d = wn_r * Ts_h
b_n = np.array([1.0, -2.0 * 0.99 * np.cos(wn_d), 0.99**2])
a_n = np.array([1.0, -2.0 * 0.78 * np.cos(wn_d), 0.78**2])
b_n = b_n * (np.sum(a_n) / np.sum(b_n))

# Combined zero, margin, & closed-loop pole re-check across Notch + Lead + Plant + Observer
ghz_b, ghz_a = signal.ss2tf(Phi_h, Gamma_h, C_h, [[0.0]], input=0)
ghz_b = ghz_b.flatten()
comb_zeros = np.roots(np.convolve(b_n, ghz_b))
cl_no_poles = np.roots(np.polyadd(np.convolve(cz_b, ghz_b), np.convolve(cz_a, ghz_a)))
cl_with_poles = np.roots(np.polyadd(np.convolve(np.convolve(cz_b, b_n), ghz_b), np.convolve(np.convolve(cz_a, a_n), ghz_a)))
wc_hdd, pm_hdd, gm_hdd, rmax_hdd = discrete_margins(np.convolve(cz_b, b_n), np.convolve(cz_a, a_n), ghz_b, ghz_a, Ts_h)
assert np.max(np.abs(cl_no_poles)) > 1.0, 'Expected un-notched loop to destabilize at resonance'
assert rmax_hdd < 1.0 and np.max(obs_eigs) < 1.0
# Augmented plant-input-broken discrete margin check (plant + observer + PD + notch)
Phi_L = Phi_h - L_obs @ C_h
w_aug = np.logspace(-2, np.log10(np.pi / Ts_h * 0.999), 4000)
z_aug = np.exp(1j * w_aug * Ts_h)
L_true = np.zeros_like(z_aug)
for ii, zv in enumerate(z_aug):
    res_o = np.linalg.inv(zv * np.eye(4) - Phi_L)
    Pz_v = (C_h @ np.linalg.inv(zv * np.eye(4) - Phi_h) @ Gamma_h)[0, 0]
    Cz_v = (np.polyval(cz_b, zv) / np.polyval(cz_a, zv)) * (np.polyval(b_n, zv) / np.polyval(a_n, zv))
    H_u = Cz_v * (C_h @ res_o @ Gamma_h)[0, 0]
    H_y = Cz_v * (C_h @ res_o @ L_obs)[0, 0]
    L_true[ii] = (H_y / (1.0 + H_u)) * Pz_v
idx_gc_a = int(np.argmin(np.abs(np.abs(L_true) - 1.0)))
pm_aug = float(180.0 + np.rad2deg(np.angle(L_true[idx_gc_a])))
ph_a = np.unwrap(np.angle(L_true))
idx_pc_a = int(np.argmin(np.abs(ph_a + np.pi)))
gm_aug = float(-20.0 * np.log10(max(abs(L_true[idx_pc_a]), 1e-12)))
print(f'HDD combined zeros |z|: {np.round(np.abs(comb_zeros), 4)} (notch |z|=0.99 forbids naive deadbeat cancellation)')
print(f'HDD poles: no-notch max|z|={np.max(np.abs(cl_no_poles)):.4f} (>1), PD*Notch*P max|z|={rmax_hdd:.4f} (PM={pm_hdd:.2f}°, GM={gm_hdd:.2f}dB) | plant-input-broken full PM={pm_aug:.2f}°, GM={gm_aug:.2f}dB')

def sim_hdd(notch=True, quant_q=0.0):
    x = np.zeros(4)
    xh = np.zeros(4)
    p_hist = [0.0]
    rf = 0.0
    x1_n, x2_n, y1_n, y2_n = 0.0, 0.0, 0.0, 0.0
    e_prev = 0.0
    ur_prev = 0.0
    for _ in range(N_h):
        y_meas = float((C_h @ x)[0])
        if quant_q > 0:
            y_meas = float(np.rint(y_meas / quant_q) * quant_q)
        # 2DOF prefilter + observer-reconstructed output (when notch=True) vs raw sensor (when notch=False)
        rf += (Ts_h / 0.28) * (1.0 - rf)
        e_trk = rf - float((C_h @ xh)[0])
        u_raw = cz_b[0] * e_trk + cz_b[1] * e_prev - cz_a[1] * ur_prev
        e_prev = e_trk
        ur_prev = u_raw
        if notch:
            u_cmd = b_n[0]*u_raw + b_n[1]*x1_n + b_n[2]*x2_n - a_n[1]*y1_n - a_n[2]*y2_n
            x2_n, x1_n = x1_n, u_raw
            y2_n, y1_n = y1_n, u_cmd
        else:
            u_cmd = u_raw
        if quant_q > 0:
            u_cmd = float(np.rint(u_cmd / (quant_q * 10.0)) * (quant_q * 10.0))
        u_cmd = float(np.clip(u_cmd, -24.0, 24.0))
        xh = Phi_h @ xh + Gamma_h.flatten() * u_cmd + L_obs.flatten() * (y_meas - float((C_h @ xh)[0]))
        x = Phi_h @ x + Gamma_h.flatten() * u_cmd
        p_hist.append(float((C_h @ x)[0]))
    return np.array(p_hist)

hdd_no_notch = sim_hdd(notch=False, quant_q=0.0)
hdd_notch = sim_hdd(notch=True, quant_q=0.0)
hdd_quant = sim_hdd(notch=True, quant_q=0.004)
print(f'HDD tail [5,9]ms pp: no_notch={np.ptp(hdd_no_notch[100:]):.4f}, notch={np.ptp(hdd_notch[100:]):.5f}, quant={np.ptp(hdd_quant[100:]):.5f}')

fig, axes = plt.subplots(1, 2, figsize=(14.8, 4.7))

ax = axes[0]
ax.plot(t_f, ph_open, color='#dc2626', ls=':', lw=1.6, label=f'无减摇开环横摇 (RMS={rms_open:.2f}°)')
ax.plot(t_f, ph_wp, color='#2563eb', lw=2.0, label=f"$w'$ 域直接综合 (RMS={rms_wp:.2f}°, $\\gamma={pm_wp:.1f}^\\circ$)")
ax.plot(t_f, ph_tu, color='#16a34a', ls='--', lw=1.7, label=f'预畸变 Tustin 对照 (RMS={rms_tu:.2f}°, $\\gamma={pm_tu:.1f}^\\circ$)')
ax.fill_between(t_f, -2.5, 2.5, color='#dcfce7', alpha=0.35, label='舒适航行横摇容许带')
ax.text(0.5, 13.0, f'遭遇波频 0.68–0.86 rad/s | 降幅 {(1-rms_wp/rms_open)*100:.1f}%\n鳍角 $\\leq\\pm 25^\\circ$ (峰 {np.max(np.abs(u_wp)):.1f}°), 鳍速 $\\leq 35^\\circ$/s (峰 {np.max(rt_wp):.1f}°/s)',
        fontsize=7.5, bbox=dict(boxstyle='round,pad=0.25', fc='white', ec='#2563eb', lw=0.8))
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('船舶横摇角 $\\phi(t)$ (deg)')
ax.set_title('(a) 船舶减摇鳍 $w\'$ 域综合 vs 预畸变 Tustin 抗浪对照')
ax.set_ylim(-19.5, 19.5)
ax.legend(loc='lower right', fontsize=7.1)
ax.grid(alpha=0.25)

ax = axes[1]
ax.plot(t_h, hdd_no_notch, color='#dc2626', ls='--', lw=1.6, label='无陷波器（激发 10 rad/ms 结构谐振振颤）')
ax.plot(t_h, hdd_notch, color='#16a34a', lw=2.0, label='陷波 + 2DOF + 全维观测器组合控制')
ax.plot(t_h, hdd_quant, color='#2563eb', ls='-.', lw=1.7, label='全组合双量化 ($q_y=0.004\\,\\mu$m, $q_u=0.04$)')
ax.axhline(1.0, color='#64748b', ls=':', lw=1.0)
ax_ins = ax.inset_axes([0.44, 0.14, 0.51, 0.43])
mask_z = t_h >= 5.0
ax_ins.plot(t_h[mask_z], hdd_notch[mask_z], color='#16a34a', lw=1.8)
ax_ins.plot(t_h[mask_z], hdd_quant[mask_z], color='#2563eb', lw=1.5)
ax_ins.axhline(1.0, color='#64748b', ls=':', lw=0.9)
ax_ins.set_ylim(0.990, 1.012)
ax_ins.text(0.03, 0.86, 'ZOOM：5–9 ms 定点量化微振荡 ($\\mu$m)', transform=ax_ins.transAxes, fontsize=7.3,
            bbox=dict(boxstyle='round,pad=0.18', fc='white', ec='#cbd5e1', lw=0.7, alpha=0.95))
ax_ins.tick_params(labelsize=7.0)
ax_ins.grid(alpha=0.25)
ax.set_xlabel('时间 $t$ (ms)')
ax.set_ylabel('磁头位置 $y(t)$ ($\\mu$m)')
ax.set_title('(b) 磁盘磁头谐振抑制、全组合闭环与末段 ZOOM 放大')
ax.set_ylim(-0.20, 1.65)
ax.legend(loc='upper right', fontsize=7.1)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, 'ext-5-3-fig-03-fin-stabilizer-and-hdd')
print('ext-5-3 figures generated cleanly.')
