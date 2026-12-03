'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { G_EARTH, rk4Step } from '@/lib/mechanics/integrators';
import { LIGHT, YEAR, betaFromMomentum, pushEquations, pushedDistance, pushedSpeed } from '@/lib/mechanics/limits';
import { INK, arrow, disc, drawAxes, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, line, plotCurve, useRedraw, useStepBudget } from '../Action/shared';
import { NEWTON, horizontalAt, verticalAt } from './shared';

/**
 * A constant force for ever, on Newton's particle and on Einstein's. Both gain
 * momentum at the same steady rate; only one gains speed at a steady rate.
 * Stepped with RK4 in units where c = 1, in years.
 */

/** Physics step, years. */
const H = 1 / 400;
/** Years of simulated time per second of animation. */
const PACE = 0.4;
const SPAN = 4;

export function PushPanel() {
  const [g, setG] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();
  const budget = useStepBudget(H);
  const state = useRef([0, 0, 0, 0]);
  const time = useRef(0);
  const trail = useRef<[number, number, number][]>([[0, 0, 0]]);

  /** The push per unit mass, in light-speeds per year. */
  const push = (g * G_EARTH * YEAR) / LIGHT;

  const restart = () => {
    state.current = [0, 0, 0, 0];
    time.current = 0;
    trail.current = [[0, 0, 0]];
    redraw();
  };

  const step = (n: number) => {
    const f = pushEquations(push);
    for (let i = 0; i < n && time.current < SPAN - H / 2; i++) {
      state.current = rk4Step(f, time.current, state.current, H);
      time.current += H;
      if (Math.round(time.current / H) % 8 === 0) {
        trail.current.push([time.current, state.current[1], betaFromMomentum(state.current[3])]);
      }
    }
    if (time.current >= SPAN - H / 2) setRunning(false);
    redraw();
  };
  useAnimationLoop((dt) => step(budget(dt * PACE * (slow ? 0.25 : 1))), running);

  const t = time.current;
  const newton = state.current[1];
  const einstein = betaFromMomentum(state.current[3]);
  const predicted = pushedSpeed(g * G_EARTH, t * YEAR).einstein / LIGHT;
  const gap = pushedDistance(g * G_EARTH, t * YEAR).einstein / (LIGHT * YEAR);
  /** When Newton's particle would pass c. */
  const crossing = 1 / push;
  const top = Math.max(1.6, Math.min(3, push * SPAN));

  const raceRef = useCanvas(
    (ctx, width, height) => {
      const left = 22;
      const right = width - 22;
      const far = Math.max(3, state.current[0] * 1.2);
      const x = (d: number) => left + (d / far) * (right - left);
      const rows = [height * 0.3, height * 0.68];
      for (const y of rows) line(ctx, left, y + 12, right, y + 12, INK.grid, 2);
      for (const tickAt of niceTicks(0, far, 5)) {
        line(ctx, x(tickAt), height - 20, x(tickAt), height - 25, INK.axis, 1);
        label(ctx, `${fixed(tickAt, tickAt % 1 ? 1 : 0)}`, x(tickAt), height - 11, INK.dim, 'center');
      }
      label(ctx, 'light-years travelled', right, 12, INK.dim, 'right');
      const lightAt = Math.min(x(time.current), right);
      line(ctx, lightAt, 24, lightAt, height - 26, '#fde68a', 1.5, [3, 3]);
      label(ctx, 'a flash of light sent at the start', Math.max(lightAt - 6, 190), height - 36, '#fde68a', 'right');
      const ships: [string, number, number, string][] = [
        ['Newton', state.current[0], newton, NEWTON],
        ['Einstein', state.current[2], einstein, INK.body],
      ];
      ships.forEach(([name, d, v, colour], i) => {
        const y = rows[i];
        disc(ctx, x(d), y, 8, colour);
        arrow(ctx, x(d) + 10, y - 3, 22, 0, INK.force, 2.5);
        arrow(ctx, x(d), y - 14, v * 34, 0, INK.velocity, 2.5);
        label(ctx, name, left, y - 22, colour);
      });
    },
    [tick, g],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, SPAN], [0, top], { left: 52, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], niceTicks(0, top, 5), {
        xLabel: 'time, years',
        yLabel: 'speed, in units of c',
        fmtY: (v) => fixed(v, 1),
      });
      horizontalAt(ctx, plot, 1, '#fde68a', [2, 3], 1.5);
      label(ctx, 'the speed of light', plot.left + plot.width - 6, plot.y(1) - 9, '#fde68a', 'right');
      const formula: [number, number][] = [];
      for (let i = 0; i <= 120; i++) formula.push([(i / 120) * SPAN, betaFromMomentum((push * i * SPAN) / 120)]);
      plotCurve(ctx, plot, formula, INK.exact, 1.5, [5, 5]);
      plotCurve(ctx, plot, trail.current.map(([a, b]): [number, number] => [a, b]), NEWTON, 2.5, [8, 5]);
      plotCurve(ctx, plot, trail.current.map(([a, , b]): [number, number] => [a, b]), INK.body, 3);
      verticalAt(ctx, plot, time.current, INK.muted);
      if (newton < top) disc(ctx, plot.x(t), plot.y(newton), 4, NEWTON);
      disc(ctx, plot.x(t), plot.y(einstein), 4, INK.body);
    },
    [tick, g],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={raceRef} className="h-[190px] w-full" role="img" aria-label="Two particles pushed equally hard from the same start, one obeying Newton and one Einstein, with a flash of light" />
        <canvas ref={chartRef} className="h-[260px] w-full" role="img" aria-label="Speed against time: Newton’s straight line passes the speed of light, Einstein’s curve levels off below it" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => (t >= SPAN - H / 2 ? (restart(), setRunning(true)) : setRunning((r) => !r))} onStep={() => step(20)} slow={slow} onSlow={setSlow}>
          <ActionButton
            primary
            onClick={() => {
              restart();
              setRunning(true);
            }}
          >
            Start again
          </ActionButton>
        </SimButtons>
        <LabeledSlider
          label="Constant push on each kilogram"
          value={g}
          displayValue={`${fixed(g, 1)} times its weight`}
          min={0.2}
          max={3}
          step={0.1}
          onValueChange={(v) => {
            setG(v);
            restart();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(t, 2)} years`} label="time pushed, by the clocks left behind" tone="orange" />
          <DemoStat value={`${fixed(newton, 4)} c`} label="Newton’s speed, at" tone="emerald" alarming={newton > 1} />
          <DemoStat value={`${fixed(einstein, 4)} c`} label="Einstein’s speed, simulated" tone="orange" />
          <DemoStat value={`${fixed(predicted, 4)} c`} label="formula: at/√(1 + (at/c)²)" tone="teal" />
        </div>
        <DemoCallout>
          {newton < 0.1
            ? 'At first there is nothing to choose between them. The two particles are pushed equally hard and move together.'
            : newton < 1
              ? `The gap opens. Newton’s particle will pass the speed of light after ${fixed(crossing, 2)} years; Einstein’s has covered ${fixed(gap, 2)} light-years and is already gaining speed more slowly.`
              : `Newton’s particle went straight through the speed of light at ${fixed(crossing, 2)} years, as if nothing were there. Einstein’s has exactly as much momentum, ${fixed(state.current[3], 2)} mc, and never reaches c.`}
        </DemoCallout>
        <Legend>
          <Key colour={NEWTON} dashed>Newton</Key>
          <Key colour={INK.body}>Einstein</Key>
          <Key colour={INK.exact} dashed>Einstein’s formula</Key>
          <Key colour={INK.force}>the push</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          Both obey the same law, force = rate of change of momentum, with the same constant force; they differ only in how momentum is
          related to speed. The push of one “weight” is 9.81 newtons on each kilogram. Empty space, one direction, no limit on fuel. Stepped
          with fourth-order Runge–Kutta, 400 steps a year.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
