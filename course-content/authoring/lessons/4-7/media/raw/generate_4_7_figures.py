import os
import numpy as np
from scipy import signal
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti TC', 'STHeiti', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'
plt.rcParams['font.size'] = 9.5

OUT_PUB = 'course-content/authoring/lessons/4-7/media/published'
OUT_PROC = 'course-content/authoring/lessons/4-7/media/processed'
os.makedirs(OUT_PUB, exist_ok=True)
os.makedirs(OUT_PROC, exist_ok=True)

# ============================================================
# Fig 1 (PRE-LOCK NO-SPOILER): Gate Flow, 3-Plant Characteristics, Blank Decomposition Card
# ============================================================
fig, axes = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

# (a) Assessment 5 strong timeline & server gate flow
ax = axes[0]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
steps = [
    (8.3, '#EFF6FF', '#2563EB', '阶段一：6–8 分钟无工具手写', '关闭 AI 与仿真器；双对象短判+主对象手算'),
    (6.2, '#FFFBEB', '#D97706', '统一停笔 -> 2–3 分钟拍照上传', '共用锁定记录；异常留存纸质原卷+核验登记'),
    (4.1, '#ECFDF5', '#059669', '服务端强时序闸门解锁', '仅在本人锁定或纸质核验后开放 AI/寻优'),
    (2.0, '#F5F3FF', '#7C3AED', 'CO3 + CO4 分维度独立计分', 'CO3 看手算权衡，CO4 看反例核验与裁决'),
]
for y0, fc, ec, t_txt, s_txt in steps:
    rect = patches.FancyBboxPatch((0.5, y0 - 0.65), 9.0, 1.4, boxstyle='round,pad=0.18',
                                  facecolor=fc, edgecolor=ec, linewidth=1.4)
    ax.add_patch(rect)
    ax.text(5.0, y0 + 0.25, t_txt, ha='center', va='center', fontsize=8.1, fontweight='bold', color='#0F172A')
    ax.text(5.0, y0 - 0.25, s_txt, ha='center', va='center', fontsize=7.1, color='#334155')
for y_top, y_bot in [(7.65, 6.95), (5.55, 4.85), (3.45, 2.75)]:
    ax.annotate('', xy=(5.0, y_bot), xytext=(5.0, y_top),
                arrowprops=dict(arrowstyle='->', color='#475569', lw=1.4))
ax.set_title('(a) 考核 5 时钟纪律与服务端解锁闸门', pad=8)

# (b) Intrinsic plant dynamics comparison (no spoilers!)
ax = axes[1]
cats = ['开环不稳极点', '大惯性时标', '低超调/舒适性', '高响应带宽需求', '噪声/舵率敏感']
y_pos = np.arange(len(cats))
h = 0.25
cruise_v = [0.0, 0.90, 0.95, 0.35, 0.85]
dest_v = [0.0, 0.45, 0.55, 0.85, 0.80]
car_v = [1.0, 0.15, 0.40, 0.95, 0.70]
ax.barh(y_pos + h, cruise_v, height=h, color='#2563EB', label='大型邮轮 $0.4/[s(4s+1)]$')
ax.barh(y_pos, dest_v, height=h, color='#D97706', label='驱逐舰 $1.2/[s(1.5s+1)(0.2s+1)]$')
ax.barh(y_pos - h, car_v, height=h, color='#DC2626', label='Car Lab 平衡内环 $1/(s^2-1)$')
ax.set_yticks(y_pos)
ax.set_yticklabels(cats, fontsize=7.8)
ax.set_xlim(0, 1.15)
ax.set_ylim(-1.7, 4.6)
ax.set_xlabel('工程特征突出度（定性映射）')
ax.set_title('(b) 三类被控对象固有动力学特征对照')
ax.grid(True, axis='x', alpha=0.25)
ax.legend(loc='lower right', fontsize=6.4, framealpha=0.95)

# (c) Blank task decomposition card (STRICTLY NO FORMULAS OR ANSWERS)
ax = axes[2]
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis('off')
cards = [
    (7.9, '#FEF2F2', '#DC2626', '硬约束（必须全数达标）', '邮轮: [     ]   |   Car Lab: [     ]'),
    (5.8, '#EFF6FF', '#2563EB', '软目标（连续权衡优化）', '调节时间 / 超调 / 能耗折中: [     ]'),
    (3.7, '#ECFDF5', '#059669', '观察指标（跨窗口校核）', '高频噪声放大与控制率余量: [     ]'),
    (1.6, '#FFFBEB', '#D97706', 'Car Lab 独立填写栏（禁用提示）', '严格稳定条件: [  ?  ] | 工程带宽参考: [  ?  ]'),
]
for y0, fc, ec, t_txt, s_txt in cards:
    rect = patches.FancyBboxPatch((0.4, y0 - 0.65), 9.2, 1.4, boxstyle='round,pad=0.16',
                                  facecolor=fc, edgecolor=ec, linewidth=1.3, linestyle='--')
    ax.add_patch(rect)
    ax.text(5.0, y0 + 0.25, t_txt, ha='center', va='center', fontsize=8.0, fontweight='bold', color='#0F172A')
    ax.text(5.0, y0 - 0.25, s_txt, ha='center', va='center', fontsize=7.2, color='#475569')
ax.set_title('(c) 锁前空白约束拆解任务卡（手写自填）', pad=8)

fig.tight_layout()
fig.savefig(f'{OUT_PUB}/4-7-fig-01-assessment5-gate-and-arch.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-7-fig-01-assessment5-gate-and-arch.png', dpi=300, bbox_inches='tight')
fig.savefig(f'{OUT_PUB}/4-7-fig-01-assessment5-gate-and-arch.pdf', bbox_inches='tight')
fig.savefig(f'{OUT_PROC}/4-7-fig-01-assessment5-gate-and-arch.pdf', bbox_inches='tight')
plt.close(fig)

# ============================================================
# Fig 2 (POST-LOCK REFERENCE): Branch A Cruise, Branch B Car Lab (full zero + stability), AI Iter
# ============================================================
fig2, axes2 = plt.subplots(1, 3, figsize=(15.8, 4.9), dpi=300)

# (a) Branch A Cruise: C_A = (5*sqrt(5)/8)*(4s+1)/(s+1) -> L_A = (sqrt(5)/4)/(s*(s+1))
ax = axes2[0]
ta = np.linspace(0, 18.0, 900)
Ka = np.sqrt(5) / 4.0
_, y_ca = signal.step(signal.lti([Ka], [1.0, 1.0, Ka]), T=ta)
# Proportional-only K=2.795085 -> G*K = 1.118034/(s(4s+1)) = 0.2795085/(s^2+0.25s)
K_prop = 1.0 / abs(0.4 / (0.5j * (2.0j + 1.0)))
_, y_prop = signal.step(signal.lti([0.4 * K_prop], [4.0, 1.0, 0.4 * K_prop]), T=ta)
ax.plot(ta, y_ca, color='#2563EB', lw=2.1, label=f'手算超前 $C_A$ ($\\omega_c\'=0.50, \\gamma=63.4^\\circ, \\sigma\\%=5.93\\%$)')
ax.plot(ta, y_prop, color='#DC2626', ls='--', lw=1.7, label=f'纯比例强拉 $K=2.795$ ($\\gamma=26.6^\\circ, \\sigma\\%={(np.max(y_prop)-1)*100:.1f}\\%$)')
ax.axhline(1.0, color='#94A3B8', lw=0.8, ls=':')
ax.axhline(1.15, color='#D97706', lw=1.0, ls='-.', label='舒适性超调硬上限 $15\\%$')
ax.set_xlim(0, 18.0)
ax.set_ylim(0, 1.65)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('单位阶跃航向响应 $y(t)$')
ax.set_title('(a) 分支 A 邮轮手算超前基准 vs 纯比例失格')
ax.legend(loc='upper right', fontsize=6.4, framealpha=0.93)

# (b) Branch B Car Lab: Kp>1, Kd>0 stability region & wc>=2 ref boundary + counterexample (2,1)
ax = axes2[1]
kp_grid = np.linspace(0.0, 12.0, 300)
ax.axvspan(1.0, 12.0, color='#ECFDF5', alpha=0.65, label='严格稳定域 ($K_p>1, K_d>0$)')
ax.axvspan(0.0, 1.0, color='#FEE2E2', alpha=0.70, label='闭环失稳禁区 ($K_p\\leq 1$)')
ax.axvline(1.0, color='#DC2626', lw=1.5)
# Compute boundary curve where wc(Kp, Kd) == 2.0 rad/s on P=1/(s^2-1)
# |Kp + j2Kd| / | -4 - 1 | = 1 => Kp^2 + 4 Kd^2 = 25 => Kd = sqrt(25 - Kp^2)/2
kp_wc2 = np.linspace(1.0, 5.0, 200)
kd_wc2 = np.sqrt(np.maximum(0.0, 25.0 - kp_wc2**2)) / 2.0
ax.plot(kp_wc2, kd_wc2, color='#D97706', ls='--', lw=1.8, label='工程参考带宽线 $\\omega_c=2p=2$ rad/s')
ax.scatter([2.0], [1.0], color='#D97706', marker='X', s=75, zorder=6)
ax.annotate('反例 $(2, 1)$:\n稳定 ($-0.5\\pm j0.866$)\n但 $\\omega_c=1.141<2$', xy=(2.0, 1.0), xytext=(5.3, 0.8),
            arrowprops=dict(arrowstyle='->', color='#B45309', lw=0.9), fontsize=7.3, color='#92400E')
ax.scatter([10.0], [3*np.sqrt(2)], color='#2563EB', s=70, zorder=7)
ax.annotate('手算基线 $(10, 4.243)$:\n极点 $-2.121\\pm j2.121$\n含零点 $z_{\\mathrm{cl}}=-2.357$\n$\\omega_c=4.557, \\gamma=62.65^\\circ$',
            xy=(10.0, 4.2426), xytext=(5.5, 4.9),
            arrowprops=dict(arrowstyle='->', color='#2563EB', lw=0.9), fontsize=7.3, color='#1E40AF')
ax.set_xlim(0.0, 11.8)
ax.set_ylim(0.0, 6.8)
ax.grid(True, alpha=0.25)
ax.set_xlabel('比例增益 $K_p$')
ax.set_ylabel('微分增益 $K_d$')
ax.set_title('(b) 分支 B Car Lab 稳定域、$2p$ 参考界与基线')
ax.legend(loc='upper left', fontsize=6.3, framealpha=0.93)

# (c) Post-lock AI iteration comparison on Branch B / Branch A (e.g. Cruise + AI feasible vs unconstrained overshoot)
ax = axes2[2]
# Show Branch B IC recovery theta(0)=5 deg: handwritten baseline (10, 4.2426) vs unconstrained bad AI (Kp=4, Kd=1 -> underdamped) vs compliant AI (Kp=12, Kd=5.2 -> faster within margin)
tc = np.linspace(0, 4.0, 600)
def ic_resp(kp, kd):
    _, y = signal.impulse(signal.lti([1.0, kd], [1.0, kd, kp - 1.0]), T=tc)
    return 5.0 * y
y_b_hand = ic_resp(10.0, 3*np.sqrt(2))
y_b_bad_ai = ic_resp(2.0, 1.0)
y_b_good_ai = ic_resp(14.0, 5.8)
ax.plot(tc, y_b_bad_ai, color='#DC2626', ls='--', lw=1.7, label='低带宽反例 $(2, 1)$ ($\\omega_c=1.14<2$)')
ax.plot(tc, y_b_hand, color='#2563EB', lw=2.0, label='锁定手算热启动 $(10, 4.243)$ (下冲 $4.32\\%$)')
ax.plot(tc, y_b_good_ai, color='#059669', lw=2.0, label='AI 提速微调候选 $(14, 5.8)$ (待噪声/限幅复核)')
ax.axhline(0, color='#94A3B8', lw=0.8, ls=':')
ax.set_xlim(0, 4.0)
ax.set_ylim(-1.6, 5.3)
ax.grid(True, alpha=0.25)
ax.set_xlabel('时间 $t$ (s)')
ax.set_ylabel('初倾角 $5^\\circ$ 恢复响应 $\\theta(t)$ (deg)')
ax.set_title('(c) 解锁后初角恢复与 AI 微调候选对照')
ax.legend(loc='upper right', fontsize=6.2, framealpha=0.93)

# Inset showing reference step Tr(s) with closed-loop zero z_cl=-2.357 (relative OS=16.85%)
from mpl_toolkits.axes_grid1.inset_locator import inset_axes
ax_in = inset_axes(ax, width="44%", height="34%", loc='center right',
                   bbox_to_anchor=(0.04, 0.06, 0.94, 0.72), bbox_transform=ax.transAxes)
t_ref = np.linspace(0, 3.5, 400)
_, y_tr = signal.step(signal.lti([3*np.sqrt(2), 10.0], [1.0, 3*np.sqrt(2), 9.0]), T=t_ref)
ax_in.plot(t_ref, y_tr, color='#2563EB', lw=1.4)
ax_in.axhline(10.0/9.0, color='#64748B', ls=':', lw=0.8)
ax_in.set_title('$T_r(s)$ 阶跃 ($\\sigma\\%=16.85\\%$)', fontsize=6.5, pad=2)
ax_in.set_xlim(0, 3.5)
ax_in.set_ylim(0, 1.42)
ax_in.tick_params(labelsize=6.0)
ax_in.grid(True, alpha=0.2)

fig2.tight_layout()
fig2.savefig(f'{OUT_PUB}/4-7-fig-02-handcalc-baseline-and-ai-iter.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-7-fig-02-handcalc-baseline-and-ai-iter.png', dpi=300, bbox_inches='tight')
fig2.savefig(f'{OUT_PUB}/4-7-fig-02-handcalc-baseline-and-ai-iter.pdf', bbox_inches='tight')
fig2.savefig(f'{OUT_PROC}/4-7-fig-02-handcalc-baseline-and-ai-iter.pdf', bbox_inches='tight')
plt.close(fig2)
print("Saved 4-7 figures cleanly!")
