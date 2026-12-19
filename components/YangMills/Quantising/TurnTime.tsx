'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { GRID, gridX, imaginaryStep, meanEnergy, normaliseState, realStep, wellLevels, wellPotential, WELLS, wellState, type Well } from '@/lib/yang-mills/euclid';
import { Chart } from '../shared/Chart';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const STEP = 0.02;
const END = 12;

interface Wave {
  well: Well;
  imaginary: boolean;
  re: number[];
  im: number[];
  time: number;
  energies: [number, number][];
}

function step(s: Wave): boolean {
  if (s.imaginary) {
    s.re = imaginaryStep(s.well, s.re, STEP);
  } else {
    const next = realStep(s.well, s.re, s.im, STEP);
    s.re = next.re;
    s.im = next.im;
  }
  s.time += STEP;
  const e = s.imaginary ? meanEnergy(s.well, s.re) : meanEnergy(s.well, s.re) * norm2(s.re) + meanEnergy(s.well, s.im) * norm2(s.im);
  s.energies.push([s.time, e]);
  return s.time < END;
}

const norm2 = (v: number[]) => v.reduce((t, x) => t + x * x, 0);

/** The same starting wave evolved in real time, where it sloshes, and in imaginary time, where it settles. */
export function TurnTime() {
  const ref = useRef<HTMLDivElement>(null);
  const [well, setWell] = useState<Well>('harmonic');
  const [clock, setClock] = useState<'real' | 'imaginary'>('imaginary');
  const [centre, setCentre] = useState(1.8);
  const [width, setWidth] = useState(0.5);
  const [e0, e1] = useMemo(() => wellLevels(well, 2), [well]);
  const ground = useMemo(() => wellState(well, e0), [well, e0]);
  const { sim, finished, restart } = useSimulation<Wave>(
    ref,
    `${well}-${clock}-${centre}-${width}`,
    () => {
      const re = normaliseState(Array.from({ length: GRID.n }, (_, i) => Math.exp(-((gridX(i) - centre) ** 2) / (4 * width * width))));
      return { well, imaginary: clock === 'imaginary', re, im: new Array<number>(GRID.n).fill(0), time: 0, energies: [[0, meanEnergy(well, re)]] };
    },
    step,
    { slice: 0, every: 30 },
  );
  const density = (a: readonly number[], b?: readonly number[]) => a.map((x, i) => [gridX(i), (x * x + (b ? b[i] ** 2 : 0)) * 14 + 0] as const);
  const energy = sim.energies[sim.energies.length - 1][1];
  const excess = sim.energies.map(([t, e]) => [t, Math.max(1e-9, e - e0)] as const);
  // The slope of ln(E − E₀), taken over the last stretch above rounding error, is twice the gap.
  const clean = excess.filter(([, e]) => e > 1e-6);
  const from = clean[Math.floor(clean.length * 0.6)];
  const to = clean[clean.length - 1];
  const slope = clean.length > 100 ? Math.log(from[1] / to[1]) / (to[0] - from[0]) / 2 : NaN;

  return (
    <DemoFrame>
      <div ref={ref} className="grid bg-[#0a0a1a] sm:grid-cols-2">
        <Chart
          label="The probability of finding the particle at each place"
          x={[-5, 5]}
          y={[0, 2.2]}
          xLabel="position"
          yLabel="probability (and the well, in grey)"
          height={290}
          yTicks={[]}
          left={14}
          series={[
            { kind: 'line', color: C.dim, points: Array.from({ length: GRID.n }, (_, i) => [gridX(i), wellPotential(well, gridX(i)) / 4]), width: 1.3 },
            { kind: 'line', color: C.exact, name: 'ground state', points: density(ground), dashed: true },
            { kind: 'line', color: C.matter, name: 'your wave', points: density(sim.re, sim.im), width: 2.6 },
          ]}
        />
        <Chart
          label="Energy above the ground state against time"
          x={[0, END]}
          y={[1e-5, 30]}
          logY
          xLabel={clock === 'real' ? 'time t' : 'imaginary time τ'}
          yLabel="energy above the ground state"
          height={290}
          series={[
            { kind: 'line', color: C.gauge, name: 'your wave', points: excess },
            { kind: 'line', color: C.open, name: 'slope of e^(−2Δτ)', points: [[0, 1], [END, Math.exp(-2 * (e1 - e0) * END)]], dashed: true, width: 1.4 },
          ]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <OptionGroup aria-label="Kind of time" options={[{ value: 'imaginary', label: 'Imaginary time' }, { value: 'real', label: 'Real time' }] as const} value={clock} onValueChange={setClock} />
          <OptionGroup aria-label="Shape of the well" options={WELLS.map((x) => ({ value: x.id, label: x.name }))} value={well} onValueChange={setWell} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Where the wave starts" tone="blue" value={centre} displayValue={centre.toFixed(1)} min={-3} max={3} step={0.1} onValueChange={setCentre} />
          <LabeledSlider label="How wide it is" tone="blue" value={width} displayValue={width.toFixed(2)} min={0.3} max={1.5} step={0.05} onValueChange={setWidth} />
        </div>
        <ActionButton onClick={restart}>Run again</ActionButton>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={energy.toFixed(3)} label="energy now" />
          <DemoStat value={(e1 - e0).toFixed(3)} label="gap Δ = E₁ − E₀, from the matrix" tone="emerald" />
          <DemoStat value={clock === 'imaginary' && Number.isFinite(slope) ? slope.toFixed(3) : '…'} label="gap read off the decay" tone="violet" />
        </div>
        <DemoCallout>
          {clock === 'real' ? (
            <><strong>In real time the wave sloshes for ever.</strong> Its energy never changes, and nothing settles. The integral over all histories has oscillating weights e<sup>iS</sup>, which is why nobody can simulate it by drawing random histories.</>
          ) : !finished ? (
            <><strong>In imaginary time it sinks.</strong> Each excited part fades like e<sup>−Eτ</sup>, so the highest energies vanish first and the ground state is left.</>
          ) : Math.abs(centre) < 0.05 ? (
            <><strong>A symmetric start misses the first excited state.</strong> That state is odd, so your wave contains none of it, and the decay is set by the next one up. A measured slope shows only states that the probe can create.</>
          ) : well === 'double' ? (
            <><strong>Two states are left, not one.</strong> The two lowest levels here differ by only {(e1 - e0).toFixed(3)}, because the particle tunnels slowly between the wells. The wave would need a time of about 1/Δ = {Math.round(1 / (e1 - e0))} to spread evenly over both.</>
          ) : (
            <><strong>{energy - e0 < 1e-3 ? 'Only the ground state is left.' : 'The ground state is nearly all that is left.'}</strong> {Number.isFinite(slope) ? `The slope gave ${slope.toFixed(2)} for the gap, and the matrix says ${(e1 - e0).toFixed(2)}.` : 'The excess energy has fallen below rounding error.'} The weights are now e<sup>−S</sup>, positive numbers that a computer can sample.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
