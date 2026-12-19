'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { advanceSu2Sim, makeSu2Sim, su2AveragePlaquette, su2RandomGaugeTransform, type Su2Sim } from '@/lib/qft/lattice-gauge';
import { makeRng } from '@/lib/qft/numerics';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { HeatKey, SliceView } from '../shared/SliceView';
import { useSimulation } from '../shared/useSimulation';

type Dim = '2' | '3' | '4';
const DIMS: Record<Dim, number[]> = { '2': [16, 16], '3': [12, 12, 12], '4': [8, 8, 8, 8] };
const RANGE: Record<Dim, number> = { '2': 12, '3': 12, '4': 4 };
const SWEEPS = 120;

interface Lab {
  hot: Su2Sim;
  cold: Su2Sim;
  history: [number, number][];
}

const meanLink = (sim: Su2Sim) => {
  let t = 0;
  for (let i = 0; i < sim.links.length; i += 4) t += sim.links[i];
  return (4 * t) / sim.links.length;
};

function step(lab: Lab): boolean {
  while (!advanceSu2Sim(lab.hot, 4096));
  while (!advanceSu2Sim(lab.cold, 4096));
  lab.history.push([su2AveragePlaquette(lab.hot.lat, lab.hot.links), su2AveragePlaquette(lab.cold.lat, lab.cold.links)]);
  return lab.history.length <= SWEEPS;
}

/** Two SU(2) lattices at one coupling, one begun at random and one begun smooth. */
export function LatticeLab() {
  const ref = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState<Dim>('4');
  const [beta, setBeta] = useState(2.3);
  const [running, setRunning] = useState(true);
  const [scrambles, setScrambles] = useState(0);
  const [scrambledRun, setScrambledRun] = useState<Lab | null>(null);
  const { sim: lab, finished, restart } = useSimulation<Lab>(
    ref,
    `${dim}-${beta}`,
    () => {
      const hot = makeSu2Sim(DIMS[dim], beta, 41, 'hot');
      const cold = makeSu2Sim(DIMS[dim], beta, 42, 'cold');
      return { hot, cold, history: [[su2AveragePlaquette(hot.lat, hot.links), 1]] };
    },
    step,
    { running, slice: 0, every: 60 },
  );
  const [h, c] = lab.history[lab.history.length - 1];
  const gap = Math.abs(h - c);
  const scrambled = scrambledRun === lab;
  const scramble = () => {
    su2RandomGaugeTransform(lab.hot.lat, lab.hot.links, makeRng(900 + scrambles));
    setScrambles((n) => n + 1);
    setScrambledRun(lab);
  };

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <div>
          <SliceView lat={lab.hot.lat} links={lab.hot.links} height={300} />
          <HeatKey />
        </div>
        <Chart
          label="Average plaquette against sweeps from the two starts"
          x={[0, SWEEPS]}
          y={[-0.1, 1.02]}
          xLabel="sweeps"
          yLabel="average plaquette"
          height={300}
          series={[
            { kind: 'line', color: C.gauge, name: 'random start', points: lab.history.map((p, i) => [i, p[0]]) },
            { kind: 'line', color: C.matter, name: 'smooth start', points: lab.history.map((p, i) => [i, p[1]]) },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Dimensions of spacetime" options={[{ value: '2', label: '2D, 16²' }, { value: '3', label: '3D, 12³' }, { value: '4', label: '4D, 8⁴' }] as const} value={dim} onValueChange={(d) => { setDim(d); setBeta(Math.min(beta, RANGE[d])); }} />
        <LabeledSlider label="Coupling β (large means weak coupling and a fine lattice)" value={beta} displayValue={beta.toFixed(1)} min={0} max={RANGE[dim]} step={0.1} onValueChange={setBeta} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning} disabled={finished}>{finished ? 'Done' : running ? 'Running' : 'Paused'}</ToggleButton>
          <ActionButton onClick={restart}>Start again</ActionButton>
          <ActionButton primary onClick={scramble}>Scramble the frames</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={h.toFixed(4)} label="plaquette, random start" />
          <DemoStat value={c.toFixed(4)} label="plaquette, smooth start" tone="blue" />
          <DemoStat value={meanLink(lab.hot).toFixed(4)} label="average link, random start" tone="amber" />
        </div>
        <DemoCallout>
          {beta === 0 ? (
            <><strong>At β = 0 the energy does not count.</strong> Every link is an independent random element of SU(2), and the smooth start is forgotten in one sweep.</>
          ) : scrambled && (!running || finished) ? (
            <><strong>You changed the frame at every site.</strong> Each link is different, and the average link is close to zero as before. The plaquettes, and so every colour in the picture, are unchanged.</>
          ) : gap < 0.02 ? (
            <><strong>The two runs agree to within {Math.max(0.001, gap).toFixed(3)}.</strong> One came down from perfect order and the other came up from chaos. Once they meet, the memory of the start has gone and measurements can begin.</>
          ) : (
            <><strong>Still {gap.toFixed(2)} apart.</strong> Both are being redrawn link by link from the weight e<sup>−S</sup>, and they should meet.</>
          )}
        </DemoCallout>
        <DemoNote>Pause the run and then scramble: the picture stays put, because it shows only gauge-invariant plaquettes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
