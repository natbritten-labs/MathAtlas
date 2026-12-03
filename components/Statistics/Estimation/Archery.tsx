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
import {
  DIVISOR_OFFSETS,
  POPULATIONS,
  addMoment,
  createMoments,
  mseOptimalDivisor,
  sdEstimatorTheory,
  summariseMoments,
  varianceEstimates,
  varianceEstimatorTheory,
  type EstimatorSummary,
  type PopulationShape,
  type RunningMoments,
} from '@/lib/statistics/estimators';
import { mean } from '@/lib/statistics/describe';
import { mulberry32, randn, type Rng } from '@/lib/statistics/random';
import { INK, SERIES, disc, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count, fixed, signed } from './shared';

/**
 * Three recipes for the spread of a population shoot at the same target from
 * the same samples: the sum of squares divided by n − 1, n and n + 1. Each
 * repetition adds one shot to each archer's histogram and target, and the
 * table keeps score: average (bias), spread (variance) and mean squared error.
 */

type Tab = 'variance' | 'sd';
type Speed = 'slow' | 'fast';

const HEIGHT = 440;
const BINS = 60;
const RECENT = 140;
const PREFILL = 1000;
const TABS: Tab[] = ['variance', 'sd'];

const ARCHERS = [
  { name: 'divide by n − 1', short: '÷ (n − 1)', colour: SERIES[0] },
  { name: 'divide by n', short: '÷ n', colour: SERIES[1] },
  { name: 'divide by n + 1', short: '÷ (n + 1)', colour: SERIES[2] },
];

/** What each tab aims at, the axis it is drawn on, and the error that reaches the rim of a target. */
const VIEW: Record<Tab, { target: number; max: number; ticks: number[]; reach: number; symbol: string }> = {
  variance: { target: 4, max: 12, ticks: [0, 2, 4, 6, 8, 10, 12], reach: 6, symbol: 'σ²' },
  sd: { target: 2, max: 5, ticks: [0, 1, 2, 3, 4, 5], reach: 2, symbol: 'σ' },
};

const DATA_RANGE: [number, number] = [-2, 14];

interface Shot {
  value: number;
  /** Decorative vertical offset on the round target, in units of its radius. */
  jitter: number;
}

interface Sim {
  rng: Rng;
  jitter: Rng;
  sample: number[];
  /** Indexed [tab][archer]. */
  last: number[][];
  moments: RunningMoments[][];
  hist: Uint32Array[][];
  beyond: number[][];
  recent: Shot[][][];
  reps: number;
}

function createSim(seed: number, n: number): Sim {
  const grid = <T,>(make: () => T) => TABS.map(() => ARCHERS.map(make));
  return {
    rng: mulberry32(seed),
    jitter: mulberry32(seed + 9973),
    sample: new Array<number>(n).fill(NaN),
    last: grid(() => NaN),
    moments: grid(createMoments),
    hist: grid(() => new Uint32Array(BINS)),
    beyond: grid(() => 0),
    recent: grid(() => [] as Shot[]),
    reps: 0,
  };
}

/** Draw one sample and let all three archers shoot, at the variance and at the standard deviation. */
function shoot(sim: Sim, shape: PopulationShape) {
  const pop = POPULATIONS[shape];
  for (let i = 0; i < sim.sample.length; i++) sim.sample[i] = pop.draw(sim.rng);
  const estimates = varianceEstimates(sim.sample);
  TABS.forEach((tab, t) => {
    const max = VIEW[tab].max;
    ARCHERS.forEach((_, j) => {
      const value = tab === 'variance' ? estimates[j] : Math.sqrt(estimates[j]);
      sim.last[t][j] = value;
      addMoment(sim.moments[t][j], value);
      if (value >= max) sim.beyond[t][j]++;
      else sim.hist[t][j][Math.floor((value / max) * BINS)]++;
      const recent = sim.recent[t][j];
      recent.push({ value, jitter: 0.3 * randn(sim.jitter) });
      if (recent.length > RECENT) recent.shift();
    });
  });
  sim.reps++;
}

function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

export function Archery() {
  const [tab, setTab] = useState<Tab>('variance');
  const [shape, setShape] = useState<PopulationShape>('normal');
  const [n, setN] = useState(5);
  const [seed, setSeed] = useState(1);
  const [epoch, setEpoch] = useState(0);
  const [prefill, setPrefill] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('slow');
  const [burst, setBurst] = useState(false);
  const [, setTick] = useState(0);

  const pending = useRef(0);
  const lastShot = useRef(0);

  const sim = useMemo(() => {
    const s = createSim(seed, n);
    if (prefill) for (let i = 0; i < PREFILL; i++) shoot(s, shape);
    return s;
    // epoch changes on Reset, which starts the same seed again from nothing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, n, shape, epoch, prefill]);

  useChunkedLoop(
    () => {
      const now = performance.now();
      let fired = false;
      if (pending.current > 0) {
        const batch = Math.min(pending.current, 40);
        for (let i = 0; i < batch; i++) shoot(sim, shape);
        pending.current -= batch;
        fired = true;
        if (pending.current === 0) setBurst(false);
      } else if (playing) {
        if (speed === 'fast') {
          for (let i = 0; i < 4; i++) shoot(sim, shape);
          fired = true;
        } else if (now - lastShot.current > 450) {
          lastShot.current = now;
          shoot(sim, shape);
          fired = true;
        }
      }
      if (fired) setTick((t) => t + 1);
      return playing || pending.current > 0;
    },
    playing || burst,
    { budgetMs: 8 },
  );

  const restart = (change: () => void) => {
    pending.current = 0;
    setBurst(false);
    change();
  };

  const t = TABS.indexOf(tab);
  const view = VIEW[tab];
  const pop = POPULATIONS[shape];

  const simulated = ARCHERS.map((_, j) => summariseMoments(sim.moments[t][j], view.target));
  const theory: (EstimatorSummary | null)[] = DIVISOR_OFFSETS.map((offset) =>
    tab === 'variance'
      ? varianceEstimatorTheory(n, offset, pop.variance, pop.excessKurtosis)
      : shape === 'normal'
        ? sdEstimatorTheory(n, offset, Math.sqrt(pop.variance))
        : null,
  );

  const argMin = (values: number[]) => values.indexOf(Math.min(...values));
  const leastMse = sim.reps > 0 ? argMin(simulated.map((s) => s.mse)) : -1;
  const leastBias = sim.reps > 0 ? argMin(simulated.map((s) => Math.abs(s.bias))) : -1;

  const canvasRef = useCanvas(
    (ctx, width) => {
      const left = 10;
      const right = width - 10;
      const radius = width < 480 ? 26 : 34;

      // --- the population and the sample in hand ---
      const dataX = (v: number) => left + ((v - DATA_RANGE[0]) / (DATA_RANGE[1] - DATA_RANGE[0])) * (right - left);
      const base = 86;
      const peak = shape === 'normal' ? pop.pdf(pop.mean) : pop.pdf(0);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, base);
      ctx.lineTo(right, base);
      ctx.stroke();
      ctx.save();
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const v = DATA_RANGE[0] + ((DATA_RANGE[1] - DATA_RANGE[0]) * i) / 200;
        const y = base - (pop.pdf(v) / peak) * 54;
        if (i === 0) ctx.moveTo(dataX(v), y);
        else ctx.lineTo(dataX(v), y);
      }
      ctx.stroke();
      ctx.restore();
      label(ctx, `Population (dashed, σ² = ${pop.variance}) and one sample of ${n}`, left + 2, 12, INK.text);
      if (sim.reps > 0) {
        for (const v of sim.sample) {
          const x = Math.min(right, Math.max(left, dataX(v)));
          disc(ctx, x, base, 4, withAlpha(INK.data, 0.8));
        }
        const m = mean(sim.sample);
        ctx.strokeStyle = INK.data;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dataX(m), base - 10);
        ctx.lineTo(dataX(m), base + 10);
        ctx.stroke();
        label(ctx, 'x̄', dataX(m), base + 18, INK.data, 'center');
      }

      // --- three archers: a round target and a histogram each ---
      const histLeft = left + 2 * radius + 16;
      const histRight = right - 4;
      const estX = (v: number) => histLeft + (v / view.max) * (histRight - histLeft);
      const rowTop = (j: number) => 114 + j * 98;
      const rowBase = (j: number) => rowTop(j) + 80;
      let tallest = 1;
      for (let j = 0; j < 3; j++) for (let b = 0; b < BINS; b++) tallest = Math.max(tallest, sim.hist[t][j][b]);

      ARCHERS.forEach((archer, j) => {
        const top = rowTop(j);
        const baseline = rowBase(j);
        const s = simulated[j];

        // histogram of every shot so far
        ctx.fillStyle = withAlpha(archer.colour, 0.45);
        const binWidth = (histRight - histLeft) / BINS;
        for (let b = 0; b < BINS; b++) {
          const c = sim.hist[t][j][b];
          if (c === 0) continue;
          const h = (c / tallest) * 58;
          ctx.fillRect(histLeft + b * binWidth + 0.5, baseline - h, Math.max(1, binWidth - 1), h);
        }
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(histLeft, baseline);
        ctx.lineTo(histRight, baseline);
        ctx.stroke();
        label(ctx, archer.short, histLeft + 2, top + 8, archer.colour);
        if (sim.reps > 0 && sim.beyond[t][j] / sim.reps > 0.005) {
          label(ctx, `${fixed((100 * sim.beyond[t][j]) / sim.reps, 1)}% off the axis →`, histRight, top + 8, INK.dim, 'right');
        }

        if (sim.reps > 0) {
          // bias: the stretch of baseline between the truth and the archer's average
          const avgX = Math.min(histRight, estX(s.mean));
          ctx.strokeStyle = archer.colour;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(estX(view.target), baseline + 3);
          ctx.lineTo(avgX, baseline + 3);
          ctx.stroke();
          ctx.fillStyle = archer.colour;
          ctx.beginPath();
          ctx.moveTo(avgX, baseline + 1);
          ctx.lineTo(avgX - 6, baseline + 12);
          ctx.lineTo(avgX + 6, baseline + 12);
          ctx.closePath();
          ctx.fill();
          // the shot from the sample shown above
          const shot = sim.last[t][j];
          if (shot < view.max) disc(ctx, estX(shot), baseline - 5, 4.5, INK.estimate);
        }

        // round target: horizontal offset is the error of the estimate
        const cx = left + radius;
        const cy = top + 44;
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        for (const f of [1, 2 / 3, 1 / 3]) {
          ctx.beginPath();
          ctx.arc(cx, cy, radius * f, 0, 2 * Math.PI);
          ctx.stroke();
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
        ctx.clip();
        ctx.strokeStyle = INK.truth;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, cy - radius);
        ctx.lineTo(cx, cy + radius);
        ctx.stroke();
        ctx.setLineDash([]);
        const recent = sim.recent[t][j];
        recent.forEach((shot, i) => {
          const isLast = i === recent.length - 1;
          disc(
            ctx,
            cx + ((shot.value - view.target) / view.reach) * radius,
            cy + shot.jitter * radius,
            isLast ? 3.5 : 2,
            isLast ? INK.estimate : withAlpha(archer.colour, 0.6),
          );
        });
        ctx.restore();
      });

      // --- the truth, dashed through all three histograms ---
      const truthX = estX(view.target);
      ctx.save();
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(truthX, rowTop(0));
      ctx.lineTo(truthX, rowBase(2) + 3);
      ctx.stroke();
      ctx.restore();
      label(ctx, `true ${view.symbol} = ${view.target}`, truthX + 6, rowTop(0) + 24, INK.truth);
      for (const tick of view.ticks) {
        label(ctx, String(tick), estX(tick), rowBase(2) + 22, INK.dim, 'center');
      }
      label(ctx, `estimate of ${view.symbol}`, (histLeft + histRight) / 2, HEIGHT - 10, INK.text, 'center');
    },
    // the simulation mutates in place; every render follows a tick or a control
    [sim, sim.reps, tab, shape, n],
  );

  const busy = playing || burst;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Three estimators of ${view.symbol} compared over ${count(sim.reps)} samples of size ${n}`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="What to estimate"
            value={tab}
            onValueChange={setTab}
            options={[
              { value: 'variance', label: 'Variance σ²' },
              { value: 'sd', label: 'Standard deviation σ' },
            ]}
          />
          <OptionGroup
            aria-label="Population shape"
            value={shape}
            onValueChange={(v) => restart(() => setShape(v))}
            options={[
              { value: 'normal', label: 'Normal population' },
              { value: 'skewed', label: 'Skewed population' },
            ]}
          />
        </div>

        <LabeledSlider
          label="Sample size n"
          value={n}
          min={2}
          max={50}
          onValueChange={(v) => restart(() => setN(v))}
        />

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              shoot(sim, shape);
              setTick((v) => v + 1);
            }}
            disabled={busy}
          >
            One sample
          </ActionButton>
          <ActionButton
            onClick={() => {
              pending.current += 1000;
              setBurst(true);
            }}
          >
            × 1000
          </ActionButton>
          <ActionButton
            onClick={() =>
              restart(() => {
                setPlaying(false);
                setPrefill(false);
                setEpoch((e) => e + 1);
              })
            }
          >
            Reset
          </ActionButton>
          <ActionButton onClick={() => restart(() => setSeed((s) => s + 1))}>New seed</ActionButton>
          <OptionGroup
            aria-label="Play speed"
            value={speed}
            onValueChange={setSpeed}
            options={[
              { value: 'slow', label: 'Slow' },
              { value: 'fast', label: 'Fast' },
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(sim.reps)} label="samples drawn" />
          <DemoStat value={`${view.symbol} = ${view.target}`} label="the target (the truth)" />
          <DemoStat
            value={leastMse >= 0 ? ARCHERS[leastMse].short : '—'}
            label="smallest mean squared error so far"
            tone="amber"
          />
          <DemoStat
            value={leastBias >= 0 ? ARCHERS[leastBias].short : '—'}
            label="average closest to the target so far"
            tone="amber"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-right text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-1.5 text-left font-medium">Recipe</th>
                <th className="px-2 font-medium">Average</th>
                <th className="px-2 font-medium">Bias</th>
                <th className="px-2 font-medium">Variance</th>
                <th className="px-2 font-medium">Mean squared error</th>
                <th className="px-2 font-medium">Bias in theory</th>
                <th className="pl-2 font-medium">MSE in theory</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {ARCHERS.map((archer, j) => (
                <tr key={archer.name} className="border-b last:border-0">
                  <td className="py-1.5 text-left font-sans">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle"
                      style={{ background: archer.colour }}
                    />
                    {tab === 'sd' ? 'root of ' : ''}
                    {archer.name}
                  </td>
                  <td className="px-2">{fixed(simulated[j].mean, 3)}</td>
                  <td className="px-2">{signed(simulated[j].bias, 3)}</td>
                  <td className="px-2">{fixed(simulated[j].variance, 3)}</td>
                  <td className="px-2">{fixed(simulated[j].mse, 3)}</td>
                  <td className="px-2">{theory[j] ? signed(theory[j].bias, 3) : '—'}</td>
                  <td className="pl-2">{theory[j] ? fixed(theory[j].mse, 3) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoCallout tone="amber">
          {tab === 'variance' ? (
            <>
              In theory, dividing by n − 1 = {n - 1} has no bias at all, yet the smallest mean squared error for this
              population comes from dividing by{' '}
              {shape === 'normal'
                ? `n + 1 = ${n + 1}`
                : `about ${fixed(mseOptimalDivisor(n, pop.excessKurtosis), 1)}, beyond even n + 1, because the long tail makes the estimates so variable`}
              . Shrinking the estimate costs a little bias and saves more variance.
            </>
          ) : shape === 'normal' ? (
            <>
              No archer is unbiased now. The variance estimate with n − 1 is right on average, but its square root
              averages {fixed(theory[0]?.mean ?? NaN, 3)}, below the true σ = 2: taking a square root pulls large
              values in more than small ones.
            </>
          ) : (
            <>
              All three averages fall short of σ = 2 here too: the square root of an unbiased variance estimate is
              biased low for any population. The theory columns are blank because the exact values depend on the
              population’s whole shape.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Teal dots are one sample; the dashed white curve and line are the truth, which the archers never see. Each
          histogram collects one archer’s estimates, with the latest in amber; the triangle marks the archer’s average,
          and the thick bar from the dashed line to the triangle is the bias. On the round targets only the
          left–right position means anything (the error of the estimate); the up–down scatter is decoration. Mean
          squared error = bias² + variance.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
