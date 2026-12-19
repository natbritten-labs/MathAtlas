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
import { extendZeroSearch, zeroCountSmooth, zeroSearchState } from '@/lib/rh/zeta';
import {
  S_HISTOGRAM,
  accumulateS,
  countUpTo,
  emptySStatistics,
  sDirect,
  sExtremes,
  sFromZeros,
  sMoments,
  selbergDeviation,
  type SStatistics,
} from '@/lib/rh/zero-counting';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, PanelHeading, grouped } from './shared';

/**
 * The staircase N(T) of zeros found by the browser against the smooth count
 * θ(T)/π + 1; their difference S(T), computed a second time from ζ alone; and
 * how the values of S are spread.
 */

const H_MAX = 3000;
/** Height searched for zeros per slice of work. */
const BLOCK = 8;
/** Statistics of S start here, clear of its starting value S(0) = −1, and are sampled at this step. */
const STATS_FROM = 10;
const STATS_STEP = 0.05;
/** Values of S computed directly from ζ across the window. */
const DIRECT_POINTS = 90;
const MARGIN = { left: 46, right: 12, top: 22, bottom: 36 };

const WIDTHS = [
  { value: 60, label: '60' },
  { value: 150, label: '150' },
  { value: 400, label: '400' },
];

interface Direct {
  key: string;
  t: number[];
  s: number[];
  next: number;
}

function newDirect(start: number, width: number): Direct {
  const t: number[] = [];
  for (let j = 0; j < DIRECT_POINTS; j++) t.push(start + ((j + 0.5) * width) / DIRECT_POINTS);
  return { key: `${start}:${width}`, t, s: [], next: 0 };
}

export function TheZeroCountingFormula() {
  const [start, setStart] = useState(0);
  const [width, setWidth] = useState(60);
  const [fraction, setFraction] = useState(0.62);
  const [running, setRunning] = useState(true);
  /** The height up to which zeros have been found and tallied (0 until the first slice has run). */
  const [reached, setReached] = useState(0);
  /** Counts slices of work on the direct values of S, so that the chart redraws after each. */
  const [directSlices, setDirectSlices] = useState(0);
  const stats = useRef<SStatistics | null>(null);
  if (!stats.current) {
    stats.current = emptySStatistics();
    stats.current.reached = STATS_FROM;
  }
  const direct = useRef<Direct | null>(null);
  if (!direct.current || direct.current.key !== `${start}:${width}`) direct.current = newDirect(start, width);

  const finished = reached >= H_MAX;

  useChunkedLoop(
    (budgetMs) => {
      const t0 = performance.now();
      const tally = stats.current!;
      while (performance.now() - t0 < budgetMs) {
        const search = zeroSearchState();
        const have = Math.min(H_MAX, search.reached);
        if (tally.reached < have) {
          accumulateS(tally, search.zeros, tally.reached, Math.min(have, tally.reached + 40), STATS_STEP);
        } else if (search.reached < H_MAX) {
          extendZeroSearch(BLOCK);
        } else {
          break;
        }
      }
      const now = Math.min(H_MAX, zeroSearchState().reached, tally.reached);
      setReached(now);
      if (now >= H_MAX) return false;
    },
    running && !finished,
    { budgetMs: 9, onDone: () => setRunning(false) },
  );

  const directPending = direct.current.next < DIRECT_POINTS;
  useChunkedLoop(
    (budgetMs) => {
      const d = direct.current!;
      const t0 = performance.now();
      while (d.next < DIRECT_POINTS && performance.now() - t0 < budgetMs) {
        d.s.push(sDirect(d.t[d.next]));
        d.next++;
      }
      setDirectSlices((n) => n + 1);
      if (d.next >= DIRECT_POINTS) return false;
    },
    directPending,
    { budgetMs: 6 },
  );

  const end = start + width;
  const T = Math.max(0.5, start + fraction * width);
  const cursorKnown = T <= reached;

  /** Everything read off at the cursor. Zeros come from the search so far, never from a fresh one. */
  const reading = useMemo(() => {
    const zeros = zeroSearchState().zeros;
    const smooth = zeroCountSmooth(T);
    return {
      smooth,
      count: countUpTo(zeros, T),
      fromCount: sFromZeros(T, zeros),
      direct: sDirect(T),
    };
    // `reached` is listed because the list of zeros grows with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [T, reached]);

  const summary = useMemo(() => {
    const zeros = zeroSearchState().zeros;
    const upTo = countUpTo(zeros, reached);
    const extremes = sExtremes(zeros.slice(0, upTo));
    return { zeros: upTo, extremes, moments: sMoments(stats.current!), samples: stats.current!.samples };
  }, [reached]);

  const largest =
    summary.extremes.max >= -summary.extremes.min
      ? { value: summary.extremes.max, at: summary.extremes.maxAt }
      : { value: summary.extremes.min, at: summary.extremes.minAt };
  const predicted = reached > STATS_FROM ? selbergDeviation(reached) : NaN;

  const moveWindow = (value: number, w = width) => setStart(Math.max(0, Math.min(H_MAX - w, Math.round(value))));

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.pointerType !== 'mouse' && e.buttons === 0) return;
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [start, end], [0, 1], MARGIN);
    const value = plot.xInv(pointerPos(e)[0]);
    setFraction(Math.max(0, Math.min(1, (value - start) / width)));
  };

  // --- N(T): the staircase against the smooth count ------------------------------------------

  const stairRef = useCanvas(
    (ctx, w, h) => {
      const zeros = zeroSearchState().zeros;
      const lo = Math.max(0, Math.floor(zeroCountSmooth(Math.max(start, 0.01)) - 2));
      const hi = Math.ceil(zeroCountSmooth(end) + 2);
      const plot = makePlot(w, h, [start, end], [lo, hi], MARGIN);
      drawAxes(ctx, plot, niceTicks(start, end, 5), niceTicks(lo, hi, 5).filter(Number.isInteger), {
        xLabel: 'height T',
        fmtX: (v) => grouped(v),
        fmtY: (v) => grouped(v),
      });
      const known = Math.min(end, reached);
      if (known < end) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        const x0 = plot.x(Math.max(start, known));
        ctx.fillRect(x0, plot.top, plot.left + plot.width - x0, plot.height);
        label(ctx, 'not searched yet', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
      }
      const smooth: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const t = start + (width * i) / 200;
        smooth.push([t, zeroCountSmooth(Math.max(t, 0.01))]);
      }
      drawCurve(ctx, plot, smooth, INK.smooth, 2);
      if (known > start) {
        const stairs: [number, number][] = [];
        let n = countUpTo(zeros, start);
        stairs.push([start, n]);
        while (n < zeros.length && zeros[n] <= known) {
          stairs.push([zeros[n], n], [zeros[n], n + 1]);
          n++;
        }
        stairs.push([known, n]);
        drawCurve(ctx, plot, stairs, INK.zero, 2);
      }
      drawCurve(ctx, plot, [[T, lo], [T, hi]], INK.text, 1, [4, 3]);
      disc(ctx, plot.x(T), plot.y(reading.smooth), 4, INK.smooth);
      if (cursorKnown) disc(ctx, plot.x(T), plot.y(reading.count), 4, INK.zero);
      label(ctx, 'N(T): zeros found up to height T', plot.left + 4, 10, INK.zero);
      label(ctx, 'θ(T)/π + 1', plot.left + plot.width - 4, plot.top + plot.height - 30, INK.smooth, 'right');
    },
    [start, width, reached, T, reading, cursorKnown],
  );

  // --- S(T) two ways ----------------------------------------------------------------------------

  const sRef = useCanvas(
    (ctx, w, h) => {
      const zeros = zeroSearchState().zeros;
      const plot = makePlot(w, h, [start, end], [-1.6, 1.6], MARGIN);
      drawAxes(ctx, plot, niceTicks(start, end, 5), [-1.5, -1, -0.5, 0, 0.5, 1, 1.5], {
        xLabel: 'height T',
        fmtX: (v) => grouped(v),
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[start, 0], [end, 0]], INK.axis, 1.2);
      const known = Math.min(end, reached);
      if (known > start) {
        const saw: [number, number][] = [];
        let n = countUpTo(zeros, start);
        const lowest = Math.max(start, 0.01);
        saw.push([lowest, n - zeroCountSmooth(lowest)]);
        while (n < zeros.length && zeros[n] <= known) {
          const smooth = zeroCountSmooth(zeros[n]);
          saw.push([zeros[n], n - smooth], [zeros[n], n + 1 - smooth]);
          n++;
        }
        saw.push([known, n - zeroCountSmooth(known)]);
        drawCurve(ctx, plot, saw, INK.zero, 1.8);
      }
      const d = direct.current!;
      for (let j = 0; j < d.s.length; j++) {
        if (Number.isFinite(d.s[j])) disc(ctx, plot.x(d.t[j]), plot.y(d.s[j]), 2.6, INK.computed);
      }
      drawCurve(ctx, plot, [[T, -1.6], [T, 1.6]], INK.text, 1, [4, 3]);
      if (Number.isFinite(reading.direct)) disc(ctx, plot.x(T), plot.y(reading.direct), 4.5, INK.computed);
      label(ctx, 'S(T) = N(T) − θ(T)/π − 1', plot.left + 4, 10, INK.zero);
      label(ctx, '(1/π) arg ζ(½ + iT), from ζ alone', plot.left + plot.width - 4, 10, INK.computed, 'right');
    },
    [start, width, reached, T, reading, directSlices],
  );

  // --- How the values of S are spread -----------------------------------------------------------

  const histRef = useCanvas(
    (ctx, w, h) => {
      const tally = stats.current!;
      const { lo, hi, bins } = S_HISTOGRAM;
      const tallest = Math.max(10, ...tally.bins);
      const plot = makePlot(w, h, [lo, hi], [0, tallest * 1.15], MARGIN);
      drawAxes(ctx, plot, [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2], niceTicks(0, tallest * 1.15, 4), {
        xLabel: 'value of S',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => grouped(v),
      });
      const binWidth = (hi - lo) / bins;
      ctx.fillStyle = INK.zeroSoft;
      ctx.strokeStyle = INK.zero;
      ctx.lineWidth = 1;
      for (let b = 0; b < bins; b++) {
        if (!tally.bins[b]) continue;
        const x = plot.x(lo + b * binWidth);
        const y = plot.y(tally.bins[b]);
        const wide = plot.x(lo + (b + 1) * binWidth) - x - 1;
        ctx.fillRect(x + 0.5, y, wide, plot.top + plot.height - y);
        ctx.strokeRect(x + 0.5, y, wide, plot.top + plot.height - y);
      }
      const bell = (deviation: number, colour: string, dash: number[]) => {
        if (!(deviation > 0) || !tally.samples) return;
        const pts: [number, number][] = [];
        for (let i = 0; i <= 160; i++) {
          const x = lo + ((hi - lo) * i) / 160;
          const density = Math.exp(-(x * x) / (2 * deviation * deviation)) / (deviation * Math.sqrt(2 * Math.PI));
          pts.push([x, density * tally.samples * binWidth]);
        }
        drawCurve(ctx, plot, pts, colour, 2, dash);
      };
      bell(summary.moments.deviation, INK.computed, []);
      bell(predicted, INK.smooth, [6, 4]);
      label(ctx, `S sampled every ${STATS_STEP} in T, from ${STATS_FROM} to ${grouped(reached)}`, plot.left + 4, 10, INK.dim);
    },
    [reached, summary, predicted],
  );

  const gap = reading.fromCount - reading.direct;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={stairRef}
          className="h-[270px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
          role="img"
          aria-label={`The staircase of zeros found between heights ${start} and ${end} against the smooth count. At height ${fixed(T, 2)} the smooth count is ${fixed(reading.smooth, 3)}.`}
          onPointerDown={pick}
          onPointerMove={pick}
        />
        <canvas
          ref={sRef}
          className="h-[230px] w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
          role="img"
          aria-label={`S of T between heights ${start} and ${end}: a sawtooth from the count of zeros, with dots computed directly from the argument of zeta lying on it.`}
          onPointerDown={pick}
          onPointerMove={pick}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={finished}>
            {finished ? 'Search complete' : running ? 'Pause the search' : 'Find more zeros'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              const from = Math.max(0, Math.min(H_MAX - width, Math.round(largest.at - width / 2)));
              setStart(from);
              // Just above the zero for the greatest value, just below it for the least.
              setFraction(Math.max(0, Math.min(1, (largest.at + (largest.value > 0 ? 0.01 : -0.01) - from) / width)));
            }}
            disabled={summary.zeros === 0}
          >
            Go to the largest |S| so far
          </ActionButton>
          <ActionButton
            onClick={() => {
              moveWindow(0);
              setFraction(0.62);
            }}
          >
            Back to the start
          </ActionButton>
          <span className="ml-1 text-xs text-muted-foreground">Window width in T:</span>
          <OptionGroup
            options={WIDTHS}
            value={width}
            onValueChange={(value) => {
              setWidth(value);
              moveWindow(start, value);
            }}
            aria-label="Width of the window in T"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Window starts at height"
            value={start}
            displayValue={`T = ${grouped(start)} to ${grouped(end)}`}
            min={0}
            max={H_MAX - width}
            step={1}
            onValueChange={(value) => moveWindow(value)}
          />
          <LabeledSlider
            label="Read off at height T (or point at either chart)"
            value={fraction}
            displayValue={fixed(T, 2)}
            min={0}
            max={1}
            step={0.002}
            onValueChange={setFraction}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={cursorKnown ? grouped(reading.count) : '—'} label={`N(T): zeros found up to T = ${fixed(T, 2)}`} />
          <DemoStat value={fixed(reading.smooth, 3)} label="smooth count θ(T)/π + 1" tone="blue" />
          <DemoStat value={cursorKnown ? fixed(reading.fromCount, 4) : '—'} label="S(T) from the count: N(T) minus the smooth count" />
          <DemoStat value={fixed(reading.direct, 4)} label="S(T) from ζ alone: (1/π) arg ζ(½ + iT)" tone="emerald" />
        </div>
        <DemoCallout tone={!cursorKnown || Math.abs(gap) < 1e-6 ? 'emerald' : 'rose'}>
          {!cursorKnown ? (
            <>
              The search for zeros has not reached T = {fixed(T, 2)} yet, but the green value needs no zeros: it
              follows the argument of ζ along a path from 2 to ½ + iT. Add the smooth count and it says there are{' '}
              {grouped(Math.round(reading.smooth + reading.direct))} zeros up to this height, before any has been found.
            </>
          ) : Math.abs(gap) < 1e-6 ? (
            <>
              At T = {fixed(T, 2)} the two values of S differ by less than 10<sup>−6</sup>. One came from counting{' '}
              {grouped(reading.count)} sign changes on the critical line. The other never looked at the line below
              height T: it counts every zero in the strip. They agree, so up to this height no zero is anywhere else.
            </>
          ) : (
            <>
              The two values of S differ by {fixed(gap, 3)} at T = {fixed(T, 2)}. Either the cursor sits on a zero,
              where S jumps, or the search has stepped over a pair of close zeros.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="Spread" title="How large does S get?">
        Every value of S from height {STATS_FROM} up to {grouped(reached)}, sorted into bins, with the bell curve of the
        measured spread and the one Selberg’s theorem predicts for very large heights.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={histRef}
          className="h-[230px] w-full"
          role="img"
          aria-label={`Histogram of ${summary.samples} values of S up to height ${reached}: mean ${fixed(summary.moments.mean, 3)}, standard deviation ${fixed(summary.moments.deviation, 3)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={grouped(summary.zeros)} label={`zeros found up to T = ${grouped(reached)}`} />
          <DemoStat value={fixed(summary.moments.mean, 4)} label={`mean of S over ${grouped(summary.samples)} samples`} tone="emerald" />
          <DemoStat value={fixed(summary.moments.deviation, 3)} label="standard deviation of S, measured" tone="emerald" />
          <DemoStat value={fixed(predicted, 3)} label="√(ln ln T / 2π²): Selberg’s limit law at this height" tone="blue" />
          <DemoStat value={summary.zeros ? fixed(largest.value, 3) : '—'} label={summary.zeros ? `largest |S| so far, at the zero near T = ${fixed(largest.at, 2)}` : 'largest |S| so far'} tone="rose" />
        </div>
        <Legend>
          <Key colour={INK.zero}>from the zeros found: N(T), and S(T) by subtraction</Key>
          <Key colour={INK.smooth}>smooth count θ(T)/π + 1</Key>
          <Key colour={INK.computed}>S(T) from arg ζ; bell curve with the measured spread</Key>
          <Key colour={INK.smooth} dashed>bell curve Selberg’s theorem gives in the limit</Key>
        </Legend>
        <DemoNote>
          The zeros are found by your browser from sign changes of Z(t), a stretch of height {BLOCK} at a time, up to
          the cap T = {grouped(H_MAX)}. Between zeros S falls steadily, at the rate (1/2π) ln(T/2π), and at each
          zero it jumps up by 1. The green dots are {DIRECT_POINTS} values of the argument of ζ(½ + iT), each
          followed continuously along the path from 2 to 2 + iT to ½ + iT with no knowledge of the zeros. The measured
          spread is wider than Selberg’s formula at these heights: the theorem describes the limit, and the terms it
          leaves out fade only as fast as ln ln T grows. S begins at −1 for T just above 0, so the tally starts at{' '}
          {STATS_FROM}. All of it is double-precision arithmetic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
