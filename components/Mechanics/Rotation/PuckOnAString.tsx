'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { angularMomentum, puckAngularMomentum, puckPosition, puckSpeed, puckTension, stepPuck, sweptArea } from '@/lib/mechanics/rotation';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, capLength, clamp, namedArrow, ring, useSimulation } from './shared';

/**
 * A puck on a frictionless table, on a string through a hole. Pulling the
 * string exerts no torque about the hole, so mvr cannot change and the string
 * sweeps out area at a steady rate. Stepped with RK4 (`stepPuck`) at 1/960 s,
 * finer than the other panels because the areas are added up from the thin
 * triangles between successive positions.
 */

const H = 1 / 960;
const R_MIN = 0.25;
const R_MAX = 0.9;
const START_R = 0.8;
const STRING_SPEED = 0.25; // m/s
const INTERVAL = 0.25; // s, one swept sector
const WEDGES = 12;

interface Run {
  /** [r, θ, dθ/dt, work done by the pull]. */
  y: number[];
  t: number;
  startL: number;
  startK: number;
  fan: Vec2[];
  wedges: { index: number; points: Vec2[]; area: number }[];
  trail: [number, number][];
}

function fresh(mass: number, speed: number): Run {
  const y = [START_R, 0.5, speed / START_R, 0];
  return {
    y,
    t: 0,
    startL: puckAngularMomentum(mass, y),
    startK: 0.5 * mass * speed * speed,
    fan: [puckPosition(y)],
    wedges: [],
    trail: [[START_R, speed]],
  };
}

export function PuckOnAString() {
  const [target, setTarget] = useState(START_R);
  const [mass, setMass] = useState(0.2);
  const [startSpeed, setStartSpeed] = useState(1);
  const [showAreas, setShowAreas] = useState(true);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const run = useRef<Run>(fresh(0.2, 1));
  const dragging = useRef(false);
  const geometry = useRef({ cx: 0, cy: 0, ppm: 1 });

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const r = run.current;
      const rate = clamp((target - r.y[0]) / h, -STRING_SPEED, STRING_SPEED);
      r.y = stepPuck(mass, r.y, rate, h);
      const before = Math.floor(r.t / INTERVAL + 1e-9);
      r.t += h;
      r.fan.push(puckPosition(r.y));
      if (Math.floor(r.t / INTERVAL + 1e-9) !== before) {
        r.wedges.push({ index: before, points: r.fan, area: sweptArea(r.fan) });
        if (r.wedges.length > WEDGES) r.wedges.shift();
        r.fan = [puckPosition(r.y)];
      }
      const last = r.trail[r.trail.length - 1];
      if (Math.abs(r.y[0] - last[0]) > 0.01) {
        r.trail.push([r.y[0], puckSpeed(r.y)]);
        if (r.trail.length > 400) r.trail.shift();
      }
    },
    running,
    slow ? 0.25 : 1,
    H,
  );

  const restart = (m = mass, v = startSpeed) => {
    run.current = fresh(m, v);
    setTarget(START_R);
    redraw();
  };

  const { y, startL, startK, wedges } = run.current;
  const r = y[0];
  const speed = puckSpeed(y);
  const position = puckPosition(y);
  const velocity = vec2(-Math.sin(y[1]) * speed, Math.cos(y[1]) * speed);
  const momentum = angularMomentum(mass, position, velocity);
  const tension = puckTension(mass, y);
  const kinetic = 0.5 * mass * speed * speed;
  const predictedArea = (startL / (2 * mass)) * INTERVAL;
  const lastArea = wedges.length ? wedges[wedges.length - 1].area : NaN;

  const tableRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const ppm = Math.min(width - 30, height - 30) / 2;
      geometry.current = { cx, cy, ppm };
      const sx = (p: Vec2) => cx + p.x * ppm;
      const sy = (p: Vec2) => cy - p.y * ppm;
      const recent = wedges.slice(-5);
      if (showAreas) {
        recent.forEach((wedge, i) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          for (let k = 0; k < wedge.points.length; k += 6) ctx.lineTo(sx(wedge.points[k]), sy(wedge.points[k]));
          const end = wedge.points[wedge.points.length - 1];
          ctx.lineTo(sx(end), sy(end));
          ctx.closePath();
          ctx.globalAlpha = 0.12 + 0.07 * i;
          ctx.fillStyle = wedge.index % 2 ? INK.conserved : INK.momentum;
          ctx.fill();
          ctx.globalAlpha = 1;
        });
      }
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const points of [...recent.map((w) => w.points), run.current.fan]) {
        for (let k = 0; k < points.length; k += 4) {
          const p = points[k];
          ctx.lineTo(sx(p), sy(p));
        }
      }
      ctx.stroke();
      ring(ctx, cx, cy, target * ppm, INK.grid, 1, [4, 6]);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx(position), sy(position));
      ctx.stroke();
      disc(ctx, cx, cy, 6, '#020617');
      ring(ctx, cx, cy, 6, INK.axis, 1.5);
      label(ctx, 'hole', cx + 10, cy + 12, INK.dim);
      disc(ctx, sx(position), sy(position), 7 + 8 * Math.sqrt(mass), INK.body);
      const [vx, vy] = capLength(velocity.x * 34, -velocity.y * 34, 115);
      namedArrow(ctx, sx(position), sy(position), vx, vy, INK.velocity, 'v', 2.5);
      const length = Math.min(r * ppm - 10, 12 + tension * 5);
      namedArrow(ctx, sx(position), sy(position), (-position.x / r) * length, (position.y / r) * length, INK.force, 'T', 2.5);
      label(ctx, 'table from above: drag to pull the string', 10, 14, INK.dim);
    },
    [tick, mass, showAreas, target],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const half = height / 2;
      const k = startL / mass;
      const vMax = (k / R_MIN) * 1.12;
      const top = makePlot(width, half, [0, 1], [0, vMax], { left: 48, right: 14, top: 18, bottom: 38 });
      drawAxes(ctx, top, [0, 0.2, 0.4, 0.6, 0.8, 1], niceTicks(0, vMax, 3), { xLabel: 'length of string r (m)', yLabel: 'v (m/s)' });
      const curve: [number, number][] = [];
      for (let x = R_MIN; x <= R_MAX + 1e-9; x += 0.01) curve.push([x, k / x]);
      drawCurve(ctx, top, curve, INK.exact, 1.6, [6, 4]);
      drawCurve(ctx, top, run.current.trail, INK.body, 2);
      disc(ctx, top.x(r), top.y(speed), 5, INK.body);
      label(ctx, 'v = L ÷ mr', top.x(0.46), top.y(k / 0.46) - 12, INK.exact);

      ctx.save();
      ctx.translate(0, half);
      const aMax = predictedArea * 1.5;
      const first = wedges.length ? wedges[0].index : 0;
      const bottom = makePlot(width, half, [first, first + WEDGES], [0, aMax], { left: 48, right: 14, top: 14, bottom: 34 });
      drawAxes(ctx, bottom, [], niceTicks(0, aMax, 3), { xLabel: `each ${INTERVAL} s, oldest to newest`, yLabel: 'area (m²)' });
      for (const wedge of wedges) {
        ctx.fillStyle = wedge.index % 2 ? INK.conserved : INK.momentum;
        ctx.globalAlpha = 0.65;
        const x = bottom.x(wedge.index + 0.1);
        const y0 = bottom.y(wedge.area);
        ctx.fillRect(x, y0, bottom.x(wedge.index + 0.9) - x, bottom.top + bottom.height - y0);
        ctx.globalAlpha = 1;
      }
      drawCurve(ctx, bottom, [[first, predictedArea], [first + WEDGES, predictedArea]], INK.exact, 1.6, [6, 4]);
      label(ctx, 'area swept by the string', bottom.left + 8, bottom.top + 9, INK.text);
      ctx.restore();
    },
    [tick, mass],
  );

  const lengthFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cx, cy, ppm } = geometry.current;
    setTarget(clamp(Math.round((Math.hypot(px - cx, py - cy) / ppm) * 100) / 100, R_MIN, R_MAX));
  };

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={tableRef}
          className="h-[340px] w-full cursor-grab touch-none"
          onPointerDown={(e) => {
            dragging.current = true;
            setRunning(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            lengthFromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && lengthFromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          role="img"
          aria-label={`A puck circling a hole in a table on a string ${fixed(r, 2)} metres long at ${fixed(speed, 2)} metres per second, with the sectors the string has swept shaded`}
        />
        <canvas
          ref={chartRef}
          className="h-[340px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Speed against length of string, following v equals L over m r; and bars of the area swept in each quarter second, all the same height"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(1 / 60)}
          onReset={() => {
            restart();
            setRunning(true);
          }}
          resetLabel="Start again"
          slow={slow}
          onSlow={setSlow}
        >
          <ToggleButton pressed={showAreas} onPressedChange={setShowAreas} tone="fuchsia">
            Swept areas
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Length of string on the table" value={target} displayValue={`${fixed(target, 2)} m`} min={R_MIN} max={R_MAX} step={0.01} onValueChange={setTarget} />
          <LabeledSlider
            label="Speed at the start"
            value={startSpeed}
            displayValue={`${fixed(startSpeed, 1)} m/s`}
            min={0.5}
            max={2}
            step={0.1}
            onValueChange={(v) => {
              setStartSpeed(v);
              restart(mass, v);
            }}
          />
          <LabeledSlider
            label="Mass of the puck"
            value={mass}
            displayValue={`${fixed(mass, 2)} kg`}
            min={0.1}
            max={1}
            step={0.05}
            onValueChange={(v) => {
              setMass(v);
              restart(v, startSpeed);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(speed, 4)} m/s`} label={`speed round the hole; predicted L ÷ mr = ${fixed(startL / (mass * r), 4)} m/s`} />
          <DemoStat value={fixed(momentum, 6)} label={`angular momentum mvr, kg·m²/s (started at ${fixed(startL, 4)})`} tone="emerald" />
          <DemoStat value={`${fixed(lastArea, 4)} m²`} label={`area swept in the last ${INTERVAL} s; predicted (L ÷ 2m) × ${INTERVAL} = ${fixed(predictedArea, 4)} m²`} tone="fuchsia" />
          <DemoStat value={`${fixed(tension, 3)} N`} label="tension in the string, mv²/r" tone="rose" />
          <DemoStat value={`${fixed(kinetic, 4)} J`} label="kinetic energy ½mv²" tone="amber" />
          <DemoStat value={`${fixed(kinetic - startK, 4)} J`} label="kinetic energy gained" tone="amber" />
          <DemoStat value={`${fixed(y[3], 4)} J`} label="work done by the pull on the string" tone="rose" />
          <DemoStat value={fixed(speed / r / (2 * Math.PI), 3)} label="laps per second" />
        </div>
        <DemoCallout>
          The string pulls straight at the hole, so it has no turning effect about the hole and cannot change mvr. Halve the
          length and the speed must double, and the puck laps four times as often. The shaded sectors are what the string sweeps
          in each quarter of a second: long and thin when it is far out, short and fat when it is close in, and always the same
          area, even while you are pulling. A planet held by the Sun’s pull does the same, which is Kepler’s second law.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>puck and its path</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>tension</Key>
          <Key colour={INK.momentum}>swept sectors</Key>
          <Key colour={INK.conserved}>(alternating)</Key>
          <Key colour={INK.exact} dashed>
            predictions from constant L
          </Key>
        </Legend>
        <DemoNote>
          Idealised: a point puck, a massless string and no friction. The speed shown is the speed round the hole; the slow
          movement along the string ({STRING_SPEED} m/s at most, while you pull) points straight at the hole and contributes
          nothing to the angular momentum. Stepped with RK4 every 1/960 s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
