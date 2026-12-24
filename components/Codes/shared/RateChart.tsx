'use client';

import React from 'react';
import type { Estimate } from '@/lib/codes/channel';
import { Axes, PixelSvg, linear, pathThrough, superscript } from './Kit';
import { INK } from './palette';

export interface RateSeries {
  name: string;
  colour: string;
  /** Theory: a smooth line. */
  line?: readonly (readonly [number, number])[];
  dashed?: boolean;
  /** Simulation: a dot and a 95% bar; a hollow triangle at the upper bound when no error was seen. */
  points?: readonly { x: number; seen: Estimate }[];
}

/** Error rates on a logarithmic scale. */
export function RateChart({ series, x: [x0, x1], xTicks, xLabel, yLabel, decades = 6, limits = [], marker, label, height = 300 }: {
  series: readonly RateSeries[];
  x: readonly [number, number];
  xTicks: number[];
  xLabel: string;
  yLabel: string;
  decades?: number;
  /** Vertical lines with a caption. */
  limits?: readonly { x: number; text: string; colour: string }[];
  /** The reader's current setting. */
  marker?: number;
  label: string;
  height?: number;
}) {
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const box = { left: 44, right: w - 12, top: 26, bottom: h - 36 };
        const x = linear(x0, x1, box.left, box.right);
        const ly = linear(-decades, 0, box.bottom, box.top);
        const y = (v: number) => ly(Math.max(-decades, Math.log10(Math.max(v, 1e-300))));
        const ticks = Array.from({ length: decades + 1 }, (_, i) => -i);
        return (
          <>
            <Axes box={box} x={x} y={ly} xTicks={xTicks} yTicks={ticks} xLabel={xLabel} yLabel={yLabel} formatX={(v) => String(v)} formatY={(v) => (v === 0 ? '1' : `10${superscript(v)}`)} />
            {marker !== undefined && <line x1={x(marker)} x2={x(marker)} y1={box.top} y2={box.bottom} stroke={INK.picked} strokeWidth={1.5} opacity={0.7} />}
            {limits.map((l, i) => {
              const px = x(l.x);
              const end = px > (box.left + box.right) / 2;
              return (
                <g key={i}>
                  <line x1={px} x2={px} y1={box.top} y2={box.bottom} stroke={l.colour} strokeWidth={2} strokeDasharray="6 4" />
                  <text x={px + (end ? -5 : 5)} y={box.bottom - 8 - 14 * i} textAnchor={end ? 'end' : 'start'} fontSize={11} fill={l.colour}>{l.text}</text>
                </g>
              );
            })}
            {series.map((s) => (
              <g key={s.name}>
                {s.line && <path d={pathThrough(s.line.filter(([, v]) => v >= 10 ** -decades).map(([a, v]) => [x(a), y(v)] as const))} fill="none" stroke={s.colour} strokeWidth={2} strokeDasharray={s.dashed ? '5 4' : undefined} />}
                {s.points?.map(({ x: a, seen }, i) => {
                  if (seen.trials === 0) return null;
                  const px = x(a);
                  if (seen.errors === 0) {
                    const py = y(seen.high);
                    return <path key={i} d={`M${px - 4},${py}h8l-4,7z`} fill="none" stroke={s.colour} strokeWidth={1.3} />;
                  }
                  return (
                    <g key={i} stroke={s.colour}>
                      <line x1={px} x2={px} y1={y(seen.low)} y2={y(seen.high)} strokeWidth={1.5} />
                      <circle cx={px} cy={y(seen.rate)} r={3.2} fill={s.colour} />
                    </g>
                  );
                })}
              </g>
            ))}
          </>
        );
      }}
    </PixelSvg>
  );
}
