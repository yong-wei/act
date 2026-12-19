import os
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

OUT_PUB = 'course-content/authoring/lessons/5-3/media/published'
OUT_PROC = 'course-content/authoring/lessons/5-3/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)


def save_fig(fig, name):
    for d in (OUT_PROC, OUT_PUB):
        fig.savefig(os.path.join(d, name + '.png'), dpi=220, bbox_inches='tight')
        fig.savefig(os.path.join(d, name + '.pdf'), bbox_inches='tight')
    plt.close(fig)


# ==============================================================================
# Fig 1: DP 2-DOF Coupled MIMO Hard-Constrained MPC vs Uncoordinated PID + Entry Map
# Coupled DP discrete plant (Ts=0.4s):
# x_{k+1} = Ad x_k + Bd u_k, Ad = diag(0.92, 0.94), Bd = 0.4 * [[1.0, 0.42], [0.38, 1.0]]
# Setpoint: x1_ref = 1.0 (surge move), x2_ref = 0.0 (keep sway inside |x2| <= 0.12 safety corridor!)
# Thruster limits: |u1| <= 0.85, |u2| <= 0.85
# ==============================================================================
Ts = 0.4
Ad = np.array([[0.92, 0.0], [0.0, 0.94]])
Bd = 0.4 * np.array([[1.0, 0.42], [0.38, 1.0]])
N_sim = 35
t_dp = np.arange(N_sim + 1) * Ts

# 1) Uncoordinated diagonal SISO PI (ignoring coupling & x2 safety bound)
x_pid = np.zeros((N_sim + 1, 2))
u_pid = np.zeros((N_sim, 2))
ix = np.zeros(2)
for k in range(N_sim):
    e = np.array([1.0, 0.0]) - x_pid[k]
    uc = np.clip(1.6 * e + 0.35 * ix, -0.85, 0.85)
    u_pid[k] = uc
    x_pid[k + 1] = Ad @ x_pid[k] + Bd @ uc
    ix += Ts * e

# 2) Receding-horizon constrained MPC (Np=10) minimizing J = sum(||x-ref||_Q^2 + ||u||_R^2)
# subject to |u|<=0.85 and state safety corridor |x2|<=0.12!
Np = 10
Q_mpc = np.diag([10.0, 30.0])
R_mpc = np.diag([0.25, 0.25])
x_mpc = np.zeros((N_sim + 1, 2))
u_mpc = np.zeros((N_sim, 2))
ref = np.array([1.0, 0.0])

for k in range(N_sim):
    xk = x_mpc[k]
    def cost(U_flat):
        U = U_flat.reshape((Np, 2))
        st = xk.copy()
        J = 0.0
        for j in range(Np):
            st = Ad @ st + Bd @ U[j]
            err = st - ref
            J += float(err @ Q_mpc @ err + U[j] @ R_mpc @ U[j])
        return J

    def cons_x2_hi(U_flat):
        U = U_flat.reshape((Np, 2))
        st = xk.copy()
        vals = []
        for j in range(Np):
            st = Ad @ st + Bd @ U[j]
            vals.append(0.12 - st[1])
        return np.array(vals)

    def cons_x2_lo(U_flat):
        U = U_flat.reshape((Np, 2))
        st = xk.copy()
        vals = []
        for j in range(Np):
            st = Ad @ st + Bd @ U[j]
            vals.append(st[1] + 0.12)
        return np.array(vals)

    bounds = [(-0.85, 0.85)] * (2 * Np)
    res = optimize.minimize(cost, np.zeros(2 * Np), method='SLSQP', bounds=bounds,
                            constraints=[{'type': 'ineq', 'fun': cons_x2_hi}, {'type': 'ineq', 'fun': cons_x2_lo}],
                            options={'maxiter': 80, 'ftol': 1e-6})
    u0 = np.clip(res.x[:2], -0.85, 0.85)
    u_mpc[k] = u0
    x_mpc[k + 1] = Ad @ xk + Bd @ u0

print(f'DP Coupled max|x2|: PID={np.max(np.abs(x_pid[:,1])):.4f} (violates 0.12!), MPC={np.max(np.abs(x_mpc[:,1])):.4f} (respects 0.12!), final x1: PID={x_pid[-1,0]:.3f}, MPC={x_mpc[-1,0]:.3f}')

fig, axes = plt.subplots(1, 2, figsize=(12.8, 4.6))
ax = axes[0]
ax.plot(t_dp, x_pid[:, 0], color='#dc2626', ls='--', lw=1.9, label='独立单回路纵荡 $x_1$')
ax.plot(t_dp, x_pid[:, 1], color='#dc2626', lw=2.1, label=f'独立单回路横荡 $x_2$ (峰值 {np.max(np.abs(x_pid[:,1])):.3f}>0.12)')
ax.plot(t_dp, x_mpc[:, 0], color='#2563eb', ls='--', lw=1.9, label='硬约束 MPC 纵荡 $x_1$')
ax.plot(t_dp, x_mpc[:, 1], color='#16a34a', lw=2.3, label=f'硬约束 MPC 横荡 $x_2$ (峰值 {np.max(np.abs(x_mpc[:,1])):.3f}$\\leq$0.12)')
ax.axhline(0.12, color='#b91c1c', ls=':', lw=1.3, label='横向安全走廊硬约束 $|x_2|\\leq 0.12$')
ax.axhline(-0.12, color='#b91c1c', ls=':', lw=1.3)
ax.set_xlim(0, t_dp[-1])
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('平台位置偏移（归一化）')
ax.set_title('(a) 半潜平台 DP 强耦合硬约束：单回路越线 vs MPC 协调避限')
ax.legend(loc='center right', fontsize=7.6)
ax.grid(alpha=0.25)

ax = axes[1]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.set_xticks([2.0, 5.0, 8.0])
ax.set_xticklabels(['低\n（低阶机理清晰）', '中\n（参数慢漂可辨）', '高\n（高维非结构化）'])
ax.set_yticks([2.0, 5.0, 8.0])
ax.set_yticklabels(['单回路无硬约束', '周期饱和可抗', 'MIMO 强耦合\n硬约束频繁激活'])
ax.add_patch(patches.Rectangle((0.3, 0.3), 4.5, 4.7, fc='#eff6ff', ec='#2563eb', lw=1.5))
ax.text(2.55, 2.65, '经典 PID / 回路成形 + 抗饱和\n（微秒确定性，解析裕度完备）', ha='center', va='center', fontsize=8.5, fontweight='bold', color='#1e3a8a')
ax.add_patch(patches.Rectangle((0.3, 5.3), 5.6, 4.3, fc='#ecfdf5', ec='#16a34a', lw=1.5))
ax.text(3.1, 7.45, '多变量硬约束 MPC 迁移区\n（需明确机理预测模型 + 在线 QP 算力）', ha='center', va='center', fontsize=8.5, fontweight='bold', color='#065f46')
ax.add_patch(patches.Rectangle((6.2, 4.5), 3.5, 5.1, fc='#fef3c7', ec='#d97706', lw=1.5))
ax.text(7.95, 7.05, '弱模型数据驱动 / RL\n进入条件区\n（高维强非线性 +\n低成本孪生沙盒 +\n必须加安全屏障兜底）', ha='center', va='center', fontsize=8.2, fontweight='bold', color='#92400e')
ax.add_patch(patches.Rectangle((6.2, 0.3), 3.5, 3.8, fc='#f3f4f6', ec='#6b7280', lw=1.2, ls='--'))
ax.text(7.95, 2.2, '先补低阶辩识建模\n反例警示：低阶对象\n盲目上 RL 得不偿失', ha='center', va='center', fontsize=8.0, color='#374151')
ax.set_xlabel('第一性原理机理建模代价 / 非结构化维度')
ax.set_ylabel('多变量耦合与物理约束强度')
ax.set_title('(b) 经典、MPC 与数据驱动/RL 工程进入条件决策图')

fig.tight_layout()
save_fig(fig, '5-3-fig-01-mpc-and-rl-entry-map')

# ==============================================================================
# Fig 2: Ship Heading Autopilot KP-282 (Nomoto G=0.18/(s*(8s+1)), |delta|<=35 deg, |d_delta/dt|<=5 deg/s)
# ==============================================================================
def sim_ship_heading(aw=True, psi_ref=45.0, T_end=80.0, dt=0.05):
    # Nomoto: psi' = r, 8 r' + r = 0.18 * (delta + d_wave)
    # Lead-PID / filtered PID: Kp=2.4, Ki=0.18, Kd=10.0 (N_f: tau_d=0.5s) -> Ti=13.33, Td=4.17, Tt=5.0s
    Kp, Ki, Kd, tau_d = 2.4, 0.18, 10.0, 0.5
    Tt = np.sqrt((Kp / Ki) * (Kd / Kp))  # ~ 7.45s
    n = int(T_end / dt) + 1
    t = np.arange(n) * dt
    psi, r, xd, I_st, d_act = 0.0, 0.0, 0.0, 0.0, 0.0
    psis, d_acts, d_cmds, ints = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    for k in range(n):
        d_wave = 3.0 + 2.5 * np.sin(0.35 * t[k])  # steady bias + periodic sea wave disturbance (deg eq.)
        psis[k], d_acts[k], ints[k] = psi, d_act, I_st
        e = psi_ref - psi
        d_rate_filt = (psi - xd) / tau_d  # derivative on measurement to avoid setpoint kick
        u_cmd = Kp * e + I_st - Kd * d_rate_filt
        d_cmds[k] = u_cmd
        # Hydraulic steering actuator: angle limit +-35 deg + rate limit +-5 deg/s
        u_target = float(np.clip(u_cmd, -35.0, 35.0))
        rate = float(np.clip((u_target - d_act) / dt, -5.0, 5.0))
        d_next = float(np.clip(d_act + dt * rate, -35.0, 35.0))
        if aw:
            dI = Ki * e + (d_act - u_cmd) / Tt
        else:
            dI = Ki * e
        I_st += dt * dI
        xd += dt * d_rate_filt
        # RK2 plant
        r1 = r + 0.5 * dt * (0.18 * (d_act + d_wave) - r) / 8.0
        psi1 = psi + 0.5 * dt * r
        r += dt * (0.18 * (d_act + d_wave) - r1) / 8.0
        psi += dt * r1
        d_act = d_next
    os = (np.max(psis) / psi_ref - 1.0) * 100.0
    return t, psis, d_acts, ints, os

t_s, psi_no, d_no, int_no, os_no = sim_ship_heading(aw=False)
_, psi_aw, d_aw, int_aw, os_aw = sim_ship_heading(aw=True)
print(f'Ship KP-282: No-AW OS={os_no:.2f}%, final={psi_no[-1]:.2f} | Back-calc AW OS={os_aw:.2f}%, final={psi_aw[-1]:.2f}')

fig, axes = plt.subplots(1, 2, figsize=(12.6, 4.5))
ax = axes[0]
ax.plot(t_s, psi_no, color='#dc2626', lw=2.0, label=rf'无抗饱和 PID ($\sigma={os_no:.1f}\%$, 退饱和剧震)')
ax.plot(t_s, psi_aw, color='#2563eb', lw=2.2, label=rf'回算抗饱和 PID ($\sigma={os_aw:.1f}\%$, 平稳抗浪镇定)')
ax.axhline(45.0, color='#16a34a', ls='--', lw=1.2, label='目标航向 $45^\\circ$（含海浪流扰动）')
ax.set_xlim(0, 80.0)
ax.set_ylim(-6, 122)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('船首向角 $\\psi(t)$ (deg)')
ax.set_title('(a) 船舶自动舵在大角转向与海浪流扰动下的闭环航向响应')
ax.legend(loc='upper right', fontsize=8.0)
ax.grid(alpha=0.25)

ax = axes[1]
ax.plot(t_s, d_no, color='#dc2626', lw=1.9, ls='--', label='无抗饱和实际舵角 $\\delta_{\\mathrm{no}}(t)$')
ax.plot(t_s, d_aw, color='#2563eb', lw=2.1, label='回算抗饱和实际舵角 $\\delta_{\\mathrm{aw}}(t)$')
ax.axhline(35.0, color='#991b1b', ls=':', lw=1.3, label='液压舵机物理满舵限幅 $\\pm 35^\\circ$（速率限 $\\pm 5^\\circ/\\mathrm{s}$）')
ax.axhline(-35.0, color='#991b1b', ls=':', lw=1.3)
ax.set_xlim(0, 80.0)
ax.set_ylim(-62, 42)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('实际执行舵角 $\\delta(t)$ (deg)')
ax.set_title('(b) $\\pm 35^\\circ$ 舵角及 $\\pm 5^\\circ/\\mathrm{s}$ 速率双限幅下的退饱和对照')
ax.legend(loc='lower left', fontsize=7.6)
ax.grid(alpha=0.25)

fig.tight_layout()
save_fig(fig, '5-3-fig-02-ship-heading-antiwindup')

# ==============================================================================
# Fig 3: MASS Hierarchical Architecture & 5-Dimension Engineering Matrix
# ==============================================================================
fig, axes = plt.subplots(1, 2, figsize=(13.6, 4.8))
ax = axes[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
layers = [
    (0.6, 7.9, 8.8, 1.45, '#eff6ff', '#2563eb', '1. 环境感知与状态估计层\n海事雷达/AIS/惯导融合，估计风浪流扰动与安全航道边界'),
    (0.6, 5.65, 8.8, 1.45, '#f0fdf4', '#16a34a', '2. 制导与轨迹规划层 (Guidance)\nCOLREGs 避碰规划，可按进入条件接入 MPC 或安全 RL 策略'),
    (0.6, 3.4, 8.8, 1.45, '#fef2f2', '#dc2626', '3. 物理安全屏障与兜底闸门 (Safety Guard)\nOOD 分布外拦截 + 硬限幅/屏障检查，异常即切回可靠内环'),
    (0.6, 1.0, 8.8, 1.55, '#f5f3ff', '#7c3aed', '4. 高频确定性伺服与抗饱和执行内环 (Control)\n抗饱和航向/姿态伺服 + 舵角 $\\pm 35^\\circ$、转舵速率 $\\pm 5^\\circ/\\mathrm{s}$ 双限幅保护（物理执行基石）'),
]
for x, y, w, h, fc, ec, txt in layers:
    ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.18', fc=fc, ec=ec, lw=1.6))
    ax.text(x + w / 2, y + h / 2, txt, ha='center', va='center', fontsize=8.0, fontweight='bold', color='#111827')
for yt, yb in [(7.9, 7.1), (5.65, 4.85), (3.4, 2.55)]:
    ax.annotate('', xy=(5.0, yb), xytext=(5.0, yt), arrowprops=dict(arrowstyle='->', color='#334155', lw=1.8))
ax.set_title('(a) 海上自主水面船舶（MASS）分层协同与安全兜底架构')

ax = axes[1]
ax.axis('off')
cols = ['对比维度', '经典鲁棒 + 抗饱和', '硬约束 MPC', '数据驱动 / RL + 屏障']
rows = [
    ['进入条件', '低阶机理清、\n无紧密硬约束耦合', '多变量耦合、滞后、\n硬约束频繁激活', '高维强非线性、模型极难\n且具高保真数字孪生'],
    ['信息需求', '传递函数/名义框图\n与不确定上界', '精确耦合状态模型、\n全状态与约束边界', '海量合规交互样本\n与完整奖励/安全定义'],
    ['算力确定性', '极高（微秒级解析）', '中（毫秒级在线 QP，\n须防无解超时）', '推理快但训练极重，\n依赖安全滤波器算力'],
    ['验证代价', '低（解析裕度 + 水床）', '高（闭环可行性与\n降级测试矩阵）', '极高（覆盖全域场景与\nOOD 抗扰泛化测试）'],
    ['主要风险', '高维强耦合协调弱', '模型失配致优化不可行', 'OOD 失稳、黑箱难解释、\n缺安全屏障致直接越界'],
]
tbl = ax.table(cellText=rows, colLabels=cols, loc='center', cellLoc='center')
tbl.auto_set_font_size(False)
tbl.set_fontsize(7.7)
tbl.scale(1.0, 2.35)
for (r_idx, c_idx), cell in tbl.get_celld().items():
    if r_idx == 0:
        cell.set_facecolor('#1e3a8a')
        cell.set_text_props(color='white', fontweight='bold')
    elif c_idx == 0:
        cell.set_facecolor('#f1f5f9')
        cell.set_text_props(fontweight='bold')
    else:
        cell.set_facecolor('white' if r_idx % 2 == 1 else '#f8fafc')
ax.set_title('(b) 三类控制路线五维工程结构化对照矩阵')

fig.tight_layout()
save_fig(fig, '5-3-fig-03-mass-architecture-and-safety')
print('5-3 figures generated successfully.')
