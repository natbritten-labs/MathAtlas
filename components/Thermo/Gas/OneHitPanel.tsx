'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { oneDiscForce } from '@/lib/thermo/kinetic';
import { INK, arrow, disc, drawAxes, drawCurve, heatColour, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { line, useGasLoop, useVisible } from './shared';

/** Where the formula comes from: one disc, one kick of 2mv, and v/2L kicks a second. */

type Part = 'kick' | 'often' | 'many';
const PARTS: { value: Part; label: string }[] = [
  { value: 'kick', label: '1. How hard is a hit?' },
  { value: 'often', label: '2. How often?' },
  { value: 'many', label: '3. All of them' },
];

const WINDOW = 16;

/** Position of a disc that set out from the left wall at time 0, and which way it is going. */
function bouncing(t: number, length: number, speed: number): { x: number; direction: 1 | -1; hits: number } {
  const path = t * speed;
  const phase = path % (2 * length);
  return {
    x: phase < length ? phase : 2 * length - phase,
    direction: phase < length ? 1 : -1,
    hits: Math.floor((path + length) / (2 * length)),
  };
}

export function OneHitPanel() {
  const [part, setPart] = useState<Part>('kick');
  const [mass, setMass] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [length, setLength] = useState(1);
  const [running, setRunning] = useState(true);
  const [time, setTime] = useState(0.4);
  const [visible, watch] = useVisible();
  const { tick, advance } = useGasLoop((h) => setTime((t) => t + h), running && visible, 1, 1 / 60);

  const restart = () => setTime(0.4 / speed);
  const { kick, rate, force } = oneDiscForce(mass, speed, length);
  const now = bouncing(time, length, speed);
  const averaged = time > 0 ? (now.hits * kick) / time : 0;

  const sceneRef = useCanvas(
    (ctx, w, h) => {
      const scale = Math.min((w - 90) / 2, 330);
      const x0 = (w - 2 * scale) / 2 - 12;
      const top = 24;
      const bottom = h - 40;
      const wall = x0 + length * scale;
      const r = 8 + 2 * Math.sqrt(mass);
      const y = (top + bottom) / 2;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wall, top);
      ctx.lineTo(x0, top);
      ctx.lineTo(x0, bottom);
      ctx.lineTo(wall, bottom);
      ctx.stroke();
      line(ctx, wall, top, wall, bottom, INK.pressure, 4);
      const sinceHit = time - ((2 * now.hits - 1) * length) / speed;
      if (now.hits > 0 && sinceHit < 0.5) {
        ctx.globalAlpha = 1 - sinceHit / 0.5;
        arrow(ctx, wall + 4, y, 18 + 12 * Math.min(2, kick / 4), 0, INK.pressure, 4);
        label(ctx, `kick ${sig(kick, 3)}`, wall + 10, y - 18, INK.pressure, 'left');
        ctx.globalAlpha = 1;
      }
      const px = x0 + r + now.x * (length * scale - 2 * r) * (1 / length);
      disc(ctx, px, y, r, heatColour(speed / 2.5));
      const size = 16 + 14 * Math.min(3, mass * speed);
      arrow(ctx, px, y - r - 12, now.direction * size, 0, INK.measured, 2.5);
      label(ctx, now.direction > 0 ? `momentum +mv = +${sig(mass * speed, 3)}` : `momentum −mv = −${sig(mass * speed, 3)}`, x0 + 10, top + 14, INK.measured, 'left');
      line(ctx, x0, bottom + 14, wall, bottom + 14, INK.dim, 1);
      label(ctx, part === 'often' ? `there and back: 2L = ${fixed(2 * length, 2)}, taking ${fixed((2 * length) / speed, 2)}` : `L = ${fixed(length, 2)}`, (x0 + wall) / 2, bottom + 28, INK.dim, 'center');
    },
    [time, mass, speed, length, part, tick],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(WINDOW, time);
      const t0 = t1 - WINDOW;
      const width = 0.08;
      const high = 1.15 * Math.max(kick / width, 2.2 * force);
      const plot = makePlot(w, h, [t0, t1], [0, high], { left: 48, right: 10, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(0, high, 3), { xLabel: 'time', yLabel: 'force', fmtX: (v) => fixed(v, 0), fmtY: (v) => sig(v, 3) });
      ctx.fillStyle = INK.pressure;
      for (let k = 1; ; k++) {
        const t = ((2 * k - 1) * length) / speed;
        if (t > time || k > 5000) break;
        if (t < t0) continue;
        const x = plot.x(t);
        ctx.fillRect(x, plot.y(kick / width), Math.max(2, (width / WINDOW) * plot.width), plot.top + plot.height - plot.y(kick / width));
      }
      drawCurve(ctx, plot, [[t0, force], [t1, force]], INK.exact, 2, [6, 4]);
      const averages: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const t = t0 + (WINDOW * i) / 200;
        if (t > 0.1 && t <= time) averages.push([t, (bouncing(t, length, speed).hits * kick) / t]);
      }
      drawCurve(ctx, plot, averages, INK.measured, 2);
    },
    [time, mass, speed, length],
  );

  return (
    <div ref={watch}>
      <div className="border-b p-3">
        <OptionGroup options={PARTS} value={part} onValueChange={setPart} aria-label="Which step of the argument" />
      </div>
      <div style={{ background: INK.background }}>
        <canvas ref={sceneRef} className="h-[210px] w-full" role="img" aria-label={`One disc of mass ${mass} bouncing between two walls ${fixed(length, 2)} apart at speed ${fixed(speed, 2)}.`} />
        <canvas ref={chartRef} className="h-[190px] w-full" role="img" aria-label="Force on the wall against time: equal spikes at equal intervals, with their average." />
      </div>
      <DemoControls>
        <DemoCallout>
          {part === 'kick' ? (
            <>
              The disc arrives with momentum mv and leaves with −mv. Its momentum has changed by 2mv = {sig(kick, 3)}, and
              that is the kick the wall receives, however quick the bounce. Twice as heavy or twice as fast, twice the kick.
            </>
          ) : part === 'often' ? (
            <>
              To hit the same wall again it must go there and back, a distance 2L. So it hits v/2L = {sig(rate, 3)} times
              a second. Kick times rate is the average force: 2mv × v/2L = mv²/L = {sig(force, 3)}. The speed has come in twice, so double
              it and the force is four times as great.
            </>
          ) : (
            <>
              In a crowd each disc adds m × (its speed towards the wall)² ÷ L. A disc of a flat gas has average kinetic
              energy kT shared equally between two directions, ½kT each, so the average of m × (speed towards the wall)² is
              kT. Then N discs push with a force NkT/L, and dividing by the height of the wall gives P = NkT/A. The speeds
              and masses have gone: only the energy matters.
            </>
          )}
        </DemoCallout>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={restart} resetLabel="Start again" />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Mass, m"
            value={mass}
            displayValue={fixed(mass, 2)}
            min={0.25}
            max={4}
            step={0.25}
            onValueChange={setMass}
          />
          <LabeledSlider
            label="Speed, v"
            value={speed}
            displayValue={fixed(speed, 2)}
            min={0.25}
            max={2.5}
            step={0.05}
            onValueChange={(value) => {
              setSpeed(value);
              setTime(0.4 / value);
            }}
          />
          <LabeledSlider
            label="Distance between the walls, L"
            value={length}
            displayValue={fixed(length, 2)}
            min={0.5}
            max={2}
            step={0.05}
            onValueChange={(value) => {
              setLength(value);
              setTime(0.4 / speed);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(kick, 3)} label="kick per hit, 2mv" tone="fuchsia" />
          <DemoStat value={sig(rate, 3)} label="hits a second, v/2L" tone="fuchsia" />
          <DemoStat value={sig(averaged, 3)} label={`average force so far (${now.hits} hits)`} />
          <DemoStat value={sig(force, 3)} label="average force, mv²/L" tone="teal" />
        </div>
        <Legend>
          <Key colour={INK.pressure}>kicks</Key>
          <Key colour={INK.measured}>average so far</Key>
          <Key colour={INK.exact} dashed>
            mv²/L
          </Key>
        </Legend>
        <DemoNote>
          Here the disc’s own size is ignored and it travels straight across. Each spike is drawn 0.08 time units wide so that its
          area is the kick; a real bounce is much briefer and higher, with the same area. A “second” is the simulation’s unit of time.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
