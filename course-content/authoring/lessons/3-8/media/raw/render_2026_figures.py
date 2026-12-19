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

rows1 = load_csv('2026-heading-step.csv')
t1 = [float(r['t']) for r in rows1]
fig, ax = plt.subplots(figsize=(6.4, 3.6), dpi=140)
ax.plot(t1, [float(r['y_T3']) for r in rows1], label='Full T3 (K*=14.625)')
ax.plot(t1, [float(r['y_T2']) for r in rows1], '--', label='2nd-order T2')
ax.axhline(1.05, color='gray', ls=':', lw=0.8)
ax.axhline(0.95, color='gray', ls=':', lw=0.8)
ax.set_title('3-8 Task 1 Verify: T3 vs T2 Step (zeta=0.5)')
ax.set_xlabel('t (s)')
ax.set_ylabel('y(t)')
ax.grid(True, alpha=0.3)
ax.legend()
fig.tight_layout()
fig.savefig(OUT_DIR / '3-8-fig-01-verify.png')
plt.close(fig)

rows2 = load_csv('2026-counterexample-switches.csv')
t2 = [float(r['t']) for r in rows2]
fig, axes = plt.subplots(1, 3, figsize=(11.5, 3.4), dpi=140)
axes[0].plot(t2, [float(r['y_T3']) for r in rows2], label='Base T3')
axes[0].plot(t2, [float(r['yA_lhp']) for r in rows2], label='LHP z=-0.8')
axes[0].plot(t2, [float(r['yA_rhp']) for r in rows2], label='RHP z=+1.5')
axes[0].set_title('Switch A (Zero)')
axes[1].plot(t2, [float(r['y_T3']) for r in rows2], label='z=1.0')
axes[1].plot(t2, [float(r['yB_09']) for r in rows2], label='z=0.9')
axes[1].plot(t2, [float(r['yB_08']) for r in rows2], label='z=0.8')
axes[1].set_title('Switch B (Dipole)')
axes[2].plot(t2, [float(r['yC_60']) for r in rows2], label='r=6.0')
axes[2].plot(t2, [float(r['yC_50']) for r in rows2], label='r=5.0')
axes[2].plot(t2, [float(r['yC_22']) for r in rows2], label='r=2.2')
axes[2].set_title('Switch C (3rd Pole)')
for ax in axes:
  ax.set_xlabel('t (s)')
  ax.grid(True, alpha=0.3)
  ax.legend(fontsize=7.5)
fig.tight_layout()
fig.savefig(OUT_DIR / '3-8-fig-02-verify.png')
plt.close(fig)
print('verify-preview PNGs written to', OUT_DIR)
