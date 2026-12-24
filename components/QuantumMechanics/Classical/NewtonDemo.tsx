'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { averages } from '@/lib/quantum-mechanics/line';
import { TROUGH, launchTrough, stepTrough, troughHeight, type TroughRun } from '@/lib/quantum-mechanics/trough';
import { CanvasBox, DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, curve, disc, drawAxes, drawCurve, drawPhaseArea, fmt, makePlot, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/** A packet and a ball in the same trough, for heavier and heavier particles. */


const { half: HALF, depth: DEPTH, start: START, steps: STEPS } = TROUGH;
const MASSES = [1, 4, 16, 64, 256];

interface Live extends TroughRun {
  path: [number, number, number][];
}
const begin = (mass: number): Live => ({ ...launchTrough(mass), path: [[0, START, START]] });

export function NewtonDemo() {
  const palette = usePalette();
  const [pick, setPick] = useState(1);
  const [running, setRunning] = useState(true);
  const mass = MASSES[pick];
  const [now, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const setup = useMemo(() => begin(mass), [mass]);
  const live = useRef(setup);
  if (live.current.mass !== mass) live.current = setup;

  const advance = (n: number) => {
    const s = live.current;
    stepTrough(s, n);
    s.path.push([s.t / s.period, averages(s.grid, s.wave).x, s.ball.x]);
    if (s.path.length > 900) s.path.shift();
  };
  const owed = useRef(0);
  useSimLoop(
    (dt) => {
      owed.current = Math.min(24, owed.current + (Math.min(dt, 0.05) * STEPS) / 4);
      const n = Math.floor(owed.current);
      if (n > 0) {
        owed.current -= n;
        advance(n);
        redraw();
      }
    },
    running,
    box,
  );
  const restart = () => {
    live.current = begin(mass);
    owed.current = 0;
    redraw();
  };

  const s = live.current;
  const avg = averages(s.grid, s.wave);
  const swings = s.t / s.period;
  const apart = Math.abs(avg.x - s.ball.x);
  const ref = useCanvas(
    (ctx, w, h) => {
      const top = h * 0.55;
      const pad = { left: 46, right: 14, top: 12, bottom: 24 };
      let peak = 0;
      for (let i = 0; i < s.grid.x.length; i++) peak = Math.max(peak, s.wave.re[i] ** 2 + s.wave.im[i] ** 2);
      const p = makePlot(w, top, [-HALF, HALF], [0, 1], pad);
      drawAxes(ctx, p, [-3, -2, -1, 0, 1, 2, 3], [], { fmtX: tick });
      drawPhaseArea(ctx, p, s.grid.x, s.wave, palette, { height: (d) => (0.72 * d) / peak });
      drawCurve(ctx, p, curve(s.grid.x, (i) => (0.94 * troughHeight(s.grid.x[i])) / (2 * DEPTH), 4), INK.potential, 2);
      disc(ctx, p.x(s.ball.x), p.y((0.94 * troughHeight(s.ball.x)) / (2 * DEPTH)) - 6, 6, INK.classical);
      ctx.save();
      ctx.translate(0, top);
      const end = Math.max(5, swings);
      const q = makePlot(w, h - top, [end - 5, end], [-2, 2], { ...pad, bottom: 40 });
      drawAxes(ctx, q, [0, 1, 2, 3, 4, 5].map((v) => v + Math.ceil(end - 5)).filter((v) => v <= end), [-1, 0, 1], { xLabel: 'time (small swings)', yLabel: 'place (nm)', fmtY: tick });
      const path = s.path.filter(([t]) => t >= end - 5);
      drawCurve(ctx, q, path.map(([t, , b]) => [t, b]), INK.classical, 2);
      drawCurve(ctx, q, path.map(([t, a]) => [t, a]), INK.prob, 2);
      ctx.restore();
    },
    [now, mass, palette],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[400px] w-full" role="img" aria-label={`A particle ${mass} times as heavy as an electron after ${fmt(swings, 1)} swings: its average is ${fmt(apart, 2)} nanometres from a ball that started with it`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={restart} />
        <LabeledSlider label="Mass of the particle" value={pick} displayValue={mass === 1 ? 'an electron' : `${mass} electrons`} min={0} max={MASSES.length - 1} onValueChange={setPick} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(swings, 1)} label="small swings so far" />
          <DemoStat value={`${fmt(avg.dx, 2)} nm`} label="spread of the wave" />
          <DemoStat value={`${fmt(apart, 2)} nm`} label="average of the wave to the ball" />
        </div>
        <DemoCallout>
          {apart > 0.35 ? (
            <>The wave has spread so far round the trough that different parts of it feel different forces. Its average no longer goes where Newton’s law would send a ball.</>
          ) : avg.dx > 0.5 ? (
            <>The packet is stretching. Its front and back swing at slightly different rates, because this trough is not a perfect parabola.</>
          ) : mass >= 64 ? (
            <>A narrow packet, and it keeps to the ball. The heavier the particle, the narrower its wave can be and the more swings it follows before it smears out.</>
          ) : (
            <>Still close. Let it run, or make the particle heavier and compare.</>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
          <Key colour={INK.potential}>trough</Key>
          <Key colour={INK.classical}>a ball obeying Newton</Key>
          <Key colour={INK.prob}>average position of the wave</Key>
        </Legend>
        <DemoNote>The trough has the shape of a pendulum’s energy, {2 * DEPTH} eV from floor to rim. The wave starts at rest with the width of the trough’s lowest state. Its height is rescaled at each moment, and its colours turn at a rate that counts energy from its average.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
