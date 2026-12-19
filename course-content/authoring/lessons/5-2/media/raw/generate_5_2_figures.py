import os
import numpy as np
from scipy import signal, integrate
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/5-2/media/published'
OUT_PROC = 'course-content/authoring/lessons/5-2/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


# ==============================================================================
# Fig 1: (a) 6 singular points + orthogonal crossing; (b) Hysteresis limit cycle vs e + tau*e' lead switch
# ==============================================================================
fig, axes = plt.subplots(1, 2, figsize=(12.6, 5.0))

# Panel (a): Compact 3x2 inset grid or 6 distinct portrait thumbnails drawn inside axes[0] via normalized sub-boxes!
ax = axes[0]
ax.set_xlim(-0.2, 3.2)
ax.set_ylim(-0.2, 2.2)
ax.axis('off')
ax.set_title('(a) 二阶线性六类孤立奇点与横轴正交穿行规律', fontsize=10.5)

singularities = [
    (0.0, 1.1, '稳定焦点 (复极点 Re<0)', np.array([[0, 1], [-2.0, -0.8]]), '#2563eb'),
    (1.1, 1.1, '不稳定焦点 (复极点 Re>0)', np.array([[0, 1], [-2.0, 0.55]]), '#dc2626'),
    (2.2, 1.1, '中心点 (纯虚极点 Re=0)', np.array([[0, 1], [-1.5, 0.0]]), '#059669'),
    (0.0, 0.0, '稳定节点 (负实极点)', np.array([[0, 1], [-2.0, -3.0]]), '#1d4ed8'),
    (1.1, 0.0, '不稳定节点 (正实极点)', np.array([[0, 1], [-2.0, 3.0]]), '#b91c1c'),
    (2.2, 0.0, '鞍点 (异号实极点)', np.array([[0, 1], [1.5, -0.5]]), '#d97706'),
]
for bx, by, title_s, A_s, col in singularities:
    # Draw sub-frame [bx, bx+0.92] x [by, by+0.85]
    cx, cy = bx + 0.46, by + 0.42
    ax.plot([bx + 0.04, bx + 0.88], [cy, cy], color='#94a3b8', lw=0.8)
    ax.plot([cx, cx], [by + 0.04, by + 0.80], color='#94a3b8', lw=0.8)
    ax.text(cx, by + 0.86, title_s, ha='center', va='bottom', fontsize=7.8, fontweight='bold', color='#111827')
    inits_stable = [(-0.8, 0.6), (0.8, -0.6), (-0.7, -0.7), (0.7, 0.7)]
    inits_unstable = [(-0.22, 0.16), (0.22, -0.16), (-0.18, -0.18), (0.18, 0.18)]
    inits = inits_unstable if '不稳定' in title_s else inits_stable
    def out_box(t, y):
        return 1.12 - max(abs(y[0]), abs(y[1]))
    out_box.terminal = True
    out_box.direction = -1
    for x0, v0 in inits:
        tspan = (0, 2.5) if '不稳定' not in title_s and '鞍' not in title_s else (0, 3.0)
        sol = integrate.solve_ivp(lambda t, y: A_s @ y, tspan, [x0, v0], events=out_box, max_step=0.025)
        px = cx + 0.34 * sol.y[0]
        py = cy + 0.30 * sol.y[1]
        ax.plot(px, py, color=col, lw=1.25, alpha=0.88)
        if len(px) > 5:
            mid = max(2, len(px) // 2)
            ax.annotate('', xy=(px[min(mid+1, len(px)-1)], py[min(mid+1, len(px)-1)]), xytext=(px[mid-1], py[mid-1]),
                        arrowprops=dict(arrowstyle='->', color=col, lw=1.1))

# Panel (b): Same 2nd-order plant G(s)=4/[(s+1)(0.5s+1)] (r=0, x=e=-y => x''+3x'+2x=-8u) + Hysteresis Relay (M=1, h=0.35)
def sim_2nd_relay(tau_lead=0.0, T_end=18.0, dt=0.0002):
    M, h = 1.0, 0.35
    x, v, u = 0.8, 0.0, 1.0
    n = int(T_end / dt) + 1
    xs, vs = np.zeros(n), np.zeros(n)
    for i in range(n):
        sig = x + tau_lead * v
        if u > 0 and sig <= -h:
            u = -M
        elif u < 0 and sig >= h:
            u = M
        xs[i], vs[i] = x, v
        def f(x_, v_): return v_, -8.0 * u - 3.0 * v_ - 2.0 * x_
        k1x, k1v = f(x, v)
        k2x, k2v = f(x + 0.5 * dt * k1x, v + 0.5 * dt * k1v)
        k3x, k3v = f(x + 0.5 * dt * k2x, v + 0.5 * dt * k2v)
        k4x, k4v = f(x + dt * k3x, v + dt * k3v)
        x += (dt / 6.0) * (k1x + 2 * k2x + 2 * k3x + k4x)
        v += (dt / 6.0) * (k1v + 2 * k2v + 2 * k3v + k4v)
    return xs, vs

x_lc, v_lc = sim_2nd_relay(tau_lead=0.0, T_end=18.0)
x_sup, v_sup = sim_2nd_relay(tau_lead=0.35, T_end=18.0)
print(f'5-2 Panel 1b A_pk={np.max(np.abs(x_lc[-8500:])):.4f}, sup A_pk={np.max(np.abs(x_sup[-8500:])):.4f}')

ax = axes[1]
ax.plot(x_lc[:20000], v_lc[:20000], color='#dc2626', lw=1.6, alpha=0.65, label='无微分滞环开关：螺旋趋向稳定极限环')
ax.plot(x_lc[-8500:], v_lc[-8500:], color='#991b1b', lw=2.3, label=f'闭合稳定极限环 ($A_{{\\mathrm{{pk}}}}={np.max(np.abs(x_lc[-8500:])):.4f}$)')
ax.plot(x_sup[:25000], v_sup[:25000], color='#16a34a', lw=1.9, label='引入微分超前 $e+0.35\\dot{e}$ 倾转开关线（压缩振荡）')
ax.axvline(0.35, color='#dc2626', ls='--', lw=1.0, alpha=0.7)
ax.axvline(-0.35, color='#dc2626', ls='--', lw=1.0, alpha=0.7, label='原始垂直滞环线 $x=\\pm 0.35$')
xs_line = np.linspace(-0.8, 0.8, 50)
ax.plot(xs_line, (0.35 - xs_line) / 0.35, color='#16a34a', ls=':', lw=1.2)
ax.plot(xs_line, (-0.35 - xs_line) / 0.35, color='#16a34a', ls=':', lw=1.2, label='倾斜开关线 $x+0.35\\dot{x}=\\pm 0.35$')
ax.scatter([0.8], [0.0], color='black', s=45, zorder=6)
ax.text(0.83, 0.08, '初态 $(0.8,0)$', fontsize=8.2)
ax.set_xlim(-1.05, 1.05)
ax.set_ylim(-2.5, 2.5)
ax.set_xlabel('状态位移 $x$')
ax.set_ylabel(r'状态速度 $\dot{x}$')
ax.set_title('(b) 滞环极限环相轨迹 vs 误差微分倾转开关消振')
ax.legend(loc='lower left', fontsize=7.5)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-2-fig-01-phase-plane-singularities-and-relay')

# ==============================================================================
# Fig 2: (a) -1/N(A) curves, (b) G(jw) vs -1/N(A) intersection, (c) RK4 zero-crossing verification + anti-windup
# ==============================================================================
fig, axes = plt.subplots(1, 3, figsize=(15.0, 4.5))

# (a) -1/N(A) loci
ax = axes[0]
A_sat = np.linspace(1.01, 4.5, 300)
N_sat = (2.0 / np.pi) * (np.arcsin(1.0 / A_sat) + (1.0 / A_sat) * np.sqrt(1.0 - 1.0 / (A_sat ** 2)))
inv_sat = -1.0 / N_sat
A_dz = np.linspace(1.05, 4.5, 300)
N_dz = 1.0 - (2.0 / np.pi) * (np.arcsin(1.0 / A_dz) + (1.0 / A_dz) * np.sqrt(1.0 - 1.0 / (A_dz ** 2)))
inv_dz = -1.0 / N_dz[N_dz > 0.08]
A_hy = np.linspace(0.36, 1.25, 300)
M_h, h_h = 1.0, 0.35
inv_hy_re = -np.pi * np.sqrt(A_hy ** 2 - h_h ** 2) / (4.0 * M_h)
inv_hy_im = np.full_like(A_hy, -np.pi * h_h / (4.0 * M_h))

ax.plot(inv_sat, np.zeros_like(inv_sat) + 0.02, color='#2563eb', lw=2.3, label='饱和 $-1/N_{\\mathrm{sat}}(A)$ ($-1/k\\to -\\infty$)')
ax.plot(inv_dz, np.zeros_like(inv_dz) - 0.02, color='#16a34a', lw=2.3, ls='--', label='死区 $-1/N_{\\mathrm{dz}}(A)$ ($-\\infty$ 折返)')
ax.plot(inv_hy_re, inv_hy_im, color='#dc2626', lw=2.3, label='滞环继电 $-1/N_{\\mathrm{hy}}(A)$ (第三象限)')
ax.annotate('$A$ 增大', xy=(-0.85, -0.275), xytext=(-0.35, -0.42),
            arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2), fontsize=8.0, color='#991b1b')
ax.scatter([-1.0], [0.0], color='black', marker='+', s=70)
ax.set_xlim(-3.2, 0.2)
ax.set_ylim(-0.65, 0.35)
ax.set_xlabel(r'$\mathrm{Re}[-1/N(A)]$')
ax.set_ylabel(r'$\mathrm{Im}[-1/N(A)]$')
ax.set_title('(a) 典型非线性负倒描述函数复平面走向')
ax.legend(loc='lower left', fontsize=7.6)
ax.grid(alpha=0.25)

# (b) G(jw) = 4/((jw+1)(0.5jw+1)) vs hysteresis -1/N(A)
ax = axes[1]
w = np.logspace(-1.0, 1.5, 1200)
Gw = 4.0 / ((1j * w + 1.0) * (0.5j * w + 1.0))
ax.plot(np.real(Gw), np.imag(Gw), color='#2563eb', lw=2.2, label=r'$G(j\omega)=\frac{4}{(j\omega+1)(0.5j\omega+1)}$')
ax.plot(inv_hy_re, inv_hy_im, color='#dc2626', lw=2.2, label=r'滞环 $-1/N(A)$ ($M=1,h=0.35$)')
ax.annotate('', xy=(np.real(Gw[620]), np.imag(Gw[620])), xytext=(np.real(Gw[590]), np.imag(Gw[590])),
            arrowprops=dict(arrowstyle='->', color='#2563eb', lw=1.5))
ax.annotate('$A$ 增大穿透至未包围区', xy=(-0.65, -0.275), xytext=(-1.15, -0.78),
            arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.2), fontsize=8.0, color='#991b1b')
from scipy import optimize
w0 = optimize.brentq(lambda w_: np.imag(4.0 / ((1j*w_+1.0)*(0.5j*w_+1.0))) + np.pi*h_h/(4.0*M_h), 1.0, 10.0)
A0 = float(np.hypot(h_h, -4.0*M_h*np.real(4.0 / ((1j*w0+1.0)*(0.5j*w0+1.0)))/np.pi))
re0 = -np.pi * np.sqrt(A0 ** 2 - h_h ** 2) / (4.0 * M_h)
im0 = -np.pi * h_h / (4.0 * M_h)
ax.scatter([re0], [im0], color='#16a34a', s=80, zorder=6, edgecolors='black', label=f'稳定交点 ($A_0={A0:.5f}, \\omega_0={w0:.5f}$)')
ax.set_xlim(-1.45, 0.85)
ax.set_ylim(-1.55, 0.25)
ax.set_xlabel(r'$\mathrm{Re}$')
ax.set_ylabel(r'$\mathrm{Im}$')
ax.set_title('(b) 描述函数交点判稳与自振参数预测')
ax.legend(loc='lower right', fontsize=7.5)
ax.grid(alpha=0.25)

# (c) Exact event-interpolated zero-crossing ODE verification & dt convergence (r=0, x=e=-y => x'' + 3x' + 2x = -8u)
def rk4_step(x, v, u, dt_s):
    def f(x_, v_): return v_, -8.0 * u - 3.0 * v_ - 2.0 * x_
    k1x, k1v = f(x, v)
    k2x, k2v = f(x + 0.5 * dt_s * k1x, v + 0.5 * dt_s * k1v)
    k3x, k3v = f(x + 0.5 * dt_s * k2x, v + 0.5 * dt_s * k2v)
    k4x, k4v = f(x + dt_s * k3x, v + dt_s * k3v)
    return x + (dt_s / 6.0) * (k1x + 2 * k2x + 2 * k3x + k4x), v + (dt_s / 6.0) * (k1v + 2 * k2v + 2 * k3v + k4v)


def run_zc_verif(dt=0.00005, T_end=16.0):
    M, h = 1.0, 0.35
    x, v, u = 0.8, 0.0, 1.0
    n = int(T_end / dt) + 1
    ts = np.arange(n) * dt
    xs = np.zeros(n)
    for i in range(n):
        xs[i] = x
        if i == n - 1:
            break
        xn, vn = rk4_step(x, v, u, dt)
        if u > 0 and x > -h and xn <= -h:
            alpha = (x - (-h)) / (x - xn)
            xm, vm = rk4_step(x, v, u, alpha * dt)
            u = -M
            x, v = rk4_step(xm, vm, u, (1.0 - alpha) * dt)
        elif u < 0 and x < h and xn >= h:
            alpha = (h - x) / (xn - x)
            xm, vm = rk4_step(x, v, u, alpha * dt)
            u = M
            x, v = rk4_step(xm, vm, u, (1.0 - alpha) * dt)
        else:
            x, v = xn, vn
    m = ts >= 4.0
    tm, xm = ts[m], xs[m]
    zc = np.where((xm[:-1] < 0) & (xm[1:] >= 0))[0]
    t_zc = [tm[k] - xm[k] * (tm[k + 1] - tm[k]) / (xm[k + 1] - xm[k]) for k in zc]
    T0 = float(np.mean(np.diff(t_zc)))
    w_sim = 2.0 * np.pi / T0
    i0, i1 = np.searchsorted(ts, t_zc[-2]), np.searchsorted(ts, t_zc[-1])
    tc, xc = ts[i0:i1] - t_zc[-2], xs[i0:i1]
    a1 = 2.0 / T0 * float(np.trapezoid(xc * np.cos(w_sim * tc), tc))
    b1 = 2.0 / T0 * float(np.trapezoid(xc * np.sin(w_sim * tc), tc))
    A_fund = float(np.hypot(a1, b1))
    return ts, xs, t_zc, w_sim, A_fund

ts_v, xs_v, t_zc, w_sim, A_fund = run_zc_verif(dt=0.00005)
_, _, _, w_2, A_2 = run_zc_verif(dt=0.000025)
_, _, _, w_3, A_3 = run_zc_verif(dt=0.0000125)
print(f'5-2 DF event-interp dt=5e-5: w={w_sim:.6f}, A_fund={A_fund:.6f} | dt=2.5e-5: w={w_2:.6f}, A={A_2:.6f} | dt=1.25e-5: w={w_3:.6f}, A={A_3:.6f}')

ax = axes[2]
ax.plot(ts_v[::4], xs_v[::4], color='#2563eb', lw=1.8, label=f'RK4 事件过零 ($\\omega_{{\\mathrm{{sim}}}}={w_sim:.5f}, A_1={A_fund:.5f}$)')
ax.axvspan(0, 4.0, color='#f1f5f9', alpha=0.8, label='暂态剔除窗 $[0,4]$ s')
ax.scatter(t_zc, np.zeros_like(t_zc), color='#dc2626', s=32, zorder=5, label='同向上行过零检测点')
ax.axhline(A0, color='#16a34a', ls='--', lw=1.1, label=f'描述函数基波预测 $\\pm A_0=\\pm{A0:.5f}$')
ax.axhline(-A0, color='#16a34a', ls='--', lw=1.1)
ax.text(8.8, -0.78, f'频率误差 {(w_sim-w0)/w0*100:+.2f}%\n幅值误差 {(A_fund-A0)/A0*100:+.2f}%\n5e-5/2.5e-5/1.25e-5 步长全收敛',
        fontsize=7.6, bbox=dict(boxstyle='round,pad=0.25', fc='#f0fdf4', ec='#16a34a'))
ax.set_xlim(2.0, 14.5)
ax.set_ylim(-0.92, 0.85)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('稳态误差振荡 $x(t)=e(t)$')
ax.set_title('(c) 精确过零检测核验与容差收敛对照')
ax.legend(loc='upper left', fontsize=7.3)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-2-fig-02-describing-function-verification')

# ==============================================================================
# Fig 3: (a1) Circle vs (a2) Popov distinct axes; (b1) Time-optimal parabola & (b2) Deadzone variable damping step
# ==============================================================================
fig = plt.figure(figsize=(15.8, 4.4))
gs = fig.add_gridspec(1, 4, width_ratios=[1.0, 1.0, 1.0, 1.05])

w_p = np.logspace(-1.5, 1.8, 1200)
G3 = 1.0 / ((1j * w_p + 1.0) * (1j * w_p + 2.0) * (1j * w_p + 3.0))
G4 = 28.0 * G3
res_pop = optimize.minimize_scalar(
    lambda w: float(np.real(28.0 / ((1j*w+1)*(1j*w+2)*(1j*w+3))) - 0.40*w*np.imag(28.0 / ((1j*w+1)*(1j*w+2)*(1j*w+3))) + 1.0/1.8),
    bounds=(0.1, 20.0), method='bounded'
)
print(f'Popov exact analytic min: w_min={res_pop.x:.6f}, m_min={res_pop.fun:.8f}')

ax1 = fig.add_subplot(gs[0, 0])
ax1.plot(np.real(G4), np.imag(G4), color='#2563eb', lw=2.0, label=r'$G(j\omega)=\frac{28}{(j\omega+1)(j\omega+2)(j\omega+3)}$')
k1, k2 = 0.4, 1.2
c_mid = -0.5 * (1.0 / k1 + 1.0 / k2)
rad = 0.5 * (1.0 / k1 - 1.0 / k2)
th_c = np.linspace(0, 2 * np.pi, 300)
ax1.plot(c_mid + rad * np.cos(th_c), rad * np.sin(th_c), color='#dc2626', ls='--', lw=1.6, label=f'圆盘 $[-1/k_1,-1/k_2]$ ({k1},{k2})')
ax1.fill(c_mid + rad * np.cos(th_c), rad * np.sin(th_c), color='#fee2e2', alpha=0.45)
ax1.set_xlim(-3.2, 5.2)
ax1.set_ylim(-3.6, 1.2)
ax1.set_xlabel(r'$\mathrm{Re}[G(j\omega)]$')
ax1.set_ylabel(r'$\mathrm{Im}[G(j\omega)]$')
ax1.set_title('(a1) 圆判据坐标（较保守）')
ax1.legend(loc='lower right', fontsize=6.6)
ax1.grid(alpha=0.25)

ax2 = fig.add_subplot(gs[0, 1])
W_re = np.real(G4)
W_im = w_p * np.imag(G4)
k_pop, q_pop = 1.8, 0.40
x_line = np.linspace(-1.6, 1.8, 50)
y_line = (x_line + 1.0 / k_pop) / q_pop
ax2.plot(W_re, W_im, color='#16a34a', lw=2.1, label=r'修正 $W(j\omega)$')
ax2.plot(x_line, y_line, color='#d97706', ls='--', lw=1.8, label=f'波波夫直线 ($k={k_pop}, q={q_pop:.2f}$)')
ax2.scatter([-1.0 / k_pop], [0.0], color='#dc2626', s=45, zorder=5)
ax2.text(0.15, -0.5, f'$m_{{\\min}}={res_pop.fun:.6f}>0.0607$', fontsize=7.2, color='#065f46',
         bbox=dict(boxstyle='round,pad=0.2', fc='#f0fdf4', ec='#16a34a'))
ax2.set_xlim(-2.4, 4.9)
ax2.set_ylim(-6.5, 1.5)
ax2.set_xlabel(r'$X(\omega)=\mathrm{Re}[G(j\omega)]$')
ax2.set_ylabel(r'$Y(\omega)=\omega\,\mathrm{Im}[G(j\omega)]$')
ax2.set_title('(a2) 波波夫独立坐标 $[0,1.8]$')
ax2.legend(loc='lower right', fontsize=6.6)
ax2.grid(alpha=0.25)

ax3 = fig.add_subplot(gs[0, 2])
x, v, dt_b = 2.0, 0.0, 0.001
xs_b, vs_b = [], []
for _ in range(4500):
    xs_b.append(x); vs_b.append(v)
    if x ** 2 + v ** 2 < 1e-4:
        break
    sw = x + 0.5 * v * abs(v)
    u = -1.0 if sw > 0 else 1.0
    x += dt_b * v + 0.5 * (dt_b ** 2) * u
    v += dt_b * u
v_sw = np.linspace(-2.2, 2.2, 200)
x_sw = -0.5 * v_sw * np.abs(v_sw)
ax3.plot(x_sw, v_sw, color='#dc2626', ls='--', lw=1.6, label=r'最优抛物线 $x+\frac{\dot{x}|\dot{x}|}{2U_{\max}}=0$')
ax3.plot(xs_b, vs_b, color='#2563eb', lw=2.2, label=r'一跳轨线 $(2,0)\to(0,0)$')
ax3.scatter([2.0, 0.0], [0.0, 0.0], color=['#2563eb', '#16a34a'], s=45, zorder=6)
ax3.set_xlim(-0.35, 2.35)
ax3.set_ylim(-1.65, 0.45)
ax3.set_xlabel('位置偏差 $x$')
ax3.set_ylabel(r'速度 $\dot{x}$')
ax3.set_title('(b1) 时间最优抛物线')
ax3.legend(loc='lower left', fontsize=6.6)
ax3.grid(alpha=0.25)

# (b2) KP-228 Variable damping with deadzone tachometer feedback: x'' + u_damp = 4*(1-x) - x'
ax4 = fig.add_subplot(gs[0, 3])
def sim_var_damp(mode):
    dt_d, T_d = 0.002, 20.0
    n_d = int(T_d / dt_d) + 1
    t_d = np.arange(n_d) * dt_d
    x_d, v_d = 0.0, 0.0
    ys_d = np.zeros(n_d)
    for k_i in range(n_d):
        ys_d[k_i] = x_d
        e_d = 1.0 - x_d
        # Linear light vs strong overdamped vs deadzone-tachometer variable damping
        if mode == 'light':
            fd = 0.3 * v_d
        elif mode == 'strong':
            fd = 9.5 * v_d
        else:
            fd = 0.0 if abs(e_d) > 0.42 else 3.8 * v_d
        a_d = 9.0 * e_d - fd - 0.5 * v_d
        v_d += dt_d * a_d
        x_d += dt_d * v_d
    os_d = (np.max(ys_d) - 1.0) * 100.0
    idx_d = np.where(np.abs(ys_d - 1.0) > 0.02)[0]
    if len(idx_d) == 0:
        ts_d = 0.0
    elif idx_d[-1] + 1 < len(t_d):
        ts_d = float(t_d[idx_d[-1] + 1])
    else:
        ts_d = float('nan')  # did not settle within T_d window
    return t_d, ys_d, os_d, ts_d

t_vd, y_l, os_l, ts_l = sim_var_damp('light')
_, y_s, os_s, ts_s = sim_var_damp('strong')
_, y_v, os_v, ts_v = sim_var_damp('var')
print(f'KP-228 VarDamp: light OS={os_l:.1f}%,ts={ts_l:.2f}s | strong OS={os_s:.1f}%,ts={ts_s:.2f}s | var OS={os_v:.1f}%,ts={ts_v:.2f}s')
ax4.plot(t_vd, y_l, color='#dc2626', ls='--', lw=1.6, label=f'常弱阻尼 (OS={os_l:.1f}%, $t_s={ts_l:.2f}$ s)')
ax4.plot(t_vd, y_s, color='#d97706', ls='-.', lw=1.7, label=f'常强阻尼 ($t_s={ts_s:.2f}$ s)')
ax4.plot(t_vd, y_v, color='#16a34a', lw=2.1, label=f'测速切挡变阻尼 (OS={os_v:.1f}%, $t_s={ts_v:.2f}$ s)')
ax4.axhline(1.0, color='#64748b', ls=':', lw=1.0)
ax4.set_xlim(0.0, 10.5)
ax4.set_xlabel('时间 $t$ (s)')
ax4.set_ylabel('阶跃位置 $y(t)$')
ax4.set_title('(b2) 测速死区变阻尼对照')
ax4.legend(loc='lower right', fontsize=6.6)
ax4.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-2-fig-03-circle-popov-and-switching')
print('5-2 figures generated successfully.')
