#!/opt/homebrew/bin/python3.14
import csv
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

SCRIPT_DIR = Path(__file__).resolve().parent
DATA_DIR = SCRIPT_DIR / 'generated-data'
OUT_DIR = DATA_DIR / 'verify-preview'
OUT_DIR.mkdir(parents=True, exist_ok=True)

def load_csv(name):
  with (DATA_DIR / name).open(encoding='utf-8') as f:
    return list(csv.DictReader(f))

rows1 = load_csv('2026-four-versions.csv')
t1 = [float(r['t']) for r in rows1]
fig, axes = plt.subplots(1, 2, figsize=(10.4, 3.8), dpi=140)
for key, label, ls in [('y_P', 'P (0.5)', ':'), ('y_PD', 'PD (s+2)', '-'), ('y_Tach', 'Tach', '--'), ('y_Lead', 'Lead', '-.')]:
  axes[0].plot(t1, [float(r[key]) for r in rows1], ls=ls, label=label)
axes[0].axhline(1.05, color='gray', ls=':', lw=0.8)
axes[0].axhline(0.95, color='gray', ls=':', lw=0.8)
axes[0].set_title('3-9 Verify: Four-Version Step Response')
axes[0].set_xlabel('t (s)')
axes[0].set_ylabel('y(t)')
axes[0].grid(True, alpha=0.3)
axes[0].legend(fontsize=8)
for key, label, ls in [('u_P', 'P (0.5)', ':'), ('u_PD', 'PD (s+2)', '-'), ('u_Tach', 'Tach', '--'), ('u_Lead', 'Lead', '-.')]:
  axes[1].plot(t1, [float(r[key]) for r in rows1], ls=ls, label=label)
axes[1].set_title('3-9 Verify: Smooth Ref r=1-e^-t Control u(t)')
axes[1].set_xlabel('t (s)')
axes[1].set_ylabel('u(t)')
axes[1].grid(True, alpha=0.3)
axes[1].legend(fontsize=8)
fig.tight_layout()
fig.savefig(OUT_DIR / '3-9-fig-01-verify.png')
plt.close(fig)

rows2 = load_csv('2026-rhp-and-car.csv')
t2 = [float(r['t']) for r in rows2]
rows3 = load_csv('2026-car-nyquist.csv')
re = [float(r['re']) for r in rows3]
im = [float(r['im']) for r in rows3]
fig, axes = plt.subplots(1, 3, figsize=(11.8, 3.5), dpi=140)
axes[0].plot(t2, [float(r['theta']) for r in rows2], label='theta(t) [rad]')
axes[0].axhline(0.005, color='gray', ls=':', lw=0.8)
axes[0].axhline(-0.005, color='gray', ls=':', lw=0.8)
axes[0].set_title('Car Lab Disturbance Recovery')
axes[0].set_xlabel('t (s)')
axes[0].grid(True, alpha=0.3)
axes[0].legend(fontsize=8)
axes[1].plot(re, im, label='w > 0')
axes[1].plot(re, [-v for v in im], '--', label='w < 0')
axes[1].plot([-1], [0], 'rx', ms=8, mew=2, label='(-1, j0)')
axes[1].set_xlim(-3.4, 0.4)
axes[1].set_ylim(-2.2, 2.2)
axes[1].set_title('Car Lab Nyquist (R_CCW=1=P)')
axes[1].set_xlabel('Re')
axes[1].set_ylabel('Im')
axes[1].grid(True, alpha=0.3)
axes[1].legend(fontsize=8)
for key, label in [('yL2', 'TL (z=2)'), ('yR4', 'TR (z=4)'), ('yR2', 'TR (z=2)'), ('yR1', 'TR (z=1)')]:
  axes[2].plot(t2, [float(r[key]) for r in rows2], label=label)
axes[2].set_title('RHP Zero Fixed-Pole Step')
axes[2].set_xlabel('t (s)')
axes[2].grid(True, alpha=0.3)
axes[2].legend(fontsize=7.5)
fig.tight_layout()
fig.savefig(OUT_DIR / '3-9-fig-02-verify.png')
plt.close(fig)
print('verify-preview PNGs written to', OUT_DIR)

# Blind (no-answer) preview figure for step-05 (pre-vote! NEVER leaks sigma%, ts, max|u|, or 35.5%)
import matplotlib.font_manager as fm
zh_font = next((f.name for f in fm.fontManager.ttflist if any(k in f.name for k in ['PingFang', 'Hiragino', 'STHeiti', 'Songti', 'Arial Unicode'])), 'DejaVu Sans')
plt.rcParams['font.sans-serif'] = [zh_font, 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False

BLIND_OUT = SCRIPT_DIR.parent / 'processed' / '3-9-fig-01-four-version-blind.png'
fig, axes = plt.subplots(1, 3, figsize=(12.6, 4.0), dpi=180)
# (a) Unit step output with +/-5% band — curves only, NO numbers or callouts!
axes[0].axhspan(0.95, 1.05, color='#22c55e', alpha=0.12, label='±5% 误差带')
axes[0].axhline(1.0, color='#64748b', ls=':', lw=0.9)
for key, label, color, ls in [
  ('y_P', '纯比例 P (u=0.5e)', '#64748b', ':'),
  ('y_PD', '误差 PD (u=2e+e\u0307)', '#dc2626', '-'),
  ('y_Tach', '测速局部反馈 (u=2e-y\u0307)', '#059669', '--'),
  ('y_Lead', '串联超前网络', '#2563eb', '-.'),
]:
  axes[0].plot(t1, [float(r[key]) for r in rows1], color=color, ls=ls, lw=1.9, label=label)
axes[0].set_xlim(0, 8)
axes[0].set_ylim(0, 1.18)
axes[0].set_title('(a) 四版本单位阶跃输出（含 ±5% 误差带）', fontsize=10.5, pad=8)
axes[0].set_xlabel('时间 t (s)', fontsize=9.5)
axes[0].set_ylabel('输出 y(t)', fontsize=9.5)
axes[0].grid(True, alpha=0.25)
axes[0].legend(fontsize=7.8, loc='lower right')

# (b) Smooth reference control effort — curves only, NO peaks or reduction %!
for key, label, color, ls in [
  ('u_P', '纯比例 P', '#64748b', ':'),
  ('u_PD', '误差 PD', '#dc2626', '-'),
  ('u_Tach', '测速局部反馈', '#059669', '--'),
  ('u_Lead', '串联超前网络', '#2563eb', '-.'),
]:
  axes[1].plot(t1, [float(r[key]) for r in rows1], color=color, ls=ls, lw=1.9, label=label)
axes[1].set_xlim(0, 6)
axes[1].set_ylim(-0.08, 1.08)
axes[1].set_title('(b) 平滑给定 r(t)=1-e^(-t) 控制量', fontsize=10.5, pad=8)
axes[1].set_xlabel('时间 t (s)', fontsize=9.5)
axes[1].set_ylabel('控制量 u(t)', fontsize=9.5)
axes[1].grid(True, alpha=0.25)
axes[1].legend(fontsize=7.8, loc='upper right')

# (c) Closed-loop poles & zeros (geometric locations only)
import numpy as np
d = np.linspace(0, 1.6, 50)
axes[2].plot(-d, d, color='#f59e0b', ls=':', lw=1.1, label='ζ=0.707 等阻尼线')
axes[2].plot(-d, -d, color='#f59e0b', ls=':', lw=1.1)
axes[2].axhline(0, color='#94a3b8', lw=0.7)
axes[2].axvline(0, color='#94a3b8', lw=0.7)
axes[2].scatter([-0.5, -0.5], [0.5, -0.5], marker='x', s=65, lw=2.0, color='#64748b', label='P 极点 (-0.5±j0.5)')
axes[2].scatter([-1.0, -1.0], [1.0, -1.0], marker='x', s=85, lw=2.3, color='#059669', label='增强主导极点 (-1±j)')
axes[2].scatter([-10.0], [0.0], marker='x', s=75, lw=2.0, color='#2563eb', label='超前闭环极点 (-10)')
axes[2].scatter([-2.0], [0.0], marker='o', s=65, facecolors='none', edgecolors='#dc2626', lw=2.0, label='PD 闭环零点 (-2)')
axes[2].scatter([-20.0/11.0], [0.0], marker='d', s=45, color='#2563eb', label='超前闭环零点 (-1.818)')
axes[2].set_xlim(-11.2, 0.5)
axes[2].set_ylim(-1.6, 1.6)
axes[2].set_title('(c) 闭环零极点分布与对齐基准', fontsize=10.5, pad=8)
axes[2].set_xlabel('实部 σ', fontsize=9.5)
axes[2].set_ylabel('虚部 jω', fontsize=9.5)
axes[2].grid(True, alpha=0.25)
axes[2].legend(fontsize=7.2, loc='lower left')

fig.tight_layout()
fig.savefig(BLIND_OUT, dpi=180)
plt.close(fig)
print('blind step-05 PNG written to', BLIND_OUT)
