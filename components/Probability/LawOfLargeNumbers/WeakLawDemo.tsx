'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { checkpoints, coinMeanPaths } from '@/lib/probability/limits';
import { binomialDeviation, chebyshevBound } from '@/lib/probability/variance';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend, LineChart } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * The weak law, measured. Hundreds of people each flip a coin up to 5,000 times and track their
 * share of heads. At any n, what fraction of them are more than ε away from p? The exact answer
 * is a binomial tail; Chebyshev's inequality bounds it by p(1 − p)/(nε²). Both go to 0.
 */

const PATHS = 300;
const SHOWN = 40;
const MAX_N = 5000;
const MARKS = checkpoints(MAX_N, 160);

export function WeakLawDemo() {
  const [p, setP] = useState(0.5);
  const [eps, setEps] = useState(0.05);
  const [pos, setPos] = useState(60);
  const [seed, setSeed] = useState(1);
  const markIndex = Math.min(MARKS.length - 1, Math.round((pos / 100) * (MARKS.length - 1)));
  const n = MARKS[markIndex];

  const rows = useMemo(() => coinMeanPaths(mulberry32(seed * 104729 + Math.round(p * 100)), p, MARKS, PATHS), [seed, p]);
  const outside = rows.filter((r) => !(Math.abs(r[markIndex] - p) < eps - 1e-12)).length / PATHS;
  const exact = binomialDeviation(n, p, eps);
  const sd = Math.sqrt(p * (1 - p));
  const cheb = Math.min(1, chebyshevBound(eps / (sd / Math.sqrt(n))));

  const series = rows.slice(0, SHOWN).map((r) => ({
    points: r.map((v, i) => [MARKS[i], v] as [number, number]),
    colour: INK.sim,
    width: 1,
    opacity: 0.35,
  }));

  let callout = `After ${int(n)} flips, ${pct(outside)} of ${PATHS} simulated people have a share of heads outside ${p.toFixed(2)} ± ${eps.toFixed(3)}. The exact chance, a binomial tail, is ${pct(exact, 2)}.`;
  callout +=
    cheb < 1
      ? ` Chebyshev’s inequality guarantees at most ${pct(cheb, 1)}: a cruder bound, but it is enough to prove the weak law, since it falls like 1/n.`
      : ' Chebyshev’s bound is still above 100% here, so it says nothing yet; it only bites once n is larger than p(1 − p)/ε².';
  if (exact < 0.01) callout += ' Almost nobody is outside the band now. That is the weak law: for any fixed ε, the chance of being off by ε goes to 0.';

  return (
    <DemoFrame>
      <ChartPanel>
        <LineChart
          series={series}
          xDomain={[1, MAX_N]}
          yDomain={[Math.max(0, p - 0.35), Math.min(1, p + 0.35)]}
          logX
          band={{ y0: p - eps, y1: p + eps, colour: INK.exact }}
          refs={[{ y: p, colour: INK.exact, label: `p = ${p.toFixed(2)}` }]}
          xLabel="flips n (log scale)"
          yLabel="share of heads"
          formatY={(v) => v.toFixed(1)}
          label={`Running share of heads for ${SHOWN} people, with the band p ± ε.`}
        >
          {({ x, box }) => <line x1={x(n)} x2={x(n)} y1={box.top} y2={box.bottom} stroke={INK.pick} strokeDasharray="4 3" strokeWidth={1.5} />}
        </LineChart>
        <Legend
          items={[
            { colour: INK.sim, label: `${SHOWN} of the ${PATHS} people` },
            { colour: INK.exact, label: 'band p ± ε' },
            { colour: INK.pick, label: 'n' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Flips n" value={pos} min={0} max={100} step={1} displayValue={int(n)} onValueChange={setPos} />
          <LabeledSlider label="Band half-width ε" value={eps} min={0.01} max={0.2} step={0.005} displayValue={eps.toFixed(3)} onValueChange={setEps} />
          <LabeledSlider label="Chance of heads p" value={p} min={0.05} max={0.95} step={0.05} displayValue={p.toFixed(2)} onValueChange={setP} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New people</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(outside)} label="simulated, outside the band" />
          <DemoStat value={pct(exact, 2)} label="exact chance" tone="cyan" />
          <DemoStat value={cheb < 1 ? pct(cheb) : '≥ 100%'} label="Chebyshev bound" tone="fuchsia" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A share exactly on the edge of the band counts as outside. The exact value sums the binomial probabilities of every head count that far from np.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
