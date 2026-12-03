'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { G_EARTH, rk4Step } from '@/lib/mechanics/integrators';
import { drivenDerivative, kickEnergy, smallAnglePeriod, springEnergy } from '@/lib/mechanics/oscillators';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, Trace, block, drawStrip, line, useRedraw, useStepBudget } from './shared';

/**
 * A child on a swing, pushed by taps. Each push is the same forward shove;
 * whether it adds energy or removes it depends only on which way the swing
 * is moving at that moment. Small-swing model with light friction, stepped
 * with RK4.
 */

const H = 1 / 240;
const LENGTH = 2.5; // m
const MASS = 25; // kg, child and seat
const GAMMA = 0.08; // s⁻¹
const KICK = 0.25; // m/s gained per push (an impulse of 6.25 N·s)
const OMEGA = Math.sqrt(G_EARTH / LENGTH);
const PERIOD = smallAnglePeriod(LENGTH, G_EARTH);
const WINDOW = 40;
const OFFBEAT = 0.62;
const REST = 1; // s between your own pushes; keeps the swings small enough for the model

type Rhythm = 'intime' | 'offbeat' | 'you';
const RHYTHMS: { value: Rhythm; label: string }[] = [
  { value: 'intime', label: `Metronome: every ${PERIOD.toFixed(2)} s` },
  { value: 'offbeat', label: `Metronome: every ${(OFFBEAT * PERIOD).toFixed(2)} s` },
  { value: 'you', label: 'You push' },
];

const fresh = () => ({
  y: [0, 0],
  t: 0,
  next: 0,
  pushes: [] as { t: number; gain: number }[],
  added: 0,
  removed: 0,
});

export function SwingPanel() {
  const [rhythm, setRhythm] = useState<Rhythm>('intime');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const sim = useRef(fresh());
  const trace = useRef(new Trace(1));
  const budget = useStepBudget(H);

  const push = () => {
    const s = sim.current;
    const gain = kickEnergy(MASS, s.y[1], KICK);
    s.y = [s.y[0], s.y[1] + KICK];
    s.pushes.push({ t: s.t, gain });
    if (s.pushes.length > 200) s.pushes.shift();
    if (gain >= 0) s.added += gain;
    else s.removed -= gain;
    redraw();
  };

  const pushByHand = () => {
    const { pushes, t } = sim.current;
    const previous = pushes[pushes.length - 1];
    if (!previous || t - previous.t >= REST) push();
  };

  const step = (steps: number) => {
    const s = sim.current;
    const f = drivenDerivative({ omega0: OMEGA, gamma: GAMMA, drive: 0 }, 1);
    for (let i = 0; i < steps; i++) {
      if (rhythm !== 'you' && s.t >= s.next) {
        push();
        s.next += rhythm === 'intime' ? PERIOD : OFFBEAT * PERIOD;
      }
      s.y = rk4Step(f, s.t, s.y, H);
      s.t += H;
      if (i % 4 === 0) trace.current.push(s.t, s.y[0]);
    }
    redraw();
  };
  useAnimationLoop((dt) => step(budget(dt)), running);

  const reset = (next: Rhythm = rhythm) => {
    sim.current = fresh();
    trace.current.clear();
    setRhythm(next);
    setRunning(true);
    redraw();
  };

  const s = sim.current;
  const energy = springEnergy(MASS, MASS * OMEGA * OMEGA, s.y[0], s.y[1]).total;
  const amplitude = Math.sqrt((2 * energy) / (MASS * OMEGA * OMEGA));
  const friction = Math.max(0, s.added - s.removed - energy);
  const last = s.pushes[s.pushes.length - 1];
  const flash = last && s.t - last.t < 0.35 ? last : null;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const sw = Math.min(190, width * 0.42);
      const px = sw / 2 + 2;
      const py = 22;
      const r = Math.min(150, height - 110);
      const theta = s.y[0] / LENGTH;
      const bx = px + r * Math.sin(theta);
      const by = py + r * Math.cos(theta);
      line(ctx, px - 46, py, px + 46, py, INK.axis, 3);
      line(ctx, px, py, px, py + r + 16, INK.muted, 1, [3, 4]);
      line(ctx, px - 5, py, bx - 9 * Math.cos(theta), by + 9 * Math.sin(theta), INK.text, 1.25);
      line(ctx, px + 5, py, bx + 9 * Math.cos(theta), by - 9 * Math.sin(theta), INK.text, 1.25);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-theta);
      block(ctx, -13, -4, 26, 8, INK.body, INK.bodySoft);
      ctx.restore();
      disc(ctx, bx - 14 * Math.sin(theta), by - 14 * Math.cos(theta), 8, INK.body);
      arrow(ctx, bx, by + 16, Math.max(-70, Math.min(70, s.y[1] * 26)), 0, INK.velocity, 2);
      if (flash) {
        arrow(ctx, bx - 46, by - 14, 30, 0, flash.gain >= 0 ? INK.conserved : INK.heat, 4);
        label(ctx, flash.gain >= 0 ? `+${fixed(flash.gain, 1)} J` : `${fixed(flash.gain, 1)} J`, bx - 46, by - 28, flash.gain >= 0 ? INK.conserved : INK.heat, 'left');
      }
      label(ctx, `swing ±${fixed((amplitude / LENGTH) / DEG, 1)}°`, 8, height - 14, INK.text, 'left');

      const box = { x: sw + 10, y: 8, w: width - sw - 18, h: height - 34 };
      const tEnd = Math.max(WINDOW, s.t);
      const tx = drawStrip(ctx, box, trace.current, tEnd, WINDOW, [{ channel: 0, colour: INK.body, scale: 1.25, name: 'position of the swing' }], { tick: 5 });
      for (const kick of s.pushes) {
        if (kick.t < tEnd - WINDOW) continue;
        line(ctx, tx(kick.t), box.y + box.h - 16, tx(kick.t), box.y + box.h - 2, kick.gain >= 0 ? INK.conserved : INK.heat, 2);
      }
    },
    [tick],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[290px] w-full cursor-pointer"
          role="img"
          aria-label={`A child on a swing 2.5 metres long, swinging ${fixed((amplitude / LENGTH) / DEG, 0)} degrees each way, with a chart of the swing's position over the last 40 seconds and a mark for each push: green where the push added energy, red where it removed some. Tap to push.`}
          onPointerDown={() => {
            if (rhythm !== 'you') return;
            setRunning(true);
            pushByHand();
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            size="default"
            onClick={() => {
              if (rhythm !== 'you') setRhythm('you');
              setRunning(true);
              pushByHand();
            }}
          >
            Push
          </ActionButton>
          <OptionGroup options={RHYTHMS} value={rhythm} onValueChange={(value) => reset(value)} aria-label="Who pushes, and when" />
        </div>
        <SimButtons running={running} onToggle={() => setRunning((value) => !value)} onStep={() => step(8)} onReset={() => reset()} resetLabel="Stop the swing" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${s.pushes.length >= 200 ? '200+' : s.pushes.length}`} label="pushes given, each the same shove" />
          <DemoStat value={`${fixed(s.added, 1)} J`} label="energy added by pushes along the motion" tone="emerald" />
          <DemoStat value={`${fixed(s.removed, 1)} J`} label="energy removed by pushes against the motion" alarming={s.removed > 0.05} />
          <DemoStat value={`${fixed(energy, 1)} J`} label={`energy in the swing now (${fixed(friction, 1)} J has gone to friction)`} tone="amber" />
        </div>
        <DemoCallout>
          {rhythm === 'intime' ? (
            <>
              One shove every {fixed(PERIOD, 2)} s, the swing’s own period. Each push arrives as the swing passes the
              bottom moving forwards, so every one adds energy, and the swing climbs until friction takes away as much
              per swing as a push supplies.
            </>
          ) : rhythm === 'offbeat' ? (
            <>
              The same shove, more often: every {fixed(OFFBEAT * PERIOD, 2)} s. Some pushes meet the swing going
              forwards and add energy; others meet it coming back and take energy out. More effort, and the swing
              stays small.
            </>
          ) : (
            <>
              Tap “Push” (or the picture). A push while the swing moves to the right adds energy; the same push while
              it is coming back removes some. Find the rhythm that keeps every mark green.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.conserved}>push that added energy</Key>
          <Key colour={INK.heat}>push that removed energy</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          A 25 kg child and seat on 2.5 m ropes, treated as a small-swing pendulum (period {fixed(PERIOD, 2)} s) with
          light friction, Q ≈ {fixed(OMEGA / GAMMA, 0)}. Every push is the same quick shove to the right, adding 0.25
          m/s to the velocity; the energy it adds is ½m times the change in v<sup>2</sup>, which is negative if the
          swing was moving left faster than 0.125 m/s. Your own pushes are limited to one a second. Simulated with fourth-order Runge–Kutta.
        </DemoNote>
      </DemoControls>
    </>
  );
}
