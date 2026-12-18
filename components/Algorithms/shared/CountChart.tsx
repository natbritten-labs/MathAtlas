'use client';

import React, { useId } from 'react';
import { Axes, FONT, MARGINS, PixelSvg, linear, niceTicks, pathThrough, superscript, tickText } from '@/components/CollatzConjecture/shared/chart';
import { INK } from './palette';

export interface Series {
  label: string;
  colour: string;
  points: readonly (readonly [number, number])[];
  /** Draw as a dashed line without dots (a prediction rather than a measurement). */
  dashed?: boolean;
  /** Draw dots only, no line. */
  dotsOnly?: boolean;
}

/** Tick values for a log axis: powers of ten, or 1-2-5 steps when the range is narrow. */
function logTicks(lo: number, hi: number): number[] {
  const a = Math.floor(Math.log10(lo));
  const b = Math.ceil(Math.log10(hi));
  const ticks: number[] = [];
  const decades = b - a;
  const step = decades > 12 ? Math.ceil(decades / 6) : 1;
  for (let k = a; k <= b; k += step) {
    for (const m of decades <= 2 ? [1, 2, 5] : [1]) {
      const v = m * 10 ** k;
      if (v >= lo * 0.999 && v <= hi * 1.001) ticks.push(v);
    }
  }
  return ticks;
}

const logText = (v: number) => {
  const k = Math.log10(v);
  if (Math.abs(k - Math.round(k)) < 1e-9 && Math.abs(k) >= 4) return `10${superscript(Math.round(k))}`;
  return tickText(v);
};

/**
 * A chart of counts against input size, with log or linear axes, for measured runs and the
 * curves the theory predicts. Non-positive values are skipped on log axes. The legend is HTML
 * underneath, so it wraps on a phone.
 */
export function CountChart({
  series,
  logX = true,
  logY = true,
  xLabel,
  yLabel,
  height = 260,
  label,
  yRange,
}: {
  series: readonly Series[];
  logX?: boolean;
  logY?: boolean;
  xLabel: string;
  yLabel: string;
  height?: number;
  label: string;
  yRange?: [number, number];
}) {
  const clip = useId().replace(/:/g, '');
  const ok = (x: number, y: number) => Number.isFinite(x) && Number.isFinite(y) && (!logX || x > 0) && (!logY || y > 0);
  const pts = series.flatMap((s) => s.points.filter(([x, y]) => ok(x, y)));
  let x0 = Math.min(...pts.map((p) => p[0]));
  let x1 = Math.max(...pts.map((p) => p[0]));
  let y0 = yRange ? yRange[0] : Math.min(...pts.map((p) => p[1]));
  let y1 = yRange ? yRange[1] : Math.max(...pts.map((p) => p[1]));
  if (!pts.length) {
    x0 = 1;
    x1 = 10;
    y0 = 1;
    y1 = 10;
  }
  if (x1 <= x0) x1 = logX ? x0 * 10 : x0 + 1;
  if (y1 <= y0) y1 = logY ? y0 * 10 : y0 + 1;
  if (!logY && !yRange) y0 = Math.min(0, y0);
  const tx = (v: number) => (logX ? Math.log10(v) : v);
  const ty = (v: number) => (logY ? Math.log10(v) : v);
  return (
    <div>
      <PixelSvg height={height} label={label}>
        {(w, h) => {
          const box = { left: MARGINS.left + 6, right: w - MARGINS.right, top: MARGINS.top + 14, bottom: h - MARGINS.bottom };
          const sx = linear(tx(x0), tx(x1), box.left, box.right);
          const sy = linear(ty(y0), ty(y1), box.bottom, box.top);
          const X = (v: number) => sx(tx(v));
          const Y = (v: number) => sy(ty(v));
          const xTicks = logX ? logTicks(x0, x1) : niceTicks(x0, x1, Math.max(3, Math.floor(w / 90)));
          const yTicks = logY ? logTicks(y0, y1) : niceTicks(y0, y1, 5);
          return (
            <g>
              <rect x={0} y={0} width={w} height={h} fill={INK.background} />
              <Axes box={box} x={X} y={Y} xTicks={xTicks} yTicks={yTicks} xLabel={xLabel} formatX={logX ? logText : tickText} formatY={logY ? logText : tickText} />
              <text x={box.left} y={box.top - 6} fontSize={FONT.label} fill={INK.text}>
                {yLabel}
              </text>
              <clipPath id={clip}>
                <rect x={box.left - 4} y={box.top - 4} width={box.right - box.left + 8} height={box.bottom - box.top + 8} />
              </clipPath>
              <g clipPath={`url(#${clip})`}>
              {series.map((s, k) => {
                const p = s.points.filter(([x, y]) => ok(x, y)).map(([x, y]) => [X(x), Y(y)] as [number, number]);
                return (
                  <g key={k}>
                    {!s.dotsOnly && <path d={pathThrough(p)} fill="none" stroke={s.colour} strokeWidth={s.dashed ? 1.5 : 2} strokeDasharray={s.dashed ? '5 4' : undefined} />}
                    {s.dotsOnly
                      ? p.map(([px, py], i) =>
                          // Dense runs of dots read as a band; an outline on each would scallop it into a rope.
                          p.length > 120 ? (
                            <circle key={i} cx={px} cy={py} r={1.6} fill={s.colour} />
                          ) : (
                            <circle key={i} cx={px} cy={py} r={p.length > 60 ? 2.5 : 4.5} fill={s.colour} stroke={INK.background} strokeWidth={1} />
                          ),
                        )
                      : !s.dashed && p.length <= 60 && p.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={3} fill={s.colour} />)}
                  </g>
                );
              })}
              </g>
            </g>
          );
        }}
      </PixelSvg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
        {series.map((s, k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <svg width="18" height="8" aria-hidden>
              {s.dotsOnly ? (
                <circle cx="9" cy="4" r="3.5" fill={s.colour} />
              ) : (
                <line x1="1" x2="17" y1="4" y2="4" stroke={s.colour} strokeWidth={2} strokeDasharray={s.dashed ? '4 3' : undefined} />
              )}
            </svg>
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}
