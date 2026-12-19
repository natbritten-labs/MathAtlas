'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { advanceSu2Sim, loopEstimate, makeLoopSeries, makeSu2Sim, recordLoops, su2LoopAverages, type LoopSeries, type Su2Sim } from '@/lib/qft/lattice-gauge';
import { planeLoop, torusLoop } from '@/lib/yang-mills/two-d';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { SliceView } from '../shared/SliceView';
import { useSimulation } from '../shared/useSimulation';

const CAP = 3000;
const WARM = 60;

interface Run {
  sim: Su2Sim;
  series: LoopSeries;
}

function step(run: Run): boolean {
  while (!advanceSu2Sim(run.sim, 1024));
  if (run.sim.updates > WARM) recordLoops(run.series, su2LoopAverages(run.sim.lat, run.sim.links, run.series.maxLen));
  return run.series.count < CAP;
}

/** Two-dimensional SU(2) on a torus: every rectangular loop, simulated and exact. */
export function ExactLoops() {
  const ref = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(4);
  const [size, setSize] = useState('6');
  const L = Number(size);
  const max = Math.min(5, L - 1);
  const { sim: run } = useSimulation<Run>(ref, `${beta}-${size}`, () => ({ sim: makeSu2Sim([L, L], beta, 12, 'hot'), series: makeLoopSeries(max, CAP) }), step);
  const total = L * L;
  const loops = [];
  for (let r = 1; r <= max; r++) {
    for (let t = r; t <= max; t++) {
      const e = loopEstimate(run.series, r, t);
      if (Number.isFinite(e.value)) loops.push({ r, t, area: r * t, ...e, exact: torusLoop(beta, r * t, total) });
    }
  }
  const worst = loops.reduce((m, x) => Math.max(m, Math.abs(x.value - x.exact) / x.error), 0);
  const flat = loops.find((x) => x.r === 1 && x.t === 4);
  const square = loops.find((x) => x.r === 2 && x.t === 2);
  const areas = Array.from({ length: total + 1 }, (_, a) => a);

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-[2fr_3fr]">
        <SliceView lat={run.sim.lat} links={run.sim.links} height={290} />
        <Chart
          label="Average Wilson loops against area"
          x={[0, total]}
          y={[0, 1]}
          xLabel="area of the loop, in plaquettes"
          yLabel="average loop"
          height={320}
          series={[
            { kind: 'line', color: C.open, name: 'exact, infinite plane', points: areas.map((a) => [a, planeLoop('wilson', beta, a)]), dashed: true },
            { kind: 'line', color: C.exact, name: 'exact, this torus', points: areas.map((a) => [a, torusLoop(beta, a, total)]) },
            { kind: 'dots', color: C.sampled, name: 'simulated rectangles', points: loops.map((x) => [x.area, x.value]), errors: loops.map((x) => x.error) },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Coupling β" value={beta} displayValue={beta.toFixed(1)} min={0.5} max={12} step={0.5} onValueChange={setBeta} />
        <OptionGroup aria-label="Size of the torus" options={['4', '6', '10'].map((v) => ({ value: v, label: `${v} × ${v}` }))} value={size} onValueChange={setSize} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={flat ? flat.value.toFixed(4) : '–'} label="1 × 4 loop" tone="emerald" />
          <DemoStat value={square ? square.value.toFixed(4) : '…'} label="2 × 2 loop" tone="emerald" />
          <DemoStat value={loops.length ? worst.toFixed(1) : '…'} label="largest error, in standard errors" tone="amber" />
        </div>
        <DemoCallout>
          {run.series.count < 100 ? (
            <><strong>Collecting loops.</strong> Nothing in the green curve was fitted: it is a sum over the representations of SU(2).</>
          ) : L < 10 && beta > 5 ? (
            <><strong>The torus is small enough to notice.</strong> A large loop can also be spanned by the surface on its outside, so the green curve turns up again as the area nears {total}. The simulation follows it.</>
          ) : (
            <><strong>Only the area matters.</strong> The 1 × 4 and 2 × 2 loops have different perimeters and the same average. That happens in two dimensions and in no other.</>
          )}
        </DemoCallout>
        <DemoNote>{run.series.count.toLocaleString('en-GB')} of {CAP.toLocaleString('en-GB')} fields measured. Loops of sides up to {max}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
