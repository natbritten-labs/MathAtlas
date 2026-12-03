'use client';

import React, { useEffect, useMemo, useState } from 'react';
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
import { normalPdf, tPdf } from '@/lib/statistics/distributions';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { SLEEP } from '@/lib/statistics/datasets';
import {
  POPULATIONS,
  criticalValue,
  fractionBeyond,
  meanInterval,
  pluginCoverage,
  simulateTStatistics,
  summarise,
  tStatistic,
  tTailArea,
  type PopulationName,
} from '@/lib/statistics/intervals';
import {
  INK,
  curvePoints,
  disc,
  drawAxes,
  drawBars,
  drawCurve,
  label,
  makePlot,
  shadeUnder,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { count, dashedLine, fixed, percent } from './shared';

/**
 * Three panels on why small samples need Student's t. The statistic
 * (x̄ − μ)/(s/√n) is simulated 20,000 times and compared with the normal
 * curve and with t; the coverage of the 1.96 interval and the t interval is
 * simulated for every n from 2 to 30; and Student's own example is worked.
 */

type Shape = Exclude<PopulationName, 'uniform'>;

const Z = criticalValue('z-plugin', 0.95, 2);
const T_RANGE = 6;
const BINS = 60;
const BIN_WIDTH = (2 * T_RANGE) / BINS;
const EDGES = Array.from({ length: BINS + 1 }, (_, i) => -T_RANGE + i * BIN_WIDTH);
const TARGET = 20000;
const N_MIN = 2;
const N_MAX = 30;
const SIZES = Array.from({ length: N_MAX - N_MIN + 1 }, (_, i) => N_MIN + i);
const PER_SIZE = 4000;
const TABLE_SIZES = [2, 3, 4, 5, 6, 8, 10, 15, 20, 30];

interface Pile {
  rng: Rng;
  counts: number[];
  total: number;
  beyondZ: number;
  beyondT: number;
}

interface Sweep {
  rng: Rng;
  reps: number;
  /** For each sample size: how many intervals missed μ with multiplier 1.96, and with t*. */
  missedZ: number[];
  missedT: number[];
}

const DIFFERENCES = SLEEP.drug1.map((a, i) => SLEEP.drug2[i] - a);
const SLEEP_T = meanInterval(DIFFERENCES, 0.95, 't');
const SLEEP_Z = meanInterval(DIFFERENCES, 0.95, 'z-plugin');
const SLEEP_SD = summarise(DIFFERENCES).sd;
const SLEEP_STAT = tStatistic(DIFFERENCES, 0);

export function StudentsT() {
  const [n, setN] = useState(5);
  const [shape, setShape] = useState<Shape>('normal');
  const [seed, setSeed] = useState(1908);
  const [runningPile, setRunningPile] = useState(true);
  const [runningSweep, setRunningSweep] = useState(true);
  const [, setTick] = useState(0);

  const population = POPULATIONS[shape];
  const tStar = criticalValue('t', 0.95, n);

  const pile = useMemo<Pile>(
    () => ({ rng: mulberry32(seed * 31 + n), counts: new Array<number>(BINS).fill(0), total: 0, beyondZ: 0, beyondT: 0 }),
    // a new pile for each population, sample size and seed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shape, n, seed],
  );
  const sweep = useMemo<Sweep>(
    () => ({
      rng: mulberry32(seed + 77),
      reps: 0,
      missedZ: SIZES.map(() => 0),
      missedT: SIZES.map(() => 0),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shape, seed],
  );

  useEffect(() => setRunningPile(true), [pile]);
  useEffect(() => setRunningSweep(true), [sweep]);

  useChunkedLoop(
    () => {
      const batch = Math.min(250, TARGET - pile.total);
      const values = simulateTStatistics(pile.rng, population, n, batch);
      for (let i = 0; i < batch; i++) {
        const bin = Math.floor((values[i] + T_RANGE) / BIN_WIDTH);
        if (bin >= 0 && bin < BINS) pile.counts[bin]++;
      }
      pile.beyondZ += Math.round(fractionBeyond(values, Z) * batch);
      pile.beyondT += Math.round(fractionBeyond(values, tStar) * batch);
      pile.total += batch;
      setTick((t) => t + 1);
      return pile.total < TARGET;
    },
    runningPile,
    { onDone: () => setRunningPile(false) },
  );

  useChunkedLoop(
    () => {
      const batch = 100;
      SIZES.forEach((size, i) => {
        const values = simulateTStatistics(sweep.rng, population, size, batch);
        sweep.missedZ[i] += Math.round(fractionBeyond(values, Z) * batch);
        sweep.missedT[i] += Math.round(fractionBeyond(values, criticalValue('t', 0.95, size)) * batch);
      });
      sweep.reps += batch;
      setTick((t) => t + 1);
      return sweep.reps < PER_SIZE;
    },
    runningSweep,
    { onDone: () => setRunningSweep(false) },
  );

  const tailSim = pile.total ? pile.beyondZ / pile.total : NaN;
  const tailTheory = tTailArea(Z, n);
  const index = n - N_MIN;
  const coverZ = sweep.reps ? 1 - sweep.missedZ[index] / sweep.reps : NaN;
  const coverT = sweep.reps ? 1 - sweep.missedT[index] / sweep.reps : NaN;

  // ---- panel 1: the statistic against the normal curve and t -------------------
  const pileRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-T_RANGE, T_RANGE], [0, 0.42], { left: 40, right: 12, top: 44, bottom: 40 });
      drawAxes(ctx, plot, [-6, -4, -2, 0, 2, 4, 6], [0, 0.1, 0.2, 0.3, 0.4], {
        xLabel: '(x̄ − μ) ÷ (s/√n)',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => fixed(v, 1),
      });
      const density = (x: number) => tPdf(x, n - 1);
      shadeUnder(ctx, plot, density, -T_RANGE, -Z, INK.badSoft);
      shadeUnder(ctx, plot, density, Z, T_RANGE, INK.badSoft);
      if (pile.total > 0) {
        const heights = pile.counts.map((c) => c / (pile.total * BIN_WIDTH));
        drawBars(ctx, plot, EDGES, heights, INK.estimateSoft, INK.estimate);
      }
      drawCurve(ctx, plot, curvePoints((x) => normalPdf(x), -T_RANGE, T_RANGE, 240), INK.dim, 1.5, [5, 4]);
      drawCurve(ctx, plot, curvePoints(density, -T_RANGE, T_RANGE, 240), INK.truth, 2);
      for (const side of [-1, 1]) {
        dashedLine(ctx, plot.x(side * Z), plot.top, plot.x(side * Z), plot.top + plot.height, INK.bad, [4, 3]);
        if (tStar < T_RANGE) {
          dashedLine(ctx, plot.x(side * tStar), plot.top, plot.x(side * tStar), plot.top + plot.height, INK.good, [2, 3]);
        }
      }
      label(ctx, '±1.96', plot.x(Z) + 4, plot.top + 10, INK.bad);
      if (tStar < T_RANGE - 0.6) label(ctx, `±t* = ${fixed(tStar)}`, plot.x(tStar) + 4, plot.top + 26, INK.good);
      label(ctx, `${count(pile.total)} samples of n = ${n}`, plot.left, 12, INK.estimate);
      label(ctx, `solid: t, ${n - 1} degree${n === 2 ? '' : 's'} of freedom`, plot.left, 28, INK.truth);
      label(ctx, 'dashed: standard normal', width - 12, 28, INK.dim, 'right');
    },
    [pile, pile.total, n, tStar],
  );

  // ---- panel 2: coverage against sample size -----------------------------------
  const sweepRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 31], [0.64, 1], { left: 46, right: 12, top: 44, bottom: 40 });
      drawAxes(ctx, plot, [2, 5, 10, 15, 20, 25, 30], [0.7, 0.8, 0.9, 1], {
        xLabel: 'sample size n',
        fmtY: (v) => percent(v, 0),
      });
      // the sample size chosen above
      ctx.fillStyle = 'rgba(226, 232, 240, 0.08)';
      ctx.fillRect(plot.x(n - 0.5), plot.top, plot.x(n + 0.5) - plot.x(n - 0.5), plot.height);
      dashedLine(ctx, plot.left, plot.y(0.95), plot.left + plot.width, plot.y(0.95), INK.truth, [6, 5]);
      label(ctx, '95% promised', plot.left + plot.width - 4, plot.y(0.95) - 9, INK.truth, 'right');
      drawCurve(
        ctx,
        plot,
        SIZES.map((size) => [size, pluginCoverage(size)]),
        INK.truth,
        1.2,
        [2, 4],
      );
      if (sweep.reps > 0) {
        SIZES.forEach((size, i) => {
          disc(ctx, plot.x(size), plot.y(Math.max(0.64, 1 - sweep.missedZ[i] / sweep.reps)), size === n ? 5 : 3.2, INK.bad);
          disc(ctx, plot.x(size), plot.y(1 - sweep.missedT[i] / sweep.reps), size === n ? 5 : 3.2, INK.good);
        });
      }
      label(ctx, `Share of intervals that contain μ (${count(sweep.reps)} samples at each n)`, plot.left, 12, INK.dim);
      label(ctx, 'rose: x̄ ± 1.96 s/√n', plot.left, 28, INK.bad);
      label(ctx, 'emerald: x̄ ± t* s/√n', width - 12, 28, INK.good, 'right');
    },
    [sweep, sweep.reps, n],
  );

  // ---- panel 3: Student's own example --------------------------------------------
  const sleepRef = useCanvas((ctx, width) => {
    const lo = -1;
    const hi = 5.2;
    const left = 16;
    const w = width - 32;
    const x = (v: number) => left + ((v - lo) / (hi - lo)) * w;
    const axisY = 84;
    label(ctx, 'Ten patients: extra hours of sleep on the second drug, minus the first', left, 13, INK.data);
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, axisY + 0.5);
    ctx.lineTo(left + w, axisY + 0.5);
    ctx.stroke();
    for (let v = -1; v <= 5; v++) {
      ctx.beginPath();
      ctx.moveTo(x(v), axisY);
      ctx.lineTo(x(v), axisY + 4);
      ctx.stroke();
      label(ctx, fixed(v, 0), x(v), axisY + 14, INK.dim, 'center');
    }
    dashedLine(ctx, x(0), 28, x(0), 168, INK.dim, [3, 4], 1);
    label(ctx, 'no difference', x(0) + 5, 160, INK.dim);
    const stacks = new Map<number, number>();
    for (const d of DIFFERENCES) {
      const key = Math.round(d * 10);
      const stack = stacks.get(key) ?? 0;
      stacks.set(key, stack + 1);
      disc(ctx, x(d), axisY - 8 - stack * 11, 4.5, INK.data);
    }
    ctx.strokeStyle = INK.estimate;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x(SLEEP_T.mean), 34);
    ctx.lineTo(x(SLEEP_T.mean), 140);
    ctx.stroke();
    label(ctx, `x̄ = ${fixed(SLEEP_T.mean)}`, x(SLEEP_T.mean) + 6, 38, INK.estimate);
    const bar = (ci: { lo: number; hi: number }, y: number, colour: string, thick: number, text: string) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(x(ci.lo), y);
      ctx.lineTo(x(ci.hi), y);
      ctx.moveTo(x(ci.lo), y - 5);
      ctx.lineTo(x(ci.lo), y + 5);
      ctx.moveTo(x(ci.hi), y - 5);
      ctx.lineTo(x(ci.hi), y + 5);
      ctx.stroke();
      label(ctx, text, x(ci.hi) + 8, y, colour);
    };
    bar(SLEEP_T, 116, INK.estimate, 3.5, `t: ${fixed(SLEEP_T.lo)} to ${fixed(SLEEP_T.hi)}`);
    bar(SLEEP_Z, 138, INK.bad, 2, `1.96: ${fixed(SLEEP_Z.lo)} to ${fixed(SLEEP_Z.hi)}`);
  }, []);

  const normalData = shape === 'normal';

  return (
    <DemoFrame>
      <canvas
        ref={pileRef}
        className="block w-full"
        style={{ height: 320 }}
        aria-label="Histogram of the simulated t statistic, with the standard normal curve dashed and the t density solid; the area beyond plus and minus 1.96 is shaded"
      />
      <canvas
        ref={sweepRef}
        className="block w-full border-t"
        style={{ height: 280 }}
        aria-label="Simulated coverage against sample size from 2 to 30 for the interval using 1.96, which sags at small sample sizes, and the interval using t, which stays at 95 percent"
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Sample size n" value={n} min={N_MIN} max={N_MAX} onValueChange={setN} />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Population</span>
            <OptionGroup<Shape>
              aria-label="Shape of the population"
              value={shape}
              onValueChange={setShape}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'skewed', label: 'Skewed' },
                { value: 'heavy', label: 'Heavy-tailed' },
              ]}
            />
            <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat tone="rose" value={percent(tailSim)} label="of simulated statistics lie beyond ±1.96" />
          <DemoStat value={percent(tailTheory)} label={`t theory, ${n - 1} d.f., for normal data`} />
          <DemoStat value="5.0%" label="what the normal curve says" />
          <DemoStat tone="rose" value={percent(coverZ)} label="coverage of x̄ ± 1.96 s/√n at this n" />
          <DemoStat tone="emerald" value={percent(coverT)} label="coverage of x̄ ± t* s/√n at this n" />
          <DemoStat tone="emerald" value={fixed(tStar, 3)} label="t*, the multiplier that replaces 1.96" />
        </div>
        <DemoCallout tone={normalData ? 'teal' : 'amber'}>
          {pile.total < TARGET ? (
            <>
              Simulating: {count(pile.total)} of {count(TARGET)} samples of {n}.
            </>
          ) : (
            <>
              With n = {n}, <span className="font-mono">{percent(tailSim)}</span> of the {count(TARGET)} statistics
              landed beyond ±1.96, where the normal curve allows 5%. That is how often x̄ ± 1.96 s/√n misses μ.
              Widening the multiplier to t* = <span className="font-mono">{fixed(tStar, 2)}</span> leaves{' '}
              <span className="font-mono">{percent(pile.beyondT / pile.total)}</span> outside.{' '}
              {normalData
                ? 'The amber pile follows the solid t curve, not the dashed normal one; slide n up and the two curves close together.'
                : shape === 'skewed'
                  ? 'This population is skewed, so the pile is lopsided and the t curve, which assumes normal data, no longer fits. The t interval falls short of 95% at small n and recovers as n grows.'
                  : 'This population has heavy tails. The pile is not exactly t, yet the t interval still covers about 95%, or a little more: it is fairly robust to this kind of departure.'}
            </>
          )}
        </DemoCallout>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-center font-mono text-xs tabular-nums">
            <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">
              The multiplier t* for a 95% interval, by sample size
            </caption>
            <tbody>
              <tr className="border-b">
                <th scope="row" className="py-1 pr-2 text-left font-sans font-medium text-muted-foreground">
                  n
                </th>
                {TABLE_SIZES.map((size) => (
                  <td key={size} className={size === n ? 'bg-primary/15 py-1 font-bold' : 'py-1'}>
                    {size}
                  </td>
                ))}
                <td className="py-1">∞</td>
              </tr>
              <tr>
                <th scope="row" className="py-1 pr-2 text-left font-sans font-medium text-muted-foreground">
                  t*
                </th>
                {TABLE_SIZES.map((size) => (
                  <td key={size} className={size === n ? 'bg-primary/15 py-1 font-bold' : 'py-1'}>
                    {fixed(criticalValue('t', 0.95, size), 2)}
                  </td>
                ))}
                <td className="py-1">{fixed(Z, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <DemoNote>
          Top: each amber block is one sample reduced to the statistic (x̄ − μ)/(s/√n); values beyond ±6 are counted
          but fall off the edge of the chart. Rose shading is the area of the t curve beyond ±1.96. Bottom: for every n
          from 2 to 30, the share of {count(PER_SIZE)} simulated intervals that contained μ, using 1.96 (rose) and
          using t* (emerald); the dotted line is the exact value for normal data, and the highlighted column is the n
          on the slider.
        </DemoNote>
      </DemoControls>
      <canvas
        ref={sleepRef}
        className="block w-full border-t"
        style={{ height: 176 }}
        aria-label="Number line of the ten differences in Student's sleep data, with their mean 1.58 and the 95 percent t interval from 0.70 to 2.46"
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat tone="amber" value={fixed(SLEEP_T.mean)} label="mean difference x̄, hours" />
          <DemoStat value={fixed(SLEEP_SD)} label="standard deviation s" />
          <DemoStat value={fixed(SLEEP_T.se, 3)} label="s/√n with n = 10" />
          <DemoStat tone="amber" value={fixed(SLEEP_STAT)} label="t = x̄ ÷ (s/√n), 9 d.f." />
          <DemoStat value={fixed(SLEEP_T.critical, 3)} label="t* for 9 d.f." />
          <DemoStat tone="amber" value={`${fixed(SLEEP_T.lo)} to ${fixed(SLEEP_T.hi)}`} label="95% interval, hours" />
        </div>
        <DemoNote>
          Real data: the example in Student’s 1908 paper, from measurements by Cushny and Peebles (1905). Teal: the
          ten differences. Amber: their mean and the 95% t interval, x̄ ± {fixed(SLEEP_T.critical, 2)} ×{' '}
          {fixed(SLEEP_T.se, 3)}. Rose: the shorter interval that 1.96 would give, which claims more precision than
          ten patients can supply. Here the truth is not known, so the bar cannot be coloured as a hit or a miss.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
