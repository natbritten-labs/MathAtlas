'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type Skater, centripetalForce, skaterInertia, skaterKinetic, stepSkater } from '@/lib/mechanics/rotation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, arcArrow, capLength, clamp, namedArrow, ring, useSimulation } from './shared';

/**
 * A skater on a turntable with a weight in each hand. The reader sets how far
 * out the hands should be and the arms move there at a steady speed; the spin
 * is stepped with RK4 (`stepSkater`) from the forces on the weights, and the
 * product Iω is whatever comes out. Bearing friction can be switched on to
 * show what an outside torque does.
 */

const ARM_MIN = 0.15;
const ARM_MAX = 0.85;
const ARM_SPEED = 0.6; // m/s
const BODY = 1.2; // kg·m², body and turntable
const FRICTION = 0.12; // N·m·s, when the bearing rubs
const START_OMEGA = 2; // rad/s

interface Run {
  /** [angle, angular velocity, arm length, work done by the arms, heat in the bearing]. */
  y: number[];
  startL: number;
  startK: number;
  trail: [number, number][];
}

const skaterOf = (weightMass: number): Skater => ({ bodyInertia: BODY, weightMass });

function fresh(weightMass: number): Run {
  const y = [0, START_OMEGA, ARM_MAX, 0, 0];
  const skater = skaterOf(weightMass);
  return { y, startL: skaterInertia(skater, ARM_MAX) * START_OMEGA, startK: skaterKinetic(skater, y), trail: [[ARM_MAX, START_OMEGA]] };
}

export function SkaterPanel() {
  const [target, setTarget] = useState(ARM_MAX);
  const [weightMass, setWeightMass] = useState(3);
  const [friction, setFriction] = useState(false);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const skater = skaterOf(weightMass);
  const run = useRef<Run>(fresh(3));
  const dragging = useRef(false);
  const geometry = useRef({ cx: 0, cy: 0, ppm: 1 });

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const r = run.current;
      const rate = clamp((target - r.y[2]) / h, -ARM_SPEED, ARM_SPEED);
      r.y = stepSkater(skater, r.y, rate, h, friction ? FRICTION : 0);
      const last = r.trail[r.trail.length - 1];
      if (Math.hypot((r.y[2] - last[0]) / 0.7, (r.y[1] - last[1]) / 8) > 0.01) {
        r.trail.push([r.y[2], r.y[1]]);
        if (r.trail.length > 600) r.trail.shift();
      }
    },
    running,
    slow ? 0.25 : 1,
  );

  const restart = (mass = weightMass) => {
    run.current = fresh(mass);
    setTarget(ARM_MAX);
    setRunning(true);
    redraw();
  };

  const switchFriction = (on: boolean) => {
    setFriction(on);
    if (on) return;
    // With the bearing free again, count from the angular momentum that is left.
    const r = run.current;
    r.y = [r.y[0], r.y[1], r.y[2], 0, 0];
    r.startL = skaterInertia(skater, r.y[2]) * r.y[1];
    r.startK = skaterKinetic(skater, r.y);
    r.trail = [[r.y[2], r.y[1]]];
    redraw();
  };

  const { y, startL, startK } = run.current;
  const [angle, omega, arm, work, heat] = y;
  const inertia = skaterInertia(skater, arm);
  const angularMomentum = inertia * omega;
  const kinetic = skaterKinetic(skater, y);
  const pull = centripetalForce(weightMass, omega * arm, arm);

  const topRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2 + 4;
      const ppm = Math.min(width - 60, height - 40) / 2.1;
      geometry.current = { cx, cy, ppm };
      disc(ctx, cx, cy, 0.42 * ppm, 'rgba(148, 163, 184, 0.12)');
      ring(ctx, cx, cy, 0.42 * ppm, INK.axis, 1);
      ring(ctx, cx, cy, ARM_MAX * ppm, INK.grid, 1, [3, 6]);
      ring(ctx, cx, cy, ARM_MIN * ppm, INK.grid, 1, [3, 6]);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-angle);
      // Arms, shoulders and head, seen from above.
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-arm * ppm, 0);
      ctx.lineTo(arm * ppm, 0);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.23 * ppm, 0.13 * ppm, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, 0.1 * ppm, 0, 2 * Math.PI);
      ctx.fill();
      // A nose, so the way the skater faces is visible.
      ctx.beginPath();
      ctx.arc(0, -0.11 * ppm, 0.025 * ppm, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      for (const side of [1, -1]) {
        const ux = side * Math.cos(angle);
        const uy = -side * Math.sin(angle);
        const wx = cx + ux * arm * ppm;
        const wy = cy + uy * arm * ppm;
        disc(ctx, wx, wy, 8 + 2.5 * Math.sqrt(weightMass), INK.body);
        const speed = omega * arm;
        const [vx, vy] = capLength(uy * speed * 22, -ux * speed * 22, 90);
        namedArrow(ctx, wx, wy, vx, vy, INK.velocity, side > 0 ? 'v' : '', 2.5);
        const length = Math.min(arm * ppm * 0.9, 6 + pull * 0.28);
        namedArrow(ctx, wx, wy, -ux * length, -uy * length, INK.force, '', 2.5);
      }
      arcArrow(ctx, cx, cy, 0.33 * ppm, angle + Math.PI / 2, clamp(omega * 0.35, -5, 5), INK.momentum, 3);
      label(ctx, 'from above: drag a weight in or out', 10, 14, INK.dim);
      label(ctx, `${fixed(omega / (2 * Math.PI), 2)} turns per second`, 10, height - 12, INK.text);
    },
    [tick, weightMass],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plotHeight = height - 118;
      const omegaMax = (startL / skaterInertia(skater, ARM_MIN)) * 1.12;
      const plot = makePlot(width, plotHeight, [0, 0.9], [0, omegaMax], { left: 46, right: 14, top: 24, bottom: 40 });
      drawAxes(ctx, plot, [0, 0.2, 0.4, 0.6, 0.8], niceTicks(0, omegaMax, 4), { xLabel: 'distance of the weights from the axis (m)', yLabel: 'ω (rad/s)' });
      const curve: [number, number][] = [];
      for (let r = ARM_MIN; r <= ARM_MAX + 1e-9; r += 0.01) curve.push([r, startL / skaterInertia(skater, r)]);
      drawCurve(ctx, plot, curve, INK.exact, 1.6, [6, 4]);
      drawCurve(ctx, plot, run.current.trail, INK.body, 2);
      disc(ctx, plot.x(arm), plot.y(omega), 5, INK.body);
      label(ctx, 'ω = L ÷ I', plot.x(0.42), plot.y(startL / skaterInertia(skater, 0.42)) - 14, INK.exact);

      // Two bars of equal length: where the energy came from, and where it is.
      const kMax = 0.5 * startL * (startL / skaterInertia(skater, ARM_MIN));
      const left = 14;
      const span = width - 28;
      const px = (joules: number) => (Math.max(0, joules) / kMax) * span;
      const bar = (top: number, parts: { value: number; colour: string }[]) => {
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, top, span, 16);
        let x = left;
        for (const part of parts) {
          ctx.fillStyle = part.colour;
          ctx.fillRect(x, top, px(part.value), 16);
          x += px(part.value);
        }
      };
      const y0 = plotHeight + 18;
      label(ctx, `started with ${fixed(startK, 2)} J, arms have added ${fixed(work, 2)} J`, left, y0 - 8, INK.dim);
      bar(y0 + 2, work >= 0 ? [{ value: startK, colour: 'rgba(251, 191, 36, 0.4)' }, { value: work, colour: INK.force }] : [{ value: startK + work, colour: 'rgba(251, 191, 36, 0.4)' }]);
      label(ctx, `kinetic energy now ${fixed(kinetic, 2)} J${heat > 0.005 ? `, heat ${fixed(heat, 2)} J` : ''}`, left, y0 + 36, INK.dim);
      bar(y0 + 46, [{ value: kinetic, colour: INK.kinetic }, { value: heat, colour: INK.heat }]);
    },
    [tick, weightMass],
  );

  const handFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cx, cy, ppm } = geometry.current;
    setTarget(clamp(Math.round((Math.hypot(px - cx, py - cy) / ppm) * 100) / 100, ARM_MIN, ARM_MAX));
  };

  const out = target > (ARM_MIN + ARM_MAX) / 2;
  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={topRef}
          className="h-[340px] w-full cursor-grab touch-none"
          onPointerDown={(e) => {
            dragging.current = true;
            setRunning(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            handFromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && handFromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          role="img"
          aria-label={`A skater on a turntable seen from above with weights held ${fixed(arm, 2)} metres from the axis, turning at ${fixed(omega, 2)} radians per second`}
        />
        <canvas
          ref={chartRef}
          className="h-[340px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Angular velocity against the distance of the weights, following the curve L divided by I, and bars showing that the kinetic energy gained equals the work done by the arms"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(1 / 30)}
          onReset={() => restart()}
          resetLabel="Start again"
          slow={slow}
          onSlow={setSlow}
        >
          <ActionButton
            primary
            onClick={() => {
              setTarget(out ? ARM_MIN : ARM_MAX);
              setRunning(true);
            }}
          >
            {out ? 'Pull in your arms' : 'Stretch them out'}
          </ActionButton>
          <ToggleButton pressed={friction} onPressedChange={switchFriction} tone="rose">
            Friction in the bearing
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance of the hands from the axis" value={target} displayValue={`${fixed(target, 2)} m`} min={ARM_MIN} max={ARM_MAX} step={0.01} onValueChange={setTarget} />
          <LabeledSlider
            label="Weight in each hand"
            value={weightMass}
            displayValue={`${fixed(weightMass, 1)} kg`}
            min={0.5}
            max={5}
            step={0.5}
            onValueChange={(v) => {
              setWeightMass(v);
              restart(v);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={`${fixed(inertia, 4)} kg·m²`} label="moment of inertia I" />
          <DemoStat value={`${fixed(omega, 4)} rad/s`} label="angular velocity ω" />
          <DemoStat value={fixed(angularMomentum, 6)} label={`angular momentum L = Iω, kg·m²/s (started at ${fixed(startL, 4)})`} tone={friction ? 'rose' : 'emerald'} />
          <DemoStat value={`${fixed(startL / inertia, 4)} rad/s`} label="predicted ω = starting L ÷ I" tone="teal" />
          <DemoStat value={`${fixed(kinetic, 3)} J`} label="kinetic energy of spinning, ½Iω²" tone="amber" />
          <DemoStat value={`${fixed(work, 3)} J`} label="work done by the arms so far" tone="rose" />
        </div>
        <DemoCallout tone={friction ? 'rose' : undefined}>
          {friction ? (
            <>
              The rubbing bearing is a torque from outside, so L is no longer constant: it drains away at a rate equal to that
              torque and the turning ends as heat. Pulling the arms in still speeds the spin up, for a while. Switch the friction
              off and whatever L is left stays exactly as it is.
            </>
          ) : (
            <>
              Iω has not moved from {fixed(angularMomentum, 4)} kg·m²/s. Bring the weights in and I falls, so ω must rise to
              match. The kinetic energy ½Iω<sup>2</sup> = ½Lω rises too, and it is not free: to keep a weight on its circle the
              hand must pull inward with mω<sup>2</sup>r ({fixed(pull, 1)} N on each weight now), and moving it inward against
              its tendency to carry straight on is work. The two bars under the chart stay the same length. Let the arms out and the
              weights give the work back.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>weights, and the run on the chart</Key>
          <Key colour={INK.velocity}>velocity of each weight</Key>
          <Key colour={INK.force}>inward pull of the hands, and its work</Key>
          <Key colour={INK.momentum}>sense of the spin</Key>
          <Key colour={INK.kinetic}>kinetic energy</Key>
          <Key colour={INK.exact} dashed>
            prediction
          </Key>
        </Legend>
        <DemoNote>
          Idealised: the body and turntable are rigid with I = {fixed(BODY, 1)} kg·m², the arms are weightless and the weights are
          points, so I = {fixed(BODY, 1)} + 2mr². The kinetic energy shown is that of spinning; the small energy of the hands’
          own inward movement is left out, as it is given and taken back within each move. Stepped with RK4 every 1/240 s.
        </DemoNote>
      </DemoControls>
    </>
  );
}
