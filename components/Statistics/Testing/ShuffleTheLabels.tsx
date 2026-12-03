'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  EXACT_LIMIT,
  countTail,
  groupDifference,
  isExtreme,
  labelEnumeration,
  labelNullSd,
  labelSplitCount,
  newTailCounts,
  observedDifference,
  randomLabels,
  randomSigns,
  signEnumeration,
  signNullSd,
  signPatternCount,
  signedCentre,
  studentCurvePaired,
  studentCurveTwoGroup,
  tailP,
  type Centre,
  type Enumeration,
  type Sided,
  type TailCounts,
} from '@/lib/statistics/testing';
import { SLEEP } from '@/lib/statistics/datasets';
import { mean, median, tTestPaired, tTestTwoSample } from '@/lib/statistics/describe';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { GROUP, INK, disc, label, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { clamp, count, fixed, pText, signed } from './shared';

/**
 * A permutation test, performed in front of the reader. Top: the data as
 * observed, two groups on a dot plot, draggable. Middle: the same numbers with
 * the labels shuffled (or, for paired data, swapped within each pair).
 * Bottom: the statistic from every shuffle so far, piling into the null
 * distribution, with the observed value marked and the tail beyond it shaded.
 */

const HEIGHT = 548;
const PAD = 18;
const OBS = { a: 54, b: 100 };
const SHUF = { a: 198, b: 244 };
const HIST = { top: 302, bottom: 502 };
const DRAG_HEIGHT = 124;
const BINS = 61;
const PREFILL = 400;
const BURST = 5000;
const MAX_SHUFFLES = 200_000;
const LINK = 'rgba(148, 163, 184, 0.35)';

type DatasetId = 'toy' | 'sleep' | 'sleepPaired';

interface Preset {
  a: readonly number[];
  b: readonly number[];
  paired: boolean;
  range: [number, number];
  names: [string, string];
  quantity: string;
}

const PRESETS: Record<DatasetId, Preset> = {
  toy: {
    a: [4.1, 5.0, 5.6, 6.2, 6.9, 7.4, 8.3],
    b: [5.8, 6.7, 7.5, 8.1, 8.8, 9.6, 10.4],
    paired: false,
    range: [2, 12],
    names: ['control', 'treatment'],
    quantity: 'made-up scores',
  },
  sleep: {
    a: SLEEP.drug1,
    b: SLEEP.drug2,
    paired: false,
    range: [-3, 7],
    names: ['drug 1', 'drug 2'],
    quantity: 'extra hours of sleep',
  },
  sleepPaired: {
    a: SLEEP.drug1,
    b: SLEEP.drug2,
    paired: true,
    range: [-3, 7],
    names: ['drug 1', 'drug 2'],
    quantity: 'extra hours of sleep',
  },
};

interface Data {
  a: number[];
  b: number[];
  edited: boolean;
}

interface Pile {
  rng: Rng;
  /** Group a's values, then group b's. */
  pooled: number[];
  /** b − a for each pair (empty unless the data are paired). */
  diffs: number[];
  /** The size of group b. */
  nb: number;
  observed: number;
  /** The histogram runs from −limit to +limit. */
  limit: number;
  bins: Uint32Array;
  /** Per bin, how many values are at least as extreme as the observed one. */
  upper: Uint32Array;
  two: Uint32Array;
  counts: TailCounts;
  /** Set once the reader asks for every arrangement. */
  exact: Enumeration | null;
  /** Random shuffles still to run from a fast-forward. */
  burst: number;
  /** The arrangement on show: the row (0 or 1) each pooled value sits in. */
  rows: Uint8Array;
  prevRows: Uint8Array;
  value: number;
  /** An arrangement being animated, not yet in the pile. */
  flight: { t: number; duration: number } | null;
}

function addValue(pile: Pile, v: number) {
  const bin = clamp(Math.floor(((v + pile.limit) / (2 * pile.limit)) * BINS), 0, BINS - 1);
  pile.bins[bin]++;
  if (isExtreme(v, pile.observed, 'upper')) pile.upper[bin]++;
  if (isExtreme(v, pile.observed, 'two')) pile.two[bin]++;
  countTail(pile.counts, v, pile.observed);
}

function clearPile(pile: Pile) {
  pile.bins.fill(0);
  pile.upper.fill(0);
  pile.two.fill(0);
  pile.counts = newTailCounts();
}

/** One random rearrangement: its rows and its statistic. */
function arrange(pile: Pile, paired: boolean, stat: Centre): { rows: Uint8Array; value: number } {
  if (paired) {
    const n = pile.diffs.length;
    const signs = randomSigns(pile.rng, n);
    const rows = new Uint8Array(2 * n);
    for (let i = 0; i < n; i++) {
      const swap = signs[i] < 0 ? 1 : 0;
      rows[i] = swap;
      rows[n + i] = 1 - swap;
    }
    return { rows, value: signedCentre(pile.diffs, signs, stat) };
  }
  const rows = randomLabels(pile.rng, pile.pooled.length, pile.nb);
  return { rows, value: groupDifference(pile.pooled, rows, stat) };
}

function createPile(data: Data, paired: boolean, stat: Centre, seed: number, prefill: number): Pile {
  const { a, b } = data;
  const diffs = paired ? b.map((v, i) => v - a[i]) : [];
  const observed = paired ? signedCentre(diffs, diffs.map(() => 1), stat) : observedDifference(a, b, stat);
  const spread = paired ? signNullSd(diffs) : labelNullSd(a, b);
  const pooled = [...a, ...b];
  const rows = new Uint8Array(pooled.length);
  rows.fill(1, a.length);
  const pile: Pile = {
    rng: mulberry32(seed),
    pooled,
    diffs,
    nb: b.length,
    observed,
    limit: Math.max(Math.abs(observed) * 1.25, (stat === 'mean' ? 3.8 : 4.6) * spread, 0.1),
    bins: new Uint32Array(BINS),
    upper: new Uint32Array(BINS),
    two: new Uint32Array(BINS),
    counts: newTailCounts(),
    exact: null,
    burst: 0,
    rows,
    prevRows: rows,
    value: observed,
    flight: null,
  };
  for (let s = 0; s < prefill; s++) {
    const next = arrange(pile, paired, stat);
    addValue(pile, next.value);
    pile.rows = pile.prevRows = next.rows;
    pile.value = next.value;
  }
  return pile;
}

/** Where each dot sits: stacked upwards from its row when values crowd together. */
function dotHeights(xs: readonly number[], rows: ArrayLike<number>, ya: number, yb: number): number[] {
  const ys = new Array<number>(xs.length);
  for (const r of [0, 1]) {
    const members: number[] = [];
    for (let i = 0; i < xs.length; i++) if ((rows[i] ? 1 : 0) === r) members.push(i);
    members.sort((i, j) => xs[i] - xs[j]);
    const last: number[] = [];
    for (const i of members) {
      let level = 0;
      while (level < 3 && last[level] !== undefined && xs[i] - last[level] < 8) level++;
      last[level] = xs[i];
      ys[i] = (r ? yb : ya) - 7 - level * 8;
    }
  }
  return ys;
}

function centre(values: number[], stat: Centre): number {
  return stat === 'mean' ? mean(values) : median(values);
}

function niceStep(span: number): number {
  const raw = span / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const lead = raw / pow;
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * pow;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function ShuffleTheLabels() {
  const [dataset, setDataset] = useState<DatasetId>('toy');
  const [data, setData] = useState<Data>(() => ({ a: [...PRESETS.toy.a], b: [...PRESETS.toy.b], edited: false }));
  const [stat, setStat] = useState<Centre>('mean');
  const [sided, setSided] = useState<Sided>('two');
  const [playing, setPlaying] = useState(false);
  const [run, setRun] = useState({ epoch: 0, prefill: PREFILL });
  const [tick, setTick] = useState(0);

  const preset = PRESETS[dataset];
  const paired = preset.paired;
  const [lo, hi] = preset.range;
  const na = data.a.length;

  const pile = useMemo(
    () => createPile(data, paired, stat, 1935 + run.epoch, run.prefill),
    [data, paired, stat, run],
  );

  const arrangements = paired ? signPatternCount(na) : labelSplitCount(data.a.length + data.b.length, data.b.length);
  const canEnumerate = arrangements <= EXACT_LIMIT;
  const enumerating = pile.exact !== null && pile.exact.done < pile.exact.total;
  const exactDone = pile.exact !== null && !enumerating;
  const busy = enumerating || pile.burst > 0;
  const total = pile.counts.total;
  const full = total + pile.burst >= MAX_SHUFFLES;

  const launch = (duration: number) => {
    const next = arrange(pile, paired, stat);
    pile.prevRows = pile.rows;
    pile.rows = next.rows;
    pile.value = next.value;
    pile.flight = { t: 0, duration };
  };

  useAnimationLoop(
    (dt) => {
      if (pile.flight) {
        pile.flight.t += dt / pile.flight.duration;
        if (pile.flight.t >= 1) {
          addValue(pile, pile.value);
          pile.flight = null;
          pile.prevRows = pile.rows;
        }
      } else if (playing) {
        if (pile.counts.total >= MAX_SHUFFLES || pile.exact) setPlaying(false);
        else launch(0.85);
      }
      setTick((t) => t + 1);
    },
    !busy && (playing || pile.flight !== null),
  );

  useChunkedLoop(
    (budgetMs) => {
      const end = performance.now() + budgetMs;
      if (pile.exact) {
        const exact = pile.exact;
        while (exact.done < exact.total && performance.now() < end) exact.advance(400, (v) => addValue(pile, v));
      } else {
        while (pile.burst > 0 && performance.now() < end) {
          for (let k = 0; k < 40 && pile.burst > 0; k++) {
            const next = arrange(pile, paired, stat);
            addValue(pile, next.value);
            pile.rows = pile.prevRows = next.rows;
            pile.value = next.value;
            pile.burst--;
          }
        }
      }
      setTick((t) => t + 1);
      return pile.burst > 0 || (pile.exact !== null && pile.exact.done < pile.exact.total);
    },
    busy,
    { budgetMs: 9 },
  );

  const observed = pile.observed;
  const p = tailP(pile.counts, sided);
  const extreme = sided === 'upper' ? pile.counts.upper : pile.counts.twoSided;
  const classical = useMemo(
    () => (paired ? tTestPaired(data.a, data.b) : tTestTwoSample(data.a, data.b)),
    [data, paired],
  );
  const classicalP = sided === 'two' ? classical.p : classical.t > 0 ? classical.p / 2 : 1 - classical.p / 2;
  const studentCurve = useMemo(
    () => (stat !== 'mean' ? null : paired ? studentCurvePaired(pile.diffs) : studentCurveTwoGroup(data.a, data.b)),
    [stat, paired, pile, data],
  );

  const statName = paired ? `${stat} of the differences` : `difference in ${stat}s`;
  const shuffleWord = paired ? 'sign patterns' : 'relabellings';

  const canvasRef = useCanvas(
    (ctx, width) => {
      const w = width - 2 * PAD;
      const dx = (v: number) => PAD + ((v - lo) / (hi - lo)) * w;
      const limit = pile.limit;
      const hx = (v: number) => PAD + ((clamp(v, -limit, limit) + limit) / (2 * limit)) * w;
      const xs = pile.pooled.map(dx);
      const home = new Uint8Array(xs.length);
      home.fill(1, na);

      const baseline = (y: number, colour: string, name: string) => {
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD, y + 0.5);
        ctx.lineTo(width - PAD, y + 0.5);
        ctx.stroke();
        label(ctx, name, PAD, y + 11, colour);
      };

      /** The two centres of an arrangement and the amber span between them. */
      const span = (rows: ArrayLike<number>, ya: number, yb: number, alpha: number) => {
        if (paired && stat === 'median') return null;
        const inA: number[] = [];
        const inB: number[] = [];
        for (let i = 0; i < xs.length; i++) (rows[i] ? inB : inA).push(pile.pooled[i]);
        const ca = dx(centre(inA, stat));
        const cb = dx(centre(inB, stat));
        const mid = (ya + yb) / 2 + 4;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;
        ctx.strokeStyle = GROUP.a;
        ctx.beginPath();
        ctx.moveTo(ca, ya - 30);
        ctx.lineTo(ca, mid);
        ctx.stroke();
        ctx.strokeStyle = GROUP.b;
        ctx.beginPath();
        ctx.moveTo(cb, mid);
        ctx.lineTo(cb, yb + 4);
        ctx.stroke();
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ca, mid);
        ctx.lineTo(cb, mid);
        ctx.stroke();
        ctx.restore();
        return { x: (ca + cb) / 2, y: mid };
      };

      const dots = (ys: number[], colourOf: (i: number) => string, ring: boolean) => {
        if (paired) {
          ctx.strokeStyle = LINK;
          ctx.lineWidth = 1;
          for (let i = 0; i < na; i++) {
            ctx.beginPath();
            ctx.moveTo(xs[i], ys[i]);
            ctx.lineTo(xs[na + i], ys[na + i]);
            ctx.stroke();
          }
        }
        for (let i = 0; i < xs.length; i++) {
          if (ring) disc(ctx, xs[i], ys[i], 6.5, home[i] ? GROUP.b : GROUP.a);
          if (ring) disc(ctx, xs[i], ys[i], 4.8, INK.background);
          disc(ctx, xs[i], ys[i], ring ? 3.6 : 5.5, colourOf(i));
        }
      };

      // ---- the data as observed ------------------------------------------------
      label(ctx, `Observed: ${preset.quantity} (drag any dot)`, PAD, 13, INK.text);
      baseline(OBS.a, GROUP.a, preset.names[0]);
      baseline(OBS.b, GROUP.b, preset.names[1]);
      span(home, OBS.a, OBS.b, 1);
      dots(dotHeights(xs, home, OBS.a, OBS.b), (i) => (home[i] ? GROUP.b : GROUP.a), false);
      const tickStep = hi - lo > 8 ? 2 : 1;
      for (let v = Math.ceil(lo / tickStep) * tickStep; v <= hi; v += tickStep) {
        ctx.strokeStyle = INK.axis;
        ctx.beginPath();
        ctx.moveTo(dx(v), OBS.b + 21);
        ctx.lineTo(dx(v), OBS.b + 25);
        ctx.stroke();
        label(ctx, fixed(v, 0), dx(v), OBS.b + 34, INK.dim, 'center');
      }
      label(ctx, `${statName} = ${signed(observed)}`, width - PAD, OBS.b + 11, INK.estimate, 'right');

      // ---- one shuffle ---------------------------------------------------------
      const t = pile.flight ? pile.flight.t : 1;
      const move = ease(clamp(t / 0.5, 0, 1));
      const from = dotHeights(xs, pile.prevRows, SHUF.a, SHUF.b);
      const to = dotHeights(xs, pile.rows, SHUF.a, SHUF.b);
      label(
        ctx,
        paired ? 'One shuffle: labels swapped within some pairs' : 'One shuffle: same numbers, labels dealt at random',
        PAD,
        OBS.b + 57,
        INK.null,
      );
      baseline(SHUF.a, GROUP.a, `labelled ${preset.names[0]}`);
      baseline(SHUF.b, GROUP.b, `labelled ${preset.names[1]}`);
      const shown = clamp((t - 0.5) / 0.15, 0, 1);
      const anchor =
        (shown > 0 ? span(pile.rows, SHUF.a, SHUF.b, shown) : null) ?? { x: width / 2, y: (SHUF.a + SHUF.b) / 2 };
      dots(
        from.map((y, i) => lerp(y, to[i], move)),
        (i) => ((move < 0.5 ? pile.prevRows[i] : pile.rows[i]) ? GROUP.b : GROUP.a),
        true,
      );
      if (shown > 0) {
        ctx.save();
        ctx.globalAlpha = shown;
        label(ctx, `${statName} = ${signed(pile.value)}`, width - PAD, SHUF.b + 11, INK.estimate, 'right');
        ctx.restore();
      }

      // ---- the pile ------------------------------------------------------------
      const binWidth = (2 * limit) / BINS;
      const totalNow = pile.counts.total;
      let tallest = 4;
      for (let b = 0; b < BINS; b++) tallest = Math.max(tallest, pile.bins[b]);
      const yTop = tallest * 1.15;
      const hy = (c: number) => HIST.bottom - (Math.min(c, yTop) / yTop) * (HIST.bottom - HIST.top);
      const tail = sided === 'upper' ? pile.upper : pile.two;
      for (let b = 0; b < BINS; b++) {
        if (!pile.bins[b]) continue;
        const x0 = PAD + (b / BINS) * w;
        const x1 = PAD + ((b + 1) / BINS) * w;
        const y = hy(pile.bins[b]);
        ctx.fillStyle = INK.nullSoft;
        ctx.fillRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), HIST.bottom - y);
        ctx.strokeStyle = INK.null;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), HIST.bottom - y);
        if (tail[b]) {
          const yt = hy(tail[b]);
          ctx.fillStyle = INK.bad;
          ctx.fillRect(x0 + 0.5, yt, Math.max(1, x1 - x0 - 1), HIST.bottom - yt);
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD, HIST.bottom + 0.5);
      ctx.lineTo(width - PAD, HIST.bottom + 0.5);
      ctx.stroke();
      const step = niceStep(limit);
      const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
      for (let k = -3; k <= 3; k++) {
        const v = k * step;
        if (Math.abs(v) > limit) continue;
        ctx.beginPath();
        ctx.moveTo(hx(v), HIST.bottom);
        ctx.lineTo(hx(v), HIST.bottom + 4);
        ctx.stroke();
        label(ctx, fixed(v, digits), hx(v), HIST.bottom + 13, INK.dim, 'center');
      }

      // Student's t, re-expressed on this axis: the classical shortcut for the pile
      if (studentCurve && totalNow > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(PAD, HIST.top - 6, w, HIST.bottom - HIST.top + 6);
        ctx.clip();
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 1.75;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const v = -limit + (2 * limit * i) / 200;
          const py = HIST.bottom - ((totalNow * binWidth * studentCurve(v)) / yTop) * (HIST.bottom - HIST.top);
          if (i === 0) ctx.moveTo(hx(v), py);
          else ctx.lineTo(hx(v), py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // the observed statistic, and its mirror image when both directions count
      const mark = (v: number, dash: number[]) => {
        ctx.save();
        ctx.strokeStyle = INK.estimate;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(hx(v), HIST.top - 8);
        ctx.lineTo(hx(v), HIST.bottom);
        ctx.stroke();
        ctx.restore();
      };
      mark(observed, []);
      if (sided === 'two' && Math.abs(observed) > 1e-12) mark(-observed, [3, 4]);
      const onRight = hx(observed) > width / 2;
      label(ctx, `observed ${signed(observed)}`, hx(observed) + (onRight ? -6 : 6), HIST.top - 2, INK.estimate, onRight ? 'right' : 'left');

      label(
        ctx,
        exactDone
          ? `All ${count(totalNow)} ${shuffleWord}`
          : enumerating
            ? `${count(totalNow)} of ${count(arrangements)} ${shuffleWord}`
            : `${count(totalNow)} random shuffles`,
        PAD,
        HIST.top - 22,
        INK.null,
      );
      label(ctx, `${statName} when the labels mean nothing`, width / 2, HEIGHT - 12, INK.text, 'center');

      // the newest statistic on its way down
      if (pile.flight && t > 0.68) {
        const g = clamp((t - 0.68) / 0.32, 0, 1) ** 2;
        const bin = clamp(Math.floor(((pile.value + limit) / (2 * limit)) * BINS), 0, BINS - 1);
        disc(ctx, lerp(anchor.x, hx(pile.value), g), lerp(anchor.y, hy(pile.bins[bin] + 1), g), 5, INK.estimate);
      }
    },
    [pile, tick, sided, studentCurve, preset, lo, hi, na, paired, stat, exactDone, enumerating, arrangements],
  );

  // ---- dragging the data -----------------------------------------------------
  const grabbed = useRef<number | null>(null);
  const valueAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const v = lo + ((e.clientX - r.left - PAD) / (r.width - 2 * PAD)) * (hi - lo);
    return Math.round(clamp(v, lo, hi) * 10) / 10;
  };
  const moveTo = (index: number, v: number) => {
    setPlaying(false);
    setRun((r) => ({ ...r, prefill: PREFILL }));
    setData((d) => {
      const a = [...d.a];
      const b = [...d.b];
      if (index < a.length) a[index] = v;
      else b[index - a.length] = v;
      return { a, b, edited: true };
    });
  };
  const grab = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const xs = pile.pooled.map((v) => PAD + ((v - lo) / (hi - lo)) * (r.width - 2 * PAD));
    const home = new Uint8Array(xs.length);
    home.fill(1, na);
    const ys = dotHeights(xs, home, OBS.a, OBS.b);
    let best = -1;
    let bestDistance = 24;
    for (let i = 0; i < xs.length; i++) {
      const d = Math.hypot(xs[i] - px, ys[i] - py);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    if (best < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grabbed.current = best;
  };

  const choose = (id: DatasetId) => {
    setDataset(id);
    setData({ a: [...PRESETS[id].a], b: [...PRESETS[id].b], edited: false });
    setPlaying(false);
    setRun((r) => ({ ...r, prefill: PREFILL }));
  };
  const restart = (prefill: number) => {
    setPlaying(false);
    setRun((r) => ({ epoch: r.epoch + 1, prefill }));
  };
  const enumerate = () => {
    setPlaying(false);
    clearPile(pile);
    pile.flight = null;
    pile.burst = 0;
    pile.exact = paired ? signEnumeration(pile.diffs, stat) : labelEnumeration(pile.pooled, data.b.length, stat);
    setTick((t) => t + 1);
  };

  const isSleep = dataset !== 'toy';
  const direction = sided === 'two' ? 'at least as far from zero as' : 'at least as large as';

  return (
    <DemoFrame>
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Two groups of data on a dot plot with an observed ${statName} of ${signed(observed)}; below, the same numbers with their labels shuffled; at the bottom, a histogram of the statistic over ${count(total)} shuffles, of which ${count(extreme)} are ${direction} the observed value.`}
        />
        <div
          className="absolute inset-x-0 top-0 cursor-grab touch-none"
          style={{ height: DRAG_HEIGHT }}
          role="presentation"
          onPointerDown={grab}
          onPointerMove={(e) => {
            if (grabbed.current !== null) moveTo(grabbed.current, valueAt(e));
          }}
          onPointerUp={() => (grabbed.current = null)}
          onPointerCancel={() => (grabbed.current = null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Data</span>
          <OptionGroup<DatasetId>
            aria-label="Dataset"
            value={dataset}
            onValueChange={choose}
            options={[
              { value: 'toy', label: 'Illustrative (made up)' },
              { value: 'sleep', label: 'Student’s sleep data, as two groups' },
              { value: 'sleepPaired', label: 'Student’s sleep data, paired' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Compare</span>
          <OptionGroup<Centre>
            aria-label="Statistic"
            value={stat}
            onValueChange={(v) => {
              setStat(v);
              setPlaying(false);
              setRun((r) => ({ ...r, prefill: PREFILL }));
            }}
            options={[
              { value: 'mean', label: 'Means', tone: 'amber' },
              { value: 'median', label: 'Medians', tone: 'amber' },
            ]}
          />
          <OptionGroup<Sided>
            aria-label="Which shuffles count as extreme"
            value={sided}
            onValueChange={setSided}
            options={[
              { value: 'two', label: 'Two-sided', tone: 'rose' },
              { value: 'upper', label: `One-sided (${preset.names[1]} higher)`, tone: 'rose' },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={playing || busy || exactDone || full || pile.flight !== null} onClick={() => { launch(2.4); setTick((t) => t + 1); }}>
            Step: one shuffle
          </ActionButton>
          <ActionButton disabled={busy || exactDone || (full && !playing)} onClick={() => setPlaying(!playing)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={busy || exactDone || full}
            onClick={() => {
              setPlaying(false);
              if (pile.flight) {
                addValue(pile, pile.value);
                pile.flight = null;
              }
              pile.burst = Math.min(BURST, MAX_SHUFFLES - pile.counts.total);
              setTick((t) => t + 1);
            }}
          >
            × {count(BURST)}
          </ActionButton>
          {canEnumerate && (
            <ActionButton disabled={busy || exactDone} onClick={enumerate}>
              Every one of the {count(arrangements)} {shuffleWord}
            </ActionButton>
          )}
          <ActionButton onClick={() => restart(0)}>Reset</ActionButton>
          {data.edited && <ActionButton onClick={() => choose(dataset)}>Restore the data</ActionButton>}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={signed(observed)} label={`observed ${statName}`} tone="amber" />
          <DemoStat
            value={`${count(extreme)} of ${count(total)}`}
            label={`${exactDone ? shuffleWord : 'shuffles'} ${direction} the observed value`}
            tone="rose"
          />
          <DemoStat
            value={pText(p)}
            label={exactDone ? 'permutation p-value, exact' : 'permutation p-value so far'}
            tone="rose"
          />
          <DemoStat
            value={stat === 'mean' ? pText(classicalP) : '—'}
            label={
              stat === 'mean'
                ? `p-value from ${paired ? 'the paired t-test' : 'Welch’s t-test'}`
                : 'the t-test compares means, not medians'
            }
          />
        </div>

        <DemoCallout tone={dataset === 'sleepPaired' ? 'emerald' : 'cyan'}>
          {total === 0 ? (
            <>Press Step to shuffle the labels once and watch where the {statName} lands.</>
          ) : (
            <>
              If the labels made no difference, every {paired ? 'pattern of swaps' : 'way of dealing them out'} would be
              equally likely. In {count(extreme)} of {exactDone ? 'all ' : ''}
              {count(total)} {exactDone ? shuffleWord : 'shuffles'} the {statName} came out {direction} the observed{' '}
              {signed(observed)}, so p = {pText(p)}.{' '}
            </>
          )}
          {dataset === 'sleep' && !data.edited && (
            <>
              Treated as two unrelated groups of ten, the patients differ so much from one another that a gap of 1.58
              hours is not very surprising. But these are the same ten patients on both drugs. Switch to the paired
              analysis.
            </>
          )}
          {dataset === 'sleepPaired' && !data.edited && (
            <>
              The same twenty numbers, compared within each patient: nobody slept less on drug 2, so only the patterns
              that leave every difference pointing the same way can match the data. Each patient is their own control,
              and the test is far sharper. The paired t-test’s estimate is {fixed(classical.estimate)} hours, with a 95%
              interval from {fixed(classical.interval.lo)} to {fixed(classical.interval.hi)}.
            </>
          )}
          {dataset === 'toy' && !data.edited && (
            <>Drag one treatment dot far to the right, then far to the left, and see what an outlier does to the means and to the medians.</>
          )}
        </DemoCallout>

        <DemoNote>
          {isSleep ? (
            <>
              The sleep data are real: the extra hours of sleep of ten patients on each of two drugs, from Student’s 1908
              paper.{' '}
            </>
          ) : (
            <>The default numbers are invented for illustration. </>
          )}
          Sky dots carry the {preset.names[0]} label and orange dots the {preset.names[1]} label; in the shuffled row the
          ring shows the group each number really came from{paired ? ', and a grey line joins each patient’s two numbers' : ''}.
          Amber is the statistic. The sky histogram is its distribution over shuffles, the null distribution, with the
          shuffles that count towards the p-value filled in rose. {stat === 'mean' ? (
            <>
              The dashed curve is Student’s t distribution redrawn on this axis (in its equal-variance form for two
              groups): the t-test’s shortcut for the histogram.{' '}
            </>
          ) : null}
          A new dataset, statistic or dragged point starts a fresh pile of {PREFILL} shuffles; Reset starts an empty one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
