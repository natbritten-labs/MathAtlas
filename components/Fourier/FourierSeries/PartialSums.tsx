'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { coefficients, harmonicSize, partialSumAt, rmsError, samplePoints } from '@/lib/fourier/series';
import { DrawSurface, PI_TICKS, SOURCE_OPTIONS, VIEW_TICKS, formatPi, useWave } from './WavePad';

/**
 * Rebuild a wave from its harmonics one at a time: the partial sum in amber over the wave in
 * violet, the newest harmonic in sky blue, and the spectrum of harmonic sizes beside it.
 */

const M = 1024;
const MAX_N = 60;
const W = 600;

export function PartialSums() {
  const wave = useWave('sawtooth', M);
  const [terms, setTerms] = useState(3);

  const xs = useMemo(() => samplePoints(M), []);
  const coefs = useMemo(() => coefficients(wave.samples, MAX_N), [wave.samples]);
  const sum = useMemo(() => partialSumAt(coefs, xs, terms), [coefs, xs, terms]);
  const newest = useMemo(
    () => (terms >= 1 ? Float64Array.from(xs, (x) => coefs.a[terms] * Math.cos(terms * x) + coefs.b[terms] * Math.sin(terms * x)) : null),
    [coefs, xs, terms],
  );
  const sizes = useMemo(() => Array.from({ length: MAX_N + 1 }, (_, n) => harmonicSize(coefs, n)), [coefs]);

  // Energy (mean square) captured, from Parseval: mean of f² = (a₀/2)² + ½Σ(aₙ² + bₙ²).
  const total = wave.samples.reduce((s, v) => s + v * v, 0) / M;
  let captured = (coefs.a[0] / 2) ** 2;
  for (let k = 1; k <= terms; k++) captured += (coefs.a[k] ** 2 + coefs.b[k] ** 2) / 2;
  const share = total > 0 ? Math.min(1, captured / total) : 1;
  const err = rmsError(wave.samples, coefs, terms);

  const top = makeFrame(W, 246, [-Math.PI, Math.PI], [-4, 4], { left: 36, top: 26 });
  const specMax = Math.max(0.2, ...sizes.slice(1)) * 1.1;
  const spec = makeFrame(W, 166, [-0.5, MAX_N + 0.5], [0, specMax], { left: 36, top: 26, bottom: 34 });
  const barW = Math.max(2, (spec.right - spec.left) / (MAX_N + 1) - 2);

  let message: string;
  if (wave.flat) message = 'A flat line is its own average, a₀/2, and needs no harmonics at all.';
  else if (terms === 0) message = `With no harmonics the sum is just the average value of the wave, a₀/2 = ${fmt(coefs.a[0] / 2, 3)}: a flat line.`;
  else if (share > 0.999)
    message = `${terms} harmonics capture ${fmt(share * 100, 2)}% of the wave’s energy. ${
      wave.source === 'square' || wave.source === 'sawtooth' || wave.source === 'pulse'
        ? 'The match is excellent everywhere except right beside the jumps, where the sum still overshoots: see the Gibbs phenomenon.'
        : 'The amber curve is now hard to tell from the violet one.'
    }`;
  else
    message = `${terms} harmonic${terms === 1 ? '' : 's'}: the sum has ${fmt(share * 100, 1)}% of the wave’s energy and an RMS error of ${fmt(err, 3)}. The newest harmonic, in sky blue, has size ${fmt(
      sizes[terms],
      3,
    )}${sizes[terms] < 1e-6 ? ', zero: this wave has no harmonic of that number, so adding it changes nothing' : ''}.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-4">
        <DrawSurface frame={top} onPaint={wave.paint} label="The wave, which you can draw on, with its partial sum">
          <Axes frame={top} xTicks={PI_TICKS} formatX={formatPi} yTicks={VIEW_TICKS} />
          {newest && <path d={linePath(xs, newest, top)} fill="none" stroke={INK.spectrum} strokeWidth={1.2} strokeOpacity={0.8} />}
          <path d={linePath(xs, wave.samples, top)} fill="none" stroke={INK.signal} strokeWidth={2} strokeOpacity={0.8} />
          <path d={linePath(xs, sum, top)} fill="none" stroke={INK.approx} strokeWidth={2.2} />
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.dim}>
            <tspan fill={INK.signal}>wave (drag to draw)</tspan> · <tspan fill={INK.approx}>{`sum of ${terms} harmonics`}</tspan> ·{' '}
            <tspan fill={INK.spectrum}>newest</tspan>
          </text>
        </DrawSurface>
        <svg viewBox={`0 0 ${W} ${spec.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The size of each harmonic, with those in the sum highlighted">
          <Axes frame={spec} xTicks={[0, 10, 20, 30, 40, 50, 60]} yTicks={[]} />
          <text x={spec.right} y={spec.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            harmonic n
          </text>
          {sizes.map((v, n) => (
            <rect
              key={n}
              x={spec.x(n) - barW / 2}
              y={spec.y(v)}
              width={barW}
              height={Math.max(0, spec.y(0) - spec.y(v))}
              fill={n <= terms ? INK.spectrum : INK.muted}
              fillOpacity={n <= terms ? 0.95 : 0.5}
            />
          ))}
          <text x={W - 10} y={16} fontSize={11} textAnchor="end" fill={INK.spectrum}>
            √(aₙ² + bₙ²), the spectrum
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={terms} label="harmonics in the sum" />
          <DemoStat value={`${fmt(share * 100, 1)}%`} label="energy captured" />
          <DemoStat value={fmt(err, 4)} label="RMS error" />
        </div>
        <DemoCallout tone={share > 0.999 ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup aria-label="Wave" options={SOURCE_OPTIONS(['square', 'sawtooth', 'triangle', 'pulse', 'poisson'])} value={wave.source} onValueChange={wave.choose} />
        <LabeledSlider label="number of harmonics N" value={terms} min={0} max={MAX_N} onValueChange={setTerms} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setTerms((t) => Math.min(MAX_N, t + 1))} disabled={terms >= MAX_N}>
            Add a harmonic
          </ActionButton>
          <ActionButton onClick={() => setTerms(0)}>Start again</ActionButton>
          <ActionButton onClick={wave.clear}>Clear the drawing</ActionButton>
        </div>
        <DemoNote>
          The coefficients are integrated from {M} samples of the wave, so a drawing is analysed exactly as you drew it. Energy is the mean of f²; by
          Parseval’s identity each harmonic contributes (aₙ² + bₙ²)/2 of it, and the shares add up to 100%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
