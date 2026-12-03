'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { centreOfMassVelocity, collide1D } from '@/lib/mechanics/collisions';
import { collisionSeenFrom } from '@/lib/mechanics/frames';
import { INK, arrow, label, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, namedArrow, useSimulation } from '../Rotation/shared';
import { ObserverTable, drawTrain, heightScale } from './shared';

/**
 * Two carts collide on the floor of the carriage. The collision is worked out
 * once, in the platform's frame; momentum and kinetic energy are then counted
 * up by three observers. Between collisions the motion is uniform, so it is
 * drawn exactly from the elapsed time.
 */

const START = 1.8; // each cart's distance from the middle of the carriage, m
const CART = 0.7; // length of a cart, m
const AFTER = 1.5; // s watched after the collision
const BACK = -4;
const FRONT = 4;

export function CollisionPanel() {
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(1);
  const [u1, setU1] = useState(1.5);
  const [u2, setU2] = useState(-1);
  const [e, setE] = useState(0.5);
  const [speed, setSpeed] = useState(3);
  const [observer, setObserver] = useState(0);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const clock = useRef(0);

  const meeting = (2 * START - CART) / (u1 - u2);
  const end = meeting + AFTER;
  const { tick, advance, redraw } = useSimulation(
    (h) => {
      clock.current += h;
      if (clock.current > end + 0.8) clock.current = 0;
    },
    running,
    slow ? 0.25 : 1,
  );
  const restart = () => {
    clock.current = 0;
    redraw();
  };

  const t = Math.min(clock.current, end);
  // Velocities on the platform.
  const before = { v1: speed + u1, v2: speed + u2 };
  const after = collide1D(m1, before.v1, m2, before.v2, e);
  const hit = t >= meeting;
  const now = hit ? after : before;
  const x1 = -START + before.v1 * Math.min(t, meeting) + (hit ? after.v1 * (t - meeting) : 0);
  const x2 = START + before.v2 * Math.min(t, meeting) + (hit ? after.v2 * (t - meeting) : 0);
  const com = centreOfMassVelocity(m1, before.v1, m2, before.v2);
  const book = (frame: number) => collisionSeenFrom(m1, before.v1, m2, before.v2, e, frame);
  const books = [book(0), book(speed), book(observer)];
  const mine = books[2];
  const momentumNow = m1 * (now.v1 - observer) + m2 * (now.v2 - observer);
  const energyNow = hit ? mine.kineticAfter : mine.kineticBefore;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const shift = (speed - observer) * end;
      const scale = Math.min(heightScale(height), width / (Math.abs(shift) + 6));
      const px = drawTrain(
        ctx,
        width,
        height,
        { scale, left: shift / 2 - width / scale / 2, origin: observer * t },
        { x: speed * t, v: speed, a: 0 },
        BACK,
        FRONT,
        `Seen by an observer moving at ${fixed(observer, 2)} m/s`,
      );
      const cart = (x: number, m: number, colour: string) => {
        const tall = 0.35 + 0.16 * m;
        const [left, top] = px(x - CART / 2, tall);
        const [right, bottom] = px(x + CART / 2, 0.04);
        ctx.fillStyle = colour;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(left, top, right - left, bottom - top);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.strokeRect(left, top, right - left, bottom - top);
        label(ctx, right - left > 34 ? `${fixed(m, 1)} kg` : fixed(m, 1), (left + right) / 2, (top + bottom) / 2, INK.text, 'center');
        return [(left + right) / 2, top] as const;
      };
      const a = cart(x1, m1, INK.body);
      const b = cart(x2, m2, INK.other);
      namedArrow(ctx, a[0], a[1] - 10, (now.v1 - observer) * 14, 0, INK.velocity, '', 2.5);
      namedArrow(ctx, b[0], b[1] - 24, (now.v2 - observer) * 14, 0, INK.velocity, '', 2.5);
      label(ctx, `${fixed(now.v1 - observer, 2)} m/s`, a[0] + 12, a[1] - 24, INK.velocity, 'right');
      label(ctx, `${fixed(now.v2 - observer, 2)} m/s`, b[0] - 12, b[1] - 38, INK.velocity);
    },
    [tick, m1, m2, u1, u2, e, speed, observer],
  );

  const barsRef = useCanvas(
    (ctx, width) => {
      const cx = width / 2;
      const p1 = m1 * (now.v1 - observer);
      const p2 = m2 * (now.v2 - observer);
      const top = Math.max(1, ...[0, speed, observer].map((f) => Math.abs(m1 * (before.v1 - f)) + Math.abs(m2 * (before.v2 - f))));
      const k = (cx - 20) / top;
      label(ctx, 'momenta head to tail (kg·m/s)', 10, 12, INK.dim);
      ctx.strokeStyle = INK.axis;
      ctx.beginPath();
      ctx.moveTo(cx, 22);
      ctx.lineTo(cx, 74);
      ctx.stroke();
      arrow(ctx, cx, 32, p1 * k, 0, INK.momentum, 3);
      arrow(ctx, cx + p1 * k, 44, p2 * k, 0, INK.momentum, 3);
      arrow(ctx, cx, 62, (p1 + p2) * k, 0, INK.conserved, 4);
      label(ctx, `total ${fixed(momentumNow, 4)}`, width - 10, 12, INK.conserved, 'right');
      label(ctx, 'kinetic energy (J)', 10, 92, INK.dim);
      const kTop = Math.max(1, ...books.map((x) => x.kineticBefore));
      const bar = width - 100;
      ctx.fillStyle = INK.grid;
      ctx.fillRect(10, 102, bar, 14);
      ctx.fillStyle = INK.kinetic;
      ctx.fillRect(10, 102, (bar * energyNow) / kTop, 14);
      if (hit) {
        ctx.fillStyle = INK.heat;
        ctx.fillRect(10 + (bar * energyNow) / kTop, 102, (bar * (mine.kineticBefore - energyNow)) / kTop, 14);
      }
      label(ctx, `${fixed(energyNow, 2)} J`, width - 10, 109, INK.kinetic, 'right');
    },
    [tick, m1, m2, u1, u2, e, speed, observer],
  );

  const change = (set: (v: number) => void) => (v: number) => {
    set(v);
    restart();
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[200px] w-full"
          role="img"
          aria-label={`Two carts of ${m1} and ${m2} kilograms collide in a carriage, seen by an observer moving at ${fixed(observer, 2)} metres per second`}
        />
        <canvas
          ref={barsRef}
          className="h-[128px] w-full border-t border-white/10"
          role="img"
          aria-label={`For this observer the total momentum is ${fixed(momentumNow, 2)} kilogram metres per second and the kinetic energy ${fixed(energyNow, 2)} joules`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => advance(1 / 20)}
          onReset={() => {
            restart();
            setRunning(true);
          }}
          resetLabel="Again"
          slow={slow}
          onSlow={setSlow}
        />
        <LabeledSlider
          label="Speed of the observer"
          value={observer}
          displayValue={`${fixed(observer, 2)} m/s`}
          min={-4}
          max={8}
          step={0.05}
          onValueChange={setObserver}
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Watch from</span>
          <ActionButton onClick={() => setObserver(0)}>the platform</ActionButton>
          <ActionButton onClick={() => setObserver(speed)}>the carriage</ActionButton>
          <ActionButton onClick={() => setObserver(com)}>the centre of mass</ActionButton>
          <ActionButton onClick={() => setObserver(before.v1)}>the first cart</ActionButton>
        </div>
        <ObserverTable
          head={['platform', 'carriage', 'you']}
          rows={[
            { name: 'momentum before (kg·m/s)', cells: books.map((b) => fixed(b.momentumBefore, 4)), className: 'text-emerald-500' },
            { name: 'momentum after', cells: books.map((b) => fixed(b.momentumAfter, 4)), className: 'text-emerald-500' },
            { name: 'kinetic energy before (J)', cells: books.map((b) => fixed(b.kineticBefore, 4)), className: 'text-amber-500' },
            { name: 'kinetic energy after', cells: books.map((b) => fixed(b.kineticAfter, 4)), className: 'text-amber-500' },
            { name: 'lost to heat', cells: books.map((b) => fixed(b.kineticBefore - b.kineticAfter, 4)), className: 'text-red-500' },
          ]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the train" value={speed} displayValue={`${fixed(speed, 1)} m/s`} min={0} max={6} step={0.5} onValueChange={change(setSpeed)} />
          <LabeledSlider label="Bounciness of the collision" value={e} displayValue={`e = ${fixed(e, 2)}`} min={0} max={1} step={0.05} onValueChange={change(setE)} />
          <LabeledSlider label="First cart: mass" value={m1} displayValue={`${fixed(m1, 1)} kg`} min={0.5} max={4} step={0.5} onValueChange={change(setM1)} />
          <LabeledSlider label="Second cart: mass" value={m2} displayValue={`${fixed(m2, 1)} kg`} min={0.5} max={4} step={0.5} onValueChange={change(setM2)} />
          <LabeledSlider label="First cart: velocity along the carriage" value={u1} displayValue={`${fixed(u1, 1)} m/s`} min={0.5} max={2.5} step={0.1} onValueChange={change(setU1)} />
          <LabeledSlider label="Second cart: velocity along the carriage" value={u2} displayValue={`${fixed(u2, 1)} m/s`} min={-2.5} max={0} step={0.1} onValueChange={change(setU2)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fixed(mine.momentumAfter - mine.momentumBefore, 6)} kg·m/s`} label="change in total momentum, for you" tone="emerald" />
          <DemoStat value={`${fixed(com, 3)} m/s`} label="velocity of the centre of mass (an observer moving with it counts zero total momentum)" tone="teal" />
        </div>
        <DemoCallout>
          The totals depend on who is counting. From the platform the carts already carry the train’s motion, so both momentum and energy come out
          larger. But <em>conserved</em> means unchanged by the collision, and the momentum total is unchanged for every observer. Even the
          heat is agreed: everyone counts the same number of joules lost, because the warmth of a bumper is not a matter of viewpoint.
        </DemoCallout>
        <Legend>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.momentum}>momentum of each cart</Key>
          <Key colour={INK.conserved}>total momentum</Key>
          <Key colour={INK.kinetic}>kinetic energy</Key>
          <Key colour={INK.heat}>become heat</Key>
        </Legend>
        <DemoNote>
          Idealised: a frictionless floor, an instantaneous collision, and carts light enough beside the train that their collision does not
          change its speed. The bounciness e is the speed at which the carts separate divided by the speed at which they met.
        </DemoNote>
      </DemoControls>
    </>
  );
}
