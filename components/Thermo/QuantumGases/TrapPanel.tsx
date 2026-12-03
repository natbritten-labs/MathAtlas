'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Trap, bosonOccupation, bosonRatios, boxFraction, groundShare, scaleTemperature, trapFraction } from '@/lib/thermo/quantum-gases';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { line } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped } from '../Boltzmann/shared';
import { heading } from './shared';

/** A fixed number of bosons, cooled: the share in the lowest level, counted exactly, and the sharp law it tends to. */

const SIZES = [10, 100, 1000];
const TRAPS: { value: Trap; label: string }[] = [
  { value: 'trap3', label: 'Trap, three dimensions' },
  { value: 'box3', label: 'Box, three dimensions' },
  { value: 'trap1', label: 'Trap, one dimension' },
];
/** Ten, a hundred, a thousand atoms. */
const COLOURS = [SERIES[0], SERIES[3], SERIES[6]];
const T_LO = 0.03;
const T_HI = 1.6;
const POINTS = 64;
const MARGIN = { left: 60, right: 14, top: 18, bottom: 38 };
const LAW: Partial<Record<Trap, (t: number) => number>> = { trap3: trapFraction, box3: boxFraction };
const GRID = Array.from({ length: POINTS }, (_, i) => T_LO + ((T_HI - T_LO) * i) / (POINTS - 1));

/** The lowest levels of each trap: energy above the bottom and how many states share it. */
function levelsOf(kind: Trap, count: number): { e: number; g: number }[] {
  if (kind === 'trap1') return Array.from({ length: count }, (_, s) => ({ e: s, g: 1 }));
  if (kind === 'trap3') return Array.from({ length: count }, (_, s) => ({ e: s, g: ((s + 1) * (s + 2)) / 2 }));
  const found = new Map<number, number>();
  for (let a = 1; a < 12; a++) for (let b = 1; b < 12; b++) for (let c = 1; c < 12; c++) found.set(a * a + b * b + c * c - 3, (found.get(a * a + b * b + c * c - 3) ?? 0) + 1);
  return [...found.entries()]
    .sort((p, q) => p[0] - q[0])
    .slice(0, count)
    .map(([e, g]) => ({ e, g }));
}

export function TrapPanel() {
  const [kind, setKind] = useState<Trap>('trap3');
  const [size, setSize] = useState(1);
  const [t, setT] = useState(0.55);
  const [tick, redraw] = useRedraw();
  const N = SIZES[size];
  const scale = useMemo(() => SIZES.map((n) => scaleTemperature(kind, n)), [kind]);

  // The exact curves, worked out a few points at a time.
  const work = useRef<{ kind: Trap; curves: number[][] }>({ kind, curves: SIZES.map(() => []) });
  if (work.current.kind !== kind) work.current = { kind, curves: SIZES.map(() => []) };
  const { curves } = work.current;
  const busy = curves.some((c) => c.length < POINTS);
  useChunkedLoop((budget) => {
    const until = performance.now() + budget;
    while (performance.now() < until) {
      const i = curves.findIndex((c) => c.length < POINTS);
      if (i < 0) {
        redraw();
        return false;
      }
      curves[i].push(groundShare(kind, SIZES[i], GRID[curves[i].length] * scale[i]));
    }
    redraw();
    return true;
  }, busy);

  const T = t * scale[size];
  const ratios = useMemo(() => bosonRatios(kind, N, T), [kind, N, T]);
  const share = bosonOccupation(ratios, 0, T) / N;
  const levels = useMemo(() => levelsOf(kind, 26), [kind]);
  const held = levels.map(({ e, g }) => g * bosonOccupation(ratios, e, T));
  const law = LAW[kind];

  const wellRef = useCanvas(
    (ctx, w, h) => {
      heading(ctx, `${N} bosons`, w / 2, INK.text);
      const bottom = h - 16;
      const top = 42;
      const high = Math.min(22, Math.max(6, 4 * T, levels[6].e));
      const yOf = (e: number) => bottom - (e / high) * (bottom - top);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (kind === 'box3') {
        ctx.moveTo(16, top);
        ctx.lineTo(16, bottom + 5);
        ctx.lineTo(w - 16, bottom + 5);
        ctx.lineTo(w - 16, top);
      } else
        for (let i = 0; i <= 60; i++) {
          const u = -1 + i / 30;
          const x = w / 2 + u * (w / 2 - 12);
          const y = bottom + 5 - u * u * (bottom + 5 - top);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      ctx.stroke();
      levels.forEach(({ e }, i) => {
        if (e > high) return;
        const y = yOf(e);
        const half = kind === 'box3' ? w / 2 - 22 : Math.max(8, Math.sqrt(Math.max(0.02, (bottom + 5 - y) / (bottom + 5 - top))) * (w / 2 - 12) - 4);
        line(ctx, w / 2 - half, y, w / 2 + half, y, INK.grid);
        const n = held[i];
        if (n < 0.02) return;
        // Each disc is one atom on average; a pale one is part of an atom. Crowds are stacked.
        const whole = Math.floor(n + 0.02);
        const drawn = Math.min(200, whole + (n - whole > 0.02 ? 1 : 0));
        const room = i === 0 ? w - 40 : 2 * half;
        const step = Math.max(0.6, Math.min(6, room / drawn));
        for (let k = 0; k < drawn; k++) {
          ctx.globalAlpha = k < whole ? 0.9 : Math.max(0.12, n - whole);
          disc(ctx, w / 2 + (k - (drawn - 1) / 2) * step, y, i === 0 ? 3.2 : 2.4, i === 0 ? INK.accent : INK.work);
        }
        ctx.globalAlpha = 1;
      });
      label(ctx, `${fixed(share * N, share * N < 10 ? 1 : 0)} in the lowest`, w / 2, 27, INK.accent, 'center', SMALL);
    },
    [kind, N, t],
  );

  const plotFor = (w: number, h: number) => makePlot(w, h, [0, T_HI], [0, 1.05], MARGIN);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [0, 0.4, 0.8, 1.2, 1.6], [0, 0.25, 0.5, 0.75, 1], { xLabel: law ? 'temperature ÷ T_c' : 'temperature ÷ scale', yLabel: 'share in the lowest level' });
      if (law) drawCurve(ctx, plot, Array.from({ length: 201 }, (_, i): [number, number] => [(T_HI * i) / 200, law((T_HI * i) / 200)]), INK.exact, 2.5, [7, 4]);
      curves.forEach((c, i) => drawCurve(ctx, plot, c.map((y, k): [number, number] => [GRID[k], y]), COLOURS[i], i === size ? 3 : 1.5));
      clipped(ctx, plot, () => disc(ctx, plot.x(t), plot.y(share), 6, INK.accent));
      line(ctx, plot.x(t), plot.top, plot.x(t), plot.top + plot.height, INK.accent, 1, [3, 4]);
    },
    [kind, size, t, tick],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (el) setT(clamp(plotFor(el.clientWidth, el.clientHeight).xInv(x), T_LO, T_HI));
  });

  return (
    <div>
      <div className="grid grid-cols-[2fr_3fr]" style={{ background: INK.background }}>
        <canvas ref={wellRef} className="h-[320px] w-full" role="img" aria-label={`${N} bosons on the levels of a trap, ${fixed(share * N, 1)} of them in the lowest.`} />
        <canvas
          ref={chartRef}
          className="h-[320px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label="Share of the atoms in the lowest level against temperature, for ten, a hundred and a thousand atoms. Drag to change the temperature."
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={TRAPS} value={kind} onValueChange={setKind} aria-label="What holds them" />
          <OptionGroup options={SIZES.map((n, i) => ({ value: i, label: `${n} atoms` }))} value={size} onValueChange={setSize} aria-label="How many atoms" />
        </div>
        <LabeledSlider label={law ? 'Temperature over T_c (or drag on the chart)' : 'Temperature over its scale (or drag on the chart)'} value={t} displayValue={fixed(t, 2)} min={T_LO} max={T_HI} step={0.01} onValueChange={setT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(share * N, 1)} of ${N}`} label="in the single lowest level, counted exactly" tone="rose" />
          <DemoStat value={law ? `${fixed(law(t) * 100, 1)}%` : 'none'} label={law ? (kind === 'trap3' ? 'the law for endless atoms: 1 − (T/T_c)³' : 'the law for endless atoms: 1 − (T/T_c)^{3/2}') : 'sharp law: there is no transition in one dimension'} tone="teal" />
          <DemoStat value={sig(T, 3)} label={kind === 'box3' ? 'kT, in units of h²/8mL²' : 'kT, in rungs of the trap (ħω)'} />
          <DemoStat value={fixed(held[1], 2)} label={`in the next level up, though ${levels[1].g === 1 ? 'one state is' : `${levels[1].g} states are`} there`} tone="amber" />
        </div>
        <DemoCallout>
          {!law
            ? 'In one dimension the crowding creeps in with no corner. If the trap is made larger with the crowding at its centre kept the same, the temperature at which it creeps in sinks towards zero, as one over the logarithm of N, so that endless atoms never condense at all. A true beginning needs levels that multiply quickly enough with energy to run out of room all at once.'
            : t > 1.05 && share > 0.08
              ? `The sharp law says none, but ${fixed(100 * share, 0)}% of these ${N} atoms are already in the lowest level. A small system has no sharp beginning: with the levels this sparse, the lowest is simply among the few in reach.`
            : t > 1.05
              ? `At this temperature kT is ${sig(T, 2)} of the trap’s units of energy, with many states in reach, and no one of them holds a large share. Drag the temperature down through the critical one.`
              : t > 0.8
                ? 'The levels above are running out of room: they can hold only so many at each temperature, and the rest have nowhere else to go. They drop into a single state together. More atoms make the corner sharper.'
                : `${fixed(100 * share, 0)}% of the atoms now share one state, with kT still ${sig(T, 2)} of the trap’s units of energy. This is not the atoms freezing out one by one, as Boltzmann’s factor would have them; it happens while there is ample warmth to lift every one.`}
        </DemoCallout>
        <Legend>
          {SIZES.map((n, i) => (
            <Key key={n} colour={COLOURS[i]}>
              {n} atoms, exact
            </Key>
          ))}
          {law && (
            <Key colour={INK.exact} dashed>
              endless atoms
            </Key>
          )}
        </Legend>
        <DemoNote>
          Ideal bosons: no forces between them. Each curve sums over every state of exactly N atoms (the recursion is in the drawer below); k = 1. A disc stands for one atom on average and a pale one for less, with at most 200 drawn on a line.
          In the round trap a finite cloud condenses a little late, and in the box, whose walls thin out the levels, a little early; both gaps close slowly, about as 1 over the cube root of N.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
