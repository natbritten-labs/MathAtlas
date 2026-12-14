'use client';

import React from 'react';
import { Axes, FONT, MARGINS, PixelSvg, linear, niceTicks, superscript, tickText } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * A hailstone flight on a log scale: step along the bottom, the value's size up the side. Each
 * segment can take the colour of the step it shows (orange for 3n + 1 going up, cyan for a halving
 * going down), or one colour for the whole series. Long orbits are drawn as one path per colour.
 */

export interface FlightSeries {
  /** log₁₀ of each value. */
  logs: number[];
  /** Parity of each value (1 = odd); when given, segments are coloured by the step they show. */
  parity?: ArrayLike<number>;
  colour?: string;
  width?: number;
  opacity?: number;
  /** Draw only the first `reveal` steps (default all). */
  reveal?: number;
  dashed?: boolean;
}

export interface FlightMark {
  step: number;
  log: number;
  colour: string;
  label?: string;
}

/** A dark outline behind a label so it stays legible where it crosses the flight. */
const HALO = { stroke: INK.background, strokeWidth: 3, strokeLinejoin: 'round' as const, paintOrder: 'stroke' };

/** Integer powers of ten covering 0..maxLog, about four of them. */
function logTicks(maxLog: number): number[] {
  const top = Math.max(1, Math.ceil(maxLog));
  const ticks = niceTicks(0, top, 4).filter((t) => Number.isInteger(t));
  return ticks.length >= 2 ? ticks : [0, top];
}

/** A power of ten for an axis label: 1, 10, 100, 1k, … then 10⁶ and up. */
export function powerLabel(k: number): string {
  return k <= 4 ? tickText(10 ** k) : `10${superscript(k)}`;
}

export function FlightChart({
  series,
  marks = [],
  hLines = [],
  xMax,
  yMax,
  label,
  height = (w: number) => Math.min(300, Math.max(200, w * 0.5)),
  xLabel = 'step',
  yLabel = 'value (log scale)',
  xFormat = tickText,
}: {
  series: FlightSeries[];
  marks?: FlightMark[];
  hLines?: { log: number; colour: string; label?: string }[];
  xMax?: number;
  yMax?: number;
  label: string;
  height?: number | ((w: number) => number);
  xLabel?: string;
  yLabel?: string;
  xFormat?: (v: number) => string;
}) {
  const steps = Math.max(1, xMax ?? Math.max(1, ...series.map((s) => s.logs.length - 1)));
  const top = Math.max(1, yMax ?? Math.max(1, ...series.flatMap((s) => (s.logs.length ? [Math.max(...s.logs)] : []))));
  const yTicks = logTicks(top * 1.04);
  const yTop = Math.max(yTicks[yTicks.length - 1], top * 1.04);
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const box = { left: MARGINS.left + 4, right: w - MARGINS.right, top: MARGINS.top, bottom: h - MARGINS.bottom };
        const x = linear(0, steps, box.left, box.right);
        const y = linear(0, yTop, box.bottom, box.top);
        return (
          <>
            <Axes box={box} x={x} y={y} xTicks={niceTicks(0, steps, w < 420 ? 4 : 6)} yTicks={yTicks} xLabel={xLabel} formatX={xFormat} formatY={powerLabel} />
            {hLines.map((l, i) => (
              <g key={`h${i}`}>
                <line x1={box.left} x2={box.right} y1={y(l.log)} y2={y(l.log)} stroke={l.colour} strokeDasharray="5 4" strokeWidth={1.2} />
              </g>
            ))}
            {series.map((s, i) => {
              const last = Math.min(s.logs.length - 1, s.reveal ?? s.logs.length - 1);
              if (last < 1) return null;
              const width = s.width ?? 1.6;
              if (!s.parity) {
                let d = '';
                for (let k = 0; k <= last; k++) d += `${k ? 'L' : 'M'}${x(k).toFixed(1)},${y(s.logs[k]).toFixed(1)}`;
                return <path key={i} d={d} fill="none" stroke={s.colour ?? INK.orbit} strokeWidth={width} strokeOpacity={s.opacity ?? 1} strokeDasharray={s.dashed ? '4 3' : undefined} strokeLinejoin="round" />;
              }
              let up = '';
              let down = '';
              for (let k = 0; k < last; k++) {
                const seg = `M${x(k).toFixed(1)},${y(s.logs[k]).toFixed(1)}L${x(k + 1).toFixed(1)},${y(s.logs[k + 1]).toFixed(1)}`;
                if (s.parity[k] === 1) up += seg;
                else down += seg;
              }
              return (
                <g key={i} strokeOpacity={s.opacity ?? 1} strokeWidth={width} strokeLinecap="round">
                  <path d={down} stroke={INK.even} fill="none" />
                  <path d={up} stroke={INK.odd} fill="none" />
                </g>
              );
            })}
            {marks.map((m, i) => {
              const mx = x(Math.min(m.step, steps));
              const my = y(m.log);
              const right = mx > (box.left + box.right) / 2;
              return (
                <g key={`m${i}`}>
                  <circle cx={mx} cy={my} r={4} fill={m.colour} stroke={INK.background} strokeWidth={1.5} />
                  {m.label && (
                    <text x={mx + (right ? -7 : 7)} y={Math.max(box.top + 10, my - 6)} textAnchor={right ? 'end' : 'start'} fontSize={FONT.tick} fill={m.colour} {...HALO}>
                      {m.label}
                    </text>
                  )}
                </g>
              );
            })}
            {/* Labels go last, with a halo so the flight cannot hide them; line labels sit below their line. */}
            {yLabel && (
              <text x={box.left + 4} y={box.top + 12} fontSize={FONT.label} fill={INK.text} {...HALO}>
                {yLabel}
              </text>
            )}
            {hLines.map((l, i) =>
              l.label ? (
                <text key={`hl${i}`} x={box.right - 4} y={Math.min(box.bottom - 4, y(l.log) + 13)} textAnchor="end" fontSize={FONT.tick} fill={l.colour} {...HALO}>
                  {l.label}
                </text>
              ) : null,
            )}
          </>
        );
      }}
    </PixelSvg>
  );
}
