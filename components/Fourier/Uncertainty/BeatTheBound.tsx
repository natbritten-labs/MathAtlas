'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { SvgMathText } from '@/components/shared/MathText';
import { Axes, fmt, functionPath, linePath, makeFrame, svgPoint } from '@/components/Fourier/shared/plot';
import { widths } from '@/lib/fourier/uncertainty';
import { seededRandom } from '@/lib/fourier/random';

/**
 * Try to beat the uncertainty principle. Draw a pulse; its spread in time σₜ and in frequency σ_ω
 * are computed exactly for the piecewise-linear curve through the drawn points, and plotted as a
 * point in the (σₜ, σ_ω) plane. The region below the hyperbola σₜ·σ_ω = 1/2 is forbidden, and
 * no drawing gets into it.
 */

const N = 81;
const T = 4;
const DT = (2 * T) / (N - 1);
const times = Float64Array.from({ length: N }, (_, i) => -T + i * DT);

type Preset = 'gaussian' | 'box' | 'twin' | 'wiggle';
function preset(kind: Preset): Float64Array {
  const r = seededRandom(8);
  return times.map((t) => {
    if (kind === 'gaussian') return Math.exp(-(t * t) / (2 * 0.8 * 0.8));
    if (kind === 'box') return Math.abs(t) <= 1.2 ? 0.8 : 0;
    if (kind === 'twin') return Math.exp(-((t - 1.6) ** 2) / 0.3) + Math.exp(-((t + 1.6) ** 2) / 0.3);
    return Math.abs(t) < 2.5 ? 0.6 * (r() * 2 - 1) : 0;
  });
}

/** The drawn values with a zero added beyond each end, so the curve returns to 0. */
function measure(values: Float64Array) {
  const padded = new Float64Array(N + 2);
  padded.set(values, 1);
  return widths(padded, null, -T - DT, DT);
}

export function BeatTheBound() {
  const [values, setValues] = useState<Float64Array>(() => preset('box'));
  const [tries, setTries] = useState<{ st: number; sw: number }[]>([]);
  const drawing = useRef<{ i: number; v: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const res = useMemo(() => measure(values), [values]);
  const ok = Number.isFinite(res.product);
  const best = Math.min(Infinity, ...tries.map((p) => p.st * p.sw), ok ? res.product : Infinity);

  const df = makeFrame(560, 200, [-T, T], [-1.1, 1.1], { left: 34, bottom: 24 });
  const SMAX = 3;
  const pf = makeFrame(560, 246, [0, SMAX], [0, SMAX], { left: 40, right: 14, bottom: 34 });

  const record = () => {
    const r = measure(values);
    if (Number.isFinite(r.product)) setTries((ts) => [...ts.slice(-39), { st: r.sigmaT, sw: r.sigmaW }]);
  };

  const paint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const [px, py] = svgPoint({ clientX, clientY }, svg);
    const i = Math.max(0, Math.min(N - 1, Math.round((df.invertX(px) + T) / DT)));
    const v = Math.max(-1, Math.min(1, df.invertY(py)));
    setValues((old) => {
      const next = Float64Array.from(old);
      const prev = drawing.current;
      // Fill in every sample between the last point and this one, so fast strokes leave no gaps.
      if (prev && prev.i !== i) {
        const step = i > prev.i ? 1 : -1;
        for (let j = prev.i; j !== i; j += step) next[j] = prev.v + ((v - prev.v) * (j - prev.i)) / (i - prev.i);
      }
      next[i] = v;
      drawing.current = { i, v };
      return next;
    });
  };

  const load = (kind: Preset) => {
    setValues(preset(kind));
  };

  // Shade the forbidden region under the hyperbola σ_ω = 1/(2σₜ).
  const hyper = (s: number) => 1 / (2 * Math.max(1e-6, s));
  const forbidden = `M${pf.x(1 / (2 * SMAX))},${pf.y(SMAX)} ${Array.from({ length: 120 }, (_, k) => {
    const s = 1 / (2 * SMAX) + ((SMAX - 1 / (2 * SMAX)) * k) / 119;
    return `L${pf.x(s).toFixed(1)},${pf.y(Math.min(SMAX, hyper(s))).toFixed(1)}`;
  }).join(' ')} L${pf.x(SMAX)},${pf.y(0)} L${pf.x(0)},${pf.y(0)} L${pf.x(0)},${pf.y(SMAX)} Z`;

  let message: string;
  if (!ok) message = 'The pulse is zero everywhere, so it has no width at all. Draw something.';
  else if (res.product < 0.502) message = `σₜ·σ_ω = ${fmt(res.product, 4)}: as close to 1/2 as it gets. A smooth single bell like this is very nearly a Gaussian, the only shape that reaches the bound.`;
  else if (res.product < 0.6) message = `σₜ·σ_ω = ${fmt(res.product, 3)}, within ${fmt((res.product / 0.5 - 1) * 100, 0)}% of the bound. Smooth the shoulders and round the top to get closer; you cannot get under 0.5.`;
  else if (res.sigmaT > 1.2)
    message = `σₜ·σ_ω = ${fmt(res.product, 2)}. Energy in two separate places spreads the pulse in time, and the gap between them makes interference fringes in the spectrum, so σ_ω does not shrink to compensate.`;
  else message = `σₜ·σ_ω = ${fmt(res.product, 2)}. Steep edges and jagged corners need high frequencies, so σ_ω is large. Every drawing lands above the green curve.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${df.width} ${df.height}`}
          width="100%"
          className="block touch-none rounded"
          style={{ background: INK.background, cursor: 'crosshair' }}
          role="img"
          aria-label="Draw a pulse here"
          onPointerDown={(e) => {
            (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
            drawing.current = null;
            paint(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (drawing.current) paint(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawing.current = null;
            record();
          }}
          onPointerLeave={() => {
            if (drawing.current) record();
            drawing.current = null;
          }}
        >
          {ok && <rect x={df.x(Math.max(-T, res.meanT - res.sigmaT))} y={df.top} width={Math.max(0, df.x(Math.min(T, res.meanT + res.sigmaT)) - df.x(Math.max(-T, res.meanT - res.sigmaT)))} height={df.bottom - df.top} fill={INK.highlight} opacity={0.1} />}
          <Axes frame={df} xLabel="t" />
          <path d={linePath(times, values, df)} fill="none" stroke={INK.highlight} strokeWidth={2.4} />
          <text x={df.left + 6} y={df.top + 10} fontSize={11} fill={INK.dim}>
            drag to draw
          </text>
        </svg>
        <svg viewBox={`0 0 ${pf.width} ${pf.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Spread in time against spread in frequency, with the forbidden region below the hyperbola shaded">
          <path d={forbidden} fill={INK.error} opacity={0.1} />
          <Axes frame={pf} />
          <text x={pf.right} y={pf.bottom + 27} fontSize={10} fill={INK.dim} textAnchor="end">
            σₜ
          </text>
          <text x={pf.left + 4} y={pf.top + 10} fontSize={10} fill={INK.dim}>
            <SvgMathText>{'σ_ω'}</SvgMathText>
          </text>
          <path d={functionPath((s) => Math.min(SMAX * 2, hyper(s)), pf, 300)} fill="none" stroke={INK.exact} strokeWidth={2} />
          <text x={pf.x(1.8)} y={pf.y(hyper(1.8)) - 6} fontSize={10} fill={INK.exact}>
            <SvgMathText>{'σₜ·σ_ω = 1/2 (Gaussians)'}</SvgMathText>
          </text>
          <text x={pf.x(0.35)} y={pf.y(0.35)} fontSize={10} fill={INK.error}>
            forbidden
          </text>
          {tries.map((p, i) => (
            <circle key={i} cx={pf.x(Math.min(SMAX, p.st))} cy={pf.y(Math.min(SMAX, p.sw))} r={3} fill={INK.approx} opacity={0.35 + (0.6 * i) / Math.max(1, tries.length)} />
          ))}
          {ok && <circle cx={pf.x(Math.min(SMAX, res.sigmaT))} cy={pf.y(Math.min(SMAX, res.sigmaW))} r={6} fill={INK.highlight} />}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(res.sigmaT, 3)} label="σₜ" />
          <DemoStat value={fmt(res.sigmaW, 3)} label="σ_ω" />
          <DemoStat value={fmt(res.product, 4)} label="σₜ·σ_ω (at least 0.5)" />
          <DemoStat value={fmt(best, 4)} label="your best so far" tone="emerald" />
        </div>
        <DemoCallout tone={!ok ? 'amber' : res.product < 0.6 ? 'emerald' : undefined}>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => load('gaussian')}>Gaussian</ActionButton>
          <ActionButton onClick={() => load('box')}>Box</ActionButton>
          <ActionButton onClick={() => load('twin')}>Two bumps</ActionButton>
          <ActionButton onClick={() => load('wiggle')}>Jagged</ActionButton>
          <ActionButton onClick={() => setValues(new Float64Array(N))}>Clear</ActionButton>
          <ActionButton onClick={() => setTries([])}>Forget the dots</ActionButton>
        </div>
        <DemoNote>
          The pulse is the piecewise-linear curve through {N} points, dropping to 0 just beyond each end. σₜ is the spread of |f|², and σ<sub>ω</sub> the spread of |F|²,
          computed from ∫|f′|² dt, which is exact for straight segments. Amber dots are your earlier drawings.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
