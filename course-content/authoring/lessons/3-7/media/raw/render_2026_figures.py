#!/opt/homebrew/bin/python3.14
"""Render 2026 verify-preview figures for lesson 3-7 from Octave CSV without overwriting approved PNG/PDF hashes."""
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

b = np.loadtxt(DATA_DIR / '2026-routh-boundaries.csv', delimiter=',', skiprows=1)
st = np.loadtxt(DATA_DIR / '2026-routh-steps.csv', delimiter=',', skiprows=1)
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14.4, 6.0))
ax1.fill_between(b[:, 0], 0, b[:, 1], where=b[:, 0] > -3, color='#dbeafe', alpha=0.6, label='绝对稳定域 0<K<Kmax(a)')
valid = ~np.isnan(b[:, 2])
ax1.fill_between(b[valid, 0], b[valid, 2], b[valid, 3], color='#bbf7d0', alpha=0.85, label='σ0=0.25 左移收缩域')
ax1.axvline(0, color='#334155', lw=1.0, ls='--')
ax1.set_xlim(-3.5, 4.0); ax1.set_ylim(0, 26)
ax1.set_xlabel('a'); ax1.set_ylabel('K'); ax1.set_title('(a) 四阶二维参数稳定域 (verify-preview)')
ax1.grid(True, ls='--', alpha=0.35); ax1.legend(fontsize=8.5)

t = st[:, 0]
for idx, lbl, col in [(1, 'K=2.0', '#059669'), (2, 'K=2.953', '#0284c7'), (3, 'K=4.0', '#d97706'), (4, 'K=10.0', '#dc2626'), (5, 'K=12.0', '#7f1d1d')]:
    ax2.plot(t, st[:, idx], lw=2.0, color=col, label=lbl)
ax2.set_xlim(0, 22); ax2.set_ylim(-0.3, 2.5)
ax2.set_xlabel('t (s)'); ax2.set_ylabel('y(t)'); ax2.set_title('(b) a=0 剖面阶跃响应 (verify-preview)')
ax2.grid(True, ls='--', alpha=0.35); ax2.legend(fontsize=8.5)
fig.tight_layout(); fig.savefig(OUT_DIR / '3-7-fig-01-verify.png', dpi=150); plt.close(fig)

dn = np.loadtxt(DATA_DIR / '2026-delay-nyquist.csv', delimiter=',', skiprows=1)
fig2, ax = plt.subplots(figsize=(8.6, 6.2))
ax.axhline(0, color='#334155', lw=0.9); ax.axvline(0, color='#334155', lw=0.9)
ax.plot(dn[:, 1], dn[:, 2], color='#059669', lw=2.2, label='τ=0.8τmax≈0.4602 s')
ax.plot(dn[:, 3], dn[:, 4], color='#d97706', lw=2.2, label='τ=τmax≈0.5753 s')
ax.plot(dn[:, 5], dn[:, 6], color='#dc2626', lw=2.4, label='真系统 τ=0.60 s (-1.0385)')
ax.plot(dn[:, 7], dn[:, 8], color='#2563eb', lw=2.0, ls='--', label='一阶 Padé τ=0.60 s (-0.9750)')
ax.scatter([-1.0], [0.0], marker='+', s=130, lw=2.6, color='#dc2626', zorder=7)
ax.set_xlim(-1.6, 0.2); ax.set_ylim(-1.2, 0.6)
ax.set_title('纯滞后 Nyquist 消耗与一阶 Padé 误判 (verify-preview)')
ax.grid(True, ls='--', alpha=0.35); ax.legend(fontsize=8.5)
fig2.tight_layout(); fig2.savefig(OUT_DIR / '3-7-fig-02-verify.png', dpi=150); plt.close(fig2)
print('3-7 verify-preview rendered cleanly!')
