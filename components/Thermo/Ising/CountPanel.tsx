'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Observables, Tally, createLattice, energy, magnetisation, sweep } from '@/lib/thermo/ising';
import { averages, countStates, densityOfStates } from '@/lib/thermo/ising-counting';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { DOWN, UNITS, UP, plusMinus, squareIn, useTile } from './shared';

/** Every state of a small lattice, counted, weighed and compared with a run. */

const SIZES = [
  { value: 2, label: '2 × 2: 16 states' },
  { value: 3, label: '3 × 3: 512' },
  { value: 4, label: '4 × 4: 65,536' },
];
const ROWS: { key: keyof Observables; name: React.ReactNode }[] = [
  { key: 'e', name: 'energy per spin, J' },
  { key: 'm', name: 'magnetisation ⟨|m|⟩' },
  { key: 'C', name: 'heat capacity per spin, k' },
  { key: 'chi', name: 'susceptibility per spin' },
  { key: 'U', name: 'Binder’s cumulant' },
];
const PER_FRAME = 60;

export function CountPanel() {
  const [L, setL] = useState(4);
  const [T, setT] = useState(2.3);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = useTile();
  const count = useMemo(() => countStates(L), [L]);
  const g = useMemo(() => densityOfStates(count), [count]);
  const exact = useMemo(() => averages(count, T), [count, T]);
  const { N, bonds } = count;
  const seed = useRef(11);
  const run = useRef<{ key: string; lat: ReturnType<typeof createLattice>; tally: Tally; seen: Float64Array; settle: number; result: Observables | null } | null>(null);
  const key = `${L} ${T}`;
  if (run.current?.key !== key) {
    run.current = { key, lat: run.current?.lat.L === L ? run.current.lat : createLattice(L, seed.current), tally: new Tally(N, T), seen: new Float64Array(bonds + 1), settle: 200, result: null };
  }
  const s = run.current;
  const step = (n: number) => {
    for (; s.settle > 0; s.settle--) sweep(s.lat, { T });
    for (let k = 0; k < n; k++) {
      sweep(s.lat, { T });
      const e = energy(s.lat);
      s.tally.add(e, magnetisation(s.lat));
      s.seen[Math.round((e * N + bonds) / 2)]++;
    }
    s.result = s.tally.results();
    redraw();
  };
  useAnimationLoop(() => step(PER_FRAME), running && visible);

  // Only these numbers of broken bonds ever occur.
  const levels = useMemo(() => Array.from(g, (v, b) => [b, v]).filter(([, v]) => v > 0), [g]);
  const range: [number, number] = [-bonds - 4, bonds + 4];
  const ticks = niceTicks(-bonds, bonds, 5);
  const half = Math.max(1, (bonds / 18) * 0.9);

  const latticeRef = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 24);
      tile.current.draw(ctx, s.lat.s, L, L, f.x, f.y, f.side, f.side);
      ctx.strokeStyle = INK.background;
      ctx.lineWidth = 3;
      for (let i = 0; i <= L; i++) {
        ctx.strokeRect(f.x + (i * f.side) / L, f.y, 0, f.side);
        ctx.strokeRect(f.x, f.y + (i * f.side) / L, f.side, 0);
      }
    },
    [tick, L, T],
  );
  const statesRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.ceil(Math.log10(Math.max(...g))) + 0.4;
      const plot = makePlot(w, h, range, [-0.3, top], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, ticks, Array.from({ length: Math.floor(top) + 1 }, (_, i) => i), { xLabel: 'energy, J', yLabel: 'number of states', fmtX: (v) => fixed(v, 0), fmtY: power });
      for (const [b, n] of levels) {
        const E = 2 * b - bonds;
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = INK.entropy;
        const y = plot.y(Math.log10(n));
        ctx.fillRect(plot.x(E - half), y, plot.x(E + half) - plot.x(E - half), plot.top + plot.height - y);
        ctx.globalAlpha = 1;
      }
      // The Boltzmann factor, drawn as a share of its largest value and put on the same decades.
      drawCurve(
        ctx,
        plot,
        [-bonds, bonds].map((E): [number, number] => [E, top - 0.4 - (E + bonds) / T / Math.LN10]),
        INK.hot,
        2,
      );
      label(ctx, 'states at each energy', plot.left + 4, 13, INK.entropy, 'left', SMALL);
      label(ctx, 'weight of each, falling', plot.left + plot.width - 4, 13, INK.hot, 'right', SMALL);
    },
    [g, T],
  );
  const probabilityRef = useCanvas(
    (ctx, w, h) => {
      const total = Math.max(1, s.tally.count);
      const top = 1.2 * Math.max(...exact.byEnergy, ...s.seen.map((v) => v / total));
      const plot = makePlot(w, h, range, [0, top], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, ticks, niceTicks(0, top, 3), { xLabel: 'energy, J', yLabel: 'share of time', fmtX: (v) => fixed(v, 0), fmtY: (v) => sig(v, 2) });
      for (const [b] of levels) {
        const E = 2 * b - bonds;
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = INK.measured;
        const y = plot.y(s.seen[b] / total);
        ctx.fillRect(plot.x(E - half), y, plot.x(E + half) - plot.x(E - half), plot.top + plot.height - y);
        ctx.globalAlpha = 1;
        disc(ctx, plot.x(E), plot.y(exact.byEnergy[b]), 3.5, INK.exact);
      }
      label(ctx, 'bars: the run; dots: states × weight ÷ Z', plot.left + 4, 13, INK.dim, 'left', SMALL);
    },
    [tick, g, T],
  );

  const likeliest = levels.reduce((a, b) => (exact.byEnergy[b[0]] > exact.byEnergy[a[0]] ? b : a));
  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-2 md:grid-cols-[1fr_1.4fr_1.4fr]" style={{ background: INK.background }}>
        <canvas ref={latticeRef} className="h-[200px] w-full sm:col-span-2 sm:h-[250px] md:col-span-1" role="img" aria-label={`The ${L} by ${L} lattice now.`} />
        <canvas ref={statesRef} className="h-[250px] w-full" role="img" aria-label="Number of states at each energy, on a logarithmic scale, and the Boltzmann factor." />
        <canvas ref={probabilityRef} className="h-[250px] w-full" role="img" aria-label="Share of time at each energy, counted and exact." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SIZES} value={L} onValueChange={setL} aria-label="Size of the lattice" />
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => step(1)}
            onReset={() => {
              seed.current++;
              run.current = null;
              redraw();
            }}
            resetLabel="Run afresh"
          />
        </div>
        <LabeledSlider label="Temperature, J/k (critical for an endless lattice: 2.269)" value={T} displayValue={fixed(T, 2)} min={0.5} max={10} step={0.05} onValueChange={setT} tone="rose" />
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-normal">average</th>
                <th className="py-1 pr-2 font-normal">exact, every state</th>
                <th className="py-1 font-normal">the run, {s.tally.count.toLocaleString('en-US')} sweeps</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {ROWS.map(({ key: k, name }) => (
                <tr key={k}>
                  <td className="py-1 pr-2 font-sans">{name}</td>
                  <td className="py-1 pr-2" style={{ color: INK.exact }}>
                    {fixed(exact[k], 4)}
                  </td>
                  <td className="whitespace-nowrap py-1">{s.result ? plusMinus(s.result[k].value, s.result[k].error) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={(2 ** N).toLocaleString('en-US')} label="states, all counted" tone="purple" />
          <DemoStat value={sig(exact.logZ, 5)} label="ln Z, the sum of their weights" tone="teal" />
          <DemoStat value={`${fixed(2 * likeliest[0] - bonds, 0)} J`} label="likeliest energy at this temperature" tone="orange" />
          <DemoStat value={likeliest[1].toLocaleString('en-US')} label="states with that energy" tone="purple" />
        </div>
        <DemoCallout>
          {T < 1.6
            ? 'Cold: the two ground states, all up and all down, have nearly the whole of the weight. Two states out of so many, and the lattice lives in them.'
            : T > 5
              ? 'Hot: the weights are nearly equal, and the lattice goes where the states are. Nearly all of them have energy near zero.'
              : 'In between, few states of great weight compete with many of small weight. On a lattice this size the one gives way to the other gradually; there is no temperature where anything jumps.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
          <Key colour={INK.entropy}>number of states</Key>
          <Key colour={INK.hot}>Boltzmann’s factor</Key>
          <Key colour={INK.exact}>exact</Key>
        </Legend>
        <DemoNote>
          {UNITS} Edges joined, so a 2 × 2 lattice has two bonds between each pair of neighbours. A 5 × 5 lattice would have 33,554,432 states and an 8 × 8 one 1.8 × 10<sup>19</sup>, which is why one runs a simulation instead: it visits the states that matter, as
          often as they matter. The run is Metropolis’s, the error from blocking. At low temperature it turns over so rarely that an error judged from a short run is too small.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
