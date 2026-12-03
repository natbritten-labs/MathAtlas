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
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { primesUpTo } from '@/lib/rh/primes';
import { zetaReal } from '@/lib/rh/zeta';
import {
  arithmeticTable,
  eulerFactorProduct,
  factorise,
  multiplyByEulerFactor,
  productTailBound,
  sievedSeriesSum,
  sumProductTrace,
  sumTailBound,
} from '@/lib/rh/dirichlet';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, grouped } from './shared';

/**
 * Euler's identity three ways: the sum and the product built side by side;
 * Euler's proof, which is the sieve of Eratosthenes run on a series; and the
 * product expanded, where each whole number turns up exactly once.
 */

type Mode = 'build' | 'sieve' | 'expand';

const MODES: { value: Mode; label: string }[] = [
  { value: 'build', label: 'Build both sides' },
  { value: 'sieve', label: 'Euler’s sieve' },
  { value: 'expand', label: 'Expand the product' },
];

const TRACE_MAX = 1000;
const GRID = 120;
/** The sieve is carried out on this many coefficients; the grid shows the first 120. */
const SERIES_TERMS = 200_000;
const GRID_PRIMES = primesUpTo(GRID);
const EXPAND_MAX = 99_999;
const EXPAND_BASE_PRIMES = [2, 3, 5, 7, 11, 13];
const EXPAND_PRESETS = [360, 97, 1001, 1024, 30_030];

/** p^(−es) as JSX: 1 for e = 0. */
function PrimePower({ p, e }: { p: number; e: number }) {
  if (e === 0) return <>1</>;
  return (
    <>
      {p}
      <sup>−{e === 1 ? '' : e}s</sup>
    </>
  );
}

export function SumEqualsProduct() {
  const [mode, setMode] = useState<Mode>('build');
  const [s, setS] = useState(2);
  const target = useMemo(() => zetaReal(s), [s]);

  // ---- Build both sides -------------------------------------------------
  const [n, setN] = useState(40);
  const [playing, setPlaying] = useState(false);
  const position = useRef(40);
  const trace = useMemo(() => sumProductTrace(s, TRACE_MAX), [s]);

  useAnimationLoop((dt) => {
    position.current = Math.min(TRACE_MAX, position.current + Math.max(4 * dt, position.current * dt * 0.9));
    const next = Math.floor(position.current);
    if (next !== n) setN(next);
    if (next >= TRACE_MAX) setPlaying(false);
  }, playing && mode === 'build');

  const jumpTo = (value: number) => {
    position.current = value;
    setN(value);
  };

  const sum = trace.sums[n];
  const product = trace.products[n];
  const primesSoFar = useMemo(() => primesUpTo(n), [n]);

  const buildRef = useCanvas(
    (ctx, width, height) => {
      const top = target * 1.04 - 0.04;
      const plot = makePlot(width, height, [0, 3], [1, Math.max(top, 1.0001)], { left: 52, right: 16, top: 18, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3], niceTicks(1, top, 4), {
        xLabel: 'n: terms added, and primes used up to n',
        fmtX: (v) => String(10 ** v),
        fmtY: (v) => sig(v, 4),
      });
      drawCurve(ctx, plot, [[0, target], [3, target]], INK.smooth, 1.5, [6, 4]);
      label(ctx, `ζ(${fixed(s, 2)}) = ${sig(target, 7)}`, plot.left + 8, plot.y(target) + 12, INK.smooth);
      const sums: [number, number][] = [];
      const products: [number, number][] = [];
      for (let m = 1; m <= n; m++) {
        const x = Math.log10(m);
        sums.push([x, trace.sums[m]]);
        products.push([x, trace.products[m - 1]], [x, trace.products[m]]);
      }
      drawCurve(ctx, plot, sums, INK.computed, 2);
      drawCurve(ctx, plot, products, INK.prime, 2);
      const x = plot.x(Math.log10(n));
      disc(ctx, x, plot.y(sum), 3.5, INK.computed);
      disc(ctx, x, plot.y(product), 3.5, INK.prime);
      const right = x > plot.left + plot.width - 90;
      label(ctx, 'product', x + (right ? -8 : 8), plot.y(product) - 10, INK.prime, right ? 'right' : 'left');
      label(ctx, 'sum', x + (right ? -8 : 8), plot.y(sum) + 12, INK.computed, right ? 'right' : 'left');
    },
    [s, n, mode, trace, target]
  );

  // ---- Euler's sieve ----------------------------------------------------
  const [used, setUsed] = useState(0);
  const [flash, setFlash] = useState(false);
  const [sieving, setSieving] = useState(false);
  const cache = useRef<{ used: number; coefficients: Float64Array } | null>(null);

  const coefficients = useMemo(() => {
    if (mode !== 'sieve') return null;
    let state = cache.current;
    if (!state || state.used > used) state = { used: 0, coefficients: arithmeticTable('one', SERIES_TERMS) };
    while (state.used < used) {
      state = { used: state.used + 1, coefficients: multiplyByEulerFactor(state.coefficients, GRID_PRIMES[state.used]) };
    }
    cache.current = state;
    return state.coefficients;
  }, [mode, used]);

  const usedPrimes = useMemo(() => GRID_PRIMES.slice(0, used), [used]);
  const remaining = useMemo(
    () => (coefficients ? sievedSeriesSum(s, coefficients, usedPrimes) : null),
    [coefficients, s, usedPrimes]
  );
  const predictions = useMemo(() => {
    const out = [target];
    for (const p of GRID_PRIMES) out.push(out[out.length - 1] * (1 - Math.pow(p, -s)));
    return out;
  }, [s, target]);
  const predicted = target * eulerFactorProduct(s, usedPrimes);
  const nextPrime = GRID_PRIMES[used];
  const lastPrime = used > 0 ? GRID_PRIMES[used - 1] : null;

  const stepSieve = () => {
    if (used >= GRID_PRIMES.length) return;
    setUsed(used + 1);
    setFlash(true);
  };

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(false), 650);
    return () => window.clearTimeout(id);
  }, [flash, used]);

  useEffect(() => {
    if (!sieving || mode !== 'sieve') return;
    if (used >= GRID_PRIMES.length) {
      setSieving(false);
      return;
    }
    const id = window.setTimeout(() => {
      setUsed((u) => Math.min(GRID_PRIMES.length, u + 1));
      setFlash(true);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [sieving, used, mode]);

  const sieveRef = useCanvas(
    (ctx, width, height) => {
      const steps = GRID_PRIMES.length;
      const plot = makePlot(width, height, [0, steps], [1 - (target - 1) * 0.08, target * 1.02], {
        left: 52,
        right: 16,
        top: 14,
        bottom: 38,
      });
      drawAxes(ctx, plot, [0, 5, 10, 15, 20, 25, 30], niceTicks(1, target, 3), {
        xLabel: 'factors multiplied in so far',
        fmtY: (v) => sig(v, 4),
      });
      drawCurve(ctx, plot, [[0, 1], [steps, 1]], INK.open, 1, [4, 4]);
      drawCurve(ctx, plot, predictions.map((v, i) => [i, v] as [number, number]), INK.smooth, 1.5);
      for (let i = 0; i <= steps; i++) disc(ctx, plot.x(i), plot.y(predictions[i]), 2, INK.smooth);
      if (remaining) disc(ctx, plot.x(used), plot.y(remaining.total), 4.5, INK.computed);
      label(ctx, 'what is left of the sum', plot.left + plot.width - 8, plot.top + 12, INK.dim, 'right');
      label(ctx, '1', plot.left + plot.width - 8, plot.y(1) - 9, INK.text, 'right');
    },
    [s, used, mode, predictions, target, remaining]
  );

  // ---- Expand the product -----------------------------------------------
  const [number, setNumber] = useState(360);
  const factors = useMemo(() => factorise(number), [number]);
  const exponentOf = (p: number) => factors.find(([q]) => q === p)?.[1] ?? 0;
  const rows = useMemo(
    () => Array.from(new Set([...EXPAND_BASE_PRIMES, ...factors.map(([p]) => p)])).sort((a, b) => a - b),
    [factors]
  );

  const choose = (p: number, e: number) => {
    const next = (number / p ** exponentOf(p)) * p ** e;
    if (next <= EXPAND_MAX) setNumber(next);
  };

  return (
    <DemoFrame>
      <div className="border-b p-4">
        <OptionGroup options={MODES} value={mode} onValueChange={setMode} aria-label="Which view of Euler’s identity" />
      </div>

      {mode === 'build' && (
        <div style={{ background: INK.background }}>
          <canvas
            ref={buildRef}
            className="h-[320px] w-full"
            role="img"
            aria-label={`The partial sum over whole numbers and the partial product over primes for s = ${fixed(s, 2)}, both rising towards zeta of s as n grows to ${n}`}
          />
        </div>
      )}

      {mode === 'sieve' && (
        <div style={{ background: INK.background }}>
          <div
            className="grid grid-cols-8 gap-1 p-3 sm:grid-cols-12"
            role="img"
            aria-label={`The numbers 1 to 120, each standing for its term in the sum. ${used} factors have been multiplied in; the terms divisible by those primes have cancelled.`}
          >
            {Array.from({ length: GRID }, (_, i) => {
              const m = i + 1;
              const alive = !coefficients || coefficients[m] !== 0;
              const justCancelled = !alive && flash && lastPrime !== null && m % lastPrime === 0 &&
                GRID_PRIMES.slice(0, used - 1).every((p) => m % p !== 0);
              const isNext = alive && nextPrime !== undefined && m === nextPrime;
              const colour = m === 1 ? INK.computed : isNext ? INK.prime : INK.text;
              return (
                <div
                  key={m}
                  className="flex flex-col items-center justify-center rounded py-1 font-mono leading-tight"
                  style={{
                    transition: 'opacity 600ms, background-color 600ms',
                    opacity: alive || justCancelled ? 1 : 0.13,
                    background: justCancelled ? INK.errorSoft : m === 1 ? INK.computedSoft : INK.panel,
                    color: justCancelled ? INK.error : colour,
                    outline: isNext ? `1px solid ${INK.prime}` : undefined,
                    textDecoration: alive ? undefined : 'line-through',
                  }}
                >
                  <span className="text-xs">{m}</span>
                  <span className="text-[8px] opacity-70">{sig(Math.pow(m, -s), 2)}</span>
                </div>
              );
            })}
          </div>
          <canvas
            ref={sieveRef}
            className="h-[170px] w-full"
            role="img"
            aria-label="What is left of the sum after each factor is multiplied in, falling from zeta of s towards 1"
          />
        </div>
      )}

      {mode === 'expand' && (
        <div className="space-y-2 p-3 text-slate-200" style={{ background: INK.background }}>
          {rows.map((p) => {
            const chosen = exponentOf(p);
            const base = number / p ** chosen;
            const top = Math.max(chosen, Math.min(6, Math.floor(Math.log(EXPAND_MAX) / Math.log(p))));
            return (
              <div key={p} className="flex items-center gap-2 overflow-x-auto">
                <span className="w-24 shrink-0 font-mono text-[11px]" style={{ color: INK.prime }}>
                  1/(1 − {p}
                  <sup>−s</sup>) =
                </span>
                <div className="flex items-center gap-1 font-mono text-xs">
                  {Array.from({ length: top + 1 }, (_, e) => {
                    const allowed = base * p ** e <= EXPAND_MAX;
                    return (
                      <React.Fragment key={e}>
                        {e > 0 && <span style={{ color: INK.dim }}>+</span>}
                        <button
                          type="button"
                          disabled={!allowed}
                          onClick={() => choose(p, e)}
                          aria-pressed={e === chosen}
                          aria-label={`From the factor for ${p}, take the term with ${p} to the power ${e}`}
                          className="rounded border px-2 py-1 disabled:opacity-30"
                          style={{
                            borderColor: e === chosen ? INK.accent : INK.grid,
                            background: e === chosen ? INK.accentSoft : 'transparent',
                            color: e === chosen ? '#fff' : INK.text,
                          }}
                        >
                          <PrimePower p={p} e={e} />
                        </button>
                      </React.Fragment>
                    );
                  })}
                  <span style={{ color: INK.dim }}>+ …</span>
                </div>
              </div>
            );
          })}
          <p className="pt-1 text-xs" style={{ color: INK.dim }}>
            × the factors for every other prime, from each of which this number takes the term 1.
          </p>
        </div>
      )}

      <DemoControls>
        <LabeledSlider
          label="Exponent s (the identity needs s > 1)"
          value={s}
          displayValue={`s = ${fixed(s, 2)}`}
          min={1.05}
          max={4}
          step={0.05}
          onValueChange={setS}
        />

        {mode === 'build' && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton
                primary
                onClick={() => {
                  if (n >= TRACE_MAX) jumpTo(1);
                  setPlaying((p) => !p);
                }}
              >
                {playing ? 'Pause' : 'Play'}
              </ActionButton>
              <ActionButton onClick={() => jumpTo(Math.min(TRACE_MAX, n + 1))} disabled={playing || n >= TRACE_MAX}>
                Step
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setPlaying(false);
                  jumpTo(1);
                }}
              >
                Reset
              </ActionButton>
              <Legend>
                <Key colour={INK.computed}>sum over whole numbers</Key>
                <Key colour={INK.prime}>product over primes</Key>
                <Key colour={INK.smooth} dashed>
                  ζ(s), computed separately
                </Key>
              </Legend>
            </div>
            <LabeledSlider
              label="How far along: n"
              value={n}
              displayValue={`n = ${n}`}
              min={1}
              max={TRACE_MAX}
              onValueChange={(v) => {
                setPlaying(false);
                jumpTo(v);
              }}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="overflow-x-auto rounded-lg border p-3 font-mono text-xs">
                <div className="whitespace-nowrap text-muted-foreground">
                  1{n >= 2 && <> + 2<sup>−s</sup></>}
                  {n >= 3 && <> + 3<sup>−s</sup></>}
                  {n >= 5 && ' + …'}
                  {n >= 4 && <> + {n}<sup>−s</sup></>}
                </div>
                <div className="mt-1 text-foreground">= {sig(sum, 8)}</div>
                <div className="mt-1 text-muted-foreground">
                  short of ζ(s) by {sig(target - sum, 3)} ≤ n<sup>1−s</sup>/(s − 1) = {sig(sumTailBound(s, n), 3)}
                </div>
              </div>
              <div className="overflow-x-auto rounded-lg border p-3 font-mono text-xs">
                <div className="whitespace-nowrap text-muted-foreground">
                  {primesSoFar.length === 0 && '1 (no primes yet)'}
                  {primesSoFar.slice(0, 2).map((p, i) => (
                    <React.Fragment key={p}>
                      {i > 0 && ' × '}1/(1 − {p}<sup>−s</sup>)
                    </React.Fragment>
                  ))}
                  {primesSoFar.length > 3 && ' × …'}
                  {primesSoFar.length > 2 && (
                    <> × 1/(1 − {primesSoFar[primesSoFar.length - 1]}<sup>−s</sup>)</>
                  )}
                </div>
                <div className="mt-1 text-foreground">= {sig(product, 8)}</div>
                <div className="mt-1 text-muted-foreground">
                  short of ζ(s) by {sig(target - product, 3)}
                  {n >= 2 && <> ≤ {sig(product * productTailBound(s, n), 3)}</>}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={sig(sum, 7)} label={`sum of ${n} terms`} tone="emerald" />
              <DemoStat value={sig(product, 7)} label={`product over the ${primesSoFar.length} primes up to ${n}`} tone="amber" />
              <DemoStat value={sig(target, 7)} label={s === 2 ? 'ζ(2) = π²/6' : `ζ(${fixed(s, 2)})`} tone="cyan" />
              <DemoStat
                value={sig((target - sum) / Math.max(target - product, 1e-300), 3)}
                label="how many times further off the sum is than the product"
              />
            </div>
            <DemoCallout>
              {s <= 1.3
                ? 'This close to s = 1 both sides crawl: a thousand terms are nowhere near enough. At s = 1 itself neither would ever arrive, and that divergence is the first thing the product knows about primes.'
                : 'Two quite different recipes, one adding over every whole number and one multiplying over primes only, close in on the same value. The product gets there with far fewer ingredients.'}
            </DemoCallout>
          </>
        )}

        {mode === 'sieve' && remaining && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={stepSieve} disabled={sieving || nextPrime === undefined}>
                {nextPrime === undefined ? (
                  'Every prime to 120 used'
                ) : (
                  <>
                    × (1 − {nextPrime}
                    <sup>−s</sup>)
                  </>
                )}
              </ActionButton>
              <ActionButton onClick={() => setSieving((v) => !v)} disabled={nextPrime === undefined}>
                {sieving ? 'Pause' : 'Play'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setSieving(false);
                  setFlash(false);
                  setUsed(0);
                }}
              >
                Reset
              </ActionButton>
              <Legend>
                <Key colour={INK.error}>cancelling now</Key>
                <Key colour={INK.prime}>next prime</Key>
                <Key colour={INK.smooth}>predicted: ζ(s) × factors</Key>
                <Key colour={INK.computed}>added up now</Key>
              </Legend>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={sig(remaining.total, 8)} label="sum of the terms still standing" tone="emerald" />
              <DemoStat value={sig(predicted, 8)} label="ζ(s) × the factors so far" tone="cyan" />
              <DemoStat value={sig(Math.abs(remaining.total - predicted), 2)} label="difference between the two" />
              <DemoStat
                value={grouped(remaining.survivors)}
                label={`terms standing among the first ${grouped(SERIES_TERMS)}`}
                tone="amber"
              />
            </div>
            <DemoCallout>
              {used === 0 && (
                <>
                  Every whole number has its term. Multiply the whole sum by (1 − 2<sup>−s</sup>): the part multiplied
                  by 2<sup>−s</sup> is the sum over the even numbers, so subtracting it cancels every even term.
                </>
              )}
              {used > 0 && nextPrime !== undefined && (
                <>
                  Multiplying by (1 − {lastPrime}
                  <sup>−s</sup>) took away every remaining term whose number is a multiple of {lastPrime}. The
                  smallest number still standing after 1 is {nextPrime}, which must be prime: nothing smaller divides
                  it. This is the sieve of Eratosthenes, carried out on a series.
                </>
              )}
              {nextPrime === undefined && (
                <>
                  On this grid only the term 1 is left. Beyond it the first survivor is 127, the next prime, so the
                  sum is 1 + 127<sup>−s</sup> + …, already within {sig(predicted - 1, 2)} of 1. Carry on for ever
                  and ζ(s) × ∏(1 − p<sup>−s</sup>) = 1: that is Euler’s product.
                </>
              )}
            </DemoCallout>
          </>
        )}

        {mode === 'expand' && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Whole number
                <input
                  type="number"
                  min={1}
                  max={EXPAND_MAX}
                  value={number}
                  onChange={(e) => {
                    const v = Math.floor(Number(e.target.value));
                    if (Number.isFinite(v)) setNumber(Math.max(1, Math.min(EXPAND_MAX, v)));
                  }}
                  className="w-24 rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
                />
              </label>
              {EXPAND_PRESETS.map((v) => (
                <ActionButton key={v} onClick={() => setNumber(v)}>
                  {grouped(v)}
                </ActionButton>
              ))}
            </div>
            <DemoCallout>
              <span className="font-mono">
                {grouped(number)}
                <sup>−s</sup> ={' '}
                {factors.length === 0
                  ? '1 × 1 × 1 × …'
                  : factors.map(([p, e], i) => (
                      <React.Fragment key={p}>
                        {i > 0 && ' × '}
                        <PrimePower p={p} e={e} />
                      </React.Fragment>
                    ))}{' '}
                = {sig(Math.pow(number, -s), 4)}
              </span>
              <br />
              Each factor of the product is a geometric series, written out above. Multiplying them all out means
              picking one term from each in every possible way. The highlighted picks are the only ones that give{' '}
              {grouped(number)}, because a whole number factorises into primes in exactly one way. So every term of
              the sum appears in the expanded product once and once only.
            </DemoCallout>
          </>
        )}

        <DemoNote>
          Lime is a sum the browser has just added up, amber belongs to the primes, and sky blue is ζ(s) computed
          independently by the Euler–Maclaurin formula. The sieve is carried out on the first {grouped(SERIES_TERMS)}{' '}
          coefficients of the series, of which the grid shows 120; the terms beyond are estimated from the proportion
          of numbers that survive, which is why the two readouts differ in their last digits once large primes are in
          play. Under each number is its term n<sup>−s</sup>. In the expansion, numbers are capped at{' '}
          {grouped(EXPAND_MAX)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
