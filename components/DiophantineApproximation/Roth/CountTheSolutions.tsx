'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { countAbove, ROTH_MU_MIN } from '@/lib/diophantine/roth';
import { INK, disc, drawAxes, drawCurve, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { Frac, NumberPicker } from '../shared/NumberPicker';
import { ROTH_DIGITS, ROTH_NUMBERS, useRothSearch } from './useRothSearch';

/**
 * Every reduced p/q with q up to 10^L whose exponent −log|α − p/q| / log q beats μ, found by brute
 * force below 2²⁰ and among the convergents above it (Legendre’s criterion makes that complete).
 */

const Y_MAX = 4.5;

export function CountTheSolutions() {
  const [id, setId] = useState<NumberId>('cbrt2');
  const [mu, setMu] = useState(2.3);
  const [L, setL] = useState(100);
  const search = useRothSearch(id);
  const inRange = search.solutions.filter((s) => s.log10q <= L);
  const hits = inRange.filter((s) => s.exponent > mu);
  const largest = hits[hits.length - 1];
  const count = countAbove(search.solutions, mu, L);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, L], [2, Y_MAX], { left: 40, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, L, 5), [2, 2.5, 3, 3.5, 4], { xLabel: 'log₁₀ q', yLabel: 'exponent', fmtY: (v) => v.toFixed(1) });
      drawCurve(ctx, plot, [[0, mu], [L, mu]], INK.bound, 1.5, [6, 4]);
      label(ctx, `μ = ${mu.toFixed(2)}`, plot.left + plot.width - 4, plot.y(mu) - 10, INK.bound, 'right');
      for (const s of inRange) {
        const on = s.exponent > mu;
        const colour = on ? (s.convergent ? INK.convergent : INK.semi) : INK.muted;
        disc(ctx, plot.x(s.log10q), plot.y(Math.min(s.exponent, Y_MAX)), on ? 4 : 2.5, colour);
      }
    },
    [inRange, mu, L]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,250px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="Fractions p/q plotted by size of q and the exponent they achieve" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={count} label={`p/q with q ≤ 10^${L} and |α − p/q| < q^(−${mu.toFixed(2)})`} />
          <DemoStat value={search.complete ? 'complete' : 'partial'} label="every q in range covered" tone={search.complete ? 'emerald' : 'amber'} />
          <DemoStat value={largest ? `10^${largest.log10q.toFixed(1)}` : '—'} label="largest q found" />
          <DemoStat value={largest ? largest.exponent.toFixed(4) : '—'} label="its exponent" />
          <div className="col-span-2 text-xs text-muted-foreground">
            largest: {largest ? <Frac p={largest.p} q={largest.q} className="text-foreground" /> : 'none'}
          </div>
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={ROTH_NUMBERS} />
        <LabeledSlider label="exponent μ" min={ROTH_MU_MIN} max={4} step={0.01} value={mu} displayValue={mu.toFixed(2)} onValueChange={setMu} />
        <LabeledSlider label="horizon: q up to 10^L" min={2} max={100} value={L} displayValue={`10^${L}`} onValueChange={setL} />
        <Legend>
          <Key colour={INK.convergent}>convergents beating μ</Key>
          <Key colour={INK.semi}>other fractions beating μ</Key>
          <Key colour={INK.muted}>exponent between 2.05 and μ</Key>
          <Key colour={INK.bound} dashed>
            μ
          </Key>
        </Legend>
        <SolutionsCallout id={id} mu={mu} count={count} largestLog={largest?.log10q} L={L} />
        <DemoNote>
          {NUMBERS[id].label} is computed to {ROTH_DIGITS} certain digits. Below q = 2²⁰ every denominator is tried; above it only convergents can
          satisfy |α − p/q| &lt; q<sup>−μ</sup> &lt; 1/(2q²) (Legendre), and each one is judged exactly from the interval. Fractions are counted in lowest
          terms.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SolutionsCallout({ id, mu, count, largestLog, L }: { id: NumberId; mu: number; count: number; largestLog?: number; L: number }) {
  if (count === 0) {
    return (
      <DemoCallout tone="emerald">
        No fraction with q up to {`10^${L}`} gets within {`q^(−${mu.toFixed(2)})`} of {NUMBERS[id].label}. Roth’s theorem says the count is finite for every μ
        above 2; here, for this μ, the search finds none at all.
      </DemoCallout>
    );
  }
  const lateOnly = largestLog !== undefined && largestLog > 10;
  return (
    <DemoCallout>
      {count} fraction{count === 1 ? '' : 's'} beat exponent {mu.toFixed(2)}, the largest with q ≈ {`10^${(largestLog ?? 0).toFixed(1)}`}.{' '}
      {lateOnly
        ? 'Some solutions appear far out: a large partial quotient makes one convergent unusually good. '
        : `All of them have small q, and between there and 10^${L} nothing else qualifies. `}
      Roth says only finitely many exist for each μ &gt; 2. Lower μ towards 2.05 and watch the count rise: the closer μ is to 2, the more exceptions,
      and nothing in Roth’s proof says where the last one is.
    </DemoCallout>
  );
}
