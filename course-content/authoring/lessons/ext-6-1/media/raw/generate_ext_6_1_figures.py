import os
import numpy as np
from scipy import linalg, signal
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


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


# ==============================================================================
# Fig 1: Kalman Decomposition & Sampling Controllability Loss (SISO vs MIMO)
# ==============================================================================
A_d = np.diag([-1.0, -2.0, 1.0])
B_d = np.array([[1.0], [1.0], [0.0]])
C_d = np.array([[1.0, 0.0, 1.0]])
Qc_d = np.hstack([B_d, A_d @ B_d, (A_d @ A_d) @ B_d])
Qo_d = np.vstack([C_d, C_d @ A_d, C_d @ (A_d @ A_d)])
print(f'3D decomp ranks: rank(Qc)={np.linalg.matrix_rank(Qc_d)}, rank(Qo)={np.linalg.matrix_rank(Qo_d)}')

# Sampling loss for undamped oscillator w_n=1: A_osc=[[0,1],[-1,0]], B_siso=[[0],[1]], B_mimo=I2
A_osc = np.array([[0.0, 1.0], [-1.0, 0.0]])
B_siso = np.array([[0.0], [1.0]])
Ts_grid = np.linspace(0.2, 2.2 * np.pi, 320)
min_sv_siso, min_sv_mimo = [], []
for T in Ts_grid:
    G = linalg.expm(A_osc * T)
    # exact ZOH input matrix H = int_0^T exp(A tau) dtau @ B = A^-1 (G - I) B
    H_mat = np.array([[np.sin(T), 1.0 - np.cos(T)], [np.cos(T) - 1.0, np.sin(T)]])
    H_siso = H_mat @ B_siso
    Qc_s = np.hstack([H_siso, G @ H_siso])
    sv_s = np.linalg.svd(Qc_s, compute_uv=False)[-1]
    min_sv_siso.append(sv_s)
    sv_m = np.linalg.svd(H_mat, compute_uv=False)[-1]
    min_sv_mimo.append(sv_m)

# Rank assertions at T = pi/2, pi, 2*pi (tol=1e-12)
for lbl, Tp in [('pi/2', np.pi / 2), ('pi', np.pi), ('2pi', 2.0 * np.pi)]:
    G_t = linalg.expm(A_osc * Tp)
    H_t = np.array([[np.sin(Tp), 1.0 - np.cos(Tp)], [np.cos(Tp) - 1.0, np.sin(Tp)]])
    h_t = H_t @ B_siso
    Qc_t = np.hstack([h_t, G_t @ h_t])
    rk_s = int(np.linalg.matrix_rank(Qc_t, tol=1e-12))
    rk_m = int(np.linalg.matrix_rank(H_t, tol=1e-12))
    print(f'Sampling check T={lbl}: rank(Qc_SISO)={rk_s}, rank(H_MIMO)={rk_m}, det(H)={np.linalg.det(H_t):.3e}')
    if lbl == 'pi/2':
        assert rk_s == 2 and rk_m == 2
    elif lbl == 'pi':
        assert rk_s == 1 and rk_m == 2
    elif lbl == '2pi':
        assert rk_s == 0 and rk_m == 0

fig, axes = plt.subplots(1, 2, figsize=(14.6, 4.7))

ax = axes[0]
t_dec = np.linspace(0, 4.5, 300)
# Step input u=1, initial hidden unstable state x3(0)=0.05 vs output y=x1+x3
x1_dec = 1.0 - np.exp(-t_dec)
x2_dec = 0.5 * (1.0 - np.exp(-2.0 * t_dec))
x3_hid = 0.04 * np.exp(1.0 * t_dec)
y_tot = x1_dec + x3_hid
ax.plot(t_dec, x1_dec, color='#2563eb', lw=2.0, label=r'能控能观模态 $x_1(t)$ ($s=-1$, 传函 $\frac{1}{s+1}$)')
ax.plot(t_dec, x2_dec, color='#16a34a', ls='--', lw=1.8, label=r'能控不能观模态 $x_2(t)$ ($s=-2$, 被 $C$ 隐去)')
ax.plot(t_dec, x3_hid, color='#dc2626', lw=2.0, label=r'不能控隐藏不稳定模态 $x_3(t)=0.04e^t$ ($s=+1$)')
ax.plot(t_dec, y_tot, color='#111827', ls=':', lw=1.8, label=r'实际输出 $y(t)=x_1+x_3$（最小实现掩盖发散）')
ax.text(0.15, 2.35, r'$\mathrm{rank}(\mathcal{Q}_c)=2,\;\mathrm{rank}(\mathcal{Q}_o)=2$' + '\n最小实现仅 1 阶，不能控能观子空间不可忽视',
        fontsize=8.0, bbox=dict(boxstyle='round,pad=0.25', fc='#fef2f2', ec='#dc2626', lw=0.8))
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('状态与输出分量')
ax.set_title('(a) 三维卡尔曼分解：最小实现 $1/(s+1)$ 与隐藏不稳定模态')
ax.legend(loc='upper left', fontsize=7.2)
ax.grid(alpha=0.25)

ax = axes[1]
ax.plot(Ts_grid / np.pi, min_sv_siso, color='#dc2626', lw=2.0, label=r'SISO 奇异值 $\sigma_{\min}(\mathcal{Q}_c^d)$')
ax.plot(Ts_grid / np.pi, min_sv_mimo, color='#16a34a', ls='--', lw=2.0, label=r'MIMO ($\mathbf{B}=\mathbf{I}_2$) $\sigma_{\min}(\mathbf{H})$ ($T=\pi$ 满秩 $2$, $T=2\pi$ 均降为 $0$)')
for Tp, nm, (dx, dy) in [
    (0.5, r'$T=\pi/2$' + '\n均满秩 2', (-0.28, -0.35)),
    (1.0, r'$T=\pi$' + '\nSISO 降为 1 (MIMO 仍为 2)', (-0.22, 0.25)),
    (2.0, r'$T=2\pi$' + '\n能控秩均归 0', (-0.34, 0.25)),
]:
    idx = np.argmin(np.abs(Ts_grid / np.pi - Tp))
    ax.scatter([Tp], [min_sv_siso[idx]], color='#991b1b', s=55, zorder=5)
    ax.annotate(nm, xy=(Tp, min_sv_siso[idx]), xytext=(Tp + dx, min_sv_siso[idx] + dy), fontsize=7.6, fontweight='bold', color='#7f1d1d',
                bbox=dict(boxstyle='round,pad=0.18', fc='white', ec='none', alpha=0.82))
ax.set_xlabel(r'采样周期归一化 $T / \pi$ ($\omega_n=1$ rad/s)')
ax.set_ylabel('能控阵最小奇异值')
ax.set_title(r'(b) 采样失秩边界：$T=\pi$ 仅 SISO 失秩 vs $T=2\pi$ 能控秩均归 0')
ax.legend(loc='upper right', fontsize=7.5)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, 'ext-6-1-fig-01-decomposition-and-sampling-loss')

# ==============================================================================
# Fig 2: State Feedback + Integral Augmentation, Separation Principle (4 vs 3 poles) & SRL vs ARE
# Benchmark: A = [[0, 1], [-2, -3]], B = [[0], [1]], C = [[1, 0]]
# ==============================================================================
A_b = np.array([[0.0, 1.0], [-2.0, -3.0]])
B_b = np.array([[0.0], [1.0]])
C_b = np.array([[1.0, 0.0]])
# State feedback K=[4, 2] places poles at {-2, -3} since (s+2)(s+3)=s^2+5s+6 -> s^2+(3+k2)s+(2+k1) -> k1=4, k2=2
K_b = np.array([[4.0, 2.0]])
Nr_nom = -1.0 / float((C_b @ np.linalg.inv(A_b - B_b @ K_b) @ B_b)[0, 0])  # = 6.0
# Perturbed B -> 1.2*B
B_pert = 1.2 * B_b
Nr_re = -1.0 / float((C_b @ np.linalg.inv(A_b - B_pert @ K_b) @ B_pert)[0, 0])
yinf_pert = float(-(C_b @ np.linalg.inv(A_b - B_pert @ K_b) @ B_pert)[0, 0] * Nr_nom)
# Integral augmentation: dot_z = r - y = r - Cx -> A_a = [[0,1,0],[-2,-3,0],[-1,0,0]], B_a = [[0],[1],[0]], B_r = [[0],[0],[1]]
# u = -K_a [x; z] with K_a = [24, 6, -24] -> poles {-2, -3, -4}: (s+2)(s+3)(s+4)=s^3+9s^2+26s+24
# Check: det(sI - (A_a - B_a K_a)): [-k1_i] row2: -(2+24)=-26, -(3+6)=-9, +24
A_aug = np.array([[0.0, 1.0, 0.0], [-2.0, -3.0, 0.0], [-1.0, 0.0, 0.0]])
B_aug_nom = np.array([[0.0], [1.0], [0.0]])
B_aug_pert = np.array([[0.0], [1.2], [0.0]])
B_ref = np.array([[0.0], [0.0], [1.0]])
K_aug = np.array([[24.0, 6.0, -24.0]])
print(f'Benchmark Nr_nom={Nr_nom:.5f}, yinf_pert={yinf_pert:.5f}, Nr_re={Nr_re:.5f}')
print('Aug poles (nom):', np.linalg.eigvals(A_aug - B_aug_nom @ K_aug))
print('Aug poles (pert):', np.linalg.eigvals(A_aug - B_aug_pert @ K_aug))

t_st = np.linspace(0, 5.0, 400)
_, y_sf_nom = signal.step(signal.StateSpace(A_b - B_b @ K_b, B_b * Nr_nom, C_b, [[0.0]]), T=t_st)
_, y_sf_pert = signal.step(signal.StateSpace(A_b - B_pert @ K_b, B_pert * Nr_nom, C_b, [[0.0]]), T=t_st)
_, y_int_nom = signal.step(signal.StateSpace(A_aug - B_aug_nom @ K_aug, B_ref, [[1.0, 0.0, 0.0]], [[0.0]]), T=t_st)
_, y_int_pert = signal.step(signal.StateSpace(A_aug - B_aug_pert @ K_aug, B_ref, [[1.0, 0.0, 0.0]], [[0.0]]), T=t_st)

# (b) Full-order (4 poles: -2,-3,-8,-9) vs Reduced-order (3 poles: -2,-3,-8) observer
# Full-order L placing eig(A - L C) = {-8, -9}: (s+8)(s+9)=s^2+17s+72 -> l1=17-3=14, l2=72-2-3*14=28
L_full = np.array([[14.0], [28.0]])
# Reduced-order observer for unmeasured x2 (n=2, m=1): z_dot = F_r z + G_r y + H_r u, F_r = -8 -> l_r = 5 (since -3 - l_r = -8)
# Let z = x2 - l_r*x1, l_r = 5: x2_hat = z + 5*x1; dot_z = (-2 x1 - 3 x2 + u) - 5 x2 = -2 x1 - 8(z + 5 x1) + u = -8 z - 42 x1 + u
# Verify combined 3x3 matrix eigenvalues!
A_comb_full = np.block([[A_b - B_b @ K_b, B_b @ K_b], [np.zeros((2, 2)), A_b - L_full @ C_b]])
eig_full = np.sort(np.real(np.linalg.eigvals(A_comb_full)))
print('Full-order combined poles (4):', np.sort_complex(np.linalg.eigvals(A_comb_full)))
assert np.max(np.abs(eig_full - np.array([-9.0, -8.0, -3.0, -2.0]))) < 1e-10
# Note: u = -k1*x1 - k2*(x2 - e_z) = -4*x1 - 2*x2 + 2*e_z => dot_x2 = -6*x1 - 5*x2 + 2*e_z
A_comb_red = np.array([
    [0.0, 1.0, 0.0],
    [-2.0 - K_b[0, 0], -3.0 - K_b[0, 1], +K_b[0, 1]],
    [0.0, 0.0, -8.0]  # error dyn dot_e_z = -8 e_z
])
eig_red = np.sort(np.real(np.linalg.eigvals(A_comb_red)))
print('Reduced-order combined poles (3):', np.sort_complex(np.linalg.eigvals(A_comb_red)))
assert np.max(np.abs(eig_red - np.array([-8.0, -3.0, -2.0]))) < 1e-10
# Simulate x(0)=[1.0, -0.5], xhat(0)=[0, 0] -> error e(0)=[1.0, -0.5] (full) and e_z(0) = x2(0) - 5*x1(0) = -5.5 (if z(0)=0 -> x2_hat(0)=5) or z(0)=-5 -> x2_hat(0)=0!
dt_o = 0.005
t_o = np.arange(0, 2.5 + dt_o, dt_o)
# Full order exact error norm via matrix exponential (e0 = x(0) - xhat(0) = [1.0, -0.5])
e0_full = np.array([1.0, -0.5])
ef_norm = [float(np.linalg.norm(linalg.expm((A_b - L_full @ C_b) * ti) @ e0_full)) for ti in t_o]
# Reduced order sim (z(0) = -5*x1(0) so x2_hat(0) = 0 matches initial guess x2_hat=0)
xr, zr = np.array([1.0, -0.5]), -5.0 * 1.0
er_abs = []
for _ in t_o:
    x2h = zr + 5.0 * xr[0]
    er_abs.append(abs(xr[1] - x2h))
    u = float(-K_b[0, 0] * xr[0] - K_b[0, 1] * x2h)
    xr_next = xr + dt_o * (A_b @ xr + B_b.flatten() * u)
    zr = zr + dt_o * (-8.0 * zr - 42.0 * xr[0] + u)
    xr = xr_next

# (c) SRL vs ARE polynomial coefficient max error
rhos = [0.1, 1.0, 2.25, 10.0]
poly_errs = []
for rho in rhos:
    P_are = linalg.solve_continuous_are(A_b, B_b, rho * (C_b.T @ C_b), np.array([[1.0]]))
    K_are = B_b.T @ P_are
    p_are = np.poly(A_b - B_b @ K_are)
    srl_roots = np.roots([1.0, 0.0, -5.0, 0.0, 4.0 + rho])
    lhp_roots = srl_roots[np.real(srl_roots) < 0]
    p_srl = np.real(np.poly(lhp_roots))
    err = float(np.max(np.abs(p_are - p_srl)))
    poly_errs.append(err)
    print(f'SRL vs ARE rho={rho}: poly_max_err={err:.3e}, root_err={np.max(np.abs(np.sort_complex(np.linalg.eigvals(A_b - B_b @ K_are)) - np.sort_complex(lhp_roots))):.3e}')

fig, axes = plt.subplots(1, 3, figsize=(15.4, 4.6))

ax = axes[0]
ax.plot(t_st, y_sf_nom, color='#2563eb', lw=2.0, label='状态反馈+前馈 $N_r=6$ (名义 $y_\\infty=1$)')
ax.plot(t_st, y_sf_pert, color='#dc2626', ls='--', lw=2.0, label=f'$\\mathbf{{B}}\\mapsto 1.2\\mathbf{{B}}$ 前馈失准 ($y_\\infty={yinf_pert:.5f}$)')
ax.plot(t_st, y_int_nom, color='#16a34a', lw=1.9, label='积分增广 (名义 $y_\\infty=1$)')
ax.plot(t_st, y_int_pert, color='#d97706', ls='-.', lw=2.0, label='积分增广 ($\\mathbf{B}\\mapsto 1.2\\mathbf{B}$ 仍无静差)')
ax.axhline(1.0, color='#64748b', ls=':', lw=1.0)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('阶跃输出 $y(t)$')
ax.set_title('(a) 前馈增益摄动误差 vs 积分增广零静差')
ax.legend(loc='lower right', fontsize=7.0)
ax.grid(alpha=0.25)

ax = axes[1]
ax.plot(t_o, ef_norm, color='#2563eb', lw=2.0, label='全维观测器误差 $\\|x-\\hat{x}\\|_2$ (4 极点 $\\{-2,-3,-8,-9\\}$)')
ax.plot(t_o, er_abs, color='#16a34a', ls='--', lw=2.0, label='降维观测器速度误差 $|x_2-\\hat{x}_2|$ (3 极点 $\\{-2,-3,-8\\}$)')
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('观测重构误差幅值')
ax.set_title('(b) 分离原理：全维 (2n) vs 降维 (2n-m) 阶收敛')
ax.legend(loc='upper right', fontsize=7.1)
ax.grid(alpha=0.25)

ax = axes[2]
ax.bar([f'$\\rho={r}$' for r in rhos], [max(e, 1e-16) for e in poly_errs], color=['#2563eb', '#16a34a', '#d97706', '#7c3aed'], width=0.52)
ax.set_yscale('log')
ax.axhline(1e-13, color='#dc2626', ls='--', lw=1.3, label='验证门槛 $10^{-13}$')
ax.set_ylim(1e-17, 1e-11)
ax.set_ylabel('特征多项式系数最大偏差 (log)')
ax.set_title('(c) SRL 与 ARE 最优极点多项式一致性 (<1e-13)')
ax.text(0.05, 0.85, '注：$\\rho=2.25$ 处重根 $-1.581$ 仅逐根敏感 ($\\sim 10^{-8}$)\n统一比多项式系数达机械精度', transform=ax.transAxes, fontsize=7.6,
        bbox=dict(boxstyle='round,pad=0.25', fc='#fffbeb', ec='#d97706', lw=0.8))
ax.legend(loc='lower right', fontsize=7.5)
ax.grid(axis='y', alpha=0.25)

fig.tight_layout()
save_fig(fig, 'ext-6-1-fig-02-pole-placement-observer-integral')

# ==============================================================================
# Fig 3: Aircraft Pitch Multi-Loop & Satellite Nonlinear Attitude Unified Benchmark
# ==============================================================================
# (a) Aircraft pitch: q/delta = b/(s+a) = 1/(s+1), inner rate feedback kq=2 -> outer PI Kp=2, Ki in {1, 6, 7}
# Char poly: s^3 + (1+2)s^2 + 2s + Ki = s^3 + 3s^2 + 2s + Ki
t_ac = np.linspace(0, 12.0, 500)
fig, axes = plt.subplots(1, 3, figsize=(15.4, 4.6))

# (a1) Aircraft root locus vs Ki: s^3 + 3s^2 + 2s + Ki = 0
ax = axes[0]
ki_grid = np.concatenate([np.linspace(0.0, 2.0, 250), np.linspace(2.0, 10.0, 200)])
rl_branches = np.array([np.roots([1.0, 3.0, 2.0, k]) for k in ki_grid])
# Sort branches consistently step-by-step for clean plotting
sorted_rl = np.zeros_like(rl_branches)
sorted_rl[0] = rl_branches[0][np.argsort(np.real(rl_branches[0]))]
for i in range(1, len(ki_grid)):
    used = []
    for j in range(3):
        dists = [abs(rl_branches[i][m] - sorted_rl[i-1][j]) if m not in used else 1e9 for m in range(3)]
        best_m = int(np.argmin(dists))
        used.append(best_m)
        sorted_rl[i][j] = rl_branches[i][best_m]
for j in range(3):
    ax.plot(np.real(sorted_rl[:, j]), np.imag(sorted_rl[:, j]), color='#334155', lw=1.7)
ax.axvline(0.0, color='#94a3b8', ls='--', lw=1.1)
ax.axhline(0.0, color='#94a3b8', ls=':', lw=0.9)
for Ki, col, mk, lbl in [
    (1.0, '#16a34a', 'o', '$K_i=1$ (LHP 稳定)'),
    (6.0, '#d97706', 's', '$K_i=6$ (临界 $\\pm j\\sqrt{2}$)'),
    (7.0, '#dc2626', '^', '$K_i=7$ (RHP 失稳)'),
]:
    rts = np.roots([1.0, 3.0, 2.0, Ki])
    ax.scatter(np.real(rts), np.imag(rts), color=col, marker=mk, s=55, zorder=5, label=lbl)
ax.set_xlim(-3.5, 0.7)
ax.set_ylim(-2.4, 2.4)
ax.set_xlabel(r'实部 $\mathrm{Re}(s)$')
ax.set_ylabel(r'虚部 $\mathrm{Im}(s)$')
ax.set_title(r'(a1) 飞行器俯仰随 $K_i$ 变化根轨迹')
ax.legend(loc='upper left', fontsize=7.0)
ax.grid(alpha=0.25)

ax = axes[1]
for Ki, col, ls, lbl in [
    (1.0, '#16a34a', '-', '$K_i=1$ (稳定收敛, 极点全 LHP)'),
    (6.0, '#d97706', '--', '$K_i=6$ (劳斯临界等幅振荡)'),
    (7.0, '#dc2626', ':', '$K_i=7$ (越界发散, RHP 极点)'),
]:
    _, y_ac = signal.step(signal.TransferFunction([2.0, Ki], [1.0, 3.0, 2.0, Ki]), T=t_ac)
    ax.plot(t_ac, y_ac, color=col, ls=ls, lw=2.0, label=lbl)
ax.axhline(1.0, color='#64748b', ls=':', lw=1.0)
ax.set_ylim(-0.5, 3.6)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('俯仰角响应 $\\theta(t)$ (归一化)')
ax.set_title('(a2) 外环 PI 劳斯门槛 $0 < K_i < 6$ 阶跃对比')
ax.legend(loc='upper left', fontsize=7.1)
ax.grid(alpha=0.25)

# (b) Nonlinear gravity-gradient satellite: J*theta_ddot + kg*sin(2*theta) = u
# J=10, kg=1.0, (theta0, omega0)=(0.8, 0), |u| <= Umax=0.8, T_win = 15 s, band +-0.02 rad
J_sat, kg_sat, U_sat = 10.0, 1.0, 0.8
dt_sat = 0.005
t_sat = np.arange(0, 15.0 + dt_sat, dt_sat)
# Linearized at origin: theta_ddot = (-2*kg/J)*theta + (1/J)*u = -0.2*theta + 0.1*u
A_sat = np.array([[0.0, 1.0], [-2.0 * kg_sat / J_sat, 0.0]])
B_sat = np.array([[0.0], [1.0 / J_sat]])
P_sat = linalg.solve_continuous_are(A_sat, B_sat, np.diag([4.0, 2.0]), np.array([[0.5]]))
K_lqr = (B_sat.T @ P_sat / 0.5).flatten()

def sim_sat(mode):
    th, om = 0.8, 0.0
    th_h, u_h = [th], []
    for _ in t_sat[:-1]:
        if mode == 'bangbang':
            s = th + (J_sat / (2.0 * U_sat)) * om * abs(om)
            if abs(s) < 0.005 and abs(th) < 0.015 and abs(om) < 0.02:
                u = kg_sat * np.sin(2.0 * th) - 6.0 * th - 12.0 * om
            else:
                u = -U_sat if s > 0 else U_sat
        elif mode == 'lqr':
            u = -(K_lqr[0] * th + K_lqr[1] * om)
        else:  # inverse feedback linearization u = kg*sin(2*theta) + v
            v = -6.0 * th - 10.0 * om
            u = kg_sat * np.sin(2.0 * th) + v
        u = float(np.clip(u, -U_sat, U_sat))
        u_h.append(u)
        # RK4 step
        def deriv(s_t, s_o):
            return s_o, (-kg_sat * np.sin(2.0 * s_t) + u) / J_sat
        k1t, k1o = deriv(th, om)
        k2t, k2o = deriv(th + 0.5 * dt_sat * k1t, om + 0.5 * dt_sat * k1o)
        k3t, k3o = deriv(th + 0.5 * dt_sat * k2t, om + 0.5 * dt_sat * k2o)
        k4t, k4o = deriv(th + dt_sat * k3t, om + dt_sat * k3o)
        th += (dt_sat / 6.0) * (k1t + 2 * k2t + 2 * k3t + k4t)
        om += (dt_sat / 6.0) * (k1o + 2 * k2o + 2 * k3o + k4o)
        th_h.append(th)
    u_arr = np.array(u_h)
    th_arr = np.array(th_h)
    idx_out = np.where(np.abs(th_arr) > 0.02)[0]
    ts = float(t_sat[idx_out[-1] + 1]) if (len(idx_out) > 0 and idx_out[-1] + 1 < len(t_sat)) else (float(t_sat[-1]) if len(idx_out) > 0 else 0.0)
    ju = float(dt_sat * np.sum(u_arr ** 2))
    fuel = float(dt_sat * np.sum(np.abs(u_arr)))
    return th_arr, u_arr, ts, ju, fuel

sat_bb = sim_sat('bangbang')
sat_lqr = sim_sat('lqr')
sat_inv = sim_sat('inv')
print(f'SAT Bang-Bang: ts={sat_bb[2]:.2f}s, Ju={sat_bb[3]:.3f}, fuel={sat_bb[4]:.3f}, th_end={sat_bb[0][-1]:.4f}')
print(f'SAT LQR:       ts={sat_lqr[2]:.2f}s, Ju={sat_lqr[3]:.3f}, fuel={sat_lqr[4]:.3f}, th_end={sat_lqr[0][-1]:.4f}')
print(f'SAT Inverse:   ts={sat_inv[2]:.2f}s, Ju={sat_inv[3]:.3f}, fuel={sat_inv[4]:.3f}, th_end={sat_inv[0][-1]:.4f}')

ax = axes[2]
ax.plot(t_sat, sat_bb[0], color='#dc2626', lw=2.0, label=f'抛物线开关+局部连续反馈 ($t_s={sat_bb[2]:.2f}$ s, $\\int u^2={sat_bb[3]:.3f},\\;\\int|u|={sat_bb[4]:.3f}$)')
ax.plot(t_sat, sat_lqr[0], color='#2563eb', ls='--', lw=2.0, label=f'LQR 限幅控制 ($t_s={sat_lqr[2]:.2f}$ s, $\\int u^2={sat_lqr[3]:.3f},\\;\\int|u|={sat_lqr[4]:.3f}$)')
ax.plot(t_sat, sat_inv[0], color='#16a34a', ls='-.', lw=2.0, label=f'逆系统伪线性化 ($t_s={sat_inv[2]:.2f}$ s, $\\int u^2={sat_inv[3]:.3f},\\;\\int|u|={sat_inv[4]:.3f}$)')
ax.axhspan(-0.02, 0.02, color='#dcfce7', alpha=0.45, label='调节带 $\\pm 0.02$ rad')
ax.text(7.2, 0.36, '重力梯度非线性模型：\n$J\\ddot{\\theta}+k_g\\sin(2\\theta)=u$\n初角 $0.8$ rad，硬限幅 $|u|\\leq 0.8$',
        fontsize=7.7, bbox=dict(boxstyle='round,pad=0.25', fc='#f8fafc', ec='#475569', lw=0.8))
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('卫星姿态角 $\\theta(t)$ (rad)')
ax.set_title('(b) 重力梯度非线性卫星同口径三方案对比（含二次能耗与燃料积分）')
ax.legend(loc='upper right', fontsize=6.9)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, 'ext-6-1-fig-03-aerospace-and-satellite-benchmark')
print('ext-6-1 figures generated cleanly.')
