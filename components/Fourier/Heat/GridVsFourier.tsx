'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/Fourier/shared/kit';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import {
  ftcsStep, heatModes, heatProfile, makeGrid, maxDifference, modeSamples, sampleProfile, worstAmplification, type HeatBoundary,
} from '@/lib/fourier/heat';
import { preset, type PresetId } from './drawing';

/**
 * The same cooling rod solved twice: by Fourier's sum of decaying modes (exact) and by marching
 * the explicit finite-difference scheme forward one small step at a time. Push r = αΔt/Δx² past
 * ½ and the grid's shortest wave grows every step until the solution explodes.
 */

type Rod = Exclude<HeatBoundary, 'ring'>;
const W = 600;
const H = 280;
const T_END = 1;
const BLOWN = 1e3;
const XS = Float64Array.from({ length: 241 }, (_, i) => (i / 240) * Math.PI);
const STARTS: { value: PresetId; label: string }[] = [
  { value: 'box', label: 'Hot middle' },
  { value: 'spikes', label: 'Two hot spots' },
  { value: 'ramp', label: 'Ramp' },
];

function initial(drawn: Float64Array, intervals: number, boundary: Rod) {
  const grid = makeGrid(intervals, boundary);
  const u = Float64Array.from(grid.xs, (x) => sampleProfile(drawn, x / Math.PI));
  if (boundary === 'fixed') u[0] = u[u.length - 1] = 0;
  return { grid, u };
}

export function GridVsFourier() {
  const [start, setStart] = useState<PresetId>('box');
  const [boundary, setBoundary] = useState<Rod>('fixed');
  const [intervals, setIntervals] = useState(20);
  const [r, setR] = useState(0.4);
  const [state, setState] = useState(() => ({ ...initial(preset('box'), 20, 'fixed'), steps: 0 }));
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const drawn = useMemo(() => preset(start), [start]);
  const modes = useMemo(() => heatModes(modeSamples(drawn, boundary, 2048), boundary, 200), [drawn, boundary]);

  const reset = (s = start, b = boundary, m = intervals) => {
    setPlaying(false);
    setState({ ...initial(preset(s), m, b), steps: 0 });
  };

  const { grid, u, steps } = state;
  const dt = r * grid.dx * grid.dx;
  const time = steps * dt;
  const peak = u.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const blown = !(peak < BLOWN);

  const advance = (count: number) => {
    setState((prev) => {
      let a = Float64Array.from(prev.u);
      let b = new Float64Array(a.length);
      let done = prev.steps;
      const stepDt = r * prev.grid.dx * prev.grid.dx;
      for (let k = 0; k < count; k++) {
        if (done * stepDt >= T_END) break;
        ftcsStep(a, r, boundary, b);
        [a, b] = [b, a];
        done++;
        if (!(Math.abs(a[Math.floor(a.length / 2)]) < BLOWN) || !a.every((v) => Math.abs(v) < BLOWN)) break;
      }
      return { ...prev, u: a, steps: done };
    });
  };

  useLoop(ref, playing, (frameDt) => {
    if (blown || time >= T_END) {
      setPlaying(false);
      return;
    }
    // About 0.15 time units per second of animation, never more than 400 steps a frame.
    advance(Math.min(400, Math.max(1, Math.round((0.15 * frameDt) / dt))));
  });

  const exactAtNodes = useMemo(() => heatProfile(modes, grid.xs, 1, time), [modes, grid, time]);
  const exactCurve = useMemo(() => heatProfile(modes, XS, 1, time), [modes, time]);
  const error = blown ? Infinity : maxDifference(u, exactAtNodes);
  const worst = worstAmplification(r, grid);
  const stable = worst <= 1 + 1e-12;

  const frame = makeFrame(W, H, [0, Math.PI], [-0.4, 1.2], { left: 34, bottom: 24 });
  const shown = Float64Array.from(u, (v) => Math.max(-0.4, Math.min(1.2, v)));
  const errorCurve = Float64Array.from(u, (v, i) => (blown ? NaN : Math.min(1.2, -0.3 + 10 * Math.abs(v - exactAtNodes[i]))));

  let message: string;
  if (blown) {
    message = `It exploded after ${steps} steps. With r = ${fmt(r, 2)} one step multiplies the grid’s zigzag mode by ${fmt(-worst, 2)}, which is more than 1 in size, so any zigzag in the solution, down to rounding error, grows without limit. Bring r down to ½ or below.`;
  } else if (!stable) {
    message = `r = ${fmt(r, 2)} is above ½: one step multiplies the shortest wave on the grid by ${fmt(-worst, 2)}. ${steps === 0 ? 'Press Play and watch for a zigzag.' : 'A zigzag is growing between the nodes.'}`;
  } else if (steps === 0) {
    message = 'Press Play to march the grid forward. Amber dots are the grid, emerald is Fourier’s exact answer.';
  } else {
    message = `After ${steps} steps (t = ${fmt(time, 3)}) the grid is within ${fmt(error, 4)} of Fourier’s answer. Doubling the nodes cuts the error about four times, but Δt must shrink with Δx², so it costs eight times the work.`;
  }

  return (
    <DemoFrame embedId="heat-equation-simulation">
      <div ref={ref} className="p-3 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Fourier's exact temperature in emerald and the finite-difference grid as amber dots, with the error times ten in rose along the bottom">
          <Axes frame={frame} xTicks={[0, Math.PI / 2, Math.PI]} formatX={(v) => (v === 0 ? '0' : v < 2 ? 'π/2' : 'π')} yTicks={[0, 0.5, 1]} />
          <path d={linePath(XS, exactCurve, frame)} fill="none" stroke={INK.exact} strokeWidth={2.2} />
          <path d={linePath(grid.xs, shown, frame)} fill="none" stroke={INK.approx} strokeWidth={1} strokeOpacity={0.6} />
          {grid.xs.length <= 81 &&
            Array.from(grid.xs, (x, i) => <circle key={i} cx={frame.x(x)} cy={frame.y(shown[i])} r={2.6} fill={INK.approx} />)}
          <path d={linePath(grid.xs, errorCurve, frame)} fill="none" stroke={INK.error} strokeWidth={1.4} />
          <text x={frame.right - 4} y={frame.y(-0.3) - 4} fontSize={10} fill={INK.error} textAnchor="end">
            error × 10
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={steps} label="steps taken" />
          <DemoStat value={fmt(time, 3)} label="time reached" />
          <DemoStat value={blown ? 'exploded' : fmt(error, 4)} label="largest error" alarming={blown} />
          <DemoStat value={fmt(worst, 3)} label="worst |G| per step" alarming={!stable} />
        </div>
        <DemoCallout tone={blown || !stable ? 'rose' : undefined}>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={blown || time >= T_END}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(1)} disabled={blown || time >= T_END}>
            One step
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <OptionGroup
          aria-label="Starting temperature"
          options={STARTS}
          value={start}
          onValueChange={(s) => {
            setStart(s);
            reset(s);
          }}
        />
        <OptionGroup
          aria-label="Ends of the rod"
          options={[
            { value: 'fixed', label: 'Ends held at 0' },
            { value: 'insulated', label: 'Insulated ends' },
          ]}
          value={boundary}
          onValueChange={(b) => {
            setBoundary(b);
            reset(start, b);
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="grid intervals M"
            value={intervals}
            min={6}
            max={80}
            onValueChange={(m) => {
              setIntervals(m);
              reset(start, boundary, m);
            }}
          />
          <LabeledSlider
            label="r = αΔt/Δx²"
            value={r}
            min={0.05}
            max={0.7}
            step={0.01}
            displayValue={fmt(r, 2)}
            onValueChange={(v) => {
              setR(v);
              reset();
            }}
          />
        </div>
        <DemoNote>
          The grid has Δx = π/M and replaces u<sub>xx</sub> by (u<sub>j+1</sub> − 2u<sub>j</sub> + u<sub>j−1</sub>)/Δx², then steps u forward by Δt = rΔx². One
          step multiplies the grid mode sin(nx) by G = 1 − 4r sin²(nΔx/2) instead of the exact e<sup>−n²Δt</sup>. Fourier’s answer uses 200 modes. The run stops
          at t = 1.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
