#!/usr/bin/env python3
"""Rebuild 6 verification subplots for 2026 lesson 3-4 from Octave-exported CSVs.

Usage:
    python3 render_2026_figures.py [--out-dir <dir>]
Defaults to generated-data/verify-preview so already accepted media/processed/
PNG/PDF assets are not overwritten inadvertently.
"""
from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt


def read_step_csv(path: Path) -> dict[str, list[float]]:
    cols: dict[str, list[float]] = defaultdict(list)
    with path.open(encoding='utf-8') as f:
        for row in csv.DictReader(f):
            for k, v in row.items():
                cols[k].append(float(v))
    return cols


def read_rlocus_csv(path: Path) -> dict[str, dict[int, tuple[list[float], list[float]]]]:
    data: dict[str, dict[int, tuple[list[float], list[float]]]] = defaultdict(
        lambda: defaultdict(lambda: ([], []))
    )
    with path.open(encoding='utf-8') as f:
        for row in csv.DictReader(f):
            sys_name = row['system']
            bidx = int(row['branch_idx'])
            data[sys_name][bidx][0].append(float(row['re']))
            data[sys_name][bidx][1].append(float(row['im']))
    return data


def plot_branches(ax: plt.Axes, branches: dict[int, tuple[list[float], list[float]]], **kwargs) -> None:
    first = True
    label = kwargs.pop('label', None)
    for bidx in sorted(branches):
        xs, ys = branches[bidx]
        ax.plot(xs, ys, label=label if first else None, **kwargs)
        first = False


def main() -> None:
    here = Path(__file__).resolve().parent
    data_dir = here / 'generated-data'
    parser = argparse.ArgumentParser()
    parser.add_argument('--out-dir', type=Path, default=data_dir / 'verify-preview')
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    steps = read_step_csv(data_dir / '2026-step-compare.csv')
    rl = read_rlocus_csv(data_dir / '2026-rlocus-branches.csv')
    dip_s = read_step_csv(data_dir / '2026-dipole-short.csv')
    dip_l = read_step_csv(data_dir / '2026-dipole-long.csv')

    # Figure 3-4-1 verification rebuild
    fig1, axes1 = plt.subplots(1, 3, figsize=(12, 3.8))
    axes1[0].plot(steps['t'], steps['y_pd'], label='PD (6.70%)')
    axes1[0].plot(steps['t'], steps['y_tach'], label='Tach (4.32%)')
    axes1[0].plot(steps['t'], steps['y_3rd'], linestyle='-.', label='3rd-order (4.10%)')
    axes1[0].set_title('(a) Step comparison')
    axes1[0].legend(fontsize=8)
    axes1[0].grid(True, alpha=0.3)

    plot_branches(axes1[1], rl['L0'], linestyle='--', color='gray', label='L0')
    plot_branches(axes1[1], rl['L_zero'], color='tab:green', label='+zero (s+1)')
    plot_branches(axes1[1], rl['L_pole'], linestyle=':', color='tab:red', label='+pole 1/(s+1)')
    axes1[1].set_xlim(-6, 2)
    axes1[1].set_ylim(-5, 5)
    axes1[1].set_title('(b) Added zero vs pole')
    axes1[1].legend(fontsize=8)
    axes1[1].grid(True, alpha=0.3)

    plot_branches(axes1[2], rl['car_p'], linestyle='--', color='tab:red', label='P only')
    plot_branches(axes1[2], rl['car_tach'], color='tab:blue', label='Tach inner loop')
    axes1[2].set_xlim(-4, 2)
    axes1[2].set_ylim(-4, 4)
    axes1[2].set_title('(c) Car Lab 1/(s^2-1)')
    axes1[2].legend(fontsize=8)
    axes1[2].grid(True, alpha=0.3)

    fig1.tight_layout()
    fig1.savefig(args.out_dir / '3-4-fig-01-verify.png', dpi=150)
    plt.close(fig1)

    # Figure 3-4-2 verification rebuild
    fig2, axes2 = plt.subplots(1, 3, figsize=(12, 3.8))
    plot_branches(axes2[0], rl['cond_stab'], color='tab:purple', label='cond stab (1,3)')
    axes2[0].axvline(0, color='black', linewidth=0.8)
    axes2[0].set_xlim(-4, 2)
    axes2[0].set_ylim(-3.5, 3.5)
    axes2[0].set_title('(a) Conditional stability')
    axes2[0].legend(fontsize=8)
    axes2[0].grid(True, alpha=0.3)

    axes2[1].plot(dip_l['t'], dip_l['y_base'], linestyle='--', label='base (0.500)')
    axes2[1].plot(dip_l['t'], dip_l['y_dipole'], label='dipole (0.9091)')
    inset = axes2[1].inset_axes([0.46, 0.22, 0.49, 0.38])
    inset.plot(dip_s['t'], dip_s['y_base'], linestyle='--')
    inset.plot(dip_s['t'], dip_s['y_dipole'])
    inset.set_title('0-5s short', fontsize=7)
    inset.grid(True, alpha=0.3)
    axes2[1].set_title('(b) Near-origin dipole')
    axes2[1].legend(fontsize=8, loc='upper left')
    axes2[1].grid(True, alpha=0.3)

    plot_branches(axes2[2], rl['L0'], linestyle='--', color='gray', label='uncomp (Kc=84)')
    plot_branches(axes2[2], rl['ship_lead'], color='tab:blue', label='+lead (Kc=168)')
    axes2[2].axvline(0, color='black', linewidth=0.8)
    axes2[2].set_xlim(-6, 3)
    axes2[2].set_ylim(-6, 6)
    axes2[2].set_title('(c) Ship / platform lead')
    axes2[2].legend(fontsize=8)
    axes2[2].grid(True, alpha=0.3)

    fig2.tight_layout()
    fig2.savefig(args.out_dir / '3-4-fig-02-verify.png', dpi=150)
    plt.close(fig2)
    print(f'Rendered 6 verification subplots to {args.out_dir}')


if __name__ == '__main__':
    main()
