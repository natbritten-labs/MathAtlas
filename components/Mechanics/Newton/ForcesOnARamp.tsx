'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type Motion1D,
  criticalAngle,
  rampAcceleration,
  rampContact,
  rampForces,
  stepContact,
  timeFromRest,
} from '@/lib/mechanics/newton';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { ConnectedBodies } from './ConnectedBodies';
import { DEG, Key, Legend, STEP, SimButtons, clampLength, namedArrow, useRedraw } from './shared';

/**
 * A block on a ramp the reader tilts, with its free-body diagram kept live,
 * and (in the other two views) bodies joined by a string over a pulley.
 *
 * The block is advanced by `stepContact` (lib/mechanics/newton.ts): exact
 * between events, with the moment of slipping decided by static friction and
 * the arrival at the bottom solved for, so the measured time can be compared
 * with √(2L/a) to many digits.
 */

type View = 'ramp' | 'atwood' | 'cart';
type Axes = 'slope' | 'level';

const VIEWS: { value: View; label: string }[] = [
  { value: 'ramp', label: 'Block on a ramp' },
  { value: 'atwood', label: 'Atwood machine' },
  { value: 'cart', label: 'Cart and hanging mass' },
];
const AXES: { value: Axes; label: string }[] = [
  { value: 'slope', label: 'Resolve along the slope' },
  { value: 'level', label: 'Resolve horizontally and vertically' },
];

const TRAVEL = 2; // metres from the starting mark to the stop
const RAMP = 2.5; // length of the board, m
const BLOCK = 0.3; // side of the block, m
const MAX_ANGLE = 60;
const RAISE_RATE = 2; // degrees per second

interface Run {
  angle: number;
  /** Kinetic friction coefficient when the run began; the prediction uses this one. */
  muK: number;
  t0: number;
  changed: boolean;
  time: number | null;
  speed: number;
}

export function ForcesOnARamp() {
  const [view, setView] = useState<View>('ramp');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="Which system to study" />
      </div>
      {view === 'ramp' ? <Ramp /> : <ConnectedBodies key={view} kind={view} />}
    </DemoFrame>
  );
}

function dashed(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, colour: string) {
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y + dy);
  ctx.stroke();
  ctx.restore();
}

function Ramp() {
  const [angle, setAngle] = useState(10);
  const [mass, setMass] = useState(1);
  const [muS, setMuS] = useState(0.4);
  const [muK, setMuK] = useState(0.3);
  const [axes, setAxes] = useState<Axes>('slope');
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [raising, setRaising] = useState(true); // raises itself on arrival, so the slip is seen without a touch
  const [tick, redraw] = useRedraw();

  const angleRef = useRef(10);
  const sim = useRef<Motion1D>({ x: 0, v: 0, t: 0 });
  const clock = useRef(0);
  const atBottom = useRef(false);
  const slipAngle = useRef<number | null>(null);
  const run = useRef<Run | null>(null);
  const finished = useRef<Run | null>(null); // the last completed run, kept on the readouts
  const wait = useRef(0);
  const held = useRef(false); // static friction was holding the block on the previous step
  const dragging = useRef(false);
  const pivot = useRef({ x: 0, y: 0 });

  const surface = { mass, muS, muK };
  const theta = angle * DEG;
  const forces = rampForces(surface, theta, sim.current.v);
  const critical = criticalAngle(muS) / DEG;

  const putAngle = (degrees: number) => {
    const next = Math.max(0, Math.min(MAX_ANGLE, degrees));
    angleRef.current = next;
    setAngle(next);
  };

  const substep = () => {
    const s = sim.current;
    if (raising && s.v === 0 && !atBottom.current) angleRef.current = Math.min(MAX_ANGLE, angleRef.current + RAISE_RATE * STEP);
    if (atBottom.current) {
      // Frozen at the instant of arrival for a moment, then back to the starting mark.
      wait.current -= STEP;
      if (wait.current <= 0) {
        s.x = 0;
        s.v = 0;
        atBottom.current = false;
        held.current = false;
      }
      return;
    }
    const current = run.current;
    if (current && current.time === null && (current.angle !== angleRef.current || current.muK !== muK)) current.changed = true;
    const { contact, drive } = rampContact(surface, angleRef.current * DEG);
    const before = { x: s.x, v: s.v, t: s.t };
    const { reachedLimit } = stepContact(contact, s, drive, STEP, TRAVEL);
    if (before.v === 0 && s.v !== 0) {
      // A slipping angle is only a measurement if friction was holding the block until now
      // (not when it is let go on a ramp that is already too steep).
      if (held.current) slipAngle.current = angleRef.current;
      run.current = before.x === 0 ? { angle: angleRef.current, muK, t0: before.t, changed: false, time: null, speed: 0 } : null;
    }
    held.current = s.v === 0;
    if (reachedLimit) {
      if (run.current) {
        run.current.time = s.t - run.current.t0;
        run.current.speed = s.v;
        finished.current = run.current;
      }
      run.current = null;
      atBottom.current = true;
      wait.current = 1.5;
    }
  };

  const advance = (dt: number) => {
    clock.current += dt * (slow ? 0.25 : 1);
    while (clock.current >= STEP) {
      clock.current -= STEP;
      substep();
    }
    if (raising) {
      if (sim.current.v !== 0 || atBottom.current || angleRef.current >= MAX_ANGLE) setRaising(false);
      setAngle(angleRef.current);
    }
    redraw();
  };
  useAnimationLoop(advance, running);

  const toTop = () => {
    sim.current = { x: 0, v: 0, t: 0 };
    clock.current = 0;
    atBottom.current = false;
    held.current = false;
    run.current = null;
    setRunning(true);
    redraw();
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const s = sim.current;
      const ppm = Math.min((width - 70) / RAMP, (height - 126) / (RAMP * Math.sin(MAX_ANGLE * DEG) + 0.1));
      const px = width - 34;
      const py = height - 70;
      pivot.current = { x: px, y: py };
      const down = { x: Math.cos(theta), y: Math.sin(theta) }; // downhill, in screen axes (y down)
      const out = { x: Math.sin(theta), y: -Math.cos(theta) }; // away from the surface
      const topX = px - RAMP * ppm * down.x;
      const topY = py - RAMP * ppm * down.y;

      // Ground, and the wedge under the board.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, py);
      ctx.lineTo(width - 10, py);
      ctx.stroke();
      ctx.fillStyle = INK.panel;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(topX, topY);
      ctx.lineTo(topX, py);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(topX, topY);
      ctx.stroke();

      // The angle, and the predicted critical angle as a teal dashed ray.
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 46, Math.PI, Math.PI + theta);
      ctx.stroke();
      label(ctx, `θ = ${fixed(angle, 1)}°`, px - 54, py - 12 - 20 * Math.sin(theta), INK.text, 'right');
      const tc = criticalAngle(muS);
      dashed(ctx, px, py, -RAMP * ppm * Math.cos(tc), -RAMP * ppm * Math.sin(tc), INK.exact);
      label(ctx, `slips at ${fixed(critical, 1)}°`, px - RAMP * ppm * Math.cos(tc) + 4, py - RAMP * ppm * Math.sin(tc) - (Math.abs(theta - tc) < 0.12 ? 30 : 10), INK.exact, 'left');

      // Start and stop marks, 2 m apart along the board.
      const start = 0.12 + BLOCK / 2;
      for (const d of [start + BLOCK / 2, start + BLOCK / 2 + TRAVEL]) {
        const mx = topX + d * ppm * down.x;
        const my = topY + d * ppm * down.y;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx - out.x * 8, my - out.y * 8);
        ctx.stroke();
      }

      // The handle the reader drags.
      disc(ctx, topX, topY, 9, INK.accentSoft);
      disc(ctx, topX, topY, 5, INK.accent);
      label(ctx, 'drag to tilt', topX + 12, Math.max(12, topY - 14), INK.dim, 'left');

      // The block.
      const d = start + s.x;
      const cx = topX + d * ppm * down.x + (BLOCK / 2) * ppm * out.x;
      const cy = topY + d * ppm * down.y + (BLOCK / 2) * ppm * out.y;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(theta);
      const side = BLOCK * ppm;
      ctx.fillStyle = INK.bodySoft;
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 2;
      ctx.fillRect(-side / 2, -side / 2, side, side);
      ctx.strokeRect(-side / 2, -side / 2, side, side);
      ctx.restore();

      // The free-body diagram: every arrow starts at the centre of the block. Lengths are relative to the weight.
      const k = 78 / forces.weight;
      const reach = 130;
      const W = forces.weight * k;
      const N = forces.normal * k;
      const F = clampLength(forces.friction * k, reach);
      if (axes === 'slope') {
        // The weight split into a part along the slope and a part into it.
        const along = forces.alongSlope * k;
        const into = forces.intoSlope * k;
        dashed(ctx, cx, cy, along * down.x, along * down.y, INK.force);
        dashed(ctx, cx, cy, -into * out.x, -into * out.y, INK.force);
        dashed(ctx, cx + along * down.x, cy + along * down.y, -into * out.x, -into * out.y, INK.forceSoft);
        dashed(ctx, cx - into * out.x, cy - into * out.y, along * down.x, along * down.y, INK.forceSoft);
      } else {
        // The normal force and friction split into horizontal and vertical parts.
        dashed(ctx, cx, cy, N * out.x, 0, INK.force);
        dashed(ctx, cx + N * out.x, cy, 0, N * out.y, INK.forceSoft);
        dashed(ctx, cx, cy, F * down.x, 0, INK.force);
        dashed(ctx, cx + F * down.x, cy, 0, F * down.y, INK.forceSoft);
      }
      namedArrow(ctx, cx, cy, 0, W, INK.force, 'weight', 2);
      namedArrow(ctx, cx, cy, N * out.x, N * out.y, INK.force, 'normal', 2);
      namedArrow(ctx, cx, cy, F * down.x, F * down.y, INK.force, 'friction', 2);
      const net = clampLength(forces.net * k, reach);
      namedArrow(ctx, cx, cy, net * down.x, net * down.y, INK.force, forces.sliding ? 'net' : '', 4.5);
      disc(ctx, cx, cy, 3, INK.text);

      // Velocity and acceleration, drawn above the block.
      const ox = cx + out.x * (side / 2 + 14);
      const oy = cy + out.y * (side / 2 + 14);
      const v = clampLength(s.v * 26, 120);
      if (v !== 0) arrow(ctx, ox, oy, v * down.x, v * down.y, INK.velocity, 2);
      const a = clampLength(forces.acceleration * 9, 120);
      if (a !== 0) arrow(ctx, ox + out.x * 12, oy + out.y * 12, a * down.x, a * down.y, INK.acceleration, 2);
    },
    [tick, angle, mass, muS, muK, axes],
  );

  const dragTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const { x: px, y: py } = pivot.current;
    setRaising(false);
    putAngle(Math.atan2(Math.max(0, py - y), Math.max(1, px - x)) / DEG);
  };

  const s = sim.current;
  const record = finished.current;
  const slipped = slipAngle.current;
  const predictedTime = record ? timeFromRest(TRAVEL, rampAcceleration(record.angle * DEG, record.muK)) : NaN;
  const measuredA = record && record.time ? (2 * TRAVEL) / (record.time * record.time) : NaN;
  const { vectors } = forces;
  const rows: { name: string; a: number; b: number }[] =
    axes === 'slope'
      ? [
          { name: 'weight', a: forces.alongSlope, b: -forces.intoSlope },
          { name: 'normal force', a: 0, b: forces.normal },
          { name: 'friction', a: forces.friction, b: 0 },
          { name: 'sum = net force', a: forces.net, b: 0 },
        ]
      : [
          { name: 'weight', a: vectors.weight.x, b: vectors.weight.y },
          { name: 'normal force', a: vectors.normal.x, b: vectors.normal.y },
          { name: 'friction', a: vectors.friction.x, b: vectors.friction.y },
          { name: 'sum = net force', a: vectors.net.x, b: vectors.net.y },
        ];
  const netSize = Math.hypot(rows[3].a, rows[3].b);

  let story: React.ReactNode;
  if (atBottom.current) {
    story = (
      <>
        The block has reached the lower mark, moving at {fixed(s.v, 3)} m/s.{' '}
        {record && record.time !== null && !record.changed ? (
          <>
            It took {fixed(record.time, 4)} s to slide {TRAVEL} m; the formula √(2L/a) with a = g(sin θ − μ<sub>k</sub> cos θ)
            gives {fixed(predictedTime, 4)} s.
          </>
        ) : (
          <>The angle changed while it was sliding, so there is no single acceleration to compare the time with.</>
        )}{' '}
        In a moment it goes back to the upper mark, and slides again if the ramp is still steep enough.
      </>
    );
  } else if (forces.sliding) {
    story = (
      <>
        Sliding. The downhill part of the weight, {fixed(forces.alongSlope, 2)} N, now beats friction, which has dropped to μ
        <sub>k</sub>N = {fixed(Math.abs(forces.friction), 2)} N. Net force {fixed(forces.net, 2)} N down the slope, acceleration{' '}
        {fixed(forces.acceleration, 3)} m/s².
      </>
    );
  } else {
    story = (
      <>
        The block is at rest, so the forces on it cancel. Friction is {fixed(Math.abs(forces.friction), 2)} N up the slope,
        exactly the downhill part of the weight; it has grown with the angle and can reach μ<sub>s</sub>N ={' '}
        {fixed(muS * forces.normal, 2)} N. The normal force is {fixed(forces.normal, 2)} N, less than the weight of{' '}
        {fixed(forces.weight, 2)} N.
      </>
    );
  }

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[380px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A block on a ramp tilted at ${fixed(angle, 1)} degrees with its weight, normal force, friction and net force drawn on it. The block is ${forces.sliding ? 'sliding' : 'at rest'}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            dragTo(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) dragTo(e);
          }}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!raising) {
                // Start from rest at the upper mark, below the slipping angle.
                toTop();
                if (angle >= critical - 1) putAngle(Math.max(0, critical - 8));
              }
              setRunning(true);
              setRaising((r) => !r);
            }}
          >
            {raising ? 'Stop raising' : 'Raise the ramp slowly'}
          </ActionButton>
          <ActionButton onClick={toTop}>Release from the top</ActionButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => advance(1 / 30)}
            onReset={() => {
              toTop();
              slipAngle.current = null;
              finished.current = null;
              setRaising(false);
              putAngle(10);
            }}
            slow={slow}
            onSlow={setSlow}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Angle of the ramp, θ"
            value={angle}
            displayValue={`${fixed(angle, 1)}°`}
            min={0}
            max={MAX_ANGLE}
            step={0.1}
            onValueChange={(value) => {
              setRaising(false);
              putAngle(value);
            }}
          />
          <LabeledSlider
            label="Mass of the block"
            value={mass}
            displayValue={`${fixed(mass, 1)} kg`}
            min={0.5}
            max={5}
            step={0.5}
            onValueChange={setMass}
          />
          <LabeledSlider
            label="Static friction coefficient, μ_s"
            value={muS}
            displayValue={fixed(muS, 2)}
            min={0}
            max={1.2}
            step={0.05}
            onValueChange={(value) => {
              setMuS(value);
              if (muK > value) setMuK(value);
            }}
          />
          <LabeledSlider
            label="Kinetic friction coefficient, μ_k"
            value={muK}
            displayValue={fixed(muK, 2)}
            min={0}
            max={1.2}
            step={0.05}
            onValueChange={(value) => {
              setMuK(value);
              if (muS < value) setMuS(value);
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(critical, 2)}°`} label="predicted slipping angle, arctan μ_s" tone="teal" />
          <DemoStat value={slipped === null ? '—' : `${fixed(slipped, 2)}°`} label="angle at which it actually slipped" tone="orange" />
          <DemoStat
            value={`${fixed(forces.acceleration, 3)} m/s²`}
            label="acceleration now, net force ÷ mass"
            tone="violet"
          />
          <DemoStat
            value={`${fixed(Math.max(0, rampAcceleration(theta, muK)), 3)} m/s²`}
            label="g (sin θ − μ_k cos θ) at this angle"
            tone="teal"
          />
          <DemoStat
            value={record && record.time !== null && !record.changed ? `${fixed(record.time, 4)} s` : '—'}
            label={`measured time to slide ${TRAVEL} m`}
            tone="orange"
          />
          <DemoStat
            value={record && !record.changed && Number.isFinite(predictedTime) ? `${fixed(predictedTime, 4)} s` : '—'}
            label="predicted, √(2L/a)"
            tone="teal"
          />
          <DemoStat
            value={record && !record.changed && Number.isFinite(measuredA) ? `${fixed(measuredA, 4)} m/s²` : '—'}
            label="acceleration from the timing, 2L/t²"
            tone="orange"
          />
          <DemoStat value={`${fixed(s.v, 3)} m/s`} label="speed of the block" tone="blue" />
        </div>

        <DemoCallout>{story}</DemoCallout>

        <div className="space-y-2">
          <OptionGroup options={AXES} value={axes} onValueChange={setAxes} aria-label="Which axes to resolve the forces along" />
          <div className="relative overflow-x-auto rounded-md border">
            <table className="w-full min-w-[420px] text-right font-mono text-xs tabular-nums">
              <thead className="bg-card font-sans text-muted-foreground">
                <tr>
                  <th className="px-2 py-1 text-left font-medium">force on the block</th>
                  <th className="px-2 py-1 font-medium">{axes === 'slope' ? 'down the slope (N)' : 'horizontal, to the right (N)'}</th>
                  <th className="px-2 py-1 font-medium">{axes === 'slope' ? 'out of the slope (N)' : 'vertical, upwards (N)'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={row.name} className={`border-t ${i === 3 ? 'font-bold' : ''}`}>
                    <td className="px-2 py-0.5 text-left font-sans">{row.name}</td>
                    <td className="px-2 py-0.5">{fixed(row.a, 3)}</td>
                    <td className="px-2 py-0.5">{fixed(row.b, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Size of the net force {fixed(netSize, 3)} N, divided by {fixed(mass, 1)} kg: {fixed(netSize / mass, 3)} m/s². Switch
            axes and every entry in the table changes, but not this line. Along the slope, two of the three forces have a
            zero in one column, which is why that choice makes the algebra short.
          </p>
        </div>

        <Legend>
          <Key colour={INK.force}>forces on the block (net force thick; dashed: components)</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.exact} dashed>
            predicted slipping angle
          </Key>
        </Legend>
        <DemoNote>
          Forces in newtons, angles in degrees, the two orange marks are {TRAVEL} m apart. Arrows are drawn relative to
          the weight, so the picture does not change when you change the mass: every force scales with it, and the
          slipping angle and the acceleration do not depend on it at all. Idealised: a rigid block, friction
          coefficients that do not depend on speed, no air resistance. The ramp is raised at {RAISE_RATE}° per second, so the
          measured slipping angle overshoots the prediction by less than a hundredth of a degree.
        </DemoNote>
      </DemoControls>
    </>
  );
}
