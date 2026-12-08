'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { leastPrimeFactors, linearSieveFunctions, sampleAt, siftedCounts, type SiftedPoint } from '@/lib/twin-primes/parity';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { PARITY } from './colours';
import { useOmegaTable } from './useOmegaTable';

/**
 * Sift 1..x by the primes below z = x^(1/s) and compare the survivors with x·∏(1 − 1/p), the
 * count a sieve expects. The linear sieve’s best bounds f(s) and F(s) are drawn with Buchstab’s
 * true value for the integers; the two parity halves of Selberg’s example sit on the bounds.
 */

const SIZES = [10_000, 100_000, 1_000_000] as const;
const S_MAX = 6;
const FNS = linearSieveFunctions(S_MAX, 0.002);
const SAMPLES = Array.from({ length: 101 }, (_, i) => 1 + (i * (S_MAX - 1)) / 100);

export function SieveBounds() {
  const [x, setX] = useState<(typeof SIZES)[number]>(1_000_000);
  const [s, setS] = useState(2);
  const table = useOmegaTable(1_000_000);
  const omega = table.omega;
  const lpf = useMemo(() => (omega ? leastPrimeFactors(1_000_000) : null), [omega]);
  const points = useMemo(() => (omega && lpf ? siftedCounts(lpf, omega, x, SAMPLES) : null), [omega, lpf, x]);
  const here: SiftedPoint | null = useMemo(() => (omega && lpf ? siftedCounts(lpf, omega, x, [s])[0] : null), [omega, lpf, x, s]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, S_MAX], [0, 2.4], { left: 52, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6], [0, 0.5, 1, 1.5, 2], {
        xLabel: 's, sifting by the primes below x^(1/s)',
        yLabel: 'survivors ÷ expected',
        fmtY: (v) => v.toFixed(1),
      });
      drawCurve(ctx, plot, FNS.s.map((v, i) => [v, FNS.F[i]]), INK.proved, 2);
      drawCurve(ctx, plot, FNS.s.map((v, i) => [v, FNS.f[i]]), INK.proved, 2, [3, 3]);
      drawCurve(ctx, plot, FNS.s.map((v, i) => [v, FNS.truth[i]]), INK.prediction, 1.5, [6, 4]);
      if (points) {
        const pts = (key: 'all' | 'even' | 'odd') =>
          points.map((p) => [p.s, key === 'all' ? p.all / p.expected : p[key] / (p.expected / 2)] as [number, number]);
        drawCurve(ctx, plot, pts('odd'), PARITY.odd, 2);
        drawCurve(ctx, plot, pts('even'), PARITY.even, 2);
        drawCurve(ctx, plot, pts('all'), INK.prime, 2.5);
      } else {
        label(ctx, 'building the table of Ω(n)…', plot.left + 12, plot.top + 14, INK.dim);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(plot.x(s), plot.top);
      ctx.lineTo(plot.x(s), plot.top + plot.height);
      ctx.stroke();
      label(ctx, 'F(s)', plot.x(1.15), plot.y(Math.min(2.3, sampleAt(FNS, 'F', 1.15))) + 12, INK.proved);
      label(ctx, 'f(s)', plot.x(2.6), plot.y(sampleAt(FNS, 'f', 2.6)) + 12, INK.proved);
    },
    [points, s]
  );

  const F = sampleAt(FNS, 'F', s);
  const f = sampleAt(FNS, 'f', s);
  const ratio = here ? here.all / here.expected : null;
  const oddRatio = here ? here.odd / (here.expected / 2) : null;
  const evenRatio = here ? here.even / (here.expected / 2) : null;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[320px] w-full sm:h-[360px]" role="img" aria-label="Sifted counts against the linear sieve bounds" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={here ? grouped(here.all) : '—'} label={`survivors up to ${grouped(x)}`} tone="cyan" />
          <DemoStat value={here ? grouped(Math.round(here.expected)) : '—'} label="expected, x·∏(1 − 1/p)" tone="amber" />
          <DemoStat value={`${f.toFixed(3)} – ${F.toFixed(3)}`} label="what any sieve can guarantee, f(s) to F(s)" tone="teal" />
          <DemoStat value={here ? `z = ${grouped(Math.ceil(here.z))}` : '—'} label="sifting primes below z" />
        </div>
        <OptionGroup aria-label="x" options={SIZES.map((v) => ({ value: v, label: `x = ${grouped(v)}` }))} value={x} onValueChange={setX} />
        <LabeledSlider label="sifting level s" min={1} max={S_MAX} step={0.01} value={s} displayValue={s.toFixed(2)} onValueChange={setS} />
        <Legend>
          <Key colour={INK.prime}>all integers</Key>
          <Key colour={PARITY.odd}>Ω odd half</Key>
          <Key colour={PARITY.even}>Ω even half</Key>
          <Key colour={INK.proved}>sieve bounds F, f</Key>
          <Key colour={INK.prediction} dashed>
            Buchstab’s limit
          </Key>
        </Legend>
        <DemoCallout>
          {ratio === null || oddRatio === null || evenRatio === null
            ? 'Building a table of Ω(n)…'
            : s < 2
              ? `Below s = 2 the sifting primes go past √x, so the survivors are primes above z and 1. Upper bound F(s) = ${F.toFixed(2)}, lower bound 0. The odd half carries everything (ratio ${oddRatio.toFixed(2)}), the even half only the number 1.`
              : s < 3
                ? `At s = ${s.toFixed(2)} the integers come out at ${ratio.toFixed(3)} of the expected count; Buchstab’s ${sampleAt(FNS, 'truth', s).toFixed(3)} is the limit as x grows, and it is approached slowly. The best a sieve can promise is between f(s) = ${f.toFixed(3)} and F(s) = ${F.toFixed(3)}, and Selberg’s halves show why it cannot do better: the odd half sits near the top (${oddRatio.toFixed(2)}), the even half near the bottom (${evenRatio.toFixed(2)}), and both look identical to the sieve.${s <= 2.05 ? ' At s = 2 the lower bound is exactly 0: a sieve cannot prove that a single prime survives.' : ''}`
                : `At s = ${s.toFixed(2)} the sifting is light and the bounds close in: f = ${f.toFixed(3)}, F = ${F.toFixed(3)}, and all three curves are near 1. Sieves are good at counting numbers with no small factors, and bad exactly when the survivors must be primes.`}
        </DemoCallout>
        <DemoNote>
          Halves are measured against half the expected count. F and f come from the delay equations (sF)′ = f(s − 1), (sf)′ = F(s − 1) with sF = 2e<sup>γ</sup> on
          [1, 3] and f = 0 on [1, 2]; the counts are exact, by a table of least prime factors.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
