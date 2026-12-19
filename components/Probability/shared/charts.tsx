'use client';

import React from 'react';
import { Axes, FONT, PixelSvg, linear, niceTicks, pathThrough, tickText } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

/**
 * Charts used across the Probability lessons. They draw in real pixels at the container's width
 * (see the Collatz chart kit), so text stays legible on a phone.
 */

export interface BarChartProps {
  /** One label per bar. Labels are thinned automatically when the chart is narrow. */
  labels: readonly string[];
  /** Observed shares (amber bars). */
  observed?: readonly number[];
  /** Exact probabilities (cyan outlines or dots). */
  exact?: readonly number[];
  /** A curve over the bars, as values at each bar (pink line). */
  curve?: readonly number[];
  /** Bars to draw in the highlight colour. */
  highlight?: (i: number) => boolean;
  highlightColour?: string;
  barColour?: string;
  exactColour?: string;
  yMax?: number;
  xLabel?: string;
  yLabel?: string;
  formatY?: (v: number) => string;
  height?: number | ((w: number) => number);
  label: string;
  /** Called with a bar index on tap or click. */
  onBar?: (i: number) => void;
}

export function BarChart({
  labels,
  observed,
  exact,
  curve,
  highlight,
  highlightColour = INK.event,
  barColour = INK.sim,
  exactColour = INK.exact,
  yMax,
  xLabel,
  yLabel,
  formatY = (v) => `${+(v * 100).toFixed(1)}%`,
  height = (w) => Math.min(280, Math.max(200, w * 0.45)),
  label,
  onBar,
}: BarChartProps) {
  const n = labels.length;
  const top =
    yMax ??
    Math.max(1e-9, ...(observed ?? []).filter(Number.isFinite), ...(exact ?? []).filter(Number.isFinite), ...(curve ?? []).filter(Number.isFinite)) * 1.12;
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const b = { left: 46, right: w - 10, top: 12, bottom: h - (xLabel ? 36 : 22) };
        const x = linear(-0.5, n - 0.5, b.left, b.right);
        const y = linear(0, top, b.bottom, b.top);
        const bw = Math.max(1, (b.right - b.left) / Math.max(1, n));
        const maxLabels = Math.max(2, Math.floor((b.right - b.left) / 30));
        const every = Math.max(1, Math.ceil(n / maxLabels));
        const yTicks = niceTicks(0, top, 4);
        return (
          <>
            <Axes box={b} x={x} y={y} xTicks={[]} yTicks={yTicks} xLabel={xLabel} yLabel={yLabel} formatY={formatY} />
            {labels.map((lab, i) => {
              const o = observed?.[i];
              const e = exact?.[i];
              const hl = highlight?.(i);
              return (
                <g key={i} onClick={onBar ? () => onBar(i) : undefined} style={onBar ? { cursor: 'pointer' } : undefined}>
                  {onBar && <rect x={x(i) - bw / 2} y={b.top} width={bw} height={b.bottom - b.top} fill="transparent" />}
                  {o !== undefined && Number.isFinite(o) && (
                    <rect
                      x={x(i) - bw * 0.38}
                      y={y(Math.min(o, top))}
                      width={bw * 0.76}
                      height={Math.max(0, b.bottom - y(Math.min(o, top)))}
                      fill={hl ? highlightColour : barColour}
                      fillOpacity={0.85}
                    />
                  )}
                  {e !== undefined && Number.isFinite(e) && (
                    bw >= 6 ? (
                      <rect
                        x={x(i) - bw * 0.38}
                        y={y(Math.min(e, top))}
                        width={bw * 0.76}
                        height={Math.max(0, b.bottom - y(Math.min(e, top)))}
                        fill={observed ? 'none' : hl ? highlightColour : exactColour}
                        fillOpacity={observed ? undefined : 0.75}
                        stroke={exactColour}
                        strokeWidth={observed ? 1.6 : 0}
                      />
                    ) : (
                      <circle cx={x(i)} cy={y(Math.min(e, top))} r={1.6} fill={exactColour} />
                    )
                  )}
                  {i % every === 0 && (
                    <text x={x(i)} y={b.bottom + 13} fontSize={FONT.tick} fill={INK.dim} textAnchor="middle">
                      {lab}
                    </text>
                  )}
                </g>
              );
            })}
            {curve && (
              <path
                d={pathThrough(curve.map((v, i) => [x(i), y(Math.min(v, top))] as [number, number]))}
                fill="none"
                stroke={INK.approx}
                strokeWidth={2}
              />
            )}
          </>
        );
      }}
    </PixelSvg>
  );
}

interface Series {
  points: readonly (readonly [number, number])[];
  colour: string;
  width?: number;
  opacity?: number;
  dash?: string;
}

export interface LineChartProps {
  series: readonly Series[];
  xDomain: [number, number];
  yDomain: [number, number];
  logX?: boolean;
  /** Horizontal reference lines, such as an exact value. */
  refs?: readonly { y: number; colour: string; label?: string; dash?: string }[];
  /** A shaded horizontal band, such as μ ± ε. */
  band?: { y0: number; y1: number; colour: string };
  xLabel?: string;
  yLabel?: string;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  height?: number | ((w: number) => number);
  label: string;
  children?: (scales: { x: (v: number) => number; y: (v: number) => number; box: { left: number; right: number; top: number; bottom: number } }) => React.ReactNode;
}

/** Log-scale ticks at powers of ten within [lo, hi]. */
function logTicks(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let k = Math.floor(Math.log10(Math.max(lo, 1e-12))); 10 ** k <= hi; k++) if (10 ** k >= lo) out.push(10 ** k);
  return out;
}

/**
 * Nice linear ticks, asking for a few more when the requested count leaves fewer than three on the
 * axis (−4 to 4 in three steps rounds to a step of 5, which keeps only the 0).
 */
function linearTicks(lo: number, hi: number, count: number): number[] {
  let ticks = niceTicks(lo, hi, count);
  for (let c = count + 1; ticks.length < 3 && c <= count + 3; c++) ticks = niceTicks(lo, hi, c);
  return ticks;
}

export function LineChart({
  series,
  xDomain,
  yDomain,
  logX = false,
  refs,
  band,
  xLabel,
  yLabel,
  formatX = tickText,
  formatY = tickText,
  height = (w) => Math.min(300, Math.max(210, w * 0.5)),
  label,
  children,
}: LineChartProps) {
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;
  const clipId = `clip${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const box = { left: 50, right: w - 12, top: 12, bottom: h - (xLabel ? 36 : 22) };
        const xl = logX ? linear(Math.log10(Math.max(1e-12, x0)), Math.log10(Math.max(1e-12, x1)), box.left, box.right) : linear(x0, x1, box.left, box.right);
        const x = logX ? (v: number) => xl(Math.log10(Math.max(1e-12, v))) : xl;
        const yRaw = linear(y0, y1, box.bottom, box.top);
        const y = (v: number) => Math.max(box.top - 4, Math.min(box.bottom + 4, yRaw(v)));
        const xTicks = logX ? logTicks(x0, x1) : linearTicks(x0, x1, Math.max(2, Math.floor((box.right - box.left) / 70)));
        return (
          <>
            {band && (
              <rect
                x={box.left}
                width={box.right - box.left}
                y={y(band.y1)}
                height={Math.max(0, y(band.y0) - y(band.y1))}
                fill={band.colour}
                fillOpacity={0.12}
              />
            )}
            <Axes box={box} x={x} y={yRaw} xTicks={xTicks} yTicks={niceTicks(y0, y1, 4)} xLabel={xLabel} yLabel={yLabel} formatX={formatX} formatY={formatY} />
            {refs?.map((r, i) => (
              <g key={i}>
                <line x1={box.left} x2={box.right} y1={y(r.y)} y2={y(r.y)} stroke={r.colour} strokeWidth={1.5} strokeDasharray={r.dash ?? '5 4'} />
                {r.label && (
                  <text x={box.right - 4} y={y(r.y) - 4} textAnchor="end" fontSize={FONT.tick} fill={r.colour}>
                    {r.label}
                  </text>
                )}
              </g>
            ))}
            <g>
              <clipPath id={clipId}>
                <rect x={box.left} y={box.top - 4} width={box.right - box.left} height={box.bottom - box.top + 8} />
              </clipPath>
              <g clipPath={`url(#${clipId})`}>
                {series.map((s, i) => (
                  <path
                    key={i}
                    d={pathThrough(s.points.map(([px, py]) => [x(px), y(py)] as [number, number]))}
                    fill="none"
                    stroke={s.colour}
                    strokeWidth={s.width ?? 1.8}
                    strokeOpacity={s.opacity ?? 1}
                    strokeDasharray={s.dash}
                    strokeLinejoin="round"
                  />
                ))}
              </g>
            </g>
            {children?.({ x, y, box })}
          </>
        );
      }}
    </PixelSvg>
  );
}

/** A small coloured key: swatches with labels, wrapping on narrow screens. */
export function Legend({ items }: { items: readonly { colour: string; label: string; outline?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 pt-2 text-xs" style={{ color: INK.dim }}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={it.outline ? { border: `1.5px solid ${it.colour}` } : { background: it.colour }}
          />
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** The dark panel every chart sits on. */
export function ChartPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-3" style={{ background: INK.background, color: INK.text }}>
      {children}
    </div>
  );
}
