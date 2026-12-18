'use client';

import React from 'react';
import { Axes, FONT, linear, niceTicks, pathThrough, PixelSvg, superscript, tickText } from '@/components/CollatzConjecture/shared/chart';
import { SvgMathText, withMath } from '@/components/shared/MathText';
import { C } from './palette';

type Point = readonly [x: number, y: number];

export interface Series {
  kind: 'line' | 'dots' | 'bars' | 'area';
  points: readonly Point[];
  color: string;
  /** Legend text; series without one are not listed. */
  name?: string;
  dashed?: boolean;
  width?: number;
  /** One-sigma errors, drawn as whiskers on dots. */
  errors?: readonly number[];
  opacity?: number;
  hollow?: boolean;
}

export interface PlotScales {
  x: (v: number) => number;
  y: (v: number) => number;
  box: { left: number; right: number; top: number; bottom: number };
}

/**
 * A chart in real pixels, so its text is the same size on a phone. Values outside the range are
 * clipped; on a log axis, values that are not positive are left out.
 */
export function Chart({
  label,
  x,
  y,
  series,
  xLabel,
  yLabel,
  height = 300,
  logY = false,
  logX = false,
  formatX,
  formatY,
  xTicks,
  yTicks,
  left = 48,
  legend = true,
  children,
}: {
  label: string;
  x: Point;
  y: Point;
  series: readonly Series[];
  xLabel?: string;
  yLabel?: string;
  height?: number | ((w: number) => number);
  logY?: boolean;
  logX?: boolean;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  xTicks?: number[];
  yTicks?: number[];
  left?: number;
  legend?: boolean;
  /** Extra marks drawn on top, in chart coordinates. */
  children?: (s: PlotScales) => React.ReactNode;
}) {
  const id = React.useId();
  const lg = (v: number) => (v > 0 ? Math.log10(v) : NaN);
  const ux = logX ? lg : (v: number) => v;
  const uy = logY ? lg : (v: number) => v;
  const decades = (r: Point) => {
    const out: number[] = [];
    const a = Math.ceil(lg(r[0]) - 1e-9);
    const b = Math.floor(lg(r[1]) + 1e-9);
    const step = Math.max(1, Math.ceil((b - a) / 6));
    for (let k = a; k <= b; k += step) out.push(10 ** k);
    return out;
  };
  const power = (v: number) => `10${superscript(Math.round(lg(v)))}`;
  return (
    <div>
      <PixelSvg height={height} label={label}>
        {(w, h) => {
          const box = { left, right: w - 14, top: yLabel ? 24 : 12, bottom: h - (xLabel ? 36 : 22) };
          const lx = linear(ux(x[0]), ux(x[1]), box.left, box.right);
          const ly = linear(uy(y[0]), uy(y[1]), box.bottom, box.top);
          const sx = (v: number) => lx(ux(v));
          const sy = (v: number) => ly(uy(v));
          // Keep coordinates finite and near the box: the clip path hides the rest.
          const far = (v: number) => Math.max(-2000, Math.min(4000, v));
          const at = (points: readonly Point[]) => points.map(([a, b]) => [far(sx(a)), far(sy(b))] as const);
          return (
            <>
              <rect width={w} height={h} fill={C.background} />
              <Axes
                box={box}
                x={sx}
                y={sy}
                xTicks={xTicks ?? (logX ? decades(x) : niceTicks(x[0], x[1], w < 480 ? 4 : 7))}
                yTicks={yTicks ?? (logY ? decades(y) : niceTicks(y[0], y[1], 5))}
                xLabel={xLabel}
                formatX={formatX ?? (logX ? power : tickText)}
                formatY={formatY ?? (logY ? power : tickText)}
              />
              {yLabel && (
                <text x={6} y={14} fontSize={FONT.label} fill={C.text}>
                  <SvgMathText>{yLabel}</SvgMathText>
                </text>
              )}
              <clipPath id={id}>
                <rect x={box.left - 1} y={box.top - 6} width={Math.max(1, box.right - box.left + 8)} height={Math.max(1, box.bottom - box.top + 7)} />
              </clipPath>
              <g clipPath={`url(#${id})`}>
                {series.map((s, k) => {
                  const pts = at(s.points);
                  const o = s.opacity ?? 1;
                  if (s.kind === 'line')
                    return <path key={k} d={pathThrough(pts)} fill="none" stroke={s.color} strokeWidth={s.width ?? 2} strokeDasharray={s.dashed ? '6 4' : undefined} opacity={o} strokeLinejoin="round" />;
                  if (s.kind === 'area') {
                    const ok = pts.filter((p) => Number.isFinite(p[0] + p[1]));
                    if (ok.length < 2) return null;
                    return <path key={k} d={`${pathThrough(ok)}L${ok[ok.length - 1][0].toFixed(1)},${box.bottom}L${ok[0][0].toFixed(1)},${box.bottom}Z`} fill={s.color} opacity={o} />;
                  }
                  if (s.kind === 'bars') {
                    const bw = Math.max(1, (box.right - box.left) / Math.max(1, pts.length) - 1);
                    return pts.map(([px, py], i) =>
                      Number.isFinite(px + py) ? <rect key={`${k}-${i}`} x={px - bw / 2} y={Math.min(py, box.bottom)} width={bw} height={Math.max(0, box.bottom - py)} fill={s.color} opacity={o} /> : null,
                    );
                  }
                  return pts.map(([px, py], i) => {
                    if (!Number.isFinite(px + py)) return null;
                    const e = s.errors?.[i];
                    const v = s.points[i][1];
                    const hi = e && Number.isFinite(e) ? far(sy(v + e)) : NaN;
                    const loRaw = e && Number.isFinite(e) ? far(sy(v - e)) : NaN;
                    const lo = Number.isFinite(hi) && !Number.isFinite(loRaw) ? box.bottom : loRaw;
                    return (
                      <g key={`${k}-${i}`} opacity={o}>
                        {Number.isFinite(hi + lo) && Math.abs(lo - hi) > 2 && <path d={`M${px},${hi}L${px},${lo}M${px - 3},${hi}h6M${px - 3},${lo}h6`} stroke={s.color} strokeWidth={1.3} fill="none" />}
                        <circle cx={px} cy={py} r={s.width ?? 3.4} fill={s.hollow ? C.background : s.color} stroke={s.color} strokeWidth={s.hollow ? 1.6 : 0} />
                      </g>
                    );
                  });
                })}
              </g>
              {children?.({ x: sx, y: sy, box })}
            </>
          );
        }}
      </PixelSvg>
      {legend && <Legend items={series.filter((s) => s.name).map((s) => ({ color: s.color, name: s.name!, dashed: s.dashed, dot: s.kind === 'dots' }))} />}
    </div>
  );
}

/** Colour key under a drawing, as text that wraps on a phone. */
export function Legend({ items }: { items: readonly { color: string; name: React.ReactNode; dashed?: boolean; dot?: boolean }[] }) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-2 text-xs text-slate-300" style={{ background: C.background }}>
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <svg width={16} height={8} aria-hidden className="shrink-0">
            {it.dot ? <circle cx={8} cy={4} r={3.4} fill={it.color} /> : <line x1={0} x2={16} y1={4} y2={4} stroke={it.color} strokeWidth={2.5} strokeDasharray={it.dashed ? '4 3' : undefined} />}
          </svg>
          <span>{withMath(it.name)}</span>
        </li>
      ))}
    </ul>
  );
}

/** A dark drawing area in real pixels, for pictures that are not charts. */
export function Stage({
  height,
  label,
  children,
  svgRef,
  ...events
}: {
  height: number | ((w: number) => number);
  label: string;
  children: (w: number, h: number) => React.ReactNode;
  svgRef?: React.Ref<SVGSVGElement>;
} & Pick<React.SVGProps<SVGSVGElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onLostPointerCapture' | 'style'>) {
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => (
        <svg ref={svgRef} width={w} height={h} viewBox={`0 0 ${w} ${h}`} {...events}>
          <rect width={w} height={h} fill={C.background} />
          {children(w, h)}
        </svg>
      )}
    </PixelSvg>
  );
}

/** The head of an arrow at (x, y) pointing along `angle`. */
export function arrowHead(x: number, y: number, angle: number, size = 7): string {
  const p = (a: number) => `${(x - size * Math.cos(angle + a)).toFixed(1)},${(y - size * Math.sin(angle + a)).toFixed(1)}`;
  return `M${x.toFixed(1)},${y.toFixed(1)}L${p(0.45)}L${p(-0.45)}Z`;
}
