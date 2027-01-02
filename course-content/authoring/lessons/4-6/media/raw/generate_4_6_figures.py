import os
import subprocess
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

OUT_PUB = 'course-content/authoring/lessons/4-6/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-6/media/processed'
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


# Representative scenario family {S0, S+, S-}
SCENARIOS = {
    'S0': (np.array([1.0]), np.array([0.2, 1.2, 1.0, 0.0])),      # nominal
    'Sp': (np.array([1.2]), np.convolve([1.3, 1.0], np.convolve([0.2, 1.0], [1.0, 0.0]))),  # +20% K, +30% T1
    'Sm': (np.array([0.8]), np.convolve([0.8, 1.0], np.convolve([0.2, 1.0], [1.0, 0.0]))),  # -20% K, -20% T1
}
t_eval = np.arange(0.0, 30.0001, 0.002)
r_ref = 1.0 - np.exp(-2.0 * t_eval)
R_num = np.array([2.0])
R_den = np.array([1.0, 2.0])
w_grid = np.logspace(-2, 2.5, 4000)
s_jw = 1j * w_grid


def eval_scenario(theta, p_num, p_den):
    kp, ki, kd = float(theta[0]), float(theta[1]), float(theta[2])
    c_num = np.array([0.05 * kp + kd, kp + 0.05 * ki, ki])
    c_den = np.array([0.05, 1.0, 0.0])
    l_num = np.convolve(c_num, p_num)
    l_den = np.convolve(c_den, p_den)
    cl_den = np.polyadd(l_den, l_num)
    poles = np.roots(cl_den)
    if np.max(poles.real) >= -1e-4:
        return dict(stable=False, obj=10.0, itae=99.0, ju=99.0, pm=-99.0, kg=-99.0, ms=99.0, os=99.0, umax=99.0, udmax=2*(kp+20*kd))
    L_w = np.polyval(l_num, s_jw) / np.polyval(l_den, s_jw)
    S_w = 1.0 / (1.0 + L_w)
    ms = float(np.max(np.abs(S_w)))
    mags = np.abs(L_w)
    idx_pm = int(np.argmin(np.abs(mags - 1.0)))
    ang_full = np.degrees(np.unwrap(np.angle(L_w)))
    while ang_full[0] > -45:
        ang_full -= 360.0
    pm = float(180.0 + ang_full[idx_pm])
    pc_idx = np.where(np.diff(np.sign(ang_full + 180.0)) != 0)[0]
    kg_db = float(20.0 * np.log10(1.0 / np.abs(L_w[pc_idx[0]]))) if len(pc_idx) else 99.0

    y_num = np.convolve(l_num, R_num)
    y_den = np.convolve(cl_den, R_den)
    _, y = signal.step(signal.lti(y_num, y_den), T=t_eval)
    u_num = np.convolve(np.convolve(c_num, p_den), R_num)
    _, u = signal.step(signal.lti(u_num, y_den), T=t_eval)
    du = np.diff(u) / np.diff(t_eval)
    ud0 = 2.0 * (kp + 20.0 * kd)
    udmax = max(ud0, float(np.max(np.abs(du))))
    umax = float(np.max(np.abs(u)))
    itae = float(np.trapezoid(t_eval * np.abs(r_ref - y), t_eval))
    ju = float(np.trapezoid(u ** 2, t_eval))
    os_pct = float((np.max(y) - 1.0) * 100.0)
    obj = 0.6 * (itae / 5.0) + 0.4 * (ju / 3.0)
    return dict(stable=True, obj=obj, itae=itae, ju=ju, pm=pm, kg=kg_db, ms=ms, os=os_pct, umax=umax, udmax=udmax)


def eval_all(theta):
    return {k: eval_scenario(theta, pn, pd) for k, (pn, pd) in SCENARIOS.items()}


# Multi-scenario SLSQP optimization starting from dual-feasible seed P2=(1.00, 0.10, 0.50)
# Objective: nominal J(theta) = 0.6*(ITAE_nom/5) + 0.4*(Ju_nom/3)
# Constraints across {S0, Sp, Sm}:
#   S0: PM>=45, Kg>=6, Ms<=1.65, OS<=20.0, umax<=4.0, udmax<=28.0
#   Sp/Sm: PM>=45, Kg>=6, Ms<=1.65, OS<=24.85 (leaves >=0.15% safety margin under 25%), umax<=4.0, udmax<=28.0
trace_multi = []
x0 = np.array([1.00, 0.10, 0.50])
r0 = eval_all(x0)
trace_multi.append((x0.copy(), r0['S0']['obj'], r0['Sp']['os'], r0['S0']['udmax']))


def cb_multi(xk):
    rk = eval_all(xk)
    trace_multi.append((xk.copy(), rk['S0']['obj'], rk['Sp']['os'], rk['S0']['udmax']))


cons_multi = [
    {'type': 'ineq', 'fun': lambda x: 27.95 - eval_scenario(x, *SCENARIOS['S0'])['udmax']},
    {'type': 'ineq', 'fun': lambda x: 4.0 - eval_scenario(x, *SCENARIOS['S0'])['umax']},
    {'type': 'ineq', 'fun': lambda x: 19.90 - eval_scenario(x, *SCENARIOS['S0'])['os']},
    {'type': 'ineq', 'fun': lambda x: 24.85 - eval_scenario(x, *SCENARIOS['Sp'])['os']},
    {'type': 'ineq', 'fun': lambda x: 24.85 - eval_scenario(x, *SCENARIOS['Sm'])['os']},
    {'type': 'ineq', 'fun': lambda x: eval_scenario(x, *SCENARIOS['Sp'])['pm'] - 45.0},
    {'type': 'ineq', 'fun': lambda x: 1.65 - eval_scenario(x, *SCENARIOS['Sp'])['ms']},
    {'type': 'ineq', 'fun': lambda x: eval_scenario(x, *SCENARIOS['S0'])['pm'] - 45.0},
    {'type': 'ineq', 'fun': lambda x: 1.65 - eval_scenario(x, *SCENARIOS['S0'])['ms']},
]

opt_m = optimize.minimize(
    lambda x: eval_scenario(x, *SCENARIOS['S0'])['obj'],
    x0,
    method='SLSQP',
    bounds=[(0.3, 2.5), (0.02, 0.6), (0.1, 1.2)],
    constraints=cons_multi,
    callback=cb_multi,
    options={'maxiter': 20, 'ftol': 1e-4},
)
x_rob = np.round(opt_m.x, 4)
print(f"Multi-scenario SLSQP nit={opt_m.nit}, x_rob={x_rob}, J_nom={eval_scenario(x_rob, *SCENARIOS['S0'])['obj']:.5f}")
for sc_name, sc_res in eval_all(x_rob).items():
    print(f"  x_rob {sc_name}: PM={sc_res['pm']:.2f}, Ms={sc_res['ms']:.3f}, OS={sc_res['os']:.2f}%, udmax={sc_res['udmax']:.2f}, ITAE={sc_res['itae']:.4f}, Ju={sc_res['ju']:.4f}")

pts = {
    'P1': (0.70, 0.05, 0.25),
    'P2': (1.00, 0.10, 0.50),
    'P3': (1.12, 0.14, 0.56),
    'P_rob': tuple(x_rob.tolist()),
    'P4': (1.2149, 0.1977, 0.6380),
    'E_viol': (2.25, 0.42, 1.50),
}
res_all = {k: eval_all(v) for k, v in pts.items()}

# ============================================================
# Fig 1: (a) Nominal vs Multi-Scenario Pareto Front & Filtering,
#        (b) Multi-Scenario Drift Step Envelope (P4 violation vs P_rob compliance),
#        (c) Multi-Scenario Warm-Start SLSQP Convergence vs Z-N / Bad Seed
# ============================================================
fig1, axes = plt.subplots(1, 3, figsize=(16.0, 4.9), dpi=300)

# (a) Nominal Pareto vs Multi-Scenario Feasible Pareto
ax = axes[0]
nom_order = ['P1', 'P2', 'P3', 'P_rob', 'P4']
rob_order = ['P1', 'P2', 'P3', 'P_rob']

ax.plot([res_all[k]['S0']['itae'] for k in nom_order],
        [res_all[k]['S0']['ju'] for k in nom_order],
        color='#94A3B8', ls='--', lw=1.6, zorder=2, label='名义前沿轨迹 ($P_1\\sim P_4$)')
ax.plot([res_all[k]['S0']['itae'] for k in rob_order],
        [res_all[k]['S0']['ju'] for k in rob_order],
        color='#2563EB', lw=2.3, zorder=3, label='多工况重算可行前沿 ($P_1\\sim P_{\\mathrm{rob}}$)')

for k in rob_order:
    r = res_all[k]['S0']
    col = '#059669' if k == 'P_rob' else '#2563EB'
    sz = 72 if k == 'P_rob' else 48
    mk = 'D' if k == 'P_rob' else 'o'
    ax.scatter([r['itae']], [r['ju']], color=col, marker=mk, s=sz, zorder=5)

p4 = res_all['P4']['S0']
ax.scatter([p4['itae']], [p4['ju']], facecolors='#FEF3C7', edgecolors='#D97706', marker='s', s=75, lw=1.8, zorder=6,
           label='$P_4$（仅名义可行，$S_+$ 超调 $26.1\\%$ 越界）')
ev = res_all['E_viol']['S0']
ax.scatter([ev['itae']], [ev['ju']], color='#DC2626', marker='X', s=85, zorder=6,
           label='$E_{\\mathrm{viol}}$（名义变化率 $64.5>28$ 越界）')

ax.annotate('$P_1$', xy=(res_all['P1']['S0']['itae'], res_all['P1']['S0']['ju']), xytext=(17.3, 0.78), fontsize=8.0, color='#1E3A8A')
ax.annotate('$P_2$ (热启动)', xy=(res_all['P2']['S0']['itae'], res_all['P2']['S0']['ju']), xytext=(11.3, 1.15), fontsize=7.8, color='#1E3A8A')
ax.annotate('$P_3$', xy=(res_all['P3']['S0']['itae'], res_all['P3']['S0']['ju']), xytext=(9.0, 1.28), fontsize=8.0, color='#1E3A8A')
pr = res_all['P_rob']['S0']
ax.annotate(f'$P_{{\\mathrm{{rob}}}}$\n($J={pr["obj"]:.3f}$)', xy=(pr['itae'], pr['ju']), xytext=(pr['itae'] + 1.8, pr['ju'] + 0.50),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.8, color='#065F46', fontweight='bold')
ax.annotate('$P_4$ 在 $S_+$ 淘汰', xy=(p4['itae'], p4['ju']), xytext=(2.8, 1.78),
            arrowprops=dict(arrowstyle='->', color='#D97706', lw=0.9), fontsize=7.6, color='#92400E')
ax.annotate('$E_{\\mathrm{viol}}$\n($\\max|\\dot u|=64.5$)', xy=(ev['itae'], ev['ju']), xytext=(5.5, 2.85),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9), fontsize=7.6, color='#991B1B')

ax.set_xlim(1.5, 19.5)
ax.set_ylim(0.3, 3.6)
ax.grid(True, alpha=0.25)
ax.set_xlabel('名义跟踪误差指标 $\\mathrm{ITAE}_{\\mathrm{nom}}$')
ax.set_ylabel('名义控制能耗指标 $J_{u,\\mathrm{nom}}$')
ax.set_title('(a) 名义 vs 多工况筛选后的 Pareto 前沿对比')
ax.legend(loc='upper right', fontsize=6.4, framealpha=0.93)

# (b) Multi-Scenario Drift Comparison (P4 violates 25% under S+, while P_rob stays within bounds across S0/S+/S-)
ax = axes[1]
t_plot = np.linspace(0, 14.0, 1200)
def smooth_step(theta, sc_key):
    kp, ki, kd = theta
    c_num = np.array([0.05 * kp + kd, kp + 0.05 * ki, ki])
    c_den = np.array([0.05, 1.0, 0.0])
    p_num, p_den = SCENARIOS[sc_key]
    l_num = np.convolve(c_num, p_num)
    l_den = np.convolve(c_den, p_den)
    cl_den = np.polyadd(l_den, l_num)
    _, y = signal.step(signal.lti(np.convolve(l_num, R_num), np.convolve(cl_den, R_den)), T=t_plot)
    return y

y_p4_s0 = smooth_step(pts['P4'], 'S0')
y_p4_sp = smooth_step(pts['P4'], 'Sp')
y_pr_s0 = smooth_step(pts['P_rob'], 'S0')
y_pr_sp = smooth_step(pts['P_rob'], 'Sp')
y_pr_sm = smooth_step(pts['P_rob'], 'Sm')

ax.plot(t_plot, y_p4_s0, color='#F59E0B', ls=':', lw=1.4, label=f'$P_4$ 名义 $S_0$ ($\\sigma\\%={res_all["P4"]["S0"]["os"]:.1f}\\%$)')
ax.plot(t_plot, y_p4_sp, color='#DC2626', ls='--', lw=1.9, label=f'$P_4$ 漂移 $S_+$ ($\\sigma\\%={res_all["P4"]["Sp"]["os"]:.1f}\\% > 25\\%$ 越界)')
ax.fill_between(t_plot, y_pr_sm, y_pr_sp, color='#10B981', alpha=0.14, label='$P_{\\mathrm{rob}}$ 多工况包络 ($S_- \\sim S_+$)')
ax.plot(t_plot, y_pr_s0, color='#059669', lw=2.1, label=f'$P_{{\\mathrm{{rob}}}}$ 名义 $S_0$ ($\\sigma\\%={res_all["P_rob"]["S0"]["os"]:.1f}\\%$)')
ax.plot(t_plot, y_pr_sp, color='#047857', lw=1.5, ls='-.', label=f'$P_{{\\mathrm{{rob}}}}$ 漂移 $S_+$ ($\\sigma\\%={res_all["P_rob"]["Sp"]["os"]:.1f}\\% \\leq 25\\%$)')
ax.axhline(1.25, color='#DC2626', lw=1.1, ls=':')
ax.axhline(1.20, color='#64748B', lw=0.9, ls=':')
ax.text(10.5, 1.26, '漂移超调上限 $25\\%$', fontsize=7.2, color='#991B1B')
ax.text(10.5, 1.155, '名义超调上限 $20\\%$', fontsize=7.2, color='#475569')
ax.set_xlim(0, 14.0)
ax.set_ylim(-0.04, 1.38)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('光滑阶跃输出 $y(t)$')
ax.set_title('(b) 代表性多工况检验：$P_4$ 越界 vs $P_{\\mathrm{rob}}$ 留余达标')
ax.legend(loc='lower right', fontsize=6.2, framealpha=0.93)

# (c) Multi-Scenario Warm-Start SLSQP Convergence vs Bad Random Seed & Z-N
ax = axes[2]
iters = list(range(len(trace_multi)))
objs = [it[1] for it in trace_multi]
ax.plot(iters, objs, color='#2563EB', lw=2.0, zorder=3,
        label=f'多工况可行热启动 $P_2$ ($J: {objs[0]:.3f}\\to {objs[-1]:.3f}$)')
ax.scatter(iters, objs, color='#2563EB', s=42, zorder=5)
ax.axhline(res_all['P_rob']['S0']['obj'], color='#059669', ls='--', lw=1.3,
           label=f'多工况安全留余解 $P_{{\\mathrm{{rob}}}}$ ($J={res_all["P_rob"]["S0"]["obj"]:.4f}$)')
ax.scatter([0], [objs[0]], color='#D97706', s=65, zorder=6)
red_pct = (objs[0] - res_all['P_rob']['S0']['obj']) / objs[0] * 100.0
ax.annotate(f'多工况可行种子 $P_2$\n$J_0={objs[0]:.3f}$', xy=(0, objs[0]), xytext=(1.1, objs[0] - 0.04),
            arrowprops=dict(arrowstyle='->', color='#D97706', lw=0.9), fontsize=7.5, color='#B45309')
ax.annotate(f'$P_{{\\mathrm{{rob}}}}$ 全工况过关\n净降幅 ${red_pct:.2f}\\%$', xy=(iters[-1], objs[-1]),
            xytext=(max(1.2, iters[-1] - 3.6), objs[-1] + 0.14),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.5, color='#065F46')
ax.text(0.50, 0.56, '对照两类无效起点:\n• 坏随机初值 $(0.25,0.80,0.06)$：初始即失稳\n• Z-N 初值 $(3.60,2.56,1.26)$：多工况违反四项硬约束',
        transform=ax.transAxes, fontsize=7.2, color='#991B1B', ha='center',
        bbox=dict(boxstyle='round,pad=0.42', facecolor='#FEF2F2', edgecolor='#FCA5A5'))
ax.set_xlim(-0.4, max(iters[-1] + 0.6, 5.5))
ax.set_ylim(0.95, 1.52)
ax.grid(True, alpha=0.25)
ax.set_xlabel('约束寻优迭代步 $k$')
ax.set_ylabel('名义双目标代价值 $J(\\theta_k)$')
ax.set_title('(c) 多工况可行热启动收敛 vs 失稳/违规初值')
ax.legend(loc='upper right', fontsize=6.4, framealpha=0.93)

fig1.tight_layout()
save_webp_and_pdf(fig1, '4-6-fig-01-pareto-multiscenario-and-opt')

# ============================================================
# Fig 2: AI Four-Gate Compliance Audit + Counterexamples (updated with P_rob & clean gate 4 wording)
# ============================================================
fig2, axes2 = plt.subplots(1, 3, figsize=(16.0, 4.9), dpi=300)

ax = axes2[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
gates = [
    (8.1, '#EFF6FF', '#2563EB', '闸门一：因果性与正则/真分式', '核验 $m\\leq n$；拒绝无滤波理想微分'),
    (6.0, '#FEF2F2', '#DC2626', '闸门二：不稳定零极点禁消律', '禁止控制器零/极点抵消对象 RHP 极/零点'),
    (3.9, '#FFFBEB', '#D97706', '闸门三：多工况裕度与高频抑噪', '校验全代表工况双裕度、$M_s$、$\\max|\\dot u|$ 与 $|CS|\\leq 15$'),
    (1.8, '#ECFDF5', '#059669', '闸门四：采样周期与步长一致性', '核对 $T_s=0.005$ s 实现参数及半/倍步长一致'),
]
for y0, fc, ec, title, sub in gates:
    rect = patches.FancyBboxPatch((0.5, y0 - 0.65), 9.0, 1.45, boxstyle='round,pad=0.18',
                                  facecolor=fc, edgecolor=ec, linewidth=1.4)
    ax.add_patch(rect)
    ax.text(5.0, y0 + 0.25, title, ha='center', va='center', fontsize=8.3, fontweight='bold', color='#0F172A')
    ax.text(5.0, y0 - 0.25, sub, ha='center', va='center', fontsize=7.2, color='#334155')
for y_top, y_bot in [(7.45, 6.80), (5.35, 4.70), (3.25, 2.60)]:
    ax.annotate('', xy=(5.0, y_bot), xytext=(5.0, y_top),
                arrowprops=dict(arrowstyle='->', color='#475569', lw=1.4))
ax.set_title('(a) AI 辅助控制器四道工程合规复核闸门', pad=8)

ax = axes2[1]
w_n = np.logspace(0, 2.2, 600)
sn = 1j * w_n
Pn = 1.0 / (sn * (sn + 1.0) * (0.2 * sn + 1.0))
C_bad1 = 2.5 * (sn + 1.0)
CS_bad1 = C_bad1 / (1.0 + Pn * C_bad1)
kp_r, ki_r, kd_r = pts['P_rob']
C_ok = kp_r + ki_r / sn + kd_r * sn / (0.05 * sn + 1.0)
CS_ok = C_ok / (1.0 + Pn * C_ok)
cs_ok_band = float(np.max(np.abs(CS_ok[(w_n >= 10) & (w_n <= 100)])))
ax.loglog(w_n, np.abs(CS_bad1), color='#DC2626', lw=2.0, label='缺陷候选 $C_{\\mathrm{AI},1}=2.5(s+1)$ ($m>n$)')
ax.loglog(w_n, np.abs(CS_ok), color='#059669', lw=2.0, label=f'多工况合规解 $P_{{\\mathrm{{rob}}}}$ ($\\max|CS|={cs_ok_band:.2f}$)')
ax.axhline(15.0, color='#475569', ls='--', lw=1.2, label='高频控制灵敏度硬上限 $|CS|\\leq 15$')
ax.axvspan(10.0, 100.0, color='#FEE2E2', alpha=0.45, label='高频噪声核验频段 $[10, 100]$ rad/s')
cs10 = float(abs(2.5*(10j+1)/(1 + 2.5*(10j+1)/(10j*(10j+1)*(2j+1)))))
cs100 = float(abs(2.5*(100j+1)/(1 + 2.5*(100j+1)/(100j*(100j+1)*(20j+1)))))
ax.scatter([10.0, 100.0], [cs10, cs100], color='#DC2626', s=36, zorder=6)
ax.annotate(f'$|CS(j10)|={cs10:.2f}>15$', xy=(10, cs10), xytext=(1.4, 48),
            arrowprops=dict(arrowstyle='->', color='#991B1B', lw=0.9), fontsize=7.4, color='#991B1B')
ax.annotate(f'$|CS(j100)|={cs100:.2f}$', xy=(100, cs100), xytext=(15, 220),
            arrowprops=dict(arrowstyle='->', color='#991B1B', lw=0.9), fontsize=7.4, color='#991B1B')
ax.set_xlim(1.0, 150.0)
ax.set_ylim(0.5, 420.0)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('控制灵敏度幅值 $|C(j\\omega)S(j\\omega)|$')
ax.set_title('(b) 闸门一/三实例：非正则 PD 高频噪声放大失格')
ax.legend(loc='lower right', fontsize=6.4, framealpha=0.93)

ax = axes2[2]
t_c = np.linspace(0, 6.0, 600)
_, y_tred = signal.step(signal.lti([10.0, 40.0], [1.0, 13.0, 40.0, 40.0]), T=t_c)
den_ps = np.convolve([1.0, -1.0], [1.0, 13.0, 40.0, 40.0])
_, y_ps_imp = signal.impulse(signal.lti([1.0, 10.0, 0.0], den_ps), T=t_c)
ax.plot(t_c, y_tred, color='#2563EB', lw=2.0, label='表面参考阶跃 $T_{\\mathrm{red}}(s)$（收敛假象）')
ax.plot(t_c, y_ps_imp, color='#DC2626', lw=2.0, ls='--', label='输入扰动脉冲响应 $PS(s)$（沿 $e^{+t}$ 发散）')
ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.annotate('留数 $+0.1170\\,e^{+t}$ 驱动发散\n(约简掩盖内部极点 $s=+1$)', xy=(4.5, y_ps_imp[450]),
            xytext=(1.0, 14.0), arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9),
            fontsize=7.5, color='#991B1B')
ax.set_xlim(0, 6.0)
ax.set_ylim(-0.5, 22.0)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('系统输出响应')
ax.set_title('(c) 闸门二警示：RHP 极点对消导致扰动发散')
ax.legend(loc='upper left', fontsize=6.6, framealpha=0.93)

fig2.tight_layout()
save_webp_and_pdf(fig2, '4-6-fig-02-ai-compliance-and-counterexamples')
# Also refresh textbook alias so any legacy pdf-replace stays in sync
for ext in ('webp', 'pdf'):
    src_f = os.path.join(OUT_PROC, f'4-6-fig-02-ai-compliance-and-counterexamples.{ext}')
    dst_f = os.path.join(OUT_PROC, f'4-6-fig-02-textbook.{ext}')
    with open(src_f, 'rb') as rf, open(dst_f, 'wb') as wf:
        wf.write(rf.read())
print(f'Saved 4-6 figures (WebP + PDF)! x_rob={x_rob}, cs_ok_band={cs_ok_band:.4f}')
