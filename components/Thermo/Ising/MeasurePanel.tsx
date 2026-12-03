'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, type Observables, meanFieldMagnetisation, onsagerEnergy, onsagerHeatCapacity, yangMagnetisation } from '@/lib/thermo/ising';
import { finiteEnergy, finiteHeatCapacity } from '@/lib/thermo/ising-counting';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { type MagneticPoint, type Run, useExactMagnetic, useRuns } from './runs';
import { SIZE_COLOUR, UNITS, markTc, plusMinus, temperatureGrid } from './shared';

/** m, E, C and χ against temperature at four sizes, beside the exact curves. */

const SIZES = [8, 16, 32, 64];
const T_LO = 1;
const T_HI = 4.6;
const GRID = temperatureGrid(T_LO, T_HI, 27);
const FINE = Array.from({ length: 181 }, (_, i) => T_LO + ((T_HI - T_LO) * i) / 180);
const EXACT_TS = temperatureGrid(T_LO, T_HI, 33);
const TARGET = 4000;
const MARGIN = { left: 48, right: 10, top: 14, bottom: 36 };

type Quantity = 'm' | 'e' | 'C' | 'chi';
interface ChartSpec {
  title: string;
  range: [number, number];
  ticks: number[];
  log: boolean;
}
const CHARTS: Record<Quantity, ChartSpec> = {
  m: { title: 'magnetisation ⟨|m|⟩', range: [0, 1.08], ticks: [0, 0.5, 1], log: false },
  e: { title: 'energy per spin, J', range: [-2.1, 0], ticks: [-2, -1.5, -1, -0.5, 0], log: false },
  C: { title: 'heat capacity per spin, k', range: [0, 2.6], ticks: [0, 1, 2], log: false },
  chi: { title: 'susceptibility per spin', range: [-3, 2], ticks: [-3, -2, -1, 0, 1, 2], log: true },
};
/** Infinite-lattice curves on a grid that comes very close to T_c without touching it. */
const CLOSE = [...FINE, ...Array.from({ length: 24 }, (_, i) => ISING_TC + (i % 2 ? 1 : -1) * 10 ** (-1 - i / 4))].sort((a, b) => a - b);

function valueOf(o: Observables, q: Quantity) {
  return o[q];
}

function Chart({
  quantity,
  runs,
  tick,
  shown,
  finite,
  meanField,
  exact8,
  T,
  onT,
}: {
  quantity: Quantity;
  runs: Run[];
  tick: number;
  shown: number[];
  finite: boolean;
  meanField: boolean;
  exact8: MagneticPoint[];
  T: number;
  onT: (T: number) => void;
}) {
  const spec = CHARTS[quantity];
  const y = (v: number) => (spec.log ? Math.log10(Math.max(1e-9, v)) : v);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [T_LO, T_HI], spec.range, MARGIN);
      drawAxes(ctx, plot, [1, 2, 3, 4], spec.ticks, { xLabel: 'temperature', fmtY: spec.log ? power : (v) => fixed(v, Number.isInteger(v) ? 0 : 1) });
      markTc(ctx, plot);
      if (meanField) {
        const pts = FINE.map((t): [number, number] => {
          const m = meanFieldMagnetisation(t);
          if (quantity === 'm') return [t, m];
          if (quantity === 'e') return [t, -2 * m * m];
          if (quantity === 'C') return [t, (-2 * meanFieldMagnetisation(t + 1e-3) ** 2 + 2 * meanFieldMagnetisation(t - 1e-3) ** 2) / 2e-3];
          return [t, NaN];
        });
        drawCurve(ctx, plot, pts, INK.other, 1.75, [2, 3]);
      }
      if (finite) {
        for (const L of shown) {
          if (quantity === 'e' || quantity === 'C') drawCurve(ctx, plot, finiteCurves()[L][quantity], SIZE_COLOUR[L], 1.25);
          else if (L === 8) drawCurve(ctx, plot, exact8.map((p): [number, number] => [p.T, y(quantity === 'm' ? p.m : p.chi)]), SIZE_COLOUR[8], 1.25);
        }
      }
      if (quantity === 'm') drawCurve(ctx, plot, CLOSE.map((t): [number, number] => [t, yangMagnetisation(t)]), INK.exact, 2, [6, 4]);
      if (quantity === 'e') drawCurve(ctx, plot, FINE.map((t): [number, number] => [t, onsagerEnergy(t)]), INK.exact, 2, [6, 4]);
      if (quantity === 'C') drawCurve(ctx, plot, CLOSE.map((t): [number, number] => [t, onsagerHeatCapacity(t)]), INK.exact, 2, [6, 4]);
      for (const run of runs) {
        if (!shown.includes(run.L) || !run.result) continue;
        const { value, error } = valueOf(run.result, quantity);
        if (spec.log) {
          if (value > 0) errorDot(ctx, plot, run.T, y(value), error > 0 ? Math.min(0.6, error / value / Math.LN10) : NaN, SIZE_COLOUR[run.L], 2.5);
        } else errorDot(ctx, plot, run.T, value, error, SIZE_COLOUR[run.L], 2.5);
      }
      line(ctx, plot.x(T), plot.top, plot.x(T), plot.top + plot.height, INK.accentSoft, 2);
      label(ctx, spec.title, plot.left + plot.width - 6, plot.top + (quantity === 'e' ? plot.height - 10 : 10), INK.text, 'right', SMALL);
    },
    [tick, shown, finite, meanField, exact8, T],
  );
  const drag = useDrag((px) => {
    const el = ref.current;
    if (el) onT(clamp(makePlot(el.clientWidth, el.clientHeight, [T_LO, T_HI], [0, 1], MARGIN).xInv(px), T_LO, T_HI));
  });
  return <canvas ref={ref} className="h-[230px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`${spec.title} against temperature, measured and exact. Drag to choose a temperature.`} {...drag} />;
}

let finiteCache: Record<number, { e: [number, number][]; C: [number, number][] }> | null = null;
function finiteCurves() {
  finiteCache ??= Object.fromEntries(
    SIZES.map((L) => [L, { e: FINE.map((t): [number, number] => [t, finiteEnergy(L, t)]), C: FINE.map((t): [number, number] => [t, finiteHeatCapacity(L, t)]) }]),
  );
  return finiteCache;
}

export function MeasurePanel() {
  const [shown, setShown] = useState<number[]>([8, 16, 64]);
  const [finite, setFinite] = useState(1);
  const [meanField, setMeanField] = useState(false);
  const [running, setRunning] = useState(true);
  const [T, setT] = useState(ISING_TC);
  const [visible, watch] = useVisible();
  const { runs, tick, done, restart, samples } = useRuns(SIZES, GRID, running && visible, TARGET);
  const exact8 = useExactMagnetic(8, EXACT_TS, visible);

  const largest = shown.length ? Math.max(...shown) : 64;
  const nearest = useMemo(() => GRID.reduce((a, b) => (Math.abs(b - T) < Math.abs(a - T) ? b : a)), [T]);
  const here = runs.find((r) => r.L === largest && r.T === nearest)?.result ?? null;
  const props = { runs, tick, shown, finite: finite === 1, meanField, exact8, T: nearest, onT: setT };

  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <Chart quantity="m" {...props} />
        <Chart quantity="e" {...props} />
        <Chart quantity="chi" {...props} />
        <Chart quantity="C" {...props} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {SIZES.map((L) => (
            <ToggleButton key={L} pressed={shown.includes(L)} onPressedChange={(on) => setShown(on ? [...shown, L].sort((a, b) => a - b) : shown.filter((v) => v !== L))}>
              <span style={{ borderBottom: `3px solid ${SIZE_COLOUR[L]}` }}>
                {L} × {L}
              </span>
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setRunning((v) => !v)} primary={!running} disabled={done}>
            {done ? 'Finished' : running ? 'Pause' : 'Go on measuring'}
          </ActionButton>
          <ActionButton onClick={restart}>Measure afresh</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 1, label: 'Exact curve for each size' },
              { value: 0, label: 'Only the endless lattice' },
            ]}
            value={finite}
            onValueChange={setFinite}
            aria-label="Which exact curves"
          />
          <ToggleButton pressed={meanField} onPressedChange={setMeanField}>
            Mean field
          </ToggleButton>
        </div>
        <LabeledSlider label="Temperature to read off, J/k" value={T} displayValue={fixed(nearest, 3)} min={T_LO} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={here ? plusMinus(here.m.value, here.m.error) : '—'} label={`⟨|m|⟩, ${largest} × ${largest}. Endless lattice: ${fixed(yangMagnetisation(nearest), 4)}`} />
          <DemoStat value={here ? plusMinus(here.e.value, here.e.error) : '—'} label={`energy. Exact at this size: ${fixed(finiteEnergy(largest, nearest), 4)}. Endless: ${fixed(onsagerEnergy(nearest), 4)}`} tone="orange" />
          <DemoStat value={here ? plusMinus(here.C.value, here.C.error) : '—'} label={`heat capacity. Exact at this size: ${fixed(finiteHeatCapacity(largest, nearest), 3)}. Endless: ${Math.abs(nearest - ISING_TC) < 1e-9 ? 'infinite' : fixed(onsagerHeatCapacity(nearest), 3)}`} tone="amber" />
          <DemoStat value={samples.toLocaleString('en-US')} label={`samples so far at each of ${runs.length} settings (up to ${TARGET.toLocaleString('en-US')})`} />
        </div>
        <DemoCallout>
          {meanField
            ? 'Mean field lets each spin feel the average of all the others instead of its own four neighbours. It finds a transition, but at 4 instead of 2.269, with the wrong shape at the corner and no warning above it: near T_c what matters is that neighbours agree locally, which an average cannot know.'
            : 'On a small lattice every curve is smooth. Make it larger and the magnetisation falls more and more steeply, the heat capacity’s peak grows (slowly, as the logarithm of the side), and the susceptibility’s peak grows fast. Only the endless lattice has a corner, and that is what a phase transition is.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            exact, endless lattice: Yang’s m, Onsager’s E and C
          </Key>
          {finite === 1 && <Key colour={INK.muted}>thin lines: exact for that size (E and C at any size from Kaufman’s formula; m and χ at 8 by summing every state)</Key>}
          {meanField && (
            <Key colour={INK.other} dashed>
              mean field
            </Key>
          )}
        </Legend>
        <DemoNote>
          {UNITS} Dots: Wolff’s clusters, with one standard error found by blocking. χ is N(⟨m²⟩ − ⟨|m|⟩²)/kT and C is N(⟨e²⟩ − ⟨e⟩²)/kT², both from the fluctuations of a run. No formula is known for the susceptibility of an endless lattice in closed form.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
