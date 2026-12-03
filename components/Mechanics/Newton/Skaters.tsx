'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type Skaters as SkaterState, pushForce, pushImpulse, stepSkaters } from '@/lib/mechanics/newton';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, STEP, clampLength, ground, namedArrow, useRedraw } from './shared';

/**
 * Two skaters at rest on ice push apart. One number, the force of the push,
 * acts on both: to the left on one, to the right on the other. The
 * accelerations differ because the masses do. Stepped with fourth-order
 * Runge–Kutta (`stepSkaters`), since the push varies in time; the total
 * momentum shown is whatever the integration gives, with no correction.
 */

const DURATION = 0.6; // length of the push, s
const END = 3.2; // the run stops here, s
const START: number[] = [-0.3, 0.3, 0, 0];
const PPM = 62; // pixels per metre on a wide canvas

export function Skaters() {
  const [m1, setM1] = useState(40);
  const [m2, setM2] = useState(80);
  const [peak, setPeak] = useState(200);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();

  const sim = useRef<SkaterState>({ y: [...START], t: 0 });
  const clock = useRef(0);
  const history = useRef<[number, number, number][]>([[0, 0, 0]]);
  const push = { peak, duration: DURATION };

  const advance = (dt: number) => {
    clock.current += dt * (slow ? 0.2 : 1);
    const s = sim.current;
    while (clock.current >= STEP && s.t < END) {
      clock.current -= STEP;
      stepSkaters(m1, m2, push, s, STEP);
    }
    history.current.push([s.t, s.y[2], s.y[3]]);
    if (s.t >= END) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  const restart = () => {
    sim.current = { y: [...START], t: 0 };
    clock.current = 0;
    history.current = [[0, 0, 0]];
    setRunning(true);
    redraw();
  };

  const s = sim.current;
  const [x1, x2, v1, v2] = s.y;
  const force = pushForce(push, s.t);
  const impulse = pushImpulse(push);
  const p1 = m1 * v1;
  const p2 = m2 * v2;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const floor = 150;
      const cx = width / 2;
      const ppm = Math.min(PPM, width / 9);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.fillRect(0, floor, width, 4);
      ground(ctx, 0, width, floor + 4);

      const skater = (x: number, mass: number, colour: string, facing: number, name: string) => {
        const px = cx + x * ppm;
        const w = 14 + mass * 0.16;
        const h = 44 + mass * 0.22;
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.fillStyle = colour === INK.body ? INK.bodySoft : 'rgba(163, 230, 53, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(px - w / 2, floor - 10 - h, w, h);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px - w / 2 + 2, floor - 10);
        ctx.lineTo(px - w / 2 + 2, floor - 2);
        ctx.moveTo(px + w / 2 - 2, floor - 10);
        ctx.lineTo(px + w / 2 - 2, floor - 2);
        // The blade.
        ctx.moveTo(px - w / 2 - 4, floor - 1);
        ctx.lineTo(px + w / 2 + 4, floor - 1);
        // An arm reaching towards the other skater while they are still close.
        const reach = Math.min(0.3 * ppm, ((x2 - x1) / 2) * ppm) - w / 2;
        if (reach > 0 && x2 - x1 < 0.62) {
          ctx.moveTo(px + (facing * w) / 2, floor - 10 - h * 0.7);
          ctx.lineTo(px + facing * (w / 2 + reach), floor - 10 - h * 0.7);
        }
        ctx.stroke();
        ctx.restore();
        disc(ctx, px, floor - 10 - h - 9, 8, colour);
        label(ctx, `${name}: ${mass} kg`, px, floor + 22, colour, 'center');
        return { px, mid: floor - 10 - h * 0.7, top: floor - 10 - h - 22 };
      };
      const a = skater(x1, m1, INK.body, 1, 'A');
      const b = skater(x2, m2, INK.other, -1, 'B');
      const reach = cx - 30;
      const f = clampLength(force * 0.3, reach);
      namedArrow(ctx, a.px, a.mid, -f, 0, INK.force, force > 0 ? `${fixed(force, 0)} N` : '', 3);
      namedArrow(ctx, b.px, b.mid, f, 0, INK.force, force > 0 ? `${fixed(force, 0)} N` : '', 3);
      namedArrow(ctx, a.px, a.top, clampLength(v1 * 22, reach), 0, INK.velocity, '', 2);
      namedArrow(ctx, b.px, b.top, clampLength(v2 * 22, reach), 0, INK.velocity, '', 2);
      namedArrow(ctx, a.px, a.top - 12, clampLength((-force / m1) * 5, reach), 0, INK.acceleration, '', 2);
      namedArrow(ctx, b.px, b.top - 12, clampLength((force / m2) * 5, reach), 0, INK.acceleration, '', 2);
      label(ctx, force > 0 ? 'pushing: the same force on each, in opposite directions' : s.t === 0 ? 'at rest' : 'apart: no force on either, so each keeps its velocity', 10, 12, INK.dim);

      // Speeds against time, with the predicted final speeds.
      const top = Math.max(1, (impulse / Math.min(m1, m2)) * 1.2);
      const plot = makePlot(width, height, [0, END], [0, top], { left: 46, right: 12, top: floor + 44, bottom: 34 });
      ctx.fillStyle = INK.forceSoft;
      ctx.fillRect(plot.x(0), plot.top, plot.x(DURATION) - plot.x(0), plot.height);
      drawAxes(ctx, plot, [0, 1, 2, 3], niceTicks(0, top, 3), { xLabel: 'time (s)', yLabel: 'speed (m/s)' });
      drawCurve(ctx, plot, [[0, impulse / m1], [END, impulse / m1]], INK.exact, 1.4, [6, 4]);
      drawCurve(ctx, plot, [[0, impulse / m2], [END, impulse / m2]], INK.exact, 1.4, [6, 4]);
      drawCurve(ctx, plot, history.current.map((p): [number, number] => [p[0], -p[1]]), INK.body, 2.2);
      drawCurve(ctx, plot, history.current.map((p): [number, number] => [p[0], p[2]]), INK.other, 2.2);
      label(ctx, 'push', plot.x(DURATION / 2), plot.top + 10, INK.force, 'center');
    },
    [tick, m1, m2, peak],
  );

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[360px] w-full"
          role="img"
          aria-label={`Two skaters of ${m1} and ${m2} kilograms push apart. The force on each is ${fixed(force, 0)} newtons in opposite directions; their speeds are ${fixed(-v1, 2)} and ${fixed(v2, 2)} metres per second`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={restart}>
            Push apart
          </ActionButton>
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={s.t >= END}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(1 / 30)} disabled={running || s.t >= END}>
            Step
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ⅕×
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Mass of skater A" value={m1} displayValue={`${m1} kg`} min={30} max={100} step={5} onValueChange={(v) => { setM1(v); restart(); }} />
          <LabeledSlider label="Mass of skater B" value={m2} displayValue={`${m2} kg`} min={30} max={100} step={5} onValueChange={(v) => { setM2(v); restart(); }} />
          <LabeledSlider label="Peak force of the push" value={peak} displayValue={`${peak} N`} min={50} max={400} step={10} onValueChange={(v) => { setPeak(v); restart(); }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(-force, 1)} N`} label="force on A (from B)" tone="rose" />
          <DemoStat value={`${fixed(force, 1)} N`} label="force on B (from A)" tone="rose" />
          <DemoStat value={`${fixed(-force / m1, 3)} m/s²`} label="acceleration of A: force ÷ its mass" tone="violet" />
          <DemoStat value={`${fixed(force / m2, 3)} m/s²`} label="acceleration of B: force ÷ its mass" tone="violet" />
          <DemoStat value={`${fixed(v1, 4)} m/s`} label={`velocity of A (predicted final −${fixed(impulse / m1, 4)})`} tone="orange" />
          <DemoStat value={`${fixed(v2, 4)} m/s`} label={`velocity of B (predicted final ${fixed(impulse / m2, 4)})`} tone="emerald" />
          <DemoStat value={`${fixed(p1, 4)} / ${fixed(p2, 4)}`} label="momentum, mass × velocity, of A / of B (kg·m/s)" tone="fuchsia" />
          <DemoStat value={`${fixed(p1 + p2, 9)} kg·m/s`} label="total momentum of the pair" tone="emerald" />
        </div>
        <DemoCallout>
          “If the forces are equal and opposite, why does anything move?” Because they act on different people. The{' '}
          {fixed(force, 0)} N to the left is the only horizontal force on A, and the {fixed(force, 0)} N to the right is the
          only one on B: neither has anything to cancel it. Only forces on the <em>same</em> body add up.{' '}
          {m1 === m2
            ? 'With equal masses they leave at equal speeds.'
            : `The same force gives the lighter skater the larger acceleration, so ${m1 < m2 ? 'A' : 'B'} leaves ${fixed(Math.max(m1, m2) / Math.min(m1, m2), 2)} times as fast.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>skater A</Key>
          <Key colour={INK.other}>skater B</Key>
          <Key colour={INK.force}>force of the push on each</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.exact} dashed>
            predicted final speeds, impulse ÷ mass
          </Key>
        </Legend>
        <DemoNote>
          The push rises and falls as half a sine wave over {DURATION} s; the lower chart is shaded while it lasts. Idealised:
          frictionless ice, and the skaters treated as rigid blocks. The total momentum is zero to the accuracy of the
          arithmetic, which is the third law seen from further away.
        </DemoNote>
      </DemoControls>
    </>
  );
}
