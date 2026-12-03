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
import { isPrime } from '@/lib/langlands/arith';
import {
  eulerSeries,
  expandEulerProduct,
  localFactor,
  partialProducts,
  partialSums,
  primePowerCoefficient,
  seriesTarget,
  type EulerSeries,
  type SeriesKind,
} from '@/lib/langlands/euler-products';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { formatCount, formatFixed, formatSigned } from './shared';

/**
 * One function, built two ways. The amber path adds up a(n)/nˢ over the whole
 * numbers n ≤ X; the sky staircase multiplies the local factors at the primes
 * p ≤ X. Both head for the same dashed line, a value computed independently of
 * either. Underneath, the factors at the first few primes are multiplied out
 * as geometric series to show which whole numbers they produce.
 */

const X_MAX = 5000;
const HEIGHT = 340;
const SLIDER_STEPS = 240;
const GRID_SIZE = 60;
const EXPAND_PRIMES = [2, 3, 5, 7];
const MARGIN = { left: 56, right: 16, top: 18, bottom: 38 };

interface KindInfo {
  tab: string;
  name: string;
  minS: number;
  /** What a(n) is, for the legend. */
  coefficient: string;
}

const KINDS: Record<SeriesKind, KindInfo> = {
  zeta: { tab: 'Riemann zeta ζ(s)', name: 'ζ(s)', minS: 1.2, coefficient: '1' },
  chi4: { tab: 'Character mod 4: L(s, χ)', name: 'L(s, χ)', minS: 1, coefficient: 'χ(n)' },
  curve: { tab: 'Elliptic curve 11a: L(E, s)', name: 'L(E, s)', minS: 1.6, coefficient: 'a(n)' },
};

/** A name for the exact value when there is a closed form. */
function closedForm(kind: SeriesKind, s: number): string | null {
  const is = (v: number) => Math.abs(s - v) < 1e-9;
  if (kind === 'zeta') return is(2) ? 'π²/6' : is(4) ? 'π⁴/90' : null;
  if (kind === 'chi4') return is(1) ? 'π/4' : is(2) ? 'Catalan’s constant' : is(3) ? 'π³/32' : null;
  return null;
}

function sliderToX(v: number): number {
  return Math.max(1, Math.min(X_MAX, Math.round(X_MAX ** (v / SLIDER_STEPS))));
}

function xToSlider(x: number): number {
  return Math.round((Math.log(x) / Math.log(X_MAX)) * SLIDER_STEPS);
}

/** One term c/qˢ of an expanded geometric series, with its sign. */
function SeriesTerms({ series, p }: { series: EulerSeries; p: number }) {
  const terms: React.ReactNode[] = [<span key="unit">1</span>];
  let q = p;
  for (let k = 1; k <= 4; k++, q *= p) {
    const c = primePowerCoefficient(series, p, k);
    if (c === 0) continue;
    const size = Math.abs(c);
    terms.push(
      <span key={k}>
        {c < 0 ? ' − ' : ' + '}
        {size === 1 ? '1' : size}/{q}
        <sup>s</sup>
      </span>,
    );
  }
  // A factor with no further terms (χ(2) = 0) is just 1.
  if (terms.length === 1) return <span className="whitespace-nowrap">(1)</span>;
  return (
    <span className="whitespace-nowrap">
      ({terms} + …)
    </span>
  );
}

export function EulerProducts() {
  const [kind, setKind] = useState<SeriesKind>('zeta');
  const [s, setS] = useState(2);
  const [x, setX] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [expandCount, setExpandCount] = useState(2);
  const carry = useRef(0);

  const series = useMemo(() => eulerSeries(kind, X_MAX, '11a'), [kind]);
  const target = useMemo(() => seriesTarget(series, s), [series, s]);
  const sums = useMemo(() => partialSums(series, s, X_MAX), [series, s]);
  const products = useMemo(() => partialProducts(series, s, X_MAX), [series, s]);

  const yRange = useMemo<[number, number]>(() => {
    let lo = Math.min(target, 1);
    let hi = Math.max(target, 1);
    for (let n = 1; n <= X_MAX; n++) {
      lo = Math.min(lo, sums[n], products[n]);
      hi = Math.max(hi, sums[n], products[n]);
    }
    const pad = (hi - lo) * 0.1 || 0.1;
    return [lo - pad, hi + pad];
  }, [sums, products, target]);

  useAnimationLoop((dt) => {
    // A few terms a second at first, then a steady crawl along the logarithmic axis.
    carry.current += dt * Math.max(5, x * 0.9);
    const whole = Math.floor(carry.current);
    if (whole < 1) return;
    carry.current -= whole;
    const next = Math.min(X_MAX, x + whole);
    setX(next);
    if (next >= X_MAX) setPlaying(false);
  }, playing);

  const sumNow = sums[x];
  const productNow = products[x];
  const gap = Math.abs(sumNow - productNow);
  const agree = gap < 0.005 * Math.abs(target);

  let lastPrime = 0;
  for (let n = x; n >= 2; n--) {
    if (isPrime(n)) {
      lastPrime = n;
      break;
    }
  }
  const factor = lastPrime ? localFactor(series, lastPrime, s) : null;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, Math.log10(X_MAX)], yRange, MARGIN);
      const span = yRange[1] - yRange[0];
      const stepY = span > 3 ? 1 : span > 1.2 ? 0.5 : span > 0.5 ? 0.2 : span > 0.2 ? 0.1 : 0.05;
      const yTicks: number[] = [];
      for (let t = Math.ceil(yRange[0] / stepY) * stepY; t <= yRange[1]; t += stepY) yTicks.push(t);
      drawAxes(ctx, plot, [1, 10, 100, 1000, X_MAX].map(Math.log10), yTicks, {
        xLabel: 'how far the sum and the product have got: X (logarithmic scale)',
        fmtX: (v) => formatCount(10 ** v),
        fmtY: (v) => formatFixed(v, stepY < 0.1 ? 2 : stepY < 1 ? 1 : 0),
      });

      // the exact value
      drawCurve(ctx, plot, [[0, target], [Math.log10(X_MAX), target]], INK.truth, 1.5, [6, 4]);

      // the sum, one term at a time
      const sumPath: [number, number][] = [];
      for (let n = 1; n <= x; n++) sumPath.push([Math.log10(n), sums[n]]);
      drawCurve(ctx, plot, sumPath, INK.galois, 2);

      // the product: a staircase that only moves at primes
      const productPath: [number, number][] = [[0, 1]];
      for (let n = 2; n <= x; n++) {
        if (products[n] !== products[n - 1]) {
          productPath.push([Math.log10(n), products[n - 1]]);
          productPath.push([Math.log10(n), products[n]]);
        }
      }
      productPath.push([Math.log10(x), products[x]]);
      drawCurve(ctx, plot, productPath, INK.automorphic, 2);

      if (x <= 80) {
        for (let n = 1; n <= x; n++) disc(ctx, plot.x(Math.log10(n)), plot.y(sums[n]), 2.6, INK.galois);
      }
      if (x <= 400) {
        for (let n = 2; n <= x; n++) {
          if (products[n] !== products[n - 1]) disc(ctx, plot.x(Math.log10(n)), plot.y(products[n]), 2.6, INK.automorphic);
        }
      }

      // the two heads and the gap between them
      const hx = plot.x(Math.log10(x));
      const ys = plot.y(sums[x]);
      const yp = plot.y(products[x]);
      ctx.strokeStyle = agree ? INK.match : INK.muted;
      ctx.lineWidth = agree ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(hx, ys);
      ctx.lineTo(hx, yp);
      ctx.stroke();
      disc(ctx, hx, ys, 5, INK.galois);
      disc(ctx, hx, yp, 5, INK.automorphic);
      if (agree) {
        ctx.strokeStyle = INK.match;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, (ys + yp) / 2, 10, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // legend, in whichever corner the paths leave empty
      const rising = target > 1;
      const lx = plot.left + plot.width - 8;
      let ly = rising ? plot.top + plot.height - 50 : plot.top + 14;
      const entries: [string, string][] = [
        ['sum over whole numbers n ≤ X', INK.galois],
        ['product over primes p ≤ X', INK.automorphic],
        ['exact value (dashed)', INK.truth],
      ];
      for (const [text, colour] of entries) {
        label(ctx, text, lx, ly, colour, 'right');
        ly += 17;
      }
    },
    [sums, products, target, x, yRange, agree],
  );

  const info = KINDS[kind];
  const name = closedForm(kind, s);
  const sText = formatFixed(s, 1);

  const expansions = useMemo(
    () => EXPAND_PRIMES.map((_, i) => expandEulerProduct(series, EXPAND_PRIMES.slice(0, i + 1), GRID_SIZE)),
    [series],
  );
  const expansion = expansions[expandCount - 1];
  const previous = expandCount > 1 ? expansions[expandCount - 2] : null;
  let appeared = 0;
  for (let n = 1; n <= GRID_SIZE; n++) if (expansion.ways[n] > 0) appeared++;
  let repeated = 0;
  for (let n = 1; n <= GRID_SIZE; n++) if (expansion.ways[n] > 1) repeated++;

  const changeKind = (next: SeriesKind) => {
    setKind(next);
    setPlaying(false);
    setS((cur) => Math.max(KINDS[next].minS, cur));
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        aria-label={`Partial sums over whole numbers and partial products over primes of ${info.name} at s = ${sText}, both approaching the same value`}
      />
      <DemoControls>
        <OptionGroup<SeriesKind>
          aria-label="Function"
          value={kind}
          onValueChange={changeKind}
          options={(Object.keys(KINDS) as SeriesKind[]).map((k) => ({ value: k, label: KINDS[k].tab }))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="The exponent s"
            value={s}
            displayValue={sText}
            min={info.minS}
            max={4}
            step={0.1}
            onValueChange={(v) => setS(Math.round(v * 10) / 10)}
          />
          <LabeledSlider
            label="Go as far as X"
            value={xToSlider(x)}
            displayValue={formatCount(x)}
            min={0}
            max={SLIDER_STEPS}
            onValueChange={(v) => {
              setPlaying(false);
              setX(sliderToX(v));
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && x >= X_MAX) setX(1);
              carry.current = 0;
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={x >= X_MAX}
            onClick={() => {
              setPlaying(false);
              setX(Math.min(X_MAX, x + 1));
            }}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setX(1);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatFixed(sumNow, 6)} label={`sum of the terms with n ≤ ${formatCount(x)}`} tone="amber" />
          <DemoStat value={formatFixed(productNow, 6)} label={`product of the factors with p ≤ ${formatCount(x)}`} tone="cyan" />
          <DemoStat value={formatFixed(target, 6)} label={name ? `exact value of ${info.name}: ${name}` : `exact value of ${info.name}`} tone="violet" />
          <DemoStat value={formatFixed(gap, 6)} label="gap between the sum and the product" tone="emerald" />
        </div>
        <DemoCallout tone={factor?.bad ? 'rose' : 'cyan'}>
          {factor ? (
            <>
              Latest factor, at the prime p = {factor.p}
              {kind === 'chi4' && <>, where χ({factor.p}) = {formatSigned(factor.coefficient)}</>}
              {kind === 'curve' && (
                <>
                  , where a<sub>{factor.p}</sub> = {formatSigned(factor.coefficient)}
                  {factor.bad ? ' (the bad prime: the factor loses its last term)' : ''}
                </>
              )}
              :{' '}
              <span className="whitespace-nowrap font-mono">
                (1 {factor.coefficient < 0 ? '+' : '−'} {Math.abs(factor.coefficient) === 1 ? '' : `${Math.abs(factor.coefficient)}·`}
                {factor.p}
                <sup>−{sText}</sup>
                {kind === 'curve' && !factor.bad && (
                  <>
                    {' '}+ {factor.p}
                    <sup>1 − 2·{sText}</sup>
                  </>
                )}
                )<sup>−1</sup> = {formatFixed(factor.value, 6)}
              </span>
              {factor.coefficient === 0 && ' (the middle term is zero here)'}
            </>
          ) : (
            <>No prime has been reached yet, so the product is still 1. Press Step.</>
          )}
        </DemoCallout>
        {kind === 'chi4' && Math.abs(s - 1) < 1e-9 && (
          <DemoNote>
            At s = 1 the terms no longer shrink fast enough to be added in any order, yet the alternating sum still
            converges, to π/4. The product converges as well, but slowly and unsteadily: watch the sky staircase wander.
          </DemoNote>
        )}

        <div className="space-y-3 rounded-lg border p-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-sm font-medium">Multiply out the factors at the primes</span>
            <OptionGroup<number>
              aria-label="Primes whose factors are multiplied out"
              value={expandCount}
              onValueChange={setExpandCount}
              options={EXPAND_PRIMES.map((_, i) => ({ value: i + 1, label: EXPAND_PRIMES.slice(0, i + 1).join(', ') }))}
            />
          </div>
          <div className="overflow-x-auto">
            <div className="flex flex-wrap gap-x-1 gap-y-1 font-mono text-xs text-sky-400">
              {EXPAND_PRIMES.slice(0, expandCount).map((p, i) => (
                <React.Fragment key={p}>
                  {i > 0 && <span className="text-muted-foreground">×</span>}
                  <SeriesTerms series={series} p={p} />
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-10 gap-1 sm:grid-cols-[repeat(15,minmax(0,1fr))] lg:grid-cols-[repeat(20,minmax(0,1fr))]">
            {Array.from({ length: GRID_SIZE }, (_, i) => {
              const n = i + 1;
              const here = expansion.ways[n] > 0;
              const fresh = here && (!previous || previous.ways[n] === 0);
              const c = expansion.coefficient[n];
              return (
                <div
                  key={n}
                  className={`rounded border px-0.5 py-1 text-center font-mono text-[11px] leading-tight tabular-nums ${
                    !here
                      ? 'border-border text-muted-foreground/50'
                      : fresh
                        ? 'border-violet-400 bg-sky-400/25 text-foreground'
                        : 'border-sky-400/40 bg-sky-400/15 text-foreground'
                  }`}
                >
                  <div>{n}</div>
                  {kind !== 'zeta' && <div className={here ? 'text-sky-400' : 'opacity-0'}>{here ? formatSigned(c) : '0'}</div>}
                </div>
              );
            })}
          </div>
          <DemoNote>
            Multiplying the brackets together, each choice of one term from each bracket gives one whole number: so far{' '}
            {appeared} of the first {GRID_SIZE} have appeared (violet outline: new with the last prime), and{' '}
            {repeated === 0 ? 'none of them twice' : `${repeated} of them more than once`}. That is unique factorisation.
            {kind !== 'zeta' && ` The small number under each n is its coefficient ${info.coefficient}, as the product delivers it.`}
          </DemoNote>
        </div>

        <DemoNote>
          Amber: the sum of {info.coefficient === '1' ? '1' : info.coefficient}/n<sup>s</sup> over whole numbers n up to X. Sky: the product of one factor
          for each prime up to X; it only moves when X passes a prime. The dashed line is computed a third way, by
          neither sum nor product{kind === 'curve' ? ' (Hecke’s integral, valid because the curve is modular)' : ' (Euler–Maclaurin summation)'}. The ring turns emerald when the sum and the product
          differ by less than half a percent of that value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
