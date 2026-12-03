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
import { makeRng, meanAndError, type Rng } from '@/lib/qft/numerics';
import {
  correlatorAlong,
  freePropagator,
  freeSliceCorrelator,
  latticeEnergy,
  makeLattice,
  sampleFreeField,
  sliceCorrelator,
  type Lattice,
} from '@/lib/qft/scalar-lattice';
import {
  addPower,
  continuumPropagator2D,
  discAverage,
  discOffsets,
  effectiveMassEstimate,
  expectedPower,
  fieldPower,
  kernelPower,
  makePowerBins,
  sampledCorrelation,
  smearedCovariance,
  type PowerBins,
} from '@/lib/qft/vacuum';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, paintField, plusMinus, pull } from './plot';

/**
 * The two-point function of the vacuum, measured. Samples accumulate into
 * ⟨φ(0) φ(r)⟩ with error bars, drawn against the exact lattice propagator
 * and the continuum K₀(mr)/(2π); the zero-momentum time-slice correlator
 * gives an effective mass, as in lattice QCD; and two separated discs show
 * that the vacuum is correlated between regions that do not touch.
 */

const N = 64;
const HALF = N / 2;
const INITIAL_SAMPLES = 400;
const SAMPLE_CAP = 3000;
const MASS_TIMES = 24;
const READ_AT = 2;
const LEFT_DISC = 14;
const MAX_SEPARATION = 36;
const MARGIN = { left: 52, right: 14, top: 26, bottom: 40 };

interface Sim {
  rng: Rng;
  lat: Lattice;
  phi: Float64Array;
  acc: PowerBins;
  /** corr[r] is the time series of the site-averaged φ(x) φ(x + r), over both directions. */
  corr: number[][];
  /** slice[t] is the time series of the zero-momentum slice correlator. */
  slice: number[][];
}

function measure(sim: Sim, m: number, show: boolean) {
  const phi = sampleFreeField([N, N], m * m, sim.rng);
  const alongX = correlatorAlong(sim.lat, phi, 0);
  const alongY = correlatorAlong(sim.lat, phi, 1);
  for (let r = 0; r <= HALF; r++) sim.corr[r].push((alongX[r] + alongY[r]) / 2);
  const slices = sliceCorrelator(sim.lat, phi);
  for (let t = 0; t <= HALF; t++) sim.slice[t].push(slices[t]);
  addPower(sim.acc, fieldPower(N, phi));
  if (show) sim.phi = phi;
}

function createSim(m: number, seed: number): Sim {
  const sim: Sim = {
    rng: makeRng(seed),
    lat: makeLattice([N, N]),
    phi: new Float64Array(N * N),
    acc: makePowerBins(N * N),
    corr: Array.from({ length: HALF + 1 }, () => []),
    slice: Array.from({ length: HALF + 1 }, () => []),
  };
  measure(sim, m, true);
  return sim;
}

const log10 = (v: number) => (v > 0 ? Math.log10(v) : NaN);

export function VacuumCorrelations() {
  const [m, setM] = useState(0.3);
  const [seed, setSeed] = useState(5);
  const [target, setTarget] = useState(INITIAL_SAMPLES);
  const [logAxis, setLogAxis] = useState(true);
  const [R, setR] = useState(3);
  const [separation, setSeparation] = useState(12);
  const [tick, setTick] = useState(0);

  const sim = useMemo(() => createSim(m, seed), [m, seed]);
  const count = sim.acc.count;
  const goal = Math.min(target, SAMPLE_CAP);
  const running = count < goal;
  const lastShown = useRef(0);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (sim.acc.count < goal && performance.now() - start < budgetMs) {
        const show = start - lastShown.current > 300;
        if (show) lastShown.current = start;
        measure(sim, m, show);
      }
      setTick((t) => t + 1);
    },
    running,
    { budgetMs: 6 },
  );

  const restart = (next: { m?: number; seed?: number }) => {
    if (next.m !== undefined) setM(next.m);
    if (next.seed !== undefined) setSeed(next.seed);
    setTarget(INITIAL_SAMPLES);
  };

  // Exact curves.
  const m2 = m * m;
  const energy = latticeEnergy(m2, 0);
  const exactG = useMemo(
    () => Array.from({ length: HALF + 1 }, (_, r) => freePropagator([N, N], m2, [r, 0])),
    [m2],
  );
  const continuum = useMemo(() => {
    const pts: [number, number][] = [];
    for (let r = 0.2; r <= HALF + 1e-9; r += 0.2) pts.push([r, continuumPropagator2D(m, r)]);
    return pts;
  }, [m]);
  const exactSlice = useMemo(() => Array.from({ length: HALF + 1 }, (_, t) => freeSliceCorrelator(N, m2, t)), [m2]);
  const power = useMemo(() => expectedPower(N, m2), [m2]);

  // Measurements.
  const measured = useMemo(
    () => ({
      corr: sim.corr.map((series) => meanAndError(series, 20)),
      slice: sim.slice.map((series) => meanAndError(series, 20)),
      mass: Array.from({ length: MASS_TIMES }, (_, t) => effectiveMassEstimate(sim.slice[t], sim.slice[t + 1], t, N)),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sim, count],
  );
  const massHere = measured.mass[READ_AT];

  // Two discs.
  const d = Math.max(2 * R + 1, Math.min(MAX_SEPARATION, separation));
  const offsets = useMemo(() => discOffsets(R), [R]);
  const kernel = useMemo(() => kernelPower(N, R), [R]);
  const exactRho = useMemo(
    () => smearedCovariance(N, kernel, power, d) / smearedCovariance(N, kernel, power),
    [kernel, power, d],
  );
  const rho = useMemo(
    () => sampledCorrelation(N, kernel, sim.acc, d),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kernel, d, sim, count],
  );
  const leftAverage = discAverage(N, sim.phi, LEFT_DISC, HALF, offsets);
  const rightAverage = discAverage(N, sim.phi, LEFT_DISC + d, HALF, offsets);

  const correlatorRef = useCanvas(
    (ctx, width, height) => {
      const scale = logAxis ? log10 : (v: number) => v;
      const floor = Math.max(log10(exactG[HALF]) - 0.4, log10(exactG[0]) - 4.5);
      const yRange: [number, number] = logAxis ? [floor, log10(exactG[0]) + 0.35] : [-0.06 * exactG[0], exactG[0] * 1.2];
      const plot = makePlot(width, height, [-0.8, HALF + 0.8], yRange, MARGIN);
      drawAxes(ctx, plot, [0, 8, 16, 24, 32], logAxis ? niceTicks(Math.ceil(yRange[0]), yRange[1], 4).filter(Number.isInteger) : niceTicks(0, yRange[1], 4), {
        xLabel: 'separation r (sites)',
        yLabel: logAxis ? '⟨φ(0) φ(r)⟩, log scale' : '⟨φ(0) φ(r)⟩',
        fmtY: logAxis ? (v) => `10^${v}`.replace('-', '−') : String,
      });
      if (logAxis) {
        // A pure exponential e^(−mr) through the exact value at r = 12.
        const anchor = 12;
        drawCurve(
          ctx,
          plot,
          [0, HALF].map((r) => [r, log10(exactG[anchor]) - (m * (r - anchor)) / Math.LN10] as [number, number]),
          INK.ir,
          1.25,
          [2, 4],
        );
      }
      drawCurve(ctx, plot, continuum.map(([r, g]) => [r, scale(g)] as [number, number]), INK.dim, 1.5, [6, 4]);
      drawCurve(ctx, plot, exactG.map((g, r) => [r, scale(g)] as [number, number]), INK.exact, 2);
      measured.corr.forEach((s, r) => {
        if (logAxis && !(s.mean > 0)) return;
        const low = scale(s.mean - s.error);
        errorPoint(ctx, plot, r, scale(s.mean), Number.isFinite(low) ? low : yRange[0], scale(s.mean + s.error));
      });
      label(ctx, `sampled, ${count.toLocaleString('en-US')} draws`, plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'exact on the lattice', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'dashed: continuum K_0(mr)/(2π)', plot.left + plot.width - 6, plot.top + 12, INK.dim, 'right');
      if (logAxis) label(ctx, 'dotted: slope −m', plot.left + plot.width - 6, plot.top + 28, INK.ir, 'right');
    },
    [exactG, continuum, measured, logAxis, count, m],
  );

  const sliceRef = useCanvas(
    (ctx, width, height) => {
      const yRange: [number, number] = [
        Math.max(log10(exactSlice[HALF]) - 0.4, log10(exactSlice[0]) - 4.5),
        log10(exactSlice[0]) + 0.35,
      ];
      const plot = makePlot(width, height, [-0.8, HALF + 0.8], yRange, MARGIN);
      drawAxes(ctx, plot, [0, 8, 16, 24, 32], niceTicks(Math.ceil(yRange[0]), yRange[1], 4).filter(Number.isInteger), {
        xLabel: 'time separation t (sites)',
        yLabel: 'slice correlator C(t), log scale',
        fmtY: (v) => `10^${v}`.replace('-', '−'),
      });
      drawCurve(ctx, plot, exactSlice.map((c, t) => [t, log10(c)] as [number, number]), INK.exact, 2);
      measured.slice.forEach((s, t) => {
        if (!(s.mean > 0)) return;
        const low = log10(s.mean - s.error);
        errorPoint(ctx, plot, t, log10(s.mean), Number.isFinite(low) ? low : yRange[0], log10(s.mean + s.error));
      });
      label(ctx, 'whole time slices, sampled', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'exact', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
    },
    [exactSlice, measured],
  );

  const massRef = useCanvas(
    (ctx, width, height) => {
      const top = 2 * energy;
      const plot = makePlot(width, height, [-0.8, MASS_TIMES - 0.2], [0, top], MARGIN);
      drawAxes(ctx, plot, [0, 4, 8, 12, 16, 20], niceTicks(0, top, 4), {
        xLabel: 'time separation t (sites)',
        yLabel: 'effective mass',
      });
      drawCurve(ctx, plot, [[-0.8, energy], [MASS_TIMES, energy]], INK.exact, 2);
      drawCurve(ctx, plot, [[-0.8, m], [MASS_TIMES, m]], INK.dim, 1.25, [5, 4]);
      measured.mass.forEach((est, t) => {
        if (!Number.isFinite(est.value) || !Number.isFinite(est.error) || est.error > energy) return;
        errorPoint(ctx, plot, t, est.value, est.value - est.error, est.value + est.error);
      });
      // The point the readout quotes.
      if (Number.isFinite(massHere.value)) {
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(plot.x(READ_AT), plot.y(Math.min(top, Math.max(0, massHere.value))), 7, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, 'mass from the decay rate', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'exact lattice energy E', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'dashed: the input m', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
    },
    [measured, energy, m, massHere],
  );

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      const cell = side / N;
      paintField(ctx, sim.phi, N, x0, y0, side, 2.5 * Math.sqrt(exactG[0]));
      const ring = (cx: number, value: number, name: string) => {
        const px = x0 + (cx + 0.5) * cell;
        const py = y0 + (HALF + 0.5) * cell;
        ctx.fillStyle = 'rgba(167, 139, 250, 0.2)';
        for (const [dx, dy] of offsets) ctx.fillRect(x0 + (cx + dx) * cell, y0 + (HALF + dy) * cell, cell, cell);
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, (R + 0.5) * cell, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, `${name} ${fixed(value, 2)}`, px, py - (R + 0.5) * cell - 12, INK.text, 'center');
      };
      ring(LEFT_DISC, leftAverage, 'A:');
      ring(LEFT_DISC + d, rightAverage, 'B:');
      const py = y0 + (HALF + 0.5) * cell + (R + 0.5) * cell + 14;
      ctx.strokeStyle = INK.dim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + (LEFT_DISC + 0.5) * cell, py - 5);
      ctx.lineTo(x0 + (LEFT_DISC + 0.5) * cell, py + 5);
      ctx.moveTo(x0 + (LEFT_DISC + 0.5) * cell, py);
      ctx.lineTo(x0 + (LEFT_DISC + d + 0.5) * cell, py);
      ctx.moveTo(x0 + (LEFT_DISC + d + 0.5) * cell, py - 5);
      ctx.lineTo(x0 + (LEFT_DISC + d + 0.5) * cell, py + 5);
      ctx.stroke();
      label(ctx, `d = ${d} sites — drag B`, x0 + (LEFT_DISC + d / 2 + 0.5) * cell, py + 13, INK.text, 'center');
    },
    [tick, sim, exactG, offsets, R, d, leftAverage, rightAverage],
  );

  const dragDisc = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0 && e.pointerType === 'mouse') return;
    const [px] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const side = Math.min(box.width, box.height);
    const x = ((px - (box.width - side) / 2) / side) * N - 0.5;
    setSeparation(Math.max(2 * R + 1, Math.min(MAX_SEPARATION, Math.round(x - LEFT_DISC))));
  };

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={correlatorRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The two-point function of the vacuum against separation, from ${count} samples, with the exact lattice propagator and the continuum Bessel-function form`}
        />
        <canvas
          ref={mapRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          onPointerDown={dragDisc}
          onPointerMove={dragDisc}
          role="img"
          aria-label={`One sample of the vacuum with two discs of radius ${R} sites, ${d} sites apart. Their correlation coefficient is ${fixed(exactRho, 3)}.`}
        />
        <canvas
          ref={sliceRef}
          className="h-[250px] w-full"
          role="img"
          aria-label="The correlator of whole time slices against time separation on a logarithmic axis: a straight line, measured and exact"
        />
        <canvas
          ref={massRef}
          className="h-[250px] w-full"
          role="img"
          aria-label={`Effective mass against time separation, levelling off at the exact lattice energy ${fixed(energy, 4)}`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {running ? (
            <ActionButton primary onClick={() => setTarget(count)}>
              Pause
            </ActionButton>
          ) : (
            <ActionButton primary onClick={() => setTarget(SAMPLE_CAP)} disabled={count >= SAMPLE_CAP}>
              Run
            </ActionButton>
          )}
          <ActionButton onClick={() => restart({ seed: seed + 1 })}>Reset</ActionButton>
          <ToggleButton pressed={logAxis} onPressedChange={setLogAxis}>
            Logarithmic axis
          </ToggleButton>
          <span className="text-xs text-muted-foreground">
            {count.toLocaleString('en-US')} of at most {SAMPLE_CAP.toLocaleString('en-US')} samples
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Mass m put into the field"
            value={m}
            displayValue={`m = ${m.toFixed(2)}`}
            min={0.1}
            max={1}
            step={0.05}
            onValueChange={(value) => restart({ m: value })}
          />
          <LabeledSlider
            label="Radius R of the two discs"
            value={R}
            displayValue={`R = ${R}`}
            min={1}
            max={6}
            step={1}
            onValueChange={setR}
          />
          <LabeledSlider
            label="Distance d between their centres"
            value={d}
            displayValue={`d = ${d}, gap ${d - 2 * R - 1} sites`}
            min={2 * R + 1}
            max={MAX_SEPARATION}
            step={1}
            onValueChange={setSeparation}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={plusMinus(massHere.value, massHere.error, 3)}
            label={`mass read from the decay at t = ${READ_AT} (jackknife error)`}
           
          />
          <DemoStat
            value={fixed(energy, 4)}
            label={`exact lattice energy E; input m = ${m.toFixed(2)} (measured is ${pull(massHere.value, massHere.error, energy)} away)`}
            tone="emerald"
          />
          <DemoStat value={plusMinus(rho.value, rho.error, 3)} label="correlation between discs A and B, sampled" />
          <DemoStat
            value={fixed(exactRho, 3)}
            label={`exact correlation coefficient (sample is ${pull(rho.value, rho.error, exactRho)} away)`}
            tone="emerald"
          />
        </div>

        <DemoCallout tone="violet">
          Nobody told the measurement the mass. It comes out of how fast the vacuum’s correlations die away: the slice
          correlator falls by a factor e<sup>−E</sup> per site, here with E = {fixed(energy, 4)} for an input m ={' '}
          {m.toFixed(2)} (on a lattice cosh E = 1 + m<sup>2</sup>/2, so E is slightly below m). Lattice QCD measures
          the proton’s mass by the same procedure, on a four-dimensional lattice with quark and gluon fields. The
          discs A and B share no site, yet their averages move together with correlation {fixed(exactRho, 3)}; widen
          the gap and it falls away over a few correlation lengths, ξ = 1/m = {fixed(1 / m, 1)} sites.
        </DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1 and lattice units on a periodic 64 × 64 lattice; one direction is called time. Lime
          points are averages over independent samples, with one-standard-error bars from 20 bins; emerald is exact;
          the grey dashed curve is the continuum K<sub>0</sub>(mr)/(2π), which parts from the lattice below a site or
          so and near half the box, where the periodic copies add in. On the log axis the two-point function is close
          to a straight line of slope −m but not exactly one (K<sub>0</sub> carries a factor 1/√r); the slice
          correlator is exactly a cosh. Points far out sit in the noise: a correlator smaller than its error bar says
          nothing, and non-positive averages are left off the log axis. The picture shows one sample at a time, an
          independent draw, not a frame of a film.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
