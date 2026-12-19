'use client';

import React, { useId, useState } from 'react';
import { FONT, niceTicks, pathThrough, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { FIN } from './palette';

/**
 * The module's chart: an SVG drawn in real pixels so its text stays legible on a phone, with the
 * legend and the hover readout set as text under the drawing, where they can wrap. One finger
 * still scrolls the page; a sideways drag moves the readout or the picked value.
 */

export interface PlotLine {
  pts: readonly (readonly [number, number])[];
  color: string;
  /** Legend text; lines without one are left out of the legend and the readout. */
  label?: string;
  dash?: boolean;
  width?: number;
  opacity?: number;
}

interface PlotArea {
  pts: readonly (readonly [number, number])[];
  /** Lower edge, matching pts by index; the bottom of the chart (or zero) by default. */
  base?: readonly (readonly [number, number])[];
  color: string;
}

interface PlotPoint {
  x: number;
  y: number;
  color: string;
  r?: number;
  label?: string;
  /** Put the label under the point, where another label sits above. */
  below?: boolean;
  hollow?: boolean;
}

interface PlotBar {
  /** Left and right edges. */
  x0: number;
  x1: number;
  y0?: number;
  y1: number;
  color: string;
}

interface Rule {
  at: number;
  color: string;
  label?: string;
}

interface Frame {
  sx: (x: number) => number;
  sy: (y: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
}

export interface PlotProps {
  label: string;
  x: readonly [number, number];
  y: readonly [number, number];
  height?: number;
  xLabel?: string;
  yLabel?: string;
  fx?: (v: number) => string;
  fy?: (v: number) => string;
  /** Readout formats, when they should be finer than the ticks. */
  readX?: (v: number) => string;
  readY?: (v: number) => string;
  logX?: boolean;
  logY?: boolean;
  xTicks?: readonly number[];
  yTicks?: readonly number[];
  lines?: readonly PlotLine[];
  areas?: readonly PlotArea[];
  bars?: readonly PlotBar[];
  points?: readonly PlotPoint[];
  hRules?: readonly Rule[];
  vRules?: readonly Rule[];
  /** Called with x when the reader clicks or drags along the chart. */
  onPick?: (x: number) => void;
  /** Show the values under the pointer. */
  readout?: boolean;
  legend?: boolean;
  left?: number;
  children?: (f: Frame) => React.ReactNode;
}

function logTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  const decades = Math.log10(hi / lo);
  const steps = decades > 3 ? [1] : decades > 1.2 ? [1, 2, 5] : [1, 1.5, 2, 3, 4, 5, 6, 8];
  const skip = Math.max(1, Math.ceil(decades / 8));
  for (let k = Math.floor(Math.log10(lo)); k <= Math.ceil(Math.log10(hi)); k++) {
    if (decades > 3 && k % skip !== 0) continue;
    for (const s of steps) {
      const v = s * 10 ** k;
      if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v);
    }
  }
  return out;
}

function valueAt(pts: readonly (readonly [number, number])[], x: number): number | null {
  if (!pts.length || x < pts[0][0] || x > pts[pts.length - 1][0]) return null;
  let lo = 0;
  let hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid][0] <= x) lo = mid;
    else hi = mid;
  }
  const [x0, y0] = pts[lo];
  const [x1, y1] = pts[hi];
  const v = x1 > x0 ? y0 + ((x - x0) / (x1 - x0)) * (y1 - y0) : y0;
  return Number.isFinite(v) ? v : null;
}

export function Plot({
  label, x, y, height = 280, xLabel, yLabel, fx = (v) => String(+v.toPrecision(6)), fy = (v) => String(+v.toPrecision(6)), readX, readY, logX, logY, xTicks, yTicks,
  lines = [], areas = [], bars = [], points = [], hRules = [], vRules = [], onPick, readout = true, legend = true, left = 50, children,
}: PlotProps) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const clip = useId();
  const width = Math.max(240, measured);
  const f = { left, right: width - 14, top: yLabel ? 26 : 12, bottom: height - (xLabel ? 40 : 24) };
  const tx = logX ? Math.log10 : (v: number) => v;
  const ty = logY ? Math.log10 : (v: number) => v;
  const x1 = x[1] > x[0] ? x[1] : x[0] + 1;
  const y1 = y[1] > y[0] ? y[1] : y[0] + 1;
  const sx = (v: number) => f.left + ((tx(v) - tx(x[0])) / (tx(x1) - tx(x[0]))) * (f.right - f.left);
  // Keep far-off-scale values drawable: the clip hides them.
  const sy = (v: number) => {
    const q = (ty(v) - ty(y[0])) / (ty(y1) - ty(y[0]));
    return f.bottom - Math.max(-3, Math.min(4, q)) * (f.bottom - f.top);
  };
  const wx = (px: number) => {
    const q = Math.max(0, Math.min(1, (px - f.left) / (f.right - f.left)));
    return logX ? 10 ** (tx(x[0]) + q * (tx(x1) - tx(x[0]))) : x[0] + q * (x1 - x[0]);
  };
  const xt = xTicks?.filter((v) => v >= x[0] && v <= x1) ?? (logX ? logTicks(x[0], x1) : niceTicks(x[0], x1, Math.max(3, Math.floor((f.right - f.left) / 75))));
  const yt = yTicks ?? (logY ? logTicks(y[0], y1) : niceTicks(y[0], y1, Math.max(3, Math.floor((f.bottom - f.top) / 45))));
  const path = (pts: readonly (readonly [number, number])[]) => pathThrough(pts.map(([a, b]) => [sx(a), logY && b <= 0 ? f.bottom + 5 : sy(b)] as const));
  const named = lines.filter((l) => l.label);
  const floor = logY ? f.bottom : sy(Math.max(y[0], Math.min(0, y1)));

  const pointer = (e: React.PointerEvent<SVGSVGElement>, down: boolean) => {
    const r = e.currentTarget.getBoundingClientRect();
    const v = wx(((e.clientX - r.left) / (r.width || width)) * width);
    if (!Number.isFinite(v)) return;
    if (readout) setHover(v);
    if (onPick && (down || e.buttons > 0)) onPick(v);
  };

  return (
    <div style={{ background: FIN.background }}>
      <div ref={ref}>
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={label}
          style={{ display: 'block', touchAction: 'pan-y pinch-zoom', cursor: onPick ? 'ew-resize' : undefined }}
          onPointerDown={(e) => pointer(e, true)}
          onPointerMove={(e) => pointer(e, false)}
          onPointerLeave={() => setHover(null)}
        >
          <clipPath id={clip}>
            <rect x={f.left} y={f.top - 2} width={f.right - f.left} height={f.bottom - f.top + 4} />
          </clipPath>
          <g fontSize={FONT.tick} fill={FIN.dim}>
            {yt.map((t) => (
              <g key={`y${t}`}>
                <line x1={f.left} x2={f.right} y1={sy(t)} y2={sy(t)} stroke={FIN.grid} />
                <text x={f.left - 5} y={sy(t) + 4} textAnchor="end">
                  {fy(t)}
                </text>
              </g>
            ))}
            {xt.map((t) => (
              <g key={`x${t}`}>
                <line x1={sx(t)} x2={sx(t)} y1={f.top} y2={f.bottom} stroke={FIN.grid} />
                <text x={sx(t)} y={f.bottom + 15} textAnchor={sx(t) > f.right - 12 ? 'end' : 'middle'}>
                  {fx(t)}
                </text>
              </g>
            ))}
            {!logY && y[0] < 0 && y1 > 0 && <line x1={f.left} x2={f.right} y1={sy(0)} y2={sy(0)} stroke={FIN.axis} />}
            <line x1={f.left} x2={f.right} y1={f.bottom} y2={f.bottom} stroke={FIN.axis} />
            <line x1={f.left} x2={f.left} y1={f.top} y2={f.bottom} stroke={FIN.axis} />
          </g>
          <g fontSize={FONT.label} fill={FIN.text}>
            {xLabel && (
              <text x={(f.left + f.right) / 2} y={height - 7} textAnchor="middle">
                {xLabel}
              </text>
            )}
            {yLabel && (
              <text x={6} y={15}>
                {yLabel}
              </text>
            )}
          </g>
          <g clipPath={`url(#${clip})`}>
            {areas.map((a, i) => {
              if (a.pts.length < 2) return null;
              const top = a.pts.map(([p, q]) => `${sx(p).toFixed(1)},${sy(q).toFixed(1)}`);
              const low = a.base
                ? [...a.base].reverse().map(([p, q]) => `${sx(p).toFixed(1)},${sy(q).toFixed(1)}`)
                : [`${sx(a.pts[a.pts.length - 1][0]).toFixed(1)},${floor}`, `${sx(a.pts[0][0]).toFixed(1)},${floor}`];
              return <path key={i} d={`M${top.join('L')}L${low.join('L')}Z`} fill={a.color} />;
            })}
            {bars.map((b, i) => {
              const a = sx(b.x0);
              const ya = b.y0 === undefined ? floor : sy(b.y0);
              const yb = logY && b.y1 <= 0 ? floor : sy(b.y1);
              return <rect key={i} x={a} y={Math.min(ya, yb)} width={Math.max(0.5, sx(b.x1) - a - (sx(b.x1) - a > 4 ? 1 : 0))} height={Math.abs(yb - ya)} fill={b.color} />;
            })}
            {hRules.map((r, i) => (
              <line key={i} x1={f.left} x2={f.right} y1={sy(r.at)} y2={sy(r.at)} stroke={r.color} strokeDasharray="5 4" />
            ))}
            {vRules.map((r, i) => (
              <line key={i} x1={sx(r.at)} x2={sx(r.at)} y1={f.top} y2={f.bottom} stroke={r.color} strokeDasharray="5 4" />
            ))}
            {lines.map((l, i) => (
              <path key={i} d={path(l.pts)} fill="none" stroke={l.color} strokeWidth={l.width ?? 2.2} strokeDasharray={l.dash ? '6 4' : undefined} strokeLinejoin="round" opacity={l.opacity} />
            ))}
          </g>
          {hRules.map((r, i) =>
            r.label && r.at >= y[0] && r.at <= y1 ? (
              <text key={i} x={f.right - 3} y={sy(r.at) - 4 < f.top + 8 ? sy(r.at) + 13 : sy(r.at) - 4} textAnchor="end" fontSize={FONT.tick} fill={r.color} style={HALO}>
                {r.label}
              </text>
            ) : null
          )}
          {vRules.map((r, i) => {
            if (!r.label || r.at < x[0] || r.at > x1) return null;
            // To the right of its line when there is room, so it stays clear of what the line marks off.
            const flip = sx(r.at) + 6 + r.label.length * 6.2 > f.right;
            return (
              <text key={i} x={sx(r.at) + (flip ? -4 : 4)} y={f.top + 10 + (i % 4) * 14} textAnchor={flip ? 'end' : 'start'} fontSize={FONT.tick} fill={r.color} style={HALO}>
                {r.label}
              </text>
            );
          })}
          {children?.({ sx, sy, ...f, width })}
          {points.map((p, i) => {
            if (!Number.isFinite(p.y) || !Number.isFinite(p.x)) return null;
            const px = sx(p.x);
            const py = Math.max(f.top, Math.min(f.bottom, sy(p.y)));
            const flip = px + 10 + (p.label?.length ?? 0) * 6.2 > f.right;
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={p.r ?? 5} fill={p.hollow ? FIN.background : p.color} stroke={p.hollow ? p.color : '#f8fafc'} strokeWidth={p.hollow ? 2 : 1} />
                {p.label && (
                  <text x={px + (flip ? -8 : 8)} y={p.below || py - 7 < f.top + 6 ? py + 16 : py - 7} textAnchor={flip ? 'end' : 'start'} fontSize={FONT.tick} fill={p.color} style={HALO}>
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
          {readout && hover !== null && hover >= x[0] && hover <= x1 && named.length > 0 && <line x1={sx(hover)} x2={sx(hover)} y1={f.top} y2={f.bottom} stroke={FIN.axis} strokeDasharray="2 3" />}
        </svg>
      </div>
      {legend && named.length > 0 && (
        <div className="flex min-h-7 flex-wrap items-center gap-x-4 gap-y-1 px-3 pb-2 text-xs" style={{ color: FIN.text }}>
          {readout && hover !== null && <span className="font-mono">{(readX ?? fx)(hover)}</span>}
          {named.map((l, i) => {
            const v = readout && hover !== null ? valueAt(l.pts, hover) : null;
            return (
              <span key={i} className="inline-flex items-center gap-1.5">
                <svg width="16" height="6" aria-hidden="true">
                  <line x1="0" x2="16" y1="3" y2="3" stroke={l.color} strokeWidth="3" strokeDasharray={l.dash ? '5 3' : undefined} />
                </svg>
                {l.label}
                {v !== null && <span className="font-mono" style={{ color: l.color }}>{(readY ?? fy)(v)}</span>}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A dark outline that keeps labels readable over lines. */
export const HALO: React.CSSProperties = { paintOrder: 'stroke', stroke: FIN.background, strokeWidth: 3, strokeLinejoin: 'round' };

/** Evenly spaced samples of a function, ends included. */
export function sample(f: (x: number) => number, lo: number, hi: number, n = 160): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = lo + ((hi - lo) * i) / n;
    return [x, f(x)] as [number, number];
  });
}

/** At most `n` points of a long path, keeping each stretch's lowest and highest so spikes survive. */
export function thin(pts: readonly (readonly [number, number])[], n = 500): [number, number][] {
  if (pts.length <= n) return pts.map(([a, b]) => [a, b]);
  const size = Math.ceil((2 * pts.length) / n);
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i += size) {
    let lo = i;
    let hi = i;
    for (let k = i; k < Math.min(pts.length, i + size); k++) {
      if (pts[k][1] < pts[lo][1]) lo = k;
      if (pts[k][1] > pts[hi][1]) hi = k;
    }
    for (const k of lo === hi ? [lo] : [Math.min(lo, hi), Math.max(lo, hi)]) out.push([pts[k][0], pts[k][1]]);
  }
  const last = pts[pts.length - 1];
  if (out[out.length - 1][0] !== last[0]) out.push([last[0], last[1]]);
  return out;
}
