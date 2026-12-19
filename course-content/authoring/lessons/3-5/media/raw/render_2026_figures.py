#!/usr/bin/env python3
"""Rebuild 4 verification subplots for 2026 lesson 3-5 from Octave-exported CSVs.

Defaults to generated-data/verify-preview so existing accepted media/processed/
PNG/PDF assets are never overwritten inadvertently.
"""
from __future__ import annotations

import argparse
import csv
from collections import defaultdict
from pathlib import Path

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt


def read_csv(path: Path) -> dict[str, list[float]]:
    cols: dict[str, list[float]] = defaultdict(list)
    with path.open(encoding='utf-8') as f:
        for row in csv.DictReader(f):
            for k, v in row.items():
                cols[k].append(float(v))
    return cols


def main() -> None:
    here = Path(__file__).resolve().parent
    data_dir = here / 'generated-data'
    parser = argparse.ArgumentParser()
    parser.add_argument('--out-dir', type=Path, default=data_dir / 'verify-preview')
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    st = read_csv(data_dir / '2026-bode-st.csv')
    cr = read_csv(data_dir / '2026-cruise-step.csv')
    di = read_csv(data_dir / '2026-disturbance-int.csv')
    ca = read_csv(data_dir / '2026-cascade-step.csv')

    fig1, axes1 = plt.subplots(1, 2, figsize=(11, 4.0))
    axes1[0].loglog(st['omega'], st['mag_S'], color='tab:red', label='|S(jw)|')
    axes1[0].loglog(st['omega'], st['mag_T'], color='tab:blue', linestyle='--', label='|T(jw)|')
    axes1[0].loglog(st['omega'], st['mag_CS'], color='tab:orange', linestyle='-.', label='|C(jw)S(jw)|')
    axes1[0].set_title('(a) |S|, |T|, |CS|')
    axes1[0].legend(fontsize=8)
    axes1[0].grid(True, which='both', alpha=0.3)

    axes1[1].plot(cr['t'], cr['y_ol_d'], color='tab:red', linestyle='--', label='OL load -0.2')
    axes1[1].plot(cr['t'], cr['y_cl_d'], color='tab:green', label='CL load -0.02')
    axes1[1].plot(cr['t'], cr['y_ol_nom'], color='gray', linestyle=':', label='OL nom 1.0')
    axes1[1].plot(cr['t'], cr['y_ol_prt'], color='gray', linestyle='--', label='OL -20% 0.8')
    axes1[1].plot(cr['t'], cr['y_cl_nom'], color='tab:blue', label='CL nom 0.900')
    axes1[1].plot(cr['t'], cr['y_cl_prt'], color='tab:cyan', linestyle='-.', label='CL -20% 0.8780')
    axes1[1].set_title('(b) Load drop vs -20% perturbation')
    axes1[1].legend(fontsize=7, loc='best')
    axes1[1].grid(True, alpha=0.3)
    fig1.tight_layout()
    fig1.savefig(args.out_dir / '3-5-fig-01-verify.png', dpi=150)
    plt.close(fig1)

    fig2, axes2 = plt.subplots(1, 2, figsize=(11, 4.0))
    axes2[0].plot(di['t'], di['e_up'], color='tab:green', label='Upstream G1=9/s (->0)')
    axes2[0].plot(di['t'], di['e_down'], color='tab:red', linestyle='--', label='Downstream G2=1/[s(s+1)] (->-1/9)')
    axes2[0].set_title('(a) Integrator position vs disturbance')
    axes2[0].legend(fontsize=8)
    axes2[0].grid(True, alpha=0.3)

    axes2[1].plot(ca['t'], ca['y_single'], color='tab:orange', linestyle='--', label='Single loop (peak 0.361)')
    axes2[1].plot(ca['t'], ca['y_casc'], color='tab:blue', label='Cascade Ki=9 (peak 0.033)')
    axes2[1].set_title('(b) Cascade secondary disturbance')
    axes2[1].legend(fontsize=8)
    axes2[1].grid(True, alpha=0.3)
    fig2.tight_layout()
    fig2.savefig(args.out_dir / '3-5-fig-02-verify.png', dpi=150)
    plt.close(fig2)
    print(f'Rendered 4 verification subplots to {args.out_dir}')


if __name__ == '__main__':
    main()
