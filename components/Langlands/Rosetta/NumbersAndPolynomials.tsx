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
  OptionGroup,
} from '@/components/shared/DemoControls';
import { factorize, isPrime, primesUpTo } from '@/lib/langlands/arith';
import {
  codeOfPoly,
  countIrreducibles,
  factorPolynomial,
  irreducibleErrorBound,
  irreducibleMainTerm,
  logIntegral,
  polyFromCode,
  polynomialZeta,
  polynomialZetaEulerProduct,
  polynomialZetaPartialSum,
  primePi,
  riemannEulerProduct,
  riemannPartialSum,
  riemannZeta,
  sieveCount,
  sieveIrreducibles,
} from '@/lib/langlands/function-fields';
import { FONT, INK, disc, drawAxes, drawCurve, label, pointerPos, useCanvas } from '../shared/canvas';
import { COLUMN, IDLE_CELL, compact, formatCount, formatFixed, panels, power, subPlot, tPoly, ticks } from './shared';

/**
 * Whole numbers beside polynomials over a finite field, in three views:
 * factorising (with a sieve of Eratosthenes on each side), counting primes
 * (π(x) against li(x); Gauss's exact count against qⁿ/n), and the two zeta
 * functions, each as a sum and as an Euler product.
 */

type View = 'factor' | 'count' | 'zeta';

const VIEWS = [
  { value: 'factor' as View, label: '1. Factorise' },
  { value: 'count' as View, label: '2. Count the primes' },
  { value: 'zeta' as View, label: '3. Zeta functions' },
];

const BOLD = `700 ${FONT}`;
const TINY = '9px ui-sans-serif, system-ui, sans-serif';

/** The largest degree drawn in the grid of polynomials, for each p. */
const GRID_DEGREE: Record<number, number> = { 2: 6, 3: 4, 5: 3 };
/** The largest degree the sieve checks in the counting view: qⁿ stays below 20,000. */
const SIEVE_DEGREE: Record<number, number> = { 2: 14, 3: 9, 5: 6, 7: 5 };
const Q_OPTIONS = [2, 3, 5, 7].map((q) => ({ value: q, label: `q = ${q}` }));

const INT_COLS = 12;
const INT_ROWS = 10;
const MAX_INTEGER = 2000;
const MAX_POLY_DEGREE = 6;

let primeCache: number[] | null = null;
function allPrimes(): number[] {
  if (!primeCache) primeCache = primesUpTo(1e6);
  return primeCache;
}

export function NumbersAndPolynomials() {
  const [view, setView] = useState<View>('factor');
  const [q, setQ] = useState(3);
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup aria-label="Which comparison" options={VIEWS} value={view} onValueChange={setView} />
      </div>
      {view === 'factor' && <FactorView />}
      {view === 'count' && <CountView q={q} setQ={setQ} />}
      {view === 'zeta' && <ZetaView q={q} setQ={setQ} />}
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// View 1: unique factorisation on both sides
// ---------------------------------------------------------------------------

function intLayout(width: number, height: number) {
  const cell = Math.min((width - 4) / INT_COLS, (height - 4) / INT_ROWS, 26);
  return { cell, ox: (width - INT_COLS * cell) / 2, oy: (height - INT_ROWS * cell) / 2 };
}

interface PolyLayout {
  cell: number;
  cols: number;
  ox: number;
  /** Top of each degree's block of rows; index 0 unused. */
  top: number[];
}

const BLOCK_GAP = 5;

function polyLayout(p: number, width: number, height: number): PolyLayout {
  const maxDegree = GRID_DEGREE[p];
  let best: PolyLayout | null = null;
  for (let cols = p; cols <= p ** maxDegree; cols *= p) {
    let rows = 0;
    for (let d = 1; d <= maxDegree; d++) rows += Math.ceil(p ** d / cols);
    const cell = Math.min((width - 4) / cols, (height - 4 - BLOCK_GAP * (maxDegree - 1)) / rows, 26);
    if (best && cell <= best.cell) continue;
    const top = [0];
    let y = (height - rows * cell - BLOCK_GAP * (maxDegree - 1)) / 2;
    for (let d = 1; d <= maxDegree; d++) {
      top.push(y);
      y += Math.ceil(p ** d / cols) * cell + BLOCK_GAP;
    }
    best = { cell, cols, ox: (width - cols * cell) / 2, top };
  }
  return best as PolyLayout;
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 0.5, y + 0.5, cell - 2, cell - 2);
}

function FactorView() {
  const [n, setN] = useState(84);
  const [p, setP] = useState(2);
  // t⁵ + t⁴ + 1, constant term first.
  const [f, setF] = useState<number[]>([1, 0, 0, 0, 1, 1]);
  const deg = f.length - 1;

  const intFactors = useMemo(() => factorize(n), [n]);
  const polyFactors = useMemo(() => factorPolynomial(f, p).factors, [f, p]);
  const sieve = useMemo(() => sieveIrreducibles(p, GRID_DEGREE[p]), [p]);

  const intRef = useCanvas(
    (ctx, width, height) => {
      const { cell, ox, oy } = intLayout(width, height);
      const gap = cell > 8 ? 1 : 0;
      ctx.font = TINY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let k = 1; k <= INT_COLS * INT_ROWS; k++) {
        const x = ox + ((k - 1) % INT_COLS) * cell;
        const y = oy + Math.floor((k - 1) / INT_COLS) * cell;
        const prime = isPrime(k);
        ctx.fillStyle = prime ? COLUMN.number : IDLE_CELL;
        if (k > 1) ctx.fillRect(x, y, cell - gap, cell - gap);
        if (cell >= 15) {
          ctx.fillStyle = prime ? INK.background : INK.dim;
          ctx.fillText(String(k), x + (cell - gap) / 2, y + (cell - gap) / 2 + 0.5);
        }
        if (intFactors.some(([prime_]) => prime_ === k)) ring(ctx, x, y, cell, INK.match);
        if (k === n) ring(ctx, x, y, cell, INK.truth);
      }
    },
    [n, intFactors],
  );

  const polyRef = useCanvas(
    (ctx, width, height) => {
      const layout = polyLayout(p, width, height);
      const { cell, cols, ox, top } = layout;
      const gap = cell > 8 ? 1 : 0;
      const at = (d: number, code: number): [number, number] => [
        ox + (code % cols) * cell,
        top[d] + Math.floor(code / cols) * cell,
      ];
      for (let d = 1; d <= GRID_DEGREE[p]; d++) {
        for (let code = 0; code < p ** d; code++) {
          const [x, y] = at(d, code);
          ctx.fillStyle = sieve.flags[d][code] ? COLUMN.curve : IDLE_CELL;
          ctx.fillRect(x, y, cell - gap, cell - gap);
        }
      }
      for (const { factor } of polyFactors) {
        const d = factor.length - 1;
        if (d <= GRID_DEGREE[p]) ring(ctx, ...at(d, codeOfPoly(factor, p)), cell, INK.match);
      }
      if (deg <= GRID_DEGREE[p]) ring(ctx, ...at(deg, codeOfPoly(f, p)), cell, INK.truth);
    },
    [p, f, sieve, polyFactors],
  );

  const pickInteger = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cell, ox, oy } = intLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const col = Math.floor((px - ox) / cell);
    const row = Math.floor((py - oy) / cell);
    if (col < 0 || col >= INT_COLS || row < 0 || row >= INT_ROWS) return;
    const k = row * INT_COLS + col + 1;
    if (k >= 2) setN(k);
  };

  const pickPolynomial = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cell, cols, ox, top } = polyLayout(p, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const col = Math.floor((px - ox) / cell);
    if (col < 0 || col >= cols) return;
    for (let d = 1; d <= GRID_DEGREE[p]; d++) {
      const row = Math.floor((py - top[d]) / cell);
      const code = row * cols + col;
      if (row >= 0 && code < p ** d && row < Math.ceil(p ** d / cols)) {
        setF(polyFromCode(p, d, code));
        return;
      }
    }
  };

  const changePrime = (next: number) => {
    setP(next);
    setF((old) => {
      const reduced = old.map((c) => c % next);
      const g = reduced.slice(0, Math.min(reduced.length, MAX_POLY_DEGREE + 1));
      g[g.length - 1] = 1;
      return g;
    });
  };
  const changeDegree = (delta: number) =>
    setF((old) => {
      const lower = old.slice(0, -1);
      if (delta > 0) return lower.length < MAX_POLY_DEGREE ? [...lower, 0, 1] : old;
      return lower.length > 1 ? [...lower.slice(0, -1), 1] : old;
    });
  const cycleCoefficient = (i: number) => setF((old) => old.map((c, j) => (j === i ? (c + 1) % p : c)));
  const randomPolynomial = () => setF((old) => old.map((c, i) => (i === old.length - 1 ? 1 : Math.floor(Math.random() * p))));

  const intPieces = intFactors.reduce((sum, [, e]) => sum + e, 0);
  const polyPieces = polyFactors.reduce((sum, x) => sum + x.exponent, 0);
  const polyFactorText = polyFactors
    .map(({ factor, exponent }) => power(factor.length === 2 && factor[0] === 0 ? 't' : `(${tPoly(factor)})`, exponent))
    .join(' ');
  const intFactorText = intFactors.map(([prime, e]) => power(prime, e)).join(' · ');

  return (
    <>
      <div className="grid grid-cols-2 gap-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: COLUMN.number }}>
            Whole numbers 1 to {INT_COLS * INT_ROWS}
          </div>
          <canvas
            ref={intRef}
            onPointerDown={pickInteger}
            className="mt-2 block w-full cursor-pointer"
            style={{ height: 250 }}
            aria-label={`A grid of the whole numbers from 1 to ${INT_COLS * INT_ROWS} with the primes highlighted. Tap a number to factorise it.`}
          />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: COLUMN.curve }}>
            Polynomials mod {p}, degree 1 to {GRID_DEGREE[p]}
          </div>
          <canvas
            ref={polyRef}
            onPointerDown={pickPolynomial}
            className="mt-2 block w-full cursor-pointer"
            style={{ height: 250 }}
            aria-label={`A grid of every monic polynomial of degree 1 to ${GRID_DEGREE[p]} with coefficients modulo ${p}, one block of rows per degree, with the irreducible ones highlighted. Tap a polynomial to factorise it.`}
          />
        </div>
      </div>

      <DemoControls>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <LabeledSlider
              label="A whole number n"
              value={n}
              min={2}
              max={MAX_INTEGER}
              onValueChange={(v) => setN(Math.round(v))}
              tone="amber"
            />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setN((v) => Math.max(2, v - 1))} aria-label="Decrease n by one">
                n − 1
              </ActionButton>
              <ActionButton onClick={() => setN((v) => Math.min(MAX_INTEGER, v + 1))} aria-label="Increase n by one">
                n + 1
              </ActionButton>
              <ActionButton onClick={() => setN(2 + Math.floor(Math.random() * (MAX_INTEGER - 1)))}>Random</ActionButton>
            </div>
            <DemoCallout tone="amber">
              <span className="font-mono">
                {formatCount(n)} = {intFactorText}
              </span>
              <br />
              {intPieces === 1 ? 'A prime.' : `A product of ${intPieces} primes.`} Its size is |n| = {formatCount(n)}.
            </DemoCallout>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-xs text-muted-foreground">Coefficients modulo</span>
              <OptionGroup
                aria-label="The prime p for the coefficients"
                options={[2, 3, 5].map((v) => ({ value: v, label: `p = ${v}` }))}
                value={p}
                onValueChange={changePrime}
              />
            </div>
            <div className="flex flex-wrap items-end gap-1.5">
              {f.map((_, idx) => {
                const i = deg - idx;
                const fixed = i === deg;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={fixed}
                    onClick={() => cycleCoefficient(i)}
                    aria-label={
                      fixed
                        ? `Leading coefficient, fixed at 1`
                        : `Coefficient of t to the power ${i}: ${f[i]}. Press to add one modulo ${p}.`
                    }
                    className="flex w-10 flex-col items-center rounded-md border px-1 py-1 font-mono text-sm enabled:hover:bg-muted disabled:opacity-60"
                  >
                    <span className="text-base font-bold">{f[i]}</span>
                    <span className="text-[10px] text-muted-foreground">{i === 0 ? '1' : power('t', i)}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => changeDegree(-1)} disabled={deg <= 1}>
                Degree − 1
              </ActionButton>
              <ActionButton onClick={() => changeDegree(1)} disabled={deg >= MAX_POLY_DEGREE}>
                Degree + 1
              </ActionButton>
              <ActionButton onClick={randomPolynomial}>Random</ActionButton>
            </div>
            <DemoCallout>
              <span className="font-mono">
                {tPoly(f)} = {polyFactorText}
              </span>
              <br />
              {polyPieces === 1 ? 'Irreducible: a prime of this world.' : `A product of ${polyPieces} irreducibles.`} Its
              size is |f| = {power(p, deg)} = {formatCount(p ** deg)}, the number of possible remainders on division by f.
            </DemoCallout>
          </div>
        </div>

        <DemoNote>
          Left, in amber: the whole numbers, primes bright. Right, in violet: every polynomial with leading coefficient 1
          and coefficients modulo p, one block of rows per degree, irreducible ones bright. The white box is the number
          or polynomial chosen, the green boxes are its prime factors (when they fit on the grid). Tap any cell to
          choose it, or press a coefficient to change it. Both factorisations are found the same way, by trial division
          in order of size, and both are unique.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------
// View 2: counting primes
// ---------------------------------------------------------------------------

function title(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string) {
  label(ctx, text, x + 10, y + 13, colour, 'left', BOLD);
}

function CountView({ q, setQ }: { q: number; setQ: (q: number) => void }) {
  const [n, setN] = useState(8);
  const [logX, setLogX] = useState(4);
  const X = Math.round(10 ** logX);

  const sieve = useMemo(() => sieveIrreducibles(q, SIEVE_DEGREE[q]), [q]);
  const integers = useMemo(() => {
    const primes = allPrimes();
    const samples = 320;
    const count: [number, number][] = [];
    const li: [number, number][] = [];
    const naive: [number, number][] = [];
    const error: [number, number][] = [];
    for (let i = 0; i <= samples; i++) {
      const x = 2 + ((X - 2) * i) / samples;
      const pi = primePi(primes, x);
      const l = logIntegral(x);
      count.push([x, pi]);
      li.push([x, l]);
      naive.push([x, x / Math.log(x)]);
      error.push([x, (pi - l) / (Math.sqrt(x) / Math.log(x))]);
    }
    return { count, li, naive, error, pi: primePi(primes, X), li_: logIntegral(X) };
  }, [X]);

  const degrees = useMemo(() => {
    const out = [];
    for (let d = 1; d <= n; d++) {
      const exact = countIrreducibles(q, d);
      const main = irreducibleMainTerm(q, d);
      out.push({
        d,
        exact,
        main,
        scaled: (exact - main) / (q ** (d / 2) / d),
        sieved: d <= SIEVE_DEGREE[q] ? sieveCount(sieve, d) : null,
      });
    }
    return out;
  }, [q, n, sieve]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const [r1, r2, r3, r4] = panels(width, height, 4, 2);

      // Primes up to x.
      const top = integers.li_ * 1.08;
      const p1 = subPlot(width, height, r1, [0, X], [0, top]);
      drawAxes(ctx, p1, ticks(0, X, 3), ticks(0, top, 3), { fmtX: compact, fmtY: compact });
      drawCurve(ctx, p1, integers.naive, INK.dim, 1.5, [2, 3]);
      drawCurve(ctx, p1, integers.li, INK.truth, 1.5, [6, 4]);
      drawCurve(ctx, p1, integers.count, COLUMN.number, 2);
      title(ctx, 'Primes up to x', r1.x, r1.y, COLUMN.number);
      label(ctx, 'π(x), the true count', p1.left + 8, p1.top + 12, COLUMN.number);
      label(ctx, 'li(x)', p1.left + 8, p1.top + 28, INK.truth);
      label(ctx, 'x / ln x', p1.left + 8, p1.top + 44, INK.dim);

      // Irreducible polynomials by degree, on a logarithmic scale.
      const maxLog = Math.max(1, Math.log10(irreducibleMainTerm(q, n)) * 1.12);
      const p2 = subPlot(width, height, r2, [0.4, n + 0.6], [-0.2, maxLog]);
      const logTicks = ticks(0, maxLog, 4).filter((v) => Number.isInteger(v));
      drawAxes(ctx, p2, degrees.map((x) => x.d), logTicks, { fmtY: (v) => compact(10 ** v) });
      const barWidth = Math.min(26, (p2.width / n) * 0.62);
      for (const { d, exact, main, sieved } of degrees) {
        const x = p2.x(d);
        const y = p2.y(Math.log10(exact));
        ctx.fillStyle = d === n ? COLUMN.curve : COLUMN.curveSoft;
        ctx.fillRect(x - barWidth / 2, y, barWidth, p2.y(-0.2) - y);
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - barWidth / 2 - 3, p2.y(Math.log10(main)));
        ctx.lineTo(x + barWidth / 2 + 3, p2.y(Math.log10(main)));
        ctx.stroke();
        if (sieved !== null) disc(ctx, x, y, 3.5, sieved === exact ? INK.match : INK.bad);
      }
      title(ctx, `Irreducible polynomials of each degree over F_${q}`, r2.x, r2.y, COLUMN.curve);
      label(ctx, 'bar: exact count', p2.left + 8, p2.top + 12, COLUMN.curve);
      label(ctx, 'line: q^n / n', p2.left + 8, p2.top + 28, INK.truth);
      label(ctx, 'dot: checked by sieve', p2.left + 8, p2.top + 44, INK.match);

      // The errors, each divided by its natural scale.
      const p3 = subPlot(width, height, r3, [0, X], [-3, 3]);
      drawAxes(ctx, p3, ticks(0, X, 3), [-2, -1, 0, 1, 2], { fmtX: compact, fmtY: (v) => formatFixed(v, 0) });
      drawCurve(ctx, p3, [[0, 0], [X, 0]], INK.axis, 1);
      drawCurve(ctx, p3, integers.error, COLUMN.number, 1.6);
      title(ctx, 'Error: (π(x) − li(x)) ÷ (√x / ln x)', r3.x, r3.y, COLUMN.number);
      label(ctx, 'no bound of this size is proved', p3.left + 8, p3.top + 12, INK.open);

      const p4 = subPlot(width, height, r4, [0.4, n + 0.6], [-3, 3]);
      drawAxes(ctx, p4, degrees.map((x) => x.d), [-2, -1, 0, 1, 2], { fmtY: (v) => formatFixed(v, 0) });
      drawCurve(ctx, p4, [[0, 0], [n + 1, 0]], INK.axis, 1);
      drawCurve(ctx, p4, [[0, 2], [n + 1, 2]], INK.truth, 1.2, [6, 4]);
      drawCurve(ctx, p4, [[0, -2], [n + 1, -2]], INK.truth, 1.2, [6, 4]);
      drawCurve(ctx, p4, degrees.map((x) => [x.d, x.scaled] as [number, number]), COLUMN.curveSoft, 1.5);
      for (const { d, scaled } of degrees) disc(ctx, p4.x(d), p4.y(scaled), d === n ? 5 : 3.5, COLUMN.curve);
      title(ctx, 'Error: (count − q^n / n) ÷ (√(q^n) / n)', r4.x, r4.y, COLUMN.curve);
      label(ctx, 'proved: always between −2 and 2', p4.left + 8, p4.top + 12, INK.truth);
    },
    [integers, degrees, X, q, n],
  );

  const chosen = degrees[n - 1];
  const x = q ** n;
  const bound = irreducibleErrorBound(q, n);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block h-[760px] w-full sm:h-[470px]"
        aria-label={`Four charts. Primes up to ${X} against the logarithmic integral, and the irreducible polynomials of each degree up to ${n} over the field with ${q} elements against q to the n over n, each with its error below.`}
      />
      <DemoControls>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <LabeledSlider
            label="Count primes up to x"
            value={logX}
            displayValue={`x = ${formatCount(X)}`}
            min={2}
            max={6}
            step={0.25}
            onValueChange={setLogX}
            tone="amber"
          />
          <div className="space-y-3">
            <OptionGroup aria-label="Size q of the field" options={Q_OPTIONS} value={q} onValueChange={setQ} />
            <LabeledSlider
              label="Degree n"
              value={n}
              displayValue={`n = ${n}, so x = ${power(q, n)} = ${formatCount(x)}`}
              min={1}
              max={12}
              onValueChange={(v) => setN(Math.round(v))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatCount(integers.pi)} label={`π(x): primes up to ${formatCount(X)}`} tone="amber" />
          <DemoStat
            value={formatFixed(integers.pi - integers.li_, 1)}
            label={`π(x) − li(x), while √x = ${formatFixed(Math.sqrt(X), 1)}`}
            tone="amber"
          />
          <DemoStat value={formatCount(chosen.exact)} label={`irreducibles of degree ${n} over F_${q}, by Gauss’s formula`} />
          <DemoStat
            value={formatFixed(chosen.exact - chosen.main, 1)}
            label={`count − q^n/n, guaranteed within ±${formatFixed(bound, 1)}`}
          />
        </div>

        <DemoCallout tone={chosen.sieved === null ? undefined : chosen.sieved === chosen.exact ? 'emerald' : 'rose'}>
          Of the {formatCount(x)} polynomials of degree {n} over the field with {q} elements, Gauss’s formula says exactly{' '}
          {formatCount(chosen.exact)} are irreducible. The main term x / log<sub>q</sub> x = q<sup>n</sup>/n is{' '}
          {formatFixed(chosen.main, 1)}, so the error is {formatFixed(chosen.exact - chosen.main, 1)}, inside the proved
          bound 2√x / n = {formatFixed(bound, 1)}.{' '}
          {chosen.sieved !== null ? (
            <>
              A sieve that crosses out every product, and uses no formula, leaves {formatCount(chosen.sieved)}:{' '}
              {chosen.sieved === chosen.exact ? 'the same number.' : 'a different number.'}
            </>
          ) : (
            <>That is too many polynomials to sieve here; the sieve checks every degree up to {SIEVE_DEGREE[q]}.</>
          )}
        </DemoCallout>

        <DemoNote>
          Amber is the whole numbers: π(x) counts the primes up to x, and the logarithmic integral li(x) is the
          approximation the prime number theorem provides. Violet is polynomials over the field with q elements, where a
          polynomial of degree n has size x = q<sup>n</sup>. The lower charts divide each error by √x over the logarithm
          of x. On the right that ratio is trapped between −2 and 2 by a short calculation. On the left, the Riemann
          hypothesis is equivalent to the error being at most a constant times √x · ln x, which was proved only in November 2026.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------
// View 3: the two zeta functions
// ---------------------------------------------------------------------------

const ZETA_TERMS = 60;
const ZETA_DEGREES = 12;
const ZETA_PRIMES = primesUpTo(ZETA_TERMS);

function ZetaView({ q, setQ }: { q: number; setQ: (q: number) => void }) {
  const [s, setS] = useState(2);

  const data = useMemo(() => {
    const intSum: [number, number][] = [];
    const intProduct: [number, number][] = [];
    for (let N = 1; N <= ZETA_TERMS; N++) {
      intSum.push([N, riemannPartialSum(s, N)]);
      intProduct.push([N, riemannEulerProduct(s, ZETA_PRIMES, N)]);
    }
    const polySum: [number, number][] = [];
    const polyProduct: [number, number][] = [];
    for (let D = 0; D <= ZETA_DEGREES; D++) {
      polySum.push([D, polynomialZetaPartialSum(q, s, D)]);
      polyProduct.push([D, polynomialZetaEulerProduct(q, s, D)]);
    }
    return { intSum, intProduct, polySum, polyProduct, zeta: riemannZeta(s), polyZeta: polynomialZeta(q, s) };
  }, [q, s]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const [r1, r2] = panels(width, height, 2, 2);
      const draw = (
        rect: typeof r1,
        xMax: number,
        limit: number,
        sum: [number, number][],
        product: [number, number][],
        colour: string,
        heading: string,
        sumText: string,
        productText: string,
        xTicks: number[],
      ) => {
        const yTop = 1 + (limit - 1) * 1.15;
        const plot = subPlot(width, height, rect, [0, xMax], [1, yTop]);
        drawAxes(ctx, plot, xTicks, ticks(1, yTop, 4), { fmtY: (v) => formatFixed(v, yTop < 3 ? 1 : 0) });
        drawCurve(ctx, plot, [[0, limit], [xMax, limit]], INK.truth, 1.5, [6, 4]);
        drawCurve(ctx, plot, product, INK.match, 1.6);
        drawCurve(ctx, plot, sum, colour, 2);
        if (sum.length < 20) {
          for (const [x, y] of product) disc(ctx, plot.x(x), plot.y(y), 3, INK.match);
          for (const [x, y] of sum) disc(ctx, plot.x(x), plot.y(y), 3, colour);
        }
        title(ctx, heading, rect.x, rect.y, colour);
        const ly = plot.top + plot.height - 44;
        label(ctx, sumText, plot.left + plot.width - 8, ly, colour, 'right');
        label(ctx, productText, plot.left + plot.width - 8, ly + 16, INK.match, 'right');
        label(ctx, 'dashed: the exact value', plot.left + plot.width - 8, ly + 32, INK.truth, 'right');
      };
      draw(
        r1,
        ZETA_TERMS,
        data.zeta,
        data.intSum,
        data.intProduct,
        COLUMN.number,
        'Riemann’s zeta function at s',
        'sum over whole numbers up to N',
        'product over primes up to N',
        [1, 20, 40, 60],
      );
      draw(
        r2,
        ZETA_DEGREES,
        data.polyZeta,
        data.polySum,
        data.polyProduct,
        COLUMN.curve,
        `The zeta function of F_${q}[t] at s`,
        'sum over polynomials of degree up to D',
        'product over irreducibles of degree up to D',
        [0, 3, 6, 9, 12],
      );
    },
    [data, q],
  );

  const u = q ** (1 - s);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block h-[520px] w-full sm:h-[300px]"
        aria-label={`Two charts. Partial sums and partial Euler products of the Riemann zeta function at s = ${s.toFixed(2)}, and the same for the zeta function of polynomials over the field with ${q} elements, each approaching its exact value.`}
      />
      <DemoControls>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <LabeledSlider
            label="The variable s"
            value={s}
            displayValue={`s = ${s.toFixed(2)}`}
            min={1.1}
            max={3}
            step={0.05}
            onValueChange={setS}
          />
          <OptionGroup aria-label="Size q of the field" options={Q_OPTIONS} value={q} onValueChange={setQ} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatFixed(data.zeta, 5)} label={`ζ(${s.toFixed(2)}), Riemann’s zeta function`} tone="amber" />
          <DemoStat
            value={formatFixed(data.intProduct[ZETA_TERMS - 1][1], 5)}
            label={`its Euler product over the ${ZETA_PRIMES.length} primes up to ${ZETA_TERMS}`}
            tone="emerald"
          />
          <DemoStat value={formatFixed(data.polyZeta, 5)} label={`1 / (1 − q^(1−s)) for q = ${q}`} />
          <DemoStat
            value={formatFixed(data.polyProduct[ZETA_DEGREES][1], 5)}
            label={`its Euler product over irreducibles of degree up to ${ZETA_DEGREES}`}
            tone="emerald"
          />
        </div>
        <DemoCallout>
          There are q<sup>n</sup> polynomials of degree n with leading coefficient 1, each of size q<sup>n</sup>, so
          together they contribute q<sup>n</sup> · q<sup>−ns</sup> = u<sup>n</sup> with u = q<sup>1−s</sup> ={' '}
          {formatFixed(u, 4)}. The whole sum is the geometric series 1 + u + u² + … = 1 / (1 − u) ={' '}
          {formatFixed(data.polyZeta, 5)}. A fraction with numerator 1 is never zero: this zeta function has a pole at s
          = 1, like Riemann’s, and no zeros at all.
        </DemoCallout>
        <DemoNote>
          Each zeta function is computed twice: as a sum over everything (amber for whole numbers, violet for
          polynomials) and as an Euler product over the primes alone (green), using Gauss’s count of the irreducibles of
          each degree. That the two meet is unique factorisation. The sums are defined for s greater than 1; Riemann’s
          function has no closed form, while the polynomial one does. Zeros appear when the line is replaced by a curve
          of higher genus, as in the next demo.
        </DemoNote>
      </DemoControls>
    </>
  );
}
