'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Cradle, cradleEnergy, makeCradle, stepCradle } from '@/lib/mechanics/collisions';
import { INK, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, namedArrow, useRedraw } from '../Newton/shared';
import { SLOW, clamp } from './shared';

/**
 * Newton's cradle: five identical steel balls on strings. Each ball is a
 * pendulum stepped with velocity Verlet (`stepCradle`); elastic collisions
 * between identical balls exchange their velocities.
 */

const COUNT = 5;
const LENGTH = 0.25; // string, m
const RADIUS = 0.0214; // ball, m
const BALL_MASS = 0.1; // kg
const STEP = 1 / 960;
const DEG = Math.PI / 180;

const PULLED = [1, 2, 3, 4].map((n) => ({ value: n, label: `${n}` }));

export function CradlePanel() {
  const [pulled, setPulled] = useState(2);
  const [angle, setAngle] = useState(30);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();
  const sim = useRef<Cradle>(makeCradle(COUNT, 2, 30 * DEG, LENGTH));
  const clock = useRef(0);
  const drag = useRef<number | null>(null);
  const geometry = useRef({ scale: 600, cx: 200 });

  const advance = (dt: number) => {
    clock.current += dt * (slow ? SLOW : 1);
    while (clock.current >= STEP) {
      clock.current -= STEP;
      stepCradle(sim.current, STEP);
    }
    redraw();
  };
  useAnimationLoop(advance, running);

  const restart = (n = pulled, a = angle, play = true) => {
    sim.current = makeCradle(COUNT, n, a * DEG, LENGTH);
    clock.current = 0;
    setRunning(play);
    redraw();
  };

  const c = sim.current;
  const energy = cradleEnergy(c);
  const speeds = c.omega.map((w) => LENGTH * w);
  const momentum = BALL_MASS * c.omega.reduce((sum, w, i) => sum + LENGTH * w * Math.cos(c.theta[i]), 0);
  const moving = speeds.filter((v) => Math.abs(v) > 1e-9).length;
  const arrival = Math.sqrt(2 * G_EARTH * LENGTH * (1 - Math.cos(angle * DEG)));
  const PIVOT_Y = 26;

  const canvasRef = useCanvas(
    (ctx, width) => {
      const scale = Math.min(700, width / 0.62);
      const cx = width / 2;
      geometry.current = { scale, cx };
      const r = RADIUS * scale;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 3.5 * 2 * r, PIVOT_Y);
      ctx.lineTo(cx + 3.5 * 2 * r, PIVOT_Y);
      ctx.stroke();
      for (let i = 0; i < COUNT; i++) {
        const px = cx + (i - (COUNT - 1) / 2) * 2 * r;
        const bx = px + LENGTH * scale * Math.sin(c.theta[i]);
        const by = PIVOT_Y + LENGTH * scale * Math.cos(c.theta[i]);
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, PIVOT_Y);
        ctx.lineTo(bx, by);
        ctx.stroke();
        disc(ctx, bx, by, r, Math.abs(speeds[i]) > 1e-9 || c.theta[i] !== 0 ? INK.body : 'rgba(251, 146, 60, 0.55)');
        disc(ctx, bx - r * 0.3, by - r * 0.3, r * 0.25, 'rgba(255, 255, 255, 0.45)');
        const p = BALL_MASS * speeds[i] * Math.cos(c.theta[i]);
        if (Math.abs(p) > 1e-6) namedArrow(ctx, bx, by - r - 9, clamp(p * 260, -90, 90), 0, INK.momentum, '', 2.5);
      }
      label(ctx, 'drag a ball out to the left and let go', 10, 12, INK.dim);
    },
    [tick],
  );

  const pull = {
    onPointerDown: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const [px, py] = pointerPos(ev);
      const { scale, cx } = geometry.current;
      const r = RADIUS * scale;
      let best = -1;
      let bestDistance = 3 * r;
      for (let i = 0; i < COUNT - 1; i++) {
        const bx = cx + (i - (COUNT - 1) / 2) * 2 * r + LENGTH * scale * Math.sin(c.theta[i]);
        const by = PIVOT_Y + LENGTH * scale * Math.cos(c.theta[i]);
        const d = Math.hypot(px - bx, py - by);
        if (d < bestDistance) {
          best = i;
          bestDistance = d;
        }
      }
      if (best < 0) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      drag.current = best;
      setPulled(best + 1);
      restart(best + 1, 0, false);
    },
    onPointerMove: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const i = drag.current;
      if (i === null) return;
      const [px, py] = pointerPos(ev);
      const { scale, cx } = geometry.current;
      const pivot = cx + (i - (COUNT - 1) / 2) * 2 * RADIUS * scale;
      const a = Math.round(clamp(-Math.atan2(px - pivot, Math.max(1, py - PIVOT_Y)) / DEG, 0, 60));
      setAngle(Math.max(5, a));
      restart(i + 1, a, false);
    },
    onPointerUp: () => {
      if (drag.current === null) return;
      drag.current = null;
      // A tap without a pull lets the chosen balls go from the slider's angle.
      if (c.theta[0] === 0) restart(pulled, angle);
      else setRunning(true);
    },
    onPointerCancel: () => {
      drag.current = null;
    },
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[250px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A Newton’s cradle of five balls. ${pulled} were released from ${angle} degrees; ${moving} are moving now`}
          {...pull}
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1 / 60)} onReset={() => restart(pulled, angle, false)} resetLabel="Pull back again" slow={slow} onSlow={setSlow} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Balls pulled back</div>
            <OptionGroup
              options={PULLED}
              value={pulled}
              onValueChange={(n) => {
                setPulled(n);
                restart(n, angle);
              }}
              aria-label="How many balls to pull back"
            />
          </div>
          <LabeledSlider
            label="Angle they are released from"
            value={angle}
            displayValue={`${angle}°`}
            min={5}
            max={60}
            step={1}
            onValueChange={(a) => {
              setAngle(a);
              restart(pulled, a);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${moving}`} label="balls moving now" />
          <DemoStat value={`${fixed(momentum, 4)} kg·m/s`} label="total horizontal momentum" tone="fuchsia" />
          <DemoStat value={`${fixed(BALL_MASS * energy.kinetic * 1000, 2)} mJ`} label="kinetic energy" tone="amber" />
          <DemoStat value={`${fixed(BALL_MASS * (energy.kinetic + energy.potential) * 1000, 4)} mJ`} label="kinetic plus height energy" tone="emerald" />
        </div>
        <DemoCallout>
          {pulled} {pulled === 1 ? 'ball arrives' : 'balls arrive'} at {fixed(arrival, 2)} m/s and {pulled}{' '}
          {pulled === 1 ? 'leaves' : 'leave'} at the same speed. Why not one ball at {pulled === 1 ? 'half' : `${pulled} times`} the
          speed{pulled === 1 ? ', shared with a second' : ''}? Momentum alone would allow it:{' '}
          {pulled === 1
            ? 'two balls at half the speed carry the same momentum as one at full speed, but only half the kinetic energy.'
            : `one ball at ${pulled} times the speed carries the same momentum as ${pulled} balls, but ${pulled} times their kinetic energy.`}{' '}
          Only “{pulled} in, {pulled} out” keeps both the momentum and the kinetic energy the same.
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>the balls, {BALL_MASS * 1000} g each</Key>
          <Key colour={INK.momentum}>momentum of each moving ball</Key>
        </Legend>
        <DemoNote>
          The horizontal momentum changes during a swing, because the strings and gravity are outside forces; watch it at
          the bottom, where it is the same just before the click and just after. Idealised: perfectly elastic balls that
          just touch and collide one pair at a time, with no air and no losses, so this cradle never runs down. Each ball
          is stepped as a pendulum with the velocity-Verlet method, and the energy total is the raw sum.
        </DemoNote>
      </DemoControls>
    </>
  );
}
