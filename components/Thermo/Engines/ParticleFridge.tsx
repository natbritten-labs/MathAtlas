'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  ENGINE_DISCS,
  ENGINE_RADIUS,
  advanceRunner,
  createParticleEngine,
  createRunner,
  idealFridge,
  measureCycles,
  planCycle,
  planPeriod,
  pressureFromImpulse,
  wallImpulse,
  type Contact,
} from '@/lib/thermo/cycles';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { cylinderLayout, drawCylinder, engineWallColour, useFrames, useRedraw } from './shared';

/** Carnot's four strokes of the simulated gas in the opposite order: an anticlockwise loop that moves heat from cold to hot. */

const RATE = 4;
const LONGEST = 2.2;

export function ParticleFridge() {
  const [hot, setHot] = useState(1.5);
  const [speed, setSpeed] = useState(0.06);
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [tick, redraw] = useRedraw();
  const plan = useMemo(() => planCycle('fridge', { n: ENGINE_DISCS, radius: ENGINE_RADIUS, hot, cold: 1, speed }), [hot, speed]);

  const begin = () => {
    const engine = createParticleEngine({ hot, cold: 1, width: plan.width, temperature: hot, seed: 11 });
    return {
      plan,
      runner: createRunner(engine, plan.strokes),
      trace: [] as { width: number; pressure: number; contact: Contact }[],
      impulse: 0,
      time: 0,
    };
  };
  const session = useRef<ReturnType<typeof begin> | null>(null);
  // A new plan (from a slider) starts a new run.
  if (session.current === null || session.current.plan !== plan) session.current = begin();
  const s = session.current;
  const { engine } = s.runner;
  const { gas } = engine;

  const advance = (dt: number) => {
    const began = performance.now();
    const total = dt * RATE * (fast ? 4 : 1);
    const slices = Math.max(1, Math.ceil(total / 0.05));
    const h = total / slices;
    const window = clamp(planPeriod(plan.strokes) / 45, 0.2, 1.2);
    for (let i = 0; i < slices && performance.now() - began < 12; i++) {
      const before = wallImpulse(gas);
      advanceRunner(s.runner, h);
      s.impulse += wallImpulse(gas) - before;
      s.time += h;
      if (s.time >= window) {
        s.trace.push({ width: gas.width, pressure: pressureFromImpulse(gas, s.impulse, s.time), contact: engine.contact });
        if (s.trace.length > 150) s.trace.shift();
        s.impulse = 0;
        s.time = 0;
      }
    }
    redraw();
  };
  useFrames(advance, running);

  const n = gas.n;
  const settled = s.runner.records.slice(1);
  const m = measureCycles(settled);
  const lifted = -m.heatOut;
  const work = -m.work;
  const stroke = s.runner.strokes[s.runner.index];

  const gasRef = useCanvas(
    (ctx, width, height) => {
      drawCylinder(ctx, engine, cylinderLayout(width, height, LONGEST), Math.sqrt(1.5), LONGEST);
      label(ctx, stroke.name, 12, 12, engine.contact === 'insulated' ? INK.text : engineWallColour(engine.contact));
    },
    [tick, plan],
  );
  const planeRef = useCanvas(
    (ctx, width, height) => {
      let top = Math.max(...plan.loop.map((p) => p.pressure));
      for (const p of s.trace) top = Math.max(top, Math.min(p.pressure, 2 * top));
      const high = (1.08 * top) / n;
      const plot = makePlot(width, height, [0.3, LONGEST], [0, high], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0.5, 1, 1.5, 2], niceTicks(0, high, 4), { xLabel: 'area of the box', yLabel: 'pressure ÷ number of discs', fmtY: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, [...plan.loop, plan.loop[0]].map((p) => [p.width, p.pressure / n]), INK.exact, 1.75, [6, 4]);
      for (let i = 1; i < s.trace.length; i++) {
        const a = s.trace[i - 1];
        const b = s.trace[i];
        ctx.globalAlpha = 0.2 + (0.8 * i) / s.trace.length;
        drawCurve(ctx, plot, [[a.width, a.pressure / n], [b.width, b.pressure / n]], b.contact === 'insulated' ? INK.dim : engineWallColour(b.contact), 2);
      }
      ctx.globalAlpha = 1;
      const last = s.trace[s.trace.length - 1];
      if (last) disc(ctx, plot.x(last.width), plot.y(last.pressure / n), 5, INK.pressure);
    },
    [tick, plan],
  );

  return (
    <div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={gasRef} className="h-[240px] w-full" role="img" aria-label="A gas in a cylinder driven round Carnot’s strokes backwards" />
        <canvas ref={planeRef} className="h-[270px] w-full" role="img" aria-label="Pressure against area: the loop is traced anticlockwise" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(0.05)} disabled={running}>
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              session.current = begin();
              redraw();
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast forward 4×
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Hot temperature (cold is 1)" value={hot} displayValue={fixed(hot, 2)} min={1.2} max={2} step={0.05} tone="rose" onValueChange={setHot} />
          <LabeledSlider label="Piston speed ÷ thermal speed" value={speed} displayValue={fixed(speed, 2)} min={0.03} max={0.5} step={0.01} onValueChange={setSpeed} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={settled.length > 0 ? fixed(lifted / n, 2) : '—'} label={`heat taken from cold per disc per cycle, average of ${settled.length}`} tone="blue" alarming={settled.length > 0 && lifted < 0} />
          <DemoStat value={settled.length > 0 ? fixed(work / n, 2) : '—'} label="work put in per disc per cycle" tone="amber" />
          <DemoStat value={settled.length > 0 ? (lifted > 0 ? fixed(lifted / work, 2) : 'none lifted') : '—'} label="measured: heat lifted per unit of work" />
          <DemoStat value={fixed(idealFridge(hot, 1), 2)} label="ideal, T_c/(T_h − T_c)" tone="teal" />
        </div>
        <DemoCallout>
          {settled.length === 0
            ? 'Expanding while insulated makes the gas colder than the cold reservoir, so heat flows into it from there. Squeezing makes it hotter than the hot reservoir, so heat flows out of it there. The first cycle is not counted.'
            : lifted > 0
              ? 'Heat really is going from cold to hot, disc by disc. The work of the piston pays for it, and a hurried piston pays more than the ideal.'
              : 'Too fast: the gas heats itself by being hustled, and the cold reservoir is being warmed. Slow the piston down.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            slow-limit loop
          </Key>
          <Key colour={INK.hot}>touching hot</Key>
          <Key colour={INK.cold}>touching cold</Key>
          <Key colour={INK.dim}>insulated</Key>
        </Legend>
        <DemoNote>
          {ENGINE_DISCS} discs, flat gas, simulation units with k = 1 and the cold reservoir at 1. Cycle-to-cycle scatter is large with so few
          discs; let it run for several cycles.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
