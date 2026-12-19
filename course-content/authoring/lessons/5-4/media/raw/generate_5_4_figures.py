import os
import time
import numpy as np
from scipy import optimize
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/5-4/media/published'
OUT_PROC = 'course-content/authoring/lessons/5-4/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


def train_mlp(X, Y, hidden=14, epochs=350, lr=0.025, seed=7):
    rng = np.random.default_rng(seed)
    n_in, n_out = X.shape[1], Y.shape[1]
    xm, xs = X.mean(axis=0), X.std(axis=0) + 1e-6
    ym, ys = Y.mean(axis=0), Y.std(axis=0) + 1e-6
    Xn, Yn = (X - xm) / xs, (Y - ym) / ys
    W1 = rng.normal(0, 0.4, (n_in, hidden))
    b1 = np.zeros(hidden)
    W2 = rng.normal(0, 0.3, (hidden, n_out))
    b2 = np.zeros(n_out)
    params = [W1, b1, W2, b2]
    m_adam = [np.zeros_like(p) for p in params]
    v_adam = [np.zeros_like(p) for p in params]
    for ep in range(1, epochs + 1):
        h = np.tanh(Xn @ params[0] + params[1])
        pred = h @ params[2] + params[3]
        err = (pred - Yn) * (2.0 / len(Xn))
        dW2 = h.T @ err + 1e-4 * params[2]
        db2 = err.sum(axis=0)
        dh = (err @ params[2].T) * (1.0 - h**2)
        dW1 = Xn.T @ dh + 1e-4 * params[0]
        db1 = dh.sum(axis=0)
        for idx, g in enumerate([dW1, db1, dW2, db2]):
            m_adam[idx] = 0.9 * m_adam[idx] + 0.1 * g
            v_adam[idx] = 0.999 * v_adam[idx] + 0.001 * (g**2)
            mh = m_adam[idx] / (1.0 - 0.9**ep)
            vh = v_adam[idx] / (1.0 - 0.999**ep)
            params[idx] -= lr * mh / (np.sqrt(vh) + 1e-8)
    def predict(x_raw):
        xn = (x_raw - xm) / xs
        return (np.tanh(xn @ params[0] + params[1]) @ params[2] + params[3]) * ys + ym

    # Compute MSE AFTER final Adam parameter update (fixing pre-update bias)
    final_mse = float(np.mean((predict(X) - Y)**2))
    return predict, final_mse


# ==============================================================================
# Scenario A: MASS Narrow-Channel Collision Avoidance + Obstacle + Lateral Current Gust
# Plant: x_dot = U*cos(psi), y_dot = U*sin(psi) + d_curr(t), psi_dot = r, T_r*r_dot + r = K_r*delta_a
# Parameters: U = 4.0 m/s, K_r = 0.45 1/s, T_r = 1.5 s, Ts = 0.5 s, N_ship = 60 (30.0 s)
# Physical rudder limits: |delta| <= 35 deg, |d(delta)/dt| <= 5.0 deg/s
# Static shoal hazard at (x_obs=55.0 m, y_obs=0.0 m), radius R_obs = 5.5 m; channel wall y <= 15.0 m
# Unseen gust d_curr = +0.50 m/s for t in [6.0, 20.0] s
# ==============================================================================
Ts_ship = 0.5
N_ship = 60
t_ship = np.arange(N_ship + 1) * Ts_ship
U_ship = 4.0
Kr, Tr = 0.45, 1.5
Y_REF = 10.0
Y_WALL = 15.0
X_OBS, Y_OBS, R_OBS = 55.0, 0.0, 5.5
DELTA_MAX = 35.0
RATE_MAX = 5.0
MAX_STEP_D = RATE_MAX * Ts_ship


def ship_current(t):
    return 0.50 if (6.0 <= t <= 20.0) else 0.0


def step_ship(state, u_cmd, t_now, use_gust=True):
    # state = [x, y, psi_deg, r_deg_s, delta_a_deg]
    x_pos, y, psi_d, r_d, da_d = state
    sub = 5
    dt = Ts_ship / sub
    for _ in range(sub):
        d_target = np.clip(u_cmd, -DELTA_MAX, DELTA_MAX)
        diff = np.clip(d_target - da_d, -RATE_MAX * dt, RATE_MAX * dt)
        da_d = np.clip(da_d + diff, -DELTA_MAX, DELTA_MAX)
        dc = ship_current(t_now) if use_gust else 0.0
        def deriv(ps, rr):
            return (U_ship * np.cos(np.deg2rad(ps)),
                    U_ship * np.sin(np.deg2rad(ps)) + dc,
                    rr,
                    (-rr + Kr * da_d) / Tr)
        k1 = deriv(psi_d, r_d)
        k2 = deriv(psi_d + dt * k1[2], r_d + dt * k1[3])
        x_pos += 0.5 * dt * (k1[0] + k2[0])
        y += 0.5 * dt * (k1[1] + k2[1])
        psi_d += 0.5 * dt * (k1[2] + k2[2])
        r_d += 0.5 * dt * (k1[3] + k2[3])
        t_now += dt
    return np.array([x_pos, y, psi_d, r_d, da_d])


def run_ship_pid(anti_windup=False, use_gust=True, N_sim=N_ship):
    st = np.zeros(5)
    hist = [st.copy()]
    u_act = []
    times_ms = []
    iy = 0.0
    for k in range(N_sim):
        t0 = time.perf_counter()
        _, y, psi_d, r_d, da_d = st
        ey = Y_REF - y
        dc_now = ship_current(k * Ts_ship) if use_gust else 0.0
        vy_now = U_ship * np.sin(np.deg2rad(psi_d)) + dc_now
        # True single-variable ablation: identical outer/inner gains and heading clamp
        psi_cmd_raw = 1.65 * ey + 0.18 * iy - 2.35 * vy_now
        psi_cmd = np.clip(psi_cmd_raw, -12.0, 12.0)
        u_unsat = 2.6 * (psi_cmd - psi_d) - 1.4 * r_d
        if anti_windup:
            # Conditional integration + back-calculation anti-windup
            u_pred = np.clip(da_d + np.clip(np.clip(u_unsat, -DELTA_MAX, DELTA_MAX) - da_d, -MAX_STEP_D, MAX_STEP_D), -DELTA_MAX, DELTA_MAX)
            sat_out = abs(psi_cmd_raw) > 12.0 and (ey * psi_cmd_raw > 0)
            sat_in = abs(u_unsat - u_pred) > 1e-6 and (ey * (u_unsat - u_pred) > 0)
            if sat_out or sat_in:
                iy += Ts_ship * (0.65 * (u_pred - u_unsat) + 1.2 * (psi_cmd - psi_cmd_raw))
            else:
                iy += Ts_ship * (ey + 0.65 * (u_pred - u_unsat) + 1.2 * (psi_cmd - psi_cmd_raw))
            if y > 10.6 and ey < 0:
                iy = min(iy, 0.0)
        else:
            iy += Ts_ship * ey
        times_ms.append((time.perf_counter() - t0) * 1000.0)
        st = step_ship(st, u_unsat, k * Ts_ship, use_gust=use_gust)
        u_act.append(st[4])
        hist.append(st.copy())
    return np.array(hist), np.array(u_act), np.array(times_ms)


# Train Ship Data-Driven MLP on calm-water (use_gust=False) safe expert demonstrations (960 samples)
rng_sh = np.random.default_rng(7)
X_sh_tr, Y_sh_tr = [], []
for ep in range(16):
    st = np.array([0.0, 0.0 if ep < 4 else rng_sh.uniform(-1.0, 12.0), 0.0 if ep < 4 else rng_sh.uniform(-8, 8), 0.0, 0.0])
    for k in range(60):
        _, y, psi_d, r_d, da_d = st
        ey = Y_REF - y
        vy_now = U_ship * np.sin(np.deg2rad(psi_d))
        psi_cmd = float(np.clip(1.65 * ey - 3.1 * vy_now, -12.0, 12.0))
        u_ex = float(np.clip(2.5 * (psi_cmd - psi_d) - 1.9 * r_d, -DELTA_MAX, DELTA_MAX))
        X_sh_tr.append([ey, psi_d, r_d, vy_now, da_d])
        Y_sh_tr.append([u_ex])
        st = step_ship(st, u_ex, k * Ts_ship, use_gust=False)

ship_mlp, ship_mlp_mse = train_mlp(np.array(X_sh_tr), np.array(Y_sh_tr), hidden=20, epochs=600, lr=0.02, seed=7)
print(f'SHIP MLP trained on {len(X_sh_tr)} calm samples, post-update MSE={ship_mlp_mse:.4f} deg^2')


def run_ship_mlp(with_guard=True, use_gust=True):
    st = np.zeros(5)
    hist = [st.copy()]
    u_act = []
    times_ms = []
    guard_cnt = 0
    for k in range(N_ship):
        t0 = time.perf_counter()
        _, y, psi_d, r_d, da_d = st
        dc_obs = ship_current(k * Ts_ship) if use_gust else 0.0
        vy_obs = U_ship * np.sin(np.deg2rad(psi_d)) + dc_obs
        vy_calm = U_ship * np.sin(np.deg2rad(psi_d))
        u_raw = float(ship_mlp(np.array([[Y_REF - y, psi_d, r_d, vy_calm, da_d]]))[0, 0])
        if with_guard:
            # Rule-based envelope monitor & rate-clamped stabilizing PD backup (NOT a formal CBF certificate)
            psi_lim = float(np.clip(1.45 * (10.2 - y) - 2.35 * vy_obs, -12.0, 12.0))
            psi_eff = float(np.clip(2.4 * (Y_REF - y) - 2.35 * vy_obs, -12.0, psi_lim))
            if (psi_d > psi_lim and y > 7.0) or (abs(psi_d) > 12.5) or (y + 3.0 * vy_obs > 13.0):
                guard_cnt += 1
                u_cmd = float(np.clip(2.4 * (psi_eff - psi_d) - 3.6 * r_d, -DELTA_MAX, DELTA_MAX))
            else:
                u_cmd = float(np.clip(u_raw, -DELTA_MAX, DELTA_MAX))
            u_cmd = float(np.clip(u_cmd, da_d - MAX_STEP_D, da_d + MAX_STEP_D))
        else:
            u_cmd = u_raw
        times_ms.append((time.perf_counter() - t0) * 1000.0)
        st = step_ship(st, u_cmd, k * Ts_ship, use_gust=use_gust)
        u_act.append(st[4])
        hist.append(st.copy())
    return np.array(hist), np.array(u_act), np.array(times_ms), guard_cnt


# True HARD-Constrained Receding-Horizon SHIP MPC (Np = 30 => 15.0s lookahead covering full avoidance & transit)
Np_sh = 30
U_rad = U_ship * np.pi / 180.0
Ad_sh = np.array([
    [1.0, U_rad * Ts_ship, 0.5 * U_rad * Ts_ship**2],
    [0.0, 1.0, Ts_ship * (1.0 - Ts_ship / (2 * Tr))],
    [0.0, 0.0, np.exp(-Ts_ship / Tr)],
])
Bd_sh = np.array([0.0, 0.5 * (Kr / Tr) * Ts_ship**2, Kr * (1.0 - np.exp(-Ts_ship / Tr))])


def run_ship_mpc(budget_ms=100.0):
    st = np.zeros(5)
    hist = [st.copy()]
    u_act = []
    times_ms = []
    fb_cnt = 0
    A_pow = [np.eye(3)]
    for _ in range(Np_sh):
        A_pow.append(A_pow[-1] @ Ad_sh)
    Phi_y, Gam_y = np.zeros((Np_sh, 3)), np.zeros((Np_sh, Np_sh))
    Phi_psi, Gam_psi = np.zeros((Np_sh, 3)), np.zeros((Np_sh, Np_sh))
    for i in range(Np_sh):
        Phi_y[i], Phi_psi[i] = A_pow[i + 1][0], A_pow[i + 1][1]
        for j in range(i + 1):
            col = A_pow[i - j] @ Bd_sh
            Gam_y[i, j], Gam_psi[i, j] = col[0], col[1]
    C_diff = np.eye(Np_sh) - np.eye(Np_sh, k=-1)
    H = 2.0 * (2.0 * (Gam_y.T @ Gam_y) + 0.05 * (Gam_psi.T @ Gam_psi) + 0.012 * np.eye(Np_sh) + 0.22 * (C_diff.T @ C_diff))
    bounds = [(-DELTA_MAX, DELTA_MAX)] * Np_sh

    for k in range(N_ship):
        t0 = time.perf_counter()
        x_now_pos, y, psi_d, r_d, da_d = st
        x_now = np.array([y, psi_d, r_d])
        dc_est = ship_current(k * Ts_ship)
        d_drift = np.array([(i + 1) * Ts_ship * dc_est for i in range(Np_sh)])
        y_free = Phi_y @ x_now + d_drift
        psi_free = Phi_psi @ x_now
        f_lin = 2.0 * (2.0 * Gam_y.T @ (y_free - Y_REF) + 0.05 * Gam_psi.T @ psi_free)
        f_lin[0] -= 2.0 * 0.22 * da_d

        def obj(du):
            return 0.5 * float(du @ H @ du) + float(f_lin @ du) + 0.22 * da_d**2

        def rate_con(du):
            diffs = np.empty(Np_sh)
            diffs[0] = du[0] - da_d
            diffs[1:] = du[1:] - du[:-1]
            return np.concatenate([MAX_STEP_D - diffs, MAX_STEP_D + diffs])

        def hard_wall_con(du):
            # Strict hard corridor inequality: y_pred <= Y_WALL - 0.15 (zero slack!)
            return (Y_WALL - 0.15) - (y_free + Gam_y @ du)

        def hard_obs_con(du):
            # Hard circular shoal obstacle avoidance: dist^2 >= (R_OBS + 1.0)^2
            psi_p = psi_free + Gam_psi @ du
            x_p = x_now_pos + np.cumsum(U_ship * np.cos(np.deg2rad(psi_p)) * Ts_ship)
            y_p = y_free + Gam_y @ du
            return ((x_p - X_OBS) ** 2 + (y_p - Y_OBS) ** 2) - (R_OBS + 1.0) ** 2

        du0 = np.full(Np_sh, da_d)
        res = optimize.minimize(
            obj, du0, method='SLSQP', bounds=bounds,
            constraints=[
                {'type': 'ineq', 'fun': rate_con},
                {'type': 'ineq', 'fun': hard_wall_con},
                {'type': 'ineq', 'fun': hard_obs_con},
            ],
            options={'maxiter': 80, 'ftol': 1e-4},
        )
        dt_ms = (time.perf_counter() - t0) * 1000.0
        times_ms.append(dt_ms)
        if res.success and dt_ms <= budget_ms:
            u_cmd = float(res.x[0])
        else:
            fb_cnt += 1
            vy_now = U_ship * np.sin(np.deg2rad(psi_d)) + dc_est
            psi_safe = float(np.clip(1.45 * (10.0 - y) - 2.35 * vy_now, -12.0, 12.0))
            u_cmd = float(np.clip(2.4 * (psi_safe - psi_d) - 3.6 * r_d, da_d - MAX_STEP_D, da_d + MAX_STEP_D))
        st = step_ship(st, u_cmd, k * Ts_ship, use_gust=True)
        u_act.append(st[4])
        hist.append(st.copy())
    return np.array(hist), np.array(u_act), np.array(times_ms), fb_cnt


sh_bare, u_sh_bare, sh_bare_ms = run_ship_pid(anti_windup=False)
sh_aw, u_sh_aw, sh_aw_ms = run_ship_pid(anti_windup=True)
sh_aw_60s, _, _ = run_ship_pid(anti_windup=True, N_sim=120)
sh_mpc, u_sh_mpc, sh_mpc_ms, sh_mpc_fb = run_ship_mpc()
sh_mlp_calm, _, _, _ = run_ship_mlp(with_guard=False, use_gust=False)
sh_mlp_bare, u_sh_mlp_bare, sh_mlpb_ms, _ = run_ship_mlp(with_guard=False, use_gust=True)
sh_mlp_guard, u_sh_mlp_guard, sh_mlpg_ms, sh_mlpg_takeover = run_ship_mlp(with_guard=True, use_gust=True)
print(f'SHIP ABLATION: Bare-MLP calm_ymax={np.max(sh_mlp_calm[:,1]):.2f}m (safe) vs gust_ymax={np.max(sh_mlp_bare[:,1]):.2f}m (OOD) | AW-PID 60s y_end={sh_aw_60s[-1,1]:.2f}m')


def ship_stats(name, h, u, ms):
    ymax = float(np.max(h[:, 1]))
    margin = Y_WALL - ymax
    obs_dist = float(np.min(np.hypot(h[:, 0] - X_OBS, h[:, 1] - Y_OBS)) - R_OBS)
    ang_sat = float(np.sum(np.abs(u) >= 34.8) * Ts_ship)
    du = np.abs(np.diff(np.concatenate([[0.0], u]))) / Ts_ship
    rate_sat = float(np.sum(du >= 4.9) * Ts_ship)
    ju = float(np.sum(u**2) * Ts_ship)
    mean_ms = float(np.mean(ms))
    print(f'SHIP {name:9s}: ymax={ymax:5.2f}m, wall_margin={margin:+6.2f}m, obs_clear={obs_dist:+5.2f}m, angle_sat={ang_sat:4.1f}s, rate_sat={rate_sat:4.1f}s, Ju={ju:7.1f}, solve={mean_ms:.3f}ms')
    return margin, obs_dist, ang_sat + rate_sat, ju, mean_ms


st_sh = {
    'Bare-PID': ship_stats('Bare-PID', sh_bare, u_sh_bare, sh_bare_ms),
    'AW-PID': ship_stats('AW-PID', sh_aw, u_sh_aw, sh_aw_ms),
    'Hard-MPC': ship_stats('Hard-MPC', sh_mpc, u_sh_mpc, sh_mpc_ms),
    'Bare-MLP': ship_stats('Bare-MLP', sh_mlp_bare, u_sh_mlp_bare, sh_mlpb_ms),
    'Guard-MLP': ship_stats('Guard-MLP', sh_mlp_guard, u_sh_mlp_guard, sh_mlpg_ms),
}
print(f'SHIP MPC solve: mean={np.mean(sh_mpc_ms):.2f} ms, max={np.max(sh_mpc_ms):.2f} ms, fallback={sh_mpc_fb}/{N_ship} | Guard takeover={sh_mlpg_takeover}/{N_ship}')

# ==============================================================================
# Scenario B: Car Lab Slope Disturbance + +-50 deg Tip-Over + PWM Deadzone + 20ms Lag
# Exact unified dynamics: theta_ddot = 11.5 * rad2deg(sin(theta)) - 0.65 * theta_dot - 28.0 * u_eff + d_slope(t)
# |theta| < 50 deg tip-over redline, |u| <= 12.0 V, deadzone |u| <= 1.2 V, Ts = 0.02 s
# ==============================================================================
Ts_car = 0.02
N_car = 180
t_car = np.arange(N_car + 1) * Ts_car
THETA_FALL = 50.0
U_CAR_MAX = 12.0
DZ_CAR = 1.2
U_EFF_MAX = U_CAR_MAX


def car_deadzone_sat(u_in):
    u_s = float(np.clip(u_in, -U_CAR_MAX, U_CAR_MAX))
    if abs(u_s) <= DZ_CAR:
        return 0.0
    return (u_s - np.sign(u_s) * DZ_CAR) * (U_CAR_MAX / (U_CAR_MAX - DZ_CAR))


def inv_deadzone(u_eff_des):
    u_e = float(np.clip(u_eff_des, -U_CAR_MAX, U_CAR_MAX))
    if abs(u_e) < 0.05:
        return 0.0
    return float(np.sign(u_e) * (DZ_CAR + abs(u_e) * (U_CAR_MAX - DZ_CAR) / U_CAR_MAX))


def car_slope_dist(t, use_slope=True):
    if not use_slope:
        return 0.0
    return 308.0 if (0.30 <= t <= 0.75) else (28.0 if t > 0.75 else 0.0)


def step_car(st, u_delayed, t_now, use_slope=True):
    th, om = st
    sub = 4
    dt = Ts_car / sub
    u_eff = car_deadzone_sat(u_delayed)
    for _ in range(sub):
        ddth = 11.5 * np.rad2deg(np.sin(np.deg2rad(th))) - 0.65 * om - 28.0 * u_eff + car_slope_dist(t_now, use_slope)
        om += ddth * dt
        th += om * dt
        t_now += dt
    return np.array([th, om])


# Train Car MLP on flat-ground (use_slope=False) recovery episodes (600 samples)
rng_c = np.random.default_rng(11)
X_c_tr, Y_c_tr = [], []
for _ in range(15):
    st = np.array([rng_c.uniform(-10.0, 10.0), rng_c.uniform(-25.0, 25.0)])
    u_del = 0.0
    for k in range(40):
        th, om = st
        u_ex = float(np.clip(0.55 * th + 0.06 * om, -U_CAR_MAX, U_CAR_MAX))
        X_c_tr.append([th, om])
        Y_c_tr.append([u_ex])
        st = step_car(st, u_del, k * Ts_car, use_slope=False)
        u_del = u_ex
car_mlp, car_mlp_mse = train_mlp(np.array(X_c_tr), np.array(Y_c_tr), hidden=12, epochs=350, lr=0.03, seed=11)
print(f'CAR MLP trained on {len(X_c_tr)} flat samples, post-update MSE={car_mlp_mse:.4f} V^2')

# Discrete Car linear prediction matrices for true HARD-constrained MPC (Np_c = 8 => 0.16s horizon)
Np_c = 8
Ac_d = np.array([[1.0, Ts_car], [11.5 * Ts_car, 1.0 - 0.65 * Ts_car]])
Bc_d = np.array([0.0, -28.0 * Ts_car])
Dc_d = np.array([0.0, Ts_car])


def sim_car(mode, budget_ms=12.0, N_sim=N_car, use_slope=True):
    st = np.array([2.0, 0.0])
    hist = [st.copy()]
    u_delay = 0.0
    i_th = 0.0
    fell = False
    times_ms = []
    fb_cnt = 0
    guard_latched = False

    if mode == 'mpc':
        Ap = [np.eye(2)]
        for _ in range(Np_c):
            Ap.append(Ap[-1] @ Ac_d)
        Phi_th, Gam_th = np.zeros((Np_c, 2)), np.zeros((Np_c, Np_c))
        Phi_om, Gam_om = np.zeros((Np_c, 2)), np.zeros((Np_c, Np_c))
        Gam_d = np.zeros(Np_c)
        for i in range(Np_c):
            Phi_th[i], Phi_om[i] = Ap[i + 1][0], Ap[i + 1][1]
            acc_d = 0.0
            for j in range(i + 1):
                col = Ap[i - j] @ Bc_d
                Gam_th[i, j], Gam_om[i, j] = col[0], col[1]
                acc_d += (Ap[i - j] @ Dc_d)[0]
            Gam_d[i] = acc_d
        H_c = 2.0 * (2.5 * (Gam_th.T @ Gam_th) + 0.04 * (Gam_om.T @ Gam_om) + 0.02 * np.eye(Np_c))
        b_c = [(-U_CAR_MAX, U_CAR_MAX)] * Np_c

    for k in range(N_sim):
        th, om = st
        if abs(th) >= THETA_FALL:
            fell = True
            hist.append(np.array([np.sign(th) * THETA_FALL, 0.0]))
            continue
        t0 = time.perf_counter()
        if mode in ('bare_pid', 'aw_pid'):
            # True single-variable ablation: Routh-stable gains kp=1.60, kd=0.26, ki=5.0
            u_raw = 1.60 * th + 0.26 * om + 5.0 * i_th
            u_sat = np.clip(u_raw, -U_CAR_MAX, U_CAR_MAX)
            if mode == 'aw_pid':
                # Conditional integration + back-calculation anti-windup (kb=3.0)
                if abs(u_raw) > U_CAR_MAX and (th * u_raw > 0):
                    i_th += Ts_car * 3.0 * (u_sat - u_raw)
                else:
                    i_th += Ts_car * (th + 3.0 * (u_sat - u_raw))
                u_cmd = u_sat
            else:
                i_th += Ts_car * th
                u_cmd = u_raw
        elif mode == 'mpc':
            # One-step forward state accounting for 20ms actuator delay (deadline budget_ms = 12 ms < Ts = 20 ms)
            th1 = th + Ts_car * om
            d_est = car_slope_dist(k * Ts_car, use_slope)
            om1 = om + Ts_car * (11.5 * th - 0.65 * om - 28.0 * car_deadzone_sat(u_delay) + d_est)
            x1 = np.array([th1, om1])
            th_free = Phi_th @ x1 + Gam_d * d_est
            om_free = Phi_om @ x1
            f_c = 2.0 * (2.5 * Gam_th.T @ th_free + 0.04 * Gam_om.T @ om_free)

            def obj_c(ue):
                return 0.5 * float(ue @ H_c @ ue) + float(f_c @ ue)

            def tilt_hi(ue):
                return 25.0 - (th_free + Gam_th @ ue)

            def tilt_lo(ue):
                return (th_free + Gam_th @ ue) + 25.0

            res = optimize.minimize(obj_c, np.zeros(Np_c), method='SLSQP', bounds=b_c,
                                    constraints=[{'type': 'ineq', 'fun': tilt_hi}, {'type': 'ineq', 'fun': tilt_lo}],
                                    options={'maxiter': 50, 'ftol': 1e-4})
            dt_ms = (time.perf_counter() - t0) * 1000.0
            if res.success and dt_ms <= budget_ms:
                u_cmd = inv_deadzone(float(res.x[0]))
            else:
                fb_cnt += 1
                u_cmd = float(np.clip(1.60 * th + 0.26 * om + np.sign(th) * 1.2, -U_CAR_MAX, U_CAR_MAX))
        elif mode == 'mlp_guard':
            u_mlp = float(car_mlp(np.array([[th, om]]))[0, 0])
            if abs(th + 0.08 * om) > 4.0 or abs(th) > 4.0:
                guard_latched = True
            if guard_latched:
                fb_cnt += 1
                # Emergency safety takeover switches to latched AW-PID backup law
                u_raw = 1.60 * th + 0.26 * om + 5.0 * i_th
                u_sat = np.clip(u_raw, -U_CAR_MAX, U_CAR_MAX)
                if abs(u_raw) > U_CAR_MAX and (th * u_raw > 0):
                    i_th += Ts_car * 3.0 * (u_sat - u_raw)
                else:
                    i_th += Ts_car * (th + 3.0 * (u_sat - u_raw))
                u_cmd = u_sat
            else:
                u_cmd = float(np.clip(u_mlp, -U_CAR_MAX, U_CAR_MAX))
        else:  # mlp_bare
            u_cmd = float(np.clip(float(car_mlp(np.array([[th, om]]))[0, 0]), -U_CAR_MAX, U_CAR_MAX))
        times_ms.append((time.perf_counter() - t0) * 1000.0)

        st = step_car(st, u_delay, k * Ts_car, use_slope=use_slope)
        u_delay = u_cmd
        hist.append(st.copy())
    arr = np.array(hist)
    signed_peak = float(arr[int(np.argmax(np.abs(arr[:, 0]))), 0])
    return arr, fell, np.array(times_ms), fb_cnt, signed_peak


car_bare, f_bare, c_bare_ms, _, pk_bare = sim_car('bare_pid')
car_aw, f_aw, c_aw_ms, _, pk_aw = sim_car('aw_pid')
car_mpc, f_mpc, c_mpc_ms, c_mpc_fb, pk_mpc = sim_car('mpc')
car_mlp_flat, f_mlp_flat, _, _, pk_mlp_flat = sim_car('mlp_bare', use_slope=False)
car_mlp_bare, f_mlp_b, c_mlpb_ms, _, pk_mlp_bare = sim_car('mlp_bare')
car_mlp_guard, f_mlp_g, c_mlpg_ms, c_mlpg_fb, pk_mlp_guard = sim_car('mlp_guard')

# 30s long-horizon stability verification (no delayed tip-over)
car_aw_30, f_aw30, _, _, pk_aw30 = sim_car('aw_pid', N_sim=1500)
car_mpc_30, f_mpc30, _, _, pk_mpc30 = sim_car('mpc', N_sim=1500)
car_guard_30, f_g30, _, _, pk_g30 = sim_car('mlp_guard', N_sim=1500)
print(f'CAR 30s VERIFY: AW-PID end={car_aw_30[-1,0]:+.4f}(fell={f_aw30}), MPC end={car_mpc_30[-1,0]:+.4f}(fell={f_mpc30}), Guard-MLP end={car_guard_30[-1,0]:+.4f}(fell={f_g30})')
print(f'CAR FLAT BASELINE (use_slope=False): Bare-MLP peak={pk_mlp_flat:+.2f} deg (fell={f_mlp_flat})')

for nm, pk, arr, fl, ms in [('Bare-PID', pk_bare, car_bare, f_bare, c_bare_ms), ('AW-PID', pk_aw, car_aw, f_aw, c_aw_ms),
                            ('Hard-MPC', pk_mpc, car_mpc, f_mpc, c_mpc_ms), ('Bare-MLP', pk_mlp_bare, car_mlp_bare, f_mlp_b, c_mlpb_ms),
                            ('Guard-MLP', pk_mlp_guard, car_mlp_guard, f_mlp_g, c_mlpg_ms)]:
    print(f'CAR {nm:9s}: signed_peak={pk:+6.2f} deg, margin={THETA_FALL-abs(pk):+6.2f} deg, end={arr[-1,0]:+6.2f}, fell={fl}, solve={np.mean(ms):.3f}ms')
print(f'CAR MPC solve: mean={np.mean(c_mpc_ms):.2f} ms, max={np.max(c_mpc_ms):.2f} ms, fallback={c_mpc_fb}/{N_car} | Guard takeover={c_mlpg_fb}/{N_car}')

# ==============================================================================
# Fig 1: Conflict Scenarios A, Saturation/Energy & Scenario B Fair Comparison
# ==============================================================================
fig, axes = plt.subplots(1, 3, figsize=(15.4, 4.7))

ax = axes[0]
ax.plot(t_ship, sh_aw[:, 1], color='#2563eb', lw=2.0, label=f'回算抗饱和 PID (壁余量 {st_sh["AW-PID"][0]:+.2f} m)')
ax.plot(t_ship, sh_mpc[:, 1], color='#16a34a', lw=2.1, label=f'硬约束 MPC (壁余量 {st_sh["Hard-MPC"][0]:+.2f} m)')
ax.plot(t_ship, sh_mlp_guard[:, 1], color='#d97706', lw=1.9, label=f'规则护航 MLP (壁余量 {st_sh["Guard-MLP"][0]:+.2f} m)')
ax.plot(t_ship, sh_bare[:, 1], color='#dc2626', ls='--', lw=1.6, label=f'无抗饱和裸 PID (越界 {np.max(sh_bare[:,1]):.2f} m)')
ax.plot(t_ship, sh_mlp_bare[:, 1], color='#7c3aed', ls=':', lw=1.7, label=f'无护航裸 MLP (越界 {np.max(sh_mlp_bare[:,1]):.2f} m)')
ax.axhline(Y_WALL, color='#991b1b', ls='--', lw=1.4, label=f'狭窄航道硬边界 {Y_WALL:.1f} m')
ax.axvspan(6.0, 20.0, color='#fef3c7', alpha=0.35)
ax.text(6.4, 1.8, '突发横流 +0.50 m/s\n障碍物 (55, 0) R=5.5m', fontsize=7.5, color='#92400e')
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('航道横向偏移 $y(t)$ (m)')
ax.set_title('(a) 冲突 A：MASS 避碰与横流突扰航迹对照')
y_hi = max(18.5, float(np.max(sh_mlp_bare[:, 1])), float(np.max(sh_bare[:, 1])))
y_lo = min(-1.5, float(np.min(sh_mlp_bare[:, 1])), float(np.min(sh_aw[:, 1])))
ax.set_ylim(y_lo - 1.2, y_hi + 2.8)
ax.legend(loc='upper left', fontsize=6.9)
ax.grid(alpha=0.25)

ax = axes[1]
names_b = ['AW-PID', 'Hard-MPC', 'Guard-MLP', 'Bare-PID', 'Bare-MLP']
keys_b = ['AW-PID', 'Hard-MPC', 'Guard-MLP', 'Bare-PID', 'Bare-MLP']
sat_durs = [st_sh[k][2] for k in keys_b]
ju_vals = [st_sh[k][3] / 1000.0 for k in keys_b]
xb = np.arange(len(names_b))
w_bar = 0.36
b1 = ax.bar(xb - w_bar / 2, sat_durs, width=w_bar, color='#2563eb', label='总饱和时长 (舵角+舵速, s)')
ax2 = ax.twinx()
b2 = ax2.bar(xb + w_bar / 2, ju_vals, width=w_bar, color='#f59e0b', label=r'控制能耗 $J_u/1000$')
for rect in b1:
    ax.text(rect.get_x() + rect.get_width() / 2, rect.get_height() + 0.6, f'{rect.get_height():.1f}', ha='center', fontsize=7.4, color='#1e3a8a')
for rect in b2:
    ax2.text(rect.get_x() + rect.get_width() / 2, rect.get_height() + 0.3, f'{rect.get_height():.1f}', ha='center', fontsize=7.4, color='#92400e')
ax.set_xticks(xb)
ax.set_xticklabels(['抗饱和\nPID', '硬约束\nMPC', '规则护航\nMLP', '裸无抗饱\nPID', '裸无护航\nMLP'], fontsize=7.6)
ax.set_ylabel('执行器饱和持续时间 (s)', color='#2563eb')
ax2.set_ylabel(r'控制能耗 $J_u / 10^3$ (deg$^2\cdot$s)', color='#b45309')
ax.set_ylim(0, max(sat_durs) * 1.22)
ax2.set_ylim(0, max(ju_vals) * 1.22)
ax.set_title('(b) 同工况舵角/舵速饱和耗时与控制能耗比较')
h1, l1 = ax.get_legend_handles_labels()
h2, l2 = ax2.get_legend_handles_labels()
ax.legend(h1 + h2, l1 + l2, loc='upper left', fontsize=7.2)
ax.grid(axis='y', alpha=0.25)

ax = axes[2]
ax.plot(t_car, car_aw[:, 0], color='#2563eb', lw=2.0, label=f'抗饱和内环 (峰值 {pk_aw:+.2f}°)')
ax.plot(t_car, car_mpc[:, 0], color='#16a34a', lw=2.1, label=f'Np=8 硬约束 MPC (峰值 {pk_mpc:+.2f}°)')
ax.plot(t_car, car_mlp_guard[:, 0], color='#d97706', lw=1.9, label=f'规则护航 MLP (峰值 {pk_mlp_guard:+.2f}°)')
ax.plot(t_car, car_bare[:, 0], color='#dc2626', ls='--', lw=1.6, label=f'无抗饱和裸 PID ({pk_bare:+.2f}° 倾倒)')
ax.plot(t_car, car_mlp_bare[:, 0], color='#7c3aed', ls=':', lw=1.7, label=f'无护航裸 MLP ({pk_mlp_bare:+.2f}° 倾倒)')
ax.axhline(THETA_FALL, color='#991b1b', ls='--', lw=1.4, label='物理倾倒红线 ±50°')
ax.axhline(-THETA_FALL, color='#991b1b', ls='--', lw=1.4)
idx_b_fall = int(np.argmax(np.abs(car_bare[:, 0]) >= THETA_FALL))
idx_m_fall = int(np.argmax(np.abs(car_mlp_bare[:, 0]) >= THETA_FALL))
ax.scatter([t_car[idx_b_fall]], [car_bare[idx_b_fall, 0]], color='#dc2626', s=42, zorder=6)
ax.scatter([t_car[idx_m_fall]], [car_mlp_bare[idx_m_fall, 0]], color='#7c3aed', s=42, zorder=6)
ax.annotate(f'{pk_bare:+.2f}°', xy=(t_car[idx_b_fall], car_bare[idx_b_fall, 0]), xytext=(t_car[idx_b_fall] + 0.10, -45.5), fontsize=7.2, color='#dc2626', fontweight='bold')
ax.annotate(f'{pk_mlp_bare:+.2f}°', xy=(t_car[idx_m_fall], car_mlp_bare[idx_m_fall, 0]), xytext=(t_car[idx_m_fall] - 0.55, 42.5), fontsize=7.2, color='#7c3aed', fontweight='bold')
ax.axvspan(0.30, 0.75, color='#fee2e2', alpha=0.35)
ax.text(0.85, 29.0, '过载斜坡 + 死区 + 20ms 滞后', fontsize=7.3, color='#991b1b')
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('车身倾角 $\\theta(t)$ (deg)')
ax.set_title('(c) 冲突 B：Car Lab 斜坡与 $\\pm 50^\\circ$ 倾倒硬边界')
ax.set_ylim(-58, 86)
ax.legend(loc='upper right', fontsize=6.4, framealpha=0.94, ncol=2)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-4-fig-01-mass-conflict-comparison')

# ==============================================================================
# Fig 2: Unified Multi-Metric Matrix & Assessment 7 Safety Gate Workflow
# ==============================================================================
fig, axes = plt.subplots(1, 2, figsize=(15.6, 5.2), gridspec_kw={'width_ratios': [1.18, 1.02]})

ax = axes[0]
ax.axis('off')
rows = [
    ['航道余量 / 避障净距',
     f'{st_sh["AW-PID"][0]:+.2f} / {st_sh["AW-PID"][1]:+.2f} m',
     f'{st_sh["Hard-MPC"][0]:+.2f} / {st_sh["Hard-MPC"][1]:+.2f} m',
     f'{st_sh["Guard-MLP"][0]:+.2f} / {st_sh["Guard-MLP"][1]:+.2f} m',
     f'{st_sh["Bare-PID"][0]:+.2f} / {st_sh["Bare-PID"][1]:+.2f} m',
     f'{st_sh["Bare-MLP"][0]:+.2f} / {st_sh["Bare-MLP"][1]:+.2f} m'],
    ['Car 带符号倾角峰 (±50°)',
     f'{pk_aw:+.2f}° (回稳)',
     f'{pk_mpc:+.2f}° (安全)',
     f'{pk_mlp_guard:+.2f}° (接管)',
     f'{pk_bare:+.2f}° (倾倒)',
     f'{pk_mlp_bare:+.2f}° (倾倒)'],
    ['SHIP 饱和时长 / 能耗',
     f'{st_sh["AW-PID"][2]:.1f}s / {st_sh["AW-PID"][3]/1e3:.1f}k',
     f'{st_sh["Hard-MPC"][2]:.1f}s / {st_sh["Hard-MPC"][3]/1e3:.1f}k',
     f'{st_sh["Guard-MLP"][2]:.1f}s / {st_sh["Guard-MLP"][3]/1e3:.1f}k',
     f'{st_sh["Bare-PID"][2]:.1f}s / {st_sh["Bare-PID"][3]/1e3:.1f}k',
     f'{st_sh["Bare-MLP"][2]:.1f}s / {st_sh["Bare-MLP"][3]/1e3:.1f}k'],
    ['单拍耗时(ms)\n接管/降级(船,车)',
     f'{st_sh["AW-PID"][4]:.3f}/{np.mean(c_aw_ms):.3f}\n0/60, 0/180',
     f'{st_sh["Hard-MPC"][4]:.2f}/{np.mean(c_mpc_ms):.2f}\n降级 {sh_mpc_fb}/60, {c_mpc_fb}/180',
     f'{st_sh["Guard-MLP"][4]:.3f}/{np.mean(c_mlpg_ms):.3f}\n接管 {sh_mlpg_takeover}/60, {c_mlpg_fb}/180',
     f'{st_sh["Bare-PID"][4]:.3f}/{np.mean(c_bare_ms):.3f}\n双场景失控',
     f'{st_sh["Bare-MLP"][4]:.3f}/{np.mean(c_mlpb_ms):.3f}\nOOD 双越界'],
    ['样本依赖与风险',
     '0样本\n需防参数漂移',
     '0样本\n含墙/障硬约束',
     '960/600样本\n规则监控非CBF',
     '0样本\n无防卷绕单消融',
     '960/600样本\nOOD 失稳越界'],
]
cols = ['量化维度', '回算 AW-PID', '硬约束 MPC', '规则护航 MLP', '裸 Bare-PID', '裸 Bare-MLP']
tbl = ax.table(cellText=rows, colLabels=cols, loc='center', cellLoc='center', colWidths=[0.20, 0.16, 0.16, 0.16, 0.16, 0.16])
tbl.auto_set_font_size(False)
tbl.set_fontsize(6.8)
tbl.scale(1.0, 2.75)
for (r, c), cell in tbl.get_celld().items():
    if r == 0:
        cell.set_facecolor('#1e3a8a')
        cell.set_text_props(color='white', fontweight='bold')
    elif c in (4, 5) and r in (1, 2):
        cell.set_facecolor('#fef2f2')
    elif r % 2 == 1:
        cell.set_facecolor('#f8fafc')
ax.set_title('(a) 独立六列全指标实算对照矩阵（单变量消融 + 裸 MLP 单列）', pad=8)

ax = axes[1]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
flow = [
    (0.4, 7.85, 9.2, 1.55, '#eff6ff', '#2563eb', '1. 学生独立完成同工况多路线实算比较 (CO3)\n锁死初态/干扰/硬限幅，定量比对余量、障碍距、饱和时长与降级率'),
    (0.4, 5.55, 9.2, 1.55, '#fffbeb', '#d97706', '2. AI 针对实算对照输出风险漏洞审计提示\n刻意包含典型缺陷建议（如放开舵速限位、取消 MPC 降级或裸网络直驱）'),
    (0.4, 3.25, 9.2, 1.55, '#fef2f2', '#dc2626', '3. 学生逐项核验并驳回不安全 AI 建议 (CO5)\n列明违反物理红线、定量反例证据、替代保护与残余风险'),
    (0.4, 0.95, 9.2, 1.55, '#f0fdf4', '#16a34a', '4. 签署最终安全裁决与人工接管条件 (CO3 2.0 + CO5 2.0)\n证据直接复用至范式思辨擂台、阶段三精简报告与元宇宙答辩'),
]
for x, y, w, h, fc, ec, txt in flow:
    ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.14', fc=fc, ec=ec, lw=1.5))
    ax.text(x + w / 2, y + h / 2, txt, ha='center', va='center', fontsize=7.9, color='#111827', linespacing=1.4)
for y0, y1 in [(7.85, 7.1), (5.55, 4.8), (3.25, 2.5)]:
    ax.annotate('', xy=(5.0, y1), xytext=(5.0, y0), arrowprops=dict(arrowstyle='->', color='#334155', lw=1.6))
ax.set_title('(b) 考核 7 安全优先裁决四步闭环与课外三段复用链路')

fig.tight_layout()
save_fig(fig, '5-4-fig-02-route-tradeoff-and-safety-gate')
print('5-4 upgraded figures generated cleanly.')
