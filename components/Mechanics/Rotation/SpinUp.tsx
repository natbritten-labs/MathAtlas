'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type SpinUpRig, analyseSpinUp, measureSpinUp, spinUpInertia, stepSpinUp } from '@/lib/mechanics/rotation';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, arcArrow, capLength, namedArrow, useSimulation } from './shared';

/**
 * The rotational second law by measurement. A light rod carrying two sliding
 * masses turns on a vertical axle; a string wound on the axle runs over a
 * pulley to a falling weight, which supplies a nearly constant torque. The
 * motion is stepped with RK4 (`stepSpinUp`) and the angular acceleration is
 * read off the motion as 2 × angle ÷ time², then compared with τ ÷ I.
 */

const FIXED = { rodMass: 0.2, rodLength: 1, axleRadius: 0.05 };
const DROP = 1; // the weight falls this far before it reaches the floor, m
const HANGING = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5];
const DISTANCES = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45];

export function SpinUp() {
  const [distance, setDistance] = useState(0.15);
  const [sliderMass, setSliderMass] = useState(0.5);
  const [hangingMass, setHangingMass] = useState(0.2);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const rig: SpinUpRig = { ...FIXED, distance, sliderMass, hangingMass };
  const analysis = analyseSpinUp(rig);

  const sim = useRef({ y: [0, 0], t: 0, landed: 0, alpha: NaN });
  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const s = sim.current;
      if (s.landed) {
        // The weight is on the floor and the string is slack: no torque, so the rod turns on at a steady rate.
        s.y = [s.y[0] + s.y[1] * h, s.y[1]];
      } else {
        s.y = stepSpinUp(rig, s.y, h);
        s.t += h;
        s.alpha = (2 * s.y[0]) / (s.t * s.t);
        if (s.y[0] * FIXED.axleRadius >= DROP) s.landed = s.t;
      }
    },
    running,
    slow ? 0.25 : 1,
  );
  const release = () => {
    sim.current = { y: [0, 0], t: 0, landed: 0, alpha: NaN };
    setRunning(true);
    redraw();
  };

  // The two experiments: vary the torque with the arrangement fixed, and vary the arrangement.
  const torqueRuns = useMemo(
    () =>
      HANGING.map((w) => {
        const r = { ...FIXED, distance, sliderMass, hangingMass: w };
        return [analyseSpinUp(r).torque, measureSpinUp(r, 1).alpha] as [number, number];
      }),
    [distance, sliderMass],
  );
  const inertiaRuns = useMemo(
    () =>
      DISTANCES.map((d) => {
        const r = { ...FIXED, distance: d, sliderMass, hangingMass };
        return [d, analyseSpinUp(r).torque / measureSpinUp(r, 1).alpha] as [number, number];
      }),
    [sliderMass, hangingMass],
  );

  const s = sim.current;
  const drop = Math.min(DROP, s.y[0] * FIXED.axleRadius);

  const rodRef = useCanvas(
    (ctx, width, height) => {
      const gauge = 54;
      const cx = (width - gauge) / 2;
      const cy = height / 2;
      const ppm = Math.min(width - gauge - 20, height - 30) / 1.1;
      const angle = s.y[0];
      const ux = Math.cos(angle);
      const uy = -Math.sin(angle);
      ctx.save();
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - ux * 0.5 * ppm, cy - uy * 0.5 * ppm);
      ctx.lineTo(cx + ux * 0.5 * ppm, cy + uy * 0.5 * ppm);
      ctx.stroke();
      ctx.restore();
      disc(ctx, cx, cy, Math.max(4, FIXED.axleRadius * ppm), INK.muted);
      for (const side of [-1, 1]) {
        const mx = cx + side * ux * distance * ppm;
        const my = cy + side * uy * distance * ppm;
        disc(ctx, mx, my, 7 + 9 * Math.sqrt(sliderMass), INK.body);
        const v = s.y[1] * distance;
        const [vx, vy] = capLength(side * uy * v * 30, -side * ux * v * 30, 80);
        namedArrow(ctx, mx, my, vx, vy, INK.velocity, '', 2);
      }
      if (!s.landed) arcArrow(ctx, cx, cy, 26, angle + 0.6, 1.7, INK.force, 3);
      label(ctx, 'rod and masses, from above', 10, 14, INK.dim);
      label(ctx, s.landed ? 'weight on the floor: no torque, steady spin' : 'string pulling: spinning up', 10, height - 12, s.landed ? INK.conserved : INK.force);

      // The falling weight, from the side.
      const gx = width - gauge / 2 - 6;
      const top = 34;
      const floor = height - 30;
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(gx - 20, floor + 9);
      ctx.lineTo(gx + 20, floor + 9);
      ctx.stroke();
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1;
      const wy = top + (drop / DROP) * (floor - top);
      ctx.beginPath();
      ctx.moveTo(gx, 20);
      ctx.lineTo(gx, wy - 8);
      ctx.stroke();
      ctx.restore();
      const side = 9 + 14 * Math.sqrt(hangingMass);
      ctx.fillStyle = INK.other;
      ctx.fillRect(gx - side / 2, wy - 8, side, 17);
      label(ctx, 'weight', gx, 10, INK.dim, 'center');
      label(ctx, `${fixed(DROP - drop, 2)} m`, gx, floor + 20, INK.dim, 'center');
    },
    [tick, distance, sliderMass, hangingMass],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const half = height / 2;
      // Top: angular acceleration against torque, for this arrangement.
      const tMax = torqueRuns[torqueRuns.length - 1][0] * 1.08;
      const aMax = (tMax / analysis.inertia) * 1.05;
      const top = makePlot(width, half, [0, tMax], [0, aMax], { left: 52, right: 14, top: 22, bottom: 36 });
      drawAxes(ctx, top, niceTicks(0, tMax, 4), niceTicks(0, aMax, 3), { xLabel: 'torque τ (N·m)', yLabel: 'α (rad/s²)' });
      drawCurve(ctx, top, [[0, 0], [tMax, tMax / analysis.inertia]], INK.exact, 1.5, [6, 4]);
      for (const [x, y] of torqueRuns) disc(ctx, top.x(x), top.y(y), 3, INK.text);
      if (Number.isFinite(s.alpha)) disc(ctx, top.x(analysis.torque), top.y(s.alpha), 5, INK.body);
      label(ctx, 'line of slope 1/I', top.left + 8, top.top + 10, INK.exact);

      // Bottom: moment of inertia against the masses' distance.
      const iMax = spinUpInertia({ ...rig, distance: 0.47 }) * 1.05;
      ctx.save();
      ctx.translate(0, half);
      const bottom = makePlot(width, half, [0, 0.5], [0, iMax], { left: 52, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, bottom, [0, 0.1, 0.2, 0.3, 0.4, 0.5], niceTicks(0, iMax, 3), { xLabel: 'distance of each mass from the axle (m)', yLabel: 'I (kg·m²)' });
      const curve: [number, number][] = [];
      for (let d = 0; d <= 0.5001; d += 0.01) curve.push([d, spinUpInertia({ ...rig, distance: d })]);
      drawCurve(ctx, bottom, curve, INK.exact, 1.5, [6, 4]);
      for (const [x, y] of inertiaRuns) disc(ctx, bottom.x(x), bottom.y(y), 3, INK.text);
      if (Number.isFinite(s.alpha) && s.alpha > 0) disc(ctx, bottom.x(distance), bottom.y(analysis.torque / s.alpha), 5, INK.body);
      label(ctx, 'parabola I = I(rod) + 2md²', bottom.left + 8, bottom.top + 10, INK.exact);
      ctx.restore();
    },
    [tick, distance, sliderMass, hangingMass],
  );

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={rodRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`A rod with two masses ${fixed(distance, 2)} metres from its axle, seen from above, spun up by a falling weight. Angular velocity ${fixed(s.y[1], 2)} radians per second`}
        />
        <canvas
          ref={plotRef}
          className="h-[340px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Two charts: measured angular acceleration against torque, a straight line through the origin; and moment of inertia against the distance of the masses, a parabola"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={release}>
            Release the weight
          </ActionButton>
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => advance(1 / 30)} disabled={running}>
            Step
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ¼×
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Distance of each mass from the axle"
            value={distance}
            displayValue={`${fixed(distance, 2)} m`}
            min={0.05}
            max={0.45}
            step={0.05}
            onValueChange={(v) => {
              setDistance(v);
              release();
            }}
          />
          <LabeledSlider
            label="Each sliding mass"
            value={sliderMass}
            displayValue={`${fixed(sliderMass, 1)} kg`}
            min={0.1}
            max={1}
            step={0.1}
            onValueChange={(v) => {
              setSliderMass(v);
              release();
            }}
          />
          <LabeledSlider
            label="Falling weight (sets the torque)"
            value={hangingMass}
            displayValue={`${fixed(hangingMass, 2)} kg`}
            min={0.05}
            max={0.5}
            step={0.05}
            tone="rose"
            onValueChange={(v) => {
              setHangingMass(v);
              release();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={`${fixed(analysis.inertia, 4)} kg·m²`} label="moment of inertia I = Σmr²" />
          <DemoStat value={`${fixed(analysis.torque, 4)} N·m`} label="torque τ = tension × axle radius" tone="rose" />
          <DemoStat value={`${fixed(analysis.torque / analysis.inertia, 4)} rad/s²`} label="predicted α = τ ÷ I" tone="teal" />
          <DemoStat value={`${fixed(s.alpha, 4)} rad/s²`} label="measured α = 2 × angle ÷ time²" tone="violet" />
          <DemoStat value={`${fixed(s.y[1], 3)} rad/s`} label="angular velocity ω now" />
          <DemoStat value={s.landed ? `${fixed(s.landed, 2)} s` : `${fixed(s.t, 2)} s`} label={s.landed ? 'time the weight took to fall 1 m' : 'time since release'} />
        </div>
        <DemoCallout>
          The string pulls with {fixed(analysis.tension, 3)} N at {FIXED.axleRadius * 100} cm from the axis, a torque of{' '}
          {fixed(analysis.torque, 4)} N·m that hardly depends on where the masses are. With the masses {fixed(distance * 100, 0)} cm
          out that torque gives {fixed(analysis.alpha, 2)} rad/s². Slide them out to 45 cm and release again: the same masses,
          almost exactly the same torque, and the rod picks up speed far more slowly. Moment of inertia counts each mass times the{' '}
          <em>square</em> of its distance from the axis, so the bottom chart is a parabola.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>sliding masses, and this run on the charts</Key>
          <Key colour={INK.velocity}>velocity of each mass</Key>
          <Key colour={INK.force}>torque of the string</Key>
          <Key colour={INK.other}>falling weight</Key>
          <Key colour={INK.exact} dashed>
            predictions: α = τ ÷ I and I = Σmr²
          </Key>
        </Legend>
        <DemoNote>
          The rod is 1 m long with a mass of 0.2 kg (it adds ML²/12 = {fixed(FIXED.rodMass / 12, 4)} kg·m² of its own) and the
          sliding masses are treated as points. The white dots are separate one-second runs. The tension is slightly less than
          the falling weight’s {fixed(hangingMass * 9.80665, 3)} N, because the weight is itself accelerating downward; the
          bearings and pulley are frictionless.
        </DemoNote>
      </DemoControls>
    </>
  );
}
