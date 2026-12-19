'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { AB_DEFAULT, abSteps, isWall, makeAbSim, stepAb, type AbSim, type StringDirection } from '@/lib/yang-mills/aharonov-bohm';
import { Chart } from '../shared/Chart';
import { FieldCanvas } from '../shared/FieldCanvas';
import { C } from '../shared/palette';
import { useSimulation } from '../shared/useSimulation';

const TOTAL = abSteps(AB_DEFAULT);
const { nx, ny } = AB_DEFAULT;

interface Pair {
  flux: AbSim;
  none: AbSim;
  steps: number;
}

function step(p: Pair): boolean {
  stepAb(p.flux);
  stepAb(p.none);
  p.steps++;
  return p.steps < TOTAL;
}

/** An electron wave passes both sides of a shielded solenoid; the flux shifts the fringes. */
export function HiddenSolenoid() {
  const ref = useRef<HTMLDivElement>(null);
  const [flux, setFlux] = useState(0.5);
  const [string, setString] = useState<StringDirection>('up');
  const { sim, finished, restart } = useSimulation<Pair>(
    ref,
    `${flux}-${string}`,
    () => ({ flux: makeAbSim({ ...AB_DEFAULT, flux, string }), none: makeAbSim(AB_DEFAULT), steps: 0 }),
    step,
    { slice: 9, every: 60 },
  );
  const paint = (out: Uint8ClampedArray) => {
    const { re, im } = sim.flux;
    let top = 1e-12;
    for (let i = 0; i < re.length; i++) top = Math.max(top, re[i] * re[i] + im[i] * im[i]);
    // Keep the weak transmitted wave visible while the bright packet is still on the near side.
    const floor = Math.max(top * 0.12, 2e-6);
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const i = (ny - 1 - y) * nx + x;
        const o = 4 * (y * nx + x);
        if (isWall(AB_DEFAULT, x, ny - 1 - y)) {
          out.set([100, 116, 139, 255], o);
          continue;
        }
        const d = re[i] * re[i] + im[i] * im[i];
        const b = Math.min(1, Math.sqrt(d / (x > AB_DEFAULT.wall ? floor : top)));
        out.set([10 + 60 * b * b, 10 + 190 * b, 26 + 225 * b, 255], o);
      }
    }
  };
  const peak = Math.max(1e-12, ...sim.none.screen, ...sim.flux.screen);
  const curve = (s: Float64Array) => Array.from(s, (v, y) => [y - (ny - 1) / 2, v / peak] as const);
  const mid = ny / 2;
  const centre = sim.none.screen[mid] > 0 ? sim.flux.screen[mid] / sim.none.screen[mid] : 1;
  const whole = Math.abs(flux - Math.round(flux)) < 1e-9;

  return (
    <DemoFrame>
      <div ref={ref}>
        <div className="relative">
          <FieldCanvas nx={nx} ny={ny} paint={paint} version={sim.steps} label="A wave passing two slits with a solenoid hidden in the block between them" />
          <div
            className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900"
            style={{ left: `${((AB_DEFAULT.wall + 1.5) / nx) * 100}%`, top: '50%', background: C.gauge }}
          />
        </div>
        <Chart
          label="Arrivals at the screen against height"
          x={[-42, 42]}
          y={[0, 1.05]}
          xLabel="height on the screen"
          yLabel="arrivals"
          height={210}
          series={[
            { kind: 'line', color: C.dim, name: 'solenoid off', points: curve(sim.none.screen), dashed: true },
            { kind: 'line', color: C.gauge, name: `flux ${flux.toFixed(2)} quanta`, points: curve(sim.flux.screen), width: 2.6 },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Flux in the solenoid, in quanta h/e" value={flux} displayValue={flux.toFixed(2)} min={0} max={2} step={0.05} onValueChange={setFlux} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Choice of gauge"
            options={[{ value: 'up', label: 'A points through the top slit' }, { value: 'down', label: 'through the bottom slit' }] as const}
            value={string}
            onValueChange={setString}
          />
          <ActionButton onClick={restart}>Send it again</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={`${Math.round((100 * sim.steps) / TOTAL)}%`} label="of the flight" tone="blue" />
          <DemoStat value={finished ? centre.toFixed(2) : '…'} label="centre, compared with no flux" />
          <DemoStat value={`${((flux % 1) * 360).toFixed(0)}°`} label="phase between the two ways round" />
        </div>
        <DemoCallout>
          {!finished ? (
            <><strong>The wave is on its way.</strong> The orange dot is a solenoid buried in solid wall. The wave never enters it, and outside it the magnetic field is zero.</>
          ) : whole ? (
            <><strong>A whole number of quanta is invisible.</strong> The two ways round differ by a full turn of phase, so the fringes are exactly where they were.</>
          ) : Math.abs((flux % 1) - 0.5) < 0.051 ? (
            <><strong>Half a quantum swaps bright and dark.</strong> The centre has fallen to {Math.round(centre * 100)}% of its brightness, although no electron met a magnetic field.</>
          ) : (
            <><strong>The fringes have slid sideways.</strong> The envelope stays where it was. Switch the gauge: A moves to the other slit, and the pattern does not change.</>
          )}
        </DemoCallout>
        <DemoNote>
          The Schrödinger equation solved on a {nx} × {ny} grid, with the flux entering only through the phases of links. The wave past the wall is drawn brighter than it is.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
