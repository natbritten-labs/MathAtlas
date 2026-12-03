'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  NORMALISED_PI_RANGE,
  NORMALISED_PSI_RANGE,
  advanceErrorScan,
  advanceRandomScan,
  columnOf,
  columnStart,
  makeErrorScan,
  makeRandomScan,
  type Envelope,
  type ErrorScan,
  type LogColumns,
  type RandomScan,
} from '@/lib/rh/prime-counting';
import type { Plot } from '@/components/Complexity/shared/canvas';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { EXTRA, Key, Progress, SIEVE_LIMIT, grouped, powerOfTen, signed, usePrimeTable } from './shared';

/**
 * The error in the smooth law, π(x) − li(x), for every x from 100 to ten
 * million: raw, divided by √x/ln x, and in Chebyshev's form (ψ(x) − x)/√x.
 * Beside it, the largest miss so far on logarithmic axes, against a random
 * model of the primes and a fair coin: all three grow like a square root.
 */

const COLUMNS: LogColumns = { from: 100, to: SIEVE_LIMIT, count: 600 };
const DECADES = [2, 3, 4, 5, 6, 7];

/** The growth exponent of x/ln² x between 10³ and 10⁷, read off the same two points as the measured ones. */
const GAP_EXPONENT = Math.log10(1e7 / Math.log(1e7) ** 2 / (1e3 / Math.log(1e3) ** 2)) / 4;

type Mode = 'raw' | 'normalised' | 'psi';

const MODES: { value: Mode; label: string }[] = [
  { value: 'raw', label: 'π(x) − li(x)' },
  { value: 'normalised', label: '÷ (√x/ln x)' },
  { value: 'psi', label: '(ψ(x) − x)/√x' },
];

/** Position of x on the chart's axis, in columns. */
const axisOf = (x: number) => (COLUMNS.count * Math.log(x / COLUMNS.from)) / Math.log(COLUMNS.to / COLUMNS.from);

function envelopeOf(scan: ErrorScan | RandomScan, mode: Mode): Envelope {
  return mode === 'raw' ? scan.raw : mode === 'normalised' ? scan.normalised : scan.psiNormalised;
}

/** Columns that are completely scanned. */
function columnsDone(scan: ErrorScan | RandomScan | null): number {
  if (!scan) return 0;
  return scan.done ? COLUMNS.count : columnOf(COLUMNS, Math.max(COLUMNS.from, scan.n));
}

function extremes(envelope: Envelope, done: number): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (let c = 0; c < done; c++) {
    if (envelope.min[c] < lo) lo = envelope.min[c];
    if (envelope.max[c] > hi) hi = envelope.max[c];
  }
  return [lo, hi];
}

function drawBand(ctx: CanvasRenderingContext2D, plot: Plot, envelope: Envelope, done: number, fill: string, stroke: string) {
  if (done < 1) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.beginPath();
  for (let c = 0; c < done; c++) {
    const px = plot.x(c + 0.5);
    if (c === 0) ctx.moveTo(px, plot.y(envelope.max[c]));
    else ctx.lineTo(px, plot.y(envelope.max[c]));
  }
  for (let c = done - 1; c >= 0; c--) ctx.lineTo(plot.x(c + 0.5), plot.y(envelope.min[c]));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The exponent e in "largest miss ∝ xᵉ" between 10³ and 10⁷, from two points. */
function growthExponent(runningMax: Float64Array): number {
  const early = runningMax[columnOf(COLUMNS, 1000)];
  const late = runningMax[COLUMNS.count - 1];
  return early > 0 && late > 0 ? Math.log10(late / early) / 4 : NaN;
}

export function TheSizeOfTheError() {
  const { table } = usePrimeTable();
  const [mode, setMode] = useState<Mode>('raw');
  const [showRoot, setShowRoot] = useState(true);
  const [showGap, setShowGap] = useState(true);
  const [showRandom, setShowRandom] = useState(false);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const errorRef = useRef<ErrorScan | null>(null);
  const randomRef = useRef<RandomScan | null>(null);

  useEffect(() => {
    if (!table) return;
    errorRef.current = makeErrorScan(table, COLUMNS);
    setRunning(true);
    return () => {
      errorRef.current = null;
    };
  }, [table]);

  useEffect(() => {
    randomRef.current = makeRandomScan(seed, COLUMNS);
    setRunning(true);
    return () => {
      randomRef.current = null;
    };
  }, [seed]);

  useChunkedLoop(
    (budgetMs) => {
      const error = errorRef.current;
      const random = randomRef.current;
      let more = !error || !random;
      if (error && advanceErrorScan(error, budgetMs / 2)) more = true;
      if (random && advanceRandomScan(random, budgetMs / 2)) more = true;
      setTick((t) => t + 1);
      if (!more) return false;
    },
    running,
    { budgetMs: 10, onDone: () => setRunning(false) },
  );

  const error = errorRef.current;
  const random = randomRef.current;
  const errorDone = columnsDone(error);
  const randomDone = columnsDone(random);

  const mainRef = useCanvas(
    (ctx, w, h) => {
      // Vertical range: the primes' own error, widened for the random sample when it is shown.
      let yLow: number;
      let yHigh: number;
      if (mode === 'raw') {
        const [lo] = error ? extremes(error.raw, errorDone) : [-10];
        yLow = Math.min(-10, Number.isFinite(lo) ? lo : -10);
        yHigh = -0.3 * yLow;
        yLow *= 1.12;
      } else {
        [yLow, yHigh] = mode === 'normalised' ? NORMALISED_PI_RANGE : NORMALISED_PSI_RANGE;
      }
      if (showRandom && random && randomDone > 0) {
        const [lo, hi] = extremes(envelopeOf(random, mode), randomDone);
        yLow = Math.min(yLow, lo * 1.1);
        yHigh = Math.max(yHigh, hi * 1.1);
      }
      const plot = makePlot(w, h, [0, COLUMNS.count], [yLow, yHigh], { left: 52, right: 14, top: 18, bottom: 38 });
      drawAxes(
        ctx,
        plot,
        DECADES.map((k) => axisOf(10 ** k)),
        niceTicks(yLow, yHigh, 5),
        {
          xLabel: 'x (logarithmic)',
          fmtX: (c) => powerOfTen(Math.round(2 + (5 * c) / COLUMNS.count)),
          fmtY: (v) => (mode === 'raw' ? grouped(v) : fixed(v, Math.abs(yHigh - yLow) > 8 ? 0 : 1)),
        },
      );
      const flat = (value: number, colour: string, dash: number[]) =>
        drawCurve(
          ctx,
          plot,
          [
            [0, value],
            [COLUMNS.count, value],
          ],
          colour,
          1.25,
          dash,
        );
      flat(0, INK.axis, []);

      // Guides: ±√x, and the gap x/ln² x between li(x) and x/ln x.
      const guide = (f: (x: number) => number, colour: string, text: string) => {
        const upper: [number, number][] = [];
        const lower: [number, number][] = [];
        let anchor: [number, number] | null = null;
        for (let i = 0; i <= 120; i++) {
          const c = (COLUMNS.count * i) / 120;
          const value = f(columnStart(COLUMNS, c));
          upper.push([c, value]);
          lower.push([c, -value]);
          if (-value > yLow) anchor = [c, -value];
        }
        drawCurve(ctx, plot, upper, colour, 1.5, [5, 4]);
        drawCurve(ctx, plot, lower, colour, 1.5, [5, 4]);
        if (anchor) {
          const px = Math.max(plot.left + 70, Math.min(plot.left + plot.width - 4, plot.x(anchor[0]) - 6));
          label(ctx, text, px, Math.min(plot.top + plot.height - 10, plot.y(anchor[1]) + 12), colour, 'right');
        }
        return anchor !== null;
      };
      const notes: { text: string; colour: string }[] = [];
      if (showGap && mode !== 'psi') {
        const seen = guide(
          (x) => (mode === 'raw' ? x / Math.log(x) ** 2 : Math.sqrt(x) / Math.log(x)),
          INK.proved,
          '±x/ln² x',
        );
        if (!seen) notes.push({ text: '±x/ln² x is off this chart', colour: INK.proved });
      }
      if (showRoot) {
        const seen = guide((x) => (mode === 'raw' ? Math.sqrt(x) : mode === 'normalised' ? Math.log(x) : 1), INK.open, '±√x');
        if (!seen) notes.push({ text: `±√x would be at ±ln x, from ±4.6 to ±16.1: off this chart`, colour: INK.open });
      }
      if (mode === 'normalised') {
        flat(-1, INK.smooth, [2, 4]);
        label(ctx, '−1: the squares of primes', plot.left + plot.width - 6, plot.y(-1) - 9, INK.smooth, 'right');
      }

      if (showRandom && random) drawBand(ctx, plot, envelopeOf(random, mode), randomDone, EXTRA.randomSoft, EXTRA.random);
      if (error) drawBand(ctx, plot, envelopeOf(error, mode), errorDone, INK.error, INK.error);

      if (error && mode !== 'raw' && errorDone > 0) {
        const record = mode === 'normalised' ? error.record : error.psiRecord;
        const px = plot.x(axisOf(record.at));
        const py = plot.y(record.value);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, `largest: ${signed(record.value, 2)} at x = ${grouped(record.at)}`, px + 9, py + (record.value < 0 ? 4 : -4), INK.text);
      }
      notes.forEach((note, i) => label(ctx, note.text, plot.left + 8, plot.top + 12 + 16 * i, note.colour));
      if (!error) label(ctx, 'sieving…', w / 2, h / 2, INK.dim, 'center');
    },
    [tick, mode, showRoot, showGap, showRandom, errorDone, randomDone],
  );

  const sideRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, COLUMNS.count], [0, 4.3], { left: 44, right: 14, top: 18, bottom: 38 });
      drawAxes(
        ctx,
        plot,
        DECADES.map((k) => axisOf(10 ** k)),
        [0, 1, 2, 3, 4],
        {
          xLabel: 'x, or the number of coin flips (logarithmic)',
          fmtX: (c) => powerOfTen(Math.round(2 + (5 * c) / COLUMNS.count)),
          fmtY: (v) => (v === 0 ? '1' : powerOfTen(v)),
        },
      );
      const curve = (f: (x: number) => number) => {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 60; i++) {
          const c = (COLUMNS.count * i) / 60;
          pts.push([c, Math.log10(f(columnStart(COLUMNS, c)))]);
        }
        return pts;
      };
      drawCurve(ctx, plot, curve((x) => x / Math.log(x) ** 2), INK.proved, 1.5, [5, 4]);
      drawCurve(ctx, plot, curve(Math.sqrt), INK.open, 1.5, [5, 4]);
      label(ctx, 'x/ln² x', plot.x(axisOf(2e6)) - 6, plot.y(Math.log10(2e6 / Math.log(2e6) ** 2)) - 10, INK.proved, 'right');
      label(ctx, '√x', plot.x(axisOf(300)) + 4, plot.y(Math.log10(Math.sqrt(300))) - 11, INK.open);
      const running = (values: Float64Array, done: number, colour: string, width: number) => {
        const pts: [number, number][] = [];
        for (let c = 0; c < done; c++) if (values[c] > 0) pts.push([c + 1, Math.log10(values[c])]);
        drawCurve(ctx, plot, pts, colour, width);
        const last = pts[pts.length - 1];
        if (last) disc(ctx, plot.x(last[0]), plot.y(last[1]), 3, colour);
      };
      if (random) {
        running(random.coinRunningMax, randomDone, EXTRA.coin, 1.25);
        running(random.runningMax, randomDone, EXTRA.random, 1.5);
      }
      if (error) running(error.runningMax, errorDone, INK.error, 2.25);
      label(ctx, 'largest miss so far (both axes logarithmic)', plot.left + 6, plot.top + 11, INK.text);
    },
    [tick, errorDone, randomDone],
  );

  const scanned = error ? error.n : 0;
  const here = error ? error.pi - error.stepper.value : NaN;
  const finished = !!error?.done && !!random?.done;
  const progress = ((error ? error.n : 0) + (random ? random.n : 0)) / (2 * SIEVE_LIMIT);

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[320px] w-full sm:h-[400px]"
          role="img"
          aria-label={
            mode === 'raw'
              ? `The error pi of x minus li of x for x from 100 to ${grouped(scanned)}: always negative, reaching ${grouped(here)}`
              : mode === 'normalised'
                ? 'The error divided by the square root of x over the natural log of x: it stays between about minus 2.8 and minus 0.6'
                : 'Chebyshev’s error psi of x minus x, divided by the square root of x: it wanders around zero and stays between minus 1 and 1'
          }
        />
        <canvas
          ref={sideRef}
          className="h-[280px] w-full sm:h-[400px]"
          role="img"
          aria-label="The largest miss so far on logarithmic axes for the primes, a random model of the primes and a fair coin, against the square root of x and against x over the square of its natural log"
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Which error to plot, and how it is scaled" />
          <ToggleButton pressed={showRoot} onPressedChange={setShowRoot}>
            ±√x guide
          </ToggleButton>
          <ToggleButton
            pressed={showGap && mode !== 'psi'}
            onPressedChange={setShowGap}
            disabled={mode === 'psi'}
            tone="teal"
            title="The gap between li(x) and x/ln x"
          >
            ±x/ln² x
          </ToggleButton>
          <ToggleButton pressed={showRandom} onPressedChange={setShowRandom} tone="violet">
            Random model
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setShowRandom(true);
            }}
          >
            New sample
          </ActionButton>
        </div>
        {!finished && (
          <div className="flex flex-wrap items-center gap-3">
            <Progress fraction={progress} name="Scan progress" />
            <span className="font-mono text-xs tabular-nums text-muted-foreground">scanned to x = {grouped(scanned)}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={error ? signed(error.record.value, 2) : '—'}
            label={`most extreme (π(x) − li(x))·ln x/√x from 100 to ${grouped(scanned)}, at x = ${error ? grouped(error.record.at) : '—'}`}
            tone="rose"
          />
          <DemoStat value={signed(here, 1)} label={`π(x) − li(x) at x = ${grouped(scanned)}`} tone="rose" />
          <DemoStat
            value={error && error.highest.value < 0 ? 'never' : 'yes'}
            label={`has π(x) reached li(x) in this range? Closest: ${error ? signed(error.highest.value, 2) : '—'} at x = ${error ? grouped(error.highest.at) : '—'}`}
            tone="amber"
          />
          <DemoStat
            value={random ? signed(random.record.value, 2) : '—'}
            label={`most extreme for random sample ${seed}, same scaling, at x = ${random ? grouped(random.record.at) : '—'}`}
            tone="violet"
          />
          <DemoStat
            value={finished && error ? `x^${fixed(growthExponent(error.runningMax), 2)}` : '…'}
            label="how the primes’ largest miss grew from 10³ to 10⁷"
            tone="rose"
          />
          <DemoStat
            value={finished && random ? `x^${fixed(growthExponent(random.runningMax), 2)}` : '…'}
            label="the random model’s largest miss"
            tone="violet"
          />
          <DemoStat
            value={finished && random ? `x^${fixed(growthExponent(random.coinRunningMax), 2)}` : '…'}
            label="a fair coin’s largest miss (heads minus half the flips)"
          />
          <DemoStat value={`x^${fixed(GAP_EXPONENT, 2)}`} label="x/ln² x over the same stretch" tone="teal" />
        </div>

        <DemoCallout tone="rose">
          {mode === 'raw' &&
            'Raw, the error wanders and grows. Up to ten million li(x) is always too big, and by the end it overshoots by more than three hundred. But the count there is 664,579: the miss is in the fourth digit.'}
          {mode === 'normalised' &&
            'Divided by √x/ln x, the error stops growing. Over five powers of ten it stays in a band between about −2.8 and −0.6, hovering a little below −1.'}
          {mode === 'psi' &&
            'Chebyshev’s weighing removes the bias. (ψ(x) − x)/√x wanders on both sides of zero and, in this range, never leaves the band from −1 to 1.'}
          {showRandom &&
            ' The violet band is a random model: its miss is a square root too, though several times larger here. In this range the primes are more orderly than chance.'}
        </DemoCallout>

        <DemoCallout>
          Is the error always this small: for every x, however large, no more than a fixed multiple of √x·ln x? That
          question <em>is</em> the Riemann hypothesis, in the form made precise in{' '}
          <Link href="/riemann-hypothesis/what-the-hypothesis-says" className="text-primary underline underline-offset-2">
            What the Hypothesis Says
          </Link>
          . It was open from 1859 until it was proved in November 2026, so the answer is yes. Nothing on this chart was ever evidence about large x: ten million is tiny, and π(x) does
          eventually overtake li(x), far beyond any range a computer has listed (See also:{' '}
          <Link href="/riemann-hypothesis/evidence-and-its-limits" className="text-primary underline underline-offset-2">
            When Evidence Misleads
          </Link>
          ).
        </DemoCallout>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Key colour={INK.error}>the primes’ error</Key>
          <Key colour={EXTRA.random}>Cramér’s random model</Key>
          <Key colour={EXTRA.coin}>a fair coin</Key>
          <Key colour={INK.open} dashed>
            √x
          </Key>
          <Key colour={INK.proved} dashed>
            x/ln² x
          </Key>
        </div>
        <DemoNote>
          Rose is the error, scanned at every whole number from 100 to ten million (the cap); each of the 600 columns
          of the chart shows the full range the error covers there, so no spike is lost. The −1 in the second view
          comes from the squares of primes: li(x) is the smooth count for the primes together with half of the prime
          squares, a third of the cubes and so on, and there are about 2√x/ln x prime squares up to x. Dashed slate is
          √x. Dashed teal is x/ln² x, the size of the gap between li(x) and x/ln x, which the prime number theorem in
          its simplest form, π(x) ~ x/ln x, cannot see below. In the random model (violet) 2 is called prime and each
          larger n is called prime with probability 1/ln n, independently, from a seeded generator; its typical miss is
          √(x/ln x). The pale line is a fair coin: heads minus half the number of flips. The growth exponents are read
          off two points of each curve, so the random ones change from sample to sample. All of this is double-precision
          arithmetic in your browser, not a proof of anything.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
