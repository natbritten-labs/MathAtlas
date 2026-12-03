'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  type Motion1D,
  advanceUniform,
  atwood,
  cartAndHangingMass,
  gFromAtwood,
  solveString,
  timeFromRest,
} from '@/lib/mechanics/newton';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, SimButtons, box, ground, namedArrow, useRedraw } from './shared';

/**
 * Two bodies joined by a string over a pulley: Atwood's machine, or a cart on
 * a table pulled by a hanging mass. The simulation applies Newton's second
 * law to each body separately with the tension as an unknown (`solveString`)
 * and times the fall through one metre; the readouts set that beside the
 * textbook formulas. The acceleration is constant, so the stepping is exact.
 */

const DROP = 1; // metres travelled before the stop

export function ConnectedBodies({ kind }: { kind: 'atwood' | 'cart' }) {
  const isAtwood = kind === 'atwood';
  // Atwood: A is the left-hand mass, B the right-hand one. Cart: A hangs, B is the cart.
  const [massA, setMassA] = useState(isAtwood ? 1.1 : 0.2);
  const [massB, setMassB] = useState(1);
  const [running, setRunning] = useState(true); // released on arrival
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();

  const sim = useRef<Motion1D>({ x: 0, v: 0, t: 0 });
  const clock = useRef(0);
  const landed = useRef(false);

  const solved = isAtwood
    ? solveString(massA, massA * G_EARTH, massB, -massB * G_EARTH)
    : solveString(massA, massA * G_EARTH, massB, 0);
  const formula = isAtwood ? atwood(massA, massB) : cartAndHangingMass(massB, massA);
  const direction = Math.sign(solved.acceleration) || 1; // +1: A descends
  const size = Math.abs(solved.acceleration);

  const advance = (dt: number) => {
    clock.current += dt * (slow ? 0.25 : 1);
    while (clock.current >= STEP) {
      clock.current -= STEP;
      if (!landed.current && size > 0) landed.current = advanceUniform(sim.current, size, STEP, DROP);
    }
    // Stop the clock on arrival, so the button offers "Play" for the next run.
    if (landed.current) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  const reset = (release: boolean) => {
    sim.current = { x: 0, v: 0, t: 0 };
    clock.current = 0;
    landed.current = false;
    setRunning(release);
    redraw();
  };

  const s = sim.current;
  const moving = !landed.current && (running || s.x > 0) && size > 0;
  const time = landed.current ? s.t : NaN;
  const measuredA = landed.current ? (2 * DROP) / (time * time) : NaN;
  // The tension read off body B's own second law, using the acceleration the timing gave.
  const measuredT = isAtwood ? massB * (G_EARTH + direction * measuredA) : massB * measuredA;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const ppm = Math.min(108, (width - 150) / 1.5);
      const k = 46 / (Math.max(massA, massB) * G_EARTH); // pixels per newton
      const tension = solved.tension * k;
      const d = direction * s.x * ppm;
      const speed = direction * s.v * 22;
      const acc = landed.current ? 0 : solved.acceleration * 9;

      const hanging = (cx: number, top: number, mass: number, sign: number, name: string, side: number) => {
        // sign = +1 if this body moves down when A descends; side = ±1 puts the captions to the right or left.
        const align: CanvasTextAlign = side < 0 ? 'right' : 'left';
        const w = 30 + 14 * Math.cbrt(mass);
        const h = 26 + 8 * Math.cbrt(mass);
        box(ctx, cx - w / 2, top, w, h, INK.body, INK.bodySoft, `${fixed(mass, 2)} kg`);
        const weight = mass * G_EARTH * k;
        arrow(ctx, cx, top + h / 2, 0, weight, INK.force, 2);
        label(ctx, `weight ${fixed(mass * G_EARTH, 2)} N`, cx + side * 8, top + h / 2 + weight + 2, INK.force, align);
        arrow(ctx, cx, top, 0, -tension, INK.force, 2);
        label(ctx, name, cx + side * 8, top - tension + 4, INK.force, align);
        if (!landed.current) arrow(ctx, cx - w / 2 - 12, top + h / 2, 0, weight - tension, INK.force, 4.5);
        arrow(ctx, cx + w / 2 + 12, top + h / 2, 0, sign * speed, INK.velocity, 2);
        arrow(ctx, cx + w / 2 + 24, top + h / 2, 0, sign * acc, INK.acceleration, 2);
      };

      if (isAtwood) {
        const cx = width / 2;
        const r = 26;
        const py = 36;
        const floor = height - 26;
        ground(ctx, cx - 150, cx + 150, floor);
        const startTop = floor - 1.25 * ppm - 40;
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - r, startTop + d);
        ctx.lineTo(cx - r, py);
        ctx.arc(cx, py, r, Math.PI, 0);
        ctx.lineTo(cx + r, startTop - d);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, py);
        ctx.lineTo(cx, 6);
        ctx.stroke();
        disc(ctx, cx, py, r - 3, INK.panel);
        disc(ctx, cx, py, 3, INK.text);
        // A spoke, so the turning of the pulley is visible.
        const turn = -d / r;
        ctx.beginPath();
        ctx.moveTo(cx, py);
        ctx.lineTo(cx + (r - 5) * Math.cos(turn), py + (r - 5) * Math.sin(turn));
        ctx.stroke();
        hanging(cx - r, startTop + d, massA, 1, `tension ${fixed(solved.tension, 2)} N`, -1);
        hanging(cx + r, startTop - d, massB, -1, 'same tension', 1);
        // A one-metre rule beside the masses.
        const rx = Math.max(16, cx - 160);
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(rx, startTop);
        ctx.lineTo(rx, startTop + DROP * ppm);
        for (const y of [startTop, startTop + DROP * ppm]) {
          ctx.moveTo(rx - 5, y);
          ctx.lineTo(rx + 5, y);
        }
        ctx.stroke();
        label(ctx, `${DROP} m`, rx, startTop + (DROP * ppm) / 2, INK.accent, 'center');
      } else {
        const table = 120;
        const pulleyX = width - 70;
        const r = 16;
        ground(ctx, 10, pulleyX - 6, table);
        ctx.strokeStyle = INK.axis;
        ctx.beginPath();
        ctx.moveTo(pulleyX - 6, table);
        ctx.lineTo(pulleyX - 6, height - 20);
        ctx.stroke();
        const cw = 40 + 14 * Math.cbrt(massB);
        const ch = 30;
        const cartX = pulleyX - 30 - DROP * ppm - cw + s.x * ppm;
        const cartTop = table - ch - 8;
        const stringY = table - r * 2;
        const hangTop = table + 34 + s.x * ppm;
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cartX + cw, stringY);
        ctx.lineTo(pulleyX, stringY);
        ctx.arc(pulleyX, table - r, r, -Math.PI / 2, 0);
        ctx.lineTo(pulleyX + r, hangTop);
        ctx.stroke();
        disc(ctx, pulleyX, table - r, r - 3, INK.panel);
        disc(ctx, pulleyX, table - r, 2.5, INK.text);
        // The cart: a box on two wheels.
        box(ctx, cartX, cartTop, cw, ch, INK.other, 'rgba(163, 230, 53, 0.2)', `${fixed(massB, 2)} kg`);
        disc(ctx, cartX + 9, table - 5, 5, INK.other);
        disc(ctx, cartX + cw - 9, table - 5, 5, INK.other);
        const mid = cartX + cw / 2;
        namedArrow(ctx, cartX + cw, stringY, tension, 0, INK.force, `tension ${fixed(solved.tension, 2)} N`, 2);
        arrow(ctx, mid, cartTop + ch / 2, 0, massB * G_EARTH * k, INK.forceSoft, 2);
        arrow(ctx, mid, cartTop + ch / 2, 0, -massB * G_EARTH * k, INK.forceSoft, 2);
        if (!landed.current) arrow(ctx, mid, cartTop - 12, tension, 0, INK.force, 4.5);
        arrow(ctx, mid, cartTop - 26, s.v * 22, 0, INK.velocity, 2);
        arrow(ctx, mid, cartTop - 38, acc, 0, INK.acceleration, 2);
        hanging(pulleyX + r, hangTop, massA, 1, 'same tension', -1);
        // A one-metre rule on the table.
        const x0 = pulleyX - 30 - DROP * ppm;
        ctx.strokeStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(x0, table + 16);
        ctx.lineTo(x0 + DROP * ppm, table + 16);
        for (const x of [x0, x0 + DROP * ppm]) {
          ctx.moveTo(x, table + 11);
          ctx.lineTo(x, table + 21);
        }
        ctx.stroke();
        label(ctx, `${DROP} m`, x0 + (DROP * ppm) / 2, table + 28, INK.accent, 'center');
      }
      label(ctx, `t = ${fixed(s.t, 3)} s`, 12, 14, INK.text, 'left');
    },
    [tick, massA, massB, kind],
  );

  const nameA = isAtwood ? 'Left-hand mass' : 'Hanging mass';
  const nameB = isAtwood ? 'Right-hand mass' : 'Mass of the cart';
  const weightA = massA * G_EARTH;
  const weightB = massB * G_EARTH;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[380px] w-full"
          role="img"
          aria-label={
            isAtwood
              ? `An Atwood machine: masses of ${fixed(massA, 2)} and ${fixed(massB, 2)} kilograms hang from a string over a pulley, accelerating at ${fixed(size, 3)} metres per second squared with a tension of ${fixed(solved.tension, 2)} newtons`
              : `A ${fixed(massB, 2)} kilogram cart on a table pulled by a string over a pulley from a hanging mass of ${fixed(massA, 2)} kilograms; the tension is ${fixed(solved.tension, 2)} newtons, less than the hanging weight of ${fixed(weightA, 2)} newtons`
          }
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (landed.current) reset(true);
            else setRunning((r) => !r);
          }}
          onStep={() => advance(1 / 30)}
          onReset={() => reset(false)}
          slow={slow}
          onSlow={setSlow}
          resetLabel="Back to the start"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label={nameA}
            value={massA}
            displayValue={`${fixed(massA, 2)} kg`}
            min={isAtwood ? 0.5 : 0.05}
            max={isAtwood ? 3 : 2}
            step={0.05}
            onValueChange={(value) => {
              setMassA(value);
              reset(false);
            }}
          />
          <LabeledSlider
            label={nameB}
            value={massB}
            displayValue={`${fixed(massB, 2)} kg`}
            min={0.5}
            max={3}
            step={0.05}
            onValueChange={(value) => {
              setMassB(value);
              reset(false);
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`${fixed(Math.abs(formula.acceleration), 4)} m/s²`}
            label={isAtwood ? 'predicted acceleration, g (m_1 − m_2)/(m_1 + m_2)' : 'predicted acceleration, m g/(M + m)'}
            tone="teal"
          />
          <DemoStat
            value={Number.isFinite(measuredA) ? `${fixed(measuredA, 4)} m/s²` : '—'}
            label={`measured: 2 × ${DROP} m ÷ t², from the timed run`}
            tone="orange"
          />
          <DemoStat
            value={`${fixed(formula.tension, 4)} N`}
            label={isAtwood ? 'predicted tension, 2 m_1 m_2 g/(m_1 + m_2)' : 'predicted tension, M m g/(M + m)'}
            tone="teal"
          />
          <DemoStat
            value={Number.isFinite(measuredA) ? `${fixed(measuredT, 4)} N` : '—'}
            label={isAtwood ? 'measured: right-hand mass × (g ± measured a)' : 'measured: cart mass × measured a'}
            tone="orange"
          />
          <DemoStat value={`${fixed(weightA, 3)} N`} label={isAtwood ? 'weight of the left-hand mass' : 'weight of the hanging mass'} tone="rose" />
          <DemoStat
            value={isAtwood ? `${fixed(weightB, 3)} N` : `${fixed(weightA - solved.tension, 3)} N`}
            label={isAtwood ? 'weight of the right-hand mass' : 'hanging weight − tension: the net force on it'}
            tone="rose"
          />
          <DemoStat
            value={Number.isFinite(time) ? `${fixed(time, 4)} s` : `${fixed(s.t, 2)} s`}
            label={`time to travel ${DROP} m (formula: ${size > 0 ? fixed(timeFromRest(DROP, size), 4) : '∞'} s)`}
            tone="orange"
          />
          {isAtwood ? (
            <DemoStat
              value={Number.isFinite(time) && massA !== massB ? `${fixed(gFromAtwood(massA, massB, DROP, time) * direction, 4)} m/s²` : '—'}
              label="g, worked out from the masses and the timing alone"
              tone="emerald"
            />
          ) : (
            <DemoStat value={`${fixed(s.v, 3)} m/s`} label="speed of cart and hanging mass" tone="blue" />
          )}
        </div>

        <DemoCallout>
          {isAtwood ? (
            massA === massB ? (
              <>
                Balanced: equal masses, no acceleration, and the tension equals each weight, {fixed(weightA, 2)} N. Make one
                side a little heavier.
              </>
            ) : (
              <>
                The string pulls up on both masses with the same {fixed(solved.tension, 2)} N, a value strictly between the two
                weights ({fixed(Math.min(weightA, weightB), 2)} N and {fixed(Math.max(weightA, weightB), 2)} N). So the heavier one
                has a net force downwards and the lighter one the same net force per kilogram upwards.{' '}
                {size < 1
                  ? `The fall takes ${fixed(timeFromRest(DROP, size), 2)} s instead of the ${fixed(timeFromRest(DROP, G_EARTH), 2)} s of a free fall: slow enough to time with a pendulum clock, which was the point of the machine.`
                  : 'Bring the masses closer together and the fall slows down until it is easy to time.'}
              </>
            )
          ) : (
            <>
              The hanging mass weighs {fixed(weightA, 2)} N, but the string pulls the cart with only {fixed(solved.tension, 2)} N.
              If the tension equalled the weight, the hanging mass would have no net force on it and could not be speeding
              up. The difference, {fixed(weightA - solved.tension, 2)} N, is what accelerates the hanging mass itself.
              {moving ? '' : ' Hold the cart still and the tension would rise to the full weight.'}
            </>
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.force}>weight and tension (net force thick)</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
        </Legend>
        <DemoNote>
          Forces in newtons; g = 9.80665 m/s². Idealised: the string has no mass and does not stretch, the pulley has no
          mass and turns without friction{isAtwood ? '' : ', and the cart rolls without friction'}. That is what makes the
          tension the same all along the string. A real pulley has to be set spinning too, which lowers the
          acceleration a little.
        </DemoNote>
      </DemoControls>
    </>
  );
}
