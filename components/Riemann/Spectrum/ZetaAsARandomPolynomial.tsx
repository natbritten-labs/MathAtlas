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
import { findRoot, makeRng } from '@/lib/rh/numerics';
import { primesUpTo } from '@/lib/rh/primes';
import { fastZ, riemannSiegelTerms } from '@/lib/rh/riemann-siegel';
import {
  advanceMomentRun,
  arithmeticFactor,
  characteristicAbs,
  eigenangles,
  fourthMomentPrediction,
  haarUnitary,
  keatingSnaithConstant,
  logAbsCharacteristic,
  logDetVariance,
  makeMomentRun,
  matchingMatrixSize,
  meanAndVariance,
  momentLeadingTerm,
  sampleLogAbsZeta,
  secondMomentPrediction,
  selbergVariance,
  type MomentRun,
} from '@/lib/rh/spectrum';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';

/**
 * Keating and Snaith's model: ζ(½ + it) near height T behaves like the
 * characteristic polynomial of a random unitary matrix of size N = ln(T/2π).
 * Three views: one matrix beside one stretch of the critical line; the
 * distribution of ln|ζ| against Selberg's Gaussian and against matrices;
 * and the second and fourth moments of |ζ|.
 */

type View = 'match' | 'size' | 'moments';
const VIEWS: { value: View; label: string }[] = [
  { value: 'match', label: 'A matrix beside zeta' },
  { value: 'size', label: 'How big zeta gets' },
  { value: 'moments', label: 'Moments' },
];

const TWO_PI = 2 * Math.PI;
/** Above N = 20 the matching height is past 3 × 10⁹, where one value of ζ costs over 20,000 terms. */
const MAX_MATCHED_N = 20;
const SAMPLES_PER_SPACING = 24;

const HEIGHTS = [
  { value: 3, label: 'T = 10³' },
  { value: 4, label: '10⁴' },
  { value: 5, label: '10⁵' },
  { value: 6, label: '10⁶' },
  { value: 7, label: '10⁷' },
];
const SAMPLE_TARGET = 4000;
const BIN_FROM = -5;
const BIN_TO = 4;
const BIN_WIDTH = 0.25;
const BINS = Math.round((BIN_TO - BIN_FROM) / BIN_WIDTH);

const MOMENT_HEIGHTS = [
  { value: 3, label: 'up to T = 10³' },
  { value: 4, label: '10⁴' },
  { value: 5, label: '10⁵ (about ten seconds)' },
];
const POWERS = [
  { value: 1, label: 'Second moment: |ζ|²' },
  { value: 2, label: 'Fourth moment: |ζ|⁴' },
];

const MOMENT_ROWS = [
  { k: 1, status: 'Proved: Hardy and Littlewood, 1918' },
  { k: 2, status: 'Proved: Ingham, 1926' },
  { k: 3, status: 'Conjecture: Conrey and Ghosh, 1998' },
  { k: 4, status: 'Conjecture: Conrey and Gonek, 2001' },
];

const STRIP_MARGIN = { left: 44, right: 12 };

function factorial(n: number): number {
  let value = 1;
  for (let i = 2; i <= n; i++) value *= i;
  return value;
}

interface Stretch {
  key: string;
  from: number;
  length: number;
  values: Float64Array;
  next: number;
}

interface Samples {
  key: string;
  zeta: Float64Array;
  matrix: Float64Array;
  n: number;
  zetaRng: ReturnType<typeof makeRng>;
  matrixRng: ReturnType<typeof makeRng>;
}

interface Moments {
  key: number;
  run: MomentRun;
  t: number[];
  second: number[];
  fourth: number[];
  nextRecord: number;
  nextDecade: number;
}

function histogram(values: Float64Array, n: number): number[] {
  const out = new Array<number>(BINS).fill(0);
  for (let i = 0; i < n; i++) {
    const b = Math.floor((values[i] - BIN_FROM) / BIN_WIDTH);
    if (b >= 0 && b < BINS) out[b] += 1 / (n * BIN_WIDTH);
  }
  return out;
}

export function ZetaAsARandomPolynomial() {
  const [view, setView] = useState<View>('match');
  const [N, setN] = useState(12);
  const [seed, setSeed] = useState(1);
  const [hop, setHop] = useState(0);
  const [logT, setLogT] = useState(5);
  const [resample, setResample] = useState(0);
  const [momentLog, setMomentLog] = useState(3);
  const [power, setPower] = useState(1);
  const [factors, setFactors] = useState<number[] | null>(null);
  const [, setTick] = useState(0);
  const stretch = useRef<Stretch | null>(null);
  const samples = useRef<Samples | null>(null);
  const moments = useRef<Moments | null>(null);

  useEffect(() => {
    const primes = primesUpTo(100_000);
    setFactors([1, 2, 3, 4].map((k) => arithmeticFactor(k, primes)));
  }, []);

  // ---- View 1: one matrix, one stretch of the critical line --------------------------------------------------
  const angles = useMemo(() => eigenangles(haarUnitary(N, makeRng(1000 * seed + N))), [N, seed]);
  const matrixCurve = useMemo(() => {
    const points = SAMPLES_PER_SPACING * N;
    const out = new Float64Array(points + 1);
    for (let i = 0; i <= points; i++) out[i] = characteristicAbs(angles, (TWO_PI * i) / points);
    return out;
  }, [angles, N]);

  const matchedN = Math.min(N, MAX_MATCHED_N);
  const stretchFrom = TWO_PI * Math.exp(matchedN) + 40 * hop;
  // N mean spacings of zeros at this height.
  const stretchLength = (N * TWO_PI) / matchingMatrixSize(stretchFrom);
  const stretchKey = `${N}:${hop}`;
  const stretchPoints = SAMPLES_PER_SPACING * N + 1;
  if (!stretch.current || stretch.current.key !== stretchKey) {
    stretch.current = { key: stretchKey, from: stretchFrom, length: stretchLength, values: new Float64Array(stretchPoints), next: 0 };
  }
  const line = stretch.current;
  useChunkedLoop(
    (budgetMs) => {
      const s = stretch.current;
      if (!s) return false;
      const start = performance.now();
      while (s.next < s.values.length && performance.now() - start < budgetMs) {
        s.values[s.next] = fastZ(s.from + (s.length * s.next) / (s.values.length - 1));
        s.next++;
      }
      setTick((t) => t + 1);
      return s.next < s.values.length;
    },
    view === 'match' && line.next < line.values.length,
    { budgetMs: 10 },
  );
  const lineDone = line.next >= line.values.length;
  const lineZeros = useMemo(() => {
    if (!lineDone) return [];
    const out: number[] = [];
    const at = (i: number) => line.from + (line.length * i) / (line.values.length - 1);
    for (let i = 1; i < line.values.length; i++) {
      if (line.values[i - 1] * line.values[i] < 0) out.push(findRoot(fastZ, at(i - 1), at(i), 1e-9));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineDone, stretchKey]);

  let matrixMax = 0;
  for (let i = 0; i < matrixCurve.length; i++) matrixMax = Math.max(matrixMax, matrixCurve[i]);
  let lineMax = 0;
  for (let i = 0; i < line.next; i++) lineMax = Math.max(lineMax, Math.abs(line.values[i]));
  const sharedMax = 1.08 * Math.max(matrixMax, lineMax, 1);

  const circleRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const outer = Math.min(width, height) / 2 - 10;
      const R = outer * 0.5;
      const scale = (outer - R) / sharedMax;
      // |det(I − U e^(−iφ))| as distance outside the circle.
      ctx.beginPath();
      const points = matrixCurve.length - 1;
      for (let i = 0; i <= points; i++) {
        const phi = (TWO_PI * i) / points;
        const r = R + scale * matrixCurve[i];
        const x = cx + r * Math.cos(phi);
        const y = cy - r * Math.sin(phi);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = INK.smoothSoft;
      ctx.fill();
      ctx.strokeStyle = INK.smooth;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TWO_PI);
      ctx.fillStyle = INK.background;
      ctx.fill();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.stroke();
      for (const a of angles) disc(ctx, cx + R * Math.cos(a), cy - R * Math.sin(a), N > 24 ? 2.5 : 3.5, INK.smooth);
      label(ctx, `${N} eigenvalues`, cx, cy - 8, INK.text, 'center');
      label(ctx, 'on the unit circle', cx, cy + 8, INK.dim, 'center');
    },
    [angles, matrixCurve, sharedMax, N, view],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const half = height / 2;
      const yTicks = niceTicks(0, sharedMax, 3);
      const top = makePlot(width, height, [0, N], [0, sharedMax], { ...STRIP_MARGIN, top: 20, bottom: half + 8 });
      const bottom = makePlot(width, height, [0, N], [0, sharedMax], { ...STRIP_MARGIN, top: half + 20, bottom: 34 });
      const xTicks = niceTicks(0, N, width < 480 ? 4 : 8);
      drawAxes(ctx, top, xTicks, yTicks, { fmtX: () => '', fmtY: (v) => sig(v, 2) });
      drawAxes(ctx, bottom, xTicks, yTicks, { xLabel: 'distance along the circle or the line, in mean spacings', fmtY: (v) => sig(v, 2) });
      const matrixPoints: [number, number][] = [];
      for (let i = 0; i < matrixCurve.length; i++) matrixPoints.push([(N * i) / (matrixCurve.length - 1), matrixCurve[i]]);
      drawCurve(ctx, top, matrixPoints, INK.smooth, 1.8);
      for (const a of angles) disc(ctx, top.x((N * a) / TWO_PI), top.y(0), 3, INK.smooth);
      label(ctx, `|det(I − U e^{−iφ})|, a random ${N} × ${N} unitary matrix`, top.left + 6, top.top - 9, INK.smooth);
      const linePoints: [number, number][] = [];
      for (let i = 0; i < line.next; i++) linePoints.push([(N * i) / (line.values.length - 1), Math.abs(line.values[i])]);
      drawCurve(ctx, bottom, linePoints, INK.computed, 1.8);
      for (const z of lineZeros) disc(ctx, bottom.x((N * (z - line.from)) / line.length), bottom.y(0), 3, INK.zero);
      label(ctx, `|ζ(½ + it)| from t = ${grouped(line.from)}`, bottom.left + 6, bottom.top - 9, INK.computed);
    },
    [matrixCurve, angles, line.next, lineZeros.length, sharedMax, N, stretchKey, view],
  );

  // ---- View 2: the distribution of ln|ζ| ---------------------------------------------------------------------
  const T = 10 ** logT;
  // The density of zeros averaged over [T, 2T]: the mean of ln(t/2π) there is ln(T/2π) + 2 ln 2 − 1.
  const sizeN = Math.round(matchingMatrixSize(T) + 2 * Math.LN2 - 1);
  const sampleKey = `${logT}:${resample}`;
  if (!samples.current || samples.current.key !== sampleKey) {
    samples.current = {
      key: sampleKey,
      zeta: new Float64Array(SAMPLE_TARGET),
      matrix: new Float64Array(SAMPLE_TARGET),
      n: 0,
      zetaRng: makeRng(17 + 31 * resample + logT),
      matrixRng: makeRng(5 + 77 * resample + logT),
    };
  }
  const drawn = samples.current;
  useChunkedLoop(
    (budgetMs) => {
      const s = samples.current;
      if (!s) return false;
      const start = performance.now();
      while (s.n < SAMPLE_TARGET && performance.now() - start < budgetMs) {
        s.zeta[s.n] = sampleLogAbsZeta(T, s.zetaRng);
        s.matrix[s.n] = logAbsCharacteristic(haarUnitary(sizeN, s.matrixRng));
        s.n++;
      }
      setTick((t) => t + 1);
      return s.n < SAMPLE_TARGET;
    },
    view === 'size' && drawn.n < SAMPLE_TARGET,
    { budgetMs: 10 },
  );
  const zetaStats = drawn.n > 1 ? meanAndVariance(drawn.zeta, drawn.n) : { mean: NaN, variance: NaN };
  const matrixStats = drawn.n > 1 ? meanAndVariance(drawn.matrix, drawn.n) : { mean: NaN, variance: NaN };
  const selberg = selbergVariance(T);
  const exactMatrix = logDetVariance(sizeN);

  const sizeRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [BIN_FROM, BIN_TO], [0, 0.5], { left: 44, right: 12, top: 16, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(BIN_FROM, BIN_TO, 9), [0, 0.1, 0.2, 0.3, 0.4, 0.5], {
        xLabel: 'ln|ζ(½ + it)|   or   ln|det(I − U)|',
        fmtY: (v) => fixed(v, 1),
      });
      if (drawn.n > 0) {
        const zetaBins = histogram(drawn.zeta, drawn.n);
        ctx.fillStyle = INK.computedSoft;
        ctx.strokeStyle = INK.computed;
        ctx.lineWidth = 1;
        zetaBins.forEach((density, b) => {
          const x0 = plot.x(BIN_FROM + b * BIN_WIDTH);
          const x1 = plot.x(BIN_FROM + (b + 1) * BIN_WIDTH);
          const y = plot.y(Math.min(density, 0.5));
          ctx.fillRect(x0, y, x1 - x0 - 1, plot.y(0) - y);
          ctx.strokeRect(x0, y, x1 - x0 - 1, plot.y(0) - y);
        });
        const matrixBins = histogram(drawn.matrix, drawn.n);
        const steps: [number, number][] = [];
        matrixBins.forEach((density, b) => {
          steps.push([BIN_FROM + b * BIN_WIDTH, density], [BIN_FROM + (b + 1) * BIN_WIDTH, density]);
        });
        drawCurve(ctx, plot, steps, INK.smooth, 2);
      }
      const gaussian: [number, number][] = [];
      for (let x = BIN_FROM; x <= BIN_TO + 1e-9; x += 0.05) {
        gaussian.push([x, Math.exp((-x * x) / (2 * selberg)) / Math.sqrt(TWO_PI * selberg)]);
      }
      drawCurve(ctx, plot, gaussian, INK.proved, 2);
      label(ctx, 'Selberg’s limit', plot.x(0.9), plot.y(0.36), INK.proved);
    },
    [drawn.n, sampleKey, selberg, view],
  );

  // ---- View 3: moments -----------------------------------------------------------------------------------------
  const momentTarget = 10 ** momentLog;
  if (!moments.current) moments.current = { key: 0, run: makeMomentRun(), t: [], second: [], fourth: [], nextRecord: 10, nextDecade: 1000 };
  const tally = moments.current;
  useChunkedLoop(
    (budgetMs) => {
      const m = moments.current;
      if (!m) return false;
      const start = performance.now();
      while (m.run.t < momentTarget && performance.now() - start < budgetMs) {
        advanceMomentRun(m.run, 5);
        // Record every 2% in height, and at each power of ten exactly.
        const decade = m.run.t >= m.nextDecade - 1e-6;
        if (decade || m.run.t >= m.nextRecord) {
          m.t.push(m.run.t);
          m.second.push(m.run.second);
          m.fourth.push(m.run.fourth);
          if (decade) m.nextDecade *= 10;
          else m.nextRecord *= 1.02;
        }
      }
      setTick((t) => t + 1);
      return m.run.t < momentTarget;
    },
    view === 'moments' && tally.run.t < momentTarget,
    { budgetMs: 10 },
  );
  const reached = Math.min(tally.run.t, momentTarget);
  // The last recorded height at or below the chosen one.
  let lastIndex = -1;
  for (let i = 0; i < tally.t.length && tally.t[i] <= momentTarget * 1.0001; i++) lastIndex = i;
  const measured = lastIndex >= 0 ? (power === 1 ? tally.second[lastIndex] : tally.fourth[lastIndex]) : NaN;
  const atT = lastIndex >= 0 ? tally.t[lastIndex] : NaN;
  const full = power === 1 ? secondMomentPrediction(atT) : fourthMomentPrediction(atT);
  const leading = momentLeadingTerm(power === 1 ? 1 : 2, atT);

  const momentRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, momentLog], [0.4, 1.6], { left: 44, right: 12, top: 16, bottom: 38 });
      const ticks: number[] = [];
      for (let e = 1; e <= momentLog; e++) ticks.push(e);
      drawAxes(ctx, plot, ticks, [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6], {
        xLabel: 'T (logarithmic)',
        fmtX: (v) => `10^${v}`,
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[1, 1], [momentLog, 1]], INK.axis, 1.2);
      const againstFull: [number, number][] = [];
      const againstLeading: [number, number][] = [];
      for (let i = 0; i <= lastIndex; i++) {
        const t = tally.t[i];
        const value = power === 1 ? tally.second[i] : tally.fourth[i];
        againstFull.push([Math.log10(t), value / (power === 1 ? secondMomentPrediction(t) : fourthMomentPrediction(t))]);
        againstLeading.push([Math.log10(t), value / momentLeadingTerm(power === 1 ? 1 : 2, t)]);
      }
      drawCurve(ctx, plot, againstLeading, INK.smooth, 1.8, [5, 4]);
      drawCurve(ctx, plot, againstFull, INK.proved, 2);
      if (againstFull.length > 4) {
        const [lx, ly] = againstLeading[againstLeading.length - 1];
        label(ctx, 'computed ÷ leading term', plot.x(lx) - 6, plot.y(ly) + (ly < 1 ? 13 : -13), INK.smooth, 'right');
        const [fx, fy] = againstFull[againstFull.length - 1];
        label(ctx, 'computed ÷ full main term', plot.x(fx) - 6, plot.y(fy) + (ly < 1 ? -13 : 13), INK.proved, 'right');
      }
    },
    [lastIndex, power, momentLog, view],
  );

  const matchStory =
    N > MAX_MATCHED_N
      ? `A matrix of size ${N} matches the density of zeros at height 2πe^${N} ≈ ${sig(TWO_PI * Math.exp(N), 2)}, which this browser cannot reach: one value of ζ there would take ${sig(Math.sqrt(Math.exp(N)), 2)} terms and more digits than double precision has. The lower strip stays at the matching height for N = ${MAX_MATCHED_N} and shows ${N} mean spacings of it.`
      : `The matrix has ${N} eigenvalues around the circle; the stretch of the critical line starting at t = ${grouped(line.from)}, where ln(t/2π) = ${fixed(matchingMatrixSize(line.from), 1)}, is ${N} mean spacings long and holds ${lineDone ? lineZeros.length : '…'} zeros. In both strips the zeros keep their distance from one another, and the tall peaks stand in the widest gaps. The largest value is ${sig(matrixMax, 3)} for the matrix and ${lineDone ? sig(lineMax, 3) : '…'} for ζ. Press “New matrix” a few times: no single matrix imitates zeta, but their statistics do.`;

  const sizeStory =
    drawn.n < 200
      ? 'Sampling…'
      : `ln|ζ(½ + it)| at ${grouped(drawn.n)} random heights between T and 2T has variance ${fixed(zetaStats.variance, 2)}. Selberg’s theorem gives ½ ln ln T = ${fixed(selberg, 2)} in the limit, which is ${fixed(zetaStats.variance / selberg, 1)} times too small here: the theorem’s error shrinks only like 1/√(ln ln T), and ln ln T is ${fixed(Math.log(Math.log(T)), 2)}. Random ${sizeN} × ${sizeN} unitary matrices give exactly ${fixed(exactMatrix, 2)} (${fixed(matrixStats.variance, 2)} in this sample), and their histogram has the same lopsided shape as zeta’s, with a long tail on the left where a zero is close by.`;

  const momentStory = !Number.isFinite(measured)
    ? 'Integrating…'
    : power === 1
      ? `Up to T = ${grouped(atT)} the integral of |ζ|² is ${sig(measured, 5)}. The full main term T ln(T/2π) + (2γ − 1)T gives ${sig(full, 5)}, a ratio of ${fixed(measured / full, 4)}; the leading term T ln T alone gives ${sig(leading, 5)}, a ratio of ${fixed(measured / leading, 3)}. The leading term is right in the limit and ${fixed(100 * (leading / measured - 1), 0)}% too large here, because the next term is smaller only by a factor of ln T.`
      : `Up to T = ${grouped(atT)} the integral of |ζ|⁴ is ${sig(measured, 5)}. The integral of the degree-four polynomial gives ${sig(full, 5)}, a ratio of ${fixed(measured / full, 4)}; the leading term (T/2π²) ln⁴ T alone gives ${sig(leading, 5)}, a ratio of ${fixed(measured / leading, 3)}. Four lower-order terms, each smaller only by a power of ln T, make up the difference.`;

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What the demo shows" />
      </div>

      {view === 'match' && (
        <div className="grid md:grid-cols-[260px_1fr]" style={{ background: INK.background }}>
          <canvas
            ref={circleRef}
            className="h-[240px] w-full md:h-[360px]"
            role="img"
            aria-label={`The ${N} eigenvalues of a random unitary matrix on the unit circle, with the size of its characteristic polynomial drawn as distance outside the circle`}
          />
          <canvas
            ref={stripRef}
            className="h-[360px] w-full"
            role="img"
            aria-label={`Two curves on the same scale: the size of the characteristic polynomial of a random ${N} by ${N} unitary matrix around the circle, and the size of zeta along ${N} mean spacings of the critical line from t = ${grouped(line.from)}`}
          />
        </div>
      )}
      {view === 'size' && (
        <div style={{ background: INK.background }}>
          <canvas
            ref={sizeRef}
            className="h-[340px] w-full sm:h-[380px]"
            role="img"
            aria-label={`Histogram of the logarithm of the size of zeta at random heights between ${grouped(T)} and ${grouped(2 * T)}, against the same for random ${sizeN} by ${sizeN} unitary matrices and Selberg's Gaussian limit`}
          />
        </div>
      )}
      {view === 'moments' && (
        <div style={{ background: INK.background }}>
          <canvas
            ref={momentRef}
            className="h-[320px] w-full sm:h-[360px]"
            role="img"
            aria-label={`The computed ${power === 1 ? 'second' : 'fourth'} moment of zeta on the critical line divided by its full main term and by its leading term alone, for T up to ${grouped(momentTarget)}`}
          />
        </div>
      )}

      <DemoControls>
        {view === 'match' && (
          <>
            {!lineDone && (
              <Progress fraction={line.next / line.values.length} name="Values of zeta computed">
                computing ζ: {line.next} of {line.values.length} values
              </Progress>
            )}
            <LabeledSlider label="Matrix size N" value={N} displayValue={`N = ${N}`} min={4} max={40} step={1} onValueChange={setN} />
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
                New matrix
              </ActionButton>
              <ActionButton onClick={() => setHop((h) => h + 1)}>Another stretch of zeta</ActionButton>
              <ActionButton
                onClick={() => {
                  setSeed(1);
                  setHop(0);
                  setN(12);
                }}
              >
                Reset
              </ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={N} label="eigenvalues on the circle" tone="blue" />
              <DemoStat value={lineDone ? lineZeros.length : '—'} label={`zeros of ζ in ${N} mean spacings`} />
              <DemoStat value={sig(line.from, 3)} label="height t of the stretch" tone="emerald" />
              <DemoStat value={grouped(riemannSiegelTerms(line.from))} label="terms in each value of ζ there" tone="emerald" />
            </div>
            <DemoCallout>{matchStory}</DemoCallout>
            <Legend>
              <Key colour={INK.smooth}>a random unitary matrix: eigenvalues and characteristic polynomial</Key>
              <Key colour={INK.computed}>|ζ(½ + it)|, computed here</Key>
              <Key colour={INK.zero}>its zeros</Key>
            </Legend>
            <DemoNote>
              The matrix is drawn from Haar measure: a matrix of complex Gaussians is factored as QR and the phases of
              R’s diagonal are moved into Q. Its eigenvalues are found the way zeros of zeta are, as sign changes of a
              real function. Both strips are {N} mean spacings long and share one vertical scale. The height is chosen
              so that ln(t/2π) = N, up to N = {MAX_MATCHED_N} (t ≈ 3 × 10⁹); ζ is computed by the Riemann–Siegel
              formula. The model is a conjecture about statistics, proposed by Keating and Snaith in 2000; nothing
              ties a particular matrix to a particular stretch of the line.
            </DemoNote>
          </>
        )}

        {view === 'size' && (
          <>
            {drawn.n < SAMPLE_TARGET && (
              <Progress fraction={drawn.n / SAMPLE_TARGET} name="Samples drawn">
                sampling: {grouped(drawn.n)} of {grouped(SAMPLE_TARGET)}
              </Progress>
            )}
            <div>
              <div className="mb-1 text-xs text-muted-foreground">Heights sampled: t random between T and 2T (10⁷ is the cap)</div>
              <OptionGroup options={HEIGHTS} value={logT} onValueChange={setLogT} aria-label="Height T" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={() => setResample((r) => r + 1)}>
                Sample again
              </ActionButton>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={Number.isFinite(zetaStats.variance) ? fixed(zetaStats.variance, 2) : '—'} label="variance of ln|ζ|, sampled" tone="emerald" />
              <DemoStat value={fixed(exactMatrix, 2)} label={`matrices of size N = ${sizeN}, exact`} tone="blue" />
              <DemoStat value={fixed(selberg, 2)} label="Selberg’s limit, ½ ln ln T" tone="teal" />
              <DemoStat value={Number.isFinite(zetaStats.mean) ? fixed(zetaStats.mean, 2) : '—'} label="mean of ln|ζ| (limit: 0)" tone="emerald" />
            </div>
            <DemoCallout>{sizeStory}</DemoCallout>
            <Legend>
              <Key colour={INK.computed}>ln|ζ(½ + it)| at random heights</Key>
              <Key colour={INK.smooth}>ln|det(I − U)| for random unitary matrices</Key>
              <Key colour={INK.proved}>the Gaussian of Selberg’s theorem</Key>
            </Legend>
            <DemoNote>
              Selberg’s central limit theorem (1946) is proved without assuming the hypothesis: as T → ∞, ln|ζ(½ + it)|
              divided by √(½ ln ln T) tends to a standard Gaussian. For the matrices, the mean is exactly 0 and the
              variance exactly ½ ∑ ψ′(j) over j = 1 … N, with ψ′ the trigamma function, which is ½(ln N + 1 + γ) for
              large N; N is ln(t/2π) averaged over the heights sampled. Each sample of ζ uses the Riemann–Siegel
              formula, about √(t/2π) terms. The bins are {BIN_WIDTH} wide.
            </DemoNote>
          </>
        )}

        {view === 'moments' && (
          <>
            {tally.run.t < momentTarget && (
              <Progress fraction={reached / momentTarget} name="Height reached by the integral">
                integrating: t = {grouped(reached)} of {grouped(momentTarget)}
              </Progress>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <OptionGroup options={POWERS} value={power} onValueChange={setPower} aria-label="Which moment" />
            </div>
            <div>
              <div className="mb-1 text-xs text-muted-foreground">Integrate |ζ(½ + it)| along the critical line (10⁵ is the cap)</div>
              <OptionGroup options={MOMENT_HEIGHTS} value={momentLog} onValueChange={setMomentLog} aria-label="How far to integrate" />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={Number.isFinite(measured) ? sig(measured / atT, 4) : '—'} label={`mean of |ζ|${power === 1 ? '²' : '⁴'} up to T, computed`} tone="emerald" />
              <DemoStat value={Number.isFinite(measured) ? sig(full / atT, 4) : '—'} label="full main term ÷ T" tone="teal" />
              <DemoStat value={Number.isFinite(measured) ? sig(leading / atT, 4) : '—'} label="leading term ÷ T" tone="blue" />
              <DemoStat value={Number.isFinite(measured) ? fixed(measured / full, 4) : '—'} label="computed ÷ full main term" tone="teal" />
            </div>
            <DemoCallout>{momentStory}</DemoCallout>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Mean of</th>
                    <th className="py-1 pr-3 font-medium">Grows like</th>
                    <th className="py-1 pr-3 font-medium">
                      Matrix constant g<sub>k</sub>
                    </th>
                    <th className="py-1 pr-3 font-medium">
                      Prime factor a<sub>k</sub>
                    </th>
                    <th className="py-1 pr-3 font-medium">Coefficient</th>
                    <th className="py-1 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {MOMENT_ROWS.map(({ k, status }) => {
                    const g = keatingSnaithConstant(k);
                    const a = factors ? factors[k - 1] : NaN;
                    return (
                      <tr key={k} className="border-t">
                        <td className="py-1 pr-3">
                          |ζ|<sup>{2 * k}</sup>
                        </td>
                        <td className="py-1 pr-3">
                          {k === 1 ? 'ln T' : <>ln<sup>{k * k}</sup> T</>}
                        </td>
                        <td className="py-1 pr-3">{grouped(g)}</td>
                        <td className="py-1 pr-3">{Number.isFinite(a) ? sig(a, 4) : '…'}</td>
                        <td className="py-1 pr-3">{Number.isFinite(a) ? sig((a * g) / factorial(k * k), 3) : '…'}</td>
                        <td className="py-1 font-sans">{status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Legend>
              <Key colour={INK.proved}>computed integral ÷ the proved main term with all its lower-order terms</Key>
              <Key colour={INK.smooth} dashed>
                computed integral ÷ the leading term alone
              </Key>
            </Legend>
            <DemoNote>
              The integrals of |ζ(½ + it)|² and |ζ(½ + it)|⁴ from 0 to T, by Simpson’s rule with step 0.04. Second
              moment: T ln(T/2π) + (2γ − 1)T. Fourth moment: the integral of a polynomial of degree four in ln(t/2π)
              whose leading coefficient is 1/(2π²); that such a polynomial gives the main term was proved by
              Heath-Brown in 1979, and its coefficients are as printed by Conrey, Farmer, Keating, Rubinstein and
              Snaith (2005). In the table, the conjectured mean of |ζ|<sup>2k</sup> is a<sub>k</sub> g<sub>k</sub>/(k²)!
              times ln<sup>k²</sup> T: g<sub>k</sub> is computed from Keating and Snaith’s formula for random matrices
              and a<sub>k</sub> from a product over the primes up to 100,000. For k = 3 and 4 nothing is proved, and
              the browser cannot test them: the lower-order terms would swamp the leading one at any height it can
              reach.
            </DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
