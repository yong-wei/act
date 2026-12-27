'use client';

import { useEffect, useEffectEvent, useMemo, useState } from 'react';

import type { ControlAnalysisResult } from '@/resources/control-system/analysis/types';
import { computeAnalysisBrowser } from '@/lib/control-engine/client';
import { getSurfacePalette, getToneColors, KatexFormula, LiveDiagramCanvas } from './math-canvas';
import type {
  AnalyticPlotSpec,
  DiagramMathAnchor,
  DiagramThemeMode,
  LivePlotSpec,
  PrecomputedWasmResults,
  WasmPlotCurveSpec,
  WasmPlotPanelSpec,
} from './types';

function mapCoord(v: number, min: number, max: number, outMin: number, outMax: number, clampVal = false): number {
  const raw = (v - min) / (max - min || 1);
  const t = clampVal ? Math.max(0, Math.min(1, raw)) : raw;
  return outMin + t * (outMax - outMin);
}

function pointsToPath(pts: Array<{ x: number; y: number }>, toPx: (x: number, y: number) => [number, number]): string {
  if (pts.length === 0) return '';
  return pts
    .map((p, idx) => {
      const [px, py] = toPx(p.x, p.y);
      return `${idx === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join(' ');
}

function phaseColor(val: number): string {
  // Diverging color ramp for sin(arg G(s)) in [-1, 1]
  const clamped = Math.max(-1, Math.min(1, val));
  if (clamped >= 0) {
    const r = Math.round(248 - clamped * 192);
    const g = Math.round(250 - clamped * 75);
    const b = Math.round(252 - clamped * 10);
    return `rgb(${r},${g},${b})`;
  }
  const t = -clamped;
  const r = Math.round(248 - t * 20);
  const g = Math.round(250 - t * 145);
  const b = Math.round(252 - t * 145);
  return `rgb(${r},${g},${b})`;
}

function magColor(norm: number): string {
  // Perceptual blue->amber->crimson scale in [0, 1]
  const t = Math.max(0, Math.min(1, norm));
  if (t < 0.5) {
    const u = t * 2;
    const r = Math.round(30 + u * 215);
    const g = Math.round(64 + u * 130);
    const b = Math.round(175 - u * 110);
    return `rgb(${r},${g},${b})`;
  }
  const u = (t - 0.5) * 2;
  const r = Math.round(245 - u * 55);
  const g = Math.round(194 - u * 150);
  const b = Math.round(65 - u * 35);
  return `rgb(${r},${g},${b})`;
}

function AnalyticPlotView({
  panel,
  theme,
}: {
  panel: AnalyticPlotSpec;
  theme: DiagramThemeMode;
}) {
  const pal = getSurfacePalette(theme);
  const isPrint = theme === 'print';
  const [probe, setProbe] = useState<{ x: number; y: number }>(
    panel.defaultProbe ?? { x: -1.0, y: 1.0 },
  );
  const [harmonicCount, setHarmonicCount] = useState<number>(7);
  const [sineOmega, setSineOmega] = useState<number>(4);
  const [u31StabilityMode, setU31StabilityMode] = useState<'lhp' | 'imag-single' | 'imag-double' | 'rhp'>('lhp');
  const [u31ModesFocus, setU31ModesFocus] = useState<'all' | 'real' | 'complex' | 'double'>('all');
  const [u34TrackMode, setU34TrackMode] = useState<'both' | 'B' | 'C'>('both');

  const vbW = 760;
  const vbH = 440;
  const margin = { left: 68, right: 28, top: 32, bottom: 52 };
  const plotW = vbW - margin.left - margin.right;
  const plotH = vbH - margin.top - margin.bottom;

  const toPx = (x: number, y: number): [number, number] => [
    mapCoord(x, panel.xRange[0], panel.xRange[1], margin.left, margin.left + plotW),
    mapCoord(y, panel.yRange[0], panel.yRange[1], margin.top + plotH, margin.top),
  ];

  // U2-2 feasible pole region on s-plane: sigma >= 2.0 (Re(s) <= -2) and zeta >= 0.5912 (Mp <= 10%)
  if (panel.kind === 'u22_feasible_region') {
    const minSigma = 2.0;
    const minZeta = 0.5912;
    const slope = Math.sqrt(1 - minZeta * minZeta) / minZeta; // tan(arccos(0.5912)) ≈ 1.3642
    const cornerY = minSigma * slope; // ≈ 2.728
    const [xMin, xMax] = panel.xRange;
    const [yMin, yMax] = panel.yRange;
    const topInterceptX = Math.max(xMin, -yMax / slope);
    const botInterceptX = Math.max(xMin, yMin / slope);

    const wedgeWorld: Array<[number, number]> = [
      [xMin, yMax],
      ...(topInterceptX > xMin ? [[topInterceptX, yMax] as [number, number]] : [[xMin, Math.min(yMax, -xMin * slope)] as [number, number]]),
      [-minSigma, cornerY],
      [-minSigma, -cornerY],
      ...(botInterceptX > xMin ? [[botInterceptX, yMin] as [number, number]] : [[xMin, Math.max(yMin, xMin * slope)] as [number, number]]),
      [xMin, yMin],
    ];
    const wedgePath =
      wedgeWorld
        .map(([wx, wy], idx) => {
          const [px, py] = toPx(wx, wy);
          return `${idx === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
        })
        .join(' ') + ' Z';

    const probeRe = Math.max(xMin, Math.min(-0.15, probe.x));
    const probeIm = Math.max(yMin, Math.min(yMax, probe.y));
    const pSigma = -probeRe;
    const pWd = Math.abs(probeIm);
    const pWn = Math.hypot(pSigma, pWd);
    const pZeta = pWn > 1e-6 ? pSigma / pWn : 1;
    const pMp = pZeta < 1 ? Math.exp((-Math.PI * pZeta) / Math.sqrt(1 - pZeta * pZeta)) * 100 : 0;
    const pEstTs = 4 / Math.max(pSigma, 0.05);
    const pSatisfied = pSigma >= minSigma && pZeta >= minZeta;

    const cStable = getToneColors('stable', theme);
    const cAmber = getToneColors('amber', theme);
    const cUnstable = getToneColors('unstable', theme);
    const cAccent = getToneColors('accent', theme);

    const [pSigX] = toPx(-minSigma, 0);
    const [pOrgX, pOrgY] = toPx(0, 0);
    const [pCornerX, pCornerTopY] = toPx(-minSigma, cornerY);
    const [, pCornerBotY] = toPx(-minSigma, -cornerY);
    const [pEx1X, pEx1TopY] = toPx(-2.0, 4.583);
    const [, pEx1BotY] = toPx(-2.0, -4.583);
    const [prx, pryTop] = toPx(probeRe, pWd);
    const [, pryBot] = toPx(probeRe, -pWd);

    const upperRayEndX = Math.max(xMin, -yMax / slope);
    const upperRayEndY = Math.min(yMax, -upperRayEndX * slope);
    const lowerRayEndX = Math.max(xMin, yMin / slope);
    const lowerRayEndY = Math.max(yMin, lowerRayEndX * slope);

    const anchors: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 8, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'lbl-wedge', x: toPx(-4.5, 0)[0], y: toPx(-4.5, 0)[1] - 12, latex: '\\sigma\\ge 2,\\ \\zeta\\ge 0.5912', tone: 'stable', fontSize: 'xs', pill: true },
      { id: 'lbl-corner', x: pCornerX - 88, y: pCornerTopY - 22, latex: '\\omega_n=3.383\\ (-2+j2.73)', tone: 'amber', fontSize: 'xs', pill: true },
      { id: 'lbl-ex1', x: pEx1X + 96, y: pEx1TopY - 6, latex: '\\text{例1 } M_p=25.4\\%', tone: 'unstable', fontSize: 'xs', pill: true },
    ];

    return (
      <div className="space-y-2.5">
        <LiveDiagramCanvas
          viewBox={[vbW, vbH]}
          theme={theme}
          anchors={anchors}
          ariaLabel={panel.title}
          svgProps={
            isPrint
              ? undefined
              : {
                  onMouseMove: (e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const rx = ((e.clientX - rect.left) / rect.width) * vbW;
                    const ry = ((e.clientY - rect.top) / rect.height) * vbH;
                    const sx = xMin + ((rx - margin.left) / plotW) * (xMax - xMin);
                    const sy = yMax - ((ry - margin.top) / plotH) * (yMax - yMin);
                    if (sx >= xMin && sx <= -0.15 && sy >= yMin && sy <= yMax) {
                      setProbe({ x: sx, y: sy });
                    }
                  },
                }
          }
        >
          <defs>
            <clipPath id={`clip-${panel.id}`}>
              <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          {[-6, -5, -4, -3, -2, -1, 0, 1].filter((v) => v >= xMin && v <= xMax).map((xt) => {
            const [gx] = toPx(xt, 0);
            return (
              <g key={`xt-${xt}`}>
                <line x1={gx} y1={margin.top} x2={gx} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
                <text x={gx} y={margin.top + plotH + 18} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{xt}</text>
              </g>
            );
          })}
          {[-6, -4, -2, 0, 2, 4, 6].filter((v) => v >= yMin && v <= yMax).map((yt) => {
            const [, gy] = toPx(0, yt);
            return (
              <g key={`yt-${yt}`}>
                <line x1={margin.left} y1={gy} x2={margin.left + plotW} y2={gy} stroke={pal.gridLine} strokeWidth="1" />
                <text x={margin.left - 8} y={gy + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{yt}</text>
              </g>
            );
          })}
          <g clipPath={`url(#clip-${panel.id})`}>
            {/* Feasible wedge */}
            <path d={wedgePath} fill={cStable.soft} stroke="none" opacity="0.9" />
            {/* Axes */}
            <line x1={pOrgX} y1={margin.top} x2={pOrgX} y2={margin.top + plotH} stroke={cUnstable.fg} strokeWidth="1.4" strokeDasharray="4 3" />
            <line x1={margin.left} y1={pOrgY} x2={margin.left + plotW} y2={pOrgY} stroke={pal.borderStrong} strokeWidth="1.2" />
            {/* Constraint boundaries */}
            <line x1={pSigX} y1={margin.top} x2={pSigX} y2={margin.top + plotH} stroke={cStable.fg} strokeWidth="2.2" strokeDasharray="6 4" />
            <line x1={pOrgX} y1={pOrgY} x2={toPx(upperRayEndX, upperRayEndY)[0]} y2={toPx(upperRayEndX, upperRayEndY)[1]} stroke={cAmber.fg} strokeWidth="2.0" strokeDasharray="5 4" />
            <line x1={pOrgX} y1={pOrgY} x2={toPx(lowerRayEndX, lowerRayEndY)[0]} y2={toPx(lowerRayEndX, lowerRayEndY)[1]} stroke={cAmber.fg} strokeWidth="2.0" strokeDasharray="5 4" />
            {/* Corner poles (-2, ±2.728) */}
            {[pCornerTopY, pCornerBotY].map((cy, idx) => (
              <circle key={`corner-${idx}`} cx={pCornerX} cy={cy} r="5.5" fill={cAmber.fg} stroke={pal.surface} strokeWidth="1.8" />
            ))}
            {/* Ex 1 poles (-2, ±4.583) outside wedge */}
            {[pEx1TopY, pEx1BotY].map((cy, idx) => (
              <g key={`ex1-${idx}`}>
                <line x1={pEx1X - 5} y1={cy - 5} x2={pEx1X + 5} y2={cy + 5} stroke={cUnstable.fg} strokeWidth="2.5" />
                <line x1={pEx1X + 5} y1={cy - 5} x2={pEx1X - 5} y2={cy + 5} stroke={cUnstable.fg} strokeWidth="2.5" />
              </g>
            ))}
            {!isPrint && (
              <g>
                <circle cx={prx} cy={pryTop} r="6" fill={pSatisfied ? cStable.fg : cAccent.fg} stroke={pal.surface} strokeWidth="2" />
                {pWd > 0.05 && (
                  <circle cx={prx} cy={pryBot} r="5" fill={pSatisfied ? cStable.fg : cAccent.fg} stroke={pal.surface} strokeWidth="1.8" opacity="0.7" />
                )}
              </g>
            )}
          </g>
          <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.5" />
        </LiveDiagramCanvas>
        {!isPrint && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.ink }}>
            <span>在左半平面拖动探针极点</span>
            <span className="font-mono font-semibold" style={{ color: pSatisfied ? cStable.fg : cUnstable.fg }}>
              s = -{pSigma.toFixed(2)} ± j{pWd.toFixed(2)} | ζ={pZeta.toFixed(2)} | ωn={pWn.toFixed(2)} | Mp={pMp.toFixed(1)}% | 4/σ={pEstTs.toFixed(2)} s | {pSatisfied ? '进入绿色可行域' : '越界'}
            </span>
          </div>
        )}
      </div>
    );
  }

  // U2-3 square wave harmonics & G(s)=1/(s+1) low-pass filtering
  if (panel.kind === 'u23_square_harmonics') {
    const omega0 = 0.4;
    const samples = 220;
    const inPts: Array<{ x: number; y: number }> = [];
    const outPts: Array<{ x: number; y: number }> = [];
    const idealPts: Array<{ x: number; y: number }> = [];
    const [xMin, xMax] = panel.xRange;
    for (let i = 0; i <= samples; i++) {
      const t = xMin + (i / samples) * (xMax - xMin);
      const sq = Math.sin(omega0 * t) >= 0 ? 1 : -1;
      idealPts.push({ x: t, y: sq });
      let rVal = 0;
      let cVal = 0;
      for (let h = 0; h < harmonicCount; h++) {
        const k = 2 * h + 1;
        const wk = k * omega0;
        rVal += (4 / (Math.PI * k)) * Math.sin(wk * t);
        const mag = 1 / Math.sqrt(1 + wk * wk);
        const ph = -Math.atan(wk);
        cVal += (4 / (Math.PI * k)) * mag * Math.sin(wk * t + ph);
      }
      inPts.push({ x: t, y: rVal });
      outPts.push({ x: t, y: cVal });
    }
    const cAccent = getToneColors('accent', theme);
    const cStable = getToneColors('stable', theme);
    const anchors: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 8, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'r-tag', x: margin.left + plotW * 0.25, y: margin.top + 28, latex: `r_{N}(t)\\ (N=${harmonicCount})`, tone: 'accent', fontSize: 'xs', pill: true },
      { id: 'c-tag', x: margin.left + plotW * 0.72, y: margin.top + 52, latex: 'c_{ss}(t)\\ (\\text{经 }\\frac{1}{s+1}\\text{ 滤波})', tone: 'stable', fontSize: 'xs', pill: true },
    ];
    return (
      <div className="space-y-2.5">
        {!isPrint && (
          <div className="flex flex-wrap items-center gap-2">
            {[1, 3, 7, 15].map((n) => {
              const active = harmonicCount === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setHarmonicCount(n)}
                  className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition"
                  style={{
                    borderColor: active ? cAccent.border : pal.border,
                    backgroundColor: active ? cAccent.soft : pal.surface,
                    color: active ? cAccent.fg : pal.inkMuted,
                  }}
                >
                  叠加前 {n} 项奇次谐波
                </button>
              );
            })}
          </div>
        )}
        <LiveDiagramCanvas viewBox={[vbW, vbH]} theme={theme} anchors={anchors} ariaLabel={panel.title}>
          <defs>
            <clipPath id={`clip-${panel.id}`}>
              <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          {[0, 4, 8, 12, 16].filter((v) => v >= xMin && v <= xMax).map((xt) => {
            const [gx] = toPx(xt, 0);
            return (
              <g key={`xt-${xt}`}>
                <line x1={gx} y1={margin.top} x2={gx} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
                <text x={gx} y={margin.top + plotH + 18} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{xt}</text>
              </g>
            );
          })}
          {[-1, -0.5, 0, 0.5, 1].map((yt) => {
            const [, gy] = toPx(0, yt);
            return (
              <g key={`yt-${yt}`}>
                <line x1={margin.left} y1={gy} x2={margin.left + plotW} y2={gy} stroke={pal.gridLine} strokeWidth="1" />
                <text x={margin.left - 8} y={gy + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{yt}</text>
              </g>
            );
          })}
          <g clipPath={`url(#clip-${panel.id})`}>
            <path d={pointsToPath(idealPts, toPx)} fill="none" stroke={pal.borderStrong} strokeWidth="1.2" strokeDasharray="4 4" />
            <path d={pointsToPath(inPts, toPx)} fill="none" stroke={cAccent.fg} strokeWidth="2.2" />
            <path d={pointsToPath(outPts, toPx)} fill="none" stroke={cStable.fg} strokeWidth="3.0" />
          </g>
          <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.5" />
        </LiveDiagramCanvas>
      </div>
    );
  }

  // U2-3 sine steady-state in vs out for G(s) = 1/(0.5s + 1), r(t) = 2 sin(omega t)
  if (panel.kind === 'u23_sine_in_out') {
    const w = isPrint ? 4 : sineOmega;
    const tMax = isPrint ? panel.xRange[1] : Number(Math.min(26, (4 * Math.PI) / w).toFixed(2));
    const amp = 2.0;
    const mag = 1 / Math.sqrt(1 + (0.5 * w) ** 2);
    const phiRad = -Math.atan(0.5 * w);
    const phiDeg = (phiRad * 180) / Math.PI;
    const dbVal = 20 * Math.log10(mag);
    const samples = 200;
    const inPts: Array<{ x: number; y: number }> = [];
    const outPts: Array<{ x: number; y: number }> = [];
    const toSinePx = (x: number, y: number): [number, number] => [
      mapCoord(x, 0, tMax, margin.left, margin.left + plotW),
      mapCoord(y, panel.yRange[0], panel.yRange[1], margin.top + plotH, margin.top),
    ];
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * tMax;
      inPts.push({ x: t, y: amp * Math.sin(w * t) });
      outPts.push({ x: t, y: amp * mag * Math.sin(w * t + phiRad) });
    }
    const cAccent = getToneColors('accent', theme);
    const cStable = getToneColors('stable', theme);
    const cAmber = getToneColors('amber', theme);
    const anchors: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 8, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'eq-in', x: margin.left + plotW * 0.28, y: margin.top + 30, latex: `r(t)=2\\sin(${w}t)`, tone: 'accent', fontSize: 'xs', pill: true },
      { id: 'eq-out', x: margin.left + plotW * 0.72, y: margin.top + 30, latex: `c_{ss}(t)=${(amp * mag).toFixed(3)}\\sin(${w}t${phiDeg.toFixed(2)}^\\circ)`, tone: 'stable', fontSize: 'xs', pill: true },
    ];
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Number((r * tMax).toFixed(2)));
    return (
      <div className="space-y-2.5">
        {!isPrint && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[0.5, 2, 4, 10].map((omegaVal) => {
                const active = Math.abs(w - omegaVal) < 1e-3;
                return (
                  <button
                    key={omegaVal}
                    type="button"
                    onClick={() => setSineOmega(omegaVal)}
                    className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition"
                    style={{
                      borderColor: active ? cAmber.border : pal.border,
                      backgroundColor: active ? cAmber.soft : pal.surface,
                      color: active ? cAmber.fg : pal.inkMuted,
                    }}
                  >
                    ω = {omegaVal} rad/s
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-xs font-semibold" style={{ color: pal.inkStrong }}>
              |G(jω)| = {mag.toFixed(4)} ({dbVal.toFixed(2)} dB) | ∠G = {phiDeg.toFixed(2)}°
            </span>
          </div>
        )}
        <LiveDiagramCanvas viewBox={[vbW, vbH]} theme={theme} anchors={anchors} ariaLabel={panel.title}>
          <defs>
            <clipPath id={`clip-${panel.id}`}>
              <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          {ticks.map((xt) => {
            const [gx] = toSinePx(xt, 0);
            return (
              <g key={`xt-${xt}`}>
                <line x1={gx} y1={margin.top} x2={gx} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
                <text x={gx} y={margin.top + plotH + 18} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{xt}</text>
              </g>
            );
          })}
          {[-2, -1, 0, 1, 2].map((yt) => {
            const [, gy] = toSinePx(0, yt);
            return (
              <g key={`yt-${yt}`}>
                <line x1={margin.left} y1={gy} x2={margin.left + plotW} y2={gy} stroke={pal.gridLine} strokeWidth="1" />
                <text x={margin.left - 8} y={gy + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{yt}</text>
              </g>
            );
          })}
          <g clipPath={`url(#clip-${panel.id})`}>
            <path d={pointsToPath(inPts, toSinePx)} fill="none" stroke={cAccent.fg} strokeWidth="2.2" strokeDasharray="6 4" />
            <path d={pointsToPath(outPts, toSinePx)} fill="none" stroke={cStable.fg} strokeWidth="3.2" />
          </g>
          <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.5" />
        </LiveDiagramCanvas>
      </div>
    );
  }

  // U3-1 stability zones: LHP vs single imag poles vs repeated imag poles vs RHP
  if (panel.kind === 'u31_stability_plane') {
    const mode = u31StabilityMode;
    const cStable = getToneColors('stable', theme);
    const cAmber = getToneColors('amber', theme);
    const cUnstable = getToneColors('unstable', theme);
    const cViolet = getToneColors('violet', theme);

    const configs = {
      lhp: {
        label: '左半平面 (-0.8±j1.6)',
        poles: [
          { re: -0.8, im: 1.6 },
          { re: -0.8, im: -1.6 },
        ],
        tone: cStable,
        toneName: 'stable' as const,
        formula: '\\operatorname{Re}(p)<0 \\implies e^{-0.8t}\\cos(1.6t) \\to 0',
        evalY: (t: number) => Math.exp(-0.8 * t) * Math.cos(1.6 * t),
        dashed: false,
      },
      'imag-single': {
        label: '虚轴单根 (±j2)',
        poles: [
          { re: 0, im: 2.0 },
          { re: 0, im: -2.0 },
        ],
        tone: cAmber,
        toneName: 'amber' as const,
        formula: '\\operatorname{Re}(p)=0\\ (\\text{单根}) \\implies \\cos(2t)',
        evalY: (t: number) => Math.cos(2.0 * t),
        dashed: true,
      },
      'imag-double': {
        label: '虚轴二重根 (±j2)²',
        poles: [
          { re: 0, im: 2.0 },
          { re: 0, im: -2.0 },
        ],
        tone: cViolet,
        toneName: 'violet' as const,
        formula: '\\operatorname{Re}(p)=0\\ (\\text{二重}) \\implies 0.25t\\sin(2t)',
        evalY: (t: number) => 0.25 * t * Math.sin(2.0 * t),
        dashed: false,
      },
      rhp: {
        label: '右半平面 (+0.35±j1.8)',
        poles: [
          { re: 0.35, im: 1.8 },
          { re: 0.35, im: -1.8 },
        ],
        tone: cUnstable,
        toneName: 'unstable' as const,
        formula: '\\operatorname{Re}(p)>0 \\implies 0.22e^{0.35t}\\cos(1.8t)',
        evalY: (t: number) => 0.22 * Math.exp(0.35 * t) * Math.cos(1.8 * t),
        dashed: false,
      },
    } as const;

    const active = configs[mode];
    const leftRect = { x: margin.left, y: margin.top, w: 280, h: plotH };
    const rightRect = { x: margin.left + 320, y: margin.top, w: plotW - 320, h: plotH };
    const mapS = (re: number, im: number): [number, number] => [
      mapCoord(re, -2.5, 1.5, leftRect.x, leftRect.x + leftRect.w),
      mapCoord(im, -2.5, 2.5, leftRect.y + leftRect.h, leftRect.y),
    ];
    const mapTime = (t: number, y: number): [number, number] => [
      mapCoord(t, 0, 6, rightRect.x, rightRect.x + rightRect.w),
      mapCoord(y, -2.0, 2.0, rightRect.y + rightRect.h, rightRect.y),
    ];
    const [sZeroX, sZeroY] = mapS(0, 0);
    const buildCurve = (fn: (t: number) => number) => {
      const list: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * 6;
        list.push({ x: t, y: fn(t) });
      }
      return list;
    };
    const anchors: DiagramMathAnchor[] = [
      { id: 'u31-sp-l', x: leftRect.x + leftRect.w * 0.32, y: leftRect.y + 18, latex: '\\operatorname{Re}<0\\ (\\text{LHP})', tone: 'stable', fontSize: 'xs', pill: true },
      { id: 'u31-sp-r', x: leftRect.x + leftRect.w * 0.82, y: leftRect.y + 18, latex: '\\operatorname{Re}>0', tone: 'unstable', fontSize: 'xs', pill: true },
      {
        id: 'u31-sp-fm',
        x: rightRect.x + rightRect.w * 0.5,
        y: rightRect.y + 20,
        latex: isPrint
          ? '\\text{LHP 衰减 · 虚轴单根等幅 · 重根 }t\\sin\\text{ 与 RHP }e^{+\\sigma t}\\text{ 发散}'
          : active.formula,
        tone: isPrint ? 'accent' : active.toneName,
        fontSize: 'xs',
        pill: true,
      },
      { id: 'u31-sp-xl', x: leftRect.x + leftRect.w, y: leftRect.y + leftRect.h + 28, latex: '\\sigma', align: 'right', fontSize: 'xs' },
      { id: 'u31-sp-xr', x: rightRect.x + rightRect.w, y: rightRect.y + rightRect.h + 28, latex: 't\\ (\\mathrm{s})', align: 'right', fontSize: 'xs' },
    ];
    const modeKeys = Object.keys(configs) as Array<keyof typeof configs>;

    return (
      <div className="space-y-2.5">
        {!isPrint && (
          <div className="flex flex-wrap items-center gap-1.5">
            {modeKeys.map((k) => {
              const item = configs[k];
              const isSel = mode === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setU31StabilityMode(k)}
                  className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition"
                  style={{
                    borderColor: isSel ? item.tone.border : pal.border,
                    backgroundColor: isSel ? item.tone.soft : pal.surface,
                    color: isSel ? item.tone.fg : pal.inkMuted,
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
        <LiveDiagramCanvas viewBox={[vbW, vbH]} theme={theme} anchors={anchors} ariaLabel={panel.title}>
          <defs>
            <clipPath id={`clip-u31sp-${panel.id}`}>
              <rect x={rightRect.x} y={rightRect.y} width={rightRect.w} height={rightRect.h} />
            </clipPath>
          </defs>
          <rect x={leftRect.x} y={leftRect.y} width={sZeroX - leftRect.x} height={leftRect.h} fill={cStable.soft} opacity="0.55" />
          <rect x={sZeroX} y={leftRect.y} width={leftRect.x + leftRect.w - sZeroX} height={leftRect.h} fill={cUnstable.soft} opacity="0.55" />
          <line x1={leftRect.x} y1={sZeroY} x2={leftRect.x + leftRect.w} y2={sZeroY} stroke={pal.borderStrong} strokeWidth="1.2" />
          <line x1={sZeroX} y1={leftRect.y} x2={sZeroX} y2={leftRect.y + leftRect.h} stroke={cAmber.fg} strokeWidth="2" strokeDasharray="5 4" />
          <rect x={leftRect.x} y={leftRect.y} width={leftRect.w} height={leftRect.h} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
          {modeKeys.map((k) => {
            const item = configs[k];
            const isSel = isPrint || mode === k;
            return (
              <g key={`poles-${k}`} opacity={isSel ? 1 : 0.35}>
                {item.poles.map((p, idx) => {
                  const [px, py] = mapS(p.re, p.im);
                  return (
                    <g key={idx}>
                      {k === 'imag-double' && (
                        <circle cx={px} cy={py} r="10" fill="none" stroke={item.tone.fg} strokeWidth="1.8" strokeDasharray="3 2" />
                      )}
                      <line x1={px - 6} y1={py - 6} x2={px + 6} y2={py + 6} stroke={item.tone.fg} strokeWidth={isSel ? 2.8 : 2.0} />
                      <line x1={px + 6} y1={py - 6} x2={px - 6} y2={py + 6} stroke={item.tone.fg} strokeWidth={isSel ? 2.8 : 2.0} />
                    </g>
                  );
                })}
              </g>
            );
          })}
          <line x1={rightRect.x} y1={mapTime(0, 0)[1]} x2={rightRect.x + rightRect.w} y2={mapTime(0, 0)[1]} stroke={pal.borderStrong} strokeWidth="1.2" />
          <g clipPath={`url(#clip-u31sp-${panel.id})`}>
            {modeKeys.map((k) => {
              const item = configs[k];
              const isSel = isPrint || mode === k;
              return (
                <path
                  key={`wave-${k}`}
                  d={pointsToPath(buildCurve(item.evalY), mapTime)}
                  fill="none"
                  stroke={item.tone.fg}
                  strokeWidth={isSel ? 2.6 : 1.3}
                  strokeDasharray={item.dashed ? '5 4' : undefined}
                  opacity={isPrint ? 0.92 : isSel ? 1 : 0.22}
                />
              );
            })}
          </g>
          <rect x={rightRect.x} y={rightRect.y} width={rightRect.w} height={rightRect.h} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
          {[0, 2, 4, 6].map((tt) => (
            <text key={tt} x={mapTime(tt, 0)[0]} y={rightRect.y + rightRect.h + 16} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{tt}</text>
          ))}
        </LiveDiagramCanvas>
      </div>
    );
  }

  // U3-1 pole-to-time modal catalog (real, fast real, complex conjugate, repeated negative real)
  if (panel.kind === 'u31_modes_catalog') {
    const focus = isPrint ? 'all' : u31ModesFocus;
    const cAccent = getToneColors('accent', theme);
    const cStable = getToneColors('stable', theme);
    const cAmber = getToneColors('amber', theme);
    const cViolet = getToneColors('violet', theme);

    const series = [
      { id: 'real' as const, tone: cAccent, fn: (t: number) => Math.exp(-t) },
      { id: 'realFast' as const, tone: cStable, fn: (t: number) => Math.exp(-3 * t) },
      { id: 'complex' as const, tone: cAmber, fn: (t: number) => Math.exp(-0.5 * t) * Math.cos(2.5 * t) },
      { id: 'double' as const, tone: cViolet, fn: (t: number) => 4 * t * Math.exp(-1.5 * t) },
    ];
    const buildCurve = (fn: (t: number) => number) => {
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * panel.xRange[1];
        pts.push({ x: t, y: fn(t) });
      }
      return pts;
    };
    const anchors: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 8, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'm1', x: toPx(1.5, 0.36)[0], y: toPx(1.5, 0.36)[1] - 18, latex: 'e^{-t}', tone: 'accent', fontSize: 'xs', pill: true },
      { id: 'm1f', x: toPx(0.75, 0.11)[0], y: toPx(0.75, 0.11)[1] - 12, latex: 'e^{-3t}', tone: 'stable', fontSize: 'xs', pill: true },
      { id: 'm2', x: toPx(0.95, 0.96)[0], y: toPx(0.95, 0.96)[1] - 12, latex: '4t e^{-1.5t}', tone: 'violet', fontSize: 'xs', pill: true },
      { id: 'm3', x: toPx(2.55, -0.35)[0], y: toPx(2.55, -0.35)[1] + 16, latex: 'e^{-0.5t}\\cos(2.5t)', tone: 'amber', fontSize: 'xs', pill: true },
    ];
    return (
      <div className="space-y-2.5">
        {!isPrint && (
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['all', '全部模态同屏对照'],
              ['real', '仅负实极点 (-1 vs -3)'],
              ['complex', '聚焦共轭振荡极点'],
              ['double', '聚焦二重实极点 t·e^{-σt}'],
            ] as const).map(([k, lbl]) => {
              const active = focus === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setU31ModesFocus(k)}
                  className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition"
                  style={{
                    borderColor: active ? cAccent.border : pal.border,
                    backgroundColor: active ? cAccent.soft : pal.surface,
                    color: active ? cAccent.fg : pal.inkMuted,
                  }}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        )}
        <LiveDiagramCanvas viewBox={[vbW, vbH]} theme={theme} anchors={anchors} ariaLabel={panel.title}>
          <line x1={margin.left} y1={toPx(0, 0)[1]} x2={margin.left + plotW} y2={toPx(0, 0)[1]} stroke={pal.borderStrong} strokeWidth="1.2" />
          {[0, 1, 2, 3, 4, 5, 6].filter((t) => t <= panel.xRange[1]).map((tt) => (
            <g key={tt}>
              <line x1={toPx(tt, 0)[0]} y1={margin.top} x2={toPx(tt, 0)[0]} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
              <text x={toPx(tt, 0)[0]} y={margin.top + plotH + 16} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{tt}</text>
            </g>
          ))}
          {[-0.5, 0, 0.5, 1.0].map((yy) => (
            <g key={yy}>
              <line x1={margin.left} y1={toPx(0, yy)[1]} x2={margin.left + plotW} y2={toPx(0, yy)[1]} stroke={pal.gridLine} strokeWidth="1" />
              <text x={margin.left - 8} y={toPx(0, yy)[1] + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{yy}</text>
            </g>
          ))}
          {series.map((s) => {
            const dim =
              focus !== 'all' &&
              !(focus === 'real' && (s.id === 'real' || s.id === 'realFast')) &&
              focus !== s.id;
            return (
              <path
                key={s.id}
                d={pointsToPath(buildCurve(s.fn), toPx)}
                fill="none"
                stroke={s.tone.fg}
                strokeWidth={dim ? 1.4 : 2.8}
                opacity={dim ? 0.25 : 1}
              />
            );
          })}
          <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
        </LiveDiagramCanvas>
      </div>
    );
  }

  // U3-1 convolution step = integral of impulse response h(t) for G_ref(s) = 3.2 / (s^2 + 1.6s + 3.2)
  if (panel.kind === 'u31_convolution_modal') {
    const tMax = panel.xRange[1];
    const t0 = Math.max(0.2, Math.min(tMax, isPrint ? 1.963 : probe.x));
    const evalH = (t: number) => 2 * Math.exp(-0.8 * t) * Math.sin(1.6 * t);
    const evalY = (t: number) => 1 - Math.exp(-0.8 * t) * (Math.cos(1.6 * t) + 0.5 * Math.sin(1.6 * t));
    const hPts: Array<{ x: number; y: number }> = [];
    const yPts: Array<{ x: number; y: number }> = [];
    const shadePts: Array<[number, number]> = [[0, 0]];
    for (let i = 0; i <= 200; i++) {
      const t = (i / 200) * tMax;
      const hv = evalH(t);
      hPts.push({ x: t, y: hv });
      yPts.push({ x: t, y: evalY(t) });
      if (t <= t0) shadePts.push([t, hv]);
    }
    shadePts.push([t0, evalH(t0)], [t0, 0]);
    const shadePath =
      shadePts
        .map(([wx, wy], i) => {
          const [px, py] = toPx(wx, wy);
          return `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
        })
        .join(' ') + ' Z';
    const cAccent = getToneColors('accent', theme);
    const cStable = getToneColors('stable', theme);
    const cAmber = getToneColors('amber', theme);
    const [p0x, pyVal] = toPx(t0, evalY(t0));
    const anchors: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 8, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'eq-h', x: toPx(1.15, 0.72)[0], y: toPx(1.15, 0.72)[1] - 18, latex: 'h(t)=2e^{-0.8t}\\sin(1.6t)', tone: 'amber', fontSize: 'xs', pill: true },
      { id: 'eq-y', x: toPx(3.6, 1.0)[0], y: toPx(3.6, 1.0)[1] - 24, latex: 'y(t)=\\int_0^t h(\\tau)\\,d\\tau', tone: 'accent', fontSize: 'xs', pill: true },
    ];
    return (
      <div className="space-y-2.5">
        <LiveDiagramCanvas
          viewBox={[vbW, vbH]}
          theme={theme}
          anchors={anchors}
          ariaLabel={panel.title}
          svgProps={
            isPrint
              ? undefined
              : {
                  onMouseMove: (e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const rx = ((e.clientX - rect.left) / rect.width) * vbW;
                    const tv = panel.xRange[0] + ((rx - margin.left) / plotW) * (panel.xRange[1] - panel.xRange[0]);
                    if (tv >= 0.1 && tv <= tMax) setProbe({ x: tv, y: 0 });
                  },
                }
          }
        >
          {[0, 1, 2, 3, 4, 5, 6].filter((t) => t <= tMax).map((tt) => (
            <g key={tt}>
              <line x1={toPx(tt, 0)[0]} y1={margin.top} x2={toPx(tt, 0)[0]} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
              <text x={toPx(tt, 0)[0]} y={margin.top + plotH + 16} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{tt}</text>
            </g>
          ))}
          {[-0.5, 0, 0.5, 1.0, 1.5].filter((yy) => yy >= panel.yRange[0] && yy <= panel.yRange[1]).map((yy) => (
            <g key={yy}>
              <line x1={margin.left} y1={toPx(0, yy)[1]} x2={margin.left + plotW} y2={toPx(0, yy)[1]} stroke={pal.gridLine} strokeWidth="1" />
              <text x={margin.left - 8} y={toPx(0, yy)[1] + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{yy}</text>
            </g>
          ))}
          <path d={shadePath} fill={cAmber.soft} opacity="0.85" />
          <line x1={margin.left} y1={toPx(0, 1)[1]} x2={margin.left + plotW} y2={toPx(0, 1)[1]} stroke={cStable.fg} strokeWidth="1.2" strokeDasharray="5 4" />
          <path d={pointsToPath(hPts, toPx)} fill="none" stroke={cAmber.fg} strokeWidth="2.4" strokeDasharray="6 4" />
          <path d={pointsToPath(yPts, toPx)} fill="none" stroke={cAccent.fg} strokeWidth="3.0" />
          <line x1={p0x} y1={margin.top} x2={p0x} y2={margin.top + plotH} stroke={pal.borderStrong} strokeDasharray="3 3" strokeWidth="1.2" />
          <circle cx={p0x} cy={pyVal} r="5.5" fill={cAccent.fg} stroke={pal.surface} strokeWidth="2" />
          <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
        </LiveDiagramCanvas>
        {!isPrint && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.ink }}>
            <span>在图上左右移动光标，核验「脉冲响应净积分面积 = 阶跃响应高度」</span>
            <span className="font-mono font-semibold">
              t = {t0.toFixed(2)} s | h(t) = {evalH(t0).toFixed(3)} | ∫₀ᵗ h(τ)dτ = y(t) = {evalY(t0).toFixed(3)}
            </span>
          </div>
        )}
      </div>
    );
  }

  // U3-4 closed-form 6 deg/s ramp heading & 15-kn 2D planar turning track: B (K=0.6064) vs C (K=20)
  if (panel.kind === 'u34_turning_track') {
    const mode = isPrint ? 'both' : u34TrackMode;
    const tMax = panel.xRange[1];
    const tProbe = Math.max(0, Math.min(tMax, isPrint ? 60 : probe.x));
    const evalPsiB = (t: number) =>
      6 * (t - 1 / 0.048512) +
      0.003078 * Math.exp(-2.146118 * t) +
      2 * Math.exp(-0.048816 * t) * (61.83883 * Math.cos(0.049627 * t) + 0.443664 * Math.sin(0.049627 * t));
    const evalPsiC = (t: number) =>
      6 * (t - 1 / 1.6) +
      0.083596 * Math.exp(-2.216842 * t) +
      2 * Math.exp(-0.013454 * t) * (1.833202 * Math.cos(0.39312 * t) - 7.332811 * Math.sin(0.39312 * t));

    const speedMs = (15 * 1852) / 3600; // 15 kn -> 7.71667 m/s
    const deg2rad = Math.PI / 180;
    const refPts: Array<{ x: number; y: number }> = [];
    const bPts: Array<{ x: number; y: number }> = [];
    const cPts: Array<{ x: number; y: number }> = [];
    const refXY: Array<{ x: number; y: number; t: number }> = [];
    const bXY: Array<{ x: number; y: number; t: number }> = [];
    const cXY: Array<{ x: number; y: number; t: number }> = [];

    const totalSteps = 600;
    const dtTrack = tMax / totalSteps;
    let xr = 0;
    let yr = 0;
    let xb = 0;
    let yb = 0;
    let xc = 0;
    let yc = 0;
    let prevPsiR = 0;
    let prevPsiB = evalPsiB(0);
    let prevPsiC = evalPsiC(0);
    for (let i = 0; i <= totalSteps; i++) {
      const t = i * dtTrack;
      const pr = 6 * t;
      const pb = evalPsiB(t);
      const pc = evalPsiC(t);
      if (i > 0) {
        xr += 0.5 * speedMs * (Math.sin(prevPsiR * deg2rad) + Math.sin(pr * deg2rad)) * dtTrack;
        yr += 0.5 * speedMs * (Math.cos(prevPsiR * deg2rad) + Math.cos(pr * deg2rad)) * dtTrack;
        xb += 0.5 * speedMs * (Math.sin(prevPsiB * deg2rad) + Math.sin(pb * deg2rad)) * dtTrack;
        yb += 0.5 * speedMs * (Math.cos(prevPsiB * deg2rad) + Math.cos(pb * deg2rad)) * dtTrack;
        xc += 0.5 * speedMs * (Math.sin(prevPsiC * deg2rad) + Math.sin(pc * deg2rad)) * dtTrack;
        yc += 0.5 * speedMs * (Math.cos(prevPsiC * deg2rad) + Math.cos(pc * deg2rad)) * dtTrack;
      }
      prevPsiR = pr;
      prevPsiB = pb;
      prevPsiC = pc;
      if (i % 3 === 0 || i === totalSteps) {
        refPts.push({ x: t, y: pr });
        bPts.push({ x: t, y: pb });
        cPts.push({ x: t, y: pc });
        refXY.push({ x: xr, y: yr, t });
        bXY.push({ x: xb, y: yb, t });
        cXY.push({ x: xc, y: yc, t });
      }
    }

    const sampleXYAt = (arr: Array<{ x: number; y: number; t: number }>, tQuery: number) => {
      let best = arr[0] ?? { x: 0, y: 0, t: 0 };
      let bestDiff = Math.abs(best.t - tQuery);
      for (const pt of arr) {
        const d = Math.abs(pt.t - tQuery);
        if (d < bestDiff) {
          best = pt;
          bestDiff = d;
        }
      }
      return best;
    };

    const cAccent = getToneColors('accent', theme);
    const cStable = getToneColors('stable', theme);
    const cUnstable = getToneColors('unstable', theme);
    const [pxLine] = toPx(tProbe, 0);
    const psiBVal = evalPsiB(tProbe);
    const psiCVal = evalPsiC(tProbe);
    const rPos = sampleXYAt(refXY, tProbe);
    const bPos = sampleXYAt(bXY, tProbe);
    const cPos = sampleXYAt(cXY, tProbe);

    // Equal-scale 2D ship planar turning track projection inside same vbW x vbH
    const allXY = [...refXY, ...bXY, ...cXY];
    const minX = Math.min(-25, ...allXY.map((p) => p.x));
    const maxX = Math.max(165, ...allXY.map((p) => p.x));
    const minY = Math.min(-90, ...allXY.map((p) => p.y));
    const maxY = Math.max(255, ...allXY.map((p) => p.y));
    const spanX = maxX - minX + 30;
    const spanY = maxY - minY + 30;
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const scaleXY = Math.min(plotW / spanX, plotH / spanY);
    const toPlanarPx = (wx: number, wy: number): [number, number] => [
      margin.left + plotW / 2 + (wx - midX) * scaleXY,
      margin.top + plotH / 2 - (wy - midY) * scaleXY,
    ];

    const anchorsLeft: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 6, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'u34-r', x: toPx(26, 200)[0], y: toPx(26, 200)[1] - 12, latex: '\\psi_{\\mathrm{ref}}(t)=6t', tone: 'accent', fontSize: 'xs', pill: true },
      { id: 'u34-b', x: toPx(45, 165)[0], y: toPx(45, 165)[1] + 22, latex: 'B:\\ \\Delta\\psi_{60}=130.2^\\circ', tone: 'stable', fontSize: 'xs', pill: true },
      { id: 'u34-c', x: toPx(40, 290)[0], y: toPx(40, 290)[1] - 20, latex: 'C:\\ \\Delta\\psi_{\\infty}=3.75^\\circ\\ (\\gamma=4.04^\\circ)', tone: 'unstable', fontSize: 'xs', pill: true },
    ];
    const [bEndX, bEndY] = toPlanarPx(bXY[bXY.length - 1]?.x ?? 0, bXY[bXY.length - 1]?.y ?? 0);
    const [rEndX, rEndY] = toPlanarPx(refXY[refXY.length - 1]?.x ?? 0, refXY[refXY.length - 1]?.y ?? 0);
    const [cEndX, cEndY] = toPlanarPx(cXY[cXY.length - 1]?.x ?? 0, cXY[cXY.length - 1]?.y ?? 0);
    const anchorsRight: DiagramMathAnchor[] = [
      { id: 'xy-ylbl', x: margin.left - 6, y: margin.top - 14, latex: 'Y\\ (\\mathrm{m})', fontSize: 'xs' },
      { id: 'xy-xlbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: 'X\\ (\\mathrm{m})', align: 'right', fontSize: 'xs' },
      { id: 'xy-ref', x: rEndX - 8, y: rEndY - 14, latex: '\\text{理想圆 }(R\\approx 73.7\\,\\mathrm{m})', tone: 'accent', fontSize: 'xs', pill: true },
      { id: 'xy-b', x: bEndX - 18, y: Math.max(margin.top + 18, bEndY - 14), latex: 'B\\text{ 外扩航迹}', tone: 'stable', fontSize: 'xs', pill: true },
      { id: 'xy-c', x: cEndX + 26, y: Math.min(margin.top + plotH - 14, cEndY + 18), latex: 'C\\text{ 贴近理想圆}', tone: 'unstable', fontSize: 'xs', pill: true },
    ];
    return (
      <div className="space-y-2.5">
        {!isPrint && (
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['both', '同屏对照 B vs C'],
              ['B', '聚焦版本 B (K=0.6064, 稳态滞后 123.7°)'],
              ['C', '聚焦版本 C (K=20, 紧跟却仅 4.04° 裕度)'],
            ] as const).map(([k, lbl]) => {
              const active = mode === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setU34TrackMode(k)}
                  className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition"
                  style={{
                    borderColor: active ? cAccent.border : pal.border,
                    backgroundColor: active ? cAccent.soft : pal.surface,
                    color: active ? cAccent.fg : pal.inkMuted,
                  }}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="rounded-xl border p-2.5" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
            <div className="mb-1 text-xs font-semibold" style={{ color: pal.ink }}>
              6°/s 斜坡航向响应 ψ(t) (0–60 s)
            </div>
            <LiveDiagramCanvas
              viewBox={[vbW, vbH]}
              theme={theme}
              anchors={anchorsLeft}
              ariaLabel={`${panel.title} 航向响应`}
              svgProps={
                isPrint
                  ? undefined
                  : {
                      onMouseMove: (e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const rx = ((e.clientX - rect.left) / rect.width) * vbW;
                        const tv = panel.xRange[0] + ((rx - margin.left) / plotW) * (panel.xRange[1] - panel.xRange[0]);
                        if (tv >= 0 && tv <= tMax) setProbe({ x: tv, y: 0 });
                      },
                    }
              }
            >
              {[0, 15, 30, 45, 60].map((tt) => (
                <g key={tt}>
                  <line x1={toPx(tt, 0)[0]} y1={margin.top} x2={toPx(tt, 0)[0]} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
                  <text x={toPx(tt, 0)[0]} y={margin.top + plotH + 16} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{tt}</text>
                </g>
              ))}
              {[0, 90, 180, 270, 360].map((yy) => (
                <g key={yy}>
                  <line x1={margin.left} y1={toPx(0, yy)[1]} x2={margin.left + plotW} y2={toPx(0, yy)[1]} stroke={pal.gridLine} strokeWidth="1" />
                  <text x={margin.left - 8} y={toPx(0, yy)[1] + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{yy}</text>
                </g>
              ))}
              <path d={pointsToPath(refPts, toPx)} fill="none" stroke={cAccent.fg} strokeWidth="2.0" strokeDasharray="5 4" />
              <path d={pointsToPath(cPts, toPx)} fill="none" stroke={cUnstable.fg} strokeWidth={mode === 'B' ? 1.2 : 2.6} opacity={mode === 'B' ? 0.25 : 1} />
              <path d={pointsToPath(bPts, toPx)} fill="none" stroke={cStable.fg} strokeWidth={mode === 'C' ? 1.2 : 2.8} opacity={mode === 'C' ? 0.25 : 1} />
              {!isPrint && (
                <line x1={pxLine} y1={margin.top} x2={pxLine} y2={margin.top + plotH} stroke={pal.borderStrong} strokeDasharray="3 3" strokeWidth="1.2" />
              )}
              <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
            </LiveDiagramCanvas>
          </div>
          <div className="rounded-xl border p-2.5" style={{ backgroundColor: pal.surface, borderColor: pal.border }}>
            <div className="mb-1 text-xs font-semibold" style={{ color: pal.ink }}>
              15 节船速积分 1 分钟平面回转航迹 (X, Y)
            </div>
            <LiveDiagramCanvas viewBox={[vbW, vbH]} theme={theme} anchors={anchorsRight} ariaLabel="15节航迹平面图">
              <clipPath id="u34-xy-clip">
                <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
              </clipPath>
              {[-50, 0, 50, 100, 150].map((gx) => {
                const [px] = toPlanarPx(gx, 0);
                if (px < margin.left || px > margin.left + plotW) return null;
                return (
                  <g key={gx}>
                    <line x1={px} y1={margin.top} x2={px} y2={margin.top + plotH} stroke={gx === 0 ? pal.borderStrong : pal.gridLine} strokeWidth="1" />
                    <text x={px} y={margin.top + plotH + 16} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>{gx}</text>
                  </g>
                );
              })}
              {[-50, 0, 50, 100, 150, 200, 250].map((gy) => {
                const [, py] = toPlanarPx(0, gy);
                if (py < margin.top || py > margin.top + plotH) return null;
                return (
                  <g key={gy}>
                    <line x1={margin.left} y1={py} x2={margin.left + plotW} y2={py} stroke={gy === 0 ? pal.borderStrong : pal.gridLine} strokeWidth="1" />
                    <text x={margin.left - 8} y={py + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>{gy}</text>
                  </g>
                );
              })}
              <g clipPath="url(#u34-xy-clip)">
                <path d={pointsToPath(refXY, toPlanarPx)} fill="none" stroke={cAccent.fg} strokeWidth="2.0" strokeDasharray="5 4" />
                <path d={pointsToPath(cXY, toPlanarPx)} fill="none" stroke={cUnstable.fg} strokeWidth={mode === 'B' ? 1.2 : 2.6} opacity={mode === 'B' ? 0.25 : 1} />
                <path d={pointsToPath(bXY, toPlanarPx)} fill="none" stroke={cStable.fg} strokeWidth={mode === 'C' ? 1.2 : 2.8} opacity={mode === 'C' ? 0.25 : 1} />
                <circle cx={toPlanarPx(0, 0)[0]} cy={toPlanarPx(0, 0)[1]} r="4" fill={pal.inkStrong} />
                <circle cx={toPlanarPx(rPos.x, rPos.y)[0]} cy={toPlanarPx(rPos.x, rPos.y)[1]} r="4" fill={cAccent.fg} />
                <circle cx={toPlanarPx(bPos.x, bPos.y)[0]} cy={toPlanarPx(bPos.x, bPos.y)[1]} r="4.5" fill={cStable.fg} opacity={mode === 'C' ? 0.35 : 1} />
                <circle cx={toPlanarPx(cPos.x, cPos.y)[0]} cy={toPlanarPx(cPos.x, cPos.y)[1]} r="4.5" fill={cUnstable.fg} opacity={mode === 'B' ? 0.35 : 1} />
              </g>
              <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
            </LiveDiagramCanvas>
          </div>
        </div>
        {!isPrint && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.ink }}>
            <span>拖动左图光标同步查看航向滞后与 15 节平面位置</span>
            <span className="font-mono font-semibold">
              t = {tProbe.toFixed(1)} s | 指令 {(6 * tProbe).toFixed(1)}° | B 滞后 {(6 * tProbe - psiBVal).toFixed(1)}° | C 误差 {(6 * tProbe - psiCVal).toFixed(2)}°
            </span>
          </div>
        )}
      </div>
    );
  }

  // U1-2 direct closed-form step response: theta(t) = (5/2)t - 5/4 + (5/4) e^{-2t}
  if (panel.kind === 'u12_direct_step') {
    const curvePts: Array<{ x: number; y: number }> = [];
    const asymPts: Array<{ x: number; y: number }> = [];
    const samples = 140;
    for (let i = 0; i <= samples; i++) {
      const t = panel.xRange[0] + (i / samples) * (panel.xRange[1] - panel.xRange[0]);
      const c = 2.5 * t - 1.25 + 1.25 * Math.exp(-2 * t);
      curvePts.push({ x: t, y: c });
      const asym = 2.5 * t - 1.25;
      if (asym >= panel.yRange[0]) {
        if (asymPts.length === 0 && panel.xRange[0] < 0.5) {
          asymPts.push({ x: 0.5, y: 0 });
        }
        asymPts.push({ x: t, y: asym });
      }
    }
    const clampedT = Math.max(panel.xRange[0], Math.min(panel.xRange[1], probe.x));
    const exactC = 2.5 * clampedT - 1.25 + 1.25 * Math.exp(-2 * clampedT);
    const exactAsym = 2.5 * clampedT - 1.25;
    const [px, py] = toPx(clampedT, exactC);
    const cAccent = getToneColors('accent', theme);
    const cAmber = getToneColors('amber', theme);

    const anchors: DiagramMathAnchor[] = [
      { id: 'y-lbl', x: margin.left - 10, y: margin.top - 14, latex: panel.yLabel, align: 'center', fontSize: 'xs' },
      { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
      { id: 'eq-c', x: margin.left + plotW * 0.34, y: margin.top + 56, latex: '\\theta(t)=\\frac{5}{2}t-\\frac{5}{4}+\\frac{5}{4}e^{-2t}', tone: 'accent', fontSize: 'sm', pill: true },
      { id: 'eq-a', x: margin.left + plotW * 0.68, y: margin.top + plotH - 46, latex: '\\theta_{\\mathrm{asym}}(t)=\\frac{5}{2}(t-0.5)', tone: 'amber', fontSize: 'xs', pill: true },
    ];

    return (
      <div className="space-y-2.5">
        <LiveDiagramCanvas
          viewBox={[vbW, vbH]}
          theme={theme}
          anchors={anchors}
          ariaLabel={panel.title}
          svgProps={
            isPrint
              ? undefined
              : {
                  onMouseMove: (e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const rx = ((e.clientX - rect.left) / rect.width) * vbW;
                    const tVal = panel.xRange[0] + ((rx - margin.left) / plotW) * (panel.xRange[1] - panel.xRange[0]);
                    if (tVal >= panel.xRange[0] && tVal <= panel.xRange[1]) {
                      setProbe({ x: tVal, y: 0 });
                    }
                  },
                }
          }
        >
          {/* Grid */}
          {[0, 1, 2, 3, 4].map((tTick) => {
            const [gx] = toPx(tTick, 0);
            return (
              <g key={`xt-${tTick}`}>
                <line x1={gx} y1={margin.top} x2={gx} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
                <text x={gx} y={margin.top + plotH + 18} textAnchor="middle" fontSize="12" fill={pal.inkMuted}>{tTick}</text>
              </g>
            );
          })}
          {[0, 2, 4, 6, 8, 10].map((yTick) => {
            const [, gy] = toPx(0, yTick);
            return (
              <g key={`yt-${yTick}`}>
                <line x1={margin.left} y1={gy} x2={margin.left + plotW} y2={gy} stroke={pal.gridLine} strokeWidth="1" />
                <text x={margin.left - 10} y={gy + 4} textAnchor="end" fontSize="12" fill={pal.inkMuted}>{yTick}</text>
              </g>
            );
          })}
          <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.5" />
          <path d={pointsToPath(asymPts, toPx)} fill="none" stroke={cAmber.fg} strokeWidth="2.2" strokeDasharray="6 4" />
          <path d={pointsToPath(curvePts, toPx)} fill="none" stroke={cAccent.fg} strokeWidth="3.2" />
          {!isPrint && (
            <g>
              <line x1={px} y1={margin.top} x2={px} y2={margin.top + plotH} stroke={pal.borderStrong} strokeDasharray="3 3" strokeWidth="1.2" />
              <circle cx={px} cy={py} r="5.5" fill={cAccent.fg} stroke={pal.surface} strokeWidth="2" />
            </g>
          )}
        </LiveDiagramCanvas>
        {!isPrint && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.ink }}>
            <span>移动光标查看任意时刻数值对比（瞬态指数衰减与斜坡渐近逼近）</span>
            <span className="font-mono font-semibold">
              t = {clampedT.toFixed(2)} s | θ(t) = {exactC.toFixed(3)} rad | 渐近线 = {exactAsym.toFixed(3)} rad
            </span>
          </div>
        )}
      </div>
    );
  }

  // 2D s-plane heatmap for G(s) = 5 / [s(s+2)]
  const nx = 64;
  const ny = 40;
  const cells: Array<{ rx: number; ry: number; rw: number; rh: number; fill: string }> = [];
  const dx = (panel.xRange[1] - panel.xRange[0]) / nx;
  const dy = (panel.yRange[1] - panel.yRange[0]) / ny;

  for (let ix = 0; ix < nx; ix++) {
    const sigma = panel.xRange[0] + (ix + 0.5) * dx;
    for (let iy = 0; iy < ny; iy++) {
      const omega = panel.yRange[0] + (iy + 0.5) * dy;
      // s(s+2) = (sigma^2 - omega^2 + 2*sigma) + j*(2*sigma*omega + 2*omega)
      const denomRe = sigma * sigma - omega * omega + 2 * sigma;
      const denomIm = 2 * omega * (sigma + 1);
      const magDen = Math.hypot(denomRe, denomIm);
      let fill = '#f8fafc';
      if (panel.kind === 'u12_splane_mag') {
        const logMag = Math.log10(Math.max(0.05, Math.min(30, 5 / Math.max(magDen, 0.08))));
        const norm = (logMag - (-0.8)) / (1.5 - (-0.8));
        fill = magColor(norm);
      } else {
        const ang = -Math.atan2(denomIm, denomRe);
        fill = phaseColor(Math.sin(ang));
      }
      const [x1, y2] = toPx(panel.xRange[0] + ix * dx, panel.yRange[0] + iy * dy);
      const [x2, y1] = toPx(panel.xRange[0] + (ix + 1) * dx, panel.yRange[0] + (iy + 1) * dy);
      cells.push({ rx: x1, ry: y1, rw: Math.max(1, x2 - x1 + 0.6), rh: Math.max(1, y2 - y1 + 0.6), fill });
    }
  }

  const probeRe = Math.max(panel.xRange[0], Math.min(panel.xRange[1], probe.x));
  const probeIm = Math.max(panel.yRange[0], Math.min(panel.yRange[1], probe.y));
  const dRe = probeRe * probeRe - probeIm * probeIm + 2 * probeRe;
  const dIm = 2 * probeIm * (probeRe + 1);
  const magVal = 5 / Math.max(Math.hypot(dRe, dIm), 0.05);
  const angDeg = (-Math.atan2(dIm, dRe) * 180) / Math.PI;
  const [p0x, p0y] = toPx(0, 0);
  const [p2x, p2y] = toPx(-2, 0);
  const [prx, pry] = toPx(probeRe, probeIm);

  const anchors: DiagramMathAnchor[] = [
    { id: 'y-lbl', x: margin.left - 8, y: margin.top - 14, latex: panel.yLabel, fontSize: 'xs' },
    { id: 'x-lbl', x: margin.left + plotW, y: margin.top + plotH + 34, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
    { id: 'p0', x: p0x - 16, y: p0y - 16, latex: 's_1=0', tone: 'amber', fontSize: 'xs', pill: true },
    { id: 'p2', x: p2x, y: p2y - 18, latex: 's_2=-2', tone: 'stable', fontSize: 'xs', pill: true },
  ];

  return (
    <div className="space-y-2.5">
      <LiveDiagramCanvas
        viewBox={[vbW, vbH]}
        theme={theme}
        anchors={anchors}
        ariaLabel={panel.title}
        svgProps={
          isPrint
            ? undefined
            : {
                onMouseMove: (e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const rx = ((e.clientX - rect.left) / rect.width) * vbW;
                  const ry = ((e.clientY - rect.top) / rect.height) * vbH;
                  const sx = panel.xRange[0] + ((rx - margin.left) / plotW) * (panel.xRange[1] - panel.xRange[0]);
                  const sy = panel.yRange[1] - ((ry - margin.top) / plotH) * (panel.yRange[1] - panel.yRange[0]);
                  if (sx >= panel.xRange[0] && sx <= panel.xRange[1] && sy >= panel.yRange[0] && sy <= panel.yRange[1]) {
                    setProbe({ x: sx, y: sy });
                  }
                },
              }
        }
      >
        {cells.map((c, idx) => (
          <rect key={idx} x={c.rx} y={c.ry} width={c.rw} height={c.rh} fill={c.fill} />
        ))}
        {/* Axes lines inside s-plane */}
        <line x1={toPx(0, panel.yRange[0])[0]} y1={margin.top} x2={toPx(0, panel.yRange[1])[0]} y2={margin.top + plotH} stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 3" />
        <line x1={margin.left} y1={toPx(panel.xRange[0], 0)[1]} x2={margin.left + plotW} y2={toPx(panel.xRange[1], 0)[1]} stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 3" />
        <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.6" />
        {[-3, -2, -1, 0, 1].map((xt) => {
          const [gx] = toPx(xt, 0);
          return <text key={xt} x={gx} y={margin.top + plotH + 18} textAnchor="middle" fontSize="12" fill={pal.inkMuted}>{xt}</text>;
        })}
        {[-2, -1, 0, 1, 2].map((yt) => {
          const [, gy] = toPx(0, yt);
          return <text key={yt} x={margin.left - 8} y={gy + 4} textAnchor="end" fontSize="12" fill={pal.inkMuted}>{yt}</text>;
        })}
        {/* Pole crosses */}
        {[
          [p0x, p0y],
          [p2x, p2y],
        ].map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="9" fill="rgba(255,255,255,0.85)" />
            <line x1={cx! - 5} y1={cy! - 5} x2={cx! + 5} y2={cy! + 5} stroke="#b91c1c" strokeWidth="2.8" />
            <line x1={cx! + 5} y1={cy! - 5} x2={cx! - 5} y2={cy! + 5} stroke="#b91c1c" strokeWidth="2.8" />
          </g>
        ))}
        {!isPrint && (
          <circle cx={prx} cy={pry} r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
        )}
      </LiveDiagramCanvas>
      {!isPrint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.ink }}>
          <span>在 s 平面移动探针读取幅值与相角</span>
          <span className="font-mono font-semibold">
            s = {probeRe.toFixed(2)} {probeIm >= 0 ? '+' : '-'} j{Math.abs(probeIm).toFixed(2)} | |G(s)| = {magVal.toFixed(2)} ({Math.log10(magVal).toFixed(2)} dex) | ∠G = {angDeg.toFixed(1)}°
          </span>
        </div>
      )}
    </div>
  );
}

export function extractCurvePoints(
  curve: WasmPlotCurveSpec,
  panelKind: WasmPlotPanelSpec['kind'],
  results: Record<string, ControlAnalysisResult>,
): Array<{ x: number; y: number }> {
  const effectiveKind = curve.seriesKind ?? (panelKind === 'pole-zero' ? 'poles' : panelKind);

  if (effectiveKind === 'pm-sweep' && curve.sweepRequests) {
    return curve.sweepRequests
      .map((item) => {
        const res = results[item.requestKey];
        const pm = res?.metrics?.phaseMarginDeg;
        if (typeof pm !== 'number' || !Number.isFinite(pm)) return null;
        return { x: item.gain, y: pm };
      })
      .filter((pt): pt is { x: number; y: number } => Boolean(pt));
  }

  const res = results[curve.requestKey];
  if (!res) return [];

  if (effectiveKind === 'step') {
    return (res.stepResponse?.points ?? []).filter(
      (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
    );
  }
  if (effectiveKind === 'bode-mag') {
    return (res.magnitude?.points ?? []).filter(
      (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
    );
  }
  if (effectiveKind === 'bode-phase') {
    return (res.phase?.points ?? []).filter(
      (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
    );
  }
  if (effectiveKind === 'nyquist') {
    const rawPts = res.nyquist?.positivePoints ?? res.nyquist?.points ?? [];
    return rawPts
      .filter((p) => Number.isFinite(p.re) && Number.isFinite(p.im))
      .map((p) => ({ x: p.re, y: p.im }));
  }
  if (effectiveKind === 'poles') {
    const rawPoles =
      curve.request.feedbackMode === 'open_loop'
        ? (res.rootLocus?.openLoopPoles ?? res.rootLocus?.currentPoles ?? [])
        : (res.rootLocus?.currentPoles ?? []);
    return rawPoles
      .filter((p) => Number.isFinite(p.re) && Number.isFinite(p.im))
      .map((p) => ({ x: p.re, y: p.im }));
  }
  return [];
}

function WasmPlotPanelCard({
  panel,
  results,
  hiddenCurves,
  theme,
}: {
  panel: WasmPlotPanelSpec;
  results: Record<string, ControlAnalysisResult>;
  hiddenCurves: Set<string>;
  theme: DiagramThemeMode;
}) {
  const pal = getSurfacePalette(theme);
  const vbW = 540;
  const vbH = 344;
  const margin = { left: 58, right: 20, top: 34, bottom: 42 };
  const plotW = vbW - margin.left - margin.right;
  const plotH = vbH - margin.top - margin.bottom;

  const mapX = (x: number) => {
    if (panel.xLog) {
      const lx = Math.log10(Math.max(1e-3, x));
      const lMin = Math.log10(Math.max(1e-3, panel.xRange[0]));
      const lMax = Math.log10(Math.max(1e-3, panel.xRange[1]));
      return mapCoord(lx, lMin, lMax, margin.left, margin.left + plotW);
    }
    return mapCoord(x, panel.xRange[0], panel.xRange[1], margin.left, margin.left + plotW);
  };
  const mapY = (y: number) => mapCoord(y, panel.yRange[0], panel.yRange[1], margin.top + plotH, margin.top);
  const toPx = (x: number, y: number): [number, number] => [mapX(x), mapY(y)];

  const xTicks = useMemo(() => {
    if (panel.xLog) {
      const startExp = Math.ceil(Math.log10(panel.xRange[0]));
      const endExp = Math.floor(Math.log10(panel.xRange[1]));
      const list: number[] = [];
      for (let e = startExp; e <= endExp; e++) list.push(10 ** e);
      return list;
    }
    const step = (panel.xRange[1] - panel.xRange[0]) / 4;
    const decimals = step > 0 && step < 0.05 ? 4 : step < 0.2 ? 3 : 2;
    return [0, 1, 2, 3, 4].map((i) => Number((panel.xRange[0] + i * step).toFixed(decimals)));
  }, [panel.xLog, panel.xRange]);

  const yTicks = useMemo(() => {
    const step = (panel.yRange[1] - panel.yRange[0]) / 4;
    const decimals = step > 0 && step < 0.05 ? 4 : step < 0.2 ? 3 : 2;
    return [0, 1, 2, 3, 4].map((i) => Number((panel.yRange[0] + i * step).toFixed(decimals)));
  }, [panel.yRange]);

  const anchors: DiagramMathAnchor[] = [
    { id: `${panel.id}-y`, x: margin.left + 4, y: 13, latex: panel.yLabel, align: 'left', fontSize: 'xs' },
    { id: `${panel.id}-x`, x: margin.left + plotW, y: margin.top + plotH + 30, latex: panel.xLabel, align: 'right', fontSize: 'xs' },
    ...(panel.annotations ?? []).map((ann, idx) => {
      const [ax, ay] = toPx(ann.x, ann.y);
      return {
        id: `${panel.id}-ann-${idx}`,
        x: ax,
        y: ay,
        text: ann.text,
        latex: ann.latex,
        tone: ann.tone ?? 'accent',
        fontSize: 'xs' as const,
        pill: true,
      };
    }),
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <span className="text-xs font-bold" style={{ color: pal.inkStrong }}>{panel.title}</span>
        {panel.subtitle && <span className="text-[11px]" style={{ color: pal.inkMuted }}>{panel.subtitle}</span>}
      </div>
      <LiveDiagramCanvas viewBox={[vbW, vbH]} theme={theme} anchors={anchors} ariaLabel={panel.title}>
        <defs>
          <clipPath id={`clip-${panel.id}`}>
            <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {xTicks.map((xt, idx) => {
          const gx = mapX(xt);
          return (
            <g key={`xt-${idx}-${xt}`}>
              <line x1={gx} y1={margin.top} x2={gx} y2={margin.top + plotH} stroke={pal.gridLine} strokeWidth="1" />
              <text x={gx} y={margin.top + plotH + 16} textAnchor="middle" fontSize="11" fill={pal.inkMuted}>
                {xt}
              </text>
            </g>
          );
        })}
        {yTicks.map((yt, idx) => {
          const gy = mapY(yt);
          return (
            <g key={`yt-${idx}-${yt}`}>
              <line x1={margin.left} y1={gy} x2={margin.left + plotW} y2={gy} stroke={pal.gridLine} strokeWidth="1" />
              <text x={margin.left - 8} y={gy + 4} textAnchor="end" fontSize="11" fill={pal.inkMuted}>
                {yt}
              </text>
            </g>
          );
        })}

        {/* Reference stability baselines */}
        {panel.kind === 'step' && (
          <line x1={margin.left} y1={mapY(1)} x2={margin.left + plotW} y2={mapY(1)} stroke={pal.borderStrong} strokeWidth="1.2" strokeDasharray="5 4" />
        )}
        {panel.kind === 'bode-mag' && (
          <line x1={margin.left} y1={mapY(0)} x2={margin.left + plotW} y2={mapY(0)} stroke={getToneColors('amber', theme).fg} strokeWidth="1.3" strokeDasharray="5 4" />
        )}
        {panel.kind === 'bode-phase' && (
          <line x1={margin.left} y1={mapY(-180)} x2={margin.left + plotW} y2={mapY(-180)} stroke={getToneColors('unstable', theme).fg} strokeWidth="1.3" strokeDasharray="5 4" />
        )}
        {panel.kind === 'pole-zero' && (
          <>
            <line x1={mapX(0)} y1={margin.top} x2={mapX(0)} y2={margin.top + plotH} stroke={getToneColors('unstable', theme).fg} strokeWidth="1.4" strokeDasharray="4 3" />
            <line x1={margin.left} y1={mapY(0)} x2={margin.left + plotW} y2={mapY(0)} stroke={pal.borderStrong} strokeWidth="1" />
          </>
        )}
        {panel.kind === 'nyquist' && (
          <>
            <line x1={margin.left} y1={mapY(0)} x2={margin.left + plotW} y2={mapY(0)} stroke={pal.borderStrong} strokeWidth="1" />
            <line x1={mapX(0)} y1={margin.top} x2={mapX(0)} y2={margin.top + plotH} stroke={pal.borderStrong} strokeWidth="1" />
          </>
        )}
        {panel.kind === 'root-locus' && (
          <>
            {panel.xRange[1] > 0 && (
              <rect
                x={Math.max(margin.left, mapX(0))}
                y={margin.top}
                width={Math.max(0, margin.left + plotW - Math.max(margin.left, mapX(0)))}
                height={plotH}
                fill={getToneColors('unstable', theme).soft}
                opacity="0.45"
              />
            )}
            <line x1={margin.left} y1={mapY(0)} x2={margin.left + plotW} y2={mapY(0)} stroke={pal.borderStrong} strokeWidth="1" />
            {panel.xRange[0] <= 0 && panel.xRange[1] >= 0 && (
              <line x1={mapX(0)} y1={margin.top} x2={mapX(0)} y2={margin.top + plotH} stroke={getToneColors('unstable', theme).fg} strokeWidth="1.4" strokeDasharray="4 3" />
            )}
          </>
        )}
        {panel.kind === 'pm-sweep' && (
          <line x1={margin.left} y1={mapY(0)} x2={margin.left + plotW} y2={mapY(0)} stroke={getToneColors('unstable', theme).fg} strokeWidth="1.4" strokeDasharray="5 4" />
        )}

        <g clipPath={`url(#clip-${panel.id})`}>
          {panel.kind === 'nyquist' && (
            <>
              <ellipse
                cx={mapX(0)}
                cy={mapY(0)}
                rx={Math.abs(mapX(1) - mapX(0))}
                ry={Math.abs(mapY(0) - mapY(1))}
                fill="none"
                stroke={getToneColors('amber', theme).fg}
                strokeWidth="1.2"
                strokeDasharray="5 4"
                opacity="0.85"
              />
              <circle cx={mapX(-1)} cy={mapY(0)} r="5" fill="none" stroke={getToneColors('unstable', theme).fg} strokeWidth="2.2" />
              <circle cx={mapX(-1)} cy={mapY(0)} r="2" fill={getToneColors('unstable', theme).fg} />
            </>
          )}
          {panel.curves.map((curve) => {
            if (hiddenCurves.has(curve.id)) return null;
            const c = getToneColors(curve.tone, theme);
            if (curve.seriesKind === 'root-locus' || panel.kind === 'root-locus') {
              const res = results[curve.requestKey];
              const branches = res?.rootLocus?.branches ?? [];
              const olPoles = res?.rootLocus?.openLoopPoles ?? [];
              const olZeros = res?.rootLocus?.openLoopZeros ?? [];
              const clPoles = res?.rootLocus?.currentPoles ?? [];
              return (
                <g key={curve.id}>
                  {branches.map((branch, bi) => (
                    <path
                      key={`b-${bi}`}
                      d={pointsToPath(
                        branch
                          .filter((p) => Number.isFinite(p.re) && Number.isFinite(p.im))
                          .map((p) => ({ x: p.re, y: p.im })),
                        toPx,
                      )}
                      fill="none"
                      stroke={c.fg}
                      strokeWidth="2.5"
                      strokeDasharray={curve.dashed ? '6 4' : undefined}
                    />
                  ))}
                  {olPoles.map((p, idx) => {
                    const [cx, cy] = toPx(p.re, p.im);
                    return (
                      <g key={`olp-${idx}`}>
                        <line x1={cx - 4.5} y1={cy - 4.5} x2={cx + 4.5} y2={cy + 4.5} stroke={pal.inkStrong} strokeWidth="2.2" />
                        <line x1={cx + 4.5} y1={cy - 4.5} x2={cx - 4.5} y2={cy + 4.5} stroke={pal.inkStrong} strokeWidth="2.2" />
                      </g>
                    );
                  })}
                  {olZeros.map((z, idx) => {
                    const [cx, cy] = toPx(z.re, z.im);
                    return <circle key={`olz-${idx}`} cx={cx} cy={cy} r="5" fill={pal.surface} stroke={getToneColors('stable', theme).fg} strokeWidth="2.2" />;
                  })}
                  {clPoles.map((p, idx) => {
                    const [cx, cy] = toPx(p.re, p.im);
                    return <circle key={`clp-${idx}`} cx={cx} cy={cy} r="4.2" fill={c.fg} stroke={pal.surface} strokeWidth="1.5" />;
                  })}
                </g>
              );
            }
            const pts = extractCurvePoints(curve, panel.kind, results);
            if (curve.seriesKind === 'poles' || panel.kind === 'pole-zero') {
              return (
                <g key={curve.id}>
                  {pts.map((pt, idx) => {
                    const [cx, cy] = toPx(pt.x, pt.y);
                    return (
                      <g key={idx}>
                        <line x1={cx - 5.5} y1={cy - 5.5} x2={cx + 5.5} y2={cy + 5.5} stroke={c.fg} strokeWidth="2.6" />
                        <line x1={cx + 5.5} y1={cy - 5.5} x2={cx - 5.5} y2={cy + 5.5} stroke={c.fg} strokeWidth="2.6" />
                      </g>
                    );
                  })}
                </g>
              );
            }
            if (curve.seriesKind === 'nyquist' || panel.kind === 'nyquist') {
              const mirrorPts = pts.map((p) => ({ x: p.x, y: -p.y }));
              return (
                <g key={curve.id}>
                  <path
                    d={pointsToPath(mirrorPts, toPx)}
                    fill="none"
                    stroke={c.fg}
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    opacity="0.45"
                  />
                  <path
                    d={pointsToPath(pts, toPx)}
                    fill="none"
                    stroke={c.fg}
                    strokeWidth="2.6"
                    strokeDasharray={curve.dashed ? '6 4' : undefined}
                  />
                </g>
              );
            }
            return (
              <path
                key={curve.id}
                d={pointsToPath(pts, toPx)}
                fill="none"
                stroke={c.fg}
                strokeWidth="2.6"
                strokeDasharray={curve.dashed ? '6 4' : undefined}
              />
            );
          })}
        </g>

        <rect x={margin.left} y={margin.top} width={plotW} height={plotH} fill="none" stroke={pal.borderStrong} strokeWidth="1.4" />
      </LiveDiagramCanvas>
    </div>
  );
}

export function LiveControlPlot({
  spec,
  theme = 'auto',
  precomputedResults,
}: {
  spec: LivePlotSpec;
  theme?: DiagramThemeMode;
  precomputedResults?: PrecomputedWasmResults;
}) {
  const pal = getSurfacePalette(theme);
  const isPrint = theme === 'print';
  const [results, setResults] = useState<PrecomputedWasmResults>(() => precomputedResults ?? {});
  const [hiddenCurves, setHiddenCurves] = useState<Set<string>>(() => new Set());

  const uniqueRequests = useMemo(() => {
    const map = new Map<string, WasmPlotCurveSpec['request']>();
    for (const p of spec.panels ?? []) {
      for (const c of p.curves) {
        map.set(c.requestKey, c.request);
        for (const s of c.sweepRequests ?? []) {
          map.set(s.requestKey, s.request);
        }
      }
    }
    return Array.from(map.entries());
  }, [spec.panels]);

  const allCurves = useMemo(() => {
    const seen = new Map<string, WasmPlotCurveSpec>();
    for (const p of spec.panels ?? []) {
      for (const c of p.curves) {
        if (!seen.has(c.id)) seen.set(c.id, c);
      }
    }
    return Array.from(seen.values());
  }, [spec.panels]);

  // 按请求集触发计算。读取最新命中项时，避免因结果写回而再次请求失败项。
  const hasResult = useEffectEvent((key: string) => Boolean(results[key]));
  useEffect(() => {
    if (isPrint || spec.engine !== 'wasm-control' || typeof window === 'undefined') return;
    let cancelled = false;
    const missing = uniqueRequests.filter(([key]) => !hasResult(key));
    if (missing.length === 0) return;

    void Promise.all(
      missing.map(async ([key, req]) => {
        try {
          const env = await computeAnalysisBrowser(req);
          return [key, env.result] as const;
        } catch {
          return null;
        }
      }),
    ).then((entries) => {
      if (cancelled) return;
      setResults((prev) => {
        const next = { ...prev };
        for (const item of entries) {
          if (item) next[item[0]] = item[1];
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [isPrint, spec.engine, uniqueRequests]);

  if (spec.engine === 'analytic' && spec.analyticPanel) {
    return (
      <div className="space-y-2.5" data-testid={`live-plot-${spec.id}`}>
        <AnalyticPlotView panel={spec.analyticPanel} theme={theme} />
        {spec.takeawayLatex && (
          <div className="rounded-lg border px-3 py-2 text-xs" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.inkStrong }}>
            <KatexFormula latex={spec.takeawayLatex} />
          </div>
        )}
      </div>
    );
  }

  const cols = spec.columns === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1';

  return (
    <div className="space-y-3" data-testid={`live-plot-${spec.id}`}>
      {allCurves.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {allCurves.map((c) => {
            const cTone = getToneColors(c.tone, theme);
            const isHidden = hiddenCurves.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={isPrint}
                onClick={() =>
                  setHiddenCurves((prev) => {
                    const next = new Set(prev);
                    if (next.has(c.id)) next.delete(c.id);
                    else next.add(c.id);
                    return next;
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition"
                style={{
                  borderColor: isHidden ? pal.border : cTone.border,
                  backgroundColor: isHidden ? pal.surface : cTone.soft,
                  color: isHidden ? pal.inkMuted : cTone.fg,
                  opacity: isHidden ? 0.55 : 1,
                }}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cTone.fg }} />
                {c.label}
              </button>
            );
          })}
        </div>
      )}

      <div className={`grid gap-3 ${cols}`}>
        {(spec.panels ?? []).map((panel) => (
          <WasmPlotPanelCard
            key={panel.id}
            panel={panel}
            results={results}
            hiddenCurves={hiddenCurves}
            theme={theme}
          />
        ))}
      </div>

      {spec.takeawayLatex && (
        <div className="rounded-lg border px-3 py-2 text-xs sm:text-sm" style={{ backgroundColor: pal.surfaceElevated, borderColor: pal.border, color: pal.inkStrong }}>
          <KatexFormula latex={spec.takeawayLatex} />
        </div>
      )}
    </div>
  );
}
