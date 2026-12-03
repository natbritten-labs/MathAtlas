'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { ISING_TC, type Lattice, type Measured, autocorrelationTime, createLattice, magnetisation, powerLaw, sweep, wolffStep } from '@/lib/thermo/ising';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { DOWN, UNITS, UP, plusMinus, squareIn, useTile } from './shared';

/** Single spins against clusters: how long each takes to forget, near T_c. */

const L = 96;
const SIZES = [6, 8, 12, 16, 24, 32];
const SAMPLES = 8000;
const TRIAL = 3000;
const TRACE = 400;
const SINGLE = INK.measured;
const CLUSTER = INK.work;

interface Timed {
  L: number;
  tau: Measured;
}
interface Job {
  clusters: boolean;
  L: number;
  lat: Lattice;
  /** Metropolis sweeps between samples: a sixth or so of the memory, as a trial run judges it. */
  stride: number;
  trial: number[] | null;
  series: number[];
  turned: number;
  settle: number;
}

function makeJob(index: number): Job {
  const clusters = index >= SIZES.length;
  const size = SIZES[index % SIZES.length];
  return { clusters, L: size, lat: createLattice(size, 300 + index, 'up'), stride: Math.max(1, Math.round((size * size) / 60)), trial: clusters ? null : [], series: [], turned: 0, settle: 20 };
}

export function SlowingPanel() {
  const [T, setT] = useState(ISING_TC);
  const [running, setRunning] = useState(true);
  const [timing, setTiming] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tileA = useTile();
  const tileB = useTile();
  const sim = useRef<{ a: Lattice; b: Lattice; t: number; trace: [number, number, number][]; seed: number } | null>(null);
  sim.current ??= { a: createLattice(L, 7), b: createLattice(L, 8), t: 0, trace: [], seed: 8 };
  const s = sim.current;
  const taus = useRef<{ T: number; single: Timed[]; cluster: Timed[]; job: Job | null; index: number }>({ T, single: [], cluster: [], job: null, index: 0 });
  if (taus.current.T !== T) taus.current = { T, single: [], cluster: [], job: null, index: 0 };
  const found = taus.current;

  const advance = () => {
    sweep(s.a, { T });
    // For show: samples are taken by the number of clusters, never on reaching N like this.
    for (let turned = 0; turned < s.b.N; ) turned += wolffStep(s.b, T);
    s.t++;
    s.trace.push([s.t, magnetisation(s.a), magnetisation(s.b)]);
    if (s.trace.length > TRACE) s.trace.splice(0, s.trace.length - TRACE);
    redraw();
  };
  useAnimationLoop(advance, running && visible);
  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        if (found.index >= 2 * SIZES.length) return false;
        found.job ??= makeJob(found.index);
        const job = found.job;
        for (let k = 0; k < 20; k++) {
          if (job.clusters) {
            const size = wolffStep(job.lat, T);
            if (job.settle > 0) continue;
            job.turned += size;
          } else {
            const trying = job.settle === 0 && job.trial !== null;
            for (let j = 0; j < (trying ? 1 : job.stride); j++) sweep(job.lat, { T });
            if (job.settle > 0) continue;
            if (job.trial) {
              job.trial.push(Math.abs(magnetisation(job.lat)));
              if (job.trial.length === TRIAL) {
                job.stride = Math.max(1, Math.floor(autocorrelationTime(job.trial).value / 6));
                job.trial = null;
              }
              continue;
            }
          }
          job.series.push(Math.abs(magnetisation(job.lat)));
        }
        if (job.settle > 0) job.settle--;
        if (job.series.length < SAMPLES) continue;
        const tau = autocorrelationTime(job.series);
        // Into sweeps: one sweep is N tries for single spins, and N spins turned over for clusters.
        const sweepsPerSample = job.clusters ? job.turned / job.series.length / job.lat.N : job.stride;
        (job.clusters ? found.cluster : found.single).push({ L: job.L, tau: { value: tau.value * sweepsPerSample, error: tau.error * sweepsPerSample } });
        found.job = null;
        found.index++;
        break;
      }
      redraw();
      return true;
    },
    timing && visible,
    { onDone: () => setTiming(false) },
  );

  const latticeRefA = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 8);
      tileA.current.draw(ctx, s.a.s, L, L, f.x, f.y, f.side, f.side);
      label(ctx, 'one spin at a time', f.x + 6, f.y + 12, INK.text, 'left', SMALL);
    },
    [tick],
  );
  const latticeRefB = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 8);
      tileB.current.draw(ctx, s.b.s, L, L, f.x, f.y, f.side, f.side);
      label(ctx, 'clusters', f.x + 6, f.y + 12, INK.text, 'left', SMALL);
    },
    [tick],
  );
  const traceRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(TRACE, s.t);
      const plot = makePlot(w, h, [t1 - TRACE, t1], [-1.05, 1.05], { left: 46, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t1 - TRACE, t1, 4), [-1, 0, 1], { xLabel: 'sweeps', yLabel: 'm', fmtX: (v) => v.toLocaleString('en-US'), fmtY: (v) => fixed(v, 0) });
      drawCurve(ctx, plot, s.trace.map(([t, , b]): [number, number] => [t, b]), CLUSTER, 1.25);
      drawCurve(ctx, plot, s.trace.map(([t, a]): [number, number] => [t, a]), SINGLE, 2);
    },
    [tick],
  );
  const slope = (list: Timed[]) => (list.length >= 4 ? powerLaw(list.map((p) => p.L), list.map((p) => p.tau)) : null);
  const single = slope(found.single);
  const cluster = slope(found.cluster);
  const tauRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [Math.log10(5), Math.log10(40)], [-1, 4], { left: 56, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, SIZES.map(Math.log10), [-1, 0, 1, 2, 3, 4], { xLabel: 'side of the lattice', yLabel: 'memory, sweeps', fmtX: (v) => fixed(10 ** v, 0), fmtY: power });
      for (const [list, colour, fit] of [
        [found.single, SINGLE, single],
        [found.cluster, CLUSTER, cluster],
      ] as const) {
        if (fit) drawCurve(ctx, plot, [5, 40].map((x): [number, number] => [Math.log10(x), Math.log10(fit.amplitude * x ** fit.exponent.value)]), colour, 1.25, [5, 4]);
        for (const p of list) if (p.tau.value > 0) errorDot(ctx, plot, Math.log10(p.L), Math.log10(p.tau.value), p.tau.error / p.tau.value / Math.LN10, colour, 4);
      }
      label(ctx, timing && found.job ? `timing ${found.job.clusters ? 'clusters' : 'single spins'} on ${found.job.L} × ${found.job.L}` : found.index ? 'logarithmic axes: a straight line is a power' : 'not measured yet at this temperature', plot.left + 4, 13, INK.dim, 'left', SMALL);
    },
    [tick, T, timing],
  );

  const largest = SIZES[SIZES.length - 1];
  const ratio = found.single.length === SIZES.length && found.cluster.length === SIZES.length ? found.single[SIZES.length - 1].tau.value / found.cluster[SIZES.length - 1].tau.value : NaN;
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid grid-cols-2">
          <canvas ref={latticeRefA} className="h-[190px] w-full sm:h-[290px]" role="img" aria-label="A lattice updated one spin at a time." />
          <canvas ref={latticeRefB} className="h-[190px] w-full sm:h-[290px]" role="img" aria-label="A lattice updated by clusters." />
        </div>
        <div className="grid sm:grid-cols-2">
          <canvas ref={traceRef} className="h-[230px] w-full" role="img" aria-label="Magnetisation against time, by both methods." />
          <canvas ref={tauRef} className="h-[230px] w-full" role="img" aria-label="Autocorrelation time against size, on logarithmic axes, by both methods." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={advance}
            onReset={() => {
              const seed = s.seed + 2;
              sim.current = { a: createLattice(L, seed - 1), b: createLattice(L, seed), t: 0, trace: [], seed };
              redraw();
            }}
            resetLabel="Start again, hot"
          />
          <ActionButton
            primary
            disabled={timing || found.index >= 2 * SIZES.length}
            onClick={() => {
              setTiming(true);
            }}
          >
            {timing ? 'Measuring…' : 'Measure the memory at six sizes'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setT(ISING_TC);
              setTiming(false);
            }}
          >
            T at critical
          </ActionButton>
        </div>
        <LabeledSlider
          label="Temperature, J/k (critical: 2.269)"
          value={T}
          displayValue={fixed(T, 3)}
          min={1.8}
          max={4}
          step={0.01}
          onValueChange={(v) => {
            setT(v);
            setTiming(false);
          }}
          tone="rose"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={found.single.length ? plusMinus(found.single[found.single.length - 1].tau.value, found.single[found.single.length - 1].tau.error) : '—'} label={`sweeps to forget, one spin at a time, side ${found.single.length ? found.single[found.single.length - 1].L : largest}`} />
          <DemoStat value={found.cluster.length ? plusMinus(found.cluster[found.cluster.length - 1].tau.value, found.cluster[found.cluster.length - 1].tau.error) : '—'} label={`sweeps to forget, by clusters, side ${found.cluster.length ? found.cluster[found.cluster.length - 1].L : largest}`} tone="amber" />
          <DemoStat value={single ? plusMinus(single.exponent.value, single.exponent.error) : '—'} label="power of the side, one spin at a time (about 2.17 at T_c, from much larger studies)" />
          <DemoStat value={Number.isFinite(ratio) ? `${sig(ratio, 2)} times` : '—'} label={`clusters forget faster, at side ${largest}`} tone="amber" />
        </div>
        <DemoCallout>
          {Math.abs(T - ISING_TC) < 0.06
            ? 'Both lattices are getting about the same amount of work. One spin at a time, a large patch can only change at its edge, so it lives for a time that grows as its width to a power a little over two. Turning the whole patch over at once gets rid of that: the memory hardly grows at all.'
            : T > ISING_TC
              ? 'Further from the critical temperature the patches have a size of their own, and once the lattice is larger than that the memory stops growing. The plain method is then good enough.'
              : 'Below the critical temperature the size of m settles quickly, by either method. (Its sign is another matter: see the valleys.)'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
          <Key colour={SINGLE}>one spin at a time (Metropolis)</Key>
          <Key colour={CLUSTER}>clusters (Wolff)</Key>
        </Legend>
        <DemoNote>
          {UNITS} The memory is the integrated autocorrelation time of |m|: a run gives an independent value about once in twice this many sweeps. One sweep is as many tries as spins, or for clusters as many spins turned over. {SAMPLES.toLocaleString('en-US')} samples at
          each size; the fitted line is a straight one through all six, and small sizes bend it a little.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
