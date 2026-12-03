'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { makeRng, type Rng } from '@/lib/qft/numerics';
import {
  BlockAverager,
  coshGap,
  diluteGasSplitting,
  doubleWell,
  findKinks,
  kinkAction,
  latticeSpectrum,
  metropolisPathSweep,
  pathCorrelator,
  proposalWidth,
  smoothPath,
  solveSchrodinger,
  wellFrequency,
  type Potential,
} from '@/lib/qft/path-integral';
import { INK, SERIES, drawAxes, drawCurve, disc, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, plusMinus, pull, sig, verticalMarker } from '../Vacuum/plot';
import { integerTicks, powerOfTen, ring } from './shared';

/**
 * Euclidean paths in the double well V = λ(x² − v²)². The sampled path sits
 * in one well and now and then crosses to the other: a kink. The demo counts
 * kinks, measures the splitting of the two lowest levels from the correlator,
 * and draws both against exact diagonalisation and the dilute-instanton-gas
 * formula as the barrier is raised, until the simulation freezes.
 */

const LAMBDA = 1;
const SPACING = 0.2;
const SITES = 128;
const TOTAL = SITES * SPACING;
const V_MIN = 0.8;
const V_STEP = 0.05;
const V_COUNT = 25;
const DEFAULT_INDEX = 10;
const MEASURE_EVERY = 5;
const THERMAL = 500;
const FIRST_RUN = 60000;
const SCAN_RUN = 200000;
const SWEEP_CAP = 20_000_000;
const SCAN_INDICES = [2, 4, 6, 8, 10, 12, 14, 16, 18];
const C_POINTS = 32;
const WINDOW: [number, number, number] = [5, 15, 30];
const SMOOTHING = 4;
const MEAN_X = C_POINTS + 1;
const KINK_DENSITY = C_POINTS + 2;
const GAS = SERIES[2];

const barrierAt = (index: number) => Number((V_MIN + index * V_STEP).toFixed(2));

interface Sim {
  v: number;
  V: Potential;
  rng: Rng;
  x: Float64Array;
  acc: BlockAverager;
  row: Float64Array;
  correlator: Float64Array;
  thermalLeft: number;
  sweeps: number;
  target: number;
  /** Kinks counted over all measurements: how much tunnelling the run has seen. */
  kinksSeen: number;
}

function createSim(v: number, seed: number): Sim {
  return {
    v,
    V: doubleWell(LAMBDA, v),
    rng: makeRng(seed),
    // A cold start at the bottom of the right-hand well.
    x: new Float64Array(SITES).fill(v),
    acc: new BlockAverager(C_POINTS + 3, 64),
    row: new Float64Array(C_POINTS + 3),
    correlator: new Float64Array(C_POINTS + 1),
    thermalLeft: THERMAL,
    sweeps: 0,
    target: FIRST_RUN,
    kinksSeen: 0,
  };
}

const kinksOf = (sim: Sim) => findKinks(smoothPath(sim.x, SMOOTHING), 0.5 * sim.v);

function sweep(sim: Sim): void {
  metropolisPathSweep(sim.x, SPACING, sim.V, sim.rng, proposalWidth(SPACING));
  if (sim.thermalLeft > 0) {
    sim.thermalLeft--;
    return;
  }
  sim.sweeps++;
  if (sim.sweeps % MEASURE_EVERY !== 0) return;
  pathCorrelator(sim.x, C_POINTS, sim.correlator);
  sim.row.set(sim.correlator);
  let m = 0;
  for (let j = 0; j < SITES; j++) m += sim.x[j];
  sim.row[MEAN_X] = m / SITES;
  const kinks = kinksOf(sim).length;
  sim.kinksSeen += kinks;
  sim.row[KINK_DENSITY] = kinks / TOTAL;
  sim.acc.add(sim.row);
}

interface Summary {
  frozen: boolean;
  density: { value: number; error: number };
  splitting: { value: number; error: number };
  /** Autocorrelation time of the path's mean position, in sweeps. */
  tau: number;
}

function summarise(sim: Sim): Summary | null {
  // Wait for a few hundred measurements before judging the run.
  if (sim.acc.count < 400) return null;
  const frozen = sim.kinksSeen < 20;
  return {
    frozen,
    density: sim.acc.meanAndError(KINK_DENSITY),
    splitting: sim.acc.estimate((means) => coshGap(means, SITES, ...WINDOW) / SPACING),
    tau: frozen ? sim.sweeps : sim.acc.autocorrelationTime(MEAN_X) * MEASURE_EVERY,
  };
}

interface Exact {
  continuum: number;
  lattice: number;
}

function computeExact(v: number): Exact {
  const V = doubleWell(LAMBDA, v);
  const cont = solveSchrodinger(V, -v - 2.6, v + 2.6, 90, 2);
  const lat = latticeSpectrum(V, SPACING, -v - 2.5, v + 2.5, 121, 4);
  return { continuum: cont.energies[1] - cont.energies[0], lattice: lat.energies[1] - lat.energies[0] };
}

const log10 = (value: number) => (value > 0 ? Math.log10(value) : NaN);

export function Tunnelling() {
  const [index, setIndex] = useState(DEFAULT_INDEX);
  const [playing, setPlaying] = useState(false);
  const [smooth, setSmooth] = useState(true);
  const [scan, setScan] = useState<number | null>(null);
  const [seed, setSeed] = useState(3);
  const [, setTick] = useState(0);

  const sims = useRef(new Map<number, Sim>());
  const exact = useRef<(Exact | undefined)[]>(new Array(V_COUNT).fill(undefined));

  const v = barrierAt(index);
  let sim = sims.current.get(index);
  if (!sim) {
    sim = createSim(v, seed + 101 * index);
    sims.current.set(index, sim);
  }
  const current = sim;

  const exactMissing = exact.current.some((e) => !e);
  useChunkedLoop(
    () => {
      // One pair of eigen-solves per frame, the current barrier first.
      const order = [index, ...Array.from({ length: V_COUNT }, (_, i) => i)];
      const next = order.find((i) => !exact.current[i]);
      if (next !== undefined) exact.current[next] = computeExact(barrierAt(next));
      setTick((t) => t + 1);
    },
    exactMissing,
  );

  const running = (playing || scan !== null || current.sweeps < current.target) && current.sweeps < SWEEP_CAP;
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (performance.now() - start < budgetMs && current.sweeps < SWEEP_CAP) {
        for (let i = 0; i < 8; i++) sweep(current);
        if (scan !== null && current.sweeps >= SCAN_RUN) {
          const nextStop = scan + 1;
          if (nextStop >= SCAN_INDICES.length) setScan(null);
          else {
            setScan(nextStop);
            setIndex(SCAN_INDICES[nextStop]);
          }
          break;
        }
        if (!playing && scan === null && current.sweeps >= current.target) break;
      }
      setTick((t) => t + 1);
    },
    running,
    { budgetMs: 8 },
  );

  const S0 = kinkAction(LAMBDA, v);
  const omega = wellFrequency(LAMBDA, v);
  const here = exact.current[index];
  const summary = summarise(current);
  const kinks = kinksOf(current);
  const smoothed = useMemo(
    () => smoothPath(current.x, SMOOTHING),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, current.sweeps, current.thermalLeft],
  );
  const rows = Array.from(sims.current.entries())
    .map(([i, s]) => ({ i, v: barrierAt(i), summary: summarise(s) }))
    .filter((r): r is { i: number; v: number; summary: Summary } => r.summary !== null);
  const drawKey = `${current.sweeps}|${current.thermalLeft}|${rows.length}|${exact.current.filter(Boolean).length}`;

  const pathRef = useCanvas(
    (ctx, width, height) => {
      const range = 2.0 + V_STEP * (V_COUNT - 1) * 0.6;
      const strip = Math.min(84, width * 0.2);
      const plot = makePlot(width, height, [0, TOTAL], [-range, range], { left: 44, right: strip + 12, top: 24, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, TOTAL, 5), [-2, -1, 0, 1, 2], {
        xLabel: 'imaginary time τ',
        yLabel: 'position x',
        fmtY: (value) => fixed(value, 0),
      });
      for (const well of [v, -v]) {
        drawCurve(
          ctx,
          plot,
          [
            [0, well],
            [TOTAL, well],
          ],
          INK.muted,
          1,
          [4, 4],
        );
      }
      // Kinks found in the smoothed path.
      for (const k of kinks) {
        verticalMarker(ctx, plot, k * SPACING, INK.accent);
        const rising = smoothed[(k + 4) % SITES] > 0;
        label(ctx, rising ? 'kink' : 'anti-kink', plot.x(k * SPACING), plot.top + (rising ? 10 : 24), INK.accent, 'center');
      }
      const points = (xs: ArrayLike<number>) => {
        const pts: [number, number][] = [];
        for (let j = 0; j <= SITES; j++) pts.push([j * SPACING, xs[j % SITES]]);
        return pts;
      };
      ctx.globalAlpha = smooth ? 0.45 : 1;
      drawCurve(ctx, plot, points(current.x), INK.particle, smooth ? 1 : 1.5);
      ctx.globalAlpha = 1;
      if (smooth) drawCurve(ctx, plot, points(smoothed), INK.text, 2.2);
      label(
        ctx,
        current.thermalLeft > 0 ? `thermalising: ${current.thermalLeft} sweeps to discard` : 'one sampled path x(τ)',
        plot.left + 4,
        plot.top - 12,
        current.thermalLeft > 0 ? INK.vertex : INK.particle,
      );

      // The potential, turned on its side, sharing the position axis.
      const left = plot.left + plot.width + 10;
      const barrier = LAMBDA * v ** 4;
      const scale = (strip - 8) / (1.6 * barrier);
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, plot.top, strip, plot.height);
      ctx.clip();
      ctx.strokeStyle = INK.vertex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const x = -range + (2 * range * i) / 160;
        const px = left + current.V(x) * scale;
        if (i === 0) ctx.moveTo(px, plot.y(x));
        else ctx.lineTo(px, plot.y(x));
      }
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, plot.top);
      ctx.lineTo(left, plot.top + plot.height);
      ctx.stroke();
      label(ctx, 'V(x)', left + strip / 2, plot.top - 12, INK.vertex, 'center');
    },
    [drawKey, smooth, v, kinks.length],
  );

  const exactCurve = (pick: (e: Exact) => number, x: (value: number) => number): [number, number][] =>
    exact.current.map((e, i) => (e ? [x(barrierAt(i)), log10(pick(e))] : [NaN, NaN]) as [number, number]);
  const margin = { left: 50, right: 12, top: 26, bottom: 38 };

  const densityRef = useCanvas(
    (ctx, width, height) => {
      const action = (value: number) => kinkAction(LAMBDA, value);
      const plot = makePlot(width, height, [0.5, action(barrierAt(V_COUNT - 1)) + 0.5], [-5, 0.4], margin);
      drawAxes(ctx, plot, [2, 4, 6, 8, 10, 12, 14], integerTicks(-5, 0), {
        xLabel: 'kink action S₀',
        yLabel: 'kinks per unit time',
        fmtY: powerOfTen,
      });
      verticalMarker(ctx, plot, S0, INK.accent);
      const gas: [number, number][] = [];
      for (let i = 0; i < V_COUNT; i++) gas.push([action(barrierAt(i)), log10(diluteGasSplitting(LAMBDA, barrierAt(i)) / 2)]);
      drawCurve(ctx, plot, gas, GAS, 1.5, [5, 4]);
      drawCurve(ctx, plot, exactCurve((e) => e.lattice / 2, action), INK.exact, 2);
      for (const r of rows) {
        const d = r.summary.density;
        if (!(d.value > 0)) continue;
        errorPoint(ctx, plot, action(r.v), log10(d.value), log10(Math.max(1e-9, d.value - d.error)), log10(d.value + d.error));
      }
      label(ctx, 'half the exact splitting', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'kinks counted', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'dashed: dilute gas, ∝ e^(−S₀)', plot.left + 6, plot.top + plot.height - 12, GAS);
    },
    [drawKey, S0],
  );

  const splittingRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [V_MIN - 0.05, barrierAt(V_COUNT - 1) + 0.05], [-5.5, 0.6], margin);
      drawAxes(ctx, plot, [0.8, 1.1, 1.4, 1.7, 2], integerTicks(-5, 0), {
        xLabel: 'well position v',
        yLabel: 'splitting E₁ − E₀',
        fmtY: powerOfTen,
      });
      verticalMarker(ctx, plot, v, INK.accent);
      const gas: [number, number][] = [];
      for (let i = 0; i < V_COUNT; i++) gas.push([barrierAt(i), log10(diluteGasSplitting(LAMBDA, barrierAt(i)))]);
      drawCurve(ctx, plot, gas, GAS, 1.5, [5, 4]);
      drawCurve(ctx, plot, exactCurve((e) => e.lattice, (value) => value), INK.exact, 1.25, [2, 3]);
      drawCurve(ctx, plot, exactCurve((e) => e.continuum, (value) => value), INK.exact, 2);
      for (const r of rows) {
        const s = r.summary.splitting;
        if (!(s.value > 0)) continue;
        if (r.summary.frozen) ring(ctx, plot, r.v, log10(s.value));
        else errorPoint(ctx, plot, r.v, log10(s.value), log10(Math.max(1e-9, s.value - s.error)), log10(s.value + s.error));
      }
      label(ctx, 'exact', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'from the sampled correlator', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'dashed: dilute instanton gas', plot.left + 6, plot.top + plot.height - 12, GAS);
    },
    [drawKey, v],
  );

  const tauRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [V_MIN - 0.05, barrierAt(V_COUNT - 1) + 0.05], [1, 7.5], margin);
      drawAxes(ctx, plot, [0.8, 1.1, 1.4, 1.7, 2], integerTicks(1, 7), {
        xLabel: 'well position v',
        yLabel: 'autocorrelation (sweeps)',
        fmtY: powerOfTen,
      });
      verticalMarker(ctx, plot, v, INK.accent);
      const line = rows
        .filter((r) => !r.summary.frozen)
        .sort((p, q) => p.v - q.v)
        .map((r) => [r.v, log10(r.summary.tau)] as [number, number]);
      drawCurve(ctx, plot, line, INK.sampledSoft, 1.5);
      for (const r of rows) {
        const y = log10(r.summary.tau);
        if (r.summary.frozen) {
          ring(ctx, plot, r.v, y);
          label(ctx, '↑', plot.x(r.v), plot.y(y) - 12, INK.open, 'center');
        } else disc(ctx, plot.x(r.v), plot.y(y), 3, INK.sampled);
      }
      label(ctx, 'of the path’s mean position', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'ring ↑: no tunnelling yet, at least the run length', plot.left + 6, plot.top + plot.height - 12, INK.open);
    },
    [drawKey, v],
  );

  const gas = diluteGasSplitting(LAMBDA, v);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pathRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`A sampled path in a double well with minima at plus and minus ${v}. It has ${kinks.length} kinks.`}
        />
        <div className="grid md:grid-cols-3">
          <canvas
            ref={densityRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="Kinks per unit time against the kink action on a logarithmic axis, falling exponentially."
          />
          <canvas
            ref={splittingRef}
            className="h-[250px] w-full"
            role="img"
            aria-label={`Splitting of the two lowest levels against the well position: exact ${sig(here?.continuum ?? NaN, 3)}, sampled ${summary ? plusMinus(summary.splitting.value, summary.splitting.error, 4) : 'not yet measured'}, dilute gas ${sig(gas, 3)}.`}
          />
          <canvas
            ref={tauRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="Autocorrelation time of the simulation against the well position on a logarithmic axis, rising steeply as the barrier grows."
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={scan !== null}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              sweep(current);
              setTick((t) => t + 1);
            }}
            disabled={running}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (scan !== null) {
                setScan(null);
                return;
              }
              setPlaying(false);
              setScan(0);
              setIndex(SCAN_INDICES[0]);
            }}
          >
            {scan !== null ? 'Stop the scan' : 'Scan the barrier'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setScan(null);
              sims.current.clear();
              setSeed((s) => s + 1);
            }}
          >
            Reset
          </ActionButton>
          <ToggleButton pressed={smooth} onPressedChange={setSmooth}>
            Smooth the path
          </ToggleButton>
        </div>

        <LabeledSlider
          label="Well position v (the barrier between the wells is λv⁴ high)"
          value={index}
          displayValue={`v = ${v.toFixed(2)}, barrier ${fixed(LAMBDA * v ** 4, 2)}, S₀ = ${fixed(S0, 2)}`}
          min={0}
          max={V_COUNT - 1}
          step={1}
          disabled={scan !== null}
          onValueChange={setIndex}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(kinks.length)} label="kinks in the path shown" />
          <DemoStat
            value={summary ? plusMinus(summary.density.value, summary.density.error, 4) : '—'}
            label={`kinks per unit time, sampled; half the exact splitting is ${sig((here?.lattice ?? NaN) / 2, 3)}`}
          />
          <DemoStat
            value={summary ? plusMinus(summary.splitting.value, summary.splitting.error, 4) : '—'}
            label="splitting E₁ − E₀ from the sampled correlator"
            alarming={summary?.frozen}
          />
          <DemoStat
            value={sig(here?.lattice ?? NaN, 3)}
            label={`exact for this lattice (sample is ${summary ? pull(summary.splitting.value, summary.splitting.error, here?.lattice ?? NaN) : '—'} away); continuum ${sig(here?.continuum ?? NaN, 3)}`}
            tone="emerald"
          />
          <DemoStat value={sig(gas, 3)} label="dilute-gas estimate 2ω√(6S₀/π) e^(−S₀)" tone="rose" />
          <DemoStat value={fixed(omega, 2)} label="frequency ω at the bottom of a well" />
          <DemoStat
            value={summary ? `${summary.frozen ? '> ' : ''}${sig(summary.tau, 2)}` : '—'}
            label="autocorrelation time in sweeps"
            alarming={summary ? summary.frozen || summary.tau * 100 > current.sweeps : false}
          />
          <DemoStat
            value={current.sweeps.toLocaleString('en-US')}
            label={`sweeps after thermalisation, measured every ${MEASURE_EVERY}`}
          />
        </div>

        <DemoCallout tone={summary?.frozen ? 'rose' : 'violet'}>
          {!summary
            ? 'Collecting the first measurements…'
            : summary.frozen
              ? `Frozen. In ${current.sweeps.toLocaleString('en-US')} sweeps the path has ${current.kinksSeen === 0 ? 'never left the well it started in' : 'crossed the barrier only a handful of times'}, so the simulation has not sampled the tunnelling it is supposed to measure. Its numbers come with small error bars and are wrong: an error bar only knows about the fluctuations the run has seen. Press Play and wait, or lower the barrier.`
              : `Each kink costs action S₀ = ${fixed(S0, 2)}, so kinks appear at a rate proportional to e^(−S₀), and the two lowest levels are split by twice that rate. The dilute-gas formula is ${fixed(gas / (here?.continuum ?? NaN), 2)} times the exact splitting here; it is a semi-classical approximation that improves as S₀ grows, which is also where the simulation takes longest to move between the wells.`}
        </DemoCallout>

        <DemoNote>
          Natural units ħ = 1 and unit mass; V = λ(x<sup>2</sup> − v<sup>2</sup>)<sup>2</sup> with λ = {LAMBDA}, on a
          periodic lattice of {SITES} slices of spacing a = {SPACING} (total time {TOTAL.toFixed(1)}). Amber is the
          sampled path and white the same path after {SMOOTHING} rounds of local averaging, which removes the jitter and
          leaves the kinks (violet); rose is the potential. Lime is measured with one-standard-error bars; emerald is
          exact, solid from diagonalising the Hamiltonian and dotted from the transfer matrix of this lattice; pink
          dashes are the dilute-instanton-gas formula. A grey ring marks a frozen run whose numbers should not be
          believed. The autocorrelation time is an estimate from blocked data, without an error bar. The path is one
          draw from the weight e<sup>−S</sup>, not a trajectory: a kink is not an event that happens at a time. Scan
          runs {SCAN_RUN.toLocaleString('en-US')} sweeps at each of {SCAN_INDICES.length} barriers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
