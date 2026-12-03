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
import { getCurve, type Curve } from '@/lib/langlands/elliptic';
import {
  advanceBsdRun,
  bsdGrowthExponent,
  createBsdRun,
  digitCount,
  formatFraction,
  fractionToNumber,
  rationalMultiples,
  rationalPoint,
  vanishingProfile,
  vanishingSlope,
  type BsdRun,
} from '@/lib/langlands/euler-products';
import { analyticRank, lDataFor, lValue, leadingTaylorCoefficient } from '@/lib/langlands/lfunction';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { RANK_CURVES, formatCount, formatFixed } from './shared';

/**
 * The Birch and Swinnerton-Dyer conjecture in three views, for curves of rank
 * 0, 1, 2 and 3. Near the centre: the graph of L(E, s) around s = 1 and how
 * fast it vanishes there. The 1960s experiment: the product of N_p / p over
 * primes up to X, from point counts alone. Points you can see: the multiples
 * of a rational point in exact fractions.
 */

type View = 'centre' | 'experiment' | 'points';

// ---------------------------------------------------------------------------
// View 1: L(E, s) near s = 1, sampled once on a grid that is dense at the centre
// ---------------------------------------------------------------------------

const GRID_N = 161;
const HALF_WIDTH = 0.5;
const PROFILE_RANGE: [number, number] = [0.003, 0.5];

function gridS(i: number): number {
  const u = -1 + (2 * i) / (GRID_N - 1);
  return 1 + HALF_WIDTH * u * u * u;
}

interface CentreCurve {
  values: Float64Array;
  done: number;
  order: number | null;
  leading: number;
  slope: number;
  profile: [number, number][];
}

let centreWork: CentreCurve[] | null = null;

function centre(): CentreCurve[] {
  if (!centreWork) {
    centreWork = RANK_CURVES.map(() => ({
      values: new Float64Array(GRID_N),
      done: 0,
      order: null,
      leading: NaN,
      slope: NaN,
      profile: [],
    }));
  }
  return centreWork;
}

function centreDone(work: CentreCurve[]): boolean {
  return work.every((c) => c.order !== null);
}

function advanceCentre(work: CentreCurve[]) {
  const index = work.findIndex((c) => c.order === null);
  if (index < 0) return;
  const c = work[index];
  const data = lDataFor(RANK_CURVES[index].label);
  if (c.done < GRID_N) {
    const end = Math.min(GRID_N, c.done + 12);
    for (let i = c.done; i < end; i++) c.values[i] = lValue(data, gridS(i));
    c.done = end;
    return;
  }
  c.profile = vanishingProfile(data, PROFILE_RANGE[0], PROFILE_RANGE[1], 14);
  c.slope = vanishingSlope(data);
  const order = analyticRank(data);
  c.leading = leadingTaylorCoefficient(data, order);
  c.order = order;
}

// ---------------------------------------------------------------------------
// View 2: the product of N_p / p
// ---------------------------------------------------------------------------

const X_LIMIT = 100000;
const X_AXIS: [number, number] = [Math.log(Math.log(3)), Math.log(Math.log(X_LIMIT))];
/** How far along the ln ln X axis one animation frame may move. */
const FRAME_ADVANCE = 0.009;

function fitWindow(x: number): [number, number] | null {
  if (x < 300) return null;
  return [Math.max(10, x / 30), x];
}

// ---------------------------------------------------------------------------
// View 3: rational points
// ---------------------------------------------------------------------------

interface PointSetup {
  start: [number, number];
  xRange: [number, number];
  yRange: [number, number];
  max: number;
  story: string;
}

const POINT_SETUPS: Record<string, PointSetup> = {
  '11a': {
    start: [0, 0],
    xRange: [-1.3, 2.7],
    yRange: [-2.8, 1.8],
    max: 10,
    story:
      'After five steps the walk is back where it began. P, 2P, 3P, 4P and the point at infinity are the only rational points on this curve: five points and nothing more. Rank 0.',
  },
  '37a': {
    start: [0, 0],
    xRange: [-2.2, 7],
    yRange: [-16.5, 15.5],
    max: 24,
    story:
      'The multiples never return to the start, and their fractions keep getting longer: one starting point produces infinitely many rational points. Rank 1.',
  },
  '389a': {
    start: [0, 0],
    xRange: [-3, 6.5],
    yRange: [-16, 15],
    max: 24,
    story:
      'These are the multiples of one point, and again they never repeat. Rank 2 means one such point is not enough: a second, independent one is needed to reach the rest.',
  },
  '5077a': {
    start: [0, 2],
    xRange: [-3.6, 8],
    yRange: [-22, 21],
    max: 24,
    story:
      'The multiples of one point of a rank 3 curve. Three independent starting points are needed to reach every rational point on it.',
  },
};

/** The real points of the curve over [x0, x1]: a list of polylines. */
function realLocus(E: Curve, x0: number, x1: number): [number, number][][] {
  const disc2 = (x: number) => (E.a1 * x + E.a3) ** 2 + 4 * (((x + E.a2) * x + E.a4) * x + E.a6);
  const mid = (x: number) => -(E.a1 * x + E.a3) / 2;
  const root = (a: number, b: number) => {
    let lo = a;
    let hi = b;
    const flo = disc2(lo) >= 0;
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (disc2(m) >= 0 === flo) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };
  const paths: [number, number][][] = [];
  const steps = 500;
  let upper: [number, number][] = [];
  let lower: [number, number][] = [];
  const close = () => {
    if (upper.length) paths.push([...upper, ...lower.reverse()]);
    upper = [];
    lower = [];
  };
  let prevX = x0;
  let prevOn = disc2(x0) >= 0;
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const d = disc2(x);
    const on = d >= 0;
    if (i > 0 && on !== prevOn) {
      const r = root(prevX, x);
      upper.push([r, mid(r)]);
      lower.push([r, mid(r)]);
      if (!on) close();
    }
    if (on) {
      const h = Math.sqrt(d) / 2;
      upper.push([x, mid(x) + h]);
      lower.push([x, mid(x) - h]);
    }
    prevX = x;
    prevOn = on;
  }
  close();
  return paths;
}

const CENTRE_MARGIN = { left: 52, right: 14, top: 16, bottom: 38 };

export function VanishingAtTheCentre() {
  const [view, setView] = useState<View>('centre');
  const [tick, setTick] = useState(0);

  // ---- view 1 ----
  const [zoom, setZoom] = useState(0);
  const [ownScale, setOwnScale] = useState(true);
  const work = centre();
  const half = HALF_WIDTH * 0.04 ** (zoom / 100);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (!centreDone(work) && performance.now() - start < budgetMs) advanceCentre(work);
      setTick((t) => t + 1);
      return !centreDone(work);
    },
    view === 'centre' && !centreDone(work),
    { budgetMs: 9 },
  );

  const centreRef = useCanvas(
    (ctx, width, height) => {
      if (view !== 'centre') return;
      const lo = 1 - half;
      const hi = 1 + half;
      // Each curve's points in the window, with one extra on each side.
      const windows = work.map((c) => {
        const pts: [number, number][] = [];
        for (let i = 0; i < c.done; i++) {
          const s = gridS(i);
          const inside = s >= lo && s <= hi;
          const nearby = (i + 1 < c.done && gridS(i + 1) >= lo && s < lo) || (i > 0 && gridS(i - 1) <= hi && s > hi);
          if (inside || nearby) pts.push([s, c.values[i]]);
        }
        return pts;
      });
      const peak = (pts: [number, number][]) => pts.reduce((m, [s, v]) => (s >= lo && s <= hi ? Math.max(m, Math.abs(v)) : m), 0) || 1;
      let yRange: [number, number] = [-1.15, 1.15];
      let scaled = windows;
      if (ownScale) {
        scaled = windows.map((pts) => {
          const m = peak(pts);
          return pts.map(([s, v]) => [s, v / m] as [number, number]);
        });
      } else {
        const m = Math.max(...windows.map(peak));
        yRange = [-m * 1.12, m * 1.12];
      }
      const plot = makePlot(width, height, [lo, hi], yRange, CENTRE_MARGIN);
      const digits = half > 0.03 ? 2 : 3;
      const xTicks = [-1, -0.5, 0, 0.5, 1].map((f) => 1 + f * half);
      const top = yRange[1] / 1.12;
      const yTicks = ownScale ? [-1, -0.5, 0, 0.5, 1] : [-top, -top / 2, 0, top / 2, top];
      drawAxes(ctx, plot, xTicks, yTicks, {
        xLabel: 'real s near the centre',
        yLabel: ownScale ? 'L(E, s), each curve scaled to fit' : 'L(E, s)',
        fmtX: (v) => formatFixed(v, digits),
        fmtY: (v) => (ownScale ? formatFixed(v, 1) : formatFixed(v, top < 0.01 ? 4 : top < 0.1 ? 3 : 2)),
      });
      drawCurve(ctx, plot, [[lo, 0], [hi, 0]], INK.axis, 1);
      drawCurve(ctx, plot, [[1, yRange[0]], [1, yRange[1]]], INK.truth, 1.2, [5, 4]);
      label(ctx, 'centre s = 1', plot.x(1) + 6, plot.top + plot.height - 10, INK.truth);
      scaled.forEach((pts, i) => drawCurve(ctx, plot, pts, RANK_CURVES[i].colour, 2.4));
      // legend along the top
      let lx = plot.left + 10;
      for (const info of RANK_CURVES) {
        disc(ctx, lx, plot.top + 11, 4, info.colour);
        label(ctx, info.label, lx + 8, plot.top + 11, info.colour);
        lx += 22 + ctx.measureText(info.label).width + 8;
      }
      if (!centreDone(work)) label(ctx, 'computing…', plot.left + plot.width - 8, plot.top + 11, INK.dim, 'right');
    },
    [view, tick, half, ownScale],
  );

  const profileRef = useCanvas(
    (ctx, width, height) => {
      if (view !== 'centre') return;
      const xr: [number, number] = [Math.log10(PROFILE_RANGE[0]) - 0.08, Math.log10(PROFILE_RANGE[1]) + 0.08];
      let lowest = -1;
      for (const c of work) for (const [, y] of c.profile) lowest = Math.min(lowest, y);
      const yr: [number, number] = [Math.floor(lowest) - 0.3, 0.6];
      const plot = makePlot(width, height, xr, yr, CENTRE_MARGIN);
      const yTicks: number[] = [];
      for (let e = 0; e >= yr[0]; e -= yr[0] < -6 ? 2 : 1) yTicks.push(e);
      drawAxes(ctx, plot, [0.01, 0.1, 0.5].map(Math.log10), yTicks, {
        xLabel: 'distance h from the centre (logarithmic)',
        yLabel: '|L(E, 1 + h)| (logarithmic)',
        fmtX: (v) => String(Number((10 ** v).toPrecision(1))),
        fmtY: (v) => (v === 0 ? '1' : `10^${v < 0 ? '−' : ''}${Math.abs(v)}`),
      });
      const hx = Math.log10(half);
      if (hx >= xr[0] && hx <= xr[1]) {
        drawCurve(ctx, plot, [[hx, yr[0]], [hx, yr[1]]], INK.accent, 1.2, [4, 4]);
        label(ctx, 'edge of the window', plot.x(hx) + (hx > -1 ? -6 : 6), plot.top + 10, INK.accent, hx > -1 ? 'right' : 'left');
      }
      work.forEach((c, i) => {
        if (!c.profile.length) return;
        drawCurve(ctx, plot, c.profile, RANK_CURVES[i].colour, 2.2);
        for (const [x, y] of c.profile) disc(ctx, plot.x(x), plot.y(y), 2.4, RANK_CURVES[i].colour);
        const [x0, y0] = c.profile[2];
        label(ctx, `slope ${formatFixed(c.slope, 2)}`, plot.x(x0) + 4, plot.y(y0) - 11, RANK_CURVES[i].colour);
      });
    },
    [view, tick, half],
  );

  // ---- view 2 ----
  const run = useRef<BsdRun | null>(null);
  const [experimentOn, setExperimentOn] = useState(true);
  const getRun = () => {
    if (!run.current) run.current = createBsdRun(RANK_CURVES.map((c) => c.label), X_LIMIT);
    return run.current;
  };
  const reached = (r: BsdRun | null) => (r && r.done > 0 ? r.primes[r.done - 1] : 2);

  useChunkedLoop(
    (budgetMs) => {
      const r = getRun();
      const from = Math.max(3, reached(r));
      // At least one new prime per frame, and no further than a fixed step along the axis.
      const stride = Math.exp(Math.exp(Math.log(Math.log(from)) + FRAME_ADVANCE));
      const upTo = Math.max(stride, r.primes[Math.min(r.done, r.primes.length - 1)]);
      const more = advanceBsdRun(r, budgetMs, upTo);
      setTick((t) => t + 1);
      return more;
    },
    view === 'experiment' && experimentOn,
    { budgetMs: 10, onDone: () => setExperimentOn(false) },
  );

  const current = run.current;
  const xNow = reached(current);
  const windowNow = fitWindow(xNow);
  const fits = useMemo(
    () => {
      const r = run.current;
      const win = fitWindow(reached(r));
      if (!r || !win) return null;
      return RANK_CURVES.map((_, c) => bsdGrowthExponent(r, c, win[0], win[1]));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tick, view],
  );

  const experimentRef = useCanvas(
    (ctx, width, height) => {
      if (view !== 'experiment') return;
      const yr: [number, number] = [-0.7, 4.5];
      const plot = makePlot(width, height, X_AXIS, yr, { left: 52, right: 16, top: 16, bottom: 38 });
      drawAxes(ctx, plot, [3, 10, 100, 1000, 10000, 100000].map((v) => Math.log(Math.log(v))), [0, 1, 2, 3, 4], {
        xLabel: 'primes up to X (log X on a logarithmic scale)',
        yLabel: 'product of N_p / p (logarithmic)',
        fmtX: (v) => {
          const xv = Math.exp(Math.exp(v));
          return xv < 5000 ? String(Math.round(xv)) : `10^${Math.round(Math.log10(xv))}`;
        },
        fmtY: (v) => (v <= 3 ? String(10 ** v) : `10^${v}`),
      });
      const r = run.current;
      if (!r || r.done === 0) {
        label(ctx, 'Press Play to start counting points', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const stride = Math.max(1, Math.floor(r.done / 1500));
      RANK_CURVES.forEach((info, c) => {
        const pts: [number, number][] = [];
        for (let i = 1; i < r.done; i += stride) pts.push([Math.log(Math.log(r.primes[i])), r.logProducts[c][i] / Math.LN10]);
        const last = r.done - 1;
        pts.push([Math.log(Math.log(r.primes[last])), r.logProducts[c][last] / Math.LN10]);
        const fit = fits?.[c];
        if (fit && windowNow && Number.isFinite(fit.slope)) {
          const a = Math.log(Math.log(windowNow[0]));
          const b = X_AXIS[1];
          drawCurve(ctx, plot, [[a, (fit.intercept + fit.slope * a) / Math.LN10], [b, (fit.intercept + fit.slope * b) / Math.LN10]], INK.truth, 1.1, [5, 4]);
        }
        drawCurve(ctx, plot, pts, info.colour, 2.2);
        const [hx, hy] = pts[pts.length - 1];
        disc(ctx, plot.x(hx), plot.y(hy), 4, info.colour);
        const text = fit && Number.isFinite(fit.slope) ? `${info.label}: slope ${formatFixed(fit.slope, 2)}` : info.label;
        const roomRight = plot.x(hx) < plot.left + plot.width - 110;
        label(ctx, text, plot.x(hx) + (roomRight ? 9 : -9), plot.y(hy) + (roomRight ? 0 : -12), info.colour, roomRight ? 'left' : 'right');
      });
    },
    [view, tick, fits],
  );

  // ---- view 3 ----
  const [pointCurve, setPointCurve] = useState('37a');
  const [count, setCount] = useState(6);
  const setup = POINT_SETUPS[pointCurve];
  const E = getCurve(pointCurve).curve;
  const multiples = useMemo(() => rationalMultiples(E, rationalPoint(setup.start[0], setup.start[1]), setup.max), [E, setup]);
  const locus = useMemo(() => realLocus(E, setup.xRange[0], setup.xRange[1]), [E, setup]);
  const n = Math.min(count, setup.max);
  const numeric = useMemo(
    () => multiples.map((Q) => (Q ? { x: fractionToNumber(Q.x), y: fractionToNumber(Q.y) } : null)),
    [multiples],
  );
  const keys = useMemo(
    () => multiples.map((Q) => (Q ? `${Q.x.num}/${Q.x.den},${Q.y.num}/${Q.y.den}` : 'O')),
    [multiples],
  );
  const inView = (Q: { x: number; y: number } | null) =>
    Q !== null && Q.x >= setup.xRange[0] && Q.x <= setup.xRange[1] && Q.y >= setup.yRange[0] && Q.y <= setup.yRange[1];
  const visible = numeric.slice(0, n).filter(inView).length;
  const currentPoint = multiples[n - 1];

  const pointsRef = useCanvas(
    (ctx, width, height) => {
      if (view !== 'points') return;
      const plot = makePlot(width, height, setup.xRange, setup.yRange, { left: 40, right: 14, top: 14, bottom: 30 });
      const xTicks: number[] = [];
      for (let t = Math.ceil(setup.xRange[0]); t <= setup.xRange[1]; t += setup.xRange[1] - setup.xRange[0] > 6 ? 2 : 1) xTicks.push(t);
      const span = setup.yRange[1] - setup.yRange[0];
      const yStep = span > 30 ? 10 : span > 12 ? 5 : 1;
      const yTicks: number[] = [];
      for (let t = Math.ceil(setup.yRange[0] / yStep) * yStep; t <= setup.yRange[1]; t += yStep) yTicks.push(t);
      const signed = (v: number) => (v < 0 ? `−${Math.abs(v)}` : String(v));
      drawAxes(ctx, plot, xTicks, yTicks, { fmtX: signed, fmtY: signed });
      for (const path of locus) drawCurve(ctx, plot, path, INK.truth, 1.8);

      // The chord (or tangent) that produces nP from P and (n − 1)P.
      const P = numeric[0];
      const prev = n >= 2 ? numeric[n - 2] : null;
      const target = numeric[n - 1];
      if (P && prev && n >= 2) {
        const vertical = Math.abs(prev.x - P.x) < 1e-12 && n > 2;
        if (vertical) {
          drawCurve(ctx, plot, [[P.x, setup.yRange[0]], [P.x, setup.yRange[1]]], INK.accent, 1.3, [5, 4]);
        } else {
          const slope =
            n === 2
              ? (3 * P.x * P.x + 2 * E.a2 * P.x + E.a4 - E.a1 * P.y) / (2 * P.y + E.a1 * P.x + E.a3)
              : (prev.y - P.y) / (prev.x - P.x);
          const at = (x: number) => P.y + slope * (x - P.x);
          drawCurve(ctx, plot, [[setup.xRange[0], at(setup.xRange[0])], [setup.xRange[1], at(setup.xRange[1])]], INK.accent, 1.3);
          if (target) {
            const third = { x: target.x, y: -target.y - E.a1 * target.x - E.a3 };
            drawCurve(ctx, plot, [[third.x, third.y], [target.x, target.y]], INK.accent, 1.3, [4, 4]);
            if (inView(third)) {
              ctx.strokeStyle = INK.accent;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(plot.x(third.x), plot.y(third.y), 4.5, 0, 2 * Math.PI);
              ctx.stroke();
            }
          }
        }
      }

      for (let k = 1; k <= n; k++) {
        const Q = numeric[k - 1];
        if (!Q || !inView(Q)) continue;
        const px = plot.x(Q.x);
        const py = plot.y(Q.y);
        disc(ctx, px, py, k === n ? 6 : 4.5, INK.galois);
        if (k === n) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, 2 * Math.PI);
          ctx.stroke();
        }
        // A point visited twice (a curve of rank 0 walks in a circle) keeps its first name.
        if (keys.indexOf(keys[k - 1]) === k - 1) label(ctx, k === 1 ? 'P' : `${k}P`, px + 9, py - 10, k === n ? INK.accent : INK.galois);
      }
      if (target === null) label(ctx, `${n}P is the point at infinity`, plot.left + 8, plot.top + 12, INK.accent);
      else if (!inView(target)) label(ctx, `${n}P lies outside this window`, plot.left + 8, plot.top + 12, INK.accent);
    },
    [view, pointCurve, n, locus, numeric, keys],
  );

  const allDone = centreDone(work);

  return (
    <DemoFrame>
      {view === 'centre' && (
        <div className="grid lg:grid-cols-[3fr_2fr]">
          <canvas
            ref={centreRef}
            className="block w-full"
            style={{ height: 320 }}
            aria-label="Graphs of the L-functions of four elliptic curves for real s near one: one stays away from zero, one crosses it, one touches it like a parabola and one flattens like a cubic"
          />
          <canvas
            ref={profileRef}
            className="block w-full border-t lg:border-l lg:border-t-0"
            style={{ height: 320 }}
            aria-label="The size of each L-function at distance h from the centre, on logarithmic axes: four straight lines of slopes close to zero, one, two and three"
          />
        </div>
      )}
      {view === 'experiment' && (
        <canvas
          ref={experimentRef}
          className="block w-full"
          style={{ height: 360 }}
          aria-label="The product of N sub p over p for primes up to X, for four curves, on logarithmic axes against the logarithm of X: four roughly straight lines, steeper for higher rank"
        />
      )}
      {view === 'points' && (
        <canvas
          ref={pointsRef}
          className="block w-full"
          style={{ height: 340 }}
          aria-label={`The real points of the curve ${pointCurve} with the multiples of a rational point marked`}
        />
      )}
      <DemoControls>
        <OptionGroup<View>
          aria-label="View"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'centre', label: 'Near the centre' },
            { value: 'experiment', label: 'The 1960s experiment' },
            { value: 'points', label: 'Points you can see' },
          ]}
        />

        {view === 'centre' && (
          <>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <LabeledSlider
                label="Zoom in on s = 1"
                value={zoom}
                displayValue={`${formatFixed(1 - half, 3)} ≤ s ≤ ${formatFixed(1 + half, 3)}`}
                min={0}
                max={100}
                onValueChange={setZoom}
              />
              <OptionGroup<string>
                aria-label="Vertical scale"
                value={ownScale ? 'own' : 'same'}
                onValueChange={(v) => setOwnScale(v === 'own')}
                options={[
                  { value: 'own', label: 'Each curve scaled to fit' },
                  { value: 'same', label: 'One scale for all' },
                ]}
              />
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full whitespace-nowrap text-right text-xs tabular-nums">
                <thead className="text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-3 py-1.5 text-left font-medium">Curve</th>
                    <th className="px-3 py-1.5 text-left font-medium">Equation</th>
                    <th className="px-3 py-1.5 font-medium text-amber-400">Rank of the rational points</th>
                    <th className="px-3 py-1.5 font-medium text-sky-400">Order of vanishing at s = 1</th>
                    <th className="px-3 py-1.5 font-medium">First non-zero Taylor coefficient</th>
                    <th className="px-3 py-1.5 font-medium">Slope in the log-log chart</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {RANK_CURVES.map((info, i) => {
                    const c = work[i];
                    const agrees = c.order === info.rank;
                    return (
                      <tr key={info.label} className="border-b last:border-b-0">
                        <td className="px-3 py-1 text-left">
                          <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${info.swatch}`} />
                          <span className={info.text}>{info.label}</span>
                        </td>
                        <td className="px-3 py-1 text-left text-muted-foreground">{getCurve(info.label).equation}</td>
                        <td className={`px-3 py-1 font-bold ${agrees ? 'text-emerald-400' : 'text-amber-400'}`}>{info.rank}</td>
                        <td className={`px-3 py-1 font-bold ${agrees ? 'text-emerald-400' : 'text-sky-400'}`}>{c.order ?? '…'}</td>
                        <td className="px-3 py-1">{c.order === null ? '…' : formatFixed(c.leading, 10)}</td>
                        <td className="px-3 py-1">{c.order === null ? '…' : formatFixed(c.slope, 3)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <DemoNote>
              First chart: L(E, s) for real s around the centre, one colour per curve. Slide the zoom: 11a stays away from zero,
              37a crosses it like a straight line, 389a touches it like a parabola, and 5077a flattens like a cubic.
              Second chart: the same information as a slope. If L vanishes to order r, then |L(E, 1 + h)| shrinks like h
              <sup>r</sup>, a line of slope r on logarithmic axes. {allDone ? 'The order of vanishing in the table is numerical: the derivatives below it are smaller than 10⁻⁸. Where it equals the rank, both turn emerald.' : 'Computing…'}
            </DemoNote>
          </>
        )}

        {view === 'experiment' && (
          <>
            <div className="flex flex-wrap gap-2">
              <ActionButton
                primary
                onClick={() => {
                  if (!experimentOn && current && current.done >= current.primes.length) run.current = null;
                  setExperimentOn(!experimentOn);
                  setTick((t) => t + 1);
                }}
              >
                {experimentOn ? 'Pause' : current && current.done >= current.primes.length ? 'Run again' : 'Play'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  run.current = null;
                  setExperimentOn(false);
                  setTick((t) => t + 1);
                }}
              >
                Reset
              </ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={formatCount(xNow)} label="X: the largest prime counted so far" tone="amber" />
              <DemoStat value={formatCount(current?.done ?? 0)} label="primes used, each one a count of points on four curves" tone="amber" />
              <DemoStat
                value={windowNow ? `${formatCount(windowNow[0])} – ${formatCount(windowNow[1])}` : '—'}
                label="range of X the slopes are fitted over"
                tone="violet"
              />
              <DemoStat value="0, 1, 2, 3" label="the ranks: what the slopes should approach" tone="emerald" />
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full whitespace-nowrap text-right text-xs tabular-nums">
                <thead className="text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-3 py-1.5 text-left font-medium">Curve</th>
                    <th className="px-3 py-1.5 font-medium">Rank</th>
                    <th className="px-3 py-1.5 font-medium text-amber-400">
                      Product of N<sub>p</sub> / p so far
                    </th>
                    <th className="px-3 py-1.5 font-medium text-amber-400">Fitted slope</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {RANK_CURVES.map((info, c) => {
                    const fit = fits?.[c];
                    const product = current && current.done > 0 ? Math.exp(current.logProducts[c][current.done - 1]) : null;
                    return (
                      <tr key={info.label} className="border-b last:border-b-0">
                        <td className="px-3 py-1 text-left">
                          <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${info.swatch}`} />
                          <span className={info.text}>{info.label}</span>
                        </td>
                        <td className="px-3 py-1">{info.rank}</td>
                        <td className="px-3 py-1">{product === null ? '—' : formatFixed(product, product < 100 ? 3 : 1)}</td>
                        <td className="px-3 py-1 font-bold text-amber-400">{fit && Number.isFinite(fit.slope) ? formatFixed(fit.slope, 2) : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <DemoNote>
              For each prime p of good reduction, count the points N<sub>p</sub> of the curve modulo p and multiply the
              running product by N<sub>p</sub> / p. No L-function is used here, only counting. Birch and
              Swinnerton-Dyer saw that the product grows like a constant times (log X)<sup>r</sup> with r the rank,
              which on these axes is a line of slope r. The dashed lines are least-squares fits over the last stretch
              of X. The fitted slopes wobble as X grows and settle slowly: expect them near 0, 1, 2 and 3, not on them.
            </DemoNote>
          </>
        )}

        {view === 'points' && (
          <>
            <OptionGroup<string>
              aria-label="Curve"
              value={pointCurve}
              onValueChange={(v) => {
                setPointCurve(v);
                setCount(v === '11a' ? 5 : 6);
              }}
              options={RANK_CURVES.map((info) => ({ value: info.label, label: `${info.label} (rank ${info.rank})` }))}
            />
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <LabeledSlider label="Multiples of P shown" value={n} displayValue={`P … ${n}P`} min={1} max={setup.max} onValueChange={setCount} />
              <div className="flex flex-wrap gap-2">
                <ActionButton primary disabled={n >= setup.max} onClick={() => setCount(n + 1)}>
                  Add P again
                </ActionButton>
                <ActionButton onClick={() => setCount(1)}>Reset</ActionButton>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DemoStat
                value={currentPoint ? formatFraction(currentPoint.x, 14) : '∞'}
                label={currentPoint ? `x-coordinate of ${n}P` : `${n}P is the point at infinity`}
                tone="amber"
              />
              <DemoStat
                value={currentPoint ? digitCount(currentPoint.x.den) : '—'}
                label={`digits in the denominator of x(${n}P)`}
                tone="amber"
              />
              <DemoStat value={`${visible} of ${n}`} label="of these multiples lie inside the window drawn" tone="violet" className="col-span-2 sm:col-span-1" />
            </div>
            <DemoCallout tone="amber">
              <span className="font-mono">{getCurve(pointCurve).equation}</span>, starting from P = ({setup.start[0]},{' '}
              {setup.start[1]}). {setup.story}
            </DemoCallout>
            <div className="max-h-56 overflow-auto rounded-lg border">
              <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
                <thead className="sticky top-0 bg-card text-muted-foreground">
                  <tr className="border-b">
                    <th className="px-3 py-1.5 text-left font-medium">Point</th>
                    <th className="px-3 py-1.5 font-medium">x</th>
                    <th className="px-3 py-1.5 font-medium">y</th>
                    <th className="px-3 py-1.5 text-left font-medium">Digits in the denominator of x</th>
                  </tr>
                </thead>
                <tbody>
                  {multiples.slice(0, n).map((Q, i) => {
                    const digits = Q ? digitCount(Q.x.den) : 0;
                    return (
                      <tr key={i} className="border-b last:border-b-0">
                        <td className="px-3 py-1 text-left text-muted-foreground">{i === 0 ? 'P' : `${i + 1}P`}</td>
                        <td className="px-3 py-1 text-amber-400">{Q ? formatFraction(Q.x, 20) : '∞'}</td>
                        <td className="px-3 py-1 text-amber-400">{Q ? formatFraction(Q.y, 20) : '∞'}</td>
                        <td className="px-3 py-1 text-left">
                          <span className="inline-block h-2 rounded-sm bg-amber-400/70 align-middle" style={{ width: Math.min(160, digits * 4) }} />
                          <span className="ml-2 text-muted-foreground">{Q ? digits : '—'}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <DemoNote>
              White: the real points of the curve. Amber dots: rational points, the multiples of P, computed in exact
              fractions. To add P to a point, draw the line through the two (violet; the tangent when doubling), find
              where it meets the curve a third time (open circle) and reflect. A whole number counts as having a
              one-digit denominator. Long fractions are shortened in the middle.
            </DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
