'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { makeRng, meanAndError, type Rng } from '@/lib/qft/numerics';
import {
  ISING_TC,
  blockLevels,
  clustersPerSweep,
  magnetisation,
  makeSpins,
  neighbourCorrelation,
  onsagerEnergy,
  onsagerMagnetisation,
  wolffClusters,
  wolffWarmUp,
} from '@/lib/qft/rg';
import { MathText } from '@/components/shared/MathText';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, plusMinus, pull } from '../Vacuum/plot';
import { paintSpins, useSettled } from './shared';

/**
 * A 243 × 243 Ising model sampled with Wolff cluster updates, shown next to
 * its image under one and two majority-rule block-spin steps. The
 * nearest-neighbour correlation measured on each level is plotted against the
 * blocking level, one line per temperature tried: below T_c the lines climb
 * to 1, above they fall to 0, and at T_c the line stays nearly level.
 */

const N = 243;
/** Block-spin steps measured: 243 → 81 → 27 → 9. */
const STEPS = 3;
const SIZES = [243, 81, 27, 9];
const THERMAL = 40;
const INITIAL = 80;
const CAP = 2000;
const SHOW_EVERY_MS = 260;
const HISTORY_CAP = 6;
const T_BELOW = 2.15;
const T_ABOVE = 2.4;

type View = 'zoom' | 'patch';
const VIEWS: { value: View; label: string }[] = [
  { value: 'zoom', label: 'Same number of spins' },
  { value: 'patch', label: 'Same patch of lattice' },
];

interface Level {
  n: number;
  spins: Int8Array;
}

interface Sim {
  rng: Rng;
  spins: Int8Array;
  stack: Int32Array;
  sweeps: number;
  /** Clusters and spins flipped in the second half of the warm-up, which set the number of clusters between measurements. */
  warm: { clusters: number; flipped: number };
  /** series[k] is the nearest-neighbour correlation on level k, one entry per measurement. */
  series: number[][];
  mags: number[];
  /** The configuration on screen and its block-spin images. */
  shown: Level[];
  lastShown: number;
}

function createSim(seed: number): Sim {
  const spins = makeSpins(N);
  return {
    rng: makeRng(seed),
    spins,
    stack: new Int32Array(N * N),
    sweeps: 0,
    warm: { clusters: 0, flipped: 0 },
    series: SIZES.map(() => []),
    mags: [],
    shown: blockLevels(spins.slice(), N, 2),
    lastShown: 0,
  };
}

interface Entry {
  T: number;
  means: number[];
  errors: number[];
  count: number;
}

const keyOf = (T: number) => T.toFixed(4);
const temperatureLabel = (T: number) => (Math.abs(T - ISING_TC) < 5e-4 ? 'T = T_c' : `T = ${T.toFixed(2)}`);

export function ZoomingOut() {
  const [sliderT, setSliderT] = useState(ISING_TC);
  const T = useSettled(sliderT);
  const [seed, setSeed] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<View>('zoom');
  const [tick, setTick] = useState(0);
  const history = useRef(new Map<string, Entry>());

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => createSim(seed), [T, seed]);
  const count = sim.mags.length;
  const goal = playing ? CAP : INITIAL;
  const thermalising = sim.sweeps < THERMAL;
  const running = playing || thermalising || count < goal;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let worked = false;
      const due = start - sim.lastShown >= SHOW_EVERY_MS;
      while (performance.now() - start < budgetMs) {
        const measuring = sim.sweeps >= THERMAL;
        if (measuring && sim.mags.length >= goal && !(playing && due && !worked)) break;
        if (measuring) {
          wolffClusters(sim.spins, N, T, clustersPerSweep(N, sim.warm), sim.rng, sim.stack);
        } else {
          const { clusters, flipped } = wolffWarmUp(sim.spins, N, T, sim.rng, sim.stack);
          if (sim.sweeps >= THERMAL / 2) {
            sim.warm.clusters += clusters;
            sim.warm.flipped += flipped;
          }
        }
        sim.sweeps++;
        worked = true;
        if (measuring && sim.mags.length < CAP) {
          const levels = blockLevels(sim.spins, N, STEPS);
          levels.forEach((level, k) => sim.series[k].push(neighbourCorrelation(level.spins, level.n)));
          sim.mags.push(Math.abs(magnetisation(sim.spins)));
        }
      }
      const finished = sim.sweeps >= THERMAL && sim.mags.length >= goal && !playing;
      if (worked && (due || finished)) {
        sim.shown = blockLevels(sim.spins.slice(), N, 2);
        sim.lastShown = start;
      }
      if (worked) setTick((t) => t + 1);
    },
    running,
    { budgetMs: 8 },
  );

  const stats = useMemo(
    () => ({
      levels: sim.series.map((xs) => meanAndError(xs, 20)),
      m: meanAndError(sim.mags, 20),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sim, tick],
  );

  // Keep the result at each temperature tried, for the fan of lines in the plot.
  useEffect(() => {
    if (count < 20) return;
    const map = history.current;
    const key = keyOf(T);
    map.delete(key);
    map.set(key, {
      T,
      means: stats.levels.map((l) => l.mean),
      errors: stats.levels.map((l) => l.error),
      count,
    });
    while (map.size > HISTORY_CAP + 1) map.delete(map.keys().next().value as string);
  }, [stats, count, T]);

  const exactCorrelation = -onsagerEnergy(T) / 2;
  const exactM = onsagerMagnetisation(T);
  const side = T < ISING_TC - 5e-4 ? 'below' : T > ISING_TC + 5e-4 ? 'above' : 'at';

  const windows = view === 'zoom' ? [27, 27, 27] : [243, 81, 27];
  const drawPanel = (k: number) => (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const level = sim.shown[k];
    const size = Math.min(width, height) - 8;
    const x0 = (width - size) / 2;
    const y0 = (height - size) / 2;
    paintSpins(ctx, level.spins, level.n, windows[k], x0, y0, size);
    if (view === 'patch' && k < 2) {
      // The corner that the zoomed view shows.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 1, y0 + 1, (size * 27) / level.n, (size * 27) / level.n);
    }
  };
  // The pictures change only when a new configuration is put on screen.
  const panelDeps = [sim.shown, view];
  const ref0 = useCanvas(drawPanel(0), panelDeps);
  const ref1 = useCanvas(drawPanel(1), panelDeps);
  const ref2 = useCanvas(drawPanel(2), panelDeps);
  const panelRefs = [ref0, ref1, ref2];

  const captions =
    view === 'zoom'
      ? [
          '27 × 27 spins of the original lattice',
          '27 × 27 block spins after one step: each stands for 9 originals',
          '27 × 27 block spins after two steps: each stands for 81 originals, and together they are the whole lattice',
        ]
      : [
          'The whole lattice, 243 × 243 spins',
          'The same lattice after one block-spin step, 81 × 81',
          'After two steps, 27 × 27',
        ];

  const flowRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-0.3, 3.75], [-0.06, 1.08], { left: 48, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [0, 1, 2, 3], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'lattice after 0, 1, 2 and 3 block-spin steps',
        yLabel: 'neighbour correlation ⟨s s′⟩',
        fmtX: (v) => `${SIZES[v]} × ${SIZES[v]}`,
      });
      const currentKey = keyOf(T);
      const past = 'rgba(163, 230, 53, 0.45)';
      for (const [key, record] of history.current) {
        if (key === currentKey) continue;
        drawCurve(ctx, plot, record.means.map((v, k) => [k, v] as [number, number]), past, 1.5);
        record.means.forEach((v, k) => errorPoint(ctx, plot, k, v, v - record.errors[k], v + record.errors[k], past, 2));
        label(ctx, temperatureLabel(record.T), plot.x(3) + 7, plot.y(record.means[3]), INK.dim);
      }
      if (count >= 2) {
        const means = stats.levels.map((l) => l.mean);
        drawCurve(ctx, plot, means.map((v, k) => [k, v] as [number, number]), INK.sampled, 2.5);
        stats.levels.forEach((l, k) => errorPoint(ctx, plot, k, l.mean, l.mean - l.error, l.mean + l.error, INK.sampled, 3.5));
        label(ctx, temperatureLabel(T), plot.x(3) + 7, plot.y(means[3]), INK.sampled);
      }
      // Onsager's exact value for the unblocked lattice.
      const ex = plot.x(0) - 9;
      const ey = plot.y(exactCorrelation);
      ctx.fillStyle = INK.exact;
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey);
      ctx.lineTo(ex, ey - 5);
      ctx.lineTo(ex, ey + 5);
      ctx.closePath();
      ctx.fill();
      disc(ctx, plot.left + 8, plot.top - 13, 3, INK.sampled);
      label(ctx, `measured, ${count.toLocaleString('en-US')} configurations`, plot.left + 16, plot.top - 13, INK.sampled);
      label(ctx, '◂ exact (Onsager)', plot.left + plot.width - 4, plot.top - 13, INK.exact, 'right');
    },
    [tick, stats, T, count, exactCorrelation],
  );

  const flow = stats.levels.map((l) => l.mean);
  const ready = count >= 20;

  return (
    <DemoFrame embedId="renormalization-group">
      <div className="grid gap-px sm:grid-cols-3" style={{ background: INK.background }}>
        {panelRefs.map((ref, k) => (
          <figure key={k} className="m-0">
            <canvas
              ref={ref}
              className="h-[250px] w-full sm:aspect-square sm:h-auto"
              role="img"
              aria-label={`${captions[k]}. Amber squares are spins pointing up, blue squares spins pointing down.`}
            />
            <figcaption className="px-3 pb-3 text-center text-xs" style={{ color: INK.dim }}>
              {captions[k]}
            </figcaption>
          </figure>
        ))}
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={flowRef}
          className="h-[280px] w-full"
          role="img"
          aria-label={`Nearest-neighbour correlation against the number of block-spin steps at ${temperatureLabel(T).replace('_c', ' critical')}: ${flow
            .map((v) => fixed(v, 3))
            .join(', ')}. One line for each temperature tried.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New configuration</ActionButton>
          <span className="text-xs text-muted-foreground">Temperature:</span>
          <ActionButton onClick={() => setSliderT(T_BELOW)} tone="cyan">
            Below (2.15)
          </ActionButton>
          <ActionButton onClick={() => setSliderT(ISING_TC)}>
            At T<sub>c</sub>
          </ActionButton>
          <ActionButton onClick={() => setSliderT(T_ABOVE)} tone="amber">
            Above (2.40)
          </ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Temperature T (in units of the coupling J)"
            value={sliderT}
            displayValue={`T = ${sliderT.toFixed(3)} = ${(sliderT / ISING_TC).toFixed(3)} T_c`}
            min={1.8}
            max={2.8}
            step={0.01}
            onValueChange={setSliderT}
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Panels show:</span>
            <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What the three panels show" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={ready ? plusMinus(stats.levels[0].mean, stats.levels[0].error, 4) : '…'}
            label="⟨s s′⟩ on the original lattice, measured"
          />
          <DemoStat
            value={fixed(exactCorrelation, 4)}
            label={`exact, infinite lattice${ready ? ` (measured is ${pull(stats.levels[0].mean, stats.levels[0].error, exactCorrelation)} away)` : ''}`}
            tone="emerald"
          />
          <DemoStat
            value={ready ? plusMinus(stats.m.mean, stats.m.error, 3) : '…'}
            label={`magnetisation ⟨|m|⟩, measured; Onsager’s infinite-lattice value is ${fixed(exactM, 4)}`}
          />
          <DemoStat
            value={thermalising ? `warming up ${sim.sweeps}/${THERMAL}` : count.toLocaleString('en-US')}
            label={`configurations measured (first ${THERMAL} sweeps discarded; cap ${CAP.toLocaleString('en-US')})`}
          />
        </div>

        <DemoCallout tone="violet">
          {!ready ? (
            <>
              Sampling at <MathText>{temperatureLabel(T)}</MathText>…
            </>
          ) : side === 'below' ? (
            <>
              Below T<sub>c</sub> the correlation climbs with every step: {fixed(flow[0], 3)} → {fixed(flow[1], 3)} →{' '}
              {fixed(flow[2], 3)} → {fixed(flow[3], 3)}. The specks of minority spin are smaller than a block and lose
              the vote, so each zoomed-out picture is more ordered than the last. Seen from far enough away this
              magnet is at zero temperature.
            </>
          ) : side === 'above' ? (
            <>
              Above T<sub>c</sub> the correlation falls with every step: {fixed(flow[0], 3)} → {fixed(flow[1], 3)} →{' '}
              {fixed(flow[2], 3)} → {fixed(flow[3], 3)}. The patches of aligned spins have a typical size, and once a
              block is bigger than that, neighbouring blocks vote independently. Seen from far enough away this magnet
              is at infinite temperature.
            </>
          ) : (
            <>
              At T<sub>c</sub> the correlation barely moves: {fixed(flow[0], 3)} → {fixed(flow[1], 3)} → {fixed(flow[2], 3)} →{' '}
              {fixed(flow[3], 3)}, against a climb to 1 just below and a fall to 0 just above. There are patches of
              every size, so there is no scale at which the picture changes character. The slow upward drift is the
              finite lattice: after three steps only 9 × 9 block spins are left, and they feel the edges.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Lattice units: coupling J = 1 and Boltzmann’s constant 1, so T<sub>c</sub> = 2/ln(1 + √2) ≈ 2.269. Amber is
          spin up, sky blue spin down; lime is measured over the configurations sampled, with one-standard-error bars
          from 20 bins; emerald is Onsager’s exact result for an infinite lattice. This periodic 243 × 243 lattice
          matches it away from the critical temperature and misses in the third decimal place at it, where the
          measured magnetisation ⟨|m|⟩ is also far from zero: on a finite lattice it falls only as the −1/8 power of
          the lattice size. A block spin is the majority of a 3 × 3 block. Each new picture is a fresh draw from the
          Boltzmann distribution made by Wolff cluster flips, not the next frame of a film. Play measures up to the
          cap and keeps drawing; each temperature you try leaves its line in the plot (the last {HISTORY_CAP} are
          kept).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
