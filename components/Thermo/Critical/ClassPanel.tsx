'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Measured, ISING_TC, createLattice, magnetisation, meanFieldMagnetisation, powerLaw, wolffStep, yangMagnetisation } from '@/lib/thermo/ising';
import { CUBIC_TC, EXPONENTS, TRIANGULAR_TC, fillColours, pottsOrder, pottsStep, pottsTc, triangularLattice, triangularMagnetisation } from '@/lib/thermo/criticality';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { UNITS, plusMinus } from '../Ising/shared';
import { ModelRun, useModelRuns } from './runs';

/** Several models at once: which changes leave the exponent alone, and which do not. */

const L = 96;
const CUBE = 32;
const TS = [0.012, 0.02, 0.033, 0.055, 0.09, 0.15, 0.25];
const TARGET = 2500;
const X: [number, number] = [-2.05, -0.5];
const MARGIN = { left: 54, right: 14, top: 14, bottom: 38 };

interface System {
  id: string;
  name: string;
  colour: string;
  /** What is different from the square-lattice magnet. */
  change: string;
  Tc: number;
  tcText: string;
  beta: number;
  betaText: string;
  make?: (t: number, seed: number) => ModelRun;
  /** The order parameter exactly, where it is known. */
  exact?: (t: number) => number;
}

const POTTS_TC = pottsTc(3);
const SYSTEMS: System[] = [
  {
    id: 'square',
    name: 'Square lattice',
    colour: SERIES[5],
    change: '—',
    Tc: ISING_TC,
    tcText: '2.2692',
    beta: EXPONENTS.ising2.beta,
    betaText: '1/8 = 0.125',
    make: (t, seed) => {
      const lat = createLattice(L, seed, 'up');
      return new ModelRun({ N: lat.N, step: () => wolffStep(lat, ISING_TC * (1 - t)), read: () => [Math.abs(magnetisation(lat))], width: 1 });
    },
    exact: (t) => yangMagnetisation(ISING_TC * (1 - t)),
  },
  {
    id: 'triangular',
    name: 'Triangular lattice',
    colour: SERIES[3],
    change: 'six neighbours instead of four',
    Tc: TRIANGULAR_TC,
    tcText: '3.6410 = 4/ln 3',
    beta: EXPONENTS.ising2.beta,
    betaText: '1/8 = 0.125',
    make: (t, seed) => {
      const lat = triangularLattice(L, seed);
      return new ModelRun({ N: lat.N, step: () => wolffStep(lat, TRIANGULAR_TC * (1 - t)), read: () => [Math.abs(magnetisation(lat))], width: 1 });
    },
    exact: (t) => triangularMagnetisation(TRIANGULAR_TC * (1 - t)),
  },
  {
    id: 'potts',
    name: 'Three colours',
    colour: SERIES[2],
    change: 'three equal choices instead of two',
    Tc: POTTS_TC,
    tcText: '0.9950 = 1/ln(1 + √3)',
    beta: EXPONENTS.potts3.beta,
    betaText: '1/9 = 0.111',
    make: (t, seed) => {
      const lat = createLattice(L, seed, 'up');
      fillColours(lat, 3, false);
      return new ModelRun({ N: lat.N, step: () => pottsStep(lat, 3, POTTS_TC * (1 - t)), read: () => [pottsOrder(lat.s, 3)], width: 1 });
    },
  },
  {
    id: 'cubic',
    name: 'Three dimensions',
    colour: SERIES[0],
    change: 'a cubic lattice',
    Tc: CUBIC_TC,
    tcText: '4.5115 (simulation)',
    beta: EXPONENTS.ising3.beta,
    betaText: '0.3264',
    make: (t, seed) => {
      const lat = createLattice(CUBE, seed, 'up', 3);
      return new ModelRun({ N: lat.N, step: () => wolffStep(lat, CUBIC_TC * (1 - t)), read: () => [Math.abs(magnetisation(lat))], width: 1 });
    },
  },
  {
    id: 'everyone',
    name: 'Everyone a neighbour',
    colour: SERIES[6],
    change: 'every spin joined to every other',
    Tc: 1,
    tcText: '1 (mean field)',
    beta: EXPONENTS.meanField.beta,
    betaText: '1/2 = 0.5',
    exact: (t) => meanFieldMagnetisation(1 - t, 1),
  },
];

const SIMULATED = SYSTEMS.filter((s) => s.make);
const make = (seed: number) => SIMULATED.flatMap((s, i) => TS.map((t, j) => (s.make as NonNullable<System['make']>)(t, seed + 101 * i + 7 * j)));

export function ClassPanel() {
  const [shown, setShown] = useState<string[]>(['square', 'triangular', 'cubic']);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const { results, tick, done, samples } = useModelRuns(make, 'classes', running && visible, TARGET);
  const measured = (s: System, j: number): Measured | null => {
    const i = SIMULATED.indexOf(s);
    return i < 0 ? null : (results[i * TS.length + j]?.[0] ?? null);
  };

  const curveRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, X, [-0.8, 0.03], MARGIN);
      drawAxes(ctx, plot, [0.01, 0.02, 0.05, 0.1, 0.2].map(Math.log10), [0.2, 0.3, 0.5, 0.7, 1].map(Math.log10), { xLabel: 't = (T_c − T)/T_c', yLabel: 'order', fmtX: (v) => sig(10 ** v, 1), fmtY: (v) => fixed(10 ** v, 1) });
      for (const s of SYSTEMS) {
        if (!shown.includes(s.id)) continue;
        const { exact } = s;
        if (exact) drawCurve(ctx, plot, Array.from({ length: 80 }, (_, i): [number, number] => [X[0] + ((X[1] - X[0]) * i) / 79, Math.log10(exact(10 ** (X[0] + ((X[1] - X[0]) * i) / 79)))]), s.colour, 1.5, [6, 4]);
        TS.forEach((t, j) => {
          const v = measured(s, j);
          if (v && v.value > 0) errorDot(ctx, plot, Math.log10(t), Math.log10(v.value), v.error / v.value / Math.LN10, s.colour);
        });
      }
    },
    [tick, shown],
  );

  const slopeRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, X, [0, 0.56], MARGIN);
      drawAxes(ctx, plot, [0.01, 0.02, 0.05, 0.1, 0.2].map(Math.log10), [0, 0.1, 0.2, 0.3, 0.4, 0.5], { xLabel: 't: nearer T_c is towards 0.01', yLabel: 'slope between neighbouring points', fmtX: (v) => sig(10 ** v, 1), fmtY: (v) => fixed(v, 1) });
      const drawn = new Set<string>();
      for (const s of SYSTEMS) {
        if (!shown.includes(s.id)) continue;
        if (!drawn.has(s.betaText)) {
          drawn.add(s.betaText);
          drawCurve(ctx, plot, [[X[0], s.beta], [X[1], s.beta]], INK.exact, 1.5, [2, 4]);
          label(ctx, s.betaText, plot.left + plot.width - 6, plot.y(s.beta) + (s.id === 'potts' ? 10 : -9), INK.exact, 'right', SMALL);
        }
        const { exact } = s;
        if (exact) {
          drawCurve(ctx, plot, Array.from({ length: 60 }, (_, i): [number, number] => {
            const x = X[0] + ((X[1] - X[0]) * i) / 59;
            return [x, (Math.log10(exact(10 ** (x + 0.01))) - Math.log10(exact(10 ** (x - 0.01)))) / 0.02];
          }), s.colour, 1.5, [6, 4]);
        }
        for (let j = 0; j + 1 < TS.length; j++) {
          const p = measured(s, j);
          const q = measured(s, j + 1);
          if (!p || !q || !(p.error > 0) || !(q.error > 0)) continue;
          const step = Math.log(TS[j + 1] / TS[j]);
          const slope = Math.log(q.value / p.value) / step;
          const error = Math.hypot(p.error / p.value, q.error / q.value) / step;
          if (slope > 0 && slope < 0.56) errorDot(ctx, plot, Math.log10(Math.sqrt(TS[j] * TS[j + 1])), slope, error, s.colour);
        }
      }
    },
    [tick, shown],
  );

  const close = TS.slice(0, 3);
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={curveRef} className="h-[310px] w-full" role="img" aria-label="Order against distance below the critical temperature for several models, both axes marked by factors." />
        <canvas ref={slopeRef} className="h-[310px] w-full" role="img" aria-label="Local slopes of those curves, approaching each model’s exponent." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {SYSTEMS.map((s) => (
            <ToggleButton key={s.id} pressed={shown.includes(s.id)} onPressedChange={(on) => setShown((now) => (on ? [...now, s.id] : now.filter((v) => v !== s.id)))}>
              <span style={{ borderBottom: `3px solid ${s.colour}` }}>{s.name}</span>
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={done}>
            {done ? 'Finished' : running ? 'Pause' : 'Go on measuring'}
          </ActionButton>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-1.5 pr-3 font-medium">System</th>
                <th className="py-1.5 pr-3 font-medium">What is different</th>
                <th className="py-1.5 pr-3 font-medium">
                  T<sub>c</sub> (its own units)
                </th>
                <th className="py-1.5 pr-3 font-medium">β, in the limit</th>
                <th className="py-1.5 font-medium">slope measured, t from 0.012 to 0.033</th>
              </tr>
            </thead>
            <tbody>
              {SYSTEMS.map((s) => {
                const points = close.map((_, j) => measured(s, j));
                const fit = points.every((p) => p && p.error > 0) ? powerLaw(close, points as Measured[]).exponent : null;
                return (
                  <tr key={s.id} className="border-b border-border/50">
                    <td className="py-1.5 pr-3" style={{ color: s.colour }}>
                      {s.name}
                    </td>
                    <td className="py-1.5 pr-3">{s.change}</td>
                    <td className="py-1.5 pr-3 font-mono">{s.tcText}</td>
                    <td className="py-1.5 pr-3 font-mono">{s.betaText}</td>
                    <td className="py-1.5 font-mono">{fit ? plusMinus(fit.value, fit.error) : s.make ? '…' : 'exact curve only'}</td>
                  </tr>
                );
              })}
              <tr className="border-b border-border/50">
                <td className="py-1.5 pr-3">Percolation, the plane</td>
                <td className="py-1.5 pr-3">no energy at all: open sites at random (next demo)</td>
                <td className="py-1.5 pr-3 font-mono">
                  p<sub>c</sub> = 0.5927
                </td>
                <td className="py-1.5 pr-3 font-mono">5/36 = 0.139</td>
                <td className="py-1.5">not measured here</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-3">Real fluids</td>
                <td className="py-1.5 pr-3">molecules, not spins; three dimensions</td>
                <td className="py-1.5 pr-3 font-mono">647.096 K (water)</td>
                <td className="py-1.5 pr-3 font-mono">0.326</td>
                <td className="py-1.5">see the last tab</td>
              </tr>
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {shown.includes('square') && shown.includes('triangular') && shown.length === 2
            ? 'Two different lattices, two different critical temperatures, one exponent: the slopes run together as t goes to 0. Change the lattice, the strength of the bonds, or what the spins are called, and the exponent does not notice.'
            : 'Near 0.01 each set of slopes is making for its own horizontal line. What moves the line: the number of dimensions, the number of choices each site has that are equally good, and whether forces reach everywhere. What does not: the lattice, and whether it is a magnet or a fluid.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>dots: measured (in the system’s colour)</Key>
          <Key colour={INK.measured} dashed>
            the system’s exact curve, where one is known
          </Key>
          <Key colour={INK.exact} dashed>
            β
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} For three colours the energy saved is per matching pair. Order is the magnetisation, or for three colours how far the commonest exceeds its fair third, scaled to run from 0 to 1. Plane lattices of {L} × {L}, the cube of {CUBE} × {CUBE} × {CUBE}, joined edges, {samples.toLocaleString('en-US')} samples at each point (up to {TARGET.toLocaleString('en-US')}), by clusters.
          The slope over any range short of the limit differs from β, in three dimensions by about 0.02 here. Lattices this small also round off the last few thousandths. The everyone-a-neighbour model is drawn from its exact equation, m = tanh(m/T), for endless N.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
