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
} from '@/components/shared/DemoControls';
import {
  diracPacket,
  makeDiracStepper,
  makeGrid,
  negativeEnergyFraction,
  packetStepTransmission,
  projectEnergy,
  spinorDensity,
  stepPotential,
  stepReflection,
  weightRightOf,
  wkbKleinTransmission,
  type Spinor,
} from '@/lib/qft/relativistic-waves';
import {
  INK,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Legend, fixed, percent } from './shared';

/**
 * A Dirac wave packet meets a potential step. The split-step solver from the
 * library runs live; the transmitted fraction it measures is plotted against
 * the plane-wave formula for a sharp step. Above the density, a band diagram
 * shows why transmission returns for V > E + m: under the step the packet's
 * energy lies in the lower continuum.
 */

const M = 1;
const GRID = makeGrid(1024, 128);
const SIGMA = 3;
const X0 = -15;
const DT = 0.025;
/** Distance travelled by the packet's centre in one run: in to the step and well clear of it again. */
const TRAVEL = 34;
const X_VIEW = 40;
const V_MAX = 6;
const SCAN_HEIGHTS = Array.from({ length: 25 }, (_, i) => i * 0.25);

interface Run {
  spinor: Spinor;
  advance: (s: Spinor, steps?: number) => void;
  potential: Float64Array;
  steps: number;
  totalSteps: number;
}

function createRun(e: number, height: number, rise: number): Run {
  const p0 = Math.sqrt(e * e - M * M);
  const potential = stepPotential(GRID, height, rise);
  return {
    spinor: diracPacket(GRID, { sigma: SIGMA, x0: X0, p0, m: M, kind: 'positive' }),
    advance: makeDiracStepper(GRID, potential, DT, M),
    potential,
    steps: 0,
    totalSteps: Math.round((TRAVEL * e) / p0 / DT),
  };
}

function advanceRun(run: Run, steps: number) {
  const n = Math.min(steps, run.totalSteps - run.steps);
  if (n > 0) {
    run.advance(run.spinor, n);
    run.steps += n;
  }
}

interface Point {
  height: number;
  transmitted: number;
}

function fillUnder(
  ctx: CanvasRenderingContext2D,
  plot: ReturnType<typeof makePlot>,
  xs: Float64Array,
  ys: Float64Array,
  colour: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.beginPath();
  let started = false;
  let lastX = 0;
  for (let j = 0; j < xs.length; j++) {
    if (xs[j] < -X_VIEW || xs[j] > X_VIEW) continue;
    if (!started) {
      ctx.moveTo(plot.x(xs[j]), plot.y(0));
      started = true;
    }
    ctx.lineTo(plot.x(xs[j]), plot.y(ys[j]));
    lastX = xs[j];
  }
  ctx.lineTo(plot.x(lastX), plot.y(0));
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

export function KleinParadox() {
  const [energy, setEnergy] = useState(1.5);
  const [height, setHeight] = useState(3.5);
  const [rise, setRise] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [, setTick] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(0);
  const [measured, setMeasured] = useState<{ key: string; points: Point[] }>({ key: '', points: [] });

  const p0 = Math.sqrt(energy * energy - M * M);
  const key = `${energy}:${rise}`;
  const points = measured.key === key ? measured.points : [];

  // The live run: rebuilt whenever a parameter changes, advanced in place by the loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useMemo(() => createRun(energy, height, rise), [energy, height, rise, nonce]);

  const record = (h: number, transmitted: number) => {
    setMeasured((prev) => {
      const kept = prev.key === key ? prev.points.filter((p) => Math.abs(p.height - h) > 1e-9) : [];
      return { key, points: [...kept, { height: h, transmitted }] };
    });
  };

  const stepsPerFrame = Math.ceil(run.totalSteps / 260);
  useAnimationLoop(() => {
    advanceRun(run, stepsPerFrame);
    setTick((t) => t + 1);
    if (run.steps >= run.totalSteps) {
      setPlaying(false);
      record(height, weightRightOf(GRID, run.spinor, 0));
    }
  }, playing && run.steps < run.totalSteps);

  // The scan: one full run per barrier height, in slices.
  const scan = useRef<{ index: number; run: Run | null }>({ index: 0, run: null });
  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      const state = scan.current;
      while (performance.now() - started < budgetMs) {
        if (state.index >= SCAN_HEIGHTS.length) return false;
        if (!state.run) state.run = createRun(energy, SCAN_HEIGHTS[state.index], rise);
        advanceRun(state.run, 40);
        if (state.run.steps >= state.run.totalSteps) {
          record(SCAN_HEIGHTS[state.index], weightRightOf(GRID, state.run.spinor, 0));
          state.run = null;
          state.index += 1;
          setScanDone(state.index);
        }
      }
      return true;
    },
    scanning,
    { budgetMs: 10, onDone: () => setScanning(false) }
  );

  const restart = (play: boolean) => {
    setNonce((n) => n + 1);
    setPlaying(play);
  };
  const change = (setter: (v: number) => void, stopScan: boolean) => (v: number) => {
    setter(v);
    setPlaying(true);
    if (stopScan) setScanning(false);
  };

  const formula = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 240; i++) {
      const v = (V_MAX * i) / 240;
      pts.push([v, packetStepTransmission(p0, SIGMA, v, M)]);
    }
    return pts;
  }, [p0]);
  const semiclassical = useMemo(() => {
    if (rise <= 0) return null;
    const pts: [number, number][] = [];
    for (let i = 0; i <= 120; i++) {
      const v = energy + M + ((V_MAX - energy - M) * i) / 120;
      pts.push([v, wkbKleinTransmission(energy, v, rise, M)]);
    }
    return pts;
  }, [energy, rise]);

  const transmitted = weightRightOf(GRID, run.spinor, 0);
  const negative = negativeEnergyFraction(GRID, run.spinor, M);
  const predicted = packetStepTransmission(p0, SIGMA, height, M);
  const time = run.steps * DT;
  const finished = run.steps >= run.totalSteps;
  const regime = height < energy - M ? 'ordinary' : height <= energy + M ? 'gap' : 'klein';
  const naive = stepReflection(energy, height, M, true);
  const wkb = regime === 'klein' && rise > 0 ? wkbKleinTransmission(energy, height, rise, M) : null;

  const waveRef = useCanvas(
    (ctx, width, canvasHeight) => {
      const side = { left: 44, right: 12 };
      const split = Math.round(canvasHeight * 0.4);
      // Band diagram.
      const bands = makePlot(width, canvasHeight, [-X_VIEW, X_VIEW], [-2.5, 8.5], {
        ...side,
        top: 10,
        bottom: canvasHeight - split,
      });
      const xs = GRID.x;
      const upper = new Float64Array(GRID.n);
      const lower = new Float64Array(GRID.n);
      for (let j = 0; j < GRID.n; j++) {
        upper[j] = run.potential[j] + M;
        lower[j] = run.potential[j] - M;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(bands.left, bands.top, bands.width, bands.height);
      ctx.clip();
      const band = (edge: Float64Array, toTop: boolean, colour: string) => {
        ctx.beginPath();
        const far = toTop ? bands.top : bands.top + bands.height;
        ctx.moveTo(bands.left, far);
        for (let j = 0; j < GRID.n; j++) {
          if (xs[j] < -X_VIEW - 1 || xs[j] > X_VIEW + 1) continue;
          ctx.lineTo(bands.x(xs[j]), bands.y(edge[j]));
        }
        ctx.lineTo(bands.left + bands.width, far);
        ctx.closePath();
        ctx.fillStyle = colour;
        ctx.fill();
      };
      band(upper, true, INK.particleSoft);
      band(lower, false, INK.antiparticleSoft);
      ctx.restore();
      const edgeCurve = (edge: Float64Array): [number, number][] =>
        Array.from(xs, (x, j) => [x, edge[j]] as [number, number]).filter(([x]) => Math.abs(x) <= X_VIEW);
      drawCurve(ctx, bands, edgeCurve(upper), INK.particle, 1.25);
      drawCurve(ctx, bands, edgeCurve(lower), INK.antiparticle, 1.25);
      drawCurve(
        ctx,
        bands,
        [
          [-X_VIEW, energy],
          [X_VIEW, energy],
        ],
        INK.text,
        1.25,
        [6, 4]
      );
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(bands.left, bands.top, bands.width, bands.height);
      label(ctx, 'energy', 6, bands.top + 8, INK.dim);
      label(ctx, `packet energy E = ${fixed(energy, 2)}`, bands.x(-X_VIEW) + 6, bands.y(energy) - 9, INK.text);
      label(ctx, 'positive-energy states', bands.x(-X_VIEW) + 6, bands.top + 12, INK.particle);
      label(ctx, 'negative-energy states', bands.x(X_VIEW) - 6, bands.top + bands.height - 10, INK.antiparticle, 'right');
      if (regime === 'gap') label(ctx, 'E in the gap: no travelling wave', bands.x(X_VIEW) - 6, bands.y(energy) - 9, INK.text, 'right');
      if (regime === 'klein')
        label(ctx, 'E in the lower continuum', bands.x(X_VIEW) - 6, bands.y(energy) + 10, INK.antiparticle, 'right');

      // Densities.
      const plot = makePlot(width, canvasHeight, [-X_VIEW, X_VIEW], [0, 0.3], { ...side, top: split + 10, bottom: 36 });
      drawAxes(ctx, plot, [-40, -20, 0, 20, 40], [0, 0.1, 0.2, 0.3], {
        xLabel: 'position x (Compton wavelengths); the step is at x = 0',
        yLabel: 'density',
        fmtX: (v) => String(v).replace('-', '−'),
        fmtY: (v) => fixed(v, 1),
      });
      const plus = spinorDensity(projectEnergy(GRID, run.spinor, M, 1));
      const minus = spinorDensity(projectEnergy(GRID, run.spinor, M, -1));
      const total = spinorDensity(run.spinor);
      fillUnder(ctx, plot, xs, plus, 'rgba(251, 191, 36, 0.45)');
      fillUnder(ctx, plot, xs, minus, 'rgba(56, 189, 248, 0.6)');
      const line = (d: Float64Array): [number, number][] =>
        Array.from(xs, (x, j) => [x, d[j]] as [number, number]).filter(([x]) => Math.abs(x) <= X_VIEW);
      drawCurve(ctx, plot, line(plus), INK.particle, 1.25);
      drawCurve(ctx, plot, line(minus), INK.antiparticle, 1.5);
      drawCurve(ctx, plot, line(total), INK.text, 1);
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [0, 0.3],
        ],
        INK.vertex,
        1,
        [4, 4]
      );
      label(ctx, `t = ${fixed(time, 1)}`, plot.left + plot.width - 6, plot.top + 12, INK.dim, 'right');
    },
    [run, run.steps, energy, regime]
  );

  const chartRef = useCanvas(
    (ctx, width, canvasHeight) => {
      const plot = makePlot(width, canvasHeight, [0, V_MAX], [0, 1.08], { left: 44, right: 12, top: 22, bottom: 36 });
      // The gap E − m ≤ V ≤ E + m.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
      const g0 = plot.x(Math.max(0, energy - M));
      const g1 = plot.x(Math.min(V_MAX, energy + M));
      ctx.fillRect(g0, plot.top, g1 - g0, plot.height);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'step height V (units of m)',
        yLabel: 'transmitted fraction',
        fmtY: (v) => fixed(v, 2),
      });
      if (g0 - plot.left > 56) label(ctx, 'ordinary', (plot.left + g0) / 2, plot.top - 10, INK.dim, 'center');
      label(ctx, 'total reflection', (g0 + g1) / 2, plot.top - 10, INK.dim, 'center');
      if (plot.left + plot.width - g1 > 80)
        label(ctx, 'Klein tunnelling', (g1 + plot.left + plot.width) / 2, plot.top - 10, INK.antiparticle, 'center');
      drawCurve(ctx, plot, formula, INK.exact, 2);
      if (semiclassical) drawCurve(ctx, plot, semiclassical, INK.exact, 1.5, [5, 4]);
      drawCurve(
        ctx,
        plot,
        [
          [height, 0],
          [height, 1.08],
        ],
        INK.accent,
        1,
        [3, 3]
      );
      for (const p of points) disc(ctx, plot.x(p.height), plot.y(p.transmitted), 3.5, INK.sampled);
      // The live run.
      ctx.strokeStyle = INK.sampled;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plot.x(height), plot.y(Math.min(transmitted, 1.08)), 6, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [formula, semiclassical, points, height, energy, transmitted]
  );

  return (
    <DemoFrame>
      <canvas
        ref={waveRef}
        className="h-[380px] w-full"
        role="img"
        aria-label={`A Dirac wave packet of energy ${fixed(energy, 2)} at a potential step of height ${fixed(height, 2)}: ${percent(transmitted)} of it is beyond the step at time ${fixed(time, 1)}`}
      />
      <canvas
        ref={chartRef}
        className="h-[230px] w-full"
        role="img"
        aria-label={`Transmitted fraction against step height: simulation points against the sharp-step formula, which gives ${percent(predicted)} here`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={percent(transmitted)}
            label={finished ? 'transmitted, measured from the simulation' : 'beyond the step so far (run in progress)'}
          />
          <DemoStat value={percent(predicted)} label="sharp-step formula, averaged over the packet" tone="emerald" />
          <DemoStat value={percent(negative)} label="weight in negative-kinetic-energy states" tone="cyan" />
          {regime === 'klein' ? (
            <DemoStat value={fixed(naive, 2)} label="reflection coefficient from the naive choice of wave" alarming />
          ) : (
            <DemoStat value={fixed(time, 1)} label="time t (units of ħ/mc²)" />
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Step height V (units of m)"
            value={height}
            min={0}
            max={V_MAX}
            step={0.05}
            displayValue={fixed(height, 2)}
            onValueChange={change(setHeight, false)}
          />
          <LabeledSlider
            label="Width of the rise (Compton wavelengths)"
            value={rise}
            min={0}
            max={4}
            step={0.1}
            displayValue={rise === 0 ? 'sharp' : fixed(rise, 1)}
            onValueChange={change(setRise, true)}
          />
          <LabeledSlider
            label="Packet energy E (units of m)"
            value={energy}
            min={1.2}
            max={3}
            step={0.05}
            displayValue={fixed(energy, 2)}
            onValueChange={change(setEnergy, true)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (finished) restart(true);
              else setPlaying(!playing);
            }}
          >
            {playing && !finished ? 'Pause' : finished ? 'Run again' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={finished}
            onClick={() => {
              setPlaying(false);
              advanceRun(run, 80);
              setTick((t) => t + 1);
              if (run.steps >= run.totalSteps) record(height, weightRightOf(GRID, run.spinor, 0));
            }}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => restart(false)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              if (scanning) {
                setScanning(false);
                return;
              }
              scan.current = { index: 0, run: null };
              setScanDone(0);
              setPlaying(false);
              setScanning(true);
            }}
          >
            {scanning ? `Stop scan (${scanDone} of ${SCAN_HEIGHTS.length})` : `Scan ${SCAN_HEIGHTS.length} step heights`}
          </ActionButton>
        </div>
        <DemoCallout tone={regime === 'klein' ? 'cyan' : regime === 'gap' ? 'rose' : 'amber'}>
          {regime === 'ordinary' ? (
            <>
              <strong>V &lt; E − m: ordinary scattering.</strong> The packet has kinetic energy to spare. Part of it
              reflects and part carries on more slowly, still in positive-energy states.
            </>
          ) : regime === 'gap' ? (
            <>
              <strong>E − m ≤ V ≤ E + m: total reflection.</strong> Under the step the packet’s energy falls in the gap
              between the two continua, where no travelling wave exists. The wave reaches about a Compton wavelength
              into the step, dies away, and all of it comes back.
            </>
          ) : (
            <>
              <strong>V &gt; E + m: transmission returns.</strong> Under the step the packet’s energy lies in the
              lower continuum, so a travelling wave exists again, built entirely from negative-kinetic-energy states.
              {wkb !== null && (
                <>
                  {' '}
                  With the rise spread over {fixed(rise, 1)} Compton wavelengths the wave must tunnel through the gap
                  first; the semiclassical estimate is {percent(wkb)}.
                </>
              )}{' '}
              A theory of one particle has no room for this. In field theory a potential that climbs by more than 2m
              within about a Compton wavelength creates particle–antiparticle pairs, and the wave under the step is
              read as an antiparticle state.
            </>
          )}
        </DemoCallout>
        <Legend
          items={[
            { colour: INK.particle, label: 'part in positive-kinetic-energy states' },
            { colour: INK.antiparticle, label: 'part in negative-kinetic-energy states' },
            { colour: INK.text, label: 'total density' },
            { colour: INK.sampled, label: 'transmitted fraction from the simulation' },
            { colour: INK.exact, label: 'plane-wave formula for a sharp step' },
            ...(semiclassical ? [{ colour: INK.exact, label: 'semiclassical tunnelling estimate', dashed: true }] : []),
          ]}
        />
        <DemoNote>
          Natural units, ħ = c = 1, m = 1; one space dimension, H = σ<sub>x</sub>p + σ<sub>z</sub>m + V(x). The packet
          is 3 Compton wavelengths wide and built from positive-energy states. It is evolved by a split-step method
          (time step 0.025) on a ring of 1,024 points, 128 units round; each run stops once the packet’s centre has
          travelled 34 units, before anything reaches the far side of the ring. The simulation is deterministic, with
          no statistical error; for a sharp step it agrees with the formula to within a few per cent of the value. The
          scan runs all 25 heights in a few seconds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
