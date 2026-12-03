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
import type { Complex } from '@/lib/rh/complex';
import { makeRng } from '@/lib/rh/numerics';
import {
  HURST,
  MERTENS_MILESTONES,
  MERTENS_RECORD_FROM,
  ODLYZKO_TE_RIELE,
  advanceMertensScan,
  makeMertensScan,
  makePhaseGrid,
  makeWaveSearch,
  makeWaveSet,
  mertensSmallTerms,
  mertensWave,
  searchWaveSum,
  stepPhaseGrid,
  zetaPrimeAtZero,
} from '@/lib/rh/evidence';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { MilestoneList, PanelTitle, powerOfTen, useScannedZeros } from './shared';

/**
 * Mertens's conjecture |M(x)| < √x. Top: M(x)/√x sieved to 10⁷ with the
 * explicit formula laid over it. Middle: the size of each zero's wave, and
 * how their sum grows. Bottom: a search, far beyond any sieve, for a place
 * where the waves line up.
 */

const SIEVE_LIMIT = 1e7;
const SIEVE_COLUMNS = 360;
const SIEVE_RANGE: [number, number] = [Math.log(10), Math.log(SIEVE_LIMIT)];
const MAX_ZEROS = 2000;
const BARS = 200;
const SEARCH_FROM = 20;
const SEARCH_BATCH = 50_000;
const WINDOW_POINTS = 801;
const MARGIN = { left: 46, right: 14, top: 18, bottom: 36 };

const REACH = [
  { value: 3, label: 'e^1,000' },
  { value: 4, label: 'e^10,000' },
  { value: 6, label: 'e^1,000,000' },
];

function hline(ctx: CanvasRenderingContext2D, plot: ReturnType<typeof makePlot>, y: number, colour: string, dash: number[] = []) {
  const py = plot.y(y);
  if (py < plot.top || py > plot.top + plot.height) return;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.25;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.left, py);
  ctx.lineTo(plot.left + plot.width, py);
  ctx.stroke();
  ctx.restore();
}

export function MertensWasWrong() {
  const { zeros, found } = useScannedZeros();
  const [logCount, setLogCount] = useState(Math.log10(300));
  const [reach, setReach] = useState(4);
  const [show, setShow] = useState<'max' | 'min'>('max');
  const [halfWidth, setHalfWidth] = useState(0.5);
  const [, setTick] = useState(0);
  const derivatives = useRef<Complex[]>([]);
  const sieve = useMemo(() => makeMertensScan(SIEVE_LIMIT, SIEVE_COLUMNS, 10), []);

  const derivativesDone = derivatives.current.length >= MAX_ZEROS;
  const waves = useMemo(
    () => (derivativesDone ? makeWaveSet(zeros, MAX_ZEROS, (g, k) => mertensWave(g, derivatives.current[k])) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [derivativesDone],
  );
  const K = waves ? Math.min(MAX_ZEROS, Math.round(10 ** logCount)) : 0;

  // Running totals of the wave sizes: what the sum could reach if every wave peaked at once.
  const totals = useMemo(() => {
    const out = new Float64Array(MAX_ZEROS + 1);
    if (waves) for (let k = 0; k < MAX_ZEROS; k++) out[k + 1] = out[k] + waves.amplitudes[k];
    return out;
  }, [waves]);
  let wavesToPassOne = 0;
  while (wavesToPassOne < MAX_ZEROS && totals[wavesToPassOne] <= 1) wavesToPassOne++;

  const sieveGrid = useMemo(() => makePhaseGrid(SIEVE_RANGE[0], SIEVE_RANGE[1], 2 * SIEVE_COLUMNS + 1), [waves]); // eslint-disable-line react-hooks/exhaustive-deps
  const search = useMemo(() => ({ record: makeWaveSearch(), target: SEARCH_BATCH, uniform: makeRng(1985).uniform }), [waves, K, reach]); // eslint-disable-line react-hooks/exhaustive-deps
  const searchDone = search.record.samples >= search.target;
  const record = show === 'max' ? search.record.max : search.record.min;
  // The window is drawn around the record once the search has settled, so it does not jump about while searching.
  const centre = searchDone && Number.isFinite(record.value) ? record.at : NaN;
  const windowGrid = useMemo(
    () => (Number.isFinite(centre) ? makePhaseGrid(centre - halfWidth, centre + halfWidth, WINDOW_POINTS) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [waves, centre, halfWidth],
  );

  const busy =
    !sieve.done ||
    !derivativesDone ||
    (waves !== null && (sieveGrid.count !== K || !searchDone || (windowGrid !== null && windowGrid.count !== K)));

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const left = () => performance.now() - start < budgetMs;
      if (!sieve.done) advanceMertensScan(sieve, 4);
      const list = derivatives.current;
      while (left() && list.length < MAX_ZEROS && list.length < found) list.push(zetaPrimeAtZero(zeros[list.length]));
      if (waves) {
        while (left() && sieveGrid.count !== K) stepPhaseGrid(sieveGrid, waves, K, 40);
        while (left() && windowGrid && windowGrid.count !== K) stepPhaseGrid(windowGrid, waves, K, 40);
        while (left() && search.record.samples < search.target) {
          searchWaveSum(search.record, waves, K, SEARCH_FROM, 10 ** reach, 8, search.uniform);
        }
      }
      setTick((t) => t + 1);
    },
    busy,
    { budgetMs: 10 },
  );

  // --- The sieve and the formula -------------------------------------------------------

  const sieveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, SIEVE_RANGE, [-1.25, 1.25], MARGIN);
      const ticks = [1, 2, 3, 4, 5, 6, 7].map((k) => k * Math.LN10);
      drawAxes(ctx, plot, ticks, [-1, -0.5, 0, 0.5, 1], {
        xLabel: 'x, on a logarithmic scale',
        fmtX: (v) => `10^${Math.round(v / Math.LN10)}`,
        fmtY: (v) => fixed(v, 1),
      });
      hline(ctx, plot, 1, INK.error);
      hline(ctx, plot, -1, INK.error);
      hline(ctx, plot, 0, INK.axis);
      const { min, max } = sieve.columns;
      ctx.save();
      ctx.strokeStyle = INK.prime;
      ctx.lineWidth = Math.max(1, plot.width / SIEVE_COLUMNS);
      for (let c = 0; c < SIEVE_COLUMNS; c++) {
        if (min[c] === Infinity) continue;
        const px = plot.x(SIEVE_RANGE[0] + ((c + 0.5) / SIEVE_COLUMNS) * (SIEVE_RANGE[1] - SIEVE_RANGE[0]));
        ctx.beginPath();
        ctx.moveTo(px, plot.y(min[c]) + 0.5);
        ctx.lineTo(px, plot.y(max[c]) - 0.5);
        ctx.stroke();
      }
      ctx.restore();
      if (waves && K > 0) {
        const pts: [number, number][] = [];
        for (let j = 0; j < sieveGrid.sum.length; j++) {
          const u = sieveGrid.from + j * sieveGrid.step;
          pts.push([u, sieveGrid.sum[j] + mertensSmallTerms(u)]);
        }
        drawCurve(ctx, plot, pts, INK.zero, 1.3);
      }
      label(ctx, 'Mertens’s bound: +√x', plot.left + plot.width - 4, plot.y(1) + 10, INK.error, 'right');
      label(ctx, '−√x', plot.left + plot.width - 4, plot.y(-1) - 10, INK.error, 'right');
      label(ctx, 'M(x) / √x', plot.left + 4, plot.top + 9, INK.dim);
    },
    [sieve.n, sieveGrid, sieveGrid.count, K, waves],
  );

  // --- The size of each wave ------------------------------------------------------------

  const shownBars = Math.min(BARS, Math.max(K, 1));
  const barsRef = useCanvas(
    (ctx, width, height) => {
      const top = waves ? waves.amplitudes[0] * 1.1 : 0.2;
      const plot = makePlot(width, height, [0.5, BARS + 0.5], [0, top], { ...MARGIN, right: 46 });
      drawAxes(ctx, plot, [1, 50, 100, 150, 200], niceTicks(0, top, 3), {
        xLabel: 'zero number',
        fmtY: (v) => fixed(v, 2),
      });
      if (!waves) return;
      const barWidth = Math.max(1, plot.width / BARS - 1);
      for (let k = 0; k < BARS; k++) {
        ctx.fillStyle = k < shownBars ? INK.zero : INK.muted;
        const y = plot.y(waves.amplitudes[k]);
        ctx.fillRect(plot.x(k + 1) - barWidth / 2, y, barWidth, plot.top + plot.height - y);
      }
      // The running total, on its own scale at the right.
      const totalTop = Math.max(1.3, totals[BARS] * 1.08);
      const totalY = (v: number) => plot.top + plot.height * (1 - v / totalTop);
      ctx.save();
      ctx.strokeStyle = INK.computed;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k <= BARS; k++) {
        const px = plot.x(k + 0.5);
        if (k === 0) ctx.moveTo(px, totalY(0));
        else ctx.lineTo(px, totalY(totals[k]));
      }
      ctx.stroke();
      ctx.strokeStyle = INK.error;
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, totalY(1));
      ctx.lineTo(plot.left + plot.width, totalY(1));
      ctx.stroke();
      ctx.restore();
      for (const v of [0.5, 1]) label(ctx, fixed(v, 1), plot.left + plot.width + 6, totalY(v), INK.computed);
      label(ctx, 'running total reaches 1', plot.left + plot.width - 4, totalY(1) - 9, INK.error, 'right');
      label(ctx, 'size of each wave, 2/|ρ ζ′(ρ)|', plot.left + 30, plot.top + 9, INK.zero);
    },
    [waves, totals, shownBars],
  );

  // --- A window on the search -----------------------------------------------------------

  const windowRef = useCanvas(
    (ctx, width, height) => {
      // Distances from the record, so that the axis stays readable when u is in the hundreds of thousands.
      const plot = makePlot(width, height, [-halfWidth, halfWidth], [-1.25, 1.25], MARGIN);
      const decimals = halfWidth >= 5 ? 0 : halfWidth >= 0.5 ? 1 : 2;
      drawAxes(ctx, plot, niceTicks(-halfWidth, halfWidth, width < 500 ? 3 : 5), [-1, -0.5, 0, 0.5, 1], {
        xLabel: 'distance in u = ln x from the record',
        fmtX: (v) => (v > 0 ? '+' : '') + fixed(v, decimals),
        fmtY: (v) => fixed(v, 1),
      });
      hline(ctx, plot, 1, INK.error);
      hline(ctx, plot, -1, INK.error);
      hline(ctx, plot, 0, INK.axis);
      if (!windowGrid || !waves) {
        label(ctx, 'searching…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
        return;
      }
      const pts: [number, number][] = [];
      for (let j = 0; j < windowGrid.sum.length; j++) pts.push([j * windowGrid.step - halfWidth, windowGrid.sum[j]]);
      drawCurve(ctx, plot, pts, INK.zero, 1.4);
      const px = plot.x(0);
      const py = plot.y(record.value);
      ctx.strokeStyle = INK.computed;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, fixed(record.value, 3), px + 10, py + (show === 'max' ? -8 : 8), INK.computed);
      label(ctx, 'Mertens’s bound', plot.left + plot.width - 4, plot.y(1) + 10, INK.error, 'right');
    },
    [windowGrid, windowGrid?.count, centre, halfWidth, record.value, show, waves],
  );

  const { max, min } = search.record;
  const best = Math.max(max.value, -min.value);

  return (
    <DemoFrame>
      <PanelTitle>Every x up to ten million</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sieveRef}
          className="h-[230px] w-full"
          role="img"
          aria-label="The Mertens function divided by the square root of x, for x up to ten million, staying well inside the band from minus one to one, with the sum over zeros drawn through it."
        />
      </div>
      <PanelTitle>Why it can fail: the waves, and how much they add up to</PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={barsRef}
          className="h-[180px] w-full"
          role="img"
          aria-label={`A bar for each of the first ${BARS} zeros showing the size of its wave, falling off slowly, with their running total, which passes one after ${wavesToPassOne} waves.`}
        />
      </div>
      <PanelTitle>
        The search: the same sum of waves, far beyond any sieve
      </PanelTitle>
      <div style={{ background: INK.background }}>
        <canvas
          ref={windowRef}
          className="h-[230px] w-full"
          role="img"
          aria-label={`The sum of the first ${K} waves near the ${show === 'max' ? 'largest' : 'smallest'} value the search has found, ${fixed(record.value, 3)}, with Mertens’s bound at plus and minus one.`}
        />
      </div>
      <DemoControls>
        {!derivativesDone && (
          <Progress fraction={derivatives.current.length / MAX_ZEROS} name="Differentiating zeta at each zero">
            ζ′(ρ) at {grouped(derivatives.current.length)} of {grouped(MAX_ZEROS)} zeros
          </Progress>
        )}
        <LabeledSlider
          label={`Zeros in the sum (cap ${grouped(MAX_ZEROS)})`}
          value={logCount}
          displayValue={waves ? `K = ${grouped(K)}` : 'computing'}
          min={1}
          max={Math.log10(MAX_ZEROS)}
          step={0.005}
          onValueChange={setLogCount}
          disabled={!waves}
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Search for x up to</span>
          <OptionGroup aria-label="How far to search" value={reach} onValueChange={setReach} options={REACH} />
          <ActionButton
            primary
            disabled={!searchDone || !waves}
            onClick={() => {
              search.target += SEARCH_BATCH;
              setTick((t) => t + 1);
            }}
          >
            Search {grouped(SEARCH_BATCH)} more places
          </ActionButton>
          {waves && !searchDone && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              searching: {grouped(search.record.samples)} of {grouped(search.target)}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup
            aria-label="Which record to show"
            value={show}
            onValueChange={setShow}
            options={[
              { value: 'max', label: 'Show the largest value found' },
              { value: 'min', label: 'Show the smallest' },
            ]}
          />
          <OptionGroup
            aria-label="Width of the window"
            value={halfWidth}
            onValueChange={setHalfWidth}
            options={[
              { value: 0.05, label: 'Window 0.1 wide' },
              { value: 0.5, label: '1 wide' },
              { value: 5, label: '10 wide' },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={Number.isFinite(max.value) ? fixed(max.value, 3) : '…'}
            label={Number.isFinite(max.value) ? `largest value found, at x ≈ ${powerOfTen(max.at, 1)}` : 'largest value found'}
            alarming={max.value > 1}
          />
          <DemoStat
            value={Number.isFinite(min.value) ? fixed(min.value, 3) : '…'}
            label={Number.isFinite(min.value) ? `smallest value found, at x ≈ ${powerOfTen(min.at, 1)}` : 'smallest value found'}
            alarming={min.value < -1}
          />
          <DemoStat
            value={sieve.n >= MERTENS_RECORD_FROM ? `${fixed(sieve.lowest.value, 3)} to ${fixed(sieve.highest.value, 3)}` : '…'}
            label={`range of the sieved M(x)/√x for x from ${grouped(MERTENS_RECORD_FROM)} to ${grouped(sieve.n)}`}
            tone="amber"
          />
          <DemoStat
            value={waves ? fixed(totals[K], 3) : '…'}
            label={`total size of the first ${grouped(K)} waves; the total passes 1 after ${wavesToPassOne}`}
          />
        </div>
        <DemoCallout>
          {!waves
            ? 'Computing ζ′ at the first 2,000 zeros…'
            : search.record.samples === 0
              ? 'Starting the search…'
              : best > 1
              ? `The sum of ${grouped(K)} waves passes ${fixed(best, 3)} in size at a place this search found. Treat it with suspicion: the zeros left out can move the sum by more than the excess, and a double-precision phase at so large an x is not a proof. Odlyzko and te Riele’s disproof bounded all of that rigorously.`
              : `After ${grouped(search.record.samples)} places up to x = ${REACH.find((r) => r.value === reach)?.label}, the sum of ${grouped(K)} waves has not come closer to Mertens’s bound than ${fixed(best, 3)}. Lined up perfectly these waves would reach ${fixed(totals[K], 2)}, so the bound can fail; the waves just almost never line up. Odlyzko and te Riele did not search at random. They computed 2,000 zeros to 100 decimal places and used lattice basis reduction to find a u at which the 70 largest waves nearly all peak together, and proved the rest could not undo it: limsup M(x)/√x > ${ODLYZKO_TE_RIELE.limsup} and liminf < ${fixed(ODLYZKO_TE_RIELE.liminf, 3)}. Hurst’s values of 2018 are ${HURST.limsup} and ${fixed(HURST.liminf, 6)}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prime}>M(x)/√x from a sieve</Key>
          <Key colour={INK.zero}>the sum of waves from zeros found here</Key>
          <Key colour={INK.error}>the bound under test, ±√x</Key>
          <Key colour={INK.computed}>running total of the wave sizes; the record found</Key>
        </Legend>
        <MilestoneList title="From Stieltjes’s claim to the smallest known bound" items={MERTENS_MILESTONES} />
        <DemoNote>
          If every zero is simple (the hypothesis itself is a theorem since November 2026), M(x)/√x = 2 ∑ Re[e<sup>iγu</sup>/(ρ ζ′(ρ))] − 2/√x plus a
          smaller term from the trivial zeros, with u = ln x and the sum taken over zeros ρ = ½ + iγ in a suitable
          order. The browser finds each γ, differentiates ζ there (Euler–Maclaurin summation, differentiated term by
          term) and adds the first K waves. Nothing about the primes goes into the fuchsia curve in the top chart; the
          amber band is a separate sieve of the Möbius function. The search tries random values of u from{' '}
          {SEARCH_FROM} upwards and climbs to the nearest peak or trough. Beyond x = e<sup>1,000,000</sup> the phases
          γu could no longer be trusted in double precision, which is why the search stops there. No x with |M(x)|
          &gt; √x has ever been exhibited by anyone.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
