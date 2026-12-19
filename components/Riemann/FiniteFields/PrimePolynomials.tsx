'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  Poly,
  PolySieve,
  eulerProductSeries,
  irreducibleCount,
  makePolySieve,
  monicFromIndex,
  polyDivMod,
  polynomialEulerProduct,
  polynomialZeta,
  polynomialZetaPartial,
  smallestFactor,
  stepPolySieve,
} from '@/lib/rh/function-fields';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, Progress, grouped } from '../Explicit/shared';
import { PolyText, polyString, primeOptions } from './shared';

/**
 * The sieve of Eratosthenes on monic polynomials over F_p, the count of what
 * it leaves against Gauss's formula, and the zeta function of F_p[T] summed
 * and multiplied out.
 */

const PRIMES = [2, 3, 5, 7];
/** The sieve holds one byte for each monic polynomial: at most this many in the top degree. */
const CELL_CAP = 1_000_000;
const HARD_MAX_DEGREE = 8;
/** The sieve is paced to take about this many frames. */
const FRAMES = 170;

function maxDegreeFor(p: number): number {
  let n = 1;
  while (n < HARD_MAX_DEGREE && p ** (n + 1) <= CELL_CAP) n++;
  return n;
}

/** The colour of a polynomial struck out by a factor of the given degree. */
const struckColour = (degree: number) => SERIES[(degree + 3) % SERIES.length];

interface Rows {
  left: number;
  width: number;
  top: number;
  rowHeight: number;
  stripHeight: number;
}

function rowLayout(width: number, height: number, n: number): Rows {
  const left = 30;
  const right = 78;
  const top = 30;
  const rowHeight = (height - top - 8) / n;
  return { left, width: Math.max(10, width - left - right), top, rowHeight, stripHeight: Math.min(30, rowHeight - 7) };
}

/** f as its least factor times the rest, or null when f is irreducible. */
function splitOff(f: Poly, p: number): [Poly, Poly] | null {
  const factor = smallestFactor(f, p);
  if (factor.length === f.length) return null;
  return [factor, polyDivMod(f, factor, p)[0]];
}

export function PrimePolynomials() {
  const [p, setP] = useState(3);
  const [n, setN] = useState(6);
  const [s, setS] = useState(2);
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [, setTick] = useState(0);
  const [probe, setProbe] = useState<{ d: number; index: number } | null>(null);

  const degree = Math.min(n, maxDegreeFor(p));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sieve = useMemo<PolySieve>(() => makePolySieve(p, degree), [p, degree, run]);
  const finished = sieve.done || sieve.strikes >= sieve.totalStrikes;

  useChunkedLoop(
    () => {
      stepPolySieve(sieve, Math.max(1, Math.ceil(sieve.totalStrikes / FRAMES)));
      setTick((t) => t + 1);
      if (sieve.done) setPlaying(false);
      return !sieve.done;
    },
    playing && !sieve.done,
  );

  const restart = (play: boolean) => {
    setRun((r) => r + 1);
    setProbe(null);
    setPlaying(play);
  };
  /** Strike out every multiple of the next prime polynomial. */
  const stepOnce = () => {
    setPlaying(false);
    do stepPolySieve(sieve, 1);
    while (!sieve.done && sieve.current);
    if (sieve.strikes >= sieve.totalStrikes) stepPolySieve(sieve, 1);
    setTick((t) => t + 1);
  };

  // --- The sieve ------------------------------------------------------------------------
  const sieveRef = useCanvas(
    (ctx, width, height) => {
      const g = rowLayout(width, height, degree);
      const heading = sieve.current
        ? `striking out the multiples of ${polyString(sieve.current)}`
        : finished
          ? 'what is left standing is prime'
          : 'every monic polynomial, by degree';
      label(ctx, heading, g.left, 13, sieve.current ? INK.accent : INK.text);
      for (let d = 1; d <= degree; d++) {
        const y = g.top + (d - 1) * g.rowHeight;
        const row = sieve.struckBy[d];
        const total = row.length;
        label(ctx, String(d), g.left - 8, y + g.stripHeight / 2, INK.dim, 'right');
        if (total <= g.width / 3) {
          const cell = g.width / total;
          for (let i = 0; i < total; i++) {
            ctx.globalAlpha = row[i] === 0 ? 1 : 0.4;
            ctx.fillStyle = row[i] === 0 ? INK.prime : struckColour(row[i]);
            ctx.fillRect(g.left + i * cell + 0.5, y, Math.max(1, cell - 1), g.stripHeight);
          }
          ctx.globalAlpha = 1;
        } else {
          // Too many to draw one by one: each pixel column shows the share of its polynomials still standing.
          ctx.fillStyle = 'rgba(71, 85, 105, 0.35)';
          ctx.fillRect(g.left, y, g.width, g.stripHeight);
          const columns = Math.floor(g.width);
          ctx.fillStyle = INK.prime;
          for (let c = 0; c < columns; c++) {
            const from = Math.floor((c * total) / columns);
            const to = Math.floor(((c + 1) * total) / columns);
            let standing = 0;
            for (let i = from; i < to; i++) if (row[i] === 0) standing++;
            ctx.globalAlpha = (standing / (to - from)) ** 0.6;
            ctx.fillRect(g.left + c, y, 1, g.stripHeight);
          }
          ctx.globalAlpha = 1;
        }
        label(ctx, `${grouped(sieve.standing[d])} of ${p}^${d}`, g.left + g.width + 6, y + g.stripHeight / 2, INK.prime);
        if (sieve.current && sieve.cursor.d === d) {
          const x = g.left + ((sieve.cursor.g + 0.5) / total) * g.width;
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x - 3, y - 2, 6, g.stripHeight + 4);
        }
        if (probe && probe.d === d) {
          const x = g.left + ((probe.index + 0.5) / total) * g.width;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, y - 3);
          ctx.lineTo(x, y + g.stripHeight + 3);
          ctx.stroke();
        }
      }
      label(ctx, 'deg', 4, 13, INK.dim);
    },
    [sieve, sieve.strikes, sieve.done, degree, p, probe],
  );

  const probeAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const g = rowLayout(rect.width, rect.height, degree);
    const d = Math.floor((py - g.top) / g.rowHeight) + 1;
    const u = (px - g.left) / g.width;
    if (d < 1 || d > degree || u < 0 || u >= 1) return;
    setProbe({ d, index: Math.floor(u * p ** d) });
  };

  // --- Counting: the sieve against Gauss's formula --------------------------------------
  const logP = (value: number) => Math.log(value) / Math.log(p);
  const countRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, degree + 0.5], [-1.2, degree + 0.3], { left: 46, right: 12, top: 26, bottom: 36 });
      const ticks = Array.from({ length: degree }, (_, i) => i + 1);
      const yTicks = Array.from({ length: Math.floor(degree / 2) + 1 }, (_, i) => 2 * i);
      drawAxes(ctx, plot, ticks, yTicks, { xLabel: 'degree n (size x = pⁿ)', fmtY: (v) => (v === 0 ? '1' : `${p}^${v}`) });
      label(ctx, 'how many primes of degree n', plot.left, 12, INK.dim);
      const fine = Array.from({ length: 80 }, (_, i) => 0.5 + ((i + 0.5) / 80) * degree);
      drawCurve(ctx, plot, fine.map((x) => [x, x - logP(x)]), INK.smooth, 2);
      drawCurve(ctx, plot, fine.map((x) => [x, x / 2 + logP(2 / x)]), INK.proved, 1.5, [5, 4]);
      for (let d = 1; d <= degree; d++) {
        const count = sieve.standing[d];
        const error = Math.abs(count - p ** d / d);
        if (error > 0) disc(ctx, plot.x(d), plot.y(logP(error)), 3.5, INK.error);
        disc(ctx, plot.x(d), plot.y(logP(count)), 4.5, INK.prime);
      }
    },
    [sieve, sieve.strikes, degree, p],
  );

  // --- The zeta function ----------------------------------------------------------------
  const exact = polynomialZeta(p, s);
  const counts = Array.from(sieve.standing);
  const sums = counts.map((_, N) => polynomialZetaPartial(p, s, N));
  const products = counts.map((_, N) => polynomialEulerProduct(p, s, counts.slice(0, N + 1)));
  const zetaRef = useCanvas(
    (ctx, width, height) => {
      const top = exact * 1.25;
      const plot = makePlot(width, height, [0, degree], [1, top], { left: 46, right: 12, top: 26, bottom: 36 });
      const ticks = Array.from({ length: degree + 1 }, (_, i) => i);
      const yTicks = [1, 1 + (exact - 1) / 2, exact];
      drawAxes(ctx, plot, ticks, yTicks, { xLabel: 'using polynomials up to this degree', fmtY: (v) => fixed(v, 2) });
      label(ctx, `ζ(s) at s = ${fixed(s, 2)}, built two ways`, plot.left, 12, INK.dim);
      drawCurve(ctx, plot, [[0, exact], [degree, exact]], INK.text, 1, [4, 4]);
      drawCurve(ctx, plot, sums.map((v, N) => [N, v]), INK.smooth, 2);
      drawCurve(ctx, plot, products.map((v, N) => [N, Math.min(v, top * 2)]), INK.prime, 2);
      sums.forEach((v, N) => disc(ctx, plot.x(N), plot.y(v), 3, INK.smooth));
      products.forEach((v, N) => {
        if (v <= top) disc(ctx, plot.x(N), plot.y(v), 3, INK.prime);
      });
      label(ctx, '1/(1 − p^(1−s))', plot.left + plot.width - 4, plot.y(exact) - 9, INK.text, 'right');
    },
    [sieve, sieve.strikes, degree, p, s],
  );

  // --- Readouts ------------------------------------------------------------------------
  const brute = sieve.standing[degree];
  const gauss = irreducibleCount(p, degree);
  const size = p ** degree;
  const error = brute - size / degree;
  const root = Math.sqrt(size) / degree;
  const series = finished ? eulerProductSeries(sieve.standing, degree) : null;
  const seriesMatches = series ? series.every((c, k) => c === p ** k) : false;
  const probed = probe && probe.d <= degree ? monicFromIndex(probe.index, probe.d, p) : null;
  const probedSplit = probed ? splitOff(probed, p) : null;
  const listed = useMemo(() => {
    if (!finished) return [];
    const out: Poly[] = [];
    const row = sieve.struckBy[degree];
    for (let i = 0; i < row.length && out.length < 18; i++) if (row[i] === 0) out.push(monicFromIndex(i, degree, p));
    return out;
  }, [sieve, finished, degree, p]);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sieveRef}
          className="w-full cursor-crosshair touch-pan-y touch-pinch-zoom"
          style={{ height: 46 + degree * 38 }}
          onPointerDown={probeAt}
          onPointerMove={probeAt}
          role="img"
          aria-label={`The monic polynomials over the field with ${p} elements, one row for each degree from 1 to ${degree}. ${finished ? `The sieve has finished: ${brute} polynomials of degree ${degree} are left standing.` : 'A sieve is striking out the products.'}`}
        />
        <div className="grid sm:grid-cols-2">
          <canvas
            ref={countRef}
            className="h-[250px] w-full"
            role="img"
            aria-label={`The number of prime polynomials of each degree up to ${degree} over the field with ${p} elements, on a logarithmic scale, against the prediction and the size of the error. For degree ${degree} the count is ${brute}.`}
          />
          <canvas
            ref={zetaRef}
            className="h-[250px] w-full"
            role="img"
            aria-label={`Partial sums and partial Euler products of the zeta function of polynomials over the field with ${p} elements at s = ${fixed(s, 2)}, both approaching ${fixed(exact, 4)}.`}
          />
        </div>
      </div>
      <DemoControls>
        {!finished && sieve.totalStrikes > 0 && (
          <Progress fraction={sieve.strikes / sieve.totalStrikes} name="Sieving the polynomials">
            {grouped(sieve.strikes)} of {grouped(sieve.totalStrikes)} products formed, {sieve.sievingPrimes} primes used
          </Progress>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Coefficients modulo p =</span>
            <OptionGroup
              aria-label="The prime p"
              options={primeOptions(PRIMES)}
              value={p}
              onValueChange={(next) => {
                setP(next);
                restart(true);
              }}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Up to degree</span>
            <OptionGroup
              aria-label="Largest degree"
              options={Array.from({ length: HARD_MAX_DEGREE }, (_, i) => ({ value: i + 1, label: String(i + 1), disabled: i + 1 > maxDegreeFor(p) }))}
              value={degree}
              onValueChange={(next) => {
                setN(next);
                restart(true);
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (finished ? restart(true) : setPlaying(!playing))}>
            {finished ? 'Sieve again' : playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={stepOnce} disabled={finished}>
            Step: the next prime
          </ActionButton>
          <ActionButton onClick={() => restart(false)}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(brute)} label={finished ? `primes of degree ${degree}, left by the sieve` : `polynomials of degree ${degree} still standing`} tone="amber" />
          <DemoStat value={grouped(gauss)} label={`Gauss’s formula for degree ${degree}`} />
          <DemoStat value={fixed(size / degree, 1)} label={`the guess x/n, with x = ${p}^${degree} = ${grouped(size)}`} tone="cyan" />
          <DemoStat value={finished ? `${fixed(error, 1)}` : '…'} label={`error of the guess; √x/n is ${fixed(root, 1)}`} tone="rose" />
        </div>
        {finished && (
          <DemoCallout tone={brute === gauss ? undefined : 'rose'}>
            The sieve formed {grouped(sieve.strikes)} products from {sieve.sievingPrimes} primes and left {grouped(brute)}{' '}
            polynomials of degree {degree} standing; Gauss’s formula says {grouped(gauss)}. The guess x/n is off by{' '}
            {fixed(Math.abs(error), 1)}, which is {fixed(Math.abs(error) / root, 3)} times √x/n. Over the whole numbers an
            error of that size is what the Riemann hypothesis gives, and took until 2026 to prove. Here it is an identity:
            this zeta function has a pole at s = 1 and no zeros anywhere.
            {series && (
              <>
                {' '}
                Multiplied out as a power series in u = p<sup>−s</sup>, the product over the primes just found is 1 +{' '}
                {series[1]}u{degree >= 2 && <> + {grouped(series[2])}u²</>} + …, and{' '}
                {seriesMatches ? (
                  <>
                    every coefficient up to that of u<sup>{degree}</sup> is the matching power of {p}
                  </>
                ) : (
                  'the coefficients do not match'
                )}
                : each monic polynomial is a product of primes in exactly one way.
              </>
            )}
          </DemoCallout>
        )}
        <LabeledSlider
          label="s, where the zeta function is evaluated (the series needs s > 1)"
          value={s}
          displayValue={`s = ${fixed(s, 2)}`}
          min={1.1}
          max={3}
          step={0.05}
          onValueChange={setS}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sig(sums[degree], 7)} label={`sum over all ${grouped((p ** (degree + 1) - 1) / (p - 1))} monic polynomials of degree ≤ ${degree}`} tone="cyan" />
          <DemoStat value={sig(products[degree], 7)} label={finished ? `product over the primes of degree ≤ ${degree}` : 'product over everything still standing'} tone="amber" />
          <DemoStat value={sig(exact, 7)} label="closed form 1/(1 − p^(1−s))" />
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          {probed ? (
            <>
              <PolyText f={probed} />{' '}
              {probedSplit ? (
                <>
                  = (<PolyText f={probedSplit[0]} />) · (<PolyText f={probedSplit[1]} />): composite
                </>
              ) : (
                <>has no factor of lower degree: prime</>
              )}
            </>
          ) : (
            'Move over a row, or tap it, to pick out one polynomial and see whether it factors.'
          )}
        </p>
        {listed.length > 0 && (
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground">Primes of degree {degree}:</span>{' '}
            {listed.map((f, i) => (
              <React.Fragment key={i}>
                {i > 0 && ', '}
                <span className="whitespace-nowrap font-mono">
                  <PolyText f={f} />
                </span>
              </React.Fragment>
            ))}
            {brute > listed.length && <>, and {grouped(brute - listed.length)} more</>}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <caption className="mb-1 text-left text-muted-foreground">The dictionary between the two worlds</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal"></th>
                <th className="py-1 pr-3 font-normal">whole numbers</th>
                <th className="py-1 font-normal">
                  polynomials over F<sub>{p}</sub>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t align-top">
                <td className="py-1 pr-3 text-muted-foreground">primes</td>
                <td className="py-1 pr-3">2, 3, 5, 7, 11, …</td>
                <td className="py-1">monic polynomials with no factor of lower degree</td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1 pr-3 text-muted-foreground">size</td>
                <td className="py-1 pr-3">|n| = n</td>
                <td className="py-1">
                  |f| = {p}
                  <sup>deg f</sup>, the number of remainders on division by f
                </td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1 pr-3 text-muted-foreground">zeta function</td>
                <td className="py-1 pr-3">
                  ∑ n<sup>−s</sup> = ∏ (1 − p<sup>−s</sup>)<sup>−1</sup>
                </td>
                <td className="py-1">
                  ∑ |f|<sup>−s</sup> = ∏ (1 − |P|<sup>−s</sup>)<sup>−1</sup> = 1/(1 − {p}
                  <sup>1 − s</sup>)
                </td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1 pr-3 text-muted-foreground">prime number theorem</td>
                <td className="py-1 pr-3">about x/ln x primes up to x (1896)</td>
                <td className="py-1">
                  about x/n primes of size exactly x = {p}
                  <sup>n</sup>; n is the logarithm of x to base {p}
                </td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1 pr-3 text-muted-foreground">error term</td>
                <td className="py-1 pr-3">at most about √x · ln x, by the Riemann hypothesis (proved 2026)</td>
                <td className="py-1">at most 2√x/n, by Gauss’s formula</td>
              </tr>
              <tr className="border-t align-top">
                <td className="py-1 pr-3 text-muted-foreground">zeros of zeta</td>
                <td className="py-1 pr-3">infinitely many in the critical strip, all on the line (proved 2026)</td>
                <td className="py-1">none: the hypothesis holds with nothing to check</td>
              </tr>
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.prime}>still standing (prime, once the sieve is done); the exact count</Key>
          <Key colour={INK.smooth}>the guess x/n; the sum over all polynomials</Key>
          <Key colour={INK.error}>the error of the guess</Key>
          <Key colour={INK.proved} dashed>
            the bound 2√x/n
          </Key>
        </Legend>
        <DemoNote>
          Each row holds every monic polynomial of one degree, in counting order of its coefficients; a struck polynomial
          takes the colour of the degree of the prime that struck it, and rows too long to draw cell by cell show the share
          still standing as brightness. Only primes of degree up to half the largest are needed, as only primes up to a
          square root are needed for numbers. The left chart has a logarithmic vertical scale. Before the sieve finishes,
          the amber product on the right runs over everything still standing, and falls onto the sum as the composites
          go. Degrees are capped so that the longest row has at most a million polynomials.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
