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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import {
  Z95,
  addToMoments,
  finitePopulationCorrection,
  funnelSummary,
  marginOfError,
  momentsSd,
  newMoments,
  pollEstimate,
  simulateFunnel,
  standardError,
  type Moments,
} from '@/lib/statistics/sampling';
import {
  INK,
  SERIES,
  curvePoints,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { approxCount, count, fixed, percent } from './shared';

/**
 * Three views of one law. The margin of error of a poll falls as 1/√n; it
 * hardly depends on the size of the population; and the same 1/√n makes the
 * averages of small groups scatter far more than those of large ones.
 */

const SIZES = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
const MARKED = [100, 1000, 10000];
const TARGET = 2000;
const PREFILL = 60;
const PER_FRAME = 8;
const LAW_HEIGHT = 330;
const POP_HEIGHT = 250;
const FUNNEL_HEIGHT = 310;
const MARGIN = { left: 50, right: 16, top: 18, bottom: 40 };
const MAX_POPULATION = 300_000_000;
const GROUPS = 1000;
const GROUP_MEAN = 100;
const GROUP_SD = 15;
// two groups compared on one chart: the top and the bottom of the league table
const TOP = SERIES[0];
const BOTTOM = SERIES[1];

interface Spread {
  rng: Rng;
  /** Running moments of the simulated estimates, one entry for each sample size. */
  moments: Moments[];
}

function addPolls(spread: Spread, p: number, each: number) {
  SIZES.forEach((n, i) => {
    for (let k = 0; k < each && spread.moments[i].count < TARGET; k++) {
      addToMoments(spread.moments[i], pollEstimate(spread.rng, p, n));
    }
  });
}

function startSpread(seed: number, p: number): Spread {
  const spread: Spread = { rng: mulberry32(seed), moments: SIZES.map(() => newMoments()) };
  addPolls(spread, p, PREFILL);
  return spread;
}

function roundTo2(v: number): number {
  const scale = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / scale) * scale;
}

const points = (fraction: number, digits = 1) => fixed(100 * fraction, digits);

export function SquareRootLaw() {
  // ---- panel 1: margin of error against n ----------------------------------
  const [p, setP] = useState(0.5);
  const [nExp, setNExp] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [fast, setFast] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [, setTick] = useState(0);

  const spread = useMemo(() => startSpread(1733 + epoch, p), [p, epoch]);
  const done = spread.moments[0].count >= TARGET;

  useChunkedLoop(
    (budgetMs) => {
      if (fast) {
        const end = performance.now() + budgetMs;
        while (spread.moments[0].count < TARGET && performance.now() < end) addPolls(spread, p, PER_FRAME);
      } else {
        addPolls(spread, p, PER_FRAME);
      }
      setTick((t) => t + 1);
      return spread.moments[0].count < TARGET;
    },
    playing && !done,
    {
      budgetMs: 8,
      onDone: () => {
        setPlaying(false);
        setFast(false);
      },
    },
  );

  const n = roundTo2(10 ** nExp);
  const margin = marginOfError(p, n);
  const polls = spread.moments[0].count;
  const worstGap = Math.max(
    ...SIZES.map((size, i) => Math.abs((Z95 * momentsSd(spread.moments[i])) / marginOfError(p, size) - 1)),
  );

  const lawRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, 5], [Math.log10(0.1), Math.log10(15)], MARGIN);
      drawAxes(ctx, plot, [2, 3, 4, 5], [0.1, 0.3, 1, 3, 10].map(Math.log10), {
        xLabel: 'sample size n (each step is ten times more)',
        yLabel: 'margin of error, points',
        fmtX: (v) => count(10 ** v),
        fmtY: (v) => `±${parseFloat((10 ** v).toPrecision(1))}`,
      });
      const y = (fraction: number) => plot.y(Math.log10(100 * fraction));

      // quadruple the sample, halve the error: a step drawn from the reader's n
      const quadruple = Math.min(4 * n, 100000);
      if (quadruple > n) {
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(plot.x(Math.log10(n)), y(margin));
        ctx.lineTo(plot.x(Math.log10(quadruple)), y(margin));
        ctx.lineTo(plot.x(Math.log10(quadruple)), y(marginOfError(p, quadruple)));
        ctx.stroke();
        if (quadruple === 4 * n) {
          label(ctx, '× 4', plot.x(Math.log10(n) + 0.3), y(margin) - 10, INK.text, 'center');
          label(ctx, '÷ 2', plot.x(Math.log10(quadruple)) + 6, y(margin * 0.72), INK.text);
        }
      }

      drawCurve(ctx, plot, curvePoints((x) => Math.log10(100 * marginOfError(p, 10 ** x)), 2, 5, 60), INK.truth, 2, [7, 5]);

      for (const size of MARKED) {
        const px = plot.x(Math.log10(size));
        const py = y(marginOfError(p, size));
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, plot.top + plot.height);
        ctx.stroke();
        const text = `n = ${count(size)}: ±${points(marginOfError(p, size))}`;
        if (size === 10000) label(ctx, text, px - 8, py + 16, INK.truth, 'right');
        else label(ctx, text, px + 9, py - 12, INK.truth);
      }

      SIZES.forEach((size, i) => {
        const simulated = Z95 * momentsSd(spread.moments[i]);
        if (simulated > 0) disc(ctx, plot.x(Math.log10(size)), y(simulated), 4.5, INK.estimate);
      });

      // the reader's sample size
      const cx = plot.x(Math.log10(n));
      ctx.strokeStyle = INK.data;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, plot.top);
      ctx.lineTo(cx, plot.top + plot.height);
      ctx.stroke();
      ctx.strokeStyle = INK.data;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, y(margin), 7, 0, 2 * Math.PI);
      ctx.stroke();

      const base = plot.top + plot.height;
      label(ctx, 'dashed: 1.96 √(p(1 − p)/n)', plot.left + 8, base - 30, INK.truth);
      label(ctx, `amber: 1.96 × sd of ${count(polls)} simulated polls`, plot.left + 8, base - 14, INK.estimate);
    },
    [spread, polls, p, n, margin],
  );

  // ---- panel 2: the size of the population -----------------------------------
  const [popExp, setPopExp] = useState(Math.log10(MAX_POPULATION));
  const [sampleSize, setSampleSize] = useState(1000);
  const population = Math.min(MAX_POPULATION, roundTo2(10 ** popExp));
  const check = useMemo(
    // a new run of simulated polls for each setting
    () => ({ rng: mulberry32(48), moments: newMoments(), p, population, sampleSize }),
    [p, population, sampleSize],
  );
  useChunkedLoop(
    (budgetMs) => {
      const end = performance.now() + budgetMs;
      while (check.moments.count < TARGET && performance.now() < end) {
        addToMoments(check.moments, pollEstimate(check.rng, check.p, check.sampleSize, check.population));
      }
      setTick((t) => t + 1);
      return check.moments.count < TARGET;
    },
    check.moments.count < TARGET,
    { budgetMs: 8 },
  );
  const endless = marginOfError(p, sampleSize);
  const corrected = marginOfError(p, sampleSize, population);
  const checked = Z95 * momentsSd(check.moments);

  const popRef = useCanvas(
    (ctx, width, height) => {
      const top = 100 * endless * 1.3;
      const plot = makePlot(width, height, [4, 8.5], [0, top], MARGIN);
      const step = top > 4 ? 1 : top > 1.6 ? 0.5 : 0.2;
      const yTicks: number[] = [];
      for (let v = 0; v <= top; v += step) yTicks.push(Math.round(v * 10) / 10);
      const names: Record<number, string> = { 4: '10,000', 6: '1 million', 8: '100 million' };
      drawAxes(ctx, plot, [4, 5, 6, 7, 8], yTicks, {
        xLabel: 'population size N',
        yLabel: 'margin of error, points',
        fmtX: (v) => names[v] ?? '',
        fmtY: (v) => `±${v}`,
      });
      // what the formula gives with no correction
      drawCurve(ctx, plot, [[4, 100 * endless], [8.5, 100 * endless]], INK.muted, 1.2, [2, 4]);
      drawCurve(
        ctx,
        plot,
        curvePoints((x) => 100 * marginOfError(p, sampleSize, 10 ** x), 4, 8.5, 200),
        INK.truth,
        2,
        [7, 5],
      );
      const px = plot.x(Math.log10(population));
      ctx.strokeStyle = INK.data;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, plot.top);
      ctx.lineTo(px, plot.top + plot.height);
      ctx.stroke();
      if (check.moments.count > 20) disc(ctx, px, plot.y(100 * checked), 5, INK.estimate);
      const right = px > plot.left + plot.width * 0.55;
      label(
        ctx,
        `N = ${approxCount(population)}: ±${points(corrected, 2)}`,
        px + (right ? -9 : 9),
        plot.y(100 * corrected) + 18,
        INK.truth,
        right ? 'right' : 'left',
      );
      label(ctx, `sample of n = ${count(sampleSize)}`, plot.left + 8, plot.top + plot.height - 12, INK.data);
    },
    [p, population, sampleSize, endless, corrected, checked, check.moments.count],
  );

  // ---- panel 3: the funnel -----------------------------------------------------
  const [funnelSeed, setFunnelSeed] = useState(12);
  const [showFunnel, setShowFunnel] = useState(true);
  const groups = useMemo(
    () => simulateFunnel(mulberry32(funnelSeed), GROUPS, 10, 2000, GROUP_MEAN, GROUP_SD),
    [funnelSeed],
  );
  const summary = useMemo(() => funnelSummary(groups, 0.05), [groups]);

  const funnelRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, Math.log10(2000)], [GROUP_MEAN - 16, GROUP_MEAN + 16], MARGIN);
      drawAxes(ctx, plot, [10, 30, 100, 300, 1000].map(Math.log10), [85, 90, 95, 100, 105, 110, 115], {
        xLabel: 'group size n (pupils in the school)',
        yLabel: 'observed average',
        fmtX: (v) => count(10 ** v),
      });
      for (const g of groups) {
        const colour = g.average >= summary.topCutoff ? TOP : g.average <= summary.bottomCutoff ? BOTTOM : INK.data;
        ctx.globalAlpha = colour === INK.data ? 0.5 : 1;
        disc(ctx, plot.x(Math.log10(g.size)), plot.y(g.average), colour === INK.data ? 1.8 : 3, colour);
      }
      ctx.globalAlpha = 1;
      drawCurve(ctx, plot, [[1, GROUP_MEAN], [3.4, GROUP_MEAN]], INK.truth, 1.5, [7, 5]);
      if (showFunnel) {
        for (const sign of [1, -1]) {
          drawCurve(
            ctx,
            plot,
            curvePoints((x) => GROUP_MEAN + sign * Z95 * standardError(GROUP_SD, 10 ** x), 1, 3.4, 120),
            INK.truth,
            1.5,
            [7, 5],
          );
        }
        label(ctx, 'dashed: μ ± 1.96 σ/√n', plot.left + plot.width - 8, plot.top + 14, INK.truth, 'right');
      }
      label(ctx, `top ${summary.count} averages`, plot.left + plot.width - 8, plot.top + 32, TOP, 'right');
      label(
        ctx,
        `bottom ${summary.count} averages`,
        plot.left + plot.width - 8,
        plot.top + plot.height - 14,
        BOTTOM,
        'right',
      );
    },
    [groups, summary, showFunnel],
  );

  // by the square-root law, exactly
  const half = 4 * n;
  const tenth = 100 * n;

  return (
    <DemoFrame>
      <div className="px-4 pt-3 text-sm font-semibold">1. Four times the sample for half the error</div>
      <canvas
        ref={lawRef}
        className="block w-full"
        style={{ height: LAW_HEIGHT }}
        aria-label="Margin of error against sample size on logarithmic axes: a straight dashed line of slope minus one half, with simulated points on it"
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Your sample size n"
            value={nExp}
            displayValue={count(n)}
            min={2}
            max={5}
            step={0.02}
            onValueChange={setNExp}
          />
          <LabeledSlider
            label="True proportion p"
            value={Math.round(p * 100)}
            displayValue={percent(p, 0)}
            min={5}
            max={95}
            step={5}
            onValueChange={(v) => {
              setP(v / 100);
              setPlaying(false);
              setFast(false);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={done} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : done ? 'All polls run' : 'Play: run the polls'}
          </ActionButton>
          <ActionButton
            disabled={done}
            onClick={() => {
              setFast(true);
              setPlaying(true);
            }}
          >
            Fast-forward
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setFast(false);
              setEpoch((e) => e + 1);
            }}
          >
            New seed
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`±${points(margin, margin < 0.01 ? 2 : 1)}`} label={`margin of error at n = ${count(n)}, in points`} />
          <DemoStat value={count(half)} label="sample needed to halve it" />
          <DemoStat
            tone="amber"
            value={`${count(polls)} / ${count(TARGET)}`}
            label="simulated polls at each sample size"
          />
          <DemoStat tone="amber" value={percent(worstGap)} label="largest gap between an amber point and the line" />
        </div>
        <DemoCallout>
          A random sample of {count(n)} has a margin of error of ±{points(margin, margin < 0.01 ? 2 : 1)} points.
          Halving that takes {count(half)} people, four times as many. A tenth of the error would take {count(tenth)},
          a hundred times as many. The first thousand answers buy most of the precision, and every thousand after
          that buys less.
        </DemoCallout>
      </DemoControls>

      <div className="border-t px-4 pt-3 text-sm font-semibold">2. The size of the population hardly matters</div>
      <canvas
        ref={popRef}
        className="block w-full"
        style={{ height: POP_HEIGHT }}
        aria-label="Margin of error for a fixed sample size against the size of the population: flat, except where the sample is a large part of the population"
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Population size N"
            value={popExp}
            displayValue={count(population)}
            min={4}
            max={Math.log10(MAX_POPULATION)}
            step={0.01}
            onValueChange={setPopExp}
          />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-xs text-muted-foreground">Sample size n</span>
            <OptionGroup<number>
              aria-label="Sample size for the population panel"
              value={sampleSize}
              onValueChange={setSampleSize}
              options={[
                { value: 1000, label: '1,000' },
                { value: 5000, label: '5,000' },
                { value: 10000, label: '10,000' },
              ]}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`±${points(corrected, 2)}`} label={`margin of error with N = ${approxCount(population)}`} />
          <DemoStat value={`±${points(endless, 2)}`} label="with an endless population" />
          <DemoStat value={fixed(finitePopulationCorrection(population, sampleSize), 4)} label="correction √((N − n)/(N − 1))" />
          <DemoStat
            tone="amber"
            value={check.moments.count > 20 ? `±${points(checked, 2)}` : '—'}
            label={`simulated: ${count(check.moments.count)} polls without replacement`}
          />
        </div>
        <DemoCallout>
          {sampleSize >= population ? (
            <>
              Here the sample is the whole population: a census, with no sampling error at all. Sampling error comes
              from the people you did not ask.
            </>
          ) : (
            <>
              A sample of {count(sampleSize)} is {percent(sampleSize / population, sampleSize / population < 0.001 ? 4 : 1)}{' '}
              of a population of {approxCount(population)}, and its margin of error is ±{points(corrected, 2)} points.
              In an endless population it would be ±{points(endless, 2)}.{' '}
              {sampleSize / population > 0.05
                ? 'Only now, with the sample a sizeable share of everyone, does the population’s size help.'
                : 'What matters is how many people you ask, not what fraction of the population they are.'}
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <div className="border-t px-4 pt-3 text-sm font-semibold">3. The same law for averages: the funnel</div>
      <canvas
        ref={funnelRef}
        className="block w-full"
        style={{ height: FUNNEL_HEIGHT }}
        aria-label="Observed averages of a thousand simulated groups against their size: a funnel, wide for small groups and narrow for large ones, around a single true mean"
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setFunnelSeed((s) => s + 1)}>
            New groups
          </ActionButton>
          <ToggleButton pressed={showFunnel} onPressedChange={setShowFunnel}>
            Show σ/√n
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={count(summary.medianSize)} label="median size, all groups" />
          <DemoStat tone="cyan" value={count(summary.medianSizeTop)} label={`median size, top ${summary.count}`} />
          <DemoStat tone="orange" value={count(summary.medianSizeBottom)} label={`median size, bottom ${summary.count}`} />
          <DemoStat
            tone="cyan"
            value={percent(summary.smallShareTop, 0)}
            label={`of the top ${summary.count} are among the smallest quarter`}
          />
          <DemoStat
            tone="orange"
            value={percent(summary.smallShareBottom, 0)}
            label={`of the bottom ${summary.count} are among the smallest quarter`}
          />
        </div>
        <DemoCallout tone="amber">
          Every one of these {count(GROUPS)} simulated schools is identical in quality: each pupil’s score comes from
          the same distribution, with mean {GROUP_MEAN} and standard deviation {GROUP_SD}. Yet the league table has
          winners and losers, and both ends are small schools ({count(summary.smallCutoff)} pupils or fewer make up
          the smallest quarter). A small school is not better or worse. Its average is just noisier, by σ/√n.
        </DemoCallout>
        <DemoNote>
          Dashed slate-white: exact theory. Amber: what simulation finds, 1.96 times the standard deviation of the
          estimates from repeated polls (panel 2 draws its polls without replacement from a population of exactly N).
          Teal: your chosen sample size, and in panel 3 one dot for each simulated group; sky blue and orange mark the
          highest and lowest 5% of averages. The proportion p set in panel 1 is used in panel 2 as well. Everything
          here is simulated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
