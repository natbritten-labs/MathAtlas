'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { sampleHeatBathTrace } from '@/lib/qft/lattice-gauge';
import { makeRng, type Rng } from '@/lib/qft/numerics';
import { metropolisLink, traceDensity } from '@/lib/yang-mills/lattice';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const BINS = 40;
const TOTAL = 60_000;
const SHOWN = 160;

interface Draws {
  method: 'heat' | 'metropolis';
  alpha: number;
  size: number;
  rng: Rng;
  link: number[];
  bins: number[];
  drawn: number;
  accepted: number;
  sum: number;
  recent: number[];
}

function step(s: Draws): boolean {
  for (let k = 0; k < 150; k++) {
    let a0: number;
    if (s.method === 'heat') {
      a0 = sampleHeatBathTrace(s.alpha, s.rng);
      s.accepted++;
    } else {
      if (metropolisLink(s.link, s.alpha, s.size, s.rng)) s.accepted++;
      a0 = s.link[0];
    }
    s.bins[Math.min(BINS - 1, Math.max(0, Math.floor(((a0 + 1) / 2) * BINS)))]++;
    s.sum += a0;
    s.drawn++;
    if (s.recent.length < SHOWN) s.recent.push(a0);
  }
  return s.drawn < TOTAL;
}

/** Redraw one link many times in a fixed background, by two algorithms, against the exact density. */
export function OneLink() {
  const ref = useRef<HTMLDivElement>(null);
  const [method, setMethod] = useState<'heat' | 'metropolis'>('metropolis');
  const [alpha, setAlpha] = useState(6);
  const [size, setSize] = useState(0.15);
  const { sim } = useSimulation<Draws>(
    ref,
    `${method}-${alpha}-${size}`,
    () => ({ method, alpha, size, rng: makeRng(17), link: [-0.6, 0.8, 0, 0], bins: new Array<number>(BINS).fill(0), drawn: 0, accepted: 0, sum: 0, recent: [] }),
    step,
    { slice: 0, every: 60 },
  );
  const exact = Array.from({ length: 201 }, (_, i) => [-1 + i / 100, traceDensity(-1 + i / 100, alpha)] as const);
  let mean = 0;
  for (let i = 0; i < 2000; i++) {
    const a = -1 + (i + 0.5) / 1000;
    mean += (a * traceDensity(a, alpha)) / 1000;
  }
  const top = Math.max(1, ...exact.map((p) => p[1])) * 1.25;
  const accept = sim.accepted / Math.max(1, sim.drawn);

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="Histogram of the redrawn link against the exact density"
          x={[-1, 1]}
          y={[0, top]}
          xLabel="half the trace of the link, measured from its best value"
          yLabel="probability density"
          height={290}
          series={[
            { kind: 'bars', color: C.sampled, name: 'draws', points: sim.bins.map((n, i) => [-1 + ((i + 0.5) * 2) / BINS, (n / Math.max(1, sim.drawn)) * (BINS / 2)]) },
            { kind: 'line', color: C.exact, name: 'exact', points: exact },
          ]}
        />
        <Chart
          label="The first draws in order"
          x={[0, SHOWN]}
          y={[-1, 1.05]}
          xLabel="number of the draw"
          yLabel="half the trace, draw by draw"
          height={290}
          series={[{ kind: 'line', color: C.sampled, name: `first ${SHOWN} draws`, points: sim.recent.map((a, i) => [i, a]), width: 1.4 }]}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Algorithm" options={[{ value: 'metropolis', label: 'Metropolis: propose, then accept or refuse' }, { value: 'heat', label: 'Heat bath: draw directly' }] as const} value={method} onValueChange={setMethod} itemClassName="h-auto min-h-8 whitespace-normal py-1 text-left" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Pull α of the surrounding links" value={alpha} displayValue={alpha.toFixed(1)} min={0} max={20} step={0.5} onValueChange={setAlpha} />
          {method === 'metropolis' && <LabeledSlider label="Size of a proposed change" tone="emerald" value={size} displayValue={size.toFixed(2)} min={0.02} max={2} step={0.01} onValueChange={setSize} />}
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={(sim.sum / Math.max(1, sim.drawn)).toFixed(3)} label={`mean of ${sim.drawn.toLocaleString('en-GB')} draws`} tone="emerald" />
          <DemoStat value={mean.toFixed(3)} label="exact mean" tone="emerald" />
          <DemoStat value={`${Math.round(100 * accept)}%`} label="proposals accepted" tone="amber" />
        </div>
        <DemoCallout>
          {method === 'heat' ? (
            <><strong>Every draw is fresh.</strong> For SU(2) the sum of the neighbouring staples is itself a multiple of an SU(2) matrix, so the exact distribution of one link has a single number in it, α. Michael Creutz used this in 1979.</>
          ) : accept > 0.85 && size >= 0.4 ? (
            <><strong>The neighbours hardly pull, so almost any proposal will do.</strong> At α = 0 nothing is ever refused, and the link is a random element of SU(2). Raise α to see refusals.</>
          ) : accept > 0.85 ? (
            <><strong>Nearly everything is accepted, because nearly nothing changes.</strong> The trace on the right creeps, and neighbouring draws repeat the same news. Try a bigger step.</>
          ) : accept < 0.2 ? (
            <><strong>Most proposals are refused.</strong> The trace on the right has long flat stretches where the link did not move. Try a smaller step.</>
          ) : (
            <><strong>A sensible step.</strong> About {Math.round(accept * 100)}% of proposals are accepted and the trace wanders quickly. The histogram reaches the same green curve whatever the step, given time.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
