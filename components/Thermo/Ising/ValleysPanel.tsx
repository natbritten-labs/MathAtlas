'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { FlipCounter, ISING_TC, type Measured, createLattice, magnetisation, meanFieldFreeEnergy, meanFieldMagnetisation, sweep, wallTension } from '@/lib/thermo/ising';
import { barrierFactor, magnetisationSteps } from '@/lib/thermo/ising-counting';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { clipped, power } from '../Boltzmann/shared';
import { useDistribution } from './runs';
import { DOWN, UNITS, UP, plusMinus, squareIn, useTile } from './shared';

/** The free energy of each magnetisation, and how long a finite lattice takes to change its mind. */

const SIZES = [4, 6, 8, 12, 16, 24].map((L) => ({ value: L, label: `${L} × ${L}` }));
const WAIT_SIZES = [4, 6, 8, 10, 12];
/** Exact barriers are worked out up to this size. */
const BARRIER_MAX = 8;
/** A flip is counted when m goes from beyond this on one side to beyond it on the other. */
const THRESHOLD = 0.4;
const T_LO = 1.6;
const T_HI = 4.5;
const SPEEDS = [
  { value: 2, label: 'Slow' },
  { value: 100, label: 'Fast' },
  { value: 400, label: 'Very fast' },
];
/** Give up on a size after this many flips, or this much work. */
const ENOUGH_FLIPS = 60;
const ENOUGH_TRIES = 3e7;
const TRACE = 500;

interface Wait {
  L: number;
  wait: Measured;
  flips: number;
  sweeps: number;
  barrier: number;
}

export function ValleysPanel() {
  const [L, setL] = useState(6);
  const [T, setT] = useState(1.9);
  const [speed, setSpeed] = useState(100);
  const [meanField, setMeanField] = useState(false);
  const [running, setRunning] = useState(true);
  const [timing, setTiming] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = useTile();
  const N = L * L;
  const exact = useDistribution(L, T, visible);
  const run = useRef<{ key: string; lat: ReturnType<typeof createLattice>; seen: Float64Array; samples: number; flips: FlipCounter; trace: [number, number][]; sweeps: number; settle: number } | null>(null);
  const seed = useRef(2);
  const key = `${L} ${T}`;
  if (run.current?.key !== key) {
    const kept = run.current?.lat.L === L ? run.current.lat : createLattice(L, seed.current, 'up');
    run.current = { key, lat: kept, seen: new Float64Array(N + 1), samples: 0, flips: new FlipCounter(THRESHOLD), trace: [], sweeps: 0, settle: 100 };
  }
  const s = run.current;
  const waits = useRef<{ T: number; done: Wait[]; job: { L: number; lat: ReturnType<typeof createLattice>; flips: FlipCounter; work: Generator<void, Float64Array> | null; barrier: number } | null }>({ T, done: [], job: null });
  if (waits.current.T !== T) waits.current = { T, done: [], job: null };

  const advance = (sweeps: number) => {
    const deadline = performance.now() + 9;
    for (; s.settle > 0; s.settle--) sweep(s.lat, { T });
    let m = 0;
    for (let k = 0; k < sweeps && performance.now() < deadline; k++) {
      sweep(s.lat, { T });
      m = magnetisation(s.lat);
      s.flips.add(m);
      s.seen[Math.round((N * (m + 1)) / 2)]++;
      s.samples++;
      s.sweeps++;
    }
    s.trace.push([s.sweeps, m]);
    if (s.trace.length > TRACE) s.trace.splice(0, s.trace.length - TRACE);
    redraw();
  };
  useAnimationLoop(() => advance(speed), running && visible && !timing);

  useChunkedLoop(
    (budget) => {
      const w = waits.current;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const next = WAIT_SIZES.find((size) => !w.done.some((d) => d.L === size));
        if (next === undefined) return false;
        w.job ??= { L: next, lat: createLattice(next, 40 + next, 'up'), flips: new FlipCounter(THRESHOLD), work: next <= BARRIER_MAX ? magnetisationSteps(next, T) : null, barrier: NaN };
        const { job } = w;
        if (job.work) {
          const { done, value } = job.work.next();
          if (done) {
            job.barrier = barrierFactor(value as Float64Array);
            job.work = null;
          }
          continue;
        }
        for (let k = 0; k < 50; k++) {
          sweep(job.lat, { T });
          job.flips.add(magnetisation(job.lat));
        }
        if (job.flips.flips >= ENOUGH_FLIPS || job.flips.samples * job.lat.N >= ENOUGH_TRIES) {
          w.done.push({ L: job.L, wait: job.flips.wait, flips: job.flips.flips, sweeps: job.flips.samples, barrier: job.barrier });
          w.job = null;
        }
      }
      redraw();
      return true;
    },
    timing && visible,
    { onDone: () => setTiming(false) },
  );

  const changeT = (next: number) => {
    setT(next);
    setTiming(false);
  };

  const latticeRef = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 14);
      tile.current.draw(ctx, s.lat.s, L, L, f.x, f.y, f.side, f.side);
    },
    [tick, L, T],
  );

  // The measured landscape, in bins when there are many values of m.
  const bin = Math.max(1, Math.round(N / 64));
  const landscape: [number, number][] = [];
  for (let u = 0; u <= N; u += bin) {
    let seen = 0;
    let values = 0;
    for (let k = u; k < Math.min(N + 1, u + bin); k++) {
      seen += s.seen[k];
      values++;
    }
    if (seen > 0) landscape.push([(2 * (u + (values - 1) / 2) - N) / N, -Math.log(seen / values / s.samples)]);
  }
  const floor = (points: [number, number][]) => Math.min(...points.map(([, f]) => f));
  const exactPoints = exact ? Array.from(exact, (p, u): [number, number] => [(2 * u - N) / N, -Math.log(p)]) : null;
  // One zero for both: the exact one if it is known.
  const zero = exactPoints ? floor(exactPoints) : landscape.length ? floor(landscape) : 0;

  const valleyRef = useCanvas(
    (ctx, w, h) => {
      const heights = (exactPoints ?? landscape).filter(([m]) => Math.abs(m) < 0.5).map(([, f]) => f - zero);
      const top = Math.min(40, Math.max(6, 1.35 * Math.max(0, ...heights)));
      const plot = makePlot(w, h, [-1.05, 1.05], [-0.04 * top, top], { left: 56, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [-1, -0.5, 0, 0.5, 1], niceTicks(0, top, 4), { xLabel: 'magnetisation m', yLabel: 'free energy F(m), kT', fmtX: (v) => fixed(v, Number.isInteger(v) ? 0 : 1), fmtY: (v) => sig(v, 3) });
      if (meanField) {
        const m0 = meanFieldMagnetisation(T);
        const f0 = meanFieldFreeEnergy(m0, T);
        drawCurve(ctx, plot, Array.from({ length: 201 }, (_, i): [number, number] => [-1 + i / 100, (N * (meanFieldFreeEnergy(-1 + i / 100, T) - f0)) / T]), INK.other, 1.75, [2, 3]);
      }
      if (exactPoints) drawCurve(ctx, plot, exactPoints.map(([m, f]): [number, number] => [m, f - zero]), INK.exact, 2, [6, 4]);
      clipped(ctx, plot, () => {
        for (const [m, f] of landscape) disc(ctx, plot.x(m), plot.y(f - zero), 2.5, INK.measured);
      });
      const m = magnetisation(s.lat);
      const here = (exactPoints ?? landscape).reduce((a, b) => (Math.abs(b[0] - m) < Math.abs(a[0] - m) ? b : a), [m, zero]);
      disc(ctx, plot.x(m), plot.y(Math.min(top, here[1] - zero)), 6, INK.accent);
      label(ctx, `−ln(share of time at each m), ${s.samples.toLocaleString('en-US')} sweeps`, plot.left + 4, 13, INK.dim, 'left', SMALL);
    },
    [tick, L, T, exact, meanField],
  );
  const traceRef = useCanvas(
    (ctx, w, h) => {
      const t1 = s.trace.length ? s.trace[s.trace.length - 1][0] : 1;
      const t0 = s.trace.length ? s.trace[0][0] : 0;
      const plot = makePlot(w, h, [t0, Math.max(t0 + 10, t1)], [-1.08, 1.08], { left: 56, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, Math.max(t0 + 10, t1), 3), [-1, 0, 1], { xLabel: 'sweeps', yLabel: 'm', fmtX: (v) => v.toLocaleString('en-US'), fmtY: (v) => fixed(v, 0) });
      drawCurve(ctx, plot, s.trace, INK.measured, 1.5);
    },
    [tick, L, T],
  );
  const waitRef = useCanvas(
    (ctx, w, h) => {
      const list = waits.current.done;
      const top = Math.max(5, ...list.flatMap((d) => [d.wait.value > 0 ? d.wait.value : d.sweeps, d.barrier].filter((v) => v > 0).map((v) => Math.ceil(Math.log10(v)))));
      const plot = makePlot(w, h, [3, 13], [0, top], { left: 56, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, WAIT_SIZES, Array.from({ length: top + 1 }, (_, i) => i), { xLabel: 'side of the lattice', yLabel: 'sweeps to turn over', fmtY: power });
      for (const d of list) {
        if (d.wait.value > 0) errorDot(ctx, plot, d.L, Math.log10(d.wait.value), d.wait.error / d.wait.value / Math.LN10, INK.measured, 4);
        else label(ctx, '> ' + d.sweeps.toLocaleString('en-US'), plot.x(d.L), plot.y(Math.log10(Math.max(1, d.sweeps))), INK.dim, 'center', SMALL);
      }
      drawCurve(ctx, plot, list.filter((d) => d.barrier > 0).map((d): [number, number] => [d.L, Math.log10(d.barrier)]), INK.exact, 2, [6, 4]);
      const job = waits.current.job;
      label(ctx, timing && job ? `waiting on ${job.L} × ${job.L}: ${job.flips.flips} flips` : list.length ? 'dots: measured; dashed: e^{barrier/kT}' : 'not measured yet at this temperature', plot.left + 4, 13, INK.dim, 'left', SMALL);
    },
    [tick, T, timing],
  );

  const { wait } = s.flips;
  const barrier = exact ? Math.log(barrierFactor(exact)) : NaN;
  const cold = T < ISING_TC;
  return (
    <div ref={watch}>
      <div className="grid sm:grid-cols-[2fr_3fr]" style={{ background: INK.background }}>
        <canvas ref={latticeRef} className="h-[220px] w-full sm:h-[260px]" role="img" aria-label={`The ${L} by ${L} lattice now.`} />
        <canvas ref={valleyRef} className="h-[260px] w-full" role="img" aria-label="Free energy against magnetisation: measured, and exact where it is known." />
        <canvas ref={traceRef} className="h-[220px] w-full" role="img" aria-label="Magnetisation against time." />
        <canvas ref={waitRef} className="h-[220px] w-full" role="img" aria-label="Time between flips against the size of the lattice, on a logarithmic scale." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SIZES} value={L} onValueChange={setL} aria-label="Size of the lattice" />
          <OptionGroup options={SPEEDS} value={speed} onValueChange={setSpeed} aria-label="Speed" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance(1)}
            onReset={() => {
              seed.current++;
              run.current = null;
              redraw();
            }}
            resetLabel="Run afresh"
          />
          <ActionButton onClick={() => setTiming(true)} disabled={timing || !cold || waits.current.done.length === WAIT_SIZES.length} primary>
            {timing ? 'Timing…' : 'Time the flips at five sizes'}
          </ActionButton>
          <ToggleButton pressed={meanField} onPressedChange={setMeanField}>
            Mean field
          </ToggleButton>
        </div>
        <LabeledSlider label="Temperature, J/k (critical: 2.269)" value={T} displayValue={fixed(T, 2)} min={T_LO} max={T_HI} step={0.05} onValueChange={changeT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s.flips.flips.toLocaleString('en-US')} label={`times it has changed its mind, in ${s.samples.toLocaleString('en-US')} sweeps`} />
          <DemoStat value={s.flips.flips >= 3 ? plusMinus(wait.value, wait.error) : 'too few yet'} label="sweeps between changes, measured" />
          <DemoStat value={Number.isFinite(barrier) ? `${fixed(barrier, 2)} kT` : L <= 8 ? '…' : '—'} label={L <= 8 ? `height of the pass at m = 0, exact: e to this is ${sig(Math.exp(barrier), 3)}` : 'the pass is summed exactly up to 8 × 8 only'} tone="teal" />
          <DemoStat value={cold ? `+${fixed((2 * wallTension(T)) / T, 2)} kT` : '0'} label="added to the pass by each row of side once the lattice is large: two walls, each at Onsager’s exact tension" tone="emerald" />
        </div>
        <DemoCallout>
          {!cold
            ? 'One valley, at m = 0. The wider the lattice, the narrower it becomes compared with the whole range of m.'
            : 'Two valleys, one for each direction, and a pass between them. To cross it a lattice must carry two walls right the way across itself, so the pass rises with the side, and the waiting time as its exponential. No finite lattice is ever decided for good; it only takes longer than anyone will wait. A true phase transition needs the endless lattice.'}
          {meanField && ' Mean field draws its two valleys all the way up to 4, where the real lattice has one, and puts the pass far too high: it does not know that a lattice can cross by way of walls instead of all at once.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            exact: every state summed
          </Key>
          {meanField && (
            <Key colour={INK.other} dashed>
              mean field
            </Key>
          )}
        </Legend>
        <DemoNote>
          {UNITS} F(m) is for the whole lattice, −kT ln of the chance of that m, with its lowest point at zero. A change of mind is counted when m goes from beyond ±{THRESHOLD} to beyond it on the other side, under Metropolis’s rule; each size is timed for{' '}
          {ENOUGH_FLIPS} flips or until it has had 30 million tries. The wait grows as e to the barrier and a little faster: a larger lattice is also slower to move about.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
