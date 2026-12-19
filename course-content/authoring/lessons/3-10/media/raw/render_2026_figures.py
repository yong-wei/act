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

rows1 = load_csv('2026-closed-loop-st.csv')
w = [float(r['w']) for r in rows1]
fig, axes = plt.subplots(1, 2, figsize=(10.2, 3.6), dpi=140)
axes[0].semilogx(w, [float(r['magT_dB']) for r in rows1], label='|T0(jw)| dB')
axes[0].semilogx(w, [float(r['magL_dB']) for r in rows1], '--', label='|L0(jw)| dB')
axes[0].axhline(-3.01, color='gray', ls=':', lw=0.8)
axes[0].axhline(0.0, color='black', ls=':', lw=0.8)
axes[0].set_ylim(-40, 35)
axes[0].set_title('3-10 Verify: Closed-loop T0 & Open-loop L0')
axes[0].set_xlabel('w (rad/s)')
axes[0].grid(True, which='both', alpha=0.25)
axes[0].legend(fontsize=8)
axes[1].semilogx(w, [float(r['absS']) for r in rows1], label='|S0|')
axes[1].semilogx(w, [float(r['absT']) for r in rows1], '--', label='|T0|')
axes[1].semilogx(w, [float(r['absSum']) for r in rows1], ':', label='|S0|+|T0|')
axes[1].set_title('3-10 Verify: S/T Separation & Waterbed')
axes[1].set_xlabel('w (rad/s)')
axes[1].grid(True, which='both', alpha=0.25)
axes[1].legend(fontsize=8)
fig.tight_layout()
fig.savefig(OUT_DIR / '3-10-fig-01-verify.png')
plt.close(fig)

rows2 = load_csv('2026-flex-step.csv')
t2 = [float(r['t']) for r in rows2]
rows3 = load_csv('2026-co2-corners.csv')
t3 = [float(r['t']) for r in rows3]
fig, axes = plt.subplots(1, 2, figsize=(10.2, 3.6), dpi=140)
axes[0].plot(t2, [float(r['y_nom_flex']) for r in rows2], label='K*=14.625 (flex)')
axes[0].plot(t2, [float(r['y_36_noflex']) for r in rows2], '--', label='K*=36 (no flex)')
axes[0].plot(t2, [float(r['y_36_flex']) for r in rows2], label='K*=36 (flex, unstable)')
axes[0].set_title('3-10 Verify: Flex Mode Step (wf=4)')
axes[0].set_xlabel('t (s)')
axes[0].grid(True, alpha=0.25)
axes[0].legend(fontsize=8)
for key, label in [('y_nom', '(1,1)'), ('y_08_08', '(0.8,0.8)'), ('y_08_12', '(0.8,1.2)'), ('y_12_08', '(1.2,0.8)'), ('y_12_12', '(1.2,1.2)')]:
  axes[1].plot(t3, [float(r[key]) for r in rows3], label=label)
axes[1].axhline(1.2, color='red', ls=':', lw=0.8)
axes[1].set_title('3-10 Verify: CO2 Corner Envelopes')
axes[1].set_xlabel('t (s)')
axes[1].grid(True, alpha=0.25)
axes[1].legend(fontsize=7.5)
fig.tight_layout()
fig.savefig(OUT_DIR / '3-10-fig-02-verify.png')
plt.close(fig)
print('verify-preview PNGs written to', OUT_DIR)
