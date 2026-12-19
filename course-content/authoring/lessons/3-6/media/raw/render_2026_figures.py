#!/opt/homebrew/bin/python3.14
"""Render 2026 verify-preview figures for lesson 3-6 from Octave CSV without overwriting approved PNG/PDF hashes."""
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.rcParams['font.sans-serif'] = ['PingFang SC', 'Heiti SC', 'Songti SC', 'Arial Unicode MS', 'DejaVu Sans']
plt.rcParams['axes.unicode_minus'] = False
plt.rcParams['mathtext.fontset'] = 'stix'

RAW_DIR = Path(__file__).resolve().parent
DATA_DIR = RAW_DIR / 'generated-data'
OUT_DIR = DATA_DIR / 'verify-preview'
OUT_DIR.mkdir(parents=True, exist_ok=True)

arr = np.loadtxt(DATA_DIR / '2026-nyquist-bode.csv', delimiter=',', skiprows=1)
w, re4, im4, re7, im7, red, imd, mag4_db, ph4_deg = [arr[:, i] for i in range(9)]

# Verify Fig 1 (Nyquist margins & delay)
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14.4, 6.2))
th = np.linspace(0, 2 * np.pi, 300)
ax1.axhline(0, color='#334155', lw=1.0)
ax1.axvline(0, color='#334155', lw=1.0)
ax1.plot(np.cos(th), np.sin(th), color='#94a3b8', lw=1.4, ls=':', label='单位圆 |GH|=1')
ax1.plot(re4, im4, color='#1d4ed8', lw=2.3, label='K=4 (ω≥0)')
ax1.plot(re4, -im4, color='#93c5fd', lw=1.4, ls='--', label='共轭对称 (ω<0)')
ax1.scatter([-1.0], [0.0], marker='+', s=130, lw=2.6, color='#dc2626', zorder=7)
ax1.scatter([-4.0 / 7.0], [0.0], marker='s', s=60, color='#ea580c', zorder=6)
ax1.set_xlim(-1.45, 0.65); ax1.set_ylim(-1.15, 1.15); ax1.set_aspect('equal')
ax1.set_title('(a) K=4 双裕度几何标尺 (verify-preview)'); ax1.grid(True, ls='--', alpha=0.35); ax1.legend(fontsize=8.5)

ax2.axhline(0, color='#334155', lw=1.0)
ax2.axvline(0, color='#334155', lw=1.0)
ax2.plot(re4, im4, color='#1d4ed8', lw=2.3, label='K=4 稳定')
ax2.plot(re7, im7, color='#dc2626', lw=2.0, ls='--', label='K=7 临界')
ax2.plot(red, imd, color='#d97706', lw=2.0, ls='-.', label='K=4 + τ_crit=0.1135s')
arc_th = np.linspace(0, -np.pi / 2, 80)
ax2.plot(3.9 * np.cos(arc_th) - 2.8, 3.9 * np.sin(arc_th), color='#475569', lw=1.6, ls=':', label='顺时针 90° 补弧示意')
ax2.scatter([-1.0], [0.0], marker='+', s=130, lw=2.6, color='#dc2626', zorder=7)
ax2.set_xlim(-5.6, 2.0); ax2.set_ylim(-5.2, 1.5)
ax2.set_title('(b) 补弧、临界增益与纯滞后旋转 (verify-preview)'); ax2.grid(True, ls='--', alpha=0.35); ax2.legend(fontsize=8.5)
fig.tight_layout()
fig.savefig(OUT_DIR / '3-6-fig-01-verify.png', dpi=150)
plt.close(fig)

# Verify Fig 2 (Bode criterion & dual margins)
fig2, (ax_m, ax_p) = plt.subplots(2, 1, figsize=(13.2, 7.2), sharex=True)
ph_unw = np.rad2deg(np.unwrap(np.deg2rad(ph4_deg)))
ax_m.axhline(0, color='#334155', lw=1.2, ls='--')
ax_m.fill_between(w, 0, np.maximum(mag4_db, 0), color='#dbeafe', alpha=0.55)
ax_m.semilogx(w, mag4_db, color='#1d4ed8', lw=2.3, label='L(ω) (K=4)')
ax_m.scatter([2.3479, 3.1623], [0.0, -4.8608], color=['#059669', '#dc2626'], s=60, zorder=6)
ax_m.set_ylim(-38, 34); ax_m.set_ylabel('L(ω) (dB)')
ax_m.set_title('标杆 K=4 对数频率判据与双裕度 (verify-preview)'); ax_m.grid(True, which='both', ls='--', alpha=0.35); ax_m.legend()

ax_p.axhline(-180, color='#dc2626', lw=1.3, ls='--')
ax_p.semilogx(w, ph_unw, color='#0284c7', lw=2.3, label='φ(ω)')
ax_p.scatter([2.3479, 3.1623], [-164.73, -180.0], color=['#059669', '#dc2626'], s=60, zorder=6)
ax_p.set_ylim(-275, 10); ax_p.set_xlabel('ω (rad/s)'); ax_p.set_ylabel('φ(ω) (°)')
ax_p.grid(True, which='both', ls='--', alpha=0.35); ax_p.legend()
fig2.tight_layout()
fig2.savefig(OUT_DIR / '3-6-fig-02-verify.png', dpi=150)
plt.close(fig2)
print('3-6 verify-preview rendered cleanly!')
