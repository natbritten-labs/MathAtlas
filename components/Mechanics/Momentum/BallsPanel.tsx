'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type ThrowCart, rocketDeltaV, throwBall } from '@/lib/mechanics/collisions';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, box, clampLength, ground, namedArrow, useRedraw } from '../Newton/shared';
import { LIGHT_MOMENTUM } from './shared';

/**
 * A person on a frictionless cart throws balls backwards. Each throw is one
 * application of momentum conservation (`throwBall`); between throws
 * everything moves at constant velocity, so the motion is exact.
 */

const BALLS = 12;
const BASE = 80; // cart plus thrower, kg
const DARK_MOMENTUM = '#c026d3';

interface Scene {
  cart: ThrowCart;
  /** Position of the cart and of each thrown ball, m. */
  x: number;
  balls: number[];
  /** Gain in speed from each throw, m/s, and the mass just before it, kg. */
  gains: { gain: number; mass: number }[];
}

const fresh = (ballMass: number): Scene => ({ cart: { mass: BASE + BALLS * ballMass, v: 0, thrown: [] }, x: 0, balls: [], gains: [] });

export function BallsPanel() {
  const [ballMass, setBallMass] = useState(5);
  const [speed, setSpeed] = useState(8);
  const [tick, redraw] = useRedraw();
  const scene = useRef<Scene>(fresh(5));

  useAnimationLoop((dt) => {
    const s = scene.current;
    if (s.cart.thrown.length === 0) return;
    s.x += s.cart.v * dt;
    s.cart.thrown.forEach((b, i) => (s.balls[i] += b.v * dt));
    redraw();
  }, true);

  const reset = (m = ballMass) => {
    scene.current = fresh(m);
    redraw();
  };
  const throwOne = () => {
    const s = scene.current;
    if (s.cart.thrown.length >= BALLS) return;
    const mass = s.cart.mass;
    s.gains.push({ gain: throwBall(s.cart, ballMass, speed), mass });
    s.balls.push(s.x - 0.5);
    redraw();
  };

  const s = scene.current;
  const { cart } = s;
  const thrown = cart.thrown.length;
  const left = BALLS - thrown;
  const cartMomentum = cart.mass * cart.v;
  const ballMomentum = cart.thrown.reduce((sum, b) => sum + b.m * b.v, 0);
  const startMass = BASE + BALLS * ballMass;
  const continuous = rocketDeltaV(speed, startMass, cart.mass);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const ppm = width / 12;
      const camera = s.x; // the view follows the cart
      const cartPx = width * 0.66;
      const floor = 112;
      ground(ctx, 0, width, floor, camera * ppm);
      // Cart, thrower and the balls still on board.
      box(ctx, cartPx - 44, floor - 26, 88, 18, INK.body, INK.bodySoft);
      disc(ctx, cartPx - 28, floor - 5, 5, INK.body);
      disc(ctx, cartPx + 28, floor - 5, 5, INK.body);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cartPx - 20, floor - 26);
      ctx.lineTo(cartPx - 20, floor - 62);
      ctx.lineTo(cartPx - 40, floor - 52);
      ctx.stroke();
      disc(ctx, cartPx - 20, floor - 70, 8, INK.text);
      const r = 3 + ballMass * 0.45;
      for (let i = 0; i < left; i++) disc(ctx, cartPx + 2 + (i % 6) * 7, floor - 30 - r - Math.floor(i / 6) * (2 * r + 1), r, INK.other);
      namedArrow(ctx, cartPx + 6, floor - 88, clampLength(cart.v * 14, width * 0.3), 0, INK.velocity, `${fixed(cart.v, 2)} m/s`, 2.5);
      cart.thrown.forEach((b, i) => {
        const px = cartPx + (s.balls[i] - camera) * ppm;
        if (px < -20) return;
        disc(ctx, px, floor - 52, r, INK.other);
        arrow(ctx, px, floor - 52 - r - 6, clampLength(b.v * 5, 80), 0, INK.velocity, 2);
      });
      label(ctx, thrown === 0 ? 'at rest: total momentum zero' : `${thrown} thrown, ${left} left on the cart`, 10, 13, INK.dim);

      // Momentum: the cart's to the right, the balls' stacked to the left.
      const cx = width / 2;
      const scale = (cx - 16) / (BALLS * ballMass * speed * 0.72);
      label(ctx, 'momentum (kg·m/s)', 10, floor + 26, INK.dim);
      const y = floor + 38;
      ctx.fillStyle = INK.momentum;
      ctx.fillRect(cx, y, clampLength(cartMomentum * scale, cx - 8), 16);
      let x = cx;
      cart.thrown.forEach((b, i) => {
        const w = -b.m * b.v * scale;
        ctx.fillStyle = i % 2 === 0 ? LIGHT_MOMENTUM : DARK_MOMENTUM;
        ctx.fillRect(Math.max(4, x - w), y, Math.min(w, x - 4), 16);
        x -= w;
      });
      ctx.fillStyle = INK.conserved;
      ctx.fillRect(cx - 1.5 + (cartMomentum + ballMomentum) * scale, y - 5, 3, 26);
      label(ctx, `cart ${fixed(cartMomentum, 1)}`, cx + 8, y + 30, INK.momentum);
      label(ctx, `balls ${fixed(ballMomentum, 1)}`, cx - 8, y + 30, LIGHT_MOMENTUM, 'right');

      // The gain in speed from each throw.
      const top = y + 50;
      const base = height - 20;
      const biggest = (ballMass * speed) / (BASE + ballMass);
      const slot = (width - 60) / BALLS;
      label(ctx, 'gain in speed from each throw (m/s)', 10, top, INK.dim);
      for (let i = 0; i < BALLS; i++) {
        const bx = 40 + i * slot;
        const predicted = (ballMass * speed) / (startMass - i * ballMass);
        const py = base - (predicted / biggest) * (base - top - 14);
        if (i < thrown) {
          const h = (s.gains[i].gain / biggest) * (base - top - 14);
          ctx.fillStyle = INK.velocity;
          ctx.fillRect(bx + 2, base - h, slot - 4, h);
        }
        ctx.strokeStyle = INK.exact;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx, py);
        ctx.lineTo(bx + slot, py);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `${i + 1}`, bx + slot / 2, base + 10, INK.dim, 'center');
      }
      if (thrown > 0) label(ctx, fixed(s.gains[thrown - 1].gain, 3), 40 + (thrown - 0.5) * slot, base - (s.gains[thrown - 1].gain / biggest) * (base - top - 14) - 9, INK.velocity, 'center');
    },
    [tick, ballMass, speed],
  );

  const last = s.gains[thrown - 1];
  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[330px] w-full"
          role="img"
          aria-label={`A person on a cart has thrown ${thrown} of ${BALLS} balls backwards and is moving forwards at ${fixed(cart.v, 3)} metres per second. Cart momentum ${fixed(cartMomentum, 2)}, balls ${fixed(ballMomentum, 2)}, total ${fixed(cartMomentum + ballMomentum, 6)} kilogram metres per second`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={throwOne} disabled={left === 0}>
            Throw a ball
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Mass of each ball" value={ballMass} displayValue={`${ballMass} kg`} min={1} max={10} step={1} onValueChange={(v) => { setBallMass(v); reset(v); }} />
          <LabeledSlider label="Throw speed, relative to the cart" value={speed} displayValue={`${speed} m/s`} min={2} max={12} step={1} onValueChange={(v) => { setSpeed(v); reset(); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(cart.v, 4)} m/s`} label={`speed of the cart (a steady stream of the same mass would give ${fixed(continuous, 4)})`} tone="blue" />
          <DemoStat value={`${cart.mass} kg`} label={`cart, thrower and ${left} balls (started at ${startMass} kg)`} />
          <DemoStat value={`${fixed(cartMomentum, 3)} / ${fixed(ballMomentum, 3)}`} label="momentum of the cart / of all the thrown balls (kg·m/s)" tone="fuchsia" />
          <DemoStat value={`${fixed(cartMomentum + ballMomentum, 9)}`} label="total momentum (kg·m/s)" tone="emerald" />
        </div>
        <DemoCallout>
          {last ? (
            <>
              Throw {thrown}: the {ballMass} kg ball leaves {speed} m/s slower than the cart. For the total momentum to stay
              the same, the cart must gain the ball’s mass × the throw speed ÷ the mass on board before the throw:{' '}
              {ballMass} × {speed} ÷ {last.mass} = {fixed(last.gain, 3)} m/s.{thrown > 1 ? 'Each throw gives a slightly bigger kick than the one before, because the cart is lighter. ' : ''}
              There is nothing here for the cart to push against except the ball itself.
            </>
          ) : (
            <>Nothing is moving and the total momentum is zero. Throw a ball backwards: the only way the total can stay zero is for the cart to move forwards.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>momentum of the cart</Key>
          <Key colour={LIGHT_MOMENTUM}>momentum of each thrown ball</Key>
          <Key colour={INK.conserved}>total</Key>
          <Key colour={INK.velocity}>velocities; gain in speed</Key>
          <Key colour={INK.exact} dashed>
            predicted gain, ball’s mass × throw speed ÷ mass before the throw
          </Key>
        </Legend>
        <DemoNote>
          The cart and thrower have a mass of {BASE} kg and start with {BALLS} balls. The view follows the cart, so the
          ground slides backwards. Idealised: a frictionless track, no air, and every throw at exactly the same speed
          relative to the cart as it moves afterwards.
        </DemoNote>
      </DemoControls>
    </>
  );
}
