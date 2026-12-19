import os
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/5-1/media/published'
OUT_PROC = 'course-content/authoring/lessons/5-1/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


# ==============================================================================
# Figure 1: 2x2 Typical Hard Nonlinearities (Saturation, Deadzone, Backlash, Relay)
# ==============================================================================
fig, axes = plt.subplots(2, 2, figsize=(11.2, 8.2))
u_in = np.linspace(-25, 25, 500)

# (a) Saturation + static Umax/A drop
ax = axes[0, 0]
Umax = 12.0
u_sat = np.clip(u_in, -Umax, Umax)
ax.plot(u_in, u_in, color='#94a3b8', ls='--', lw=1.2, label='理想线性斜率 $k=1$')
ax.plot(u_in, u_sat, color='#2563eb', lw=2.3, label='对称饱和 $\\mathrm{sat}(u,12)$')
ax.plot([0, 24], [0, 12], color='#dc2626', ls=':', lw=1.6, label='大信号静态幅值比 $U_{\\max}/A=0.5$')
ax.scatter([24], [12], color='#dc2626', s=45, zorder=5)
ax.set_xlabel('输入 $u$')
ax.set_ylabel('输出 $v$')
ax.set_title('(a) 饱和限幅与大信号降增益（以 Car Lab $\\pm 12$ V 为例）')
ax.legend(loc='upper left', fontsize=8.0)
ax.grid(alpha=0.25)

# (b) Deadzone + Static vs Coulomb friction creep mechanism
ax = axes[0, 1]
dz = 3.5
u_dz = np.where(np.abs(u_in) <= dz, 0.0, u_in - np.sign(u_in) * dz)
ax.plot(u_in, u_in, color='#94a3b8', ls='--', lw=1.1, label='无死区理想直传')
ax.plot(u_in, u_dz, color='#16a34a', lw=2.3, label='PWM 死区 ($\\Delta=3.5$)')
ax.axvspan(-dz, dz, color='#dcfce7', alpha=0.5, label='不转死区带 $[-\\Delta,+\\Delta]$')
ax.set_xlabel('输入指令 $u$')
ax.set_ylabel('有效执行输出 $v$')
ax.set_title('(b) 死区特性（削弱小信号灵敏度、增大静差带）')
ax.legend(loc='upper left', fontsize=8.0)
ax.grid(alpha=0.25)

# (c) Backlash double-valued hysteresis memory loop
ax = axes[1, 0]
th = np.linspace(0, 2 * np.pi, 600)
x_bl = 15.0 * np.sin(th)
b = 3.0
y_bl = np.zeros_like(x_bl)
curr = x_bl[0] - b
for i, xv in enumerate(x_bl):
    if xv - curr > b:
        curr = xv - b
    elif xv - curr < -b:
        curr = xv + b
    y_bl[i] = curr
ax.plot(x_bl, x_bl, color='#94a3b8', ls='--', lw=1.1, label='无间隙刚性传动')
ax.plot(x_bl, y_bl, color='#d97706', lw=2.3, label='齿隙迟滞回环 ($b=3.0$)')
ax.annotate('换向空程滞后', xy=(0, -3.0), xytext=(-14, 4.5),
            arrowprops=dict(arrowstyle='->', color='#b45309', lw=1.1), fontsize=8.2, color='#92400e')
ax.set_xlabel('主动输入转角 $\\theta_{\\mathrm{in}}$')
ax.set_ylabel('从动输出转角 $\\theta_{\\mathrm{out}}$')
ax.set_title('(c) 机械传动齿隙双值记忆回环与附加相位滞后')
ax.legend(loc='upper left', fontsize=8.0)
ax.grid(alpha=0.25)

# (d) Ideal, Deadzone, and Hysteresis Relay
ax = axes[1, 1]
M = 10.0
x_r = np.linspace(-10, 10, 400)
y_id = np.where(x_r >= 0, M, -M)
ax.step(x_r, y_id, where='mid', color='#94a3b8', ls='--', lw=1.4, label='理想继电器')
dz_r = 2.0
y_dr = np.where(x_r > dz_r, M, np.where(x_r < -dz_r, -M, 0.0))
ax.plot(x_r, y_dr, color='#16a34a', lw=1.8, label='带死区继电器 (稳定静止区)')
# Hysteresis loop arrows
h_r = 3.5
ax.plot([-10, h_r, h_r, 10], [-M, -M, M, M], color='#dc2626', lw=2.2, label='带滞环继电器 ($h=3.5$, 负相移致振)')
ax.plot([10, -h_r, -h_r, -10], [M, M, -M, -M], color='#dc2626', lw=2.2)
ax.annotate('', xy=(h_r, 2.0), xytext=(h_r, -2.0), arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.5))
ax.annotate('', xy=(-h_r, -2.0), xytext=(-h_r, 2.0), arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.5))
ax.set_xlabel('输入 $e$')
ax.set_ylabel('开关输出 $u$')
ax.set_title('(d) 理想、死区与滞环继电开关特性对照')
ax.legend(loc='lower right', fontsize=7.8)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-1-fig-01-nonlinear-taxonomy')

# ==============================================================================
# Figure 2: Conditional stability loss under saturation + lag & Car Lab PWM stick-slip
# Plant L(s) = 3.0*(s+1)^2 / s^3 (stable iff gain factor mu > 1/6; Umax = 1.0)
# ==============================================================================
def sim_cond_sat(r_amp, tau_d=0.0, umax=0.35, mismatch_k=1.0, T_end=25.0, dt=0.001):
    # Conditionally stable plant L(s) = 2.0*(s+1)^2 / s^3 (Routh: 2*mu > 0.5 => mu > 0.25)
    # With Umax=0.35, small step r=0.20 keeps |e| <= 0.25 -> linear stable;
    # large step r=3.0 drives equivalent gain < 0.25 -> sustained large-amplitude oscillation / divergence!
    n = int(T_end / dt) + 1
    d_steps = int(round(tau_d / dt))
    z = np.zeros(3)
    u_buf = np.zeros(n + d_steps + 5)
    t = np.arange(n) * dt
    y = np.zeros(n)
    u_out = np.zeros(n)
    for k in range(n):
        yk = mismatch_k * 2.0 * (z[2] + 2.0 * z[1] + z[0])
        y[k] = yk
        e = r_amp - yk
        uc = float(np.clip(e, -umax, umax))
        u_buf[k + d_steps] = uc
        ua = u_buf[k]
        u_out[k] = ua
        def f(st): return np.array([st[1], st[2], ua])
        k1 = f(z)
        k2 = f(z + 0.5 * dt * k1)
        k3 = f(z + 0.5 * dt * k2)
        k4 = f(z + dt * k3)
        z += (dt / 6.0) * (k1 + 2 * k2 + 2 * k3 + k4)
    return t, y, u_out

t_c, y_small, _ = sim_cond_sat(0.2, tau_d=0.0, mismatch_k=1.0, T_end=25.0)
t_c, y_big, _ = sim_cond_sat(3.0, tau_d=0.0, mismatch_k=1.0, T_end=25.0)
t_c, y_lag, _ = sim_cond_sat(0.2, tau_d=0.14, mismatch_k=0.80, T_end=25.0)
print(f'Cond stable: small r=0.2 final={y_small[-1]:.4f}, max={np.max(y_small):.4f}; big r=3.0 final={y_big[-1]:.4f}, min/max=({np.min(y_big):.2f}, {np.max(y_big):.2f}); small+140ms+0.80K final={y_lag[-1]:.4f}, max={np.max(y_lag):.4f}')

# Car Lab Stick-Slip friction / PWM deadzone sawtooth creep (spring-driven / integral slow crawl)
def sim_stick_slip(v_ref=0.18, T_end=45.0, dt=0.002):
    n = int(T_end / dt) + 1
    t = np.arange(n) * dt
    vel, f_cmd_int = 0.0, 0.0
    kp, ki = 0.4, 1.5
    f_static, f_coulomb, v_stribeck = 2.2, 0.7, 0.12
    vs = np.zeros(n)
    for k in range(n):
        vs[k] = vel
        e = v_ref - vel
        u_cmd = kp * e + f_cmd_int
        tau_m = 0.0 if abs(u_cmd) < 0.35 else u_cmd - np.sign(u_cmd) * 0.35
        if abs(vel) < 0.015 and abs(tau_m) <= f_static:
            vel = 0.0
        else:
            f_fr = (f_coulomb + (f_static - f_coulomb) * np.exp(-(abs(vel) / v_stribeck) ** 2)) * np.sign(vel if abs(vel) > 1e-4 else tau_m)
            acc = (tau_m - f_fr - 0.15 * vel) / 0.6
            vel += dt * acc
            if vel < 0.0 and v_ref > 0:
                vel = 0.0
        f_cmd_int += dt * ki * e
    return t, vs

t_ss, v_ss = sim_stick_slip()

fig, axes = plt.subplots(1, 2, figsize=(12.2, 4.4))
ax = axes[0]
ax.plot(t_c, y_small / 0.2, color='#16a34a', lw=2.0, label='小阶跃 $r=0.2$（线性收敛至 1）')
ax.plot(t_c, y_lag / 0.2, color='#d97706', ls='-.', lw=1.7, label='小阶跃 $+140$ ms 滞后与 $-20\\%$ 模型失配（振幅放大振荡）')
ax.plot(t_c, y_big / 3.0, color='#dc2626', lw=1.9, label='大阶跃 $r=3.0$（触发饱和降增益后发散失稳）')
ax.axhline(1.0, color='#64748b', ls=':', lw=1.0)
ax.set_ylim(-2.5, 4.5)
ax.set_xlim(0, 25.0)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('归一化输出 $y(t)/r$')
ax.set_title('(a) 条件稳定闭环：小信号收敛 vs 大信号饱和降增益失稳')
ax.legend(loc='upper left', fontsize=7.6)
ax.grid(alpha=0.25)

ax = axes[1]
ax.plot(t_ss, v_ss, color='#2563eb', lw=1.9, label='仿真低速轮速 $v(t)$（反复停顿—蹿动）')
ax.axhline(0.18, color='#16a34a', ls='--', lw=1.4, label='目标低速指令 $v_{\\mathrm{ref}}=0.18$')
ax.axhspan(-0.015, 0.015, color='#fee2e2', alpha=0.5, label='静摩擦锁死停顿区')
ax.set_xlim(0, 45.0)
ax.set_ylim(-0.05, 1.35)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('速度 $v(t)$')
ax.set_title('(b) Car Lab PWM 死区耦合静/动摩擦跳变诱发低速“爬行”')
ax.legend(loc='upper right', fontsize=8.0)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-1-fig-02-saturation-conditional-loss')

# ==============================================================================
# Figure 3: Windup vs Clamping vs Back-calculation (pure PI Tt sensitivity)
# Compute ts on T_end=100.0 s window (last excursion outside +-2% band)
# ==============================================================================
def sim_windup(mode='none', Tt=1.0, r_amp=3.0, umax=1.0, T_end=100.0, dt=0.002):
    Kp, Ki = 1.2, 0.35
    n = int(T_end / dt) + 1
    t = np.arange(n) * dt
    y, v, I_state = 0.0, 0.0, 0.0
    ys, us, ints = np.zeros(n), np.zeros(n), np.zeros(n)
    for k in range(n):
        e = r_amp - y
        u_cmd = Kp * e + I_state
        u_sat = float(np.clip(u_cmd, -umax, umax))
        ys[k], us[k], ints[k] = y, u_sat, I_state
        if mode == 'none':
            dI = Ki * e
        elif mode == 'clamp':
            if (u_cmd != u_sat) and (e * u_cmd > 0):
                dI = 0.0
            else:
                dI = Ki * e
        elif mode == 'backcalc':
            dI = Ki * e + (u_sat - u_cmd) / Tt
        I_state += dt * dI
        y_m = y + 0.5 * dt * v
        v_m = v + 0.5 * dt * 0.5 * (u_sat - v)
        y += dt * v_m
        v += dt * 0.5 * (u_sat - v_m)
    os = (np.max(ys) / r_amp - 1.0) * 100.0
    ts_idx = np.where(np.abs(ys / r_amp - 1.0) > 0.02)[0]
    if len(ts_idx) == 0:
        ts = 0.0
    elif ts_idx[-1] + 1 < len(t):
        ts = float(t[ts_idx[-1] + 1])
    else:
        ts = float(t[ts_idx[-1]])
    return t, ys, us, ints, os, ts

Ti = 1.2 / 0.35
t_w, y_no, u_no, i_no, os_no, ts_no = sim_windup('none')
_, y_cl, u_cl, i_cl, os_cl, ts_cl = sim_windup('clamp')
_, y_bc02, u_bc02, i_bc02, os_bc02, ts_bc02 = sim_windup('backcalc', Tt=0.2 * Ti)
_, y_bc06, u_bc06, i_bc06, os_bc06, ts_bc06 = sim_windup('backcalc', Tt=0.6 * Ti)
_, y_bc20, u_bc20, i_bc20, os_bc20, ts_bc20 = sim_windup('backcalc', Tt=2.0 * Ti)

print(f'Windup none : OS={os_no:.2f}%, ts={ts_no:.3f}s, Imax={np.max(i_no):.2f}')
print(f'Clamping    : OS={os_cl:.2f}%, ts={ts_cl:.3f}s, Imax={np.max(i_cl):.2f}')
print(f'BC Tt=0.2Ti : OS={os_bc02:.2f}%, ts={ts_bc02:.3f}s, Imax={np.max(i_bc02):.2f}')
print(f'BC Tt=0.6Ti : OS={os_bc06:.2f}%, ts={ts_bc06:.3f}s, Imax={np.max(i_bc06):.2f}')
print(f'BC Tt=2.0Ti : OS={os_bc20:.2f}%, ts={ts_bc20:.3f}s, Imax={np.max(i_bc20):.2f}')

fig, axes = plt.subplots(1, 3, figsize=(14.8, 4.4))
ax = axes[0]
ax.plot(t_w, y_no, color='#dc2626', lw=2.0, label=rf'无抗饱和 ($\sigma={os_no:.1f}\%$, $t_s={ts_no:.2f}$ s)')
ax.plot(t_w, y_cl, color='#16a34a', lw=2.0, ls='--', label=rf'条件遇限停积 ($\sigma={os_cl:.1f}\%$, $t_s={ts_cl:.2f}$ s)')
ax.plot(t_w, y_bc06, color='#2563eb', lw=2.0, label=rf'差值回算 $T_t=0.6T_i$ ($\sigma={os_bc06:.1f}\%$, $t_s={ts_bc06:.2f}$ s)')
ax.axhline(3.0, color='#64748b', ls=':', lw=1.0)
ax.set_xlim(0, 50.0)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('航向/位置响应 $y(t)$')
ax.set_title('(a) 积分饱和巨幅超调 vs 两种抗饱和方案')
ax.legend(loc='lower right', fontsize=7.6)
ax.grid(alpha=0.25)

ax = axes[1]
ax.plot(t_w, i_no, color='#dc2626', lw=2.0, label=f'无抗饱和积分累积 (峰值 {np.max(i_no):.2f})')
ax.plot(t_w, i_cl, color='#16a34a', lw=2.0, ls='--', label=f'遇限停积冻结 (峰值 {np.max(i_cl):.2f})')
ax.plot(t_w, i_bc06, color='#2563eb', lw=2.0, label='差值回算泄放 ($T_t=0.6T_i$)')
ax.set_xlim(0, 15.0)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('积分器内部状态 $I(t)$')
ax.set_title('(b) 积分状态恶性累加与退饱和泄放机制对比')
ax.legend(loc='upper right', fontsize=7.6)
ax.grid(alpha=0.25)

ax = axes[2]
ax.plot(t_w, y_bc02, color='#7c3aed', lw=1.9, label=rf'$T_t=0.2T_i$ ($\sigma={os_bc02:.1f}\%, t_s={ts_bc02:.2f}$ s)')
ax.plot(t_w, y_bc06, color='#2563eb', lw=2.0, label=rf'$T_t=0.6T_i$ ($\sigma={os_bc06:.1f}\%, t_s={ts_bc06:.2f}$ s)')
ax.plot(t_w, y_bc20, color='#d97706', lw=1.9, ls='-.', label=rf'$T_t=2.0T_i$ ($\sigma={os_bc20:.1f}\%, t_s={ts_bc20:.2f}$ s)')
ax.axhline(3.0, color='#64748b', ls=':', lw=1.0)
ax.set_xlim(0, 45.0)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('响应 $y(t)$')
ax.set_title('(c) 纯 PI 回算常数 $T_t>0$ 参数敏感性对照')
ax.legend(loc='lower right', fontsize=7.6)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-1-fig-03-windup-vs-antiwindup')
print('5-1 figures generated successfully.')
