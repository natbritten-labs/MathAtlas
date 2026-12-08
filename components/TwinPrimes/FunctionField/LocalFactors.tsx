'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { irreducibleCount, singularSeries, singularSeriesPartials } from '@/lib/twin-primes/function-field';
import { TWIN_PRIME_CONSTANT } from '@/lib/twin-primes/hardy-littlewood';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The polynomial twin constant S_q = ∏_P (1 − 2/|P|)/(1 − 1/|P|)², built degree by degree. Each
 * prime P of degree d contributes the same local factor as an integer prime of size q^d.
 */

const QS = [2, 3, 5, 7, 11, 101] as const;
const DEG = 12;

export function LocalFactors() {
  return (
    <ClientOnly minHeight={520}>
      <LocalFactorsInner />
    </ClientOnly>
  );
}

function LocalFactorsInner() {
  const [q, setQ] = useState<(typeof QS)[number]>(3);
  const partials = useMemo(() => singularSeriesPartials(q, DEG), [q]);
  const S = singularSeries(q);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, DEG + 0.5], [0, 1.05], { left: 48, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, Array.from({ length: DEG }, (_, i) => i + 1), [0, 0.25, 0.5, 0.75, 1], { xLabel: 'primes P of degree ≤ d included' });
      drawCurve(ctx, plot, [[0.5, TWIN_PRIME_CONSTANT], [DEG + 0.5, TWIN_PRIME_CONSTANT]], INK.data, 1.5, [4, 4]);
      label(ctx, 'C₂ for the integers', plot.x(DEG), plot.y(TWIN_PRIME_CONSTANT) - 10, INK.data, 'right');
      drawCurve(ctx, plot, [[0.5, S], [DEG + 0.5, S]], INK.prediction, 1.5, [6, 4]);
      drawCurve(ctx, plot, partials.map((v, i) => [i + 1, v]), INK.twin, 2);
      partials.forEach((v, i) => disc(ctx, plot.x(i + 1), plot.y(v), 4, INK.twin));
    },
    [partials, S]
  );

  const d1 = q > 2 ? ((1 - 2 / q) / (1 - 1 / q) ** 2) ** q : 0;
  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Partial products of the polynomial twin constant" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={S.toFixed(6)} label={<>S<sub>{q}</sub>, the twin constant over F<sub>{q}</sub></>} tone="amber" />
          <DemoStat value={q > 2 ? d1.toFixed(4) : '0'} label={`from the ${q} linear primes T + c`} />
          <DemoStat value={grouped(irreducibleCount(q, 2))} label="primes of degree 2" tone="cyan" />
          <DemoStat value={TWIN_PRIME_CONSTANT.toFixed(6)} label="C₂ for the integers" tone="orange" />
        </div>
        <OptionGroup aria-label="Field size q" options={QS.map((v) => ({ value: v, label: `q = ${v}` }))} value={q} onValueChange={setQ} />
        <Legend>
          <Key colour={INK.twin}>partial product</Key>
          <Key colour={INK.prediction} dashed>
            S<sub>q</sub>
          </Key>
          <Key colour={INK.data} dashed>
            C₂
          </Key>
        </Legend>
        <DemoCallout tone="amber">
          {q === 2
            ? 'Over F₂ the product is 0. There are only two linear primes, T and T + 1, and for any f one of f(0), f(0) + 1 is 0, so T divides f or f + 1, and twins f, f + 1 cannot both be irreducible beyond degree 1. It is the polynomial version of why p, p + 2, p + 4 are never all prime after 3, 5, 7: a small prime always divides one of them.'
            : `The ${q} linear primes T + c each contribute (1 − 2/${q})/(1 − 1/${q})², the chance that neither f nor f + 1 is divisible by them, over the chance if the two were independent; together ${d1.toFixed(4)}. Higher degrees matter less and less, and the product settles at ${S.toFixed(6)} within a few degrees. ${
                q >= 11 ? 'As q grows the local corrections vanish and S_q tends to 1: in a huge field, f and f + 1 behave almost independently.' : ''
              } The integer C₂ is built the same way, prime by prime.`}
        </DemoCallout>
        <DemoNote>S<sub>q</sub> = ∏<sub>P</sub> (1 − 2/|P|)/(1 − 1/|P|)² over monic irreducibles P, grouped by degree d, with |P| = q<sup>d</sup> and Gauss’s count of how many there are.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
