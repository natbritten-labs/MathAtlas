'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeWaves, scattering, stepWaves, waveEnergy, type WaveSim } from '@/lib/yang-mills/classical';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const END = 30;

interface Collision {
  real: WaveSim;
  ghost: WaveSim;
  peak: number;
  energy: number;
}

function step(c: Collision): boolean {
  for (let k = 0; k < 2; k++) {
    stepWaves(c.real);
    stepWaves(c.ghost);
  }
  const e = waveEnergy(c.real);
  c.peak = Math.max(c.peak, e.interaction);
  return c.real.time < END;
}

/** Two pulses of classical Yang–Mills field meet head on, with the same colour or different colours. */
export function WavesThatCollide() {
  const ref = useRef<HTMLDivElement>(null);
  const [colours, setColours] = useState<'different' | 'same'>('different');
  const [g, setG] = useState(1);
  const [amplitude, setAmplitude] = useState(1.4);
  const [running, setRunning] = useState(true);
  const { sim, finished, restart } = useSimulation<Collision>(
    ref,
    `${colours}-${g}-${amplitude}`,
    () => {
      const real = makeWaves(g, amplitude, colours === 'same');
      return { real, ghost: makeWaves(0, amplitude, false), peak: 0, energy: waveEnergy(real).total };
    },
    step,
    { running, slice: 0, every: 30 },
  );
  const { real, ghost } = sim;
  const points = (f: Float64Array) => Array.from({ length: real.n / 2 }, (_, i) => [2 * i * real.dx, f[2 * i]] as const);
  const left = scattering(real, ghost);
  const drift = waveEnergy(real).total / sim.energy - 1;

  return (
    <DemoFrame>
      <div ref={ref}>
        <Chart
          label="Two pulses of the field along a line"
          x={[0, 60]}
          y={[-2.4, 2.4]}
          xLabel="position"
          yLabel="field"
          height={280}
          series={[
            { kind: 'line', color: C.dim, name: 'if they passed straight through', points: points(ghost.u), dashed: true, width: 1.4 },
            { kind: 'line', color: C.dim, points: points(ghost.v), dashed: true, width: 1.4 },
            { kind: 'line', color: C.gauge, name: colours === 'same' ? 'first pulse' : 'first pulse, colour 1', points: points(real.u) },
            { kind: 'line', color: C.matter, name: colours === 'same' ? 'second pulse, same colour' : 'second pulse, colour 2', points: points(real.v) },
          ]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Colours of the pulses" options={[{ value: 'different', label: 'Different colours' }, { value: 'same', label: 'Same colour' }] as const} value={colours} onValueChange={setColours} />
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={finished}>{running ? 'Pause' : 'Go on'}</ActionButton>
          <ActionButton primary onClick={() => { restart(); setRunning(true); }}>Collide again</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Coupling g" value={g} displayValue={g.toFixed(1)} min={0} max={2} step={0.1} onValueChange={setG} />
          <LabeledSlider label="Height of the pulses" value={amplitude} displayValue={amplitude.toFixed(1)} min={0.2} max={2} step={0.1} onValueChange={setAmplitude} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={`${((100 * sim.peak) / sim.energy).toFixed(1)}%`} label="most energy held in the interaction" />
          <DemoStat value={left < 0.0005 ? '0%' : `${(100 * left).toFixed(0)}%`} label="largest difference from passing through" tone={left < 0.0005 ? 'emerald' : 'rose'} />
          <DemoStat value={Math.abs(drift) < 5e-5 ? '0.00%' : `${drift >= 0 ? '+' : '−'}${Math.abs(100 * drift).toFixed(2)}%`} label="change in total energy (should be 0)" tone="emerald" />
        </div>
        <DemoCallout>
          {colours === 'same' || g === 0 ? (
            <><strong>This is just light.</strong> {g === 0 ? 'With the coupling off' : 'Fields along a single colour commute'}, so the pulses cross and go on as if nothing had happened. Two torch beams do the same.</>
          ) : !finished ? (
            <><strong>Watch them meet.</strong> Where both pulses are present the field has an extra energy, ½g²u²v², which light does not have.</>
          ) : left < 0.05 ? (
            <><strong>They hardly noticed each other.</strong> The interaction grows with the square of g times the height, so weak waves pass almost freely. Raise either slider.</>
          ) : (
            <><strong>The pulses scattered.</strong> They differ from the dashed curves by up to {(100 * left).toFixed(0)}% of a pulse’s height, and part of each has been thrown back. No particle of matter was involved: the field did this to itself.</>
          )}
        </DemoCallout>
        <DemoNote>
          An exact reduction of the SU(2) equations to two fields on a line: A<sub>y</sub> = u(x, t) along colour 1 and A<sub>z</sub> = v(x, t) along colour 2, with u<sub>tt</sub> = u<sub>xx</sub> − g²uv² and v<sub>tt</sub> = v<sub>xx</sub> − g²vu². This is classical, so it says nothing yet about a mass gap.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
