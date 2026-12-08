'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { primesUpTo } from '@/lib/abc/factor';
import { legendreSummary, sieveCount } from '@/lib/twin-primes/twin-sieve';
import { INK, drawAxes, drawCurve, makePlot, useCanvas } from '../shared/canvas';

/**
 * Legendre’s identity for the twin sieve: S(N, y) = Σ μ(d) A_d over every squarefree d built from the
 * primes up to y. Cutting the sum after the d with k prime factors gives Brun’s alternating bounds;
 * the bars show them closing in on the true count.
 */

const PRIMES = primesUpTo(29);

export function LegendreTable() {
  const [t, setT] = useState(5);
  const [k, setK] = useState(6);
  const N = Math.round(10 ** t);
  const y = PRIMES[k - 1];
  const summary = useMemo(() => legendreSummary(N, y), [N, y]);
  const truth = useMemo(() => sieveCount(N, y), [N, y]);
  const [cut, setCut] = useState(2);
  const level = Math.min(cut, summary.truncations.length - 1);
  const bound = summary.truncations[level];

  const ref = useCanvas(
    (ctx, width, height) => {
      const vals = summary.truncations;
      const lo = Math.min(0, ...vals);
      const hi = Math.max(...vals, N * 0.05);
      const plot = makePlot(width, height, [-0.6, vals.length - 0.4], [lo, hi * 1.08], { left: 70, right: 14, top: 14, bottom: 38 });
      const yt = [lo, truth, hi].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);
      drawAxes(ctx, plot, vals.map((_, i) => i), yt, { xLabel: 'stop after d with this many prime factors', fmtY: (v) => grouped(Math.round(v)) });
      drawCurve(ctx, plot, [[-0.6, truth], [vals.length - 0.4, truth]], INK.twin, 2);
      drawCurve(ctx, plot, [[-0.6, summary.mainSum], [vals.length - 0.4, summary.mainSum]], INK.prediction, 1.5, [6, 4]);
      const bw = (plot.width / vals.length) * 0.6;
      vals.forEach((v, i) => {
        const x = plot.x(i) - bw / 2;
        const y0 = plot.y(Math.max(lo, 0));
        const y1 = plot.y(v);
        ctx.fillStyle = i === level ? (i % 2 === 0 ? INK.proved : INK.prime) : i % 2 === 0 ? INK.provedSoft : INK.primeSoft;
        ctx.fillRect(x, Math.min(y0, y1), bw, Math.abs(y1 - y0));
      });
    },
    [summary, truth, level, N]
  );

  const isUpper = level % 2 === 0;
  const exact = level === summary.truncations.length - 1;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Truncated inclusion–exclusion sums against the true sieve count" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(truth)} label={`S(N, ${y}): n ≤ N left by the sieve`} />
          <DemoStat value={summary.mainSum.toFixed(1)} label="main term N∏(1 − ρ(p)/p)" tone="amber" />
          <DemoStat value={grouped(summary.terms)} label="terms in Legendre’s identity" tone="cyan" />
          <DemoStat value={summary.errorSum.toFixed(0)} label="total error in the terms" alarming={summary.errorSum > summary.mainSum} />
        </div>
        <Legend>
          <Key colour={INK.twin}>the true count</Key>
          <Key colour={INK.prediction} dashed>
            main term
          </Key>
          <Key colour={INK.proved}>stopped after an even level: an upper bound</Key>
          <Key colour={INK.prime}>after an odd level: a lower bound</Key>
        </Legend>
        <LabeledSlider label="sieve the numbers up to N (log scale)" min={2} max={6} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <LabeledSlider label="sieve by the first k primes" min={1} max={PRIMES.length} step={1} value={k} displayValue={`${k} (up to ${y})`} onValueChange={setK} />
        <LabeledSlider
          label="stop the inclusion–exclusion after level"
          min={0}
          max={summary.truncations.length - 1}
          step={1}
          value={level}
          onValueChange={setCut}
        />
        <DemoCallout tone={summary.errorSum > summary.mainSum ? 'rose' : undefined}>
          {`Sieving 1 to ${grouped(N)} by the primes up to ${y} leaves ${grouped(truth)} numbers, and Legendre’s ${grouped(summary.terms)} terms add up to exactly that. `}
          {exact
            ? 'With every level included the sum is exact. '
            : `Stopping after level ${level} gives ${grouped(bound)}, ${isUpper ? 'an upper' : 'a lower'} bound (${isUpper ? '≥' : '≤'} ${grouped(truth)}), as Brun’s method guarantees. `}
          {summary.errorSum > summary.mainSum
            ? `But each term is the main term plus a rounding error, and here the errors add up to ${summary.errorSum.toFixed(0)}, more than the main term ${summary.mainSum.toFixed(0)} itself: with so many primes and so small an N, Legendre’s identity is exact but useless for estimating.`
            : `The rounding errors in the terms add up to ${summary.errorSum.toFixed(0)}, small beside the main term ${summary.mainSum.toFixed(0)}, so the main term is a good estimate. Add primes, and the number of terms doubles each time while N stays put.`}
        </DemoCallout>
        <DemoNote>
          A<sub>d</sub> counts the n ≤ N with d | n(n + 2), exactly, by the Chinese remainder theorem. Each A<sub>d</sub> differs from ρ(d)N/d by less than ρ(d), with ρ(2) = 1
          and ρ(p) = 2 for odd p, so the errors can total as much as 2 · 3<sup>π(y) − 1</sup>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
