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
} from '@/components/shared/DemoControls';
import { makeRng, type Rng } from '@/lib/qft/numerics';
import { sampleFreeField } from '@/lib/qft/scalar-lattice';
import {
  addPower,
  discAverage,
  discOffsets,
  expectedPower,
  fieldPower,
  kernelPower,
  makePowerBins,
  sampledCovariance,
  siteVariance,
  smearedCovariance,
  type PowerBins,
} from '@/lib/qft/vacuum';
import { INK, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, paintField, plusMinus, pull, verticalMarker } from './plot';

/**
 * Independent draws of a free field from its vacuum distribution, in two
 * Euclidean dimensions. A disc the reader moves reports the field averaged
 * over it; the variance of that average is measured over the samples and
 * drawn against the exact value, as a function of the disc's radius. A second
 * plot shows the single-site variance growing without limit as the lattice
 * spacing shrinks at a fixed physical mass.
 */

const SIZES = [
  { value: 64, label: '64 × 64 sites' },
  { value: 128, label: '128 × 128 sites' },
];
const RADII = Array.from({ length: 17 }, (_, i) => i);
const SCALING_SIZES = [8, 16, 32, 64, 128, 256, 512];
const INITIAL_SAMPLES = 60;
const SAMPLE_CAP = 4000;
const PLAY_INTERVAL_MS = 280;
const LOG2_STEP = Math.log(2) / (2 * Math.PI);

interface Sim {
  rng: Rng;
  /** The configuration on screen. */
  phi: Float64Array;
  acc: PowerBins;
}

function createSim(n: number, m: number, seed: number): Sim {
  const rng = makeRng(seed);
  const phi = sampleFreeField([n, n], m * m, rng);
  const acc = makePowerBins(n * n);
  addPower(acc, fieldPower(n, phi));
  return { rng, phi, acc };
}

export function SamplingTheVacuum() {
  const [n, setN] = useState(64);
  const [m, setM] = useState(0.25);
  const [R, setR] = useState(3);
  const [seed, setSeed] = useState(11);
  const [playing, setPlaying] = useState(false);
  const [target, setTarget] = useState(INITIAL_SAMPLES);
  const [tick, setTick] = useState(0);
  /** Centre of the disc as fractions of the lattice side. */
  const [centre, setCentre] = useState<[number, number]>([0.36, 0.42]);

  const sim = useMemo(() => createSim(n, m, seed), [n, m, seed]);
  const count = sim.acc.count;
  const goal = Math.min(target, SAMPLE_CAP);
  const running = playing || count < goal;
  const lastShown = useRef(0);

  const draw = (show: boolean) => {
    const phi = sampleFreeField([n, n], m * m, sim.rng);
    if (sim.acc.count < SAMPLE_CAP) addPower(sim.acc, fieldPower(n, phi));
    if (show) sim.phi = phi;
  };

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let changed = false;
      if (playing && start - lastShown.current >= PLAY_INTERVAL_MS) {
        draw(true);
        lastShown.current = start;
        changed = true;
      }
      while (sim.acc.count < goal && performance.now() - start < budgetMs) {
        draw(false);
        changed = true;
      }
      if (changed) setTick((t) => t + 1);
    },
    running,
    { budgetMs: 6 },
  );

  const restart = (next: { n?: number; m?: number; seed?: number }) => {
    if (next.n !== undefined) setN(next.n);
    if (next.m !== undefined) setM(next.m);
    if (next.seed !== undefined) setSeed(next.seed);
    setTarget(INITIAL_SAMPLES);
  };

  // Exact results from the lattice propagator.
  const kernels = useMemo(() => RADII.map((radius) => kernelPower(n, radius)), [n]);
  const exactCurve = useMemo(() => {
    const power = expectedPower(n, m * m);
    return kernels.map((kernel) => smearedCovariance(n, kernel, power));
  }, [kernels, n, m]);
  const physicalBox = m * n;
  const scaling = useMemo(
    () => SCALING_SIZES.map((size) => siteVariance(size, (physicalBox / size) ** 2)),
    [physicalBox],
  );

  // Measurements over the samples drawn so far.
  const sampledCurve = useMemo(
    () => kernels.map((kernel) => sampledCovariance(n, kernel, sim.acc)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kernels, n, sim, count],
  );

  const offsets = useMemo(() => discOffsets(R), [R]);
  const cx = Math.min(n - 1, Math.max(0, Math.floor(centre[0] * n)));
  const cy = Math.min(n - 1, Math.max(0, Math.floor(centre[1] * n)));
  const average = discAverage(n, sim.phi, cx, cy, offsets);
  const exactHere = exactCurve[R];
  const sampledHere = sampledCurve[R];
  const xi = 1 / m;

  const mapRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      const cell = side / n;
      paintField(ctx, sim.phi, n, x0, y0, side, 2.5 * Math.sqrt(exactCurve[0]));

      // The smearing disc: its sites, then its outline.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, side, side);
      ctx.clip();
      ctx.fillStyle = 'rgba(167, 139, 250, 0.22)';
      for (const [dx, dy] of offsets) {
        const x = (((cx + dx) % n) + n) % n;
        const y = (((cy + dy) % n) + n) % n;
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      }
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x0 + (cx + 0.5) * cell, y0 + (cy + 0.5) * cell, Math.max(cell * 0.9, (R + 0.5) * cell), 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
      const tagAbove = y0 + (cy + 0.5) * cell - (R + 0.5) * cell - 12 > y0 + 8;
      label(
        ctx,
        `average ${fixed(average, 3)}`,
        Math.max(x0 + 52, Math.min(x0 + side - 52, x0 + (cx + 0.5) * cell)),
        y0 + (cy + 0.5) * cell + (tagAbove ? -1 : 1) * ((R + 0.5) * cell + 12),
        INK.text,
        'center',
      );

      // A ruler one correlation length long.
      const ruler = Math.min(side - 24, xi * cell);
      ctx.strokeStyle = INK.ir;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0 + 12, y0 + side - 12);
      ctx.lineTo(x0 + 12 + ruler, y0 + side - 12);
      ctx.stroke();
      label(
        ctx,
        xi * cell > side - 24 ? `ξ = 1/m = ${fixed(xi, 1)} sites (longer than shown)` : `ξ = 1/m = ${fixed(xi, 1)} sites`,
        x0 + 12,
        y0 + side - 26,
        INK.ir,
      );
    },
    [tick, sim, n, R, cx, cy, average, exactCurve, xi],
  );

  const moveDisc = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const side = Math.min(box.width, box.height);
    const fx = (px - (box.width - side) / 2) / side;
    const fy = (py - (box.height - side) / 2) / side;
    setCentre([Math.min(0.999, Math.max(0, fx)), Math.min(0.999, Math.max(0, fy))]);
  };

  const varianceRef = useCanvas(
    (ctx, width, height) => {
      const top = exactCurve[0] * 1.18;
      const plot = makePlot(width, height, [-0.6, 16.6], [0, top], { left: 52, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [0, 4, 8, 12, 16], niceTicks(0, top, 4), {
        xLabel: 'radius R of the region (sites)',
        yLabel: 'variance of the average',
      });
      if (xi <= 16.6) {
        verticalMarker(ctx, plot, xi, INK.ir);
        label(ctx, 'ξ', plot.x(xi) + 5, plot.top + 10, INK.ir);
      }
      verticalMarker(ctx, plot, R, INK.accent, []);
      drawCurve(ctx, plot, RADII.map((radius) => [radius, exactCurve[radius]] as [number, number]), INK.exact, 2);
      RADII.forEach((radius) => disc(ctx, plot.x(radius), plot.y(exactCurve[radius]), 2, INK.exact));
      RADII.forEach((radius) => {
        const s = sampledCurve[radius];
        errorPoint(ctx, plot, radius, s.value, s.value - s.error, s.value + s.error);
      });
      label(ctx, 'exact, from the propagator', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, `sampled, ${count.toLocaleString('en-US')} draws`, plot.left + 2, plot.top - 13, INK.sampled);
    },
    [exactCurve, sampledCurve, R, xi, count],
  );

  const scalingRef = useCanvas(
    (ctx, width, height) => {
      const lo = Math.min(...scaling);
      const hi = Math.max(...scaling);
      const pad = 0.12 * (hi - lo);
      const plot = makePlot(width, height, [2.6, 9.4], [lo - pad, hi + 2 * pad], {
        left: 52,
        right: 14,
        top: 26,
        bottom: 40,
      });
      drawAxes(ctx, plot, [3, 4, 5, 6, 7, 8, 9], niceTicks(lo - pad, hi + 2 * pad, 4), {
        xLabel: 'sites across the same physical box',
        yLabel: '⟨φ²⟩ at one site',
        fmtX: (v) => String(2 ** v),
      });
      // A line rising by ln 2/(2π) per doubling, through the finest lattice.
      const last = SCALING_SIZES.length - 1;
      drawCurve(
        ctx,
        plot,
        [
          [3, scaling[last] - 6 * LOG2_STEP],
          [9, scaling[last]],
        ],
        INK.dim,
        1.25,
        [5, 4],
      );
      drawCurve(ctx, plot, SCALING_SIZES.map((size, i) => [Math.log2(size), scaling[i]] as [number, number]), INK.exact, 2);
      SCALING_SIZES.forEach((size, i) => disc(ctx, plot.x(Math.log2(size)), plot.y(scaling[i]), 2.5, INK.exact));
      const here = sampledCurve[0];
      errorPoint(ctx, plot, Math.log2(n), here.value, here.value - here.error, here.value + here.error, INK.sampled, 3.5);
      label(ctx, 'exact', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
      label(ctx, 'this lattice, sampled', plot.left + 2, plot.top - 13, INK.sampled);
      label(ctx, 'dashed: + ln 2/(2π) per doubling', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
    },
    [scaling, sampledCurve, n],
  );

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={mapRef}
          className="h-[340px] w-full cursor-crosshair touch-none sm:h-[440px]"
          onPointerDown={moveDisc}
          onPointerMove={moveDisc}
          role="img"
          aria-label={`One sample of the vacuum of a free field on a ${n} by ${n} lattice, with a disc of radius ${R} sites over which the field averages to ${fixed(average, 3)}`}
        />
        <div className="grid">
          <canvas
            ref={varianceRef}
            className="h-[220px] w-full"
            role="img"
            aria-label={`Variance of the field averaged over a disc against the disc’s radius. Exact value at radius ${R}: ${fixed(exactHere, 4)}; sampled: ${plusMinus(sampledHere.value, sampledHere.error, 4)}`}
          />
          <canvas
            ref={scalingRef}
            className="h-[220px] w-full"
            role="img"
            aria-label="The variance of the field at a single site against the number of lattice sites across a box of fixed physical size. It rises by a fixed amount each time the spacing halves."
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              draw(true);
              setTick((t) => t + 1);
            }}
          >
            New sample
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton onClick={() => setTarget(Math.min(SAMPLE_CAP, count + 500))} disabled={count >= SAMPLE_CAP}>
            Add 500 samples
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              restart({ seed: seed + 1 });
            }}
          >
            Reset
          </ActionButton>
          <OptionGroup options={SIZES} value={n} onValueChange={(size) => restart({ n: size })} aria-label="Lattice size" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Mass m (the blobs are about 1/m sites across)"
            value={m}
            displayValue={`m = ${m.toFixed(2)}, ξ = ${xi.toFixed(1)}`}
            min={0.05}
            max={1.5}
            step={0.05}
            onValueChange={(value) => restart({ m: value })}
          />
          <LabeledSlider
            label="Smearing radius R of the disc"
            value={R}
            displayValue={R === 0 ? 'one site' : `R = ${R}, ${offsets.length} sites`}
            min={0}
            max={16}
            step={1}
            onValueChange={setR}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(average, 3)} label="field averaged over the disc, in this sample" tone="amber" />
          <DemoStat value={plusMinus(sampledHere.value, sampledHere.error, 4)} label="variance of that average, sampled" />
          <DemoStat
            value={fixed(exactHere, 4)}
            label={`exact variance (sample is ${pull(sampledHere.value, sampledHere.error, exactHere)} away)`}
            tone="emerald"
          />
          <DemoStat value={count.toLocaleString('en-US')} label={`independent samples (cap ${SAMPLE_CAP.toLocaleString('en-US')})`} />
        </div>

        <DemoCallout tone="violet">
          At one site the field has variance {fixed(exactCurve[0], 3)}; averaged over{' '}
          {R === 0 ? 'the same single site' : `the ${offsets.length} sites of the disc`} it has variance{' '}
          {fixed(exactHere, 3)}. On a lattice a region cannot be smaller than one site, so the left-hand plot stops
          there. The right-hand plot removes that floor: keep the box and the mass fixed in physical units, halve the
          spacing, and the single-site variance rises by ln 2/(2π) ≈ {LOG2_STEP.toFixed(3)} every time, without limit.
          The average over a region of fixed physical size settles down instead.
        </DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1 and lattice units: lengths in sites, the field dimensionless. Amber is a positive
          field value, sky blue negative; violet is the disc you move; emerald is exact, lime is measured from the
          samples with one-standard-error bars; teal marks the correlation length ξ = 1/m. Each picture is an
          independent draw from the probability distribution that encodes the vacuum’s correlations, made exactly by
          giving every Fourier mode a Gaussian amplitude. Successive pictures are not frames of a film: the vacuum is
          a stationary state and nothing in it changes with time. The periodic lattice is a toy in two Euclidean
          dimensions; the right-hand plot holds m × (sites across) at {fixed(physicalBox, 1)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
