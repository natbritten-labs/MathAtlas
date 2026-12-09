'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { analysePair, isCandidate, lastCandidate, nearMisses } from '@/lib/skolem/baker';
import { analyseDominant, zerosBelow } from '@/lib/skolem/dominant';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { RecurrenceEditor, specOf, type RecurrenceSpec } from '../shared/RecurrenceEditor';
import { num } from '../shared/format';

/**
 * Near misses: how many digits the cosine in u(n) ≈ 2|c||λ|ⁿcos(nθ + φ) sheds at each n, against
 * the number a zero would need, which grows linearly. Zeros sit exactly where the points reach the
 * line.
 */

const PRESETS = ['berstel', 'bavencoffe-4', 'bavencoffe-5'];

export function NearMisses() {
  const [spec, setSpec] = useState<RecurrenceSpec>(specOf('berstel'));
  const [count, setCount] = useState(80);
  const rec = useMemo(() => makeRecurrence(spec.coeffs, spec.init), [spec]);
  const pa = useMemo(() => analysePair(rec), [rec]);
  const kind = useMemo(() => (pa ? 'conjugate-pair' : analyseDominant(rec).kind), [rec, pa]);
  const misses = useMemo(() => (pa ? nearMisses(pa, count) : []), [pa, count]);
  const zeros = useMemo(() => zerosBelow(rec, count).zeros, [rec, count]);
  const last = lastCandidate(misses);
  const extra = misses.filter((m) => isCandidate(m) && !zeros.includes(m.n)).map((m) => m.n);
  const margin = misses.length && last < count - 1 ? Math.min(...misses.slice(last + 1).map((m) => m.need - m.closeness)) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      if (!pa) {
        label(ctx, 'No single dominant complex pair here', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const needs = misses.map((m) => m.need).filter(Number.isFinite);
      const hi = Math.max(3, ...needs) + 1;
      const lo = Math.min(-0.5, ...needs) - 0.5;
      const plot = makePlot(width, height, [0, count], [lo, hi], { left: 44, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, count, 6), niceTicks(lo, hi, 5), { xLabel: 'n', yLabel: 'digits' });
      drawCurve(
        ctx,
        plot,
        misses.map((m) => [m.n, m.need] as [number, number]),
        INK.dominant,
        2.5
      );
      for (const m of misses) {
        const y = plot.y(Math.min(m.closeness, hi - 0.2));
        const cand = isCandidate(m);
        if (zeros.includes(m.n)) {
          disc(ctx, plot.x(m.n), y, 5, INK.zero);
        } else disc(ctx, plot.x(m.n), y, cand ? 4 : 2.4, cand ? INK.term : 'rgba(251, 191, 36, 0.55)');
      }
    },
    [pa, misses, zeros, count]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[280px] w-full rounded"
          role="img"
          aria-label="For each n, how many digits of smallness the cosine reaches, against the straight line of digits that a zero would need; zeros are where the points reach the line"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pa ? num(pa.rho, 4) : '–'} label="ρ = next modulus ÷ |λ|" tone="cyan" />
          <DemoStat value={pa ? `${num(pa.theta / Math.PI, 5)}π` : '–'} label="θ = arg λ" tone="cyan" />
          <DemoStat value={zeros.length ? zeros.join(', ') : 'none'} label={`zeros below ${count}`} tone="rose" />
          <DemoStat value={margin !== null ? num(margin, 3) : '–'} label="closest later approach: digits short of the line" />
        </div>
      </div>
      <DemoControls>
        <RecurrenceEditor value={spec} onChange={setSpec} presets={PRESETS} orders={[3, 4, 5]} coeffRange={9} initRange={9} />
        <LabeledSlider label="n up to" min={20} max={1000} step={10} value={count} onValueChange={setCount} />
        <Legend>
          <Key colour={INK.term}>−log₁₀|cos(nθ + φ)|: how close the angle comes to an odd multiple of π/2</Key>
          <Key colour={INK.dominant}>what a zero at n would need</Key>
          <Key colour={INK.zero}>zeros of u</Key>
        </Legend>
        <NearCallout hasPair={!!pa} kind={kind} last={last} zeros={zeros} extra={extra} count={count} margin={margin} />
        <DemoNote>
          With λ = |λ|e<sup>iθ</sup> the dominant root and c = |c|e<sup>iφ</sup> its coefficient, u(n) = 2|c||λ|ⁿcos(nθ + φ) + R(n) with |R(n)| ≤ B(n), the sum of the other
          parts’ sizes. So u(n) = 0 forces |cos(nθ + φ)| ≤ B(n)/(2|c||λ|ⁿ): the line is log₁₀ of the right side’s reciprocal, and grows like n·log₁₀(1/ρ). With a
          single smaller root the bound is exact, so a zero sits on the line itself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function NearCallout({
  hasPair,
  kind,
  last,
  zeros,
  extra,
  count,
  margin,
}: {
  hasPair: boolean;
  kind: string;
  last: number;
  zeros: number[];
  extra: number[];
  count: number;
  margin: number | null;
}) {
  if (!hasPair) {
    return (
      <DemoCallout tone="violet">
        {kind === 'single-real'
          ? 'A single real root dominates here, so the sequence is eventually nonzero by the threshold argument of Dominant Roots. Pick a preset with a dominant complex pair.'
          : 'This recurrence has no single dominant complex pair (it may have a tie of three or more roots, or be degenerate). Pick one of the presets.'}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone={extra.length ? 'amber' : 'cyan'}>
      The line climbs steadily, but the points do not: an angle nθ + φ lands near an odd multiple of π/2 only now and then, and only polynomially close. Every zero
      is a point that reaches the line{zeros.length ? ` (n = ${zeros.join(', ')})` : ''}
      {extra.length ? `, and the points at n = ${extra.slice(0, 6).join(', ')} reach it too without being zeros: the bound on the rest is not tight for them` : ''}.
      {last >= 0 && last < count - 1 && margin !== null
        ? ` After n = ${last} no point up to ${count} comes within ${num(margin, 2)} digits of the line.`
        : ''}{' '}
      But a picture up to {count} proves nothing about n = 10⁹: an angle can come arbitrarily close to π/2. The question is how close, as a function of n.
    </DemoCallout>
  );
}
