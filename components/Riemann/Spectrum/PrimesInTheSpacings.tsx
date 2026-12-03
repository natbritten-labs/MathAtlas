'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  gueNumberVariance,
  makePairSpectrum,
  makePrimeSide,
  montgomeryF,
  montgomeryPrediction,
  numberVariance,
  primeSideF,
  stepPairSpectrum,
  unfoldZeros,
  type PairSpectrum,
  type PrimeSide,
} from '@/lib/rh/spectrum';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped, hairline, useZeros } from '../Explicit/shared';

/**
 * Montgomery's function F(α), computed from every pair of the zeros this
 * browser has found, against the sum over prime powers that his proof turns
 * it into; and the number variance of the same zeros against random matrices.
 */

type View = 'pairs' | 'variance';
const VIEWS: { value: View; label: string }[] = [
  { value: 'pairs', label: 'Pairs of zeros: F(α)' },
  { value: 'variance', label: 'Long range: number variance' },
];

const COUNTS = [
  { value: 2000, label: '2,000 zeros' },
  { value: 5000, label: '5,000' },
  { value: 10000, label: '10,000' },
];

/** The prime-power sums are sieved this far; the largest x needed is T ≈ 10⁴. */
const SIEVE_LIMIT = 200_000;
const ALPHA_MAX = 2;
const ALPHA_STEP = 0.004;
const Y_MAX = 1.5;
const MARGIN = { left: 44, right: 14, top: 16, bottom: 38 };

/** Window lengths for the number variance: 0.1 to 40 mean spacings, evenly in ln L. */
const LENGTHS = Array.from({ length: 80 }, (_, i) => 0.1 * 400 ** (i / 79));
const L_TICKS = [0.1, 0.3, 1, 3, 10, 30];

export function PrimesInTheSpacings() {
  const [view, setView] = useState<View>('pairs');
  const [count, setCount] = useState(2000);
  const [showPrimes, setShowPrimes] = useState(true);
  const [showAsymptotic, setShowAsymptotic] = useState(true);
  const [picked, setPicked] = useState(0.3);
  const [primes, setPrimes] = useState<PrimeSide | null>(null);
  const [pairsDone, setPairsDone] = useState(0);
  const [finished, setFinished] = useState(0);
  const [variance, setVariance] = useState<{ count: number; values: number[] }>({ count: 0, values: [] });
  const work = useRef<{ count: number; spectrum: PairSpectrum } | null>(null);
  const dragging = useRef(false);

  const { zeros, found, ready } = useZeros(count);

  useEffect(() => {
    setPrimes(makePrimeSide(SIEVE_LIMIT));
  }, []);

  // Every pair of zeros, binned a few thousand pairs at a time; one Fourier transform at the end.
  useChunkedLoop(
    (budgetMs) => {
      if (!work.current || work.current.count !== count) {
        work.current = { count, spectrum: makePairSpectrum(Float64Array.from(zeros.slice(0, count)), count > 2500 ? 0.04 : 0.02) };
      }
      const { spectrum } = work.current;
      const start = performance.now();
      let done = false;
      while (!done && performance.now() - start < budgetMs) done = stepPairSpectrum(spectrum, 4);
      setPairsDone(spectrum.pairs);
      if (done) setFinished(count);
      return !done;
    },
    ready && finished !== count,
    { budgetMs: 10 },
  );

  const spectrum = finished === count && work.current?.count === count ? work.current.spectrum : null;
  const T = ready ? zeros[count - 1] : NaN;
  const totalPairs = (count * (count - 1)) / 2;

  const unfolded = useMemo(
    () => (ready ? unfoldZeros(zeros.slice(0, count)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, count],
  );

  // The number variance, a few window lengths a frame.
  const varianceValues = variance.count === count ? variance.values : [];
  useChunkedLoop(
    (budgetMs) => {
      if (!unfolded) return;
      const values = variance.count === count ? variance.values.slice() : [];
      const start = performance.now();
      while (values.length < LENGTHS.length && performance.now() - start < budgetMs) {
        values.push(numberVariance(unfolded, LENGTHS[values.length], 0.2));
      }
      setVariance({ count, values });
      return values.length < LENGTHS.length;
    },
    view === 'variance' && unfolded !== null && varianceValues.length < LENGTHS.length,
    { budgetMs: 8 },
  );

  const curves = useMemo(() => {
    if (!spectrum) return null;
    const fromZeros: [number, number][] = [];
    const fromPrimes: [number, number][] = [];
    const asymptotic: [number, number][] = [];
    for (let alpha = 0.012; alpha <= ALPHA_MAX + 1e-9; alpha += ALPHA_STEP) {
      fromZeros.push([alpha, montgomeryF(spectrum, alpha)]);
      if (alpha <= 1) asymptotic.push([alpha, montgomeryPrediction(alpha, spectrum.T)]);
      if (primes && alpha <= 1) fromPrimes.push([alpha, primeSideF(primes, alpha, spectrum.T)]);
    }
    return { fromZeros, fromPrimes, asymptotic };
  }, [spectrum, primes]);

  const diagonal = ready ? count / ((T / (2 * Math.PI)) * Math.log(T)) : NaN;
  const fPicked = spectrum ? montgomeryF(spectrum, picked) : NaN;
  const primesPicked = primes && ready && picked <= 1 ? primeSideF(primes, picked, T) : NaN;
  const xPicked = ready ? T ** picked : NaN;

  const pairsRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, ALPHA_MAX], [0, Y_MAX], MARGIN);
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], [0, 0.5, 1, 1.5], { xLabel: 'α   (the pair sum is taken at frequency α ln T)', fmtY: (v) => fixed(v, 1) });
      hairline(ctx, plot, 1, INK.axis, [2, 4]);
      // Beyond α = 1 nothing is proved: Montgomery's conjecture F = 1.
      drawCurve(ctx, plot, [[1, 1], [ALPHA_MAX, 1]], INK.open, 1.6, [6, 5]);
      label(ctx, 'conjecture: F = 1', plot.x(1.5), plot.y(1) - 10, INK.open, 'center');
      if (!curves) {
        label(ctx, 'adding up the pairs…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
        return;
      }
      if (Number.isFinite(diagonal)) {
        drawCurve(ctx, plot, [[0, diagonal], [ALPHA_MAX, diagonal]], INK.muted, 1, [2, 3]);
        label(ctx, 'each zero paired with itself', plot.left + plot.width - 4, plot.y(diagonal) + 11, INK.dim, 'right');
      }
      if (showAsymptotic) {
        drawCurve(ctx, plot, curves.asymptotic, INK.proved, 1.8);
        label(ctx, 'α + T^{−2α} ln T', plot.x(0.62), plot.y(0.62) - 26, INK.proved, 'right');
      }
      if (showPrimes && curves.fromPrimes.length) drawCurve(ctx, plot, curves.fromPrimes, INK.prime, 2.4);
      drawCurve(ctx, plot, curves.fromZeros, INK.computed, 1.6);
      if (Number.isFinite(fPicked)) {
        hairline(ctx, plot, picked, INK.accent);
        disc(ctx, plot.x(picked), plot.y(Math.min(fPicked, Y_MAX)), 4, INK.computed);
        if (showPrimes && Number.isFinite(primesPicked)) disc(ctx, plot.x(picked), plot.y(Math.min(primesPicked, Y_MAX)), 3, INK.prime);
      }
    },
    [curves, showPrimes, showAsymptotic, picked, diagonal, fPicked, primesPicked, view],
  );

  const logL = (L: number) => Math.log10(L);
  const varianceRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [logL(0.1), logL(40)], [0, 1], MARGIN);
      drawAxes(ctx, plot, L_TICKS.map(logL), niceTicks(0, 1, 5), {
        xLabel: 'window length L, in mean spacings (logarithmic)',
        fmtX: (v) => String(Math.round(10 ** v * 10) / 10),
        fmtY: (v) => fixed(v, 1),
      });
      const poisson: [number, number][] = [];
      const gue: [number, number][] = [];
      for (let i = 0; i <= 200; i++) {
        const L = 0.1 * 400 ** (i / 200);
        poisson.push([logL(L), L]);
        gue.push([logL(L), gueNumberVariance(L)]);
      }
      drawCurve(ctx, plot, poisson, INK.muted, 1.4, [3, 4]);
      label(ctx, 'independent points: L', plot.x(logL(0.62)), plot.y(0.78), INK.dim, 'right');
      drawCurve(ctx, plot, gue, INK.smooth, 2);
      label(ctx, 'random matrices (GUE)', plot.left + plot.width - 4, plot.y(gueNumberVariance(40)) - 12, INK.smooth, 'right');
      const measured: [number, number][] = varianceValues.map((v, i) => [logL(LENGTHS[i]), v]);
      drawCurve(ctx, plot, measured, INK.computed, 2);
      for (const [x, y] of measured) disc(ctx, plot.x(x), plot.y(y), 1.8, INK.computed);
      if (measured.length === LENGTHS.length) {
        label(ctx, 'the zeros', plot.left + plot.width - 4, plot.y(measured[measured.length - 1][1]) + 13, INK.computed, 'right');
      }
    },
    [varianceValues.length, count, ready, view],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const canvas = e.currentTarget;
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, [0, ALPHA_MAX], [0, Y_MAX], MARGIN);
    setPicked(Math.max(0.02, Math.min(ALPHA_MAX, Math.round(plot.xInv(px) * 100) / 100)));
  };

  const varianceAt = (L: number) => {
    if (varianceValues.length < LENGTHS.length) return NaN;
    let best = 0;
    for (let i = 1; i < LENGTHS.length; i++) if (Math.abs(LENGTHS[i] - L) < Math.abs(LENGTHS[best] - L)) best = i;
    return varianceValues[best];
  };
  const plateau = (() => {
    if (varianceValues.length < LENGTHS.length) return NaN;
    let sum = 0;
    let n = 0;
    LENGTHS.forEach((L, i) => {
      if (L >= 5) {
        sum += varianceValues[i];
        n++;
      }
    });
    return sum / n;
  })();

  const pairStory = !spectrum
    ? 'The browser is finding zeros and adding up every pair of them.'
    : picked <= 1
      ? `At α = ${fixed(picked, 2)} the sum over all ${grouped(totalPairs)} pairs of zeros gives F = ${fixed(fPicked, 3)}. The sum over prime powers, split at x = T^α ≈ ${sig(xPicked, 3)}, gives ${fixed(primesPicked, 3)}: a difference of ${sig(Math.abs(fPicked - primesPicked), 2)}. ${
          picked < 0.45
            ? 'Neither computation knows about the other. The kinks in the amber curve are individual prime powers arriving in the sum.'
            : 'The two drift apart as α approaches 1: the prime sum keeps climbing the ramp, while the pair sum cannot rise above what each zero paired with itself contributes at this height. Montgomery’s theorem says the gap closes as T grows, like 1/ln T.'
        }`
      : `At α = ${fixed(picked, 2)} the pair sum is ${fixed(fPicked, 3)}, close to the dotted level ${fixed(diagonal, 3)} that the zeros paired with themselves give alone, so the genuine pairs nearly cancel. That level tends to 1 as T grows (it is N(T)/((T/2π) ln T), and ln T is only ${fixed(Math.log(T), 1)} here). No theorem covers α > 1; that the pairs cancel is Montgomery’s conjecture.`;

  const varianceStory =
    varianceValues.length < LENGTHS.length
      ? 'Counting zeros in sliding windows…'
      : `In a window one mean spacing long, the number of zeros has variance ${fixed(varianceAt(1), 3)}; random matrices give ${fixed(gueNumberVariance(1), 3)} and independent points would give 1. Up to about half a spacing the zeros follow the matrix curve; by L = 1 they are already below it, and beyond a few spacings the variance stops growing, staying near ${fixed(plateau, 2)} while the matrix curve climbs to ${fixed(gueNumberVariance(40), 2)}. The zeros are more rigid than any random matrix at long range.`;

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What the demo shows" />
      </div>
      <div style={{ background: INK.background }}>
        {view === 'pairs' ? (
          <canvas
            ref={pairsRef}
            className="h-[340px] w-full cursor-crosshair touch-pan-y sm:h-[400px]"
            role="img"
            aria-label={`Montgomery's function F of alpha from 0 to 2, computed from ${grouped(count)} zeros, against the sum over prime powers and Montgomery's formula. At alpha ${fixed(picked, 2)} the zeros give ${fixed(fPicked, 3)}`}
            onPointerDown={(e) => {
              dragging.current = true;
              pick(e);
            }}
            onPointerMove={(e) => {
              if (dragging.current) pick(e);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerLeave={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          />
        ) : (
          <canvas
            ref={varianceRef}
            className="h-[340px] w-full sm:h-[400px]"
            role="img"
            aria-label={`The variance of the number of unfolded zeros in a window of length L, for L from 0.1 to 40, against the random matrix curve and the line for independent points. The zeros level off near ${fixed(plateau, 2)}`}
          />
        )}
      </div>

      <DemoControls>
        {(!ready || finished !== count) && (
          <Progress fraction={!ready ? found / count : pairsDone / totalPairs} name={!ready ? 'Zeros found so far' : 'Pairs of zeros added'}>
            {!ready ? `finding zeros: ${grouped(found)} of ${grouped(count)}` : `pairs: ${grouped(pairsDone)} of ${grouped(totalPairs)}`}
          </Progress>
        )}

        <div>
          <div className="mb-1 text-xs text-muted-foreground">Zeros to use (found by this browser; 10,000 is the cap and takes several seconds)</div>
          <OptionGroup options={COUNTS} value={count} onValueChange={setCount} aria-label="How many zeros to use" />
        </div>

        {view === 'pairs' && (
          <div className="flex flex-wrap items-center gap-2">
            <ToggleButton pressed={showPrimes} onPressedChange={setShowPrimes} tone="amber">
              Show the sum over prime powers
            </ToggleButton>
            <ToggleButton pressed={showAsymptotic} onPressedChange={setShowAsymptotic} tone="teal">
              Show Montgomery’s formula
            </ToggleButton>
          </div>
        )}

        {view === 'pairs' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={ready ? grouped(count) : '—'} label="zeros used" tone="emerald" />
            <DemoStat value={ready ? fixed(T, 1) : '—'} label={`T, the height of the last one (ln T = ${ready ? fixed(Math.log(T), 2) : '—'})`} />
            <DemoStat value={grouped(totalPairs)} label="pairs of zeros in the sum" />
            <DemoStat value={Number.isFinite(fPicked) ? fixed(fPicked, 3) : '—'} label={`F(${fixed(picked, 2)}) from the zeros`} tone="emerald" />
            <DemoStat value={Number.isFinite(primesPicked) ? fixed(primesPicked, 3) : '—'} label={`F(${fixed(picked, 2)}) from the primes`} tone="amber" />
            <DemoStat value={picked <= 1 && ready ? fixed(montgomeryPrediction(picked, T), 3) : '—'} label="Montgomery’s formula as T → ∞" tone="teal" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={ready ? grouped(count) : '—'} label="zeros used" tone="emerald" />
            <DemoStat value={Number.isFinite(varianceAt(1)) ? fixed(varianceAt(1), 3) : '—'} label="variance of the zeros at L = 1" tone="emerald" />
            <DemoStat value={fixed(gueNumberVariance(1), 3)} label="random matrices at L = 1" tone="blue" />
            <DemoStat value={Number.isFinite(plateau) ? fixed(plateau, 2) : '—'} label="level the zeros settle at, L ≥ 5" tone="emerald" />
          </div>
        )}

        <DemoCallout>{view === 'pairs' ? pairStory : varianceStory}</DemoCallout>

        {view === 'pairs' ? (
          <>
            <Legend>
              <Key colour={INK.computed}>F(α) from every pair of zeros</Key>
              <Key colour={INK.prime}>the same quantity from prime powers alone</Key>
              <Key colour={INK.proved}>Montgomery’s formula (a theorem, unconditional since 2026)</Key>
              <Key colour={INK.open} dashed>
                his conjecture for α &gt; 1, still open
              </Key>
            </Legend>
            <DemoNote>
              F(α) = ∑ T<sup>iα(γ − γ′)</sup> w(γ − γ′) / ((T/2π) ln T) over all pairs of zeros up to T, with w(u) = 4/(4 +
              u²). Tap or drag on the chart to choose α. The amber curve is (x<sup>−2</sup> ∑<sub>n ≤ x</sub> Λ(n)² n + x² ∑
              <sub>n &gt; x</sub> Λ(n)² n<sup>−3</sup> + x<sup>−2</sup> ⟨ln²(t/2π)⟩) / ln T with x = T<sup>α</sup>, from the
              prime powers up to {grouped(SIEVE_LIMIT)}: the mean square that the explicit formula turns the pair sum into
              in Montgomery’s proof, kept at this finite height instead of taken to its limit. The spike on the left runs
              off the top of the chart. The pair sum is done by sorting the differences γ − γ′ into bins{' '}
              {count > 2500 ? '0.04' : '0.02'} wide and taking one Fourier transform; a test checks it against the plain
              double sum. These are double-precision sums over zeros found in double precision, at heights where ln T is
              under 10: they illustrate the theorem and prove nothing.
            </DemoNote>
          </>
        ) : (
          <>
            <Legend>
              <Key colour={INK.computed}>the zeros, unfolded to mean spacing one</Key>
              <Key colour={INK.smooth}>eigenvalues of large random Hermitian matrices</Key>
              <Key colour={INK.muted} dashed>
                independent points
              </Key>
            </Legend>
            <DemoNote>
              Each zero γ is replaced by the smooth count of zeros below it, θ(γ)/π + 1, so that the mean spacing is one
              everywhere. A window of length L is slid along in steps of 0.2 and the variance of the number of zeros
              inside is recorded. The first {grouped(count)} zeros are mixed together here, from the lowest, where the
              departure from random matrices sets in soonest, to height {ready ? fixed(T, 0) : '…'}.
            </DemoNote>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
