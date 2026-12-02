'use client';

import { useMemo, useState } from 'react';

export interface WorkbenchCurvePoint {
  x: number;
  y: number;
}

export interface WorkbenchCurveSeries {
  id: string;
  label: string;
  points: WorkbenchCurvePoint[];
  strokeClass?: string;
  strokeColor?: string;
  dashed?: boolean;
}

export interface WorkbenchReferenceLine {
  y: number;
  label: string;
  tone?: 'neutral' | 'warning';
}

interface WorkbenchCurveChartProps {
  title: string;
  subtitle?: string;
  xLabel: string;
  yLabel: string;
  series: WorkbenchCurveSeries[];
  referenceLines?: WorkbenchReferenceLine[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  height?: number;
}

const SVG_WIDTH = 640;
const PADDING = { top: 18, right: 20, bottom: 32, left: 48 };

function sanitizePoints(points: WorkbenchCurvePoint[]): WorkbenchCurvePoint[] {
  return points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
}

function buildSvgPath(
  points: WorkbenchCurvePoint[],
  mapX: (x: number) => number,
  mapY: (y: number) => number,
): string {
  if (points.length === 0) return '';
  return points
    .map((point, index) => {
      const cmd = index === 0 ? 'M' : 'L';
      return `${cmd}${mapX(point.x).toFixed(2)},${mapY(point.y).toFixed(2)}`;
    })
    .join(' ');
}

function formatTick(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) >= 100) return value.toFixed(0);
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

export function WorkbenchCurveChart({
  title,
  subtitle,
  xLabel,
  yLabel,
  series,
  referenceLines = [],
  loading = false,
  error = null,
  emptyMessage = '调整参数或运行分析后显示曲线',
  height = 228,
}: WorkbenchCurveChartProps) {
  const [hoverXRatio, setHoverXRatio] = useState<number | null>(null);

  const normalizedSeries = useMemo(
    () =>
      series.map((item) => ({
        ...item,
        points: sanitizePoints(item.points),
      })),
    [series],
  );

  const allPoints = useMemo(
    () => normalizedSeries.flatMap((item) => item.points),
    [normalizedSeries],
  );

  const bounds = useMemo(() => {
    const refValues = referenceLines
      .map((line) => line.y)
      .filter((val) => Number.isFinite(val));
    const xs = allPoints.map((point) => point.x);
    const ys = [...allPoints.map((point) => point.y), ...refValues];

    const rawMinX = xs.length ? Math.min(...xs) : 0;
    const rawMaxX = xs.length ? Math.max(...xs) : 1;
    const minX = rawMinX;
    const maxX = rawMaxX > rawMinX ? rawMaxX : rawMinX + 1;

    const rawMinY = ys.length ? Math.min(...ys) : 0;
    const rawMaxY = ys.length ? Math.max(...ys) : 1;
    const spanY = rawMaxY - rawMinY;
    const padY = spanY < 1e-6 ? 0.5 : spanY * 0.12;

    return {
      minX,
      maxX,
      minY: rawMinY - padY,
      maxY: rawMaxY + padY,
    };
  }, [allPoints, referenceLines]);

  const plotWidth = SVG_WIDTH - PADDING.left - PADDING.right;
  const plotHeight = height - PADDING.top - PADDING.bottom;

  const mapX = (x: number) =>
    PADDING.left + ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * plotWidth;
  const mapY = (y: number) =>
    PADDING.top + (1 - (y - bounds.minY) / (bounds.maxY - bounds.minY)) * plotHeight;

  const readout = useMemo(() => {
    if (hoverXRatio === null || allPoints.length === 0) return null;
    const targetX = bounds.minX + hoverXRatio * (bounds.maxX - bounds.minX);
    const values = normalizedSeries
      .filter((item) => item.points.length > 0)
      .map((item) => {
        let closest = item.points[0];
        let bestDist = Math.abs(closest.x - targetX);
        for (let i = 1; i < item.points.length; i += 1) {
          const dist = Math.abs(item.points[i].x - targetX);
          if (dist < bestDist) {
            bestDist = dist;
            closest = item.points[i];
          }
        }
        return {
          id: item.id,
          label: item.label,
          x: closest.x,
          y: closest.y,
        };
      });
    return { targetX, values };
  }, [allPoints.length, bounds.maxX, bounds.minX, hoverXRatio, normalizedSeries]);

  const hasData = normalizedSeries.some((item) => item.points.length >= 2);
  const yTicks = [bounds.maxY, (bounds.maxY + bounds.minY) / 2, bounds.minY];
  const xTicks = [bounds.minX, (bounds.minX + bounds.maxX) / 2, bounds.maxX];

  return (
    <section className="surface-card rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          {subtitle ? <p className="mt-0.5 text-xs text-subtle">{subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-subtle">
          {normalizedSeries.map((item, idx) => (
            <span key={item.id} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-0.5 w-4 rounded-full"
                style={{
                  backgroundColor: item.strokeColor ?? (idx === 0 ? 'hsl(var(--primary))' : '#f59e0b'),
                  borderTopStyle: item.dashed ? 'dashed' : 'solid',
                }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-3 min-h-[220px] rounded-md border border-border/70 bg-background/70 p-2">
        {loading ? (
          <div className="flex h-[204px] items-center justify-center text-xs text-subtle">
            正在计算实时控制引擎响应…
          </div>
        ) : error ? (
          <div className="flex h-[204px] items-center justify-center px-4 text-center text-xs text-destructive" role="status">
            {error}
          </div>
        ) : !hasData ? (
          <div className="flex h-[204px] items-center justify-center px-4 text-center text-xs text-subtle">
            {emptyMessage}
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${height}`}
              className="h-auto w-full select-none outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded"
              role="img"
              tabIndex={0}
              aria-label={`${title}（支持悬停与方向键查看读数）`}
              onMouseMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                if (rect.width <= 0) return;
                const localX = ((event.clientX - rect.left) / rect.width) * SVG_WIDTH;
                const ratio = Math.min(1, Math.max(0, (localX - PADDING.left) / plotWidth));
                setHoverXRatio(ratio);
              }}
              onMouseLeave={() => setHoverXRatio(null)}
              onFocus={() => setHoverXRatio((current) => current ?? 0.5)}
              onBlur={() => setHoverXRatio(null)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  setHoverXRatio((current) => Math.max(0, (current ?? 0.5) - 0.05));
                } else if (event.key === 'ArrowRight') {
                  event.preventDefault();
                  setHoverXRatio((current) => Math.min(1, (current ?? 0.5) + 0.05));
                } else if (event.key === 'Home') {
                  event.preventDefault();
                  setHoverXRatio(0);
                } else if (event.key === 'End') {
                  event.preventDefault();
                  setHoverXRatio(1);
                } else if (event.key === 'Escape') {
                  setHoverXRatio(null);
                }
              }}
            >
              {/* Grid lines */}
              {yTicks.map((tick, index) => {
                const yPos = mapY(tick);
                return (
                  <g key={`y-${index}`}>
                    <line
                      x1={PADDING.left}
                      y1={yPos}
                      x2={SVG_WIDTH - PADDING.right}
                      y2={yPos}
                      stroke="currentColor"
                      className="text-border/70"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={PADDING.left - 6}
                      y={yPos + 4}
                      textAnchor="end"
                      className="fill-current text-[10px] text-subtle"
                    >
                      {formatTick(tick)}
                    </text>
                  </g>
                );
              })}

              {xTicks.map((tick, index) => {
                const xPos = mapX(tick);
                return (
                  <g key={`x-${index}`}>
                    <line
                      x1={xPos}
                      y1={PADDING.top}
                      x2={xPos}
                      y2={height - PADDING.bottom}
                      stroke="currentColor"
                      className="text-border/40"
                    />
                    <text
                      x={xPos}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-current text-[10px] text-subtle"
                    >
                      {formatTick(tick)}
                    </text>
                  </g>
                );
              })}

              {/* Reference lines */}
              {referenceLines.map((line, idx) => {
                const yPos = mapY(line.y);
                return (
                  <g key={`ref-${idx}`}>
                    <line
                      x1={PADDING.left}
                      y1={yPos}
                      x2={SVG_WIDTH - PADDING.right}
                      y2={yPos}
                      stroke={line.tone === 'warning' ? '#f59e0b' : '#94a3b8'}
                      strokeWidth={1.2}
                      strokeDasharray="4 4"
                    />
                    <text
                      x={SVG_WIDTH - PADDING.right - 4}
                      y={yPos - 4}
                      textAnchor="end"
                      fill={line.tone === 'warning' ? '#f59e0b' : '#94a3b8'}
                      className="text-[10px]"
                    >
                      {line.label}
                    </text>
                  </g>
                );
              })}

              {/* Series paths */}
              {normalizedSeries.map((item, idx) => {
                if (item.points.length < 2) return null;
                const d = buildSvgPath(item.points, mapX, mapY);
                return (
                  <path
                    key={item.id}
                    d={d}
                    fill="none"
                    stroke={item.strokeColor ?? (idx === 0 ? 'hsl(var(--primary))' : '#f59e0b')}
                    strokeWidth={item.dashed ? 1.8 : 2.2}
                    strokeDasharray={item.dashed ? '6 4' : undefined}
                    className={item.strokeClass}
                  />
                );
              })}

              {/* Hover crosshair */}
              {readout ? (
                <line
                  x1={mapX(readout.targetX)}
                  y1={PADDING.top}
                  x2={mapX(readout.targetX)}
                  y2={height - PADDING.bottom}
                  stroke="currentColor"
                  className="text-primary/60"
                  strokeDasharray="2 2"
                />
              ) : null}

              <text
                x={PADDING.left}
                y={12}
                className="fill-current text-[10px] text-subtle"
              >
                {yLabel}
              </text>
              <text
                x={SVG_WIDTH - PADDING.right}
                y={height - 10}
                textAnchor="end"
                className="fill-current text-[10px] text-subtle"
              >
                {xLabel}
              </text>
            </svg>

            {readout ? (
              <div className="mt-1 flex flex-wrap items-center gap-3 rounded border border-border/60 bg-card/90 px-2.5 py-1 text-[11px] text-foreground">
                <span className="font-mono text-subtle">t = {formatTick(readout.targetX)}</span>
                {readout.values.map((entry) => (
                  <span key={entry.id} className="font-mono">
                    {entry.label}: {formatTick(entry.y)}
                  </span>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
