'use client';

import React from 'react';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';

/**
 * A spectrum chart for the filtering demos: frequency on a logarithmic axis (as ears hear it),
 * level in decibels. Each curve is a list of (hertz, dB) points; an optional gain curve is drawn
 * against the right-hand axis, also in decibels.
 */

export interface SpectrumCurve {
  freqs: ArrayLike<number>;
  db: ArrayLike<number>;
  colour: string;
  width?: number;
  opacity?: number;
  dashed?: boolean;
}

const TICKS = [50, 100, 200, 500, 1000, 2000, 5000, 10000];

export function LogSpectrum({
  curves,
  gain,
  fMin = 50,
  fMax = 8000,
  dbRange = [-80, 0],
  gainRange = [-40, 6],
  label,
  height = 210,
}: {
  curves: SpectrumCurve[];
  gain?: { freqs: ArrayLike<number>; db: ArrayLike<number> };
  fMin?: number;
  fMax?: number;
  dbRange?: [number, number];
  gainRange?: [number, number];
  label: string;
  height?: number;
}) {
  const frame = makeFrame(560, height, [Math.log10(fMin), Math.log10(fMax)], dbRange, { left: 38, right: gain ? 40 : 10, bottom: 24 });
  const gFrame = makeFrame(560, height, [Math.log10(fMin), Math.log10(fMax)], gainRange, { left: 38, right: 40, bottom: 24 });
  const clip = (v: number, [lo, hi]: [number, number]) => Math.max(lo - 5, Math.min(hi + 5, v));
  const logs = (fs: ArrayLike<number>) => Array.from(fs, (f) => (f > 0 ? Math.log10(f) : NaN));
  const dbTicks: number[] = [];
  for (let v = Math.ceil(dbRange[0] / 20) * 20; v <= dbRange[1]; v += 20) dbTicks.push(v);
  const gTicks: number[] = [];
  const gStep = gainRange[1] - gainRange[0] > 30 ? 20 : 6;
  for (let v = Math.ceil(gainRange[0] / gStep) * gStep; v <= gainRange[1]; v += gStep) gTicks.push(v);
  return (
    <svg viewBox={`0 0 ${frame.width} ${frame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label={label}>
      <defs>
        <clipPath id={`clip-${label.replace(/\W/g, '')}`}>
          <rect x={frame.left} y={frame.top} width={frame.right - frame.left} height={frame.bottom - frame.top} />
        </clipPath>
      </defs>
      {dbTicks.map((v) => (
        <g key={`d${v}`}>
          <line x1={frame.left} x2={frame.right} y1={frame.y(v)} y2={frame.y(v)} stroke={INK.grid} />
          <text x={frame.left - 4} y={frame.y(v) + 3} fontSize={9} fill={INK.spectrum} textAnchor="end">
            {fmt(v, 0)}
          </text>
        </g>
      ))}
      {TICKS.filter((f) => f >= fMin && f <= fMax).map((f) => (
        <g key={`f${f}`}>
          <line x1={frame.x(Math.log10(f))} x2={frame.x(Math.log10(f))} y1={frame.top} y2={frame.bottom} stroke={INK.grid} />
          <text x={frame.x(Math.log10(f))} y={frame.bottom + 13} fontSize={9} fill={INK.dim} textAnchor="middle">
            {f >= 1000 ? `${f / 1000}k` : f}
          </text>
        </g>
      ))}
      <text x={frame.right} y={frame.bottom + 22} fontSize={9} fill={INK.dim} textAnchor="end">
        Hz
      </text>
      <text x={frame.left + 4} y={frame.top + 9} fontSize={9} fill={INK.spectrum}>
        dB
      </text>
      {gain &&
        gTicks.map((v) => (
          <text key={`g${v}`} x={gFrame.right + 4} y={gFrame.y(v) + 3} fontSize={9} fill={INK.approx}>
            {fmt(v, 0)}
          </text>
        ))}
      <g clipPath={`url(#clip-${label.replace(/\W/g, '')})`}>
        {curves.map((c, i) => (
          <path
            key={i}
            d={linePath(logs(c.freqs), Array.from(c.db, (v) => clip(v, dbRange)), frame)}
            fill="none"
            stroke={c.colour}
            strokeWidth={c.width ?? 1.4}
            strokeOpacity={c.opacity ?? 1}
            strokeDasharray={c.dashed ? '5 4' : undefined}
          />
        ))}
        {gain && <path d={linePath(logs(gain.freqs), Array.from(gain.db, (v) => clip(v, gainRange)), gFrame)} fill="none" stroke={INK.approx} strokeWidth={2.2} />}
      </g>
    </svg>
  );
}

/** Thin a spectrum to about `points` values spaced evenly in log frequency, keeping each slot's peak. */
export function logBins(freqs: ArrayLike<number>, mags: ArrayLike<number>, fMin: number, fMax: number, points = 300): { freqs: Float64Array; db: Float64Array } {
  const out = { freqs: new Float64Array(points), db: new Float64Array(points) };
  const lo = Math.log10(fMin);
  const hi = Math.log10(fMax);
  const best = new Float64Array(points).fill(-Infinity);
  for (let k = 0; k < freqs.length; k++) {
    const f = freqs[k];
    if (f < fMin || f > fMax) continue;
    const slot = Math.min(points - 1, Math.floor(((Math.log10(f) - lo) / (hi - lo)) * points));
    best[slot] = Math.max(best[slot], mags[k]);
  }
  let n = 0;
  for (let s = 0; s < points; s++) {
    if (!Number.isFinite(best[s])) continue;
    out.freqs[n] = 10 ** (lo + ((s + 0.5) / points) * (hi - lo));
    out.db[n] = 20 * Math.log10(Math.max(1e-6, best[s]));
    n++;
  }
  return { freqs: out.freqs.slice(0, n), db: out.db.slice(0, n) };
}
