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
} from '@/components/shared/DemoControls';
import {
  FISHER_ON_MENDEL,
  HONEST_COUNTING,
  chiSquaredLeftTail,
  chiSquaredRightTail,
  countedExperiments,
  ratioChiSquared,
  ratioDraw,
  type Counting,
} from '@/lib/statistics/counts';
import { MENDEL } from '@/lib/statistics/datasets';
import { chiSquaredPdf } from '@/lib/statistics/distributions';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { INK, curvePoints, drawAxes, drawCurve, label, makePlot, shadeUnder, useCanvas, useChunkedLoop } from '../shared/canvas';
import { addToTally, count, dashedLine, fixed, newTally, pText, percent, withAlpha, type Tally } from './shared';

/**
 * The other tail of chi-squared. Top: Mendel's two published ratios among
 * 10,000 simulated experiments of the same size in which 3 : 1 is exactly
 * true. Bottom: the total χ² of many honest experiments, its chi-squared
 * curve, the total Fisher computed for all of Mendel's data, and what an
 * assistant who tidies doubtful batches does to that total.
 */

// ---- panel 1: Mendel's two experiments -------------------------------------
const PEAS = [
  { key: 'shape', title: 'Seed shape', ...MENDEL.seedShape },
  { key: 'colour', title: 'Seed colour', ...MENDEL.seedColour },
].map((e) => ({
  ...e,
  n: e.dominant + e.recessive,
  ratio: e.dominant / e.recessive,
  chi: ratioChiSquared(e.dominant, e.recessive),
}));
const ROW_HEIGHT = 168;
const PEAS_HEIGHT = ROW_HEIGHT * PEAS.length + 8;
const RATIO_RANGE: [number, number] = [2.7, 3.3];
const RATIO_BINS = 60;
const PEA_RUNS = 10000;

interface PeaSim {
  rng: Rng;
  tallies: Tally[];
  /** Simulated experiments that landed closer to 3 : 1 than Mendel's did. */
  closer: number[];
}

// ---- panel 2: many experiments added up ------------------------------------
const TOTALS_HEIGHT = 430;
const STRIP = { top: 34, bottom: 104 };
const STRIP_CAP = 8;
const TOTAL_BINS = 70;
const SETS = 3000;
const FISHER_DF = FISHER_ON_MENDEL.df;

interface TotalSim {
  rng: Rng;
  lo: number;
  hi: number;
  honest: Tally;
  tidied: Tally;
  honestSum: number;
  tidiedSum: number;
  honestBelow: number;
  tidiedBelow: number;
  /** The most recent set of experiments, one χ² each, and their total. */
  latest: Float32Array;
  latestTotal: number;
  pending: number;
}

function totalRange(k: number): [number, number] {
  const spread = 4.6 * Math.sqrt(2 * k);
  return [k < 40 ? 0 : Math.floor(k - spread), Math.max(8, Math.ceil(k + spread))];
}

function runSet(sim: TotalSim, k: number, counting: Counting) {
  const buffer = sim.latest;
  countedExperiments(sim.rng, k, HONEST_COUNTING, buffer);
  let honest = 0;
  for (let i = 0; i < k; i++) honest += buffer[i];
  addToTally(sim.honest, honest, sim.lo);
  sim.honestSum += honest;
  if (honest <= FISHER_ON_MENDEL.chiSquared) sim.honestBelow++;
  sim.latestTotal = honest;
  if (counting.tidy > 0) {
    countedExperiments(sim.rng, k, counting, buffer);
    let tidied = 0;
    for (let i = 0; i < k; i++) tidied += buffer[i];
    addToTally(sim.tidied, tidied, sim.lo);
    sim.tidiedSum += tidied;
    if (tidied <= FISHER_ON_MENDEL.chiSquared) sim.tidiedBelow++;
    sim.latestTotal = tidied;
  }
}

export function TooGoodToBeTrue() {
  const [experiments, setExperiments] = useState<number>(FISHER_DF);
  const [tidyPercent, setTidyPercent] = useState(0);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);
  const tidy = tidyPercent / 100;
  const counting = useMemo<Counting>(() => ({ ...HONEST_COUNTING, tidy }), [tidy]);
  const atFisher = experiments === FISHER_DF;

  const peaSim = useMemo<PeaSim>(
    () => ({
      rng: mulberry32(seed * 6151 + 3),
      tallies: PEAS.map(() => newTally(RATIO_BINS, RATIO_RANGE[1])),
      closer: PEAS.map(() => 0),
    }),
    [seed],
  );

  const totalSim = useMemo<TotalSim>(() => {
    const [lo, hi] = totalRange(experiments);
    const sim: TotalSim = {
      rng: mulberry32(seed * 104729 + experiments * 131 + tidyPercent),
      lo,
      hi,
      honest: newTally(TOTAL_BINS, hi),
      tidied: newTally(TOTAL_BINS, hi),
      honestSum: 0,
      tidiedSum: 0,
      honestBelow: 0,
      tidiedBelow: 0,
      latest: new Float32Array(experiments),
      latestTotal: 0,
      pending: SETS - 1,
    };
    runSet(sim, experiments, { ...HONEST_COUNTING, tidy: tidyPercent / 100 });
    return sim;
  }, [experiments, tidyPercent, seed]);

  const peasRunning = peaSim.tallies[0].runs < PEA_RUNS;
  useChunkedLoop(
    (budgetMs) => {
      const end = performance.now() + budgetMs;
      while (peaSim.tallies[0].runs < PEA_RUNS && performance.now() < end) {
        for (let k = 0; k < 25; k++) {
          PEAS.forEach((pea, i) => {
            const ratio = ratioDraw(peaSim.rng, pea.n);
            addToTally(peaSim.tallies[i], ratio, RATIO_RANGE[0]);
            const dominant = (pea.n * ratio) / (1 + ratio);
            if (Math.abs(dominant - 0.75 * pea.n) < Math.abs(pea.dominant - 0.75 * pea.n) - 1e-6) peaSim.closer[i]++;
          });
        }
      }
      setTick((t) => t + 1);
      return peaSim.tallies[0].runs < PEA_RUNS;
    },
    peasRunning,
    { budgetMs: 5 },
  );

  useChunkedLoop(
    (budgetMs) => {
      const end = performance.now() + budgetMs;
      while (totalSim.pending > 0 && performance.now() < end) {
        runSet(totalSim, experiments, counting);
        totalSim.pending--;
      }
      setTick((t) => t + 1);
      return totalSim.pending > 0;
    },
    totalSim.pending > 0 && !peasRunning,
    { budgetMs: 8 },
  );

  const peasRef = useCanvas(
    (ctx, width) => {
      const binWidth = (RATIO_RANGE[1] - RATIO_RANGE[0]) / RATIO_BINS;
      PEAS.forEach((pea, i) => {
        const tally = peaSim.tallies[i];
        const top = i * ROW_HEIGHT + 42;
        let tallest = 1;
        for (let b = 0; b < RATIO_BINS; b++) tallest = Math.max(tallest, tally.bins[b]);
        const plot = makePlot(width, PEAS_HEIGHT, RATIO_RANGE, [0, tallest * 1.2], {
          left: 14,
          right: 14,
          top,
          bottom: PEAS_HEIGHT - (i + 1) * ROW_HEIGHT + 30,
        });
        drawAxes(ctx, plot, [2.7, 2.8, 2.9, 3, 3.1, 3.2, 3.3], [], {
          fmtX: (v) => (v === 3 ? '3 : 1' : v.toFixed(1)),
        });
        label(
          ctx,
          `${pea.title}: ${count(pea.dominant)} ${pea.labels[0]} to ${count(pea.recessive)} ${pea.labels[1]}`,
          14,
          top - 28,
          INK.text,
        );
        label(ctx, `${count(tally.runs)} honest experiments of ${count(pea.n)} seeds`, 14, top - 11, INK.dim);
        for (let b = 0; b < RATIO_BINS; b++) {
          if (!tally.bins[b]) continue;
          const x0 = plot.x(RATIO_RANGE[0] + b * binWidth);
          const x1 = plot.x(RATIO_RANGE[0] + (b + 1) * binWidth);
          const y = plot.y(tally.bins[b]);
          ctx.fillStyle = withAlpha(INK.null, 0.5);
          ctx.fillRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), plot.y(0) - y);
        }
        dashedLine(ctx, plot.x(3), plot.top, plot.x(3), plot.y(0), INK.truth, 1.5);
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(plot.x(pea.ratio), plot.top + 4);
        ctx.lineTo(plot.x(pea.ratio), plot.y(0));
        ctx.stroke();
        const leftSide = pea.ratio < 3;
        label(
          ctx,
          `Mendel: ${fixed(pea.ratio)} : 1`,
          plot.x(pea.ratio) + (leftSide ? -7 : 7),
          plot.top + 12,
          INK.estimate,
          leftSide ? 'right' : 'left',
        );
        label(ctx, `χ² = ${fixed(pea.chi, 3)}`, plot.x(pea.ratio) + (leftSide ? -7 : 7), plot.top + 29, INK.estimate, leftSide ? 'right' : 'left');
      });
    },
    [peaSim, tick],
  );

  const honestMean = totalSim.honestSum / totalSim.honest.runs;
  const tidiedMean = totalSim.tidied.runs > 0 ? totalSim.tidiedSum / totalSim.tidied.runs : NaN;
  const exactLeft = chiSquaredLeftTail(FISHER_ON_MENDEL.chiSquared, FISHER_DF);

  const totalsRef = useCanvas(
    (ctx, width) => {
      const k = experiments;
      const { lo, hi } = totalSim;
      // ---- the latest set, one bar per experiment -------------------------------
      label(
        ctx,
        `One set of ${k} experiment${k === 1 ? '' : 's'}${tidy > 0 ? ', tidied' : ''}: total χ² = ${fixed(totalSim.latestTotal, 1)}`,
        14,
        16,
        INK.text,
      );
      const stripWidth = width - 28;
      const pitch = stripWidth / Math.max(k, 12);
      const stripY = (v: number) => STRIP.bottom - (Math.min(v, STRIP_CAP) / STRIP_CAP) * (STRIP.bottom - STRIP.top);
      const setColour = tidy > 0 ? INK.alt : INK.null;
      for (let i = 0; i < k; i++) {
        const v = totalSim.latest[i];
        const y = stripY(v);
        ctx.fillStyle = withAlpha(setColour, v > STRIP_CAP ? 1 : 0.75);
        ctx.fillRect(14 + i * pitch + 0.5, y, Math.max(1, pitch - 1), STRIP.bottom - y);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(14, STRIP.bottom + 0.5);
      ctx.lineTo(width - 14, STRIP.bottom + 0.5);
      ctx.stroke();
      dashedLine(ctx, 14, stripY(1), width - 14, stripY(1), INK.truth, 1, [4, 4]);
      label(ctx, 'each averages 1', width - 16, stripY(1) - 9, INK.truth, 'right');

      // ---- the totals of every set ------------------------------------------------
      const binWidth = (hi - lo) / TOTAL_BINS;
      const pdf = (x: number) => chiSquaredPdf(x, k);
      const density = (tally: Tally, b: number) => (tally.runs > 0 ? tally.bins[b] / (tally.runs * binWidth) : 0);
      let tallest = k > 2 ? pdf(k - 2) : pdf(Math.max(binWidth, 0.2));
      for (let b = 1; b < TOTAL_BINS - 1; b++) tallest = Math.max(tallest, density(totalSim.honest, b), density(totalSim.tidied, b));
      const yMax = tallest * 1.18;
      const plot = makePlot(width, TOTALS_HEIGHT, [lo, hi], [0, yMax], { left: 14, right: 14, top: 168, bottom: 40 });
      const span = hi - lo;
      const step = span > 80 ? 20 : span > 40 ? 10 : span > 16 ? 5 : 2;
      const ticks: number[] = [];
      for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t);
      drawAxes(ctx, plot, ticks, [], { xLabel: `total χ² of ${k} experiment${k === 1 ? '' : 's'}` });
      label(ctx, `The totals of ${count(totalSim.honest.runs)} such sets`, 14, 134, INK.text);
      const drawTally = (tally: Tally, colour: string, alpha: number) => {
        for (let b = 0; b < TOTAL_BINS; b++) {
          if (!tally.bins[b]) continue;
          const x0 = plot.x(lo + b * binWidth);
          const x1 = plot.x(lo + (b + 1) * binWidth);
          const y = plot.y(Math.min(yMax, density(tally, b)));
          ctx.fillStyle = withAlpha(colour, alpha);
          ctx.fillRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), plot.y(0) - y);
        }
      };
      drawTally(totalSim.honest, INK.null, 0.5);
      if (tidy > 0) drawTally(totalSim.tidied, INK.alt, 0.55);
      if (atFisher) shadeUnder(ctx, plot, pdf, lo, FISHER_ON_MENDEL.chiSquared, INK.badSoft);
      drawCurve(ctx, plot, curvePoints(pdf, Math.max(lo, binWidth / 8), hi, 240), INK.truth, 2, [6, 4]);
      label(
        ctx,
        `chi-squared, ${k} degree${k === 1 ? '' : 's'} of freedom`,
        plot.left + plot.width - 4,
        plot.top + 12,
        INK.truth,
        'right',
      );
      label(ctx, 'honest', plot.x(Math.min(hi, k + 1.2 * Math.sqrt(2 * k))) + 4, plot.y(yMax * 0.42), INK.null);
      if (tidy > 0 && Number.isFinite(tidiedMean)) {
        label(ctx, 'tidied', plot.x(Math.max(lo, tidiedMean)), plot.top + 30, INK.alt, 'center');
      }
      if (atFisher) {
        const x = plot.x(FISHER_ON_MENDEL.chiSquared);
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, plot.top + 44);
        ctx.lineTo(x, plot.y(0));
        ctx.stroke();
        label(ctx, 'Mendel’s total, by', x + 6, plot.top + 54, INK.estimate);
        label(ctx, `Fisher: ${FISHER_ON_MENDEL.chiSquared}`, x + 6, plot.top + 71, INK.estimate);
      }
    },
    [totalSim, tick, experiments, tidy, atFisher, tidiedMean],
  );

  return (
    <DemoFrame>
      <canvas
        ref={peasRef}
        className="block w-full"
        style={{ height: PEAS_HEIGHT }}
        role="img"
        aria-label={`Two histograms of the ratio found in ${count(peaSim.tallies[0].runs)} simulated experiments where 3 to 1 is true, with Mendel’s results marked: ${PEAS.map((p) => `${p.title.toLowerCase()} ${fixed(p.ratio)} to 1, chi-squared ${fixed(p.chi, 3)}`).join('; ')}.`}
      />
      <div className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
        {PEAS.map((pea, i) => (
          <React.Fragment key={pea.key}>
            <DemoStat
              value={`${fixed(pea.chi, 3)}, p = ${fixed(chiSquaredRightTail(pea.chi, 1), 2)}`}
              label={`${pea.title.toLowerCase()}: χ² on 1 degree of freedom, and its usual right-tail p-value`}
              tone="amber"
            />
            <DemoStat
              value={peaSim.tallies[i].runs > 0 ? percent(peaSim.closer[i] / peaSim.tallies[i].runs, 0) : '…'}
              label={`of honest experiments came closer to 3 : 1 than Mendel’s ${pea.title.toLowerCase()} count (theory: ${percent(chiSquaredLeftTail(pea.chi, 1), 0)})`}
              tone="cyan"
            />
          </React.Fragment>
        ))}
      </div>

      <canvas
        ref={totalsRef}
        className="block w-full border-t"
        style={{ height: TOTALS_HEIGHT }}
        role="img"
        aria-label={`The chi-squared values of one simulated set of ${experiments} experiments, and a histogram of the totals of ${count(totalSim.honest.runs)} such sets, averaging ${fixed(honestMean, 1)}, against the chi-squared density on ${experiments} degrees of freedom${tidy > 0 ? `; tidied sets average ${fixed(tidiedMean, 1)}` : ''}${atFisher ? `; Fisher’s total for Mendel, ${FISHER_ON_MENDEL.chiSquared}, is marked far to the left` : ''}.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Experiments in a set"
            value={experiments}
            displayValue={atFisher ? '84, as in Fisher’s total' : experiments}
            min={1}
            max={FISHER_DF}
            onValueChange={setExperiments}
          />
          <LabeledSlider
            label="Tidy the data: chance that a doubtful batch is discarded"
            value={tidyPercent}
            displayValue={tidyPercent === 0 ? 'never: honest counting' : `${tidyPercent}%`}
            min={0}
            max={100}
            step={5}
            tone="violet"
            onValueChange={setTidyPercent}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={totalSim.pending > 0}
            onClick={() => {
              runSet(totalSim, experiments, counting);
              setTick((t) => t + 1);
            }}
          >
            Run one more set
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New seed</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(honestMean, 1)} label={`average honest total (theory: ${experiments})`} tone="cyan" />
          <DemoStat
            value={tidy > 0 ? fixed(tidiedMean, 1) : '—'}
            label="average total with tidying"
            tone="violet"
          />
          <DemoStat
            value={atFisher ? `${count(totalSim.honestBelow)} of ${count(totalSim.honest.runs)}` : '—'}
            label={`honest sets with a total of ${FISHER_ON_MENDEL.chiSquared} or less`}
            tone="cyan"
          />
          <DemoStat
            value={atFisher && tidy > 0 ? percent(totalSim.tidiedBelow / totalSim.tidied.runs) : '—'}
            label={`tidied sets with a total of ${FISHER_ON_MENDEL.chiSquared} or less`}
            tone="violet"
          />
        </div>

        <DemoCallout tone={!atFisher ? undefined : tidy > 0 ? 'violet' : 'amber'}>
          {!atFisher ? (
            <>
              Add up the χ² of {experiments} honest experiment{experiments === 1 ? '' : 's'} and the total follows the
              chi-squared curve on {experiments} degree{experiments === 1 ? '' : 's'} of freedom: it centres on{' '}
              {experiments}, because each experiment contributes 1 on average. Slide to 84 to compare with the total
              Fisher found for Mendel.
            </>
          ) : tidy === 0 ? (
            <>
              Eighty-four honest experiments give a total near 84 that rarely strays below 60. Fisher’s total for Mendel
              is {FISHER_ON_MENDEL.chiSquared}. Every single experiment fits acceptably; it is all of them fitting so well
              at once that is remarkable. Fisher put the chance of agreement that close at 7 in 100,000; the chi-squared
              curve drawn here gives {pText(exactLeft)}. Now move the violet slider.
            </>
          ) : (
            <>
              With doubtful batches discarded {tidyPercent}% of the time, the average total falls from{' '}
              {fixed(honestMean, 1)} to {fixed(tidiedMean, 1)}, and {percent(totalSim.tidiedBelow / totalSim.tidied.runs)} of
              tidied sets are at or below Fisher’s {FISHER_ON_MENDEL.chiSquared}. No single experiment looks wrong. This is
              a simulation of one hypothesis among several, and it shows only that such a habit <em>could</em> produce a
              total like Mendel’s, not that it did.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Top: sky bars are the ratios from simulated experiments of Mendel’s size in which the true ratio is exactly 3 :
          1 (white dashed); amber marks what Mendel published. Bottom: every experiment is simulated as 500 plants counted
          in five batches of 100, and scored by χ² on one degree of freedom. Sky is honest counting, with the white dashed
          chi-squared curve it should follow. Violet is a simulated assistant who, whenever a batch’s ratio is more than
          one standard error from 3 : 1, throws it out and counts a fresh one with the chance you set. The amber line is
          Fisher’s published total of {FISHER_ON_MENDEL.chiSquared} on {FISHER_DF} degrees of freedom for all of Mendel’s
          experiments, which were of several kinds; it is quoted, not recomputed, and the simulated sets are a simplified
          stand-in for them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
