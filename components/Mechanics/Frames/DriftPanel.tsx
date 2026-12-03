'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { coriolisParameter, inertialPeriod, inertialRadius, stepBuoy } from '@/lib/mechanics/frames';
import { type Vec2, length2, rotate2, vec2 } from '@/lib/mechanics/vec';
import { INK, arrow, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, dashed, namedArrow, ring, useSimulation } from '../Rotation/shared';
import { dashedArrow, polyline } from './shared';

/**
 * A puck (or a drifting ocean buoy) that nothing pushes, on the turning
 * Earth: the Coriolis effect alone carries it round a circle. Stepped with
 * RK4, one minute a step; a steady current can carry the circle along.
 */

const H = 60; // s
const RATE = 7200; // s of drift per second
const TURNS = 4; // circles before it starts again
const DRAG = 0.008; // m/s per pixel dragged

interface Drifter {
  y: number[];
  t: number;
  trail: Vec2[];
  /** Farthest the puck has been from its start, relative to the water, m. */
  farthest: number;
  /** Angle its velocity has turned through, relative to the water, rad. */
  turned: number;
}

const launch = (v: Vec2, current: Vec2): Drifter => ({
  y: [0, 0, v.x + current.x, v.y + current.y],
  t: 0,
  trail: [vec2()],
  farthest: 0,
  turned: 0,
});

export function DriftPanel() {
  const [latitude, setLatitude] = useState(45);
  const [speed, setSpeed] = useState(0.3);
  const [heading, setHeading] = useState(90); // degrees clockwise from north
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);

  const phi = latitude * DEG;
  const f = coriolisParameter(phi);
  const radius = inertialRadius(speed, phi);
  const period = inertialPeriod(phi);
  const velocityOf = (v: number, degrees: number) => vec2(v * Math.sin(degrees * DEG), v * Math.cos(degrees * DEG));
  const current = vec2(currentSpeed, 0);
  const sim = useRef<Drifter>(launch(velocityOf(0.3, 90), vec2()));
  const aim = useRef<{ from: [number, number]; to: [number, number] } | null>(null);

  const { tick, advance, redraw } = useSimulation(
    () => {
      const s = sim.current;
      if (aim.current) return;
      if (s.t > TURNS * period) {
        sim.current = launch(velocityOf(speed, heading), current);
        return;
      }
      const before = vec2(s.y[2] - current.x, s.y[3] - current.y);
      s.y = stepBuoy(s.y, f, current, H);
      s.t += H;
      const after = vec2(s.y[2] - current.x, s.y[3] - current.y);
      s.turned += Math.atan2(before.x * after.y - before.y * after.x, before.x * after.x + before.y * after.y);
      s.farthest = Math.max(s.farthest, Math.hypot(s.y[0] - current.x * s.t, s.y[1] - current.y * s.t));
      if (s.trail.length < 1 || Math.round(s.t / H) % 5 === 0) s.trail.push(vec2(s.y[0], s.y[1]));
    },
    running,
    slow ? 0.25 : 1,
    H / RATE,
  );

  const restart = (v = speed, degrees = heading, c = currentSpeed) => {
    sim.current = launch(velocityOf(v, degrees), vec2(c, 0));
    redraw();
  };

  const s = sim.current;
  const measuredRadius = s.t > period / 2 + H ? s.farthest / 2 : NaN;
  const measuredPeriod = Math.abs(s.turned) > 0.5 ? (2 * Math.PI * s.t) / Math.abs(s.turned) : NaN;

  // The picture: big enough for the circle and for the drift with the current.
  const start = velocityOf(speed, heading);
  const travelled = current.x * TURNS * period;
  const toCentre = rotate2(start, -Math.PI / 2); // to the right of the velocity
  const middle = vec2(toCentre.x / f + travelled / 2, toCentre.y / f);
  const extentX = radius + Math.abs(travelled) / 2;

  const layout = (width: number, height: number) => {
    const k = Math.min((width / 2 - 34) / extentX, (height / 2 - 44) / radius);
    return { k, px: (p: Vec2): [number, number] => [width / 2 + (p.x - middle.x) * k, height / 2 - (p.y - middle.y) * k] };
  };

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const { k, px } = layout(width, height);
      // Scale bar of a round number of kilometres.
      const km = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((u) => u * 1000 * k > 46) ?? 500;
      dashed(ctx, 14, height - 24, 14 + km * 1000 * k, height - 24, INK.text, 2, []);
      label(ctx, `${km} km`, 14, height - 11, INK.dim);
      arrow(ctx, width - 22, 52, 0, -24, INK.dim, 2);
      label(ctx, 'N', width - 22, 62, INK.dim, 'center');
      if (currentSpeed !== 0) {
        for (let y = 40; y < height - 40; y += 46)
          for (let x = 30; x < width - 50; x += 84) arrow(ctx, x, y, Math.sign(currentSpeed) * (8 + Math.abs(currentSpeed) * 60), 0, 'rgba(34, 211, 238, 0.28)', 1.2);
      }
      const centre = vec2(toCentre.x / f + current.x * s.t, toCentre.y / f);
      const [cx, cy] = px(centre);
      ring(ctx, cx, cy, radius * k, INK.exact, 1.5, [6, 5]);
      disc(ctx, cx, cy, 2.5, INK.exact);
      polyline(
        ctx,
        s.trail.map((p) => px(p)),
        INK.body,
        2.5,
      );
      const [x0, y0] = px(vec2());
      if (aim.current) {
        const { from, to } = aim.current;
        disc(ctx, x0, y0, 8, INK.body);
        arrow(ctx, x0, y0, to[0] - from[0], to[1] - from[1], INK.velocity, 3);
        label(ctx, `${fixed(Math.min(1, Math.hypot(to[0] - from[0], to[1] - from[1]) * DRAG), 2)} m/s`, x0, y0 + 20, INK.velocity, 'center');
        return;
      }
      const [x, y] = px(vec2(s.y[0], s.y[1]));
      const v = vec2(s.y[2], s.y[3]);
      const unit = 58 / Math.max(speed, 0.05);
      namedArrow(ctx, x, y, v.x * unit, -v.y * unit, INK.velocity, 'v', 2.5);
      const c = vec2(f * (v.y - current.y), -f * (v.x - current.x));
      const size = length2(c) || 1;
      dashedArrow(ctx, x, y, (c.x / size) * 44, (-c.y / size) * 44, INK.force, 'Coriolis', 2.5);
      disc(ctx, x, y, 8, INK.body);
      label(ctx, 'drag to push the puck', 10, 14, INK.dim);
      label(ctx, `${fixed(s.t / 3600, 1)} h`, width - 10, 14, INK.dim, 'right');
    },
    [tick, latitude, speed, heading, currentSpeed],
  );

  const change = (set: (v: number) => void, apply: (v: number) => void) => (v: number) => {
    set(v);
    apply(v);
    setRunning(true);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[380px] w-full cursor-crosshair touch-none"
          role="img"
          aria-label={`A puck moving at ${fixed(speed, 2)} metres per second at latitude ${fixed(latitude, 0)} degrees goes round a circle of radius ${fixed(radius / 1000, 1)} kilometres. Drag to push it`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = pointerPos(e);
            aim.current = { from: p, to: p };
            sim.current = launch(velocityOf(speed, heading), current);
            redraw();
          }}
          onPointerMove={(e) => {
            if (!aim.current) return;
            aim.current.to = pointerPos(e);
            redraw();
          }}
          onPointerUp={() => {
            const a = aim.current;
            if (!a) return;
            aim.current = null;
            const dx = a.to[0] - a.from[0];
            const dy = a.from[1] - a.to[1];
            const size = Math.hypot(dx, dy);
            if (size > 6) {
              const v = Math.max(0.05, Math.min(1, Math.round(size * DRAG * 100) / 100));
              const degrees = (Math.round(Math.atan2(dx, dy) / DEG) + 360) % 360;
              setSpeed(v);
              setHeading(degrees);
              restart(v, degrees);
            } else restart();
            setRunning(true);
          }}
          onPointerCancel={() => {
            aim.current = null;
          }}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(slow ? 0.4 : 0.1)}
          onReset={() => {
            restart();
            setRunning(true);
          }}
          resetLabel="Push again"
          slow={slow}
          onSlow={setSlow}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Latitude"
            value={latitude}
            displayValue={`${Math.abs(latitude)}°${latitude > 0 ? ' N' : ' S'}`}
            min={-85}
            max={85}
            step={1}
            onValueChange={change((v) => setLatitude(Math.abs(v) < 5 ? (v < 0 ? -5 : 5) : v), () => restart())}
          />
          <LabeledSlider label="Speed of the push" value={speed} displayValue={`${fixed(speed, 2)} m/s`} min={0.05} max={1} step={0.01} onValueChange={change(setSpeed, (v) => restart(v))} />
          <LabeledSlider
            label="Steady current, eastward"
            value={currentSpeed}
            displayValue={`${fixed(currentSpeed, 2)} m/s`}
            min={-0.3}
            max={0.3}
            step={0.01}
            onValueChange={change(setCurrentSpeed, (v) => restart(speed, heading, v))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(radius / 1000, 3)} km`} label="radius, predicted: v ÷ (2Ω sin φ)" tone="teal" />
          <DemoStat value={Number.isFinite(measuredRadius) ? `${fixed(measuredRadius / 1000, 3)} km` : '—'} label="radius, measured: half the width of the loop" />
          <DemoStat value={`${fixed(period / 3600, 2)} h`} label="time for a circle, predicted: half a day ÷ sin φ" tone="teal" />
          <DemoStat value={Number.isFinite(measuredPeriod) ? `${fixed(measuredPeriod / 3600, 2)} h` : '—'} label="time for a circle, measured" />
          <DemoStat value={`${fixed(Math.hypot(s.y[2] - current.x, s.y[3] - current.y), 6)} m/s`} label="speed relative to the water: the Coriolis force does no work" tone="emerald" className="col-span-2" />
          <DemoStat value={`${fixed(Math.abs(f) * speed * 1e6, 2)} μm/s²`} label="Coriolis acceleration" tone="rose" className="col-span-2" />
        </div>
        <DemoCallout>
          Push a puck on a perfectly slippery Earth and it does not go straight, as the ground sees it. It turns steadily to the {latitude > 0 ? 'right' : 'left'}, always at
          right angles to its own motion, and comes back to where it began after {fixed(period / 3600, 1)} hours. These are <em>inertial circles</em>. Ocean drifter buoys really draw them, usually carried
          along by a current into rows of loops: set the current to see that.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>puck and its path</Key>
          <Key colour={INK.velocity}>velocity over the ground</Key>
          <Key colour={INK.force} dashed>
            Coriolis force
          </Key>
          <Key colour={INK.exact} dashed>
            predicted circle
          </Key>
          <Key colour={INK.potential}>current</Key>
        </Legend>
        <DemoNote>
          One second is two hours. Idealised: no friction, a level surface (so the centrifugal force is already part of what “level” means), and the latitude treated as constant over the circle, which is
          poor near the equator; the slider stops at 5°. The current is one that pressure keeps in balance. Stepped with RK4 every minute.
        </DemoNote>
      </DemoControls>
    </>
  );
}
