'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, createLattice, magnetisation, powerLaw, wolffStep, yangMagnetisation } from '@/lib/thermo/ising';
import { CUBIC_TC, guggenheim, waterDensities } from '@/lib/thermo/criticality';
import { coexistence } from '@/lib/thermo/van-der-waals';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { UNITS, plusMinus } from '../Ising/shared';
import { drawPower } from './shared';
import { ModelRun, useModelRuns } from './runs';

/** Liquid and gas densities of real fluids, van der Waals’s fluid, and the lattice gas. */

const CUBE = 28;
const TS = [0.01, 0.02, 0.035, 0.06, 0.1, 0.16, 0.25, 0.35];
const TARGET = 2000;
const MARGIN = { left: 54, right: 14, top: 14, bottom: 38 };
const COLOURS = { eight: INK.exact, water: INK.cold, vdw: INK.other, flat: INK.entropy, cube: INK.measured };
type Curve = keyof typeof COLOURS;
const X: [number, number] = [-3.1, -0.35];

const make = (seed: number) =>
  TS.map((t, i) => {
    const lat = createLattice(CUBE, seed + 5 * i, 'up', 3);
    return new ModelRun({ N: lat.N, step: () => wolffStep(lat, CUBIC_TC * (1 - t)), read: () => [Math.abs(magnetisation(lat))], width: 1 });
  });

/** Densities at T/T_c = tau, over the critical one. */
function densities(curve: Curve, tau: number): { liquid: number; gas: number } | null {
  if (curve === 'eight') return guggenheim(tau);
  if (curve === 'water') return waterDensities(tau);
  if (curve === 'flat') {
    const m = yangMagnetisation(ISING_TC * tau);
    return { liquid: 1 + m, gas: 1 - m };
  }
  const c = coexistence(tau);
  return c && { liquid: 1 / c.liquid, gas: 1 / c.gas };
}

export function FluidsPanel() {
  const [view, setView] = useState<'dome' | 'log'>('dome');
  const [shown, setShown] = useState<Curve[]>(['eight', 'water', 'vdw', 'cube']);
  const [beta, setBeta] = useState(0.326);
  const [visible, watch] = useVisible();
  const { results, tick, samples } = useModelRuns(make, 'cube', visible, TARGET);
  const lines = shown.filter((c): c is Exclude<Curve, 'cube'> => c !== 'cube');

  const ref = useCanvas(
    (ctx, w, h) => {
      if (view === 'dome') {
        const plot = makePlot(w, h, [0, 2.9], [0.6, 1.03], MARGIN);
        drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2, 2.5], [0.6, 0.7, 0.8, 0.9, 1], { xLabel: 'density, over the critical density', yLabel: 'T/T_c', fmtX: (v) => fixed(v, 1), fmtY: (v) => fixed(v, 1) });
        // Closely spaced at the top of the dome, where the sides run together.
        const taus = Array.from({ length: 161 }, (_, i) => 1 - 0.4 * (i / 160) ** 3);
        for (const c of lines) {
          const pairs = taus.map((tau) => ({ tau, d: tau < 1 ? densities(c, tau) : { liquid: 1, gas: 1 } }));
          const path = [...pairs.slice().reverse().map((p): [number, number] => [p.d?.gas ?? NaN, p.tau]), ...pairs.map((p): [number, number] => [p.d?.liquid ?? NaN, p.tau])];
          drawCurve(ctx, plot, path, COLOURS[c], 2, c === 'eight' ? [6, 4] : []);
        }
        if (shown.includes('cube')) {
          results.forEach((r, i) => {
            const v = r?.[0];
            if (!v) return;
            errorDot(ctx, plot, 1 + v.value, 1 - TS[i], NaN, COLOURS.cube);
            errorDot(ctx, plot, 1 - v.value, 1 - TS[i], NaN, COLOURS.cube);
          });
        }
        label(ctx, 'gas', plot.x(0.3), plot.y(0.97), INK.dim, 'center', SMALL);
        label(ctx, 'liquid', plot.x(2.1), plot.y(0.97), INK.dim, 'center', SMALL);
        label(ctx, 'both at once', plot.x(1.05), plot.y(0.75), INK.dim, 'center', SMALL);
        return;
      }
      const plot = makePlot(w, h, X, [-1.5, 0.35], MARGIN);
      drawAxes(ctx, plot, [0.001, 0.01, 0.1].map(Math.log10), [0.05, 0.1, 0.2, 0.5, 1, 2].map(Math.log10), { xLabel: 't = (T_c − T)/T_c', yLabel: '(liquid − gas) / 2 × critical', fmtX: (v) => sig(10 ** v, 1), fmtY: (v) => sig(10 ** v, 1) });
      for (const c of lines) {
        drawCurve(ctx, plot, Array.from({ length: 140 }, (_, i): [number, number] => {
          const x = X[0] + ((X[1] - X[0]) * i) / 139;
          const d = densities(c, 1 - 10 ** x);
          return [x, d ? Math.log10((d.liquid - d.gas) / 2) : NaN];
        }), COLOURS[c], 2, c === 'eight' ? [6, 4] : []);
      }
      // The reader's slope passes through the water curve at t = 0.01.
      const d = waterDensities(0.99);
      drawPower(ctx, plot, Math.log10((d.liquid - d.gas) / 2) + 2 * beta, beta, X[0], X[1], INK.accent, 2, []);
      if (shown.includes('cube')) {
        results.forEach((r, i) => {
          const v = r?.[0];
          if (v && v.value > 0) errorDot(ctx, plot, Math.log10(TS[i]), Math.log10(v.value), v.error / v.value / Math.LN10, COLOURS.cube);
        });
      }
    },
    [view, shown, beta, tick],
  );

  const local = (c: Exclude<Curve, 'cube'>) => {
    const at = (t: number) => {
      const d = densities(c, 1 - t);
      return d ? d.liquid - d.gas : NaN;
    };
    return Math.log(at(0.02) / at(0.005)) / Math.log(4);
  };
  const first = results.slice(0, 3).map((r) => r?.[0] ?? { value: NaN, error: NaN });
  const cube = first.every((v) => v.error > 0) ? powerLaw(TS.slice(0, 3), first).exponent : null;
  const toggle = (c: Curve, name: string) => (
    <ToggleButton key={c} pressed={shown.includes(c)} onPressedChange={(on) => setShown((now) => (on ? [...now, c] : now.filter((v) => v !== c)))}>
      <span style={{ borderBottom: `3px ${c === 'eight' ? 'dashed' : 'solid'} ${COLOURS[c]}` }}>{name}</span>
    </ToggleButton>
  );
  return (
    <div ref={watch}>
      <canvas ref={ref} className="h-[380px] w-full" style={{ background: INK.background }} role="img" aria-label={view === 'dome' ? 'Densities of liquid and gas in balance against temperature, in critical units.' : 'Difference of the two densities against distance below the critical temperature, both axes marked by factors.'} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'dome', label: 'The two densities' },
              { value: 'log', label: 'Their difference, by factors' },
            ]}
            value={view}
            onValueChange={setView}
            aria-label="How to draw it"
          />
          {toggle('eight', 'Guggenheim’s eight')}
          {toggle('water', 'Water')}
          {toggle('vdw', 'Van der Waals')}
          {toggle('cube', 'Lattice gas, cube')}
          {toggle('flat', 'Lattice gas, flat')}
        </div>
        <LabeledSlider label="Slope of the straight line, β (second view)" value={beta} displayValue={fixed(beta, 3)} min={0.1} max={0.6} step={0.002} onValueChange={setBeta} tone="rose" disabled={view === 'dome'} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fixed(local('eight'), 3)} label="slope of Guggenheim’s fit from t = 0.005 to 0.02 (he chose 1/3)" tone="teal" />
          <DemoStat value={fixed(local('water'), 3)} label="water over the same range" tone="cyan" />
          <DemoStat value={cube ? plusMinus(cube.value, cube.error) : '—'} label="cubic lattice gas, measured, t from 0.01 to 0.035 (in the limit 0.326)" />
          <DemoStat value={fixed(local('vdw'), 3)} label="van der Waals, 0.005 to 0.02 (in the limit 1/2)" tone="amber" />
          <DemoStat value={fixed(local('flat'), 3)} label="flat lattice gas (in the limit 1/8)" tone="purple" />
        </div>
        <DemoCallout>
          {view === 'dome'
            ? 'In units of their own critical point eight simple substances lie on one curve. Water, whose molecules cling in particular directions, has a wider one. But both have flat tops, and van der Waals’s dome is too pointed: he averaged over neighbours. A cube of spins that has never heard of molecules has the right kind of roof.'
            : 'Slide the slope to 0.5 and it runs along van der Waals’s curve near the critical point; near 0.33 it runs along real fluids, and along the cube of spins where t is small. Where the curves sit up or down depends on the substance. How steeply they go does not.'}
        </DemoCallout>
        <Legend>
          <Key colour={COLOURS.eight} dashed>
            Guggenheim’s fit (not his data)
          </Key>
          <Key colour={COLOURS.water}>water, from the standard reference equations</Key>
          <Key colour={COLOURS.vdw}>van der Waals’s equation, exact</Key>
          <Key colour={COLOURS.cube}>cubic Ising lattice read as a gas, measured</Key>
          <Key colour={COLOURS.flat}>square Ising lattice read as a gas, exact</Key>
        </Legend>
        <DemoNote>
          {UNITS} Edward Guggenheim plotted neon, argon, krypton, xenon, nitrogen, oxygen, carbon monoxide and methane in 1945, and drew ρ = ρ<sub>c</sub>(1 + ¾t ± <sup>7</sup>⁄<sub>4</sub> t<sup>1/3</sup>) through them all; the curve is that formula. Water’s is the fit of Wagner and Pruß (1993) to measured densities, whose leading power is also set to 1/3.
          So neither can tell 1/3 from 0.326: experiments made closer to the critical point do. The cube is {CUBE} spins on a side, {samples.toLocaleString('en-US')} samples at each point; it treats liquid and gas as mirror images, which real fluids are only near the top.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
