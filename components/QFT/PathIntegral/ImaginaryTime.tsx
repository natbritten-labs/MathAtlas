'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { makeRng, type Rng } from '@/lib/qft/numerics';
import {
  BlockAverager,
  coshGap,
  latticeCorrelator,
  latticeDensity,
  latticeSpectrum,
  metropolisPathSweep,
  oscillatorLatticeX2,
  pathCorrelator,
  proposalWidth,
  solveSchrodinger,
  type Potential,
} from '@/lib/qft/path-integral';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, plusMinus, pull, verticalMarker } from '../Vacuum/plot';
import { integerTicks, powerOfTen, useDebounced } from './shared';

/**
 * Metropolis sampling of a periodic path x(τ) in imaginary time, for
 * V = ½ω²x² + g x⁴. The histogram of positions is drawn against |ψ₀|², the
 * correlator against the exact one for the same lattice, and ⟨x²⟩ against the
 * lattice spacing, so the reader sees both the statistical error (bars) and
 * the systematic error of a finite spacing.
 */

const SITES = [16, 32, 64, 128, 256];
const SITE_OPTIONS = SITES.map((value) => ({ value, label: String(value) }));
const SPEEDS = [
  { value: 1, label: '1 sweep per frame' },
  { value: 20, label: '20 per frame' },
  { value: 0, label: 'Full speed' },
];
const MEASURE_EVERY = 4;
const FIRST_RUN = 20000;
const FIRST_RUN_CAP = 400000;
const SWEEP_CAP = 5_000_000;
const HIST_BINS = 48;
const LEVELS = 12;

interface Params {
  sites: number;
  T: number;
  omega: number;
  g: number;
}

const potentialOf = ({ omega, g }: { omega: number; g: number }): Potential => (x) =>
  0.5 * omega * omega * x * x + g * x ** 4;

/** Half-width of the position grid: where the potential has climbed well above every level that matters. */
function reach(omega: number, g: number): number {
  const V = potentialOf({ omega, g });
  const cut = 16 * omega + 40 * Math.cbrt(g) + 4;
  let lo = 0;
  let hi = 12;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (V(mid) < cut) lo = mid;
    else hi = mid;
  }
  return Math.min(10, hi);
}

/**
 * Sweeps run automatically after a change of settings. Finer lattices
 * decorrelate more slowly, as 1/(aω)², so they are given more.
 */
function firstRun({ sites, T, omega }: Params): number {
  const a = T / sites;
  return Math.min(FIRST_RUN_CAP, Math.round(FIRST_RUN * Math.max(1, (0.25 / (a * omega)) ** 2)));
}

/** Which separations the correlator is measured at. */
function correlatorPlan(sites: number, a: number, omega: number) {
  const tMax = Math.min(sites / 2, Math.max(4, Math.ceil(4 / (a * omega))));
  let stride = 1;
  while (tMax / stride > 40) stride *= 2;
  return { stride, points: Math.floor(tMax / stride), tMax };
}

/** The window of the cosh fit, in units of the stride: from half a decay length to three. */
function fitWindow(points: number, gapPerPoint: number): [number, number, number] {
  const k2 = Math.min(points, Math.max(3, Math.round(3 / gapPerPoint)));
  const km = Math.min(k2, Math.max(2, Math.round(1.5 / gapPerPoint)));
  const k1 = Math.min(km - 1, Math.max(1, Math.round(0.5 / gapPerPoint)));
  return [k1, km, k2];
}

interface LatticeExact {
  a: number;
  gap: number;
  x2: number;
  /** ⟨x(0)x(t)⟩ for t = 0 … tMax. */
  correlator: number[];
  x: number[];
  density: number[];
}

interface Continuum {
  gap: number;
  x2: number;
  x: number[];
  density: number[];
}

interface ExactTable {
  continuum: Continuum | null;
  lattice: Map<number, LatticeExact>;
}

function computeContinuum(omega: number, g: number): Continuum {
  const R = reach(omega, g);
  const spec = solveSchrodinger(potentialOf({ omega, g }), -R, R, 90, 2);
  const density = spec.states[0].map((p) => p * p);
  return {
    gap: spec.energies[1] - spec.energies[0],
    x2: spec.x.reduce((s, x, i) => s + x * x * density[i] * spec.h, 0),
    x: spec.x,
    density,
  };
}

function computeLattice(sites: number, T: number, omega: number, g: number): LatticeExact {
  const a = T / sites;
  const R = reach(omega, g);
  const h = Math.min(0.12, Math.sqrt(a) / 1.5);
  const spec = latticeSpectrum(potentialOf({ omega, g }), a, -R, R, 2 * Math.ceil(R / h) + 1, LEVELS);
  const { tMax } = correlatorPlan(sites, a, omega);
  const correlator = latticeCorrelator(spec, sites, tMax);
  return {
    a,
    gap: spec.energies[1] - spec.energies[0],
    x2: correlator[0],
    correlator,
    x: spec.x,
    density: latticeDensity(spec, sites),
  };
}

interface Sim {
  rng: Rng;
  x: Float64Array;
  a: number;
  V: Potential;
  delta: number;
  stride: number;
  points: number;
  histRange: number;
  acc: BlockAverager;
  row: Float64Array;
  correlator: Float64Array;
  thermalLeft: number;
  sweeps: number;
  proposals: number;
  accepted: number;
}

function createSim({ sites, T, omega, g }: Params, seed: number): Sim {
  const a = T / sites;
  const { stride, points } = correlatorPlan(sites, a, omega);
  return {
    rng: makeRng(seed),
    x: new Float64Array(sites),
    a,
    V: potentialOf({ omega, g }),
    delta: proposalWidth(a),
    stride,
    points,
    histRange: 2.6 / Math.sqrt(omega),
    acc: new BlockAverager(points + 1 + HIST_BINS, 64),
    row: new Float64Array(points + 1 + HIST_BINS),
    correlator: new Float64Array(points + 1),
    // Local updates relax a mode of wavelength 1/ω in about 1/(aω)² sweeps.
    thermalLeft: 50 + Math.ceil(5 / (a * omega) ** 2),
    sweeps: 0,
    proposals: 0,
    accepted: 0,
  };
}

function sweep(sim: Sim): void {
  const accepted = metropolisPathSweep(sim.x, sim.a, sim.V, sim.rng, sim.delta);
  if (sim.thermalLeft > 0) {
    sim.thermalLeft--;
    return;
  }
  sim.sweeps++;
  sim.proposals += sim.x.length;
  sim.accepted += accepted;
  if (sim.sweeps % MEASURE_EVERY !== 0) return;
  pathCorrelator(sim.x, sim.points, sim.correlator, sim.stride);
  sim.row.set(sim.correlator);
  const offset = sim.points + 1;
  sim.row.fill(0, offset);
  const binWidth = (2 * sim.histRange) / HIST_BINS;
  const weight = 1 / (sim.x.length * binWidth);
  for (let j = 0; j < sim.x.length; j++) {
    const bin = Math.floor((sim.x[j] + sim.histRange) / binWidth);
    if (bin >= 0 && bin < HIST_BINS) sim.row[offset + bin] += weight;
  }
  sim.acc.add(sim.row);
}

export function ImaginaryTime() {
  const [sites, setSites] = useState(64);
  const [T, setT] = useState(16);
  const [omega, setOmega] = useState(1);
  const [g, setG] = useState(0);
  const [seed, setSeed] = useState(7);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [, setTick] = useState(0);

  const live = useMemo(() => ({ sites, T, omega, g }), [sites, T, omega, g]);
  const params = useDebounced(live);
  const a = params.T / params.sites;
  const target = firstRun(params);

  const sim = useMemo(() => createSim(params, seed), [params, seed]);
  // Exact results and the sampled ⟨x²⟩ at each lattice spacing visited, for this T, ω and g.
  const table = useMemo<ExactTable>(
    () => ({ continuum: null, lattice: new Map() }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.T, params.omega, params.g],
  );
  const visited = useMemo(
    () => new Map<number, { value: number; error: number }>(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params.T, params.omega, params.g],
  );

  const exactMissing = !table.continuum || SITES.some((n) => !table.lattice.has(n));
  useChunkedLoop(
    () => {
      // One eigen-solve per frame: the continuum first, then this lattice, then the others.
      if (!table.continuum) table.continuum = computeContinuum(params.omega, params.g);
      else {
        const next = [params.sites, ...SITES].find((n) => !table.lattice.has(n));
        if (next !== undefined) table.lattice.set(next, computeLattice(next, params.T, params.omega, params.g));
      }
      setTick((t) => t + 1);
    },
    exactMissing,
  );

  const thermalising = sim.thermalLeft > 0;
  const running = (playing || sim.sweeps < target) && sim.sweeps < SWEEP_CAP;
  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const limited = playing && speed > 0 && sim.sweeps >= target;
      if (limited) {
        for (let i = 0; i < speed; i++) sweep(sim);
      } else {
        while (performance.now() - start < budgetMs && sim.sweeps < SWEEP_CAP) {
          for (let i = 0; i < 8; i++) sweep(sim);
          if (!playing && sim.sweeps >= target) break;
        }
      }
      setTick((t) => t + 1);
    },
    running,
    { budgetMs: 8 },
  );

  const restart = () => setSeed((s) => s + 1);

  // --- Measurements ---------------------------------------------------------
  const exact = table.lattice.get(params.sites);
  const continuum = table.continuum;
  const measurements = sim.acc.count;
  const x2 = sim.acc.meanAndError(0);
  if (measurements > 0 && sim.acc.blockCount >= 8) visited.set(params.sites, x2);

  const gapPerPoint = (exact?.gap ?? params.omega) * a * sim.stride;
  const window = fitWindow(sim.points, gapPerPoint);
  const fit =
    sim.acc.blockCount >= 8
      ? sim.acc.estimate((means) => coshGap(means, params.sites / sim.stride, ...window) / (a * sim.stride))
      : { value: NaN, error: NaN };
  const acceptance = sim.proposals ? sim.accepted / sim.proposals : NaN;
  const tau = sim.acc.autocorrelationTime(0) * MEASURE_EVERY;
  const settled = live === params;

  // --- Drawing --------------------------------------------------------------
  const pathRef = useCanvas(
    (ctx, width, height) => {
      const range = sim.histRange * 1.15;
      const plot = makePlot(width, height, [0, params.T], [-range, range], { left: 44, right: 14, top: 24, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, params.T, 6), niceTicks(-range, range, 4), {
        xLabel: 'imaginary time τ',
        yLabel: 'position x',
        fmtY: (v) => fixed(v, Math.abs(v) < 1 && v !== 0 ? 1 : 0),
      });
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [params.T, 0],
        ],
        INK.axis,
        1,
      );
      const pts: [number, number][] = [];
      for (let j = 0; j <= sim.x.length; j++) pts.push([j * a, sim.x[j % sim.x.length]]);
      drawCurve(ctx, plot, pts, INK.particle, 1.6);
      if (sim.x.length <= 64) for (const [t, x] of pts) disc(ctx, plot.x(t), plot.y(x), 2, INK.particle);
      label(
        ctx,
        thermalising
          ? `thermalising: ${sim.thermalLeft} sweeps to discard`
          : `one sampled path x(τ): ${params.sites} slices of a = ${fixed(a, 4)}`,
        plot.left + 4,
        plot.top - 12,
        thermalising ? INK.vertex : INK.particle,
      );
    },
    [sim, sim.sweeps, sim.thermalLeft, params, a],
  );

  const histogramRef = useCanvas(
    (ctx, width, height) => {
      const range = sim.histRange;
      const peak = continuum ? Math.max(...continuum.density) : Math.sqrt(params.omega / Math.PI);
      const plot = makePlot(width, height, [-range, range], [0, peak * 1.3], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(-range, range, 4), niceTicks(0, peak * 1.3, 4), {
        xLabel: 'position x',
        yLabel: 'probability density',
        fmtX: (v) => fixed(v, 0),
      });
      if (exact) drawCurve(ctx, plot, exact.x.map((x, i) => [x, exact.density[i]] as [number, number]), INK.exact, 1.25, [5, 4]);
      if (continuum) {
        drawCurve(ctx, plot, continuum.x.map((x, i) => [x, continuum.density[i]] as [number, number]), INK.exact, 2);
      }
      if (sim.acc.blockCount >= 4) {
        const binWidth = (2 * range) / HIST_BINS;
        for (let b = 0; b < HIST_BINS; b++) {
          const d = sim.acc.meanAndError(sim.points + 1 + b);
          errorPoint(ctx, plot, -range + (b + 0.5) * binWidth, d.value, d.value - d.error, d.value + d.error, INK.sampled, 2);
        }
      }
      label(ctx, '|ψ₀|² from the Hamiltonian', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'positions visited', plot.left + 2, plot.top - 13, INK.sampled);
    },
    [sim, measurements, exact, continuum, params],
  );

  const correlatorRef = useCanvas(
    (ctx, width, height) => {
      const step = a * sim.stride;
      const tauMax = sim.points * step;
      const top = Math.log10(exact?.x2 ?? 1 / (2 * params.omega)) + 0.25;
      const floor = exact ? Math.log10(Math.max(1e-9, exact.correlator[sim.points * sim.stride])) - 0.35 : top - 2.5;
      const plot = makePlot(width, height, [-0.03 * tauMax, tauMax * 1.03], [floor, top], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, tauMax, 4), integerTicks(floor, top, 4), {
        xLabel: 'separation τ',
        yLabel: '⟨x(0) x(τ)⟩',
        fmtY: powerOfTen,
      });
      verticalMarker(ctx, plot, window[0] * step, INK.accent);
      verticalMarker(ctx, plot, window[2] * step, INK.accent);
      if (exact) {
        drawCurve(ctx, plot, exact.correlator.map((c, t) => [t * a, Math.log10(c)] as [number, number]), INK.exact, 2);
      }
      if (sim.acc.blockCount >= 4) {
        for (let k = 0; k <= sim.points; k++) {
          const c = sim.acc.meanAndError(k);
          if (!(c.value > 0)) continue;
          errorPoint(
            ctx,
            plot,
            k * step,
            Math.log10(c.value),
            Math.log10(Math.max(1e-12, c.value - c.error)),
            Math.log10(c.value + c.error),
            INK.sampled,
            2.2,
          );
        }
      }
      label(ctx, 'exact for this lattice', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'sampled', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'slope = −(E₁ − E₀); fitted between the violet lines', plot.left + plot.width - 6, plot.top + 12, INK.dim, 'right');
    },
    [sim, measurements, exact, params, a, window[0], window[2]],
  );

  const spacingRef = useCanvas(
    (ctx, width, height) => {
      const aMax = params.T / SITES[0];
      const rows = SITES.map((n) => ({ n, a: params.T / n, exact: table.lattice.get(n), sampled: visited.get(n) }));
      const values = [
        continuum?.x2 ?? 1 / (2 * params.omega),
        ...rows.flatMap((r) => [r.exact?.x2, r.sampled?.value]).filter((v): v is number => v !== undefined && Number.isFinite(v)),
      ];
      const lo = Math.min(...values);
      const hi = Math.max(...values);
      const pad = Math.max(0.02, 0.15 * (hi - lo));
      const plot = makePlot(width, height, [-0.05 * aMax, aMax * 1.05], [lo - pad, hi + pad], { left: 48, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, aMax, 4), niceTicks(lo - pad, hi + pad, 4), {
        xLabel: 'lattice spacing a = T/N',
        yLabel: '⟨x²⟩',
      });
      if (params.g === 0) {
        // The long-lattice closed form 1/(2ω√(1 + a²ω²/4)).
        const curve: [number, number][] = [];
        for (let i = 0; i <= 80; i++) curve.push([(aMax * i) / 80, oscillatorLatticeX2(params.omega, (aMax * i) / 80)]);
        drawCurve(ctx, plot, curve, INK.exact, 2);
      } else {
        const known = rows.filter((r) => r.exact).map((r) => [r.a, r.exact!.x2] as [number, number]);
        if (continuum) known.push([0, continuum.x2]);
        drawCurve(ctx, plot, known.sort((p, q) => p[0] - q[0]), INK.exact, 2);
      }
      for (const r of rows) if (r.exact) disc(ctx, plot.x(r.a), plot.y(r.exact.x2), 3, INK.exact);
      if (continuum) {
        disc(ctx, plot.x(0), plot.y(continuum.x2), 4, INK.exact);
        label(ctx, 'continuum', plot.x(0) + 8, plot.y(continuum.x2) - 10, INK.exact);
      }
      for (const r of rows) {
        if (!r.sampled) continue;
        errorPoint(ctx, plot, r.a, r.sampled.value, r.sampled.value - r.sampled.error, r.sampled.value + r.sampled.error, INK.sampled, 3);
      }
      verticalMarker(ctx, plot, a, INK.accent);
      label(ctx, 'exact at each spacing', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'sampled, spacings tried', plot.left + 2, plot.top - 13, INK.sampled);
    },
    [table, visited, measurements, continuum, exact, params, a, table.lattice.size],
  );

  const bias = exact && continuum ? (exact.x2 - continuum.x2) / continuum.x2 : NaN;
  const shortLattice = continuum ? params.T * continuum.gap < 5 : false;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={pathRef}
          className="h-[240px] w-full"
          role="img"
          aria-label={`A sampled periodic path of ${params.sites} time slices in imaginary time, total length ${params.T}.`}
        />
        <div className="grid md:grid-cols-3">
          <canvas
            ref={histogramRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="Histogram of all positions visited by the sampled paths, against the ground-state probability density from the Hamiltonian."
          />
          <canvas
            ref={correlatorRef}
            className="h-[250px] w-full"
            role="img"
            aria-label={`Correlator of the position at two imaginary times on a logarithmic axis. Fitted gap ${plusMinus(fit.value, fit.error, 3)}; exact ${fixed(exact?.gap ?? NaN, 3)}.`}
          />
          <canvas
            ref={spacingRef}
            className="h-[250px] w-full"
            role="img"
            aria-label="The mean square position against the lattice spacing: exact values at each spacing and the sampled values at the spacings tried."
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              sweep(sim);
              setTick((t) => t + 1);
            }}
            disabled={playing || running}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              restart();
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup options={SPEEDS} value={speed} onValueChange={setSpeed} aria-label="Sweeps per frame while playing" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Time slices N (at fixed total time, more slices is a finer spacing)</span>
          <OptionGroup
            options={SITE_OPTIONS}
            value={sites}
            onValueChange={setSites}
            aria-label="Number of time slices"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Total imaginary time T = N a"
            value={T}
            displayValue={`T = ${T}, a = ${fixed(T / sites, 4)}`}
            min={4}
            max={32}
            step={2}
            onValueChange={setT}
          />
          <LabeledSlider
            label="Frequency ω of the well"
            value={omega}
            displayValue={`ω = ${omega.toFixed(1)}`}
            min={0.5}
            max={2}
            step={0.1}
            onValueChange={setOmega}
          />
          <LabeledSlider
            label="Quartic coupling g"
            value={g}
            displayValue={`g = ${g.toFixed(1)}`}
            min={0}
            max={2}
            step={0.1}
            onValueChange={setG}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={plusMinus(x2.value, x2.error, 4)} label="⟨x²⟩ sampled" />
          <DemoStat
            value={fixed(exact?.x2 ?? NaN, 4)}
            label={`⟨x²⟩ exact for this lattice (sample is ${pull(x2.value, x2.error, exact?.x2 ?? NaN)} away); continuum ${fixed(continuum?.x2 ?? NaN, 4)}`}
            tone="emerald"
          />
          <DemoStat value={plusMinus(fit.value, fit.error, 3)} label="gap E₁ − E₀ fitted to the sampled correlator (jackknife error)" />
          <DemoStat
            value={fixed(exact?.gap ?? NaN, 4)}
            label={`gap exact for this lattice (fit is ${pull(fit.value, fit.error, exact?.gap ?? NaN)} away); continuum ${fixed(continuum?.gap ?? NaN, 4)}`}
            tone="emerald"
          />
          <DemoStat value={Number.isFinite(acceptance) ? `${(100 * acceptance).toFixed(0)}%` : '—'} label="proposals accepted" />
          <DemoStat
            value={Number.isFinite(tau) ? `${tau.toFixed(0)} sweeps` : '—'}
            label="autocorrelation time of ⟨x²⟩"
            alarming={Number.isFinite(tau) && tau * 200 > sim.sweeps}
          />
          <DemoStat value={measurements.toLocaleString('en-US')} label={`measurements, one every ${MEASURE_EVERY} sweeps`} />
          <DemoStat
            value={sim.sweeps.toLocaleString('en-US')}
            label={`sweeps after thermalisation (cap ${SWEEP_CAP.toLocaleString('en-US')})`}
          />
        </div>

        <DemoCallout tone="violet">
          {!settled || !exact || !continuum
            ? 'Solving the lattice and the Hamiltonian exactly for these settings…'
            : `At spacing a = ${fixed(a, 4)} the lattice’s own exact ⟨x²⟩ is ${fixed(exact.x2, 4)}, ${fixed(Math.abs(100 * bias), 1)}% ${bias < 0 ? 'below' : 'above'} the continuum value ${fixed(continuum.x2, 4)}. More sweeps shrink the error bars onto the lattice’s value, not the continuum’s: only a finer lattice removes that offset, and it falls as a². ${
                shortLattice
                  ? `The total time T = ${params.T} is only ${fixed(params.T * continuum.gap, 1)} decay times long, so excited states still contribute and the dashed curve differs from |ψ₀|².`
                  : `Try the other values of N: each leaves its point on the right-hand plot.`
              } The finer the lattice, the longer the autocorrelation time, so the same number of sweeps buys fewer independent samples.`}
        </DemoCallout>

        <DemoNote>
          Natural units ħ = 1 and unit mass; V = ½ω<sup>2</sup>x<sup>2</sup> + g x<sup>4</sup>. The path is periodic in
          imaginary time, with Euclidean action S<sub>E</sub> = Σ [(Δx)<sup>2</sup>/(2a) + a V]. Amber is the sampled
          path; lime is measured, with one-standard-error bars from blocked data; emerald is exact: solid from
          diagonalising the Hamiltonian on a grid (the continuum), dashed and dots from the transfer matrix of this
          very lattice. Violet marks the fit window and the current spacing. The path shown is one draw from the
          weight e<sup>−S</sup>, not a trajectory: τ is not time and nothing here moves. Thermalisation sweeps are
          discarded before measuring.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
