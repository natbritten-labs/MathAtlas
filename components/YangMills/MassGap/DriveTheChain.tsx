'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { chainResponse, makeDrivenChain, stepDrivenChain, type DrivenChain } from '@/lib/yang-mills/chains';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const N = 120;
const SHOW = 88;

function step(s: DrivenChain): boolean {
  for (let k = 0; k < 4; k++) stepDrivenChain(s);
  return true;
}

/** A row of coupled pendulums shaken at one end: below the gap nothing travels. */
export function DriveTheChain() {
  const ref = useRef<HTMLDivElement>(null);
  const [mass, setMass] = useState(0.8);
  const [omega, setOmega] = useState(0.6);
  const [running, setRunning] = useState(true);
  const { sim } = useSimulation<DrivenChain>(ref, 'chain', () => {
    const s = makeDrivenChain(N, mass, omega);
    for (let i = 0; i < 2500; i++) stepDrivenChain(s);
    return s;
  }, step, { running, slice: 0, every: 30 });
  const set = (m: number, w: number) => {
    setMass(m);
    setOmega(w);
    sim.mass = m;
    sim.omega = w;
  };
  const response = chainResponse(mass, omega);
  const top = Math.sqrt(mass * mass + 4);
  const bands = Array.from({ length: 60 }, (_, i) => (i * Math.PI) / 59).map((k) => [k, Math.sqrt(mass * mass + 4 * Math.sin(k / 2) ** 2)] as const);

  return (
    <DemoFrame>
      <div ref={ref}>
        <Chart
          label="Displacement of each pendulum along the row"
          x={[0, SHOW]}
          y={[-2.2, 2.2]}
          xLabel="pendulum number"
          yLabel="displacement"
          height={240}
          series={[
            { kind: 'line', color: C.data, name: 'largest swing', points: Array.from({ length: SHOW }, (_, i) => [i, sim.envelope[i]]), dashed: true, width: 1.4 },
            { kind: 'line', color: C.data, points: Array.from({ length: SHOW }, (_, i) => [i, -sim.envelope[i]]), dashed: true, width: 1.4 },
            { kind: 'line', color: C.matter, name: 'the row now', points: Array.from({ length: SHOW }, (_, i) => [i, sim.u[i]]) },
          ]}
        />
        <Chart
          label="Frequency of a free wave against its wavenumber"
          x={[0, Math.PI]}
          y={[0, 3]}
          xLabel="wavenumber k"
          yLabel="frequency ω"
          height={190}
          xTicks={[0, 1, 2, 3]}
          series={[
            { kind: 'line', color: C.gauge, name: 'waves that can travel', points: bands },
            { kind: 'line', color: response.kind === 'travels' ? C.exact : C.alert, name: 'your frequency', points: [[0, omega], [Math.PI, omega]], dashed: true },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Shaking frequency ω" value={omega} displayValue={omega.toFixed(2)} min={0} max={2.8} step={0.05} tone="blue" onValueChange={(w) => set(mass, w)} />
          <LabeledSlider label="Gap m (pull of each pendulum’s own weight)" value={mass} displayValue={mass.toFixed(2)} min={0} max={1.5} step={0.05} onValueChange={(m) => set(m, omega)} />
        </div>
        <ToggleButton pressed={running} onPressedChange={setRunning}>{running ? 'Shaking' : 'Paused'}</ToggleButton>
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={response.kind === 'travels' ? 'travels' : 'dies away'} label="what the theory predicts" tone={response.kind === 'travels' ? 'emerald' : 'rose'} />
          <DemoStat value={response.rate < 1e-6 ? '∞' : response.kind === 'travels' ? ((2 * Math.PI) / response.rate).toFixed(1) : (1 / response.rate).toFixed(1)} label={response.kind === 'travels' ? 'wavelength, in pendulums' : 'decay length, in pendulums'} tone="amber" />
        </div>
        <DemoCallout>
          {response.kind === 'above' ? (
            <><strong>Too fast.</strong> Above ω = {top.toFixed(2)} neighbours cannot keep up, because the row is made of separate pendulums. This upper limit is an artefact of the lattice. The lower one is not.</>
          ) : response.kind === 'travels' ? (
            <><strong>Above the gap, waves run.</strong> {mass === 0 ? 'With m = 0 there is no gap, so every slow shake gets through, like light.' : `The shake is faster than m = ${mass.toFixed(2)}, so it excites a travelling wave. Slow it down past the gap.`}</>
          ) : (
            <><strong>Below the gap, the row refuses.</strong> The first few pendulums follow your hand and the motion dies within about {(1 / response.rate).toFixed(1)} sites. No free wave has a frequency this low.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
