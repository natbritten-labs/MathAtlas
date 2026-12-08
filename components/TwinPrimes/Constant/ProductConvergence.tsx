'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { C2_DIGITS, TWIN_PRIME_CONSTANT, c2PartialProducts } from '@/lib/twin-primes/hardy-littlewood';
import { INK, disc, drawAxes, drawCurve, makePlot, useCanvas } from '../shared/canvas';

/**
 * C₂ = ∏_{p ≥ 3} (1 − 1/(p − 1)²), one prime at a time up to P. Either the product itself against
 * the true value, or the error on a log scale against the tail estimate 1/(P log P).
 */

type View = 'product' | 'error';

/** Matching digits of the computed value with the reference. */
function agreeingDigits(v: number): number {
  const s = v.toFixed(15);
  let k = 0;
  for (let i = 0; i < s.length && s[i] === C2_DIGITS[i]; i++) if (i >= 2) k++;
  return k;
}

export function ProductConvergence() {
  const [t, setT] = useState(4);
  const P = Math.round(10 ** t);
  const [view, setView] = useState<View>('product');
  const all = useMemo(() => c2PartialProducts(1e7, 600), []);
  const pts = useMemo(() => all.filter((q) => q.p <= P), [all, P]);
  const last = pts[pts.length - 1];
  const error = last ? last.value - TWIN_PRIME_CONSTANT : 0;
  const tail = last ? 1 / (last.p * Math.log(last.p)) : 0;

  const ref = useCanvas(
    (ctx, width, height) => {
      if (view === 'product') {
        const plot = makePlot(width, height, [Math.log10(3), 7], [0.64, 0.76], { left: 56, right: 14, top: 14, bottom: 38 });
        drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [0.66, 0.7, 0.74], { xLabel: 'primes up to P', fmtX: (v) => `10^${v}`, fmtY: (v) => v.toFixed(2) });
        drawCurve(ctx, plot, [[0, TWIN_PRIME_CONSTANT], [7, TWIN_PRIME_CONSTANT]], INK.proved, 1.5, [6, 4]);
        drawCurve(ctx, plot, all.map((q) => [Math.log10(q.p), q.value]), 'rgba(192,132,252,0.25)', 1.5);
        drawCurve(ctx, plot, pts.map((q) => [Math.log10(q.p), q.value]), INK.twin, 2.5);
        if (last) disc(ctx, plot.x(Math.log10(last.p)), plot.y(last.value), 5, INK.twin);
      } else {
        const plot = makePlot(width, height, [Math.log10(3), 7], [-9, 0], { left: 56, right: 14, top: 14, bottom: 38 });
        drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [-8, -6, -4, -2, 0], { xLabel: 'primes up to P', fmtX: (v) => `10^${v}`, fmtY: (v) => `10^${v}` });
        drawCurve(ctx, plot, all.map((q) => [Math.log10(q.p), Math.log10(TWIN_PRIME_CONSTANT / (q.p * Math.log(q.p)))]), INK.prediction, 1.5, [6, 4]);
        drawCurve(ctx, plot, pts.map((q) => [Math.log10(q.p), Math.log10(Math.max(1e-12, q.value - TWIN_PRIME_CONSTANT))]), INK.twin, 2.5);
      }
    },
    [all, pts, view, last]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Partial products of the twin prime constant" />
      <DemoControls>
        <ClientOnly minHeight={60}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={last ? last.value.toFixed(10) : '—'} label={`product over odd primes ≤ ${grouped(last?.p ?? 3)}`} />
            <DemoStat value={TWIN_PRIME_CONSTANT.toFixed(10)} label="C₂" tone="teal" />
            <DemoStat value={error.toExponential(2)} label="still too big by" />
            <DemoStat value={last ? agreeingDigits(last.value) : 0} label="correct decimals" />
          </div>
        </ClientOnly>
        <Legend>
          <Key colour={INK.twin}>the partial product</Key>
          {view === 'product' ? (
            <Key colour={INK.proved} dashed>
              C₂ = 0.6601618…
            </Key>
          ) : (
            <Key colour={INK.prediction} dashed>
              C₂/(P log P), the tail estimate
            </Key>
          )}
        </Legend>
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'product', label: 'the product' },
            { value: 'error', label: 'the error, log scale' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <LabeledSlider label="multiply over the odd primes up to P (log scale)" min={Math.log10(3)} max={7} step={0.01} value={t} displayValue={grouped(P)} onValueChange={setT} />
        <ClientOnly minHeight={40}>
          <DemoCallout>
            {P < 10
              ? `With only the primes up to ${P} the product is ${last?.value.toFixed(4)}: the factor for 3 alone is 1 − 1/4 = 0.75, by far the biggest correction.`
              : `Up to ${grouped(last!.p)} the product is ${last!.value.toFixed(8)}, still ${error.toExponential(1)} above C₂, close to the estimate C₂/(P log P) = ${(TWIN_PRIME_CONSTANT * tail).toExponential(1)} for what the remaining primes take off. Every tenfold increase in P buys roughly one more digit, so 30 digits by brute force would need primes far beyond any sieve. Wrench (1961) got 42 digits by rewriting the product as a fast-converging series of prime zeta values.`}
          </DemoCallout>
        </ClientOnly>
        <DemoNote>Each factor 1 − 1/(p − 1)² is less than 1, so the product only falls. The reference value is from OEIS A005597. OEIS data © The OEIS Foundation, CC BY-SA 4.0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
