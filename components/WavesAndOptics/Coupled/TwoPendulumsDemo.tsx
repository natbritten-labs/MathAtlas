'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pairEnergies, pairModes, pairMotion, transferTime } from '@/lib/waves/coupled';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Two identical pendulums (small swings) joined by a weak spring. Started with one swinging and the
 * other still, the energy flows completely across and back. The motion is computed exactly as a
 * sum of the two normal modes: swinging together at ω₀ and opposite at √(ω₀² + 2κ).
 */

const W0 = 2 * Math.PI * 0.8;
const SPEED = 1;

type Start = 'one' | 'together' | 'opposite';
const STARTS: Record<Start, [number, number]> = { one: [1, 0], together: [1, 1], opposite: [1, -1] };

export function TwoPendulumsDemo() {
  const [kappa, setKappa] = useState(2);
  const [start, setStart] = useState<Start>('one');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const time = useRef(0);
  const trace = useRef<[number, number, number][]>([]);

  const restart = (s: Start = start) => {
    setStart(s);
    time.current = 0;
    trace.current = [];
    redraw();
  };

  const T = transferTime(W0, kappa);

  useSimLoop(
    (dt) => {
      time.current += dt * SPEED;
      const [a, b] = STARTS[start];
      const m = pairMotion(a * 0.25, b * 0.25, W0, kappa, time.current);
      const [e1, e2] = pairEnergies(m.x1, m.x2, m.v1, m.v2, W0, kappa);
      // Enough samples to cover the whole window, however slow the exchange.
      const window = Math.max(4 * T, 10);
      const last = trace.current[trace.current.length - 1];
      if (!last || time.current - last[0] >= window / 1600) trace.current.push([time.current, e1, e2]);
      while (trace.current.length && trace.current[0][0] < time.current - window * 1.02) trace.current.shift();
      redraw();
    },
    running,
    box,
  );

  const [a, b] = STARTS[start];
  const m = pairMotion(a * 0.25, b * 0.25, W0, kappa, time.current);
  const { together, opposite } = pairModes(W0, kappa);

  const ref = useCanvas(
    (ctx, width, height) => {
      const sceneH = 180;
      const L = 130;
      const gap = Math.min(170, width * 0.32);
      const p1 = width / 2 - gap / 2;
      const p2 = width / 2 + gap / 2;
      const py = 14;
      line(ctx, p1 - 40, py, p2 + 40, py, INK.matter, 2);
      const b1: [number, number] = [p1 + L * Math.sin(m.x1), py + L * Math.cos(m.x1)];
      const b2: [number, number] = [p2 + L * Math.sin(m.x2), py + L * Math.cos(m.x2)];
      line(ctx, p1, py, b1[0], b1[1], INK.text, 1.5);
      line(ctx, p2, py, b2[0], b2[1], INK.text, 1.5);
      // The coupling spring, two thirds of the way down.
      const s1: [number, number] = [p1 + (2 * L * Math.sin(m.x1)) / 3, py + (2 * L * Math.cos(m.x1)) / 3];
      const s2: [number, number] = [p2 + (2 * L * Math.sin(m.x2)) / 3, py + (2 * L * Math.cos(m.x2)) / 3];
      const coils = 12;
      let prev = s1;
      for (let i = 1; i <= coils; i++) {
        const t = i / coils;
        const x = s1[0] + (s2[0] - s1[0]) * t;
        const y = s1[1] + (s2[1] - s1[1]) * t + (i === coils ? 0 : i % 2 ? -5 : 5);
        line(ctx, prev[0], prev[1], x, y, INK.measured, 1.2);
        prev = [x, y];
      }
      disc(ctx, b1[0], b1[1], 11, INK.wave);
      disc(ctx, b2[0], b2[1], 11, INK.other);
      // Energies against time.
      const tr = trace.current;
      const t1 = tr.length ? tr[tr.length - 1][0] : 0;
      const span = Math.max(4 * T, 10);
      const e0 = Math.max(1e-9, (tr[0]?.[1] ?? 0) + (tr[0]?.[2] ?? 0));
      const plot = makePlot(width, height, [Math.max(0, t1 - span), Math.max(span, t1)], [0, 1.05], { left: 12, right: 12, top: sceneH + 14, bottom: 10 });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.grid);
      drawCurve(ctx, plot, tr.map(([t, e]) => [t, e / e0] as [number, number]), INK.wave, 2);
      drawCurve(ctx, plot, tr.map(([t, , e]) => [t, e / e0] as [number, number]), INK.other, 2);
      for (let k = 1; start === 'one' && k * T < plot.xInv(plot.left + plot.width); k++) {
        const x = plot.x(k * T);
        if (x > plot.left) line(ctx, x, plot.top, x, plot.top + plot.height, INK.exact, 1, [3, 4]);
      }
      label(ctx, 'share of the energy in each pendulum', plot.left + 4, plot.top - 6, INK.dim);
    },
    [tick, kappa, start],
  );

  return (
    <DemoFrame embedId="coupled-pendulums">
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[330px] w-full" role="img" aria-label="Two pendulums joined by a spring, and the share of the energy each holds over time" />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => restart()} resetLabel="Start again">
          <ActionButton onClick={() => restart('one')}>Swing one</ActionButton>
          <ActionButton onClick={() => restart('together')}>Both together</ActionButton>
          <ActionButton onClick={() => restart('opposite')}>Both opposite</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Spring strength κ" value={kappa} displayValue={fmt(kappa, 1)} min={0.6} max={12} step={0.2} onValueChange={(v) => { setKappa(v); restart(); }} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(together / (2 * Math.PI), 3)} Hz`} label="together mode" />
          <DemoStat value={`${fmt(opposite / (2 * Math.PI), 3)} Hz`} label="opposite mode" />
          <DemoStat value={`${fmt(T, 2)} s`} label="energy crosses over in π/(ω_2 − ω_1)" tone="teal" />
          <DemoStat value={`${fmt(time.current, 1)} s`} label="time" />
        </div>
        <DemoCallout>
          {start === 'one' ? (
            <>
              Only one pendulum starts swinging, yet after {fmt(T, 1)} s (the dashed lines) {kappa <= 4 ? 'all' : 'almost all'} the energy is in the other. Starting one alone is half of each mode, and the two
              modes drift out of step at the beat rate ω<sub>2</sub> − ω<sub>1</sub>. Weaken the spring and the exchange slows down.
            </>
          ) : start === 'together' ? (
            <>Swinging together, the spring is never stretched, so each pendulum swings at its own frequency and the energy stays put. This is a normal mode.</>
          ) : (
            <>Swinging opposite, the spring adds to gravity’s pull and the pair swings faster, at {fmt(opposite / (2 * Math.PI), 2)} Hz, and again the energy stays put: the other normal mode.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>left pendulum</Key>
          <Key colour={INK.other}>right pendulum</Key>
          <Key colour={INK.exact} dashed>
            predicted crossover times
          </Key>
        </Legend>
        <DemoNote>
          Small swings, so the motion is linear and given exactly by the two modes: x<sub>1</sub> = s cos ω<sub>1</sub> t + d cos ω<sub>2</sub> t and x<sub>2</sub> = s cos ω<sub>1</sub> t − d cos ω<sub>2</sub> t. Each pendulum alone swings
          0.8 times a second; κ is the spring’s stiffness divided by the bob’s mass, in s⁻², and the swings are drawn exaggerated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
