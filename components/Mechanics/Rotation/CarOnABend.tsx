'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { bankedBendSpeed, bendForces, bendRadius, bendSpeedLimits, centripetalAcceleration } from '@/lib/mechanics/rotation';
import { INK, arrow, label, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, dashed, namedArrow, ring, useSimulation } from './shared';

/**
 * A car on a bend, flat or banked. Nothing new holds it on the circle: on a
 * flat road it is friction from the tyres, on a banked one it is partly the
 * road's normal force. When the force needed exceeds what friction can give,
 * the tyres give all they have and the car follows the wider circle that
 * allows (`bendRadius`), which is exact motion on a circular arc.
 */

const MASS = 1200; // kg; it cancels from every speed on this panel
const ROAD = 7; // road width, m

const SURFACES: { value: number; label: string }[] = [
  { value: 0.8, label: 'Dry road, μ = 0.8' },
  { value: 0.5, label: 'Wet, μ = 0.5' },
  { value: 0.1, label: 'Ice, μ = 0.1' },
];

interface Car {
  x: number;
  y: number;
  heading: number;
  /** Seconds since the car left the road, or 0 while it is on it. */
  off: number;
}

const onRoad = (radius: number, angle = 0): Car => ({ x: radius * Math.cos(angle), y: radius * Math.sin(angle), heading: angle + Math.PI / 2, off: 0 });

export function CarOnABend() {
  const [speed, setSpeed] = useState(15);
  const [radius, setRadius] = useState(50);
  const [mu, setMu] = useState(0.8);
  const [bankDeg, setBankDeg] = useState(0);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const bank = bankDeg * DEG;

  const car = useRef<Car>(onRoad(50));
  const trail = useRef<[number, number][]>([]);
  const actual = bendRadius(speed, radius, mu, bank);
  const grips = actual === radius;

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const c = car.current;
      const distance = Math.hypot(c.x, c.y);
      // Back on the road whenever the tyres can hold the bend again, or after a spell in the scenery.
      if ((grips && Math.abs(distance - radius) > 1e-6) || c.off > 2.5) {
        car.current = onRoad(radius, Math.atan2(c.y, c.x));
        trail.current = [];
        return;
      }
      const turn = (speed * h) / actual;
      c.x += actual * (Math.sin(c.heading + turn) - Math.sin(c.heading));
      c.y -= actual * (Math.cos(c.heading + turn) - Math.cos(c.heading));
      c.heading += turn;
      if (Math.abs(Math.hypot(c.x, c.y) - radius) > ROAD / 2) c.off += h;
      trail.current.push([c.x, c.y]);
      if (trail.current.length > 500) trail.current.shift();
    },
    running,
    slow ? 0.25 : 1,
  );

  const reset = () => {
    car.current = onRoad(radius);
    trail.current = [];
    redraw();
  };

  // What holding the bend would take, and what actually acts on the car's actual circle.
  const forces = bendForces(MASS, speed, radius, bank);
  const acting = bendForces(MASS, speed, actual, bank);
  const limits = bendSpeedLimits(mu, radius, bank);
  const ideal = bankedBendSpeed(radius, bank);
  const a = centripetalAcceleration(speed, radius);
  const tooFast = speed > limits.max;

  const topRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const ppm = Math.min(width, height) / (2.9 * radius);
      const sx = (x: number) => cx + x * ppm;
      const sy = (y: number) => cy - y * ppm;
      // The road.
      ring(ctx, cx, cy, radius * ppm, 'rgba(148, 163, 184, 0.22)', Math.max(8, ROAD * ppm));
      ring(ctx, cx, cy, radius * ppm, INK.grid, 1, [6, 8]);
      label(ctx, `bend of radius ${radius} m, from above`, 10, 14, INK.dim);
      if (!grips) {
        ring(ctx, cx, cy, radius * ppm, INK.exact, 1.2, [5, 5]);
      }
      // Where the car has been.
      ctx.save();
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 2;
      ctx.beginPath();
      trail.current.forEach(([x, y], i) => (i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))));
      ctx.stroke();
      ctx.restore();

      const c = car.current;
      const px = sx(c.x);
      const py = sy(c.y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-c.heading);
      ctx.fillStyle = INK.body;
      ctx.fillRect(-9, -5, 18, 10);
      ctx.fillStyle = INK.background;
      ctx.fillRect(2, -4, 4, 8);
      ctx.restore();

      const hx = Math.cos(c.heading);
      const hy = Math.sin(c.heading);
      namedArrow(ctx, px, py, hx * (14 + speed * 1.6), -hy * (14 + speed * 1.6), INK.velocity, 'v', 2.5);
      // Net force: across the heading, towards the centre of whatever circle the car is on.
      const net = (MASS * speed * speed) / actual;
      const length = Math.min(70, 8 + net / 150);
      namedArrow(ctx, px, py, -hy * length, -hx * length, INK.force, 'net force', 3.5);
      if (c.off > 0) label(ctx, 'off the road', px, py + 22, INK.heat, 'center');
    },
    [tick, radius, speed, mu, bankDeg],
  );

  const sectionRef = useCanvas(
    (ctx, width, height) => {
      // Looking along the road from behind the car; the centre of the bend is to the left.
      const cx = width / 2;
      const cy = height * 0.6;
      const cos = Math.cos(bank);
      const sin = Math.sin(bank);
      const half = Math.min(120, width * 0.36);
      // Road surface rising to the right (the outside of the bend).
      const along = (s: number, up = 0): [number, number] => [cx + s * cos - up * sin, cy - s * sin - up * cos];
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.beginPath();
      ctx.moveTo(...along(-half));
      ctx.lineTo(...along(half));
      ctx.lineTo(along(half)[0], cy + 46);
      ctx.lineTo(along(-half)[0], cy + 46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(...along(-half));
      ctx.lineTo(...along(half));
      ctx.stroke();
      // The car, a box sitting on the road.
      ctx.translate(...along(0, 0));
      ctx.rotate(-bank);
      ctx.fillStyle = INK.bodySoft;
      ctx.strokeStyle = INK.body;
      ctx.fillRect(-24, -30, 48, 26);
      ctx.strokeRect(-24, -30, 48, 26);
      ctx.fillStyle = INK.body;
      ctx.fillRect(-24, -6, 10, 6);
      ctx.fillRect(14, -6, 10, 6);
      ctx.restore();
      label(ctx, 'from behind the car', 10, 14, INK.dim);
      label(ctx, '← centre of the bend', 10, height - 12, INK.dim);
      if (bankDeg > 0) label(ctx, `${bankDeg}°`, along(half * 0.55)[0], cy + 12, INK.text, 'center');

      const [bx, by] = along(0, 17);
      const scale = 62 / (MASS * G_EARTH);
      const cap = (v: number) => Math.max(-120, Math.min(120, v * scale));
      namedArrow(ctx, bx, by, 0, cap(MASS * G_EARTH), INK.force, 'weight', 2);
      const n = cap(acting.normal);
      namedArrow(ctx, bx, by, -n * sin, -n * cos, INK.force, 'normal', 2);
      // Friction acts along the road: positive is down the bank, towards the centre.
      const f = cap(acting.friction);
      const [fx, fy] = along(0, 2);
      if (Math.abs(f) > 2) namedArrow(ctx, fx, fy, -f * cos, f * sin, INK.force, 'friction', 2);
      // What they add up to.
      const net = cap((MASS * speed * speed) / actual);
      arrow(ctx, bx, by - 34, -net, 0, INK.force, 4);
      label(ctx, 'net force', bx - net - 6, by - 34, INK.force, 'right');
      dashed(ctx, bx, by - 34, bx - cap(MASS * a), by - 34, INK.exact, 1.5);
    },
    [tick, radius, speed, mu, bankDeg],
  );

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={topRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`A car driving at ${speed} metres per second round a bend of radius ${radius} metres, seen from above. ${grips ? 'It holds the bend' : tooFast ? 'It is too fast and runs wide off the road' : 'It is too slow for the bank and slips inward'}`}
        />
        <canvas
          ref={sectionRef}
          className="h-[300px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label={`The car seen from behind on a road banked at ${bankDeg} degrees, with its weight, the normal force and friction drawn. Their sum points horizontally towards the centre of the bend`}
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1 / 30)} onReset={reset} slow={slow} onSlow={setSlow} />
        <OptionGroup options={SURFACES} value={mu} onValueChange={setMu} aria-label="Road surface" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Speed" value={speed} displayValue={`${speed} m/s (${fixed(speed * 3.6, 0)} km/h)`} min={5} max={40} step={1} onValueChange={setSpeed} />
          <LabeledSlider label="Radius of the bend" value={radius} displayValue={`${radius} m`} min={20} max={120} step={5} onValueChange={setRadius} />
          <LabeledSlider label="Banking angle" value={bankDeg} displayValue={`${bankDeg}°${bankDeg === 0 ? ' (flat)' : ''}`} min={0} max={45} step={1} onValueChange={setBankDeg} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={`${fixed(a, 2)} m/s²`} label="acceleration needed, v² ÷ r" tone="violet" />
          <DemoStat value={`${fixed(Math.abs(forces.friction), 0)} N`} label={`friction needed${forces.friction < -0.5 ? ' (pointing up the bank)' : ''}`} tone="rose" alarming={!grips} />
          <DemoStat value={`${fixed(mu * forces.normal, 0)} N`} label="most friction available, μN" tone="rose" />
          <DemoStat
            value={Number.isFinite(limits.max) ? `${fixed(limits.max, 2)} m/s` : 'no limit'}
            label={bankDeg === 0 ? 'fastest speed that grips, √(μgr)' : 'fastest speed that grips'}
            tone="teal"
          />
          <DemoStat value={bankDeg === 0 ? '—' : `${fixed(ideal, 2)} m/s`} label="speed needing no friction, √(rg tan θ)" tone="teal" />
          <DemoStat value={`${fixed(limits.min, 2)} m/s`} label="slowest speed that does not slip down" tone="teal" />
        </div>
        <DemoCallout tone={grips ? undefined : 'rose'}>
          {grips ? (
            <>
              To turn in a circle of radius {radius} m at {speed} m/s the car needs a net force of {fixed(MASS * a, 0)} N towards
              the centre.{' '}
              {bankDeg === 0
                ? 'On a flat road only friction between the tyres and the road points that way, and it can supply it.'
                : Math.abs(forces.friction) < 0.02 * forces.normal
                  ? 'At this speed the tilted normal force supplies all of it: the car would hold this bend on sheet ice.'
                  : `The tilted normal force supplies part of it and friction ${forces.friction > 0 ? 'adds the rest' : 'holds the car up the slope'}.`}{' '}
              The mass does not matter: it multiplies both the force needed and the force available.
            </>
          ) : tooFast ? (
            <>
              Too fast. Holding this bend needs {fixed(Math.abs(forces.friction), 0)} N of friction and the tyres can give only{' '}
              {fixed(mu * forces.normal, 0)} N. The car is not thrown outward: there is simply not enough inward force to bend
              its path this tightly, so it follows a wider circle, of radius {fixed(actual, 1)} m, and leaves the road on the
              outside.
            </>
          ) : (
            <>
              Too slow for this bank. The car needs friction pointing <em>up</em> the slope to stay put and there is not
              enough, so it slips down towards the inside of the bend.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>car and its path</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.force}>forces; the net force is thicker</Key>
          <Key colour={INK.exact} dashed>
            the bend, and the force mv² ÷ r it needs
          </Key>
        </Legend>
        <DemoNote>
          The car is a {MASS} kg point with one friction coefficient for gripping and sliding, driven at constant speed. A car
          that cannot hold the bend is drawn on the tightest circle its tyres allow; a real skid is messier. μ = 0.8 is typical
          of dry tarmac, 0.5 of wet, and 0.1 of ice.
        </DemoNote>
      </DemoControls>
    </>
  );
}
