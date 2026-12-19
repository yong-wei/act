import os
import numpy as np
from scipy import signal, optimize
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/4-9/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-9/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

DT = 0.002
T_SIM = np.arange(0.0, 25.0001, DT)
R_SMOOTH = 1.0 - np.exp(-2.0 * T_SIM)  # R(s) = (1/s) * 2/(s+2) => u(0)=0, C^0 control trajectory


def exact_phase_deg(num, den, w):
    n0 = sum(1 for c in reversed(den) if abs(c) < 1e-14)
    _, h = signal.freqs(num, den, w)
    ph = np.unwrap(np.angle(h)) * 180.0 / np.pi
    shift = round((-90.0 * n0 - ph[0]) / 360.0) * 360.0
    return ph + shift


def exact_pm_root(numL, denL):
    w_scan = np.logspace(-2.5, 2.5, 1200)
    _, h = signal.freqs(numL, denL, w_scan)
    mag = np.abs(h)
    idx = np.where(np.diff(np.sign(mag - 1.0)) != 0)[0]
    if len(idx) == 0:
        return 90.0
    pms = []
    for i in idx:
        wc = optimize.brentq(lambda w: abs(signal.freqs(numL, denL, [w])[1][0]) - 1.0, w_scan[i], w_scan[i + 1])
        ph = exact_phase_deg(numL, denL, np.array([1e-4, wc]))
        pms.append(float(180.0 + ph[-1]))
    return min(pms)


def eval_system(numC, denC, numG, denG, smoothed_r=True):
    numL = np.polymul(numC, numG)
    denL = np.polymul(denC, denG)
    denCL = np.polyadd(denL, numL)
    pm = exact_pm_root(numL, denL)
    w = np.logspace(-2.5, 2.5, 4000)
    _, hL = signal.freqs(numL, denL, w)
    _, hC = signal.freqs(numC, denC, w)
    S = 1.0 / (1.0 + hL)
    Ms = float(np.max(np.abs(S)))
    CS = hC * S
    CS_hf = float(np.max(np.abs(CS)[w >= 10.0]))

    if smoothed_r:
        numY = np.polymul(numL, [2.0])
        denY = np.polymul(denCL, [1.0, 2.0])
        numU = np.polymul(np.polymul(numC, denG), [2.0])
        denU = np.polymul(denCL, [1.0, 2.0])
        r_ref = R_SMOOTH
    else:
        numY, denY = numL, denCL
        numU, denU = np.polymul(numC, denG), denCL
        r_ref = np.ones_like(T_SIM)

    _, y = signal.step(signal.TransferFunction(numY, denY), T=T_SIM)
    _, u = signal.step(signal.TransferFunction(numU, denU), T=T_SIM)
    du = np.diff(u) / DT
    itae = float(np.trapezoid(T_SIM * np.abs(r_ref - y), T_SIM))
    ju = float(np.trapezoid(u ** 2, T_SIM))
    OS = float((np.max(y) - 1.0) * 100.0)
    idx_out = np.where(np.abs(y - 1.0) > 0.02)[0]
    if len(idx_out) == 0:
        ts = 0.0
    elif idx_out[-1] + 1 < len(T_SIM):
        ts = float(T_SIM[idx_out[-1] + 1])
    else:
        ts = float(T_SIM[idx_out[-1]])
    return dict(
        pm=pm, Ms=Ms, CS_hf=CS_hf, itae=itae, ju=ju, OS=OS, ts=ts,
        umax=float(np.max(np.abs(u))), dumax=float(np.max(np.abs(du))),
        t=T_SIM, y=y, u=u, du=du, w=w, hL=hL, magCS=np.abs(CS)
    )


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


# ==============================================================================
# Figure 1: Cruise Constrained Search (R(s)=2/(s(s+2))) + True Pareto Frontier
# Constraints: PM >= 48 deg, Ms <= 1.60, |CS|_hf <= 25, |u| <= 10, |du/dt| <= 25
# ==============================================================================
numG_cr = [0.4]
denG_cr_nom = [4.0, 1.0, 0.0]
denG_cr_drift = [5.2, 1.0, 0.0]

Ks = np.round(np.linspace(0.6, 2.4, 37), 3)
Tps = np.round(np.linspace(0.35, 1.25, 19), 3)
KK, TT = np.meshgrid(Ks, Tps)
FEAS_grid = np.zeros_like(KK, dtype=bool)
ITAE_grid = np.zeros_like(KK)
DU_grid = np.zeros_like(KK)
PM_grid = np.zeros_like(KK)
feas_list = []

for i in range(KK.shape[0]):
    for j in range(KK.shape[1]):
        kv, tpv = float(KK[i, j]), float(TT[i, j])
        r_m = eval_system([4.0 * kv, kv], [tpv, 1.0], numG_cr, denG_cr_nom, smoothed_r=True)
        du0_exact = 8.0 * kv / tpv
        r_m['dumax_cont'] = max(r_m['dumax'], du0_exact)
        ITAE_grid[i, j] = r_m['itae']
        DU_grid[i, j] = r_m['dumax_cont']
        PM_grid[i, j] = r_m['pm']
        ok = (r_m['pm'] >= 48.0) and (r_m['Ms'] <= 1.60) and (r_m['CS_hf'] <= 25.0) and (r_m['umax'] <= 10.0) and (r_m['dumax_cont'] <= 25.0)
        FEAS_grid[i, j] = ok
        if ok:
            feas_list.append((kv, tpv, r_m['itae'], r_m['ju'], r_m['pm'], r_m['Ms'], r_m['CS_hf'], r_m['umax'], r_m['dumax_cont']))

pareto_pts = []
for p in feas_list:
    if not any((q[2] <= p[2] and q[3] <= p[3]) and (q[2] < p[2] or q[3] < p[3]) for q in feas_list):
        pareto_pts.append(p)
pareto_pts.sort(key=lambda x: x[2])

cands = [
    ('S1 舒适前沿解', 0.80, 1.20, '#16a34a', 'o'),
    ('S2 均衡前沿解', 1.20, 0.80, '#2563eb', 's'),
    ('S3 敏捷前沿解', 1.70, 0.55, '#d97706', '^'),
    ('越界激进解', 2.20, 0.45, '#dc2626', 'X'),
]
res_nom = {name: eval_system([4.0 * k, k], [tp, 1.0], numG_cr, denG_cr_nom, smoothed_r=True) for name, k, tp, _, _ in cands}
res_dr = {name: eval_system([4.0 * k, k], [tp, 1.0], numG_cr, denG_cr_drift, smoothed_r=True) for name, k, tp, _, _ in cands}

for name, k, tp, _, _ in cands:
    rn, rd = res_nom[name], res_dr[name]
    is_par = any(abs(p[0] - k) < 1e-6 and abs(p[1] - tp) < 1e-6 for p in pareto_pts)
    du0_exact = 8.0 * k / tp
    print(f'{name} (Pareto={is_par}): NOM pm={rn["pm"]:.2f}, Ms={rn["Ms"]:.3f}, ITAE={rn["itae"]:.4f}, Ju={rn["ju"]:.4f}, umax={rn["umax"]:.2f}, dumax={rn["dumax"]:.2f}, du0={du0_exact:.4f}, CS={rn["CS_hf"]:.2f} | DRIFT pm={rd["pm"]:.2f}, Ms={rd["Ms"]:.3f}, OS={rd["OS"]:.2f}%, dumax={rd["dumax"]:.2f}')
print(f'Feasible count: {len(feas_list)} / {KK.size}, Pareto count: {len(pareto_pts)}')

fig, axes = plt.subplots(1, 3, figsize=(15.0, 4.5))

# Panel (a): Feasible domain in (K, Tp)
ax = axes[0]
ax.contourf(KK, TT, FEAS_grid.astype(float), levels=[-0.5, 0.5, 1.5], colors=['#fee2e2', '#dcfce7'], alpha=0.85)
cs_it = ax.contour(KK, TT, ITAE_grid, levels=[2.5, 4.0, 6.0, 9.0, 12.0], colors='#64748b', linewidths=0.8, linestyles='--')
ax.clabel(cs_it, fmt=r'$\mathrm{ITAE}=%.1f$', fontsize=7.6)
cs_du = ax.contour(KK, TT, DU_grid, levels=[25.0], colors='#dc2626', linewidths=1.8)
ax.clabel(cs_du, fmt=r'$|\dot{u}|_{\max}=25$', fontsize=8.3)
ax.scatter([p[0] for p in pareto_pts], [p[1] for p in pareto_pts], s=18, color='#1d4ed8', alpha=0.85, zorder=4, label='非支配 Pareto 候选点')
for name, k, tp, col, mk in cands:
    ax.scatter([k], [tp], color=col, marker=mk, s=75, zorder=5, edgecolors='white', linewidth=0.9)
    dx, dy = (0.06, -0.09) if 'S1' in name else ((-0.45, -0.11) if '激进' in name else ((-0.15, 0.06) if 'S3' in name else (0.07, 0.03)))
    ax.text(k + dx, tp + dy, f'{name.split()[0]}\n({k:.1f}, {tp:.2f})', fontsize=8.2, color=col, fontweight='bold')
ax.text(0.65, 0.42, '5 硬约束可行域\n($\\gamma\\geq 48^\\circ, M_s\\leq 1.60$\n$|CS|\\leq 25, |u|\\leq 10, |\\dot{u}|\\leq 25$)', fontsize=7.7,
        bbox=dict(boxstyle='round,pad=0.3', fc='#f0fdf4', ec='#16a34a', lw=0.9))
ax.set_xlabel('增益 $K$')
ax.set_ylabel('超前滤波时间常数 $T_p$ (s)')
ax.set_title('(a) 邮轮 5 项硬约束可行域与 Pareto 脊线')
ax.legend(loc='upper right', fontsize=7.6)
ax.grid(alpha=0.25)

# Panel (b): True Non-Dominated Pareto Frontier (ITAE vs Ju)
ax = axes[1]
ax.scatter([p[3] for p in feas_list], [p[2] for p in feas_list], s=14, color='#bfdbfe', alpha=0.75, label=f'全部可行候选 ({len(feas_list)} 组)')
ax.plot([p[3] for p in pareto_pts], [p[2] for p in pareto_pts], color='#1d4ed8', lw=2.0, zorder=4, label=f'严格非支配前沿 ({len(pareto_pts)} 组)')
for name, k, tp, col, mk in cands[:3]:
    rn = res_nom[name]
    ax.scatter([rn['ju']], [rn['itae']], color=col, marker=mk, s=90, zorder=6, edgecolors='black', linewidth=0.8, label=name)
    dx_b = 1.6 if 'S1' in name else (1.5 if 'S2' in name else -7.5)
    dy_b = 0.6 if 'S1' in name else (0.7 if 'S2' in name else -0.6)
    ax.annotate(f"{name.split()[0]}\n({rn['ju']:.2f}, {rn['itae']:.2f})",
                xy=(rn['ju'], rn['itae']), xytext=(rn['ju'] + dx_b, rn['itae'] + dy_b),
                fontsize=8.0, color=col, fontweight='bold')
rn_inf = res_nom['越界激进解']
ax.scatter([rn_inf['ju']], [rn_inf['itae']], color='#dc2626', marker='X', s=100, zorder=6, label='越界激进解 (淘汰)')
ax.annotate(f"越界 ($|\\dot{{u}}|={rn_inf['dumax']:.1f}>25$)", xy=(rn_inf['ju'], rn_inf['itae']),
            xytext=(rn_inf['ju'] - 15.0, rn_inf['itae'] + 2.2),
            arrowprops=dict(arrowstyle='->', color='#dc2626', lw=1.0), fontsize=8.0, color='#991b1b', fontweight='bold')
ax.set_xlabel(r'控制能耗积分 $J_u = \int_0^{25} u^2\,dt$')
ax.set_ylabel(r'跟踪误差指标 $\mathrm{ITAE}$')
ax.set_title(r'(b) 真实非支配 Pareto 前沿 ($\mathrm{ITAE}$ vs $J_u$)')
ax.legend(loc='upper right', fontsize=7.2)
ax.grid(alpha=0.25)

# Panel (c): Consistent +30% T drift actuator rate du/dt check
ax = axes[2]
for name, k, tp, col, mk in cands:
    rd = res_dr[name]
    t_mid = 0.5 * (rd['t'][:-1] + rd['t'][1:])
    mask = t_mid <= 4.0
    ls = ':' if '激进' in name else '-'
    ax.plot(t_mid[mask], rd['du'][mask], color=col, linestyle=ls, linewidth=1.8,
            label=f"{name.split()[0]} (+30%T 差分峰值: $|\\dot{{u}}|_{{\\max}}={rd['dumax']:.2f}$)")
ax.axhline(25.0, color='#dc2626', linestyle='--', linewidth=1.3)
ax.axhline(-25.0, color='#dc2626', linestyle='--', linewidth=1.3)
ax.text(1.75, 26.2, r'舵速物理硬约束 $|\dot{u}|\leq 25$ ($\Delta t=0.002$ s)', color='#dc2626', fontsize=8.0)
ax.set_xlim(0, 4.0)
ax.set_ylim(-29, 44)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel(r'控制变化率 $\dot{u}(t)$')
ax.set_title(r'(c) 同口径 $+30\%$ 吃水漂移下舵速余量检验')
ax.legend(loc='upper right', fontsize=7.4)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '4-9-fig-01-constrained-opt-and-pareto')

# ==============================================================================
# Figure 2: AI Counterexample A & B cross-validation (exact brentq PM)
# ==============================================================================
r_S2_nom = res_nom['S2 均衡前沿解']
# Counterexample A on Cruise: C_A(s) = 2.5*(s+1)/(0.05s+1)
r_AIA_nom = eval_system([2.5, 2.5], [0.05, 1.0], numG_cr, denG_cr_nom, smoothed_r=False)
r_AIA_dr = eval_system([2.5, 2.5], [0.05, 1.0], numG_cr, denG_cr_drift, smoothed_r=False)

# Counterexample B on Destroyer: G_dest = 1.2 / (s*(1.5s+1)*(0.2s+1))
numGd0 = [1.2]
denGd0 = np.polymul([1, 0], np.polymul([1.5, 1], [0.2, 1]))
numGd1 = [1.2 * 1.25]
denGd1 = np.polymul([1, 0], np.polymul([1.5 * 1.3, 1], np.polymul([0.2, 1], [0.15, 1])))
r_AIB_nom = eval_system([2.8 * 1.5, 2.8], [0.05, 1.0], numGd0, denGd0, smoothed_r=False)
r_AIB_dr = eval_system([2.8 * 1.5, 2.8], [0.05, 1.0], numGd1, denGd1, smoothed_r=False)

print('AI_A NOM:', {k: round(r_AIA_nom[k], 3) for k in ('pm', 'Ms', 'CS_hf', 'OS', 'ts', 'umax', 'dumax')})
print('AI_A DRT:', {k: round(r_AIA_dr[k], 3) for k in ('pm', 'Ms', 'CS_hf', 'OS', 'ts', 'umax', 'dumax')})
print('AI_B NOM:', {k: round(r_AIB_nom[k], 3) for k in ('pm', 'Ms', 'CS_hf', 'OS', 'ts', 'umax', 'dumax')})
print('AI_B DRT:', {k: round(r_AIB_dr[k], 3) for k in ('pm', 'Ms', 'CS_hf', 'OS', 'ts', 'umax', 'dumax')})

fig, axes = plt.subplots(1, 3, figsize=(15.0, 4.5))

ax = axes[0]
ax.semilogx(r_S2_nom['w'], r_S2_nom['magCS'], color='#2563eb', linewidth=2.0,
            label=f"S2 均衡解 ($|CS|_{{\\mathrm{{hf}}}}={r_S2_nom['CS_hf']:.2f}\\leq 25$)")
ax.semilogx(r_AIA_nom['w'], r_AIA_nom['magCS'], color='#dc2626', linewidth=2.0,
            label=f"AI 反例 A ($|CS|_{{\\mathrm{{hf}}}}={r_AIA_nom['CS_hf']:.2f}>25$)")
ax.axhline(25.0, color='#991b1b', linestyle='--', linewidth=1.3, label='高频抑噪红线 25 ([10, 316.2] rad/s)')
ax.axvspan(10.0, 316.23, color='#fee2e2', alpha=0.35)
ax.text(12.5, 31.0, f"零极点高增益比致噪放超标\n$+30\\%T$ 未对消慢极点\n致超调 {r_AIA_dr['OS']:.2f}%, $t_s={r_AIA_dr['ts']:.2f}$ s",
        fontsize=7.9, color='#991b1b', bbox=dict(boxstyle='round,pad=0.25', fc='white', ec='#dc2626', lw=0.8))
ax.set_xlim(0.05, 316.23)
ax.set_ylim(0, 56)
ax.set_xlabel(r'角频率 $\omega$ (rad/s)')
ax.set_ylabel(r'控制灵敏度幅值 $|C(j\omega)S(j\omega)|$')
ax.set_title('(a) 反例 A：高高频增益爆表与慢漂移叠加隐患')
ax.legend(loc='upper left', fontsize=7.4)
ax.grid(alpha=0.25, which='both')

ax = axes[1]
re0, im0 = np.real(r_AIB_nom['hL']), np.imag(r_AIB_nom['hL'])
re1, im1 = np.real(r_AIB_dr['hL']), np.imag(r_AIB_dr['hL'])
ax.plot(re0, im0, color='#16a34a', linewidth=2.0,
        label=f"名义模型 ($\\gamma={r_AIB_nom['pm']:.2f}^\\circ, M_s={r_AIB_nom['Ms']:.3f}$)")
ax.plot(re1, im1, color='#dc2626', linewidth=2.1,
        label=f"联合摄动 ($\\gamma={r_AIB_dr['pm']:.2f}^\\circ, M_s={r_AIB_dr['Ms']:.3f}$)")
th = np.linspace(0, 2 * np.pi, 300)
ax.plot(np.cos(th), np.sin(th), color='#94a3b8', linestyle=':', linewidth=1.0)
ax.plot(-1.0 + 1.0 / 2.2 * np.cos(th), 1.0 / 2.2 * np.sin(th), color='#b91c1c', linestyle='--', linewidth=1.2, label=r'禁忌圆 $M_s=2.2$ ($r=0.455$)')
ax.scatter([-1.0], [0.0], color='black', marker='+', s=90, zorder=6)
ax.set_xlim(-1.95, 0.35)
ax.set_ylim(-1.65, 0.25)
ax.set_aspect('equal')
ax.set_xlabel(r'$\mathrm{Re}[L(j\omega)]$')
ax.set_ylabel(r'$\mathrm{Im}[L(j\omega)]$')
ax.set_title(r'(b) 反例 B：名义 $\gamma\geq 50^\circ$ 下联合摄动裕度坍塌')
ax.legend(loc='lower right', fontsize=7.5)
ax.grid(alpha=0.25)

ax = axes[2]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
boxes = [
    (0.5, 8.0, 9.0, 1.45, '#eff6ff', '#2563eb', '1. 复用已锁定手写初设 (CO3)\n锁定 $T_z$ 锚点与五硬约束 ($\\gamma, M_s, |CS|, |u|, |\\dot{u}|$)'),
    (0.5, 5.7, 9.0, 1.45, '#ecfdf5', '#16a34a', '2. 约束多目标寻优与前沿选型 (CO3)\n计算非支配前沿，权衡 S1/S2/S3 并淘汰越界解'),
    (0.5, 3.4, 9.0, 1.45, '#fef2f2', '#dc2626', '3. AI 候选反例交叉排查 (CO4)\n拦截反例 A ($|CS|$ 越限) 与反例 B (摄动穿透 $M_s=2.2$)'),
    (0.5, 1.0, 9.0, 1.55, '#f5f3ff', '#7c3aed', '4. 教师安全裁决收束 (CO3 3.0 + CO4 4.0)\n当堂留痕 + 声明残余风险边界，证据复用至阶段二'),
]
for x, y, w, h, fc, ec, txt in boxes:
    rect = patches.FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.18', facecolor=fc, edgecolor=ec, linewidth=1.6)
    ax.add_patch(rect)
    ax.text(x + w / 2, y + h / 2, txt, ha='center', va='center', fontsize=8.2, color='#111827', fontweight='bold')
for y_top, y_bot in [(8.0, 7.15), (5.7, 4.85), (3.4, 2.55)]:
    ax.annotate('', xy=(5.0, y_bot), xytext=(5.0, y_top),
                arrowprops=dict(arrowstyle='->', color='#334155', lw=1.8))
ax.set_title('(c) 考核 6 安全裁决闭环与 CO3/CO4 评价链')

fig.tight_layout()
save_fig(fig, '4-9-fig-02-ai-cross-check-and-signoff')
print('4-9 figures regenerated cleanly.')
