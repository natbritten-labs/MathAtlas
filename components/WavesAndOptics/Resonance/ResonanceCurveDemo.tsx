'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drivenAmplitude, drivenPhaseLag, halfPowerPoints, resonantFrequency, rk4, simulateDrivenAmplitude, type State } from '@/lib/waves/oscillators';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A driven, damped oscillator x'' + γx' + ω₀²x = f cos ωt. The live simulation shows the
 * transient settling into steady motion at the drive frequency; each "Measure" runs a separate
 * simulation to steady state and plots its amplitude on the resonance curve.
 */

const W0 = 1;
const H = 1 / 120;
const SPEED = 6; // simulated time units per second

export function ResonanceCurveDemo() {
  const [omega, setOmega] = useState(0.7);
  const [Q, setQ] = useState(8);
  const [running, setRunning] = useState(true);
  const [points, setPoints] = useState<{ w: number; a: number }[]>([]);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef({ s: [0, 0] as State, t: 0, trace: [] as [number, number, number][] });
  const carry = useRef(0);
  const gamma = W0 / Q;

  const restart = () => {
    sim.current = { s: [0, 0], t: 0, trace: [] };
    redraw();
  };

  useSimLoop(
    (dt) => {
      carry.current += dt * SPEED;
      const s = sim.current;
      while (carry.current >= H) {
        carry.current -= H;
        s.s = rk4((x, v, t) => -W0 * W0 * x - gamma * v + 0.1 * Math.cos(omega * t), s.s, s.t, H);
        s.t += H;
        s.trace.push([s.t, s.s[0], 0.1 * Math.cos(omega * s.t)]);
      }
      if (s.trace.length > 2400) s.trace.splice(0, s.trace.length - 2400);
      redraw();
    },
    running,
    box,
  );

  const measure = (w: number) => {
    const a = simulateDrivenAmplitude(W0, gamma, w, 0.1);
    setPoints((p) => [...p.filter((q) => Math.abs(q.w - w) > 1e-6).slice(-60), { w, a }]);
  };

  const sweep = () => {
    const ws: number[] = [];
    for (let w = 0.3; w <= 1.7 + 1e-9; w += 0.05) ws.push(Number(w.toFixed(2)));
    setPoints(ws.map((w) => ({ w, a: simulateDrivenAmplitude(W0, gamma, w, 0.1) })));
  };

  const half = halfPowerPoints(W0, gamma);
  const peak = drivenAmplitude(W0, gamma, resonantFrequency(W0, gamma), 0.1);
  const traceRef = useCanvas(
    (ctx, width, height) => {
      const tr = sim.current.trace;
      const t1 = tr.length ? tr[tr.length - 1][0] : 0;
      const span = 60;
      const plot = makePlot(width, height, [t1 - span, t1], [-1.1, 1.1], { left: 12, right: 12, top: 18, bottom: 12 });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.grid);
      const scale = 1 / Math.max(peak, 0.2);
      drawCurve(ctx, plot, tr.map(([t, , d]) => [t, d * 6] as [number, number]), INK.drive, 1.2);
      drawCurve(ctx, plot, tr.map(([t, x]) => [t, x * scale] as [number, number]), INK.wave, 2);
      label(ctx, 'response (fuchsia) and drive (rose), last 60 time units', 12, 9, INK.dim);
    },
    [tick, Q],
  );

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const amax = Math.max(peak, 0.15) * 1.1;
      const plot = makePlot(width, height, [0, 2], [0, amax], { left: 46, right: 12, top: 12, bottom: 42 });
      const yt = [0, amax / 4, amax / 2, (3 * amax) / 4];
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], yt, { xLabel: 'drive frequency ÷ natural frequency', fmtY: (v) => fmt(v, 2) });
      const curve: [number, number][] = [];
      for (let j = 1; j <= 400; j++) {
        const w = (2 * j) / 400;
        curve.push([w, drivenAmplitude(W0, gamma, w, 0.1)]);
      }
      drawCurve(ctx, plot, curve, INK.exact, 2);
      // Half-power width.
      if (half) {
        const y = plot.y(peak / Math.SQRT2);
        line(ctx, plot.x(half[0]), y, plot.x(half[1]), y, INK.energy, 2);
      }
      line(ctx, plot.x(omega), plot.top, plot.x(omega), plot.top + plot.height, INK.wave, 1, [4, 4]);
      for (const p of points) disc(ctx, plot.x(p.w), plot.y(p.a), 4, INK.measured);
      label(ctx, 'amplitude', plot.left + 6, plot.top + 8, INK.dim);
    },
    [points, Q, omega],
  );

  const steady = drivenAmplitude(W0, gamma, omega, 0.1);
  const lag = drivenPhaseLag(W0, gamma, omega);
  const fwhm = half ? half[1] - half[0] : NaN;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={traceRef} className="h-[150px] w-full" role="img" aria-label="The driven oscillator's displacement and the driving force against time" />
          <canvas ref={curveRef} className="h-[240px] w-full" role="img" aria-label={`Resonance curve for Q = ${Q}, with your measured amplitudes marked`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={restart} resetLabel="Start from rest">
          <ActionButton primary onClick={() => measure(omega)}>
            Measure at this frequency
          </ActionButton>
          <ActionButton onClick={sweep}>Sweep 0.3 to 1.7</ActionButton>
          <ActionButton onClick={() => setPoints([])}>Clear points</ActionButton>
        </PlayButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Drive frequency ω/ω_0"
            value={omega}
            displayValue={fmt(omega, 2)}
            min={0.1}
            max={2}
            step={0.01}
            onValueChange={(v) => {
              setOmega(v);
              restart();
            }}
          />
          <LabeledSlider
            label="Quality factor Q"
            value={Q}
            displayValue={fmt(Q, 0)}
            min={1}
            max={40}
            step={1}
            onValueChange={(v) => {
              setQ(v);
              setPoints([]);
              restart();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(steady / 0.1, 2)} label="steady amplitude ÷ static stretch" tone="teal" />
          <DemoStat value={`${fmt((lag * 180) / Math.PI, 0)}°`} label="response lags the drive by" />
          <DemoStat value={fmt(fwhm, 3)} label="half-power width (green bar)" tone="emerald" />
          <DemoStat value={fmt(W0 / fwhm, 1)} label="ω_0 ÷ width: Q again" tone="amber" />
        </div>
        <DemoCallout>
          {omega === 1 ? (
            <>
              Driven at its natural frequency, the mass swings Q = {Q} times as far as a steady push of the same strength would move it, and it lags the drive by a quarter cycle: the push is always
              in step with the velocity, so it adds energy on every swing until friction takes it out as fast.
            </>
          ) : Math.abs(omega - 1) < 0.75 / Q ? (
            <>
              Close to resonance: {fmt(steady / 0.1, 1)} times the static stretch, against {Q} at ω = ω<sub>0</sub>. The lag of {fmt((lag * 180) / Math.PI, 0)}° is changing fast here. Within a band about 1/Q
              wide it swings from nearly in step to nearly opposite.
            </>
          ) : omega < 1 ? (
            <>
              Driven slowly, the mass more or less follows the force (a lag of {fmt((lag * 180) / Math.PI, 0)}°). The first few swings mix the drive frequency with the natural
              one, a transient that dies away at the damping rate. Move the drive towards 1.
            </>
          ) : (
            <>
              Driven faster than it likes to swing, the mass cannot keep up: the amplitude falls and it moves more and more against the force ({fmt((lag * 180) / Math.PI, 0)}° behind).
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>steady-state amplitude, exact</Key>
          <Key colour={INK.measured} dot>
            measured by simulation
          </Key>
          <Key colour={INK.energy}>half-power width</Key>
        </Legend>
        <DemoNote>
          Units with natural frequency ω<sub>0</sub> = 1 and force per unit mass 0.1. Each measurement simulates the oscillator from rest with fourth-order Runge–Kutta, waits until the
          transient has decayed by e<sup>12</sup>, then records the largest displacement over three drive cycles. The width is the distance between the two frequencies where the power,
          amplitude squared, is half its peak.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
