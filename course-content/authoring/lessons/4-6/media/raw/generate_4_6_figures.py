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

OUT_PUB = 'course-content/authoring/lessons/4-6/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-6/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

# Benchmark plant P(s) = 1 / (s*(s+1)*(0.2s+1)), smoothed ref R(s) = 1/(s*(0.5s+1))
P_num = np.array([1.0])
P_den = np.array([0.2, 1.2, 1.0, 0.0])
t_eval = np.arange(0.0, 30.0001, 0.002)
r_ref = 1.0 - np.exp(-2.0 * t_eval)
R_num = np.array([2.0])
R_den = np.array([1.0, 2.0])  # R(s) = (1/s) * 2/(s+2), so impulse(CL * R_part) = step(CL * 2/(s+2))!
w_grid = np.logspace(-2, 2.5, 4000)
s_jw = 1j * w_grid

def eval_pid(theta):
    kp, ki, kd = float(theta[0]), float(theta[1]), float(theta[2])
    # C(s) = kp + ki/s + kd*s/(0.05s+1) = [(kp*0.05 + kd)s^2 + (kp + ki*0.05)s + ki] / [s*(0.05s+1)]
    c_num = np.array([0.05 * kp + kd, kp + 0.05 * ki, ki])
    c_den = np.array([0.05, 1.0, 0.0])
    l_num = np.convolve(c_num, P_num)
    l_den = np.convolve(c_den, P_den)
    cl_den = np.polyadd(l_den, l_num)
    poles = np.roots(cl_den)
    if np.max(poles.real) >= -1e-4:
        return dict(stable=False, obj=10.0, itae=99.0, ju=99.0, pm=-99.0, ms=99.0, os=99.0, ud0=2*(kp+20*kd))
    L_w = np.polyval(l_num, s_jw) / np.polyval(l_den, s_jw)
    S_w = 1.0 / (1.0 + L_w)
    ms = float(np.max(np.abs(S_w)))
    # PM
    mags = np.abs(L_w)
    idx_pm = np.argmin(np.abs(mags - 1.0))
    ang = np.degrees(np.unwrap(np.angle(L_w)))[idx_pm]
    pm = 180.0 + ang
    # Smooth step y(t): step response of CL * 2/(s+2)
    y_num = np.convolve(l_num, R_num)
    y_den = np.convolve(cl_den, R_den)
    _, y = signal.step(signal.lti(y_num, y_den), T=t_eval)
    # Control signal u(t): C/(1+PC) * R = (c_num*P_den)/(cl_den) * 2/(s+2)
    u_num = np.convolve(np.convolve(c_num, P_den), R_num)
    _, u = signal.step(signal.lti(u_num, y_den), T=t_eval)
    # Rate ud(t): impulse of s*u_num/y_den = step(u_num * [1,0] / y_den) wait: du/dt
    ud = np.gradient(u, t_eval)
    ud0 = 2.0 * (kp + 20.0 * kd)
    itae = float(np.trapezoid(t_eval * np.abs(r_ref - y), t_eval))
    ju = float(np.trapezoid(u ** 2, t_eval))
    os_pct = float((np.max(y) - 1.0) * 100.0)
    obj = 0.6 * (itae / 5.0) + 0.4 * (ju / 3.0)
    # Gain margin (phase crossing near -180 deg)
    ang_full = np.degrees(np.unwrap(np.angle(L_w)))
    pc_idx = np.where(np.diff(np.sign(ang_full + 180.0)) != 0)[0]
    kg_db = 20.0 * np.log10(1.0 / np.abs(L_w[pc_idx[0]])) if len(pc_idx) else 99.0
    return dict(stable=True, obj=obj, itae=itae, ju=ju, pm=pm, kg=float(kg_db), ms=ms, os=os_pct, ud0=ud0, umax=float(np.max(np.abs(u))), udmax=max(ud0, float(np.max(np.abs(ud)))))

pts = [
    ('P1', (0.70, 0.05, 0.25)),
    ('P2', (1.00, 0.10, 0.50)),
    ('P3', (1.12, 0.14, 0.56)),
    ('P4', (1.2149, 0.1977, 0.6380)),
    ('E_viol', (2.25, 0.42, 1.50)),
]
res_pts = {k: eval_pid(v) for k, v in pts}
for k, r in res_pts.items():
    print(f"{k}: ITAE={r['itae']:.4f}, Ju={r['ju']:.4f}, J={r['obj']:.5f}, OS={r['os']:.2f}%, ud0={r['ud0']:.2f}, Ms={r['ms']:.3f}")

# Run SLSQP from P2 to capture exact 8-step objective trace
trace = []
def obj_fn(x):
    return eval_pid(x)['obj']

def cb_fn(xk):
    r = eval_pid(xk)
    trace.append((xk.copy(), r['obj'], r['ud0'], r['os']))

cons = [
    {'type': 'ineq', 'fun': lambda x: 27.9498 - 2.0 * (x[0] + 20.0 * x[2])},
    {'type': 'ineq', 'fun': lambda x: 20.0 - eval_pid(x)['os']},
    {'type': 'ineq', 'fun': lambda x: 1.65 - eval_pid(x)['ms']},
    {'type': 'ineq', 'fun': lambda x: eval_pid(x)['pm'] - 45.0},
    {'type': 'ineq', 'fun': lambda x: eval_pid(x)['kg'] - 6.0},
]
x0 = np.array([1.00, 0.10, 0.50])
trace.append((x0.copy(), eval_pid(x0)['obj'], eval_pid(x0)['ud0'], eval_pid(x0)['os']))
opt = optimize.minimize(obj_fn, x0, method='SLSQP', bounds=[(0.2, 3.0), (0.01, 1.0), (0.05, 1.5)],
                        constraints=cons, callback=cb_fn, options={'maxiter': 20, 'ftol': 1e-4})
print(f"SLSQP nit={opt.nit}, x*={np.round(opt.x, 4)}, J*={opt.fun:.5f}, trace_len={len(trace)}")

# ============================================================
# Fig 1: (a) Pareto (ITAE vs Ju), (b) Typical I/II Desired Bode, (c) SLSQP Convergence vs Bad Seed
# ============================================================
fig, axes = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

# (a) Pareto
ax = axes[0]
pareto_names = ['P1', 'P2', 'P3', 'P4']
itaes = [res_pts[n]['itae'] for n in pareto_names]
jus = [res_pts[n]['ju'] for n in pareto_names]
ax.plot(itaes, jus, color='#2563EB', lw=2.0, zorder=3, label='可行非支配 Pareto 前沿 ($P_1\\sim P_4$)')
ax.scatter(itaes, jus, color='#2563EB', s=55, zorder=5)
offsets = {'P1': (-2.2, 0.14), 'P2': (0.6, 0.14), 'P3': (0.6, 0.16), 'P4': (0.7, 0.18)}
for n in pareto_names:
    r = res_pts[n]
    dx, dy = offsets[n]
    lbl = f"${n[0]}_{n[1]}$" if n != 'P4' else "$P_4$ (留余解)\n($J=0.969$)"
    ax.annotate(lbl, xy=(r['itae'], r['ju']), xytext=(r['itae'] + dx, r['ju'] + dy),
                fontsize=7.8, color='#1E3A8A', ha='center')

rv = res_pts['E_viol']
ax.scatter([rv['itae']], [rv['ju']], color='#DC2626', marker='X', s=85, zorder=6,
           label='越界淘汰反例 $E_{\\mathrm{viol}}$')
ax.annotate('$E_{\\mathrm{viol}}$\n($\\dot{u}(0^+)=64.50>28$)', xy=(rv['itae'], rv['ju']),
            xytext=(rv['itae'] + 3.2, rv['ju'] - 0.35),
            arrowprops=dict(arrowstyle='->', color='#DC2626', lw=1.0),
            fontsize=7.7, color='#991B1B')
ax.set_xlim(1.5, 20.0)
ax.set_ylim(0.3, 3.6)
ax.grid(True, alpha=0.25)
ax.set_xlabel('跟踪误差指标 $\\mathrm{ITAE}$')
ax.set_ylabel('控制能耗指标 $J_u=\\int_0^{30}u^2 dt$')
ax.set_title('(a) 约束硬门槛下的可行 Pareto 前沿与淘汰反例')
ax.legend(loc='upper right', fontsize=7.0, framealpha=0.93)

# (b) Typical I and II Desired Bode
ax = axes[1]
wb_freq = np.logspace(-1.2, 2.0, 700)
sb = 1j * wb_freq
Ld1 = 2.5 / (sb * (0.2 * sb + 1.0))
G01 = 1.0 / (sb * (0.8 * sb + 1.0))
Ld2 = 8.944272 * (0.5 * sb + 1.0) / (sb**2 * (0.1 * sb + 1.0))
G02 = 2.0 / (sb * (sb + 1.0))
ax.semilogx(wb_freq, 20 * np.log10(np.abs(G01)), color='#93C5FD', ls='--', lw=1.5, label='典型I对象 $G_{0,\\mathrm{I}}$')
ax.semilogx(wb_freq, 20 * np.log10(np.abs(Ld1)), color='#2563EB', lw=2.0, label='期望 $L_{d,\\mathrm{I}}$ ($\\gamma=65.5^\\circ$)')
ax.semilogx(wb_freq, 20 * np.log10(np.abs(G02)), color='#A7F3D0', ls='--', lw=1.5, label='典型II对象 $G_{0,\\mathrm{II}}$')
ax.semilogx(wb_freq, 20 * np.log10(np.abs(Ld2)), color='#059669', lw=2.0, label='期望 $L_{d,\\mathrm{II}}$ ($\\gamma=41.8^\\circ, h=5$)')
ax.axhline(0, color='#475569', lw=0.9, ls=':')
ax.scatter([2.275449, 4.472136], [0, 0], color=['#2563EB', '#059669'], s=32, zorder=6)
ax.annotate('$\\omega_{c,\\mathrm{I}}=2.28$', xy=(2.275, 0), xytext=(0.45, -18),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.5, color='#1E40AF')
ax.annotate('$\\omega_{m,\\mathrm{II}}=4.47$', xy=(4.472, 0), xytext=(9.5, 16),
            arrowprops=dict(arrowstyle='->', color='#059669', lw=0.9), fontsize=7.5, color='#065F46')
ax.set_ylim(-55, 65)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('开环对数幅值 (dB)')
ax.set_title('(b) 典型 I/II 型期望开环 Bode 综合对比')
ax.legend(loc='lower left', fontsize=6.8, framealpha=0.93)

# (c) SLSQP Convergence vs Bad Random Seed (unstable closed-loop poles!)
ax = axes[2]
iters = list(range(len(trace)))
objs = [t_item[1] for t_item in trace]
ax.plot(iters, objs, color='#2563EB', lw=1.8, zorder=3,
        label=f'可行热启动 $P_2$ SLSQP 迭代 ($1.434\\to 0.965$)')
for i, (ov, ok) in enumerate(zip(objs, [(t_item[2] <= 28.0001 and t_item[3] <= 20.005) for t_item in trace])):
    if ok:
        ax.scatter([i], [ov], color='#2563EB', s=42, zorder=5)
    else:
        ax.scatter([i], [ov], facecolors='white', edgecolors='#D97706', marker='^', s=58, lw=1.6, zorder=6,
                   label='试探越界步 ($\\sigma\\%>20\\%$, 随后拉回)' if i == 2 else None)
ax.axhline(res_pts['P4']['obj'], color='#059669', ls='--', lw=1.2, label='安全留余前沿 $P_4$ ($J=0.96917, \\sigma\\%=19.90\\%$)')
ax.scatter([0], [objs[0]], color='#D97706', s=65, zorder=6)
ax.annotate(f'热启动 $P_2$\n$J_0={objs[0]:.3f}$', xy=(0, objs[0]), xytext=(1.2, 1.37),
            arrowprops=dict(arrowstyle='->', color='#D97706', lw=0.9), fontsize=7.6, color='#B45309')
red_pct = (objs[0] - objs[-1]) / objs[0] * 100.0
ax.annotate(f'SLSQP 终点 ($J^*={objs[-1]:.5f}$)\n降幅 ${red_pct:.2f}\\%$', xy=(iters[-1], objs[-1]), xytext=(max(1.5, iters[-1]-3.5), 1.08),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.6, color='#1E40AF')
# Show bad random seed pole status callout
bad_seed = eval_pid((0.25, 0.80, 0.06))
assert not bad_seed['stable']
ax.text(0.50, 0.56, '对照坏随机初值 $(0.25, 0.80, 0.06)$:\n闭环含 RHP 极点（初始即失稳 $J\\to+\\infty$）\n无法提供有效梯度下降方向',
        transform=ax.transAxes, fontsize=7.3, color='#991B1B', ha='center',
        bbox=dict(boxstyle='round,pad=0.45', facecolor='#FEF2F2', edgecolor='#FCA5A5'))
ax.set_xlim(-0.4, max(iters[-1] + 0.6, 5.5))
ax.set_ylim(0.88, 1.52)
ax.grid(True, alpha=0.25)
ax.set_xlabel('SLSQP 迭代步 $k$')
ax.set_ylabel('无惩罚多目标代价值 $J(\\theta_k)$')
ax.set_title('(c) 可行热启动寻优收敛 vs 失稳坏初值对比')
ax.legend(loc='upper right', fontsize=6.8, framealpha=0.93)

fig.tight_layout()
fig.savefig(f'{OUT_PUB}/4-6-fig-01-pareto-desired-bode-and-opt.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-6-fig-01-pareto-desired-bode-and-opt.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PUB}/4-6-fig-01-pareto-desired-bode-and-opt.pdf', bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-6-fig-01-pareto-desired-bode-and-opt.pdf', bbox_inches='tight')
plt.close(fig)

# ============================================================
# Fig 2: (a) 4-Gate AI Compliance Flowchart, (b) Non-Proper PD |CS(jw)| Counterexample, (c) RHP Cancellation T vs PS
# ============================================================
fig2, axes2 = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

# (a) 4-gate flowchart
ax = axes2[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
gates = [
    (8.1, '#EFF6FF', '#2563EB', '闸门一：因果性与正则/真分式', '核验 $m\\leq n$；拒绝超前无滤波微分'),
    (6.0, '#FEF2F2', '#DC2626', '闸门二：不稳定零极点禁消律', '禁止 $C(s)$ 抵消开环 RHP 极点/零点'),
    (3.9, '#FFFBEB', '#D97706', '闸门三：双裕度与高频噪声增益', '校验 $\\gamma\\geq 45^\\circ, K_g\\geq 6$ dB 与 $|CS|\\leq 15$'),
    (1.8, '#ECFDF5', '#059669', '闸门四：采样离散与步长敏感度', '校验 $T_s=0.005$ s 离散延迟与步长鲁棒性'),
]
for y0, fc, ec, title, sub in gates:
    rect = patches.FancyBboxPatch((0.6, y0 - 0.65), 8.8, 1.45, boxstyle='round,pad=0.18',
                                  facecolor=fc, edgecolor=ec, linewidth=1.4)
    ax.add_patch(rect)
    ax.text(5.0, y0 + 0.25, title, ha='center', va='center', fontsize=8.3, fontweight='bold', color='#0F172A')
    ax.text(5.0, y0 - 0.25, sub, ha='center', va='center', fontsize=7.3, color='#334155')
for y_top, y_bot in [(7.45, 6.80), (5.35, 4.70), (3.25, 2.60)]:
    ax.annotate('', xy=(5.0, y_bot), xytext=(5.0, y_top),
                arrowprops=dict(arrowstyle='->', color='#475569', lw=1.4))
ax.set_title('(a) AI 辅助控制器四道工程合规复核闸门', pad=8)

# (b) Counterexample 1: |CS(jw)| for C_bad1=2.5(s+1) vs Proper PID P4
ax = axes2[1]
w_n = np.logspace(0, 2.2, 600)
sn = 1j * w_n
Pn = 1.0 / (sn * (sn + 1.0) * (0.2 * sn + 1.0))
C_bad1 = 2.5 * (sn + 1.0)
CS_bad1 = C_bad1 / (1.0 + Pn * C_bad1)
kp4, ki4, kd4 = 1.2149, 0.1977, 0.6380
C_ok = kp4 + ki4 / sn + kd4 * sn / (0.05 * sn + 1.0)
CS_ok = C_ok / (1.0 + Pn * C_ok)
ax.loglog(w_n, np.abs(CS_bad1), color='#DC2626', lw=2.0, label='非正则 $C_{\\mathrm{bad},1}=2.5(s+1)$ ($m>n$)')
ax.loglog(w_n, np.abs(CS_ok), color='#2563EB', lw=2.0, label='合规安全留余解 $P_4$')
ax.axhline(15.0, color='#475569', ls='--', lw=1.2, label='高频控制放大硬上限 $|CS|\\leq 15$')
ax.axvspan(10.0, 100.0, color='#FEE2E2', alpha=0.45, label='考核噪声频段 $[10, 100]$ rad/s')
cs10 = float(abs(2.5*(10j+1)/(1 + 2.5*(10j+1)/(10j*(10j+1)*(2j+1)))))
cs100 = float(abs(2.5*(100j+1)/(1 + 2.5*(100j+1)/(100j*(100j+1)*(20j+1)))))
ax.scatter([10.0, 100.0], [cs10, cs100], color='#DC2626', s=36, zorder=6)
ax.annotate(f'$|CS(j10)|={cs10:.2f}>15$', xy=(10, cs10), xytext=(1.5, 45),
            arrowprops=dict(arrowstyle='->', color='#991B1B', lw=0.9), fontsize=7.4, color='#991B1B')
ax.annotate(f'$|CS(j100)|={cs100:.2f}$', xy=(100, cs100), xytext=(15, 220),
            arrowprops=dict(arrowstyle='->', color='#991B1B', lw=0.9), fontsize=7.4, color='#991B1B')
ax.set_xlim(1.0, 150.0)
ax.set_ylim(0.5, 420.0)
ax.grid(True, which='both', alpha=0.25)
ax.set_xlabel('角频率 $\\omega$ (rad/s)')
ax.set_ylabel('控制灵敏度幅值 $|C(j\\omega)S(j\\omega)|$')
ax.set_title('(b) 反例一：非正则 PD 高频噪声放大失格')
ax.legend(loc='lower right', fontsize=6.5, framealpha=0.93)

# (c) Counterexample 2: RHP cancellation T_red vs PS
ax = axes2[2]
t_c = np.linspace(0, 6.0, 600)
# T_red(s) = 10*(s+4) / (s^3+13s^2+40s+40)
_, y_tred = signal.step(signal.lti([10.0, 40.0], [1.0, 13.0, 40.0, 40.0]), T=t_c)
# PS(s) = s*(s+10) / ((s-1)*(s^3+13s^2+40s+40)) under unit impulse input disturbance
den_ps = np.convolve([1.0, -1.0], [1.0, 13.0, 40.0, 40.0])
_, y_ps_imp = signal.impulse(signal.lti([1.0, 10.0, 0.0], den_ps), T=t_c)
ax.plot(t_c, y_tred, color='#2563EB', lw=2.0, label='表面参考阶跃 $T_{\\mathrm{red}}(s)$（收敛假象）')
ax.plot(t_c, y_ps_imp, color='#DC2626', lw=2.0, ls='--', label='输入扰动脉冲响应 $PS(s)$（沿 $e^{+t}$ 发散）')
ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.annotate('留数 $+0.1170\\,e^{+t}$ 驱动发散\n(约化掩盖内部极点 $s=+1$)', xy=(4.5, y_ps_imp[450]),
            xytext=(1.1, 14.0), arrowprops=dict(arrowstyle='->', color='#DC2626', lw=0.9),
            fontsize=7.5, color='#991B1B')
ax.set_xlim(0, 6.0)
ax.set_ylim(-0.5, 22.0)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('系统输出响应')
ax.set_title('(c) 反例二：RHP 对消假稳定与扰动发散')
ax.legend(loc='upper left', fontsize=6.7, framealpha=0.93)

fig2.tight_layout()
fig2.savefig(f'{OUT_PUB}/4-6-fig-02-ai-compliance-and-counterexamples.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-6-fig-02-ai-compliance-and-counterexamples.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PUB}/4-6-fig-02-ai-compliance-and-counterexamples.pdf', bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-6-fig-02-ai-compliance-and-counterexamples.pdf', bbox_inches='tight')
plt.close(fig2)
print(f"Saved 4-6 figures! cs10={cs10:.4f}, cs100={cs100:.4f}, PS_end={y_ps_imp[-1]:.4f}")
