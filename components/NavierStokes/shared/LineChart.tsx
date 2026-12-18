'use client';

import React, { useId } from 'react';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough, superscript, tickText } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

export interface Series {
  points: readonly (readonly [number, number])[];
  color: string;
  dashed?: boolean;
  width?: number;
  /** Draw dots at the points instead of (or as well as) a line. */
  dots?: boolean;
  line?: boolean;
  label?: string;
}

export interface Marker {
  x: number;
  color: string;
  label?: string;
}

/**
 * A line chart drawn in pixels at its container's width (text stays legible on phones), with
 * optional log scales. Non-finite and (on a log axis) non-positive points are skipped, breaking the
 * line. A legend is drawn from the series labels.
 */
export function LineChart({
  series,
  xLabel,
  yLabel,
  logX = false,
  logY = false,
  xDomain,
  yDomain,
  height = (w: number) => Math.min(280, Math.max(200, w * 0.5)),
  label,
  markers = [],
  formatX,
  formatY,
}: {
  series: readonly Series[];
  xLabel?: string;
  yLabel?: string;
  logX?: boolean;
  logY?: boolean;
  xDomain?: [number, number];
  yDomain?: [number, number];
  height?: number | ((w: number) => number);
  label: string;
  markers?: readonly Marker[];
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
}) {
  const clipId = useId();
  const tx = (v: number) => (logX ? (v > 0 ? Math.log10(v) : NaN) : v);
  const ty = (v: number) => (logY ? (v > 0 ? Math.log10(v) : NaN) : v);
  const xs: number[] = [];
  const ys: number[] = [];
  for (const s of series)
    for (const [x, y] of s.points) {
      const a = tx(x);
      const b = ty(y);
      if (Number.isFinite(a) && Number.isFinite(b)) {
        xs.push(a);
        ys.push(b);
      }
    }
  const range = (vals: number[], fallback: [number, number]): [number, number] => {
    if (!vals.length) return fallback;
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of vals) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    if (hi - lo < 1e-12) return [lo - 1, hi + 1];
    return [lo, hi];
  };
  const [x0, x1] = xDomain ? [tx(xDomain[0]), tx(xDomain[1])] : range(xs, [0, 1]);
  let [y0, y1] = yDomain ? [ty(yDomain[0]), ty(yDomain[1])] : range(ys, [0, 1]);
  if (!yDomain && !logY) {
    const pad = (y1 - y0) * 0.06;
    y0 = y0 >= 0 && y0 - pad < 0 ? 0 : y0 - pad;
    y1 += pad;
  }
  const logTicks = (lo: number, hi: number, count: number) => {
    const a = Math.ceil(lo);
    const b = Math.floor(hi);
    const step = Math.max(1, Math.ceil((b - a + 1) / count));
    const out: number[] = [];
    for (let k = a; k <= b; k += step) out.push(k);
    // Less than a decade or so: ordinary round numbers in between, labelled in full.
    return out.length >= 2 ? out : niceTicks(lo, hi, 3);
  };
  const logText = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? `10${superscript(Math.round(v))}` : fmt(10 ** v, 2));
  const fx = formatX ?? (logX ? logText : tickText);
  const fy = formatY ?? (logY ? logText : tickText);
  const legend = series.filter((s) => s.label);

  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const legendRows = legend.length ? Math.ceil(legend.length / (w < 420 ? 2 : 3)) : 0;
        const b = { left: 52, right: w - 12, top: 12 + legendRows * 16, bottom: h - 36 };
        const X = linear(x0, x1, b.left, b.right);
        const Y = linear(y0, y1, b.bottom, b.top);
        const perRow = w < 420 ? 2 : 3;
        return (
          <>
            <defs>
              <clipPath id={clipId}>
                <rect x={b.left} y={b.top - 2} width={b.right - b.left} height={b.bottom - b.top + 4} />
              </clipPath>
            </defs>
            <Axes
              box={b}
              x={X}
              y={Y}
              xTicks={logX ? logTicks(x0, x1, w < 420 ? 4 : 7) : niceTicks(x0, x1, w < 420 ? 4 : 6)}
              yTicks={logY ? logTicks(y0, y1, 5) : niceTicks(y0, y1, 4)}
              xLabel={xLabel}
              formatX={fx}
              formatY={fy}
            />
            {yLabel && (
              <text x={b.left + 4} y={b.top + 12} fontSize={FONT.label} fill={INK.text}>
                {yLabel}
              </text>
            )}
            <g clipPath={`url(#${clipId})`}>
              {markers.map((m, i) => {
                const mx = X(tx(m.x));
                if (!Number.isFinite(mx)) return null;
                return (
                  <g key={`m${i}`}>
                    <line x1={mx} x2={mx} y1={b.top} y2={b.bottom} stroke={m.color} strokeDasharray="4 4" strokeWidth={1.4} />
                    {m.label && (
                      <text x={mx > (b.left + b.right) / 2 ? mx - 4 : mx + 4} textAnchor={mx > (b.left + b.right) / 2 ? 'end' : 'start'} y={b.bottom - 6} fontSize={FONT.tick} fill={m.color}>
                        {m.label}
                      </text>
                    )}
                  </g>
                );
              })}
              {series.map((s, i) => {
                const pts = s.points.map(([x, y]) => [X(tx(x)), Y(ty(y))] as const);
                return (
                  <g key={i}>
                    {s.line !== false && (
                      <path d={pathThrough(pts)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dashed ? '6 4' : undefined} />
                    )}
                    {s.dots &&
                      pts.map(([px, py], j) =>
                        Number.isFinite(px) && Number.isFinite(py) ? <circle key={j} cx={px} cy={py} r={3} fill={s.color} /> : null,
                      )}
                  </g>
                );
              })}
            </g>
            {legend.map((s, i) => {
              const col = i % perRow;
              const row = Math.floor(i / perRow);
              const lx = b.left + col * ((b.right - b.left) / perRow);
              const ly = 10 + row * 16;
              return (
                <g key={`l${i}`}>
                  <line x1={lx} x2={lx + 16} y1={ly - 4} y2={ly - 4} stroke={s.color} strokeWidth={2.5} strokeDasharray={s.dashed ? '4 3' : undefined} />
                  <text x={lx + 20} y={ly} fontSize={FONT.tick} fill={INK.text}>
                    {s.label}
                  </text>
                </g>
              );
            })}
          </>
        );
      }}
    </PixelSvg>
  );
}

/** Format a number for a readout: plain for moderate sizes, scientific (× 10ⁿ) otherwise. */
export function fmt(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? '—' : v > 0 ? '∞' : '−∞';
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1e5 || a < 1e-3) {
    const [m, e] = v.toExponential(digits - 1).split('e');
    return `${trimZeros(m).replace('-', '−')} × 10${superscript(Number(e))}`;
  }
  if (a >= 10 ** digits) return Math.round(v).toLocaleString('en-US');
  return trimZeros(v.toPrecision(digits)).replace('-', '−');
}

function trimZeros(s: string): string {
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}
