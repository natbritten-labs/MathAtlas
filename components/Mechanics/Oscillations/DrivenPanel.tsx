'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { rk4Step } from '@/lib/mechanics/integrators';
import {
  type DrivenOscillator,
  amplitudePeak,
  averagePower,
  drivenDerivative,
  lockInAdd,
  lockInResult,
  measureSteadyResponse,
  newLockIn,
  steadyAmplitude,
  steadyPhaseLag,
} from '@/lib/mechanics/oscillators';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, Trace, block, clamp, drawSpring, drawStrip, line, useRedraw, useStepBudget } from './shared';

/**
 * A mass on a spring whose support is moved up and down by a motor. The
 * live simulation (RK4, because there is friction and a drive) is measured
 * cycle by cycle with a lock-in, and the measurements are plotted over the
 * exact resonance and phase curves. "Sweep" fills the plots by running the
 * same measurement at many frequencies, a few milliseconds at a time.
 */

const MASS = 1; // kg
const STIFFNESS = 40; // N/m
export const OMEGA0 = Math.sqrt(STIFFNESS / MASS);
export const F0 = OMEGA0 / (2 * Math.PI);

const H = 1 / 480;
const WINDOW = 8;
const Q_VALUES = [40, 30, 20, 15, 10, 8, 6, 5, 4, 3, 2, 1.5, 1];
const F_MIN = 0.2;
const F_MAX = 2.4;

/** Frequencies for the automatic sweep: every 0.1 Hz, and every 0.02 Hz near the natural frequency. */
const SWEEP: number[] = (() => {
  const set = new Set<number>();
  for (let i = 2; i <= 24; i++) set.add(i / 10);
  for (let i = 40; i <= 60; i++) set.add(i / 50);
  return [...set].sort((a, b) => a - b);
})();

interface Point {
  f: number;
  ratio: number;
  lag: number;
}

interface Cycle {
  amplitude: number;
  lag: number;
  powerIn: number;
  powerOut: number;
}

type Chart = 'motion' | 'power';
const CHARTS: { value: Chart; label: string }[] = [
  { value: 'motion', label: 'Chart: motion' },
  { value: 'power', label: 'Chart: power' },
];

const freshSim = () => ({
  y: [0, 0],
  t: 0,
  phase: 0,
  acc: newLockIn(),
  workIn: 0,
  workOut: 0,
  cycle: null as Cycle | null,
  steady: 0,
});

export function DrivenPanel() {
  const [frequency, setFrequency] = useState(1);
  const [qIndex, setQIndex] = useState(4);
  const [driveMm, setDriveMm] = useState(10);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [chart, setChart] = useState<Chart>('motion');
  const [points, setPoints] = useState<Point[]>([]);
  const [sweepAt, setSweepAt] = useState(-1); // index into SWEEP, or −1 when idle
  const [tick, redraw] = useRedraw();

  const sim = useRef(freshSim());
  const trace = useRef(new Trace(4));
  const sampled = useRef(0);
  const budget = useStepBudget(H);

  const q = Q_VALUES[qIndex];
  const drive = driveMm / 1000;
  const p: DrivenOscillator = { omega0: OMEGA0, gamma: OMEGA0 / q, drive };
  const omega = 2 * Math.PI * frequency;
  const peak = amplitudePeak(p);
  const formulaAmplitude = steadyAmplitude(p, omega);
  const formulaLag = steadyPhaseLag(p, omega);

  const addPoint = (point: Point) =>
    setPoints((list) => [...list.filter((other) => Math.abs(other.f - point.f) > 0.006), point]);

  const step = (steps: number) => {
    const s = sim.current;
    const f = drivenDerivative(p, omega, s.phase);
    for (let i = 0; i < steps; i++) {
      // Measure over exactly one cycle of the drive: split the step in which the phase passes 2π.
      const before = s.phase + omega * H * i;
      const after = before + omega * H;
      const support = drive * Math.cos(before);
      const pushPower = STIFFNESS * support * s.y[1];
      const lossPower = MASS * p.gamma * s.y[1] * s.y[1];
      const turn = Math.floor(after / (2 * Math.PI)) > Math.floor(before / (2 * Math.PI));
      const part = turn ? (Math.ceil(before / (2 * Math.PI)) * 2 * Math.PI - before) / (omega * H) : 1;
      lockInAdd(s.acc, s.y[0], before, H * part);
      s.workIn += pushPower * H * part;
      s.workOut += lossPower * H * part;
      if (turn) {
        const result = lockInResult(s.acc);
        const cycle: Cycle = {
          amplitude: result.amplitude,
          // While the transient lasts the lag can stray past 180°; keep it continuous there.
          lag: result.phaseLag < -Math.PI / 2 ? result.phaseLag + 2 * Math.PI : result.phaseLag,
          powerIn: s.workIn / s.acc.time,
          powerOut: s.workOut / s.acc.time,
        };
        const settled =
          s.cycle !== null &&
          Math.abs(cycle.amplitude - s.cycle.amplitude) < 0.003 * cycle.amplitude &&
          Math.abs(cycle.lag - s.cycle.lag) < 0.003;
        s.steady = settled ? s.steady + 1 : 0;
        s.cycle = cycle;
        if (s.steady >= 2) addPoint({ f: frequency, ratio: cycle.amplitude / drive, lag: cycle.lag });
        s.acc = newLockIn();
        lockInAdd(s.acc, s.y[0], before, H * (1 - part));
        s.workIn = pushPower * H * (1 - part);
        s.workOut = lossPower * H * (1 - part);
      }
      if (++sampled.current % 4 === 0) trace.current.push(s.t, support, s.y[0], pushPower, lossPower);
      s.y = rk4Step(f, i * H, s.y, H);
      s.t += H;
    }
    s.phase += omega * H * steps;
    redraw();
  };
  useAnimationLoop((dt) => step(budget(dt * (slow ? 0.25 : 1))), running);

  useChunkedLoop(
    () => {
      const f = SWEEP[sweepAt];
      const measured = measureSteadyResponse(p, 2 * Math.PI * f, MASS, { settle: 9, cycles: 2, stepsPerCycle: 120 });
      addPoint({ f, ratio: measured.amplitude / drive, lag: measured.phaseLag });
      if (sweepAt + 1 >= SWEEP.length) return false;
      setSweepAt(sweepAt + 1);
    },
    sweepAt >= 0,
    { budgetMs: 10, onDone: () => setSweepAt(-1) },
  );

  const unsettle = () => {
    sim.current.steady = 0;
    sim.current.cycle = null;
  };
  const reset = () => {
    sim.current = freshSim();
    trace.current.clear();
    redraw();
  };

  const s = sim.current;
  const support = drive * Math.cos(s.phase);
  const cycle = s.cycle;
  const r = frequency / F0;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const sw = Math.min(150, width * 0.34);
      const cx = sw / 2 + 4;
      const ppm = Math.min(80 / Math.max(peak.amplitude, drive), 20 / drive);
      const supportY = 62 - support * ppm;
      const restY = 178;
      const massY = restY - s.y[0] * ppm;
      // The motor: a wheel whose crank pin lifts and lowers the support.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, 22, 13, 0, 2 * Math.PI);
      ctx.stroke();
      const pinX = cx + 9 * Math.sin(s.phase);
      const pinY = 22 - 9 * Math.cos(s.phase);
      disc(ctx, pinX, pinY, 2.5, INK.other);
      line(ctx, pinX, pinY, cx, supportY, INK.other, 1.5);
      line(ctx, cx - 22, supportY, cx + 22, supportY, INK.other, 3);
      line(ctx, 6, 62, sw - 2, 62, INK.muted, 1, [2, 4]);
      line(ctx, 6, restY, sw - 2, restY, INK.muted, 1, [2, 4]);
      drawSpring(ctx, cx, supportY, cx, massY - 14, 9, 8);
      block(ctx, cx - 20, massY - 14, 40, 28, INK.body, INK.bodySoft);
      label(ctx, '1 kg', cx, massY, INK.text, 'center');
      arrow(ctx, cx + 30, massY, 0, clamp(-s.y[1] * ppm * 0.12, -60, 60), INK.velocity, 2);
      arrow(ctx, cx - 30, massY, 0, clamp((-support / drive) * 28, -28, 28), INK.force, 3);
      label(ctx, 'motor', cx + 18, 12, INK.dim, 'left');
      // A scale bar.
      const cm = [0.5, 1, 2, 5, 10, 20, 50].find((value) => (value / 100) * ppm >= 16) ?? 50;
      const bar = (cm / 100) * ppm;
      line(ctx, 10, height - 40, 10, height - 40 - bar, INK.accent, 2);
      label(ctx, `${cm} cm`, 16, height - 40 - bar / 2, INK.accent, 'left');
      label(ctx, `t = ${fixed(s.t, 1)} s`, 8, height - 14, INK.text, 'left');

      const box = { x: sw + 12, y: 8, w: width - sw - 20, h: height - 34 };
      if (chart === 'motion') {
        const scale = Math.max(peak.amplitude, drive) * 1.08;
        drawStrip(ctx, box, trace.current, Math.max(WINDOW, s.t), WINDOW, [
          { channel: 0, colour: INK.other, scale, name: 'support' },
          { channel: 1, colour: INK.body, scale, name: 'mass', width: 2 },
        ]);
      } else {
        const scale = STIFFNESS * drive * OMEGA0 * peak.amplitude * 1.08;
        drawStrip(ctx, box, trace.current, Math.max(WINDOW, s.t), WINDOW, [
          { channel: 3, colour: INK.heat, scale, name: 'lost to friction' },
          { channel: 2, colour: INK.force, scale, name: 'from the push', width: 2 },
        ]);
      }
    },
    [tick, frequency, qIndex, driveMm, chart],
  );

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const top = Math.max(2, q * 1.15);
      const amp = makePlot(width, height, [0, 2.5], [0, top], { left: 46, right: 12, top: 12, bottom: height - 180 });
      const phase = makePlot(width, height, [0, 2.5], [0, 180], { left: 46, right: 12, top: 196, bottom: 38 });
      const ticks = [0, 0.5, 1, 1.5, 2, 2.5];
      const step5 = top <= 4 ? 1 : top <= 10 ? 2 : top <= 25 ? 5 : 10;
      const yTicks: number[] = [];
      for (let v = 0; v <= top; v += step5) yTicks.push(v);
      drawAxes(ctx, amp, ticks, yTicks, { yLabel: 'swing ÷ shake', fmtX: () => '' });
      drawAxes(ctx, phase, ticks, [0, 90, 180], {
        xLabel: 'drive frequency (Hz)',
        yLabel: 'lag',
        fmtY: (value) => `${value}°`,
        fmtX: (value) => fixed(value, 1),
      });
      const ampCurve: [number, number][] = [];
      const lagCurve: [number, number][] = [];
      for (let f = 0.02; f <= 2.5; f += 0.005) {
        const w = 2 * Math.PI * f;
        ampCurve.push([f, steadyAmplitude(p, w) / drive]);
        lagCurve.push([f, steadyPhaseLag(p, w) / DEG]);
      }
      for (const plot of [amp, phase]) {
        line(ctx, plot.x(F0), plot.top, plot.x(F0), plot.top + plot.height, INK.muted, 1, [2, 4]);
        line(ctx, plot.x(frequency), plot.top, plot.x(frequency), plot.top + plot.height, INK.accent, 1, [4, 4]);
      }
      label(ctx, 'natural frequency', amp.x(F0) + 5, amp.top + 9, INK.dim, 'left');
      drawCurve(ctx, amp, [[0, 1], [2.5, 1]], INK.muted, 1, [2, 4]);
      drawCurve(ctx, amp, ampCurve, INK.exact, 2, [6, 3]);
      drawCurve(ctx, phase, lagCurve, INK.exact, 2, [6, 3]);
      for (const point of points) {
        disc(ctx, amp.x(point.f), amp.y(Math.min(point.ratio, top)), 3, INK.other);
        disc(ctx, phase.x(point.f), phase.y(point.lag / DEG), 3, INK.other);
      }
      if (cycle) {
        for (const [plot, value] of [[amp, Math.min(cycle.amplitude / drive, top)], [phase, clamp(cycle.lag / DEG, 0, 180)]] as const) {
          ctx.strokeStyle = INK.body;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(plot.x(frequency), plot.y(value), 6, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
    },
    [tick, points, frequency, qIndex, driveMm],
  );

  const mm = (value: number) => `${fixed(value * 1000, 1)} mm`;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[290px] w-full"
          role="img"
          aria-label={`A 1 kilogram mass hanging from a spring whose support a motor moves up and down by ${driveMm} millimetres at ${fixed(frequency, 2)} hertz, with a chart of the support and the mass against time. The steady swing of the mass is ${fixed(formulaAmplitude * 1000, 1)} millimetres, lagging the support by ${fixed(formulaLag / DEG, 0)} degrees.`}
        />
        <canvas
          ref={plotRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`Two plots against drive frequency. Above, the steady swing of the mass divided by the shake of the support: a peak of about ${fixed(q, 1)} at the natural frequency of ${fixed(F0, 2)} hertz. Below, the phase lag, rising from 0 through 90 degrees at the natural frequency to 180 degrees.`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((value) => !value)}
          onStep={() => step(16)}
          onReset={reset}
          resetLabel="Start from rest"
          slow={slow}
          onSlow={setSlow}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setSweepAt(0)} disabled={sweepAt >= 0}>
            {sweepAt >= 0 ? `Sweeping… ${sweepAt + 1} of ${SWEEP.length}` : 'Sweep all frequencies'}
          </ActionButton>
          <ActionButton onClick={() => setPoints([])} disabled={sweepAt >= 0 || points.length === 0}>
            Clear the points
          </ActionButton>
          <OptionGroup options={CHARTS} value={chart} onValueChange={setChart} aria-label="What the strip chart shows" />
        </div>
        <LabeledSlider
          label="Drive frequency"
          value={frequency}
          displayValue={`${fixed(frequency, 2)} Hz (${fixed(r, 2)} × natural)`}
          min={F_MIN}
          max={F_MAX}
          step={0.01}
          onValueChange={(value) => {
            setFrequency(value);
            unsettle();
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Damping (friction)"
            value={qIndex}
            displayValue={`γ = ${fixed(p.gamma, 2)} s⁻¹, Q = ${q}`}
            min={0}
            max={Q_VALUES.length - 1}
            step={1}
            onValueChange={(value) => {
              setQIndex(value);
              setPoints([]);
              setSweepAt(-1);
              unsettle();
            }}
          />
          <LabeledSlider
            label="Shake of the support"
            value={driveMm}
            displayValue={`± ${driveMm} mm`}
            min={2}
            max={20}
            step={1}
            onValueChange={(value) => {
              setDriveMm(value);
              unsettle();
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cycle ? mm(cycle.amplitude) : '—'} label="swing of the mass, measured over the last cycle" tone="orange" />
          <DemoStat value={mm(formulaAmplitude)} label="steady swing, from the formula" tone="teal" />
          <DemoStat value={cycle ? `${fixed(cycle.lag / DEG, 1)}°` : '—'} label="lag behind the support, measured" tone="orange" />
          <DemoStat value={`${fixed(formulaLag / DEG, 1)}°`} label="lag, from the formula" tone="teal" />
          <DemoStat value={`${fixed(F0, 3)} Hz`} label="natural frequency, √(k/m) ÷ 2π" />
          <DemoStat value={`${q}`} label="quality factor Q = ω_0/γ" />
          <DemoStat value={`${fixed(peak.amplitude / drive, 2)} × shake`} label={`tallest steady swing (${mm(peak.amplitude)}): about Q`} tone="teal" />
          <DemoStat value={`${fixed(F0 / q, 3)} Hz`} label="width of the peak at half power, f_0/Q" tone="teal" />
          <DemoStat value={cycle ? `${fixed(cycle.powerIn * 1000, 2)} mW` : '—'} label="average power from the push, last cycle" tone="rose" />
          <DemoStat value={cycle ? `${fixed(cycle.powerOut * 1000, 2)} mW` : '—'} label="average power lost to friction, last cycle" tone="amber" />
          <DemoStat value={`${fixed(averagePower(p, omega, MASS) * 1000, 2)} mW`} label="both, in the steady state (formula)" tone="teal" />
          <DemoStat value={`${fixed(support * 1000, 1)} mm`} label="where the support is now" tone="emerald" />
        </div>
        <DemoCallout>
          {r < 0.4 ? (
            <>
              Slow shaking: the spring hardly stretches, and the mass simply rides up and down with the support, by
              nearly the same amount and only {fixed(formulaLag / DEG, 0)}° behind it.
            </>
          ) : r > 1.9 ? (
            <>
              Fast shaking: the mass cannot keep up. It moves much less than the support does, and what motion it has
              runs {fixed(formulaLag / DEG, 0)}° behind (180° would be exactly opposite).
            </>
          ) : Math.abs(formulaLag / DEG - 90) <= 25 && Math.abs(r - 1) < 0.15 ? (
            <>
              Resonance. The mass runs {fixed(formulaLag / DEG, 0)}° behind the support, close to a quarter of a cycle,
              so the push is in the direction the mass is already moving almost all the time (on the power chart the
              rose curve hardly dips below zero). Every cycle adds energy until friction removes it as fast as the
              motor supplies it.
            </>
          ) : (
            <>
              {r < 1 ? 'Below' : 'Above'} the natural frequency: the steady swing is{' '}
              {fixed(formulaAmplitude / drive, 2)} times the shake. For part of each cycle the push opposes the motion
              and takes energy back out (on the power chart the rose curve dips below zero), which limits how far the
              swing can grow.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.other}>support, and measured points</Key>
          <Key colour={INK.body}>the mass</Key>
          <Key colour={INK.exact} dashed>
            formula
          </Key>
          <Key colour={INK.force}>push, k × support position</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          A 1 kg mass on a 40 N/m spring. “The push” is the extra spring force the moved support applies, k times the
          support’s displacement; friction is taken as proportional to speed. Simulated with fourth-order Runge–Kutta
          at 480 steps a second. A lime point appears once successive cycles agree to 0.3% and is refreshed every cycle
          after that; with light damping the last few per cent of the climb take a while, as the orange ring shows. The
          peak’s height is close to Q, and its width to f<sub>0</sub>/Q, only when the damping is light.
        </DemoNote>
      </DemoControls>
    </>
  );
}
