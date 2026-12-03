'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { bathFriction, createLagTracker, createThinBath, lagPoints, pushSample, runningIntegral, stepThinBath } from '@/lib/thermo/brownian';
import { errorDot, line, useGasLoop, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { GRAIN } from './shared';

/** How a grain forgets: a kick dies away just as its own chance fluctuations do. */

interface Setup {
  T: number;
  contact: number;
  M: number;
  /** Size of a kick, in thermal speeds. */
  kick: number;
}
const DEFAULT: Setup = { T: 1, contact: 0.08, M: 12, kick: 1.5 };
const PER_TAU = 8;
const LAGS = Array.from({ length: 41 }, (_, i) => i); // to five memory times
const KICKS = 6000;
const SAMPLES = 120_000;
const TRACE = 10; // memory times shown

function make(setup: Setup, seed: number) {
  const options = { n: 240, side: 1, contact: setup.contact, M: setup.M, T: setup.T };
  const live = createThinBath({ ...options, seed });
  const tau = setup.M / bathFriction(live);
  return {
    seed,
    tau,
    live,
    trace: [] as [number, number][],
    kickedAt: [] as number[],
    quiet: createThinBath({ ...options, seed: seed + 1000 }),
    tracker: createLagTracker('correlation', tau / PER_TAU, LAGS),
    samples: 0,
    kicked: createThinBath({ ...options, seed: seed + 2000 }),
    kicks: 0,
    kickSum: new Float64Array(LAGS.length),
    kickSquares: new Float64Array(LAGS.length),
  };
}

export function ForgetPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(DEFAULT, 1);
  const s = sim.current;
  const { T, M } = setup;
  const thermal = Math.sqrt(T / M);
  const friction = M / s.tau;
  const KICK = setup.kick * thermal;

  const step = (h: number) => {
    stepThinBath(s.live, h);
    s.trace.push([s.live.t, s.live.VX]);
    while (s.trace.length > 2 && s.trace[0][0] < s.live.t - TRACE * s.tau) s.trace.shift();
    s.kickedAt = s.kickedAt.filter((t) => t > s.live.t - TRACE * s.tau);
  };
  // One memory time lasts about 0.7 s.
  const { tick, advance, redraw } = useGasLoop(step, running && visible, s.tau / 0.7, s.tau / 60);

  const [measuring, setMeasuring] = useState(true);
  useChunkedLoop(
    (budget) => {
      const v = sim.current;
      if (!v) return false;
      const deadline = performance.now() + budget;
      const dt = v.tau / PER_TAU;
      while (performance.now() < deadline) {
        for (let k = 0; k < 40 && v.samples < SAMPLES; k++) {
          stepThinBath(v.quiet, dt);
          pushSample(v.tracker, v.quiet.VX, v.quiet.VY);
          v.samples++;
        }
        if (v.kicks < KICKS) {
          const sign = v.kicks % 2 ? 1 : -1;
          v.kicked.VX += sign * KICK;
          for (let k = 0; k < LAGS.length; k++) {
            if (k > 0) stepThinBath(v.kicked, dt);
            const left = (sign * v.kicked.VX) / KICK;
            v.kickSum[k] += left;
            v.kickSquares[k] += left * left;
          }
          v.kicks++;
        }
        if (v.samples >= SAMPLES && v.kicks >= KICKS) return false;
      }
      return true;
    },
    measuring && visible,
    { budgetMs: 5, onDone: () => setMeasuring(false) },
  );

  const rebuild = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    setSetup(next);
    sim.current = make(next, s.seed + 1);
    setMeasuring(true);
    redraw();
  };
  const kick = (sign: 1 | -1) => {
    s.live.VX += sign * KICK;
    s.kickedAt.push(s.live.t);
    setRunning(true);
    redraw();
  };

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const now = s.live.t;
      const span = TRACE * s.tau;
      const plot = makePlot(w, h, [now - span, now], [-4.5 * thermal, 4.5 * thermal], { left: 46, right: 14, top: 12, bottom: 24 });
      drawAxes(ctx, plot, [], [-3 * thermal, 0, 3 * thermal], { yLabel: 'velocity', fmtY: (v) => sig(v, 2) });
      ctx.fillStyle = 'rgba(45, 212, 191, 0.1)';
      ctx.fillRect(plot.left, plot.y(thermal), plot.width, plot.y(-thermal) - plot.y(thermal));
      for (const t of s.kickedAt) line(ctx, plot.x(t), plot.top, plot.x(t), plot.top + plot.height, INK.other, 1.5, [4, 4]);
      drawCurve(ctx, plot, s.trace, GRAIN, 1.75);
      label(ctx, `the last ${TRACE} memory times of one grain`, plot.left + plot.width / 2, plot.top + plot.height + 14, INK.dim, 'center');
      const last = s.trace[s.trace.length - 1];
      if (last) disc(ctx, plot.x(last[0]), clamp(plot.y(last[1]), plot.top, plot.top + plot.height), 4, GRAIN);
    },
    [tick, setup],
  );

  const correlation = lagPoints(s.tracker);
  const variance = T / M;
  const kicks = s.kicks;
  const kickMeans = LAGS.map((k): [number, number] => {
    if (kicks < 10 || k % 4 !== 0) return [NaN, NaN];
    const mean = s.kickSum[k] / kicks;
    return [mean, Math.sqrt(Math.max(0, s.kickSquares[k] / kicks - mean * mean) / (kicks - 1))];
  });

  const decayRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 5], [-0.15, 1.15], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], [0, 0.5, 1], { xLabel: 'time later, memory times τ', yLabel: 'share remembered', fmtY: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, Array.from({ length: 80 }, (_, i) => [(5 * i) / 79, Math.exp((-5 * i) / 79)]), INK.exact, 2, [6, 4]);
      correlation.forEach((p, i) => {
        if (i % 2 === 0) errorDot(ctx, plot, p.t / s.tau, p.mean / variance, p.error / variance, INK.measured, 3);
      });
      kickMeans.forEach(([m, e], k) => errorDot(ctx, plot, k / PER_TAU, m, e, INK.other, 4.5));
    },
    [tick, setup, measuring],
  );
  const integral = runningIntegral(correlation.map((p) => p.mean), s.tau / PER_TAU);
  const D = T / friction;
  const kuboRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 5], [0, 1.4], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], [0, 0.5, 1], { xLabel: 'area up to this time, memory times τ', yLabel: 'area ÷ (kT/ζ)', fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.left, plot.y(1), plot.left + plot.width, plot.y(1), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, Array.from({ length: 60 }, (_, i) => [(5 * i) / 59, 1 - Math.exp((-5 * i) / 59)]), INK.exact, 1.5, [2, 4]);
      if (correlation.length > 1) drawCurve(ctx, plot, integral.map((v, i) => [i / PER_TAU, v / D]), INK.measured, 2.5);
      label(ctx, 'D = kT/ζ', plot.left + 8, plot.y(1) - 12, INK.exact);
    },
    [tick, setup, measuring],
  );

  const kubo = correlation.length === LAGS.length ? integral[LAGS.length - 1] : NaN;
  const progress = Math.round((50 * s.samples) / SAMPLES + (50 * kicks) / KICKS);
  const [kept, keptError] = kickMeans[PER_TAU];
  const fadedAt = correlation[PER_TAU];

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={traceRef} className="h-[190px] w-full" role="img" aria-label="Velocity of a grain against time, with kicks." />
        <div className="grid md:grid-cols-2">
          <canvas ref={decayRef} className="h-[240px] w-full" role="img" aria-label="How a kick, and a chance fluctuation, die away." />
          <canvas ref={kuboRef} className="h-[240px] w-full" role="img" aria-label="The running area under the velocity correlation." />
        </div>
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => rebuild({})}>
          <ActionButton primary onClick={() => kick(1)}>
            Kick it up
          </ActionButton>
          <ActionButton onClick={() => kick(-1)}>Kick it down</ActionButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature" value={T} displayValue={`kT = ${fixed(T, 1)}`} min={0.3} max={2} step={0.1} onValueChange={(v) => rebuild({ T: v })} tone="rose" />
          <LabeledSlider label="Mass of the grain" value={M} displayValue={`${M} discs’ worth`} min={6} max={40} onValueChange={(v) => rebuild({ M: v })} tone="amber" />
          <LabeledSlider label="Contact distance" value={setup.contact} displayValue={fixed(setup.contact, 2)} min={0.05} max={0.12} step={0.01} onValueChange={(v) => rebuild({ contact: v })} tone="amber" />
          <LabeledSlider label="Strength of a kick" value={setup.kick} displayValue={`${fixed(setup.kick, 1)} thermal speeds`} min={1} max={4} step={0.5} onValueChange={(v) => rebuild({ kick: v })} tone="emerald" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(keptError) ? `${fixed(kept, 2)} ± ${fixed(keptError, 2)}` : '—'} label={`of a kick left after τ, ${kicks.toLocaleString('en-US')} kicks; 1/e = 0.37`} tone="emerald" />
          <DemoStat value={fadedAt && fadedAt.error > 0 ? `${fixed(fadedAt.mean / variance, 2)} ± ${fixed(fadedAt.error / variance, 2)}` : '—'} label="correlation of its own velocity left after τ, nobody kicking" />
          <DemoStat value={Number.isFinite(kubo) ? sig(kubo, 3) : '—'} label={`diffusion constant: area under the correlation; kT/ζ = ${sig(D, 3)}`} />
          <DemoStat value={measuring ? `${progress}%` : 'done'} label={`measured behind the scenes; τ = M/ζ = ${sig(s.tau, 2)}`} tone="teal" />
        </div>
        <DemoCallout>
          The white points watch a grain that nobody touches: how much of its velocity now is left, on average, a while later? The green points are another grain, kicked again and again. {setup.kick <= 2
            ? 'They lie on one curve. A grain cannot tell a velocity it was given from one it came by.'
            : 'A kick this hard fades a little faster: the grain is no longer slow beside the discs, and drag grows faster than its speed. The rule is for small disturbances, such as chance makes.'}
        </DemoCallout>
        <Legend>
          <Key colour={GRAIN}>velocity of one grain, along one axis</Key>
          <Key colour={INK.measured}>correlation left to itself, and its area</Key>
          <Key colour={INK.other}>average after a kick</Key>
          <Key colour={INK.exact} dashed>
            <span>
              e<sup>−t/τ</sup>; kT/ζ
            </span>
          </Key>
        </Legend>
        <DemoNote>
          The collision simulation of the first tab, k = 1; the band is the thermal speed, √(kT/M), up and down. The predictions are thin-gas kinetic theory, good when the grain is much heavier than a disc, and off by several per cent for the
          lightest. Each jump in the trace is a collision. A kick is added to whatever the grain was doing, up and down by turns. Bars are one standard error.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
