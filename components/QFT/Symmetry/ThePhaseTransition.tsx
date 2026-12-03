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
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { makeRng, type Rng } from '@/lib/qft/numerics';
import { makeLattice, metropolisSweep, type Lattice } from '@/lib/qft/scalar-lattice';
import {
  advancePhaseScan,
  classicalMinimum,
  clusterFlip,
  effectivePotential,
  magnetisation,
  makePhaseScan,
  phaseSummary,
  type Estimate,
  type PhaseScan,
  type PhaseSummary,
} from '@/lib/qft/symmetry';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, paintField, plusMinus, verticalMarker } from '../Vacuum/plot';
import { PanelHeading } from './shared';

/**
 * The lattice φ⁴ model in two dimensions, simulated live. The magnetisation
 * M (the field averaged over the lattice) is tracked as a strip chart, a
 * histogram and −ln of the histogram; a scan across the transition measures
 * ⟨|M|⟩, the susceptibility and the Binder cumulant on two lattice sizes.
 */

const SIZES = [
  { value: 16, label: '16 × 16' },
  { value: 32, label: '32 × 32' },
  { value: 48, label: '48 × 48' },
];
const LAMBDAS = [
  { value: 1.5, label: 'λ = 1.5' },
  { value: 3, label: 'λ = 3' },
  { value: 6, label: 'λ = 6' },
];
/**
 * Roughly where the transition sits for each λ, read off this demo's own
 * scans. Used only to place the slider and the scan window, never displayed.
 */
const TRANSITION_GUIDE: Record<number, number> = { 1.5: -0.38, 3: -0.68, 6: -1.22 };

const THERMALISATION = 300;
const MEASUREMENT_CAP = 300_000;
const HISTOGRAM_BINS = 61;
const STRIP_POINTS = 420;
/** Frames between cluster flips: slow enough that the picture never flashes. */
const CLUSTER_INTERVAL = 45;

const SCAN_SIZES = [16, 32];
const SCAN_POINTS = 17;
const SCAN_THERMALISATION = 400;
const SCAN_MEASUREMENTS = 4000;
const SCAN_CLUSTERS = 2;
const SMALL_LATTICE = '#65a30d';

type Speed = 'slow' | 'fast';

interface Sim {
  lat: Lattice;
  phi: Float64Array;
  rng: Rng;
  series: Float64Array;
  count: number;
  /** Sweeps still to discard before measuring. */
  discard: number;
  counts: number[];
  /** Half-width of the histogram's range of M. */
  range: number;
  strip: number[];
  sweeps: number;
  frames: number;
  flips: number;
}

function histogramRange(m2: number, lambda: number): number {
  return Math.max(0.5, 1.2 * classicalMinimum(m2, lambda));
}

function createSim(L: number, seed: number, m2: number, lambda: number): Sim {
  const lat = makeLattice([L, L]);
  const rng = makeRng(seed);
  const phi = Float64Array.from({ length: lat.volume }, () => 0.5 * rng.gaussian());
  return {
    lat,
    phi,
    rng,
    series: new Float64Array(MEASUREMENT_CAP),
    count: 0,
    discard: THERMALISATION,
    counts: new Array<number>(HISTOGRAM_BINS).fill(0),
    range: histogramRange(m2, lambda),
    strip: [],
    sweeps: 0,
    frames: 0,
    flips: 0,
  };
}

/** Forget the measurements (the parameters changed) but keep the field. */
function resetStatistics(sim: Sim, m2: number, lambda: number) {
  sim.count = 0;
  sim.discard = THERMALISATION;
  sim.counts.fill(0);
  sim.range = histogramRange(m2, lambda);
  sim.flips = 0;
}

function scanValues(lambda: number): number[] {
  const centre = TRANSITION_GUIDE[lambda];
  return Array.from({ length: SCAN_POINTS }, (_, i) => centre * (0.25 + (1.65 * i) / (SCAN_POINTS - 1)));
}

interface ScanSeries {
  colour: string;
  points: { m2: number; estimate: Estimate }[];
}

function ScanPlot({
  title,
  series,
  xRange,
  marker,
  reference,
  ariaLabel,
}: {
  title: string;
  series: ScanSeries[];
  xRange: [number, number];
  marker: number;
  reference?: { value: number; text: string };
  ariaLabel: string;
}) {
  const ref = useCanvas(
    (ctx, width, height) => {
      let top = reference ? reference.value : 0;
      let bottom = 0;
      for (const s of series) {
        for (const p of s.points) {
          top = Math.max(top, p.estimate.value + (Number.isFinite(p.estimate.error) ? p.estimate.error : 0));
          bottom = Math.min(bottom, p.estimate.value);
        }
      }
      if (!(top > 0)) top = 1;
      const plot = makePlot(width, height, xRange, [bottom * 1.1, top * 1.12], { left: 44, right: 12, top: 28, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(xRange[0], xRange[1], 3), niceTicks(bottom * 1.1, top * 1.12, 4), {
        xLabel: 'bare m²',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, top < 2 ? 1 : 0),
      });
      if (reference) {
        drawCurve(ctx, plot, [[xRange[0], reference.value], [xRange[1], reference.value]], INK.exact, 1.25, [5, 4]);
        label(ctx, reference.text, plot.left + plot.width - 4, plot.y(reference.value) + 10, INK.exact, 'right');
      }
      verticalMarker(ctx, plot, marker, INK.accent, []);
      for (const s of series) {
        drawCurve(ctx, plot, s.points.map((p) => [p.m2, p.estimate.value] as [number, number]), s.colour, 1);
        for (const p of s.points) {
          const { value, error } = p.estimate;
          errorPoint(ctx, plot, p.m2, value, value - error, value + error, s.colour, 2.2);
        }
      }
      label(ctx, title, plot.left + 2, 13, INK.text);
    },
    [series, xRange, marker, reference, title],
  );
  return <canvas ref={ref} className="h-[220px] w-full" role="img" aria-label={ariaLabel} />;
}

export function ThePhaseTransition() {
  const [L, setL] = useState(32);
  const [lambda, setLambda] = useState(3);
  const [m2, setM2] = useState(-0.72);
  const [clusters, setClusters] = useState(true);
  const [speed, setSpeed] = useState<Speed>('fast');
  const [playing, setPlaying] = useState(true);
  const [seed, setSeed] = useState(7);
  const [tick, setTick] = useState(0);

  const [scanning, setScanning] = useState(false);
  const [scanTick, setScanTick] = useState(0);
  const scanRef = useRef<PhaseScan | null>(null);

  // The field survives changes of m² and λ; only a new size or a reset rebuilds it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => createSim(L, seed, m2, lambda), [L, seed]);
  const params = { m2, lambda };
  const classical = classicalMinimum(m2, lambda);
  const full = sim.count >= MEASUREMENT_CAP;

  const sweep = () => {
    metropolisSweep(sim.lat, sim.phi, params, sim.rng);
    sim.sweeps++;
    const M = magnetisation(sim.phi);
    if (sim.discard > 0) {
      sim.discard--;
    } else if (sim.count < MEASUREMENT_CAP) {
      sim.series[sim.count++] = M;
      const bin = Math.floor(((M + sim.range) / (2 * sim.range)) * HISTOGRAM_BINS);
      if (bin >= 0 && bin < HISTOGRAM_BINS) sim.counts[bin]++;
    }
    return M;
  };

  const frame = (budgetMs: number) => {
    const start = performance.now();
    sim.frames++;
    if (clusters && sim.frames % CLUSTER_INTERVAL === 0) {
      const before = Math.sign(magnetisation(sim.phi));
      clusterFlip(sim.lat, sim.phi, sim.rng);
      if (Math.sign(magnetisation(sim.phi)) !== before) sim.flips++;
    }
    let M = sweep();
    if (speed === 'fast') {
      let n = 1;
      while (performance.now() - start < budgetMs && n < 400 && sim.count < MEASUREMENT_CAP) {
        M = sweep();
        n++;
      }
    }
    sim.strip.push(M);
    if (sim.strip.length > STRIP_POINTS) sim.strip.shift();
  };

  useChunkedLoop(
    (budgetMs) => {
      frame(budgetMs);
      setTick((t) => t + 1);
      if (sim.count >= MEASUREMENT_CAP) {
        setPlaying(false);
        return false;
      }
    },
    playing && !full,
    { budgetMs: 5 },
  );

  useChunkedLoop(
    (budgetMs) => {
      const scan = scanRef.current;
      if (!scan) return false;
      const start = performance.now();
      let done = false;
      while (!done && performance.now() - start < budgetMs) done = advancePhaseScan(scan, 8);
      setScanTick((t) => t + 1);
      if (done) return false;
    },
    scanning,
    { budgetMs: 8, onDone: () => setScanning(false) },
  );

  const changeParams = (next: { m2?: number; lambda?: number }) => {
    let newM2 = next.m2 ?? m2;
    const newLambda = next.lambda ?? lambda;
    if (next.lambda !== undefined && next.lambda !== lambda) {
      newM2 = Number((1.06 * TRANSITION_GUIDE[next.lambda]).toFixed(2));
      scanRef.current = null;
      setScanning(false);
      setScanTick((t) => t + 1);
    }
    setM2(newM2);
    setLambda(newLambda);
    resetStatistics(sim, newM2, newLambda);
    setTick((t) => t + 1);
  };

  const startScan = () => {
    scanRef.current = makePhaseScan({
      sizes: SCAN_SIZES,
      lambda,
      m2Values: scanValues(lambda),
      thermalisation: SCAN_THERMALISATION,
      measurements: SCAN_MEASUREMENTS,
      clusters: SCAN_CLUSTERS,
      seed: 100 + seed,
    });
    setScanning(true);
    setScanTick((t) => t + 1);
  };

  // Statistics of the live run, refreshed a few times a second.
  const statsKey = playing ? Math.floor(tick / 10) : tick;
  const summary: PhaseSummary | null = useMemo(
    () => (sim.count >= 40 ? phaseSummary(sim.series.subarray(0, sim.count), sim.lat.volume) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sim, statsKey],
  );

  const scan = scanRef.current;
  const scanSeries = useMemo(() => {
    const pick = (f: (s: PhaseSummary) => Estimate): ScanSeries[] =>
      SCAN_SIZES.map((_, sizeIndex) => ({
        colour: sizeIndex === 0 ? SMALL_LATTICE : INK.sampled,
        points: scan
          ? scan.results[sizeIndex].flatMap((r, i) => (r ? [{ m2: scan.config.m2Values[i], estimate: f(r) }] : []))
          : [],
      }));
    return { absM: pick((s) => s.absM), chi: pick((s) => s.susceptibility), binder: pick((s) => s.binder) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan, scanTick]);
  const scanWindow = useMemo<[number, number]>(() => {
    const values = scanValues(lambda);
    const pad = 0.06 * (values[0] - values[values.length - 1]);
    return [values[values.length - 1] - pad, values[0] + pad];
  }, [lambda]);
  const scanProgress = scan ? scan.work / scan.totalWork : 0;

  const fieldRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      paintField(ctx, sim.phi, L, x0, y0, side, 1 + 1.2 * classical);
      const M = magnetisation(sim.phi);
      label(ctx, `M = ${fixed(M, 3)}`, x0 + 8, y0 + 14, INK.text);
      label(ctx, `sweep ${sim.sweeps.toLocaleString('en-US')}`, x0 + side - 8, y0 + 14, INK.dim, 'right');
    },
    [tick, sim, L, classical],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const R = sim.range;
      const plot = makePlot(width, height, [0, STRIP_POINTS - 1], [-R, R], { left: 44, right: 12, top: 24, bottom: 14 });
      drawAxes(ctx, plot, [], niceTicks(-R, R, 4), { fmtY: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, [[0, 0], [STRIP_POINTS - 1, 0]], INK.axis, 1);
      if (classical > 0) {
        for (const s of [-1, 1]) {
          drawCurve(ctx, plot, [[0, s * classical], [STRIP_POINTS - 1, s * classical]], INK.open, 1, [4, 4]);
        }
      }
      const offset = STRIP_POINTS - sim.strip.length;
      drawCurve(ctx, plot, sim.strip.map((M, i) => [offset + i, M] as [number, number]), INK.sampled, 1.5);
      label(ctx, 'magnetisation M, frame by frame (newest on the right)', plot.left + 2, 11, INK.sampled);
    },
    [tick, sim, classical],
  );

  const histogramRef = useCanvas(
    (ctx, width, height) => {
      const R = sim.range;
      const peak = Math.max(1, ...sim.counts);
      const plot = makePlot(width, height, [-R, R], [0, peak * 1.15], { left: 44, right: 12, top: 24, bottom: 22 });
      drawAxes(ctx, plot, niceTicks(-R, R, 4), [], { fmtX: (v) => fixed(v, 1) });
      const binWidth = (2 * R) / HISTOGRAM_BINS;
      ctx.fillStyle = INK.sampled;
      sim.counts.forEach((c, i) => {
        if (!c) return;
        const x = plot.x(-R + i * binWidth);
        const y = plot.y(c);
        ctx.fillRect(x + 0.5, y, plot.width / HISTOGRAM_BINS - 1, plot.top + plot.height - y);
      });
      if (classical > 0) {
        verticalMarker(ctx, plot, classical, INK.open);
        verticalMarker(ctx, plot, -classical, INK.open);
      }
      label(ctx, `how often each M occurred (${sim.count.toLocaleString('en-US')} sweeps)`, plot.left + 2, 11, INK.sampled);
    },
    [tick, sim, classical],
  );

  const potentialRef = useCanvas(
    (ctx, width, height) => {
      const R = sim.range;
      const u = effectivePotential(sim.counts);
      const top = Math.max(4, ...u.filter((x) => Number.isFinite(x))) * 1.1;
      const plot = makePlot(width, height, [-R, R], [0, top], { left: 44, right: 12, top: 24, bottom: 34 });
      drawAxes(ctx, plot, niceTicks(-R, R, 4), niceTicks(0, top, 3), {
        xLabel: 'magnetisation M',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => fixed(v, 0),
      });
      const binWidth = (2 * R) / HISTOGRAM_BINS;
      u.forEach((value, i) => {
        if (!Number.isFinite(value)) return;
        const err = 1 / Math.sqrt(sim.counts[i]);
        errorPoint(ctx, plot, -R + (i + 0.5) * binWidth, value, value - err, value + err, INK.sampled, 2);
      });
      if (classical > 0) {
        verticalMarker(ctx, plot, classical, INK.open);
        verticalMarker(ctx, plot, -classical, INK.open);
        label(ctx, 'classical minimum', plot.x(classical) - 4, plot.top + 9, INK.open, 'right');
      }
      label(ctx, 'effective potential: −ln of the histogram', plot.left + 2, 11, INK.sampled);
    },
    [tick, sim, classical],
  );

  const binder = summary?.binder.value ?? NaN;
  const phase = !summary ? 'waiting' : binder > 0.55 ? 'broken' : binder < 0.2 ? 'symmetric' : 'critical';

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={fieldRef}
          className="h-[340px] w-full sm:h-[450px]"
          role="img"
          aria-label={`One configuration of the field on a ${L} by ${L} lattice at m squared ${fixed(m2, 2)} and lambda ${lambda}; its average is ${fixed(magnetisation(sim.phi), 3)}`}
        />
        <div className="grid">
          <canvas
            ref={stripRef}
            className="h-[130px] w-full"
            role="img"
            aria-label="Strip chart of the magnetisation as the simulation runs"
          />
          <canvas
            ref={histogramRef}
            className="h-[140px] w-full"
            role="img"
            aria-label={`Histogram of the magnetisation over ${sim.count} sweeps`}
          />
          <canvas
            ref={potentialRef}
            className="h-[180px] w-full"
            role="img"
            aria-label="Minus the logarithm of the histogram of the magnetisation: an effective potential, which develops a double well below the transition"
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              // At the cap, Play starts a fresh set of measurements from the current field.
              if (full) resetStatistics(sim, m2, lambda);
              setPlaying((p) => full || !p);
            }}
          >
            {playing && !full ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setTick((t) => t + 1);
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup
            options={SIZES}
            value={L}
            onValueChange={(size) => {
              setL(size);
              setTick((t) => t + 1);
            }}
            aria-label="Lattice size"
          />
          <OptionGroup options={LAMBDAS} value={lambda} onValueChange={(value) => changeParams({ lambda: value })} aria-label="Coupling λ" />
        </div>

        <LabeledSlider
          label="Bare m² (the classical potential becomes a double well below zero)"
          value={m2}
          displayValue={`m² = ${fixed(m2, 2)}`}
          min={Number((2.6 * TRANSITION_GUIDE[lambda]).toFixed(2))}
          max={0.4}
          step={0.01}
          onValueChange={(value) => changeParams({ m2: value })}
        />

        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'slow', label: 'One sweep per frame' },
              { value: 'fast', label: 'Fast' },
            ]}
            value={speed}
            onValueChange={(value: Speed) => {
              setSpeed(value);
              sim.strip.length = 0;
            }}
            aria-label="Simulation speed"
          />
          <ToggleButton
            pressed={clusters}
            onPressedChange={(on) => {
              setClusters(on);
              resetStatistics(sim, m2, lambda);
              setTick((t) => t + 1);
            }}
          >
            Cluster flips
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={summary ? plusMinus(summary.absM.value, summary.absM.error, 3) : '—'}
            label={`⟨|M|⟩, measured (classical minimum: ${classical > 0 ? fixed(classical, 2) : '0'})`}
          />
          <DemoStat
            value={summary ? plusMinus(summary.susceptibility.value, summary.susceptibility.error, 2) : '—'}
            label="susceptibility χ = V(⟨M²⟩ − ⟨|M|⟩²)"
          />
          <DemoStat
            value={summary ? plusMinus(summary.binder.value, summary.binder.error, 3) : '—'}
            label="Binder cumulant (0 symmetric, 2/3 broken)"
          />
          <DemoStat
            value={sim.discard > 0 ? `${sim.discard} to discard` : sim.count.toLocaleString('en-US')}
            label={
              sim.discard > 0
                ? `thermalising: the first ${THERMALISATION} sweeps are thrown away`
                : `sweeps measured (cap ${MEASUREMENT_CAP.toLocaleString('en-US')})${clusters ? `; ${sim.flips} sign flips by cluster` : ''}`
            }
          />
        </div>

        <DemoCallout tone="violet">
          The rule that generates these pictures is unchanged if every φ is replaced by −φ, at every value of m².{' '}
          {phase === 'symmetric' &&
            'Here the configurations respect that too: amber and blue patches balance, M hovers around zero, and the effective potential is a single well.'}
          {phase === 'critical' &&
            'Here the lattice is close to the transition: patches of every size come and go, M wanders widely, and the single well is flattening out.'}
          {phase === 'broken' &&
            'Here the configurations do not: one colour takes over, M sits near +v or −v, and the effective potential is a double well. Nothing chose the sign; the field had to fall one way.'}
          {phase === 'waiting' && 'Measurements are starting.'} On a finite lattice the field can still cross from one
          well to the other, and the larger the lattice the more rarely it does. On an infinite one it never would.
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="Scan" title="Sweep m² across the transition on two lattice sizes">
        A fresh simulation visits {SCAN_POINTS} values of m² on a {SCAN_SIZES[0]} × {SCAN_SIZES[0]} lattice and then on a{' '}
        {SCAN_SIZES[1]} × {SCAN_SIZES[1]} one. On the larger lattice the rise of ⟨|M|⟩ is steeper, the peak of the
        susceptibility taller, and the step in the Binder cumulant sharper. The violet line is the slider.
      </PanelHeading>
      <div className="grid sm:grid-cols-3" style={{ background: INK.background }}>
        <ScanPlot
          title="order parameter ⟨|M|⟩"
          series={scanSeries.absM}
          xRange={scanWindow}
          marker={m2}
          ariaLabel="The average size of the magnetisation against m squared for two lattice sizes"
        />
        <ScanPlot
          title="susceptibility χ"
          series={scanSeries.chi}
          xRange={scanWindow}
          marker={m2}
          ariaLabel="The susceptibility against m squared for two lattice sizes; it peaks at the transition"
        />
        <ScanPlot
          title="Binder cumulant"
          series={scanSeries.binder}
          xRange={scanWindow}
          marker={m2}
          reference={{ value: 2 / 3, text: '2/3' }}
          ariaLabel="The Binder cumulant against m squared for two lattice sizes; it steps from zero to two thirds"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={startScan} disabled={scanning}>
            {scan && !scanning ? 'Scan again' : 'Scan'}
          </ActionButton>
          {scanning && <ActionButton onClick={() => setScanning(false)}>Stop</ActionButton>}
          <div
            className="h-2 min-w-[120px] flex-1 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Scan progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(100 * scanProgress)}
          >
            <div className="h-full bg-primary" style={{ width: `${100 * scanProgress}%` }} />
          </div>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {scan ? `${Math.round(100 * scanProgress)}%` : 'not run yet'}
          </span>
          <span className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: SMALL_LATTICE }} />
              {SCAN_SIZES[0]} × {SCAN_SIZES[0]}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: INK.sampled }} />
              {SCAN_SIZES[1]} × {SCAN_SIZES[1]}
            </span>
          </span>
        </div>

        <DemoNote>
          Lattice units (spacing 1) and ħ = 1; the action is Σ [½(Δφ)² + ½m²φ² + (λ/4!)φ⁴] in two Euclidean
          dimensions, a toy for the four-dimensional theory. Amber is positive φ, sky blue negative; lime is measured,
          with one-standard-error bars from 20 bins (jackknife for χ and the Binder cumulant); the dashed grey lines
          are the classical minima ±√(−6m²/λ), which fluctuations pull inwards. The bars on the effective potential
          are counting errors only and are too small when successive sweeps are correlated. Each picture is a draw
          from the probability distribution e<sup>−S</sup>, and the strip chart runs in simulation steps, not in
          physical time. The live run uses Metropolis sweeps; with Cluster flips on, about once a second it also grows
          a cluster of like-signed sites (Wolff’s method) and flips its sign, which is how M gets from one well to the
          other. Switch it off to see how rarely local changes alone manage it. The scan uses a Metropolis sweep plus{' '}
          {SCAN_CLUSTERS} cluster flips per update, discards {SCAN_THERMALISATION} updates and measures{' '}
          {SCAN_MEASUREMENTS.toLocaleString('en-US')} at each point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
