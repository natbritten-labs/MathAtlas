'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { INK, drawAxes, makePlot, useCanvas } from '../shared/canvas';
import { CHEN_MAX, useChenTable } from './useChenTable';

/**
 * How many prime factors does p + 2 have, for the primes p up to x? Compare with Ω(n) for all n.
 * Twin primes are the bar at 1, Chen adds the bar at 2.
 */

export function OmegaShift() {
  const data = useChenTable();
  const [t, setT] = useState(6);
  const x = Math.round(10 ** t);
  const shifted = useMemo(() => (data.omega ? data.shifted(x) : null), [data.omega, x]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => (data.omega ? data.all(x) : null), [data.omega, x]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = shifted ? shifted.reduce((a, b) => a + b, 0) : 0;
  const totalAll = all ? all.reduce((a, b) => a + b, 0) : 0;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.4, 8.6], [0, 0.45], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7, 8], [0, 0.1, 0.2, 0.3, 0.4], {
        xLabel: 'number of prime factors, with repetition',
        fmtY: (v) => `${Math.round(v * 100)}%`,
        fmtX: (v) => (v === 8 ? '8+' : String(v)),
      });
      if (!shifted || !all) return;
      const bw = (plot.width / 8.2) * 0.36;
      for (let k = 1; k <= 8; k++) {
        const a = all[k] / Math.max(1, totalAll);
        const s = shifted[k] / Math.max(1, total);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.fillRect(plot.x(k) - bw - 1, plot.y(Math.min(0.45, a)), bw, plot.y(0) - plot.y(Math.min(0.45, a)));
        ctx.fillStyle = k === 1 ? INK.twin : k === 2 ? INK.chen : INK.prime;
        ctx.fillRect(plot.x(k) + 1, plot.y(Math.min(0.45, s)), bw, plot.y(0) - plot.y(Math.min(0.45, s)));
      }
    },
    [shifted, all, total, totalAll]
  );

  const share = (k: number) => (shifted ? shifted[k] / Math.max(1, total) : 0);
  const meanAll = all ? all.reduce((acc, c, k) => acc + c * k, 0) / Math.max(1, totalAll) : 0;
  const mean = shifted ? shifted.reduce((acc, c, k) => acc + c * k, 0) / Math.max(1, total) : 0;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Distribution of the number of prime factors of p + 2" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${(share(1) * 100).toFixed(1)}%`} label="p + 2 prime (twins)" />
          <DemoStat value={`${(share(2) * 100).toFixed(1)}%`} label="p + 2 = q·r" tone="emerald" />
          <DemoStat value={`${((1 - share(1) - share(2)) * 100).toFixed(1)}%`} label="three or more factors" tone="cyan" />
          <DemoStat value={mean.toFixed(2)} label="average Ω(p + 2)" tone="cyan" />
        </div>
        <LabeledSlider label="primes p up to x (log scale)" min={2} max={Math.log10(CHEN_MAX)} step={0.01} value={t} displayValue={grouped(x)} onValueChange={setT} />
        <Legend>
          <Key colour={INK.twin}>Ω(p + 2) = 1</Key>
          <Key colour={INK.chen}>Ω(p + 2) = 2</Key>
          <Key colour={INK.prime}>Ω(p + 2) ≥ 3</Key>
          <Key colour="rgba(148, 163, 184, 0.6)">Ω(n), all n ≤ x</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {shifted
            ? `For the ${grouped(total)} primes up to ${grouped(x)}, p + 2 is prime ${(share(1) * 100).toFixed(1)}% of the time and a product of two primes ${(share(2) * 100).toFixed(1)}% of the time. Chen’s theorem covers the purple and emerald bars together; the twin prime conjecture is the purple bar alone. The distribution drifts right as x grows, slowly, because the typical number of prime factors grows like log log x. The average for p + 2 is ${mean.toFixed(2)}, against ${meanAll.toFixed(2)} for all n: p + 2 is odd, so it never has a factor of 2.`
            : 'Building a table of Ω(n)…'}
        </DemoCallout>
        <DemoNote>Grey bars: Ω(n) for every n from 2 to x. Coloured bars: Ω(p + 2) for the primes p ≤ x.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
