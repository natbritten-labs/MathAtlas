'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { advanceSu2Sim, makeSu2Sim, plaquetteCount, su2AveragePlaquette, type Su2Sim } from '@/lib/qft/lattice-gauge';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { HeatKey, SliceView } from '../shared/SliceView';
import { useSimulation } from '../shared/useSimulation';

const SIZE = 6;
const KEEP = 160;

interface Look {
  sim: Su2Sim;
  history: [number, number][];
}

const make = (): Look => ({ sim: makeSu2Sim([SIZE, SIZE, SIZE, SIZE], 1, 17, 'hot'), history: [] });

function step(look: Look): boolean {
  if (advanceSu2Sim(look.sim, 324)) {
    look.history.push([look.sim.updates, su2AveragePlaquette(look.sim.lat, look.sim.links)]);
    if (look.history.length > KEEP) look.history.shift();
  }
  return true;
}

/** A small four-dimensional SU(2) simulation that keeps running while the coupling is changed. */
export function AFirstLook() {
  const ref = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(1);
  const [running, setRunning] = useState(true);
  const { sim: look, restart } = useSimulation(ref, 'look', make, step, { running, slice: 8 });
  const { sim, history } = look;
  const set = (b: number) => {
    setBeta(b);
    sim.beta = b;
  };
  const last = history[history.length - 1]?.[1] ?? su2AveragePlaquette(sim.lat, sim.links);
  const first = history[0]?.[0] ?? 0;

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <div>
          <SliceView lat={sim.lat} links={sim.links} height={260} />
          <HeatKey />
        </div>
        <Chart
          label="Average plaquette after each update"
          x={[first, first + KEEP]}
          y={[0, 1]}
          xLabel="updates of the whole lattice"
          yLabel="average plaquette"
          height={260}
          series={[{ kind: 'line', color: C.sampled, name: 'this run', points: history }]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Inverse coupling β = 4/g²" value={beta} displayValue={`${beta.toFixed(1)}  (g = ${(2 / Math.sqrt(beta)).toFixed(2)})`} min={0.2} max={6} step={0.1} onValueChange={set} aria-label="Inverse coupling beta" />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>{running ? 'Running' : 'Paused'}</ToggleButton>
          <ActionButton onClick={() => { restart(); setBeta(1); }}>Start again from random links</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={(sim.lat.volume * 4).toLocaleString('en-US')} label="links, each an SU(2) matrix" />
          <DemoStat value={plaquetteCount(sim.lat).toLocaleString('en-US')} label="plaquettes" />
          <DemoStat value={last.toFixed(3)} label="average plaquette now" tone="emerald" />
        </div>
        <DemoCallout>
          {beta < 1.5 ? (
            <><strong>Strong coupling, so the field is rough.</strong> Most squares are bright: carrying a colour round them twists it a lot. Raise β and watch the slice calm down.</>
          ) : beta < 3 ? (
            <><strong>In between.</strong> Calm patches appear, with bright spots moving through them. Published simulations of SU(2) work near here, at β between about 2.3 and 2.7.</>
          ) : (
            <><strong>Weak coupling, so the field is smooth at this scale.</strong> The average plaquette is close to 1. A lattice this small now covers a tiny region of space, far smaller than a glueball.</>
          )}
        </DemoCallout>
        <DemoNote>
          SU(2) on a periodic 6 × 6 × 6 × 6 lattice, updated with the heat-bath and overrelaxation algorithms. You see one two-dimensional slice. Research lattices are far larger
          and often use SU(3).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
