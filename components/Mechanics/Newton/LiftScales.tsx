'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Motion1D, advanceUniform, gravityAtAltitude, scaleReading } from '@/lib/mechanics/newton';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, clampLength, namedArrow, useRedraw } from './shared';

/**
 * A person standing on scales in a lift whose acceleration the reader sets.
 * Scales measure the force they push up with, m(g + a) (`scaleReading`), not
 * the pull of gravity, which never changes here.
 */

const ISS_ALTITUDE = 400e3; // metres
const ISS_GRAVITY = gravityAtAltitude(ISS_ALTITUDE);
const PPM = 22;

export function LiftScales() {
  const [mass, setMass] = useState(70);
  const [acceleration, setAcceleration] = useState(2);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();

  const sim = useRef<Motion1D>({ x: 0, v: 0, t: 0 });
  const clock = useRef(0);

  const advance = (dt: number) => {
    clock.current += dt;
    while (clock.current >= STEP) {
      clock.current -= STEP;
      advanceUniform(sim.current, acceleration, STEP);
    }
    redraw();
  };
  useAnimationLoop(advance, running);

  const s = sim.current;
  const weight = mass * G_EARTH;
  const reading = scaleReading(mass, acceleration);
  const freeFall = reading === 0;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const carW = 150;
      const carH = 210;
      const carTop = (height - carH) / 2;
      const carBottom = carTop + carH;
      // The shaft: floor marks every 3 m scroll past as the lift moves (x is its height).
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - carW / 2 - 16, 0, carW + 32, height);
      const storey = 3 * PPM;
      const base = height / 2 + s.x * PPM;
      const first = Math.floor((base - height) / storey);
      for (let n = first; n <= first + Math.ceil(height / storey) + 1; n++) {
        const y = base - n * storey;
        ctx.strokeStyle = INK.axis;
        ctx.beginPath();
        ctx.moveTo(cx - carW / 2 - 16, y);
        ctx.lineTo(cx - carW / 2 - 2, y);
        ctx.moveTo(cx + carW / 2 + 2, y);
        ctx.lineTo(cx + carW / 2 + 16, y);
        ctx.stroke();
        label(ctx, `floor ${n}`, cx - carW / 2 - 22, y, INK.dim, 'right');
      }
      // The car and its cable.
      ctx.fillStyle = INK.background;
      ctx.fillRect(cx - carW / 2, carTop, carW, carH);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(cx - carW / 2, carTop, carW, carH);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - carW / 2, carTop, carW, carH);
      if (!freeFall) {
        ctx.beginPath();
        ctx.moveTo(cx, carTop);
        ctx.lineTo(cx, 0);
        ctx.stroke();
      }
      // Scales, and a person on them (floating a little once the reading is zero).
      const lift = acceleration < -G_EARTH ? 30 : freeFall ? 6 : 0;
      const px = cx - 22;
      ctx.fillStyle = INK.muted;
      ctx.fillRect(px - 26, carBottom - 9, 52, 7);
      const feet = carBottom - 9 - lift;
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 8, feet);
      ctx.lineTo(px, feet - 38);
      ctx.lineTo(px + 8, feet);
      ctx.moveTo(px, feet - 38);
      ctx.lineTo(px, feet - 84);
      ctx.moveTo(px - 18, feet - 58);
      ctx.lineTo(px, feet - 74);
      ctx.lineTo(px + 18, feet - 58);
      ctx.stroke();
      disc(ctx, px, feet - 96, 11, INK.body);
      // The forces on the person: weight (always the same) and the push of the scales.
      const k = 70 / weight;
      const centre = feet - 56;
      namedArrow(ctx, px, centre, 0, weight * k, INK.force, '', 2.5);
      namedArrow(ctx, px + 10, feet, 0, -clampLength(reading * k, 150), INK.force, '', 2.5);
      arrow(ctx, px - 14, centre, 0, -clampLength((reading - weight) * k, 120), INK.force, 5);
      label(ctx, 'weight', px + 6, centre + weight * k - 2, INK.force, 'left');
      if (!freeFall) label(ctx, 'scales', px + 18, feet - Math.min(150, reading * k) + 4, INK.force, 'left');
      // The dial.
      const dx = cx + 40;
      const dy = carTop + 48;
      disc(ctx, dx, dy, 27, INK.background);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dx, dy, 27, 0, 2 * Math.PI);
      ctx.stroke();
      const needle = -Math.PI * 0.75 + Math.min(1, reading / (2.2 * weight)) * Math.PI * 1.5;
      arrow(ctx, dx, dy, 22 * Math.sin(needle), -22 * Math.cos(needle), INK.accent, 2);
      label(ctx, `${fixed(reading, 0)} N`, dx, dy + 40, INK.accent, 'center');
      // Motion of the lift, beside the car.
      const ax = cx + carW / 2 + 34;
      arrow(ctx, ax, height / 2, 0, -clampLength(acceleration * 7, 110), INK.acceleration, 2);
      arrow(ctx, ax + 16, height / 2, 0, -clampLength(s.v * 7, 130), INK.velocity, 2);
      label(ctx, 'a', ax, height / 2 + (acceleration >= 0 ? 12 : -12), INK.acceleration, 'center');
      label(ctx, 'v', ax + 16, height / 2 + (s.v >= 0 ? 12 : -12), INK.velocity, 'center');
    },
    [tick, mass, acceleration],
  );

  const set = (a: number, stop = false) => {
    setAcceleration(a);
    if (stop) sim.current = { x: sim.current.x, v: 0, t: sim.current.t };
    setRunning(true);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`A ${mass} kilogram person on scales in a lift accelerating at ${fixed(acceleration, 2)} metres per second squared. The scales read ${fixed(reading, 0)} newtons; the person’s weight is ${fixed(weight, 0)} newtons`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => set(0, true)}>Stand still</ActionButton>
          <ActionButton onClick={() => set(0)}>Steady speed (a = 0)</ActionButton>
          <ActionButton onClick={() => set(2)}>Accelerate upwards</ActionButton>
          <ActionButton onClick={() => set(-2)}>Accelerate downwards</ActionButton>
          <ActionButton primary onClick={() => set(-G_EARTH)}>
            Cut the cable
          </ActionButton>
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Acceleration of the lift (upwards positive)"
            value={acceleration}
            displayValue={`${fixed(acceleration, 2)} m/s²`}
            min={-12}
            max={6}
            step={0.25}
            onValueChange={setAcceleration}
            tone="violet"
          />
          <LabeledSlider label="Mass of the person" value={mass} displayValue={`${mass} kg`} min={40} max={120} step={5} onValueChange={setMass} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(reading, 1)} N`} label="the scales read: m (g + a)" tone="orange" />
          <DemoStat value={`${fixed(weight, 1)} N`} label="weight, m g: the pull of gravity, unchanged" tone="rose" />
          <DemoStat value={`${fixed(reading / G_EARTH, 1)} kg`} label="what scales marked in kilograms would show" tone="orange" />
          <DemoStat value={`${fixed(reading - weight, 1)} N`} label="net force on the person = m a" tone="rose" />
          <DemoStat value={`${fixed(s.v, 2)} m/s`} label="velocity of the lift (upwards positive)" tone="blue" />
          <DemoStat value={`${fixed(s.x, 1)} m`} label="height of the lift" />
          <DemoStat value={`${fixed(ISS_GRAVITY, 2)} m/s²`} label="strength of gravity 400 km up, where the space station orbits" tone="teal" />
          <DemoStat value={`${fixed((100 * ISS_GRAVITY) / G_EARTH, 1)}%`} label="of its value at the surface" tone="teal" />
        </div>
        <DemoCallout>
          {freeFall ? (
            <>
              The scales read zero. Gravity has not gone anywhere: it still pulls with {fixed(weight, 0)} N, and that is now
              the whole net force, so person, scales and lift all fall together at {fixed(G_EARTH, 2)} m/s² and nothing
              presses on anything.{' '}
              {acceleration < -G_EARTH && 'Here the lift is being driven down faster than free fall, so the floor leaves the person behind. '}
              Astronauts in orbit float for the same reason. Gravity up there is still{' '}
              {fixed((100 * ISS_GRAVITY) / G_EARTH, 0)}% of what it is on the ground; they are falling around the Earth
              continuously, along with their spacecraft.
            </>
          ) : acceleration === 0 ? (
            <>
              No acceleration, so no net force: the scales push up with exactly the weight, {fixed(weight, 0)} N. This is
              true at rest and equally true at a steady {fixed(Math.abs(s.v), 1)} m/s. Scales cannot tell the difference,
              and neither can you.
            </>
          ) : (
            <>
              To accelerate the person {acceleration > 0 ? 'upwards' : 'downwards'} at {fixed(Math.abs(acceleration), 2)} m/s² the
              net force on them must be {fixed(Math.abs(reading - weight), 0)} N {acceleration > 0 ? 'upwards' : 'downwards'}. Gravity
              is fixed, so the scales must push {acceleration > 0 ? 'harder' : 'less hard'}: {fixed(reading, 0)} N instead of{' '}
              {fixed(weight, 0)} N. It is the acceleration that matters, not which way the lift is moving.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.force}>forces on the person: weight, the push of the scales, and their sum (thick)</Key>
          <Key colour={INK.acceleration}>acceleration of the lift</Key>
          <Key colour={INK.velocity}>velocity of the lift</Key>
        </Legend>
        <DemoNote>
          Scale readings in newtons; g = 9.80665 m/s² at the surface. The figure for 400 km comes from the inverse-square
          law with the Earth’s mean radius, 6371 km. The lift shaft here is as long as you need it to be.
        </DemoNote>
      </DemoControls>
    </>
  );
}
