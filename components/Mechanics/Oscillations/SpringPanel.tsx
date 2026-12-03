'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { verletStep } from '@/lib/mechanics/integrators';
import { newPeriodTimer, springAngularFrequency, springEnergy, springPeriod, timePeriod } from '@/lib/mechanics/oscillators';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, type Shown, SimButtons, Trace, VectorToggles, block, clamp, drawBars, drawSpring, drawStrip, line, useRedraw, useStepBudget } from './shared';

/**
 * A mass on a spring on a frictionless table, dragged and released. The
 * restoring force is drawn on the mass; above it a point goes round a circle
 * at steady speed and its shadow is the mass. A stopwatch times each full
 * swing and logs it beside 2π√(m/k). Conservative, so stepped with velocity
 * Verlet.
 */

const H = 1 / 960; // physics step, s
const X_MAX = 0.3; // largest pull, m
const WINDOW = 6; // seconds of strip chart

interface Timing {
  mass: number;
  stiffness: number;
  amplitude: number;
  measured: number;
}

const layout = (width: number) => {
  const ppm = Math.min((width / 2 - 40) / X_MAX, 230);
  return { ppm, cx: width / 2 + 12, circleY: 80, table: 212 };
};

export function SpringPanel() {
  const [mass, setMass] = useState(1);
  const [stiffness, setStiffness] = useState(20);
  const [running, setRunning] = useState(true);
  const [showCircle, setShowCircle] = useState(true);
  const [slow, setSlow] = useState(false);
  const [shown, setShown] = useState<Shown>({ force: true, velocity: true, acceleration: false });
  const [log, setLog] = useState<Timing[]>([]);
  const [tick, redraw] = useRedraw();

  const sim = useRef({ q: [0.2], v: [0], t: 0, amplitude: 0.2 });
  const timer = useRef(newPeriodTimer());
  const trace = useRef(new Trace(3));
  const guides = useRef<{ t: number; peak: boolean }[]>([]);
  const dragging = useRef(false);
  const sampled = useRef(0);
  const budget = useStepBudget(H);

  const omega = springAngularFrequency(stiffness, mass);
  const formula = springPeriod(mass, stiffness);

  const restart = (x0: number) => {
    sim.current = { q: [x0], v: [0], t: 0, amplitude: Math.abs(x0) };
    timer.current = newPeriodTimer();
    trace.current.clear();
    guides.current = [];
    redraw();
  };

  const step = (steps: number) => {
    const s = sim.current;
    const ratio = stiffness / mass;
    for (let i = 0; i < steps; i++) {
      const q0 = s.q[0];
      const v0 = s.v[0];
      verletStep((q, out) => {
        out[0] = -ratio * q[0];
      }, s.q, s.v, H);
      s.t += H;
      if (v0 > 0 && s.v[0] <= 0) guides.current.push({ t: s.t, peak: true });
      if (q0 > 0 && s.q[0] <= 0) guides.current.push({ t: s.t, peak: false });
      if (timePeriod(timer.current, s.t, s.q[0]) && timer.current.laps === 1) {
        const row = { mass, stiffness, amplitude: s.amplitude, measured: timer.current.period };
        setLog((rows) => [...rows.slice(-4), row]);
      }
      if (++sampled.current % 8 === 0) trace.current.push(s.t, s.q[0], s.v[0], -ratio * s.q[0]);
    }
    if (guides.current.length > 40) guides.current.splice(0, guides.current.length - 40);
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!dragging.current) step(budget(dt * (slow ? 0.25 : 1)));
  }, running);

  const s = sim.current;
  const x = s.q[0];
  const v = s.v[0];
  const energy = springEnergy(mass, stiffness, x, v);
  const amplitude = s.amplitude;

  const sceneRef = useCanvas(
    (ctx, width) => {
      const { ppm, cx, circleY, table } = layout(width);
      const bx = cx + x * ppm;
      const bw = 34 + 8 * Math.cbrt(mass);
      const bh = 34;
      // Wall, table and the rest position.
      line(ctx, 14, table - 60, 14, table, INK.axis, 2);
      line(ctx, 14, table, width - 10, table, INK.axis, 1.5);
      line(ctx, cx, showCircle ? 6 : table - 70, cx, table + 6, INK.muted, 1, [3, 4]);
      label(ctx, 'rest position', cx, table + 13, INK.dim, 'center');
      drawSpring(ctx, 14, table - bh / 2, bx - bw / 2, table - bh / 2, 11, 8);
      block(ctx, bx - bw / 2, table - bh, bw, bh, INK.body, INK.bodySoft);
      label(ctx, `${fixed(mass, 2)} kg`, bx, table - bh / 2, INK.text, 'center');

      if (showCircle) {
        const r = amplitude * ppm;
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, circleY, Math.max(r, 0.5), 0, 2 * Math.PI);
        ctx.stroke();
        const py = circleY + (v / omega) * ppm;
        line(ctx, cx, circleY, bx, py, INK.muted, 1);
        line(ctx, bx, py, bx, table - bh, INK.accent, 1, [4, 4]);
        disc(ctx, bx, py, 5, INK.body);
        label(ctx, 'steady circling, seen edge-on', 20, 12, INK.dim, 'left');
      }

      // The restoring force, always towards the rest position, and the velocity.
      const force = -stiffness * x;
      const fpx = (force * 0.65 * ppm) / 20;
      if (shown.force) arrow(ctx, bx, table - bh / 2 + 9, fpx, 0, INK.force, 3.5);
      if (shown.force && Math.abs(fpx) > 3) label(ctx, `${fixed(force, 2)} N`, bx + fpx + Math.sign(fpx) * 6, table - bh / 2 + 9, INK.force, fpx > 0 ? 'left' : 'right');
      if (shown.velocity) arrow(ctx, bx, table - bh - 8, clamp(v * ppm * 0.22, -150, 150), 0, INK.velocity, 2);
      if (shown.acceleration) arrow(ctx, bx, table - bh - 18, clamp((force / mass) * 5, -150, 150), 0, INK.acceleration, 2);

      drawBars(
        ctx,
        14,
        table + 28,
        width - 28,
        [
          { name: 'kinetic', value: energy.kinetic, colour: INK.kinetic },
          { name: 'potential', value: energy.potential, colour: INK.potential },
          { name: 'total', value: energy.total, colour: INK.conserved },
        ],
        Math.max(energy.total, 1e-9) * 1.02,
        'J',
        5,
      );
    },
    [tick, mass, stiffness, showCircle, shown],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const a = Math.max(amplitude, 1e-6);
      const px = drawStrip(ctx, { x: 10, y: 8, w: width - 20, h: height - 34 }, trace.current, Math.max(WINDOW, s.t), WINDOW, [
        { channel: 0, colour: INK.body, scale: a, name: 'position' },
        { channel: 1, colour: INK.velocity, scale: a * omega, name: 'velocity' },
        { channel: 2, colour: INK.acceleration, scale: a * omega * omega, name: 'acceleration' },
      ]);
      const t0 = Math.max(WINDOW, s.t) - WINDOW;
      for (const guide of guides.current) {
        if (guide.t < t0) continue;
        line(ctx, px(guide.t), 22, px(guide.t), height - 26, guide.peak ? INK.accent : INK.dim, 1, guide.peak ? [5, 3] : [1, 4]);
      }
    },
    [tick, mass, stiffness],
  );

  const pointerX = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const { ppm, cx } = layout(e.currentTarget.clientWidth);
    return { x: clamp((px - cx) / ppm, -X_MAX, X_MAX), near: Math.abs(px - (cx + sim.current.q[0] * ppm)) < 44 };
  };

  return (
    <div className="min-w-0">
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[290px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`A ${fixed(mass, 2)} kilogram mass on a spring of stiffness ${fixed(stiffness, 0)} newtons per metre, oscillating with amplitude ${fixed(amplitude, 2)} metres. Drag the mass sideways and release it.`}
          onPointerDown={(e) => {
            const p = pointerX(e);
            if (!p.near) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            restart(p.x);
          }}
          onPointerMove={(e) => {
            if (dragging.current) restart(pointerX(e).x);
          }}
          onPointerUp={() => {
            if (!dragging.current) return;
            dragging.current = false;
            setRunning(true);
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <canvas
          ref={stripRef}
          className="h-[170px] w-full"
          role="img"
          aria-label="Position, velocity and acceleration of the mass against time: three sine-shaped curves, each a quarter of a cycle out of step with the next"
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => step(16)} slow={slow} onSlow={setSlow}>
          <ToggleButton pressed={showCircle} onPressedChange={setShowCircle}>
            Reference circle
          </ToggleButton>
        </SimButtons>
        <VectorToggles shown={shown} onChange={setShown} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Mass"
            value={mass}
            displayValue={`${fixed(mass, 2)} kg`}
            min={0.25}
            max={4}
            step={0.25}
            onValueChange={(value) => {
              setMass(value);
              restart(amplitude);
            }}
          />
          <LabeledSlider
            label="Spring stiffness k"
            value={stiffness}
            displayValue={`${fixed(stiffness, 0)} N/m`}
            min={5}
            max={80}
            step={5}
            onValueChange={(value) => {
              setStiffness(value);
              restart(amplitude);
            }}
          />
        </div>
        <LabeledSlider
          label="Amplitude (or drag the mass and let go)"
          value={amplitude}
          displayValue={`${fixed(amplitude, 2)} m`}
          min={0.02}
          max={X_MAX}
          step={0.01}
          onValueChange={(value) => restart(value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat
            value={Number.isFinite(timer.current.period) ? `${fixed(timer.current.period, 4)} s` : '—'}
            label="stopwatch: the last full swing"
            tone="orange"
          />
          <DemoStat value={`${fixed(formula, 4)} s`} label="formula: 2π√(m/k)" tone="teal" />
          <DemoStat value={`${fixed(energy.total, 5)} J`} label="total energy, ½mv^2 + ½kx^2" tone="emerald" />
          <DemoStat value={`${fixed(-stiffness * x, 2)} N`} label="restoring force, −kx" tone="rose" />
        </div>
        {log.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className="w-full text-left text-xs">
              <caption className="sr-only">Timed swings of the mass on a spring</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">mass</th>
                  <th className="py-1 pr-3 font-normal">stiffness</th>
                  <th className="py-1 pr-3 font-normal">amplitude</th>
                  <th className="py-1 pr-3 font-normal">timed</th>
                  <th className="py-1 font-normal">formula</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {log.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1 pr-3">{fixed(row.mass, 2)} kg</td>
                    <td className="py-1 pr-3">{fixed(row.stiffness, 0)} N/m</td>
                    <td className="py-1 pr-3">{fixed(row.amplitude, 2)} m</td>
                    <td className="py-1 pr-3">{fixed(row.measured, 4)} s</td>
                    <td className="py-1">{fixed(springPeriod(row.mass, row.stiffness), 4)} s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DemoCallout>
          Change the amplitude and time it again: a bigger swing has further to go, but the spring pulls harder all the
          way, and the period comes out the same. More mass makes it slower; a stiffer spring makes it quicker.
        </DemoCallout>
        <Legend>
          <Key colour={INK.force}>restoring force</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration</Key>
          <Key colour={INK.accent} dashed>
            furthest out: velocity zero, force greatest
          </Key>
          <Key colour={INK.dim} dashed>
            passing rest: fastest, no force
          </Key>
        </Legend>
      </DemoControls>
    </div>
  );
}
