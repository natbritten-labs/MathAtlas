'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type CartParams, centreOfMassVelocity } from '@/lib/mechanics/collisions';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clampLength, namedArrow } from '../Newton/shared';
import { drawCarts, useCartRun } from './shared';

/**
 * The two-cart collision again (the same `stepCarts` simulation), with the
 * centre of mass marked and a chart of position against time underneath.
 * "Ride with the centre of mass" redraws everything from a frame moving at
 * the centre of mass's velocity.
 */

const SPAN = 6; // seconds shown on the position–time chart

export function CentrePanel() {
  const [setup, setSetup] = useState({ m1: 3, m2: 1, u1: 1.6, u2: -0.6, e: 0.5 });
  const [ride, setRide] = useState(false);
  const { m1, m2, u1, u2, e } = setup;
  const p: CartParams = { m1, m2, e, k: 1e4 };
  const run = useCartRun(p, u1, u2, false);

  const change = (patch: Partial<typeof setup>) => {
    const next = { ...setup, ...patch };
    setSetup(next);
    run.reset(true, next.u1, next.u2);
  };

  const s = run.sim.current;
  const total = m1 + m2;
  const V = centreOfMassVelocity(m1, s.v1, m2, s.v2);
  const frame = ride ? centreOfMassVelocity(m1, u1, m2, u2) : 0;
  const w1 = s.v1 - frame;
  const w2 = s.v2 - frame;
  const V0 = centreOfMassVelocity(m1, u1, m2, u2);
  const ratio1 = s.phase === 'after' && u1 !== V0 ? (s.v1 - V0) / (u1 - V0) : NaN;
  const ratio2 = s.phase === 'after' && u2 !== V0 ? (s.v2 - V0) / (u2 - V0) : NaN;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const floor = 104;
      const cx = width / 2;
      const { c1, c2, top1, top2, ppm } = drawCarts(ctx, width, floor, s, p, frame * s.t);
      const reach = cx - 14;
      namedArrow(ctx, c1, top1 - 10, clampLength(w1 * 22, reach), 0, INK.velocity, '', 2);
      namedArrow(ctx, c2, top2 - 10, clampLength(w2 * 22, reach), 0, INK.velocity, '', 2);
      namedArrow(ctx, c1, top1 - 24, clampLength(m1 * w1 * 12, reach), 0, INK.momentum, fixed(m1 * w1, 2), 3);
      namedArrow(ctx, c2, top2 - 24, clampLength(m2 * w2 * 12, reach), 0, INK.momentum, fixed(m2 * w2, 2), 3);
      label(ctx, ride ? 'seen from a frame moving with the centre of mass' : 'seen from the track', 10, 12, INK.dim);

      // Offsets of each cart's centre from its bumper, in pixels, to turn the history into centres.
      const off1 = c1 - (cx + (s.x1 - frame * s.t) * ppm);
      const off2 = c2 - (cx + (s.x2 - frame * s.t) * ppm);
      const top = floor + 26;
      const bottom = height - 10;
      const ty = (t: number) => top + (t / SPAN) * (bottom - top);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let t = 0; t <= SPAN; t++) {
        ctx.beginPath();
        ctx.moveTo(0, ty(t));
        ctx.lineTo(width, ty(t));
        ctx.stroke();
        label(ctx, `${t} s`, 6, ty(t) - 8, INK.dim);
      }
      label(ctx, 'position along the track →, time ↓', width - 8, top + 10, INK.dim, 'right');
      const line = (x: (h: [number, number, number]) => number, colour: string, lineWidth: number) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        run.history.current.forEach((h, i) => {
          const px = x(h) - frame * h[0] * ppm;
          if (i === 0) ctx.moveTo(px, ty(h[0]));
          else ctx.lineTo(px, ty(h[0]));
        });
        ctx.stroke();
      };
      const x1 = (h: [number, number, number]) => cx + h[1] * ppm + off1;
      const x2 = (h: [number, number, number]) => cx + h[2] * ppm + off2;
      line(x1, INK.body, 2);
      line(x2, INK.other, 2);
      line((h) => (m1 * x1(h) + m2 * x2(h)) / total, INK.conserved, 2.5);

      // The centre of mass on the track.
      const cm = (m1 * c1 + m2 * c2) / total;
      ctx.fillStyle = INK.conserved;
      ctx.beginPath();
      ctx.moveTo(cm, floor - 2);
      ctx.lineTo(cm + 6, floor + 8);
      ctx.lineTo(cm - 6, floor + 8);
      ctx.closePath();
      ctx.fill();
      label(ctx, 'centre of mass', cm, floor + 17, INK.conserved, 'center');
    },
    [run.tick, setup, ride],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[380px] w-full"
          role="img"
          aria-label={`Two carts colliding, with their centre of mass marked. The centre of mass moves at ${fixed(V, 4)} metres per second throughout. Below, a chart of position against time: the carts’ lines bend at the collision and the centre of mass’s line is straight`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={run.running} onToggle={run.toggle} onStep={run.step} onReset={() => run.reset(false)} slow={run.slow} onSlow={run.setSlow} />
          <ToggleButton pressed={ride} onPressedChange={setRide}>
            Ride with the centre of mass
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Mass of cart 1" value={m1} displayValue={`${fixed(m1, 1)} kg`} min={0.5} max={5} step={0.5} onValueChange={(v) => change({ m1: v })} />
          <LabeledSlider label="Mass of cart 2" value={m2} displayValue={`${fixed(m2, 1)} kg`} min={0.5} max={5} step={0.5} onValueChange={(v) => change({ m2: v })} />
          <LabeledSlider label="Bounciness" value={e} displayValue={fixed(e, 2)} min={0} max={1} step={0.05} onValueChange={(v) => change({ e: v })} />
          <LabeledSlider label="Starting velocity of cart 1" value={u1} displayValue={`${fixed(u1, 1)} m/s`} min={0} max={3} step={0.1} onValueChange={(v) => change({ u1: v })} />
          <LabeledSlider label="Starting velocity of cart 2" value={u2} displayValue={`${fixed(u2, 1)} m/s`} min={-3} max={0} step={0.1} onValueChange={(v) => change({ u2: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(V, 9)} m/s`} label="velocity of the centre of mass, measured now" tone="emerald" />
          <DemoStat value={`${fixed(w1, 3)} / ${fixed(w2, 3)}`} label={`velocities of cart 1 / cart 2 in this view (m/s)`} tone="blue" />
          <DemoStat value={`${fixed(m1 * w1, 3)} / ${fixed(m2 * w2, 3)}`} label="momenta of cart 1 / cart 2 in this view (kg·m/s)" tone="fuchsia" />
          <DemoStat
            value={`${fixed(ratio1, 3)} / ${fixed(ratio2, 3)}`}
            label={`velocity after ÷ before, measured from the centre of mass (predicted −${fixed(e, 2)} for both)`}
            tone="teal"
          />
        </div>
        <DemoCallout>
          {ride ? (
            <>
              From here the total momentum is zero: the carts come in with equal and opposite momenta, and all the
              collision can do is turn each cart round and multiply its speed by the bounciness, {fixed(e, 2)}.{' '}
              {e === 0 ? 'With bounciness 0 they simply stop, together.' : e === 1 ? 'With bounciness 1 each leaves exactly as fast as it came.' : ''}{' '}
              Every collision on a line is this simple when it is watched from the centre of mass.
            </>
          ) : (
            <>
              The carts’ lines bend sharply where they collide. The green line, the centre of mass, does not: it carries on
              at {fixed(V0, 3)} m/s as though nothing had happened, for any masses and any bounciness. The force between
              the carts is internal, and internal forces cannot move the centre of mass.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>cart 1</Key>
          <Key colour={INK.other}>cart 2</Key>
          <Key colour={INK.conserved}>centre of mass</Key>
          <Key colour={INK.velocity}>velocity in this view</Key>
          <Key colour={INK.momentum}>momentum in this view</Key>
        </Legend>
        <DemoNote>
          The centre of mass is the average position of the two carts, weighted by mass, so it sits nearer the heavier
          one. The chart underneath plots where each cart’s centre is (across) against time (downwards): a straight line
          is a constant velocity. The collision is the same stiff-spring contact as in the first demo, with bumpers of 10
          kN/m. Idealised: no friction.
        </DemoNote>
      </DemoControls>
    </>
  );
}
