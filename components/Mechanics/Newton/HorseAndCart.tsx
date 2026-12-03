'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Motion1D, horseAndCart, stepHorseAndCart } from '@/lib/mechanics/newton';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, SimButtons, box, clampLength, ground, roundedRect, useRedraw } from './shared';

/**
 * A horse pulling a cart, with all four horizontal forces drawn. The horse's
 * pull on the cart and the cart's pull on the horse are a third-law pair and
 * are always equal; what decides the motion is the forces on each body
 * separately. Advanced by `stepHorseAndCart`, exact for a constant drive.
 */

type Grouping = 'pairs' | 'bodies';
const GROUPINGS: { value: Grouping; label: string }[] = [
  { value: 'pairs', label: 'Circle the third-law pairs' },
  { value: 'bodies', label: 'Circle the forces on each body' },
];

const HORSE_MASS = 500;
const ROLLING = 0.1; // illustrative: a loaded cart on a soft track
const SCALE = 0.085; // pixels per newton

export function HorseAndCart() {
  const [drive, setDrive] = useState(600);
  const [cartMass, setCartMass] = useState(300);
  const [grouping, setGrouping] = useState<Grouping>('pairs');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();

  const sim = useRef<Motion1D>({ x: 0, v: 0, t: 0 });
  const clock = useRef(0);
  const system = { horseMass: HORSE_MASS, cartMass, drive, rolling: ROLLING };

  const advance = (dt: number) => {
    clock.current += dt;
    while (clock.current >= STEP) {
      clock.current -= STEP;
      stepHorseAndCart(system, sim.current, STEP);
    }
    redraw();
  };
  useAnimationLoop(advance, running);

  const s = sim.current;
  const f = horseAndCart(system, s.v);
  const resistance = ROLLING * cartMass * G_EARTH;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const floor = height - 96;
      ground(ctx, 0, width, floor, s.x * 40);
      const cx = width / 2;
      const narrow = width < 480;
      const horseX = cx + (narrow ? 62 : 90);
      const cartX = cx - (narrow ? 78 : 110);
      const harnessY = floor - 46;

      // The cart: a box on two wheels.
      const cw = narrow ? 76 : 92;
      box(ctx, cartX - cw / 2, floor - 66, cw, 44, INK.other, 'rgba(163, 230, 53, 0.18)', `cart ${cartMass} kg`);
      const spin = (s.x * 40) / 12;
      for (const wx of [cartX - cw / 2 + 16, cartX + cw / 2 - 16]) {
        ctx.strokeStyle = INK.other;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wx, floor - 12, 12, 0, 2 * Math.PI);
        ctx.moveTo(wx, floor - 12);
        ctx.lineTo(wx + 12 * Math.cos(spin), floor - 12 + 12 * Math.sin(spin));
        ctx.stroke();
      }
      // The horse: a body, a neck and head, four legs.
      ctx.save();
      ctx.strokeStyle = INK.body;
      ctx.fillStyle = INK.bodySoft;
      ctx.lineWidth = 2;
      roundedRect(ctx, horseX - 34, floor - 64, 68, 30, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(horseX + 26, floor - 60);
      ctx.lineTo(horseX + 44, floor - 86);
      ctx.lineTo(horseX + 58, floor - 78);
      const stride = Math.sin(s.x * 2.4) * 7;
      for (const [lx, phase] of [[-26, 1], [-18, -1], [18, -1], [26, 1]]) {
        ctx.moveTo(horseX + lx, floor - 34);
        ctx.lineTo(horseX + lx + stride * phase, floor);
      }
      ctx.stroke();
      ctx.restore();
      label(ctx, `horse ${HORSE_MASS} kg`, horseX, floor - 49, INK.text, 'center');
      // The harness.
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cartX + cw / 2, harnessY);
      ctx.lineTo(horseX - 34, harnessY);
      ctx.stroke();

      const limit = narrow ? 70 : 120;
      const T = clampLength(f.horseOnCart * SCALE, limit);
      const D = clampLength(f.groundOnHorse * SCALE, limit);
      const R = clampLength(f.groundOnCart * SCALE, limit);
      const mid = (cartX + cw / 2 + horseX - 34) / 2;
      // The pair in the harness: equal and opposite, on different bodies.
      arrow(ctx, cartX + cw / 2, harnessY - 6, T, 0, INK.force, 3);
      arrow(ctx, horseX - 34, harnessY + 6, -T, 0, INK.force, 3);
      // The ground on the horse (forwards) and on the cart (backwards).
      arrow(ctx, horseX, floor - 3, D, 0, INK.force, 3);
      arrow(ctx, cartX, floor - 3, R, 0, INK.force, 3);
      // Net force on each, thick, above it.
      arrow(ctx, horseX, floor - 104, clampLength((f.groundOnHorse + f.cartOnHorse) * SCALE, limit), 0, INK.force, 5);
      arrow(ctx, cartX, floor - 84, clampLength((f.horseOnCart + f.groundOnCart) * SCALE, limit), 0, INK.force, 5);
      label(ctx, 'net on horse', horseX, floor - 118, INK.force, 'center');
      label(ctx, 'net on cart', cartX, floor - 98, INK.force, 'center');
      arrow(ctx, cx, 16, clampLength(s.v * 16, limit), 0, INK.velocity, 2);
      label(ctx, `velocity ${fixed(s.v, 2)} m/s`, cx, 30, INK.velocity, 'center');

      const ring = (x: number, y: number, rx: number, ry: number, colour: string) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      };
      if (grouping === 'pairs') {
        // The partners of the two ground forces act on the ground: draw them below it.
        arrow(ctx, horseX, floor + 16, -D, 0, INK.forceSoft, 3);
        arrow(ctx, cartX, floor + 16, -R, 0, INK.forceSoft, 3);
        ring(mid, harnessY, Math.min(Math.abs(T), (horseX - cartX) / 2) + 26, 17, INK.conserved);
        ring(horseX, floor + 6, Math.abs(D) + 22, 20, INK.conserved);
        ring(cartX, floor + 6, Math.abs(R) + 22, 20, INK.conserved);
        label(ctx, 'horse on ground', horseX, floor + 36, INK.dim, 'center');
        label(ctx, 'cart on ground', cartX, floor + 36, INK.dim, 'center');
        label(ctx, 'each ring: one interaction, two bodies, equal and opposite forces', 10, height - 34, INK.conserved);
        label(ctx, 'the two forces in a ring never appear on the same free-body diagram', 10, height - 16, INK.dim);
      } else {
        ring(horseX - 4, floor - 26, narrow ? 76 : 100, 52, INK.accent);
        ring(cartX + 4, floor - 26, narrow ? 76 : 100, 52, INK.other);
        label(ctx, 'each ring: one body and the two horizontal forces on it', 10, height - 34, INK.accent);
        label(ctx, 'only these add up; the thick arrow above each body is their sum', 10, height - 16, INK.dim);
      }
      disc(ctx, cartX + cw / 2, harnessY, 2.5, INK.text);
      disc(ctx, horseX - 34, harnessY, 2.5, INK.text);
    },
    [tick, drive, cartMass, grouping],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`A horse pulling a cart. The horse pulls the cart forwards with ${fixed(f.horseOnCart, 0)} newtons and the cart pulls the horse back with the same ${fixed(f.horseOnCart, 0)} newtons; the ground pushes the horse forwards with ${fixed(f.groundOnHorse, 0)} newtons and drags on the cart with ${fixed(Math.abs(f.groundOnCart), 0)} newtons`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => advance(1 / 30)}
            onReset={() => {
              sim.current = { x: 0, v: 0, t: 0 };
              redraw();
            }}
            resetLabel="Stop and start again"
          />
        </div>
        <OptionGroup options={GROUPINGS} value={grouping} onValueChange={setGrouping} aria-label="How to group the forces" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="How hard the horse pushes back on the ground"
            value={drive}
            displayValue={`${drive} N`}
            min={0}
            max={1500}
            step={10}
            onValueChange={setDrive}
          />
          <LabeledSlider label="Mass of the cart" value={cartMass} displayValue={`${cartMass} kg`} min={100} max={600} step={20} onValueChange={setCartMass} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(f.horseOnCart, 1)} N`} label="horse on cart (forwards)" tone="rose" />
          <DemoStat value={`${fixed(f.cartOnHorse, 1)} N`} label="cart on horse (backwards)" tone="rose" />
          <DemoStat value={`${fixed(f.groundOnHorse, 1)} N`} label="ground on horse (friction, forwards)" tone="rose" />
          <DemoStat value={`${fixed(f.groundOnCart, 1)} N`} label="ground on cart (rolling resistance)" tone="rose" />
          <DemoStat value={`${fixed(f.horseOnCart + f.groundOnCart, 1)} N`} label="net force on the cart" tone="rose" />
          <DemoStat value={`${fixed(f.groundOnHorse + f.cartOnHorse, 1)} N`} label="net force on the horse" tone="rose" />
          <DemoStat value={`${fixed(f.acceleration, 3)} m/s²`} label="acceleration of both" tone="violet" />
          <DemoStat value={`${fixed(s.v, 2)} m/s`} label="velocity" tone="blue" />
        </div>
        <DemoCallout>
          The horse pulls the cart with {fixed(f.horseOnCart, 0)} N and the cart pulls the horse back with {fixed(f.horseOnCart, 0)}{' '}
          N: equal, as they always are.{' '}
          {f.moving && f.acceleration > 0 ? (
            <>
              The cart speeds up because that pull is larger than the ground’s drag on <em>the cart</em>,{' '}
              {fixed(Math.abs(f.groundOnCart), 0)} N. The horse speeds up because the ground’s push on <em>the horse</em>,{' '}
              {fixed(f.groundOnHorse, 0)} N, is larger than the cart’s pull back. Who pulls harder was never the question.
            </>
          ) : f.moving && f.acceleration < 0 ? (
            <>
              They are slowing: the ground’s drag on the cart, {fixed(Math.abs(f.groundOnCart), 0)} N, is now larger than the
              ground’s push on the horse, {fixed(f.groundOnHorse, 0)} N.
            </>
          ) : f.moving ? (
            <>The forces on each body balance, so both carry on at a steady {fixed(s.v, 2)} m/s.</>
          ) : (
            <>
              Nothing moves: the horse is not pushing the ground hard enough to overcome the cart’s resistance, which
              can be as much as {fixed(resistance, 0)} N. The forces on each body cancel.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.force}>forces on the horse and on the cart (net force thick)</Key>
          <Key colour={INK.forceSoft}>their partners, acting on the ground</Key>
          <Key colour={INK.conserved} dashed>
            a third-law pair
          </Key>
        </Legend>
        <DemoNote>
          Horizontal forces only, in newtons; weights and the ground’s upward push cancel and are left out. Idealised: a
          rigid harness, rolling resistance equal to {ROLLING} of the cart’s weight (an illustrative figure), no air
          resistance, and a horse that can push as hard at a gallop as at a walk.
        </DemoNote>
      </DemoControls>
    </>
  );
}
