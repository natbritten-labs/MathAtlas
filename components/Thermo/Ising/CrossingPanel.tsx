'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, type Measured, crossing } from '@/lib/thermo/ising';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag } from '../SecondLaw/shared';
import { clipped, grip } from '../Boltzmann/shared';
import { useExactMagnetic, useRuns } from './runs';
import { SIZE_COLOUR, UNITS, plusMinus, temperatureMark } from './shared';

/** Binder's cumulant at several sizes: the curves cross at T_c, and the reader reads it off. */

const SIZES = [8, 16, 32];
const steps = (lo: number, hi: number, n: number) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
const VIEWS = {
  wide: { Ts: steps(1.8, 3, 13), x: [1.75, 3.05] as [number, number], y: [0, 0.74] as [number, number], yTicks: [0, 0.2, 0.4, 0.6], xTicks: [1.8, 2, 2.2, 2.4, 2.6, 2.8, 3] },
  close: { Ts: steps(2.23, 2.31, 9), x: [2.222, 2.318] as [number, number], y: [0.56, 0.66] as [number, number], yTicks: [0.56, 0.58, 0.6, 0.62, 0.64], xTicks: [2.24, 2.26, 2.28, 2.3] },
};
type View = keyof typeof VIEWS;
const TARGET = { wide: 6000, close: 40_000 };
const MARGIN = { left: 60, right: 14, top: 14, bottom: 38 };

/** A measured curve at T, on straight lines between its points. */
function between(Ts: readonly number[], values: (Measured | null)[], T: number): number {
  for (let i = 0; i + 1 < Ts.length; i++) {
    if (T < Ts[i] || T > Ts[i + 1]) continue;
    const f = (T - Ts[i]) / (Ts[i + 1] - Ts[i]);
    return (1 - f) * (values[i]?.value ?? NaN) + f * (values[i + 1]?.value ?? NaN);
  }
  return NaN;
}

export function CrossingPanel() {
  const [view, setView] = useState<View>('wide');
  const [T, setT] = useState(2.45);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const spec = VIEWS[view];
  const { runs, tick, done, restart, samples } = useRuns(SIZES, spec.Ts, running && visible, TARGET[view]);
  const exact = useExactMagnetic(8, spec.Ts, visible);

  const curves = SIZES.map((L) => spec.Ts.map((t) => runs.find((r) => r.L === L && r.T === t)?.result?.U ?? null));
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, spec.x, spec.y, MARGIN);
      drawAxes(ctx, plot, w < 420 ? spec.xTicks.filter((_, i) => i % 2 === 0) : spec.xTicks, spec.yTicks, { xLabel: 'temperature (drag the line)', yLabel: 'Binder’s cumulant U', fmtX: (v) => fixed(v, view === 'wide' ? 1 : 2), fmtY: (v) => fixed(v, view === 'wide' ? 1 : 2) });
      drawCurve(ctx, plot, exact.map((p): [number, number] => [p.T, p.U]), INK.exact, 2, [6, 4]);
      clipped(ctx, plot, () => {
        SIZES.forEach((L, j) => {
          drawCurve(ctx, plot, spec.Ts.map((t, i): [number, number] => [t, curves[j][i]?.value ?? NaN]), SIZE_COLOUR[L], 1.5);
          curves[j].forEach((u, i) => u && u.value >= spec.y[0] && errorDot(ctx, plot, spec.Ts[i], u.value, u.error, SIZE_COLOUR[L], 3));
        });
      });
      if (view === 'wide') {
        line(ctx, plot.left, plot.y(2 / 3), plot.left + plot.width, plot.y(2 / 3), INK.muted, 1, [2, 4]);
        label(ctx, '2/3: the lattice has decided', plot.left + plot.width - 8, plot.y(2 / 3) - 10, INK.dim, 'right', SMALL);
      }
      const x = clamp(T, spec.x[0], spec.x[1]);
      line(ctx, plot.x(x), plot.top, plot.x(x), plot.top + plot.height, INK.accent, 2);
      grip(ctx, plot.x(x), plot.top + plot.height - 12, INK.accent);
      if (done) temperatureMark(ctx, plot, ISING_TC, '2.2692');
            if (view === 'wide') label(ctx, '0: it is undecided', plot.left + 8, plot.y(0.02), INK.dim, 'left', SMALL);
    },
    [tick, view, T, exact, done],
  );
  const drag = useDrag((px) => {
    const el = ref.current;
    if (el) setT(clamp(makePlot(el.clientWidth, el.clientHeight, spec.x, spec.y, MARGIN).xInv(px), spec.Ts[0], spec.Ts[spec.Ts.length - 1]));
  });

  const here = SIZES.map((_, j) => between(spec.Ts, curves[j], T));
  const spread = Math.max(...here) - Math.min(...here);
  const ready = curves.every((c) => c.every((u) => u && u.error > 0));
  const pair = (a: number, b: number) => (view === 'close' && ready ? crossing(spec.Ts, curves[a] as Measured[], curves[b] as Measured[]) : { value: NaN, error: NaN });
  const small = pair(1, 0);
  const large = pair(2, 1);

  return (
    <div ref={watch}>
      <canvas ref={ref} className="h-[360px] w-full cursor-ew-resize touch-pan-y" style={{ background: INK.background }} role="img" aria-label="Binder’s cumulant against temperature for three sizes of lattice. Drag the line to where they cross." {...drag} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'wide', label: 'The whole range' },
              { value: 'close', label: 'Close up' },
            ]}
            value={view}
            onValueChange={(v) => {
              setView(v as View);
              setT((t) => clamp(t, VIEWS[v as View].Ts[0], VIEWS[v as View].Ts[VIEWS[v as View].Ts.length - 1]));
            }}
            aria-label="How much of the curve to see"
          />
          <ActionButton onClick={() => setRunning((v) => !v)} primary={!running} disabled={done}>
            {done ? 'Finished' : running ? 'Pause' : 'Go on measuring'}
          </ActionButton>
          <ActionButton onClick={restart}>Measure afresh</ActionButton>
        </div>
        <LabeledSlider label="Your line, at temperature" value={T} displayValue={fixed(T, 3)} min={spec.Ts[0]} max={spec.Ts[spec.Ts.length - 1]} step={0.001} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(T, 3)} label="your reading" tone="rose" />
          <DemoStat value={Number.isFinite(spread) ? fixed(spread, 3) : '—'} label={`difference between the curves there: ${SIZES.map((L, j) => `${L}: ${fixed(here[j], 3)}`).join(', ')}`} />
          <DemoStat
            value={view === 'close' ? plusMinus(large.value, large.error) : 'close up only'}
            label={view === 'close' && Number.isFinite(small.value) ? `where 16 and 32 cross, from a parabola fitted to their difference (8 and 16: ${plusMinus(small.value, small.error)})` : 'where 16 and 32 cross, from a parabola fitted to their difference'}
          />
          <DemoStat value={fixed(ISING_TC, 4)} label="exact: 2/ln(1 + √2)" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(T - ISING_TC) < 0.01
            ? 'Here the size makes no difference: a lattice of 8 and a lattice of 32 are as decided as one another. That can only happen at the critical temperature, where there are patches of every size and a larger lattice looks like a smaller one.'
            : T < ISING_TC
              ? 'Here the larger lattice is the more decided. Make it larger still and it would be wholly so.'
              : 'Here the larger lattice is the less decided: it has room for more patches, and their directions cancel. Move the line to where size stops mattering.'}
        </DemoCallout>
        <Legend>
          {SIZES.map((L) => (
            <Key key={L} colour={SIZE_COLOUR[L]}>
              {L} × {L}, measured
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            8 × 8, every state summed
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} U = 1 − ⟨m⁴⟩/3⟨m²⟩² is ⅔ when m is always the same size and 0 when it is a bell curve about nothing. {samples.toLocaleString('en-US')} samples of {TARGET[view].toLocaleString('en-US')} at each point, by Wolff’s clusters. Small lattices cross a
          little off T<sub>c</sub>, 8 and 16 more than 16 and 32. The error is the scatter’s alone.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
