'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { KNOWN, leastFactors, tableOf, type Known } from '@/lib/number-theory/multiplicative';
import { primeFactorization } from '@/lib/number-theory/primes';
import { parseExpression, valueOf } from '@/lib/number-theory/weave';
import { Axes, Board, Caption, Factors, Key, PixelSvg, Reading, Readings, Stage, TextField, clamp, count, dot, linear, niceTicks, segment, text, tickText } from '../shared/Kit';
import { INK, piece } from '../shared/palette';

const LIMIT = 2000;
const LEAST = leastFactors(LIMIT);
/** Every prime power the plot needs, as [p, k]. */
const POWERS = Array.from({ length: LIMIT - 1 }, (_, i) => primeFactorization(i + 2).factors).filter((f) => f.length === 1).map(([f]) => [f.prime, f.exponent] as const);
const CHOICES: { value: Known | 'own'; label: string }[] = [
  { value: 'd', label: 'Number of divisors' }, { value: 'sigma', label: 'Sum of divisors' }, { value: 'phi', label: 'Euler’s φ' },
  { value: 'mu', label: 'Möbius μ' }, { value: 'lambda', label: 'Liouville λ' }, { value: 'circle', label: 'Sums of two squares ÷ 4' }, { value: 'own', label: 'Your own' },
];
const show = (v: number) => (Number.isInteger(v) && Math.abs(v) < 1e12 ? count(v) : Math.abs(v) >= 1e6 || (v && Math.abs(v) < 1e-3) ? v.toExponential(2) : String(+v.toFixed(4)));

/** Choose values at prime powers and every other value follows. */
export function MultiplicativeFunctionPlotter() {
  const [which, setWhich] = useState<Known | 'own'>('d');
  const [typed, setTyped] = useState('p^k + k');
  const [n, setN] = useState(360);
  const [mean, setMean] = useState(false);
  const parsed = useMemo(() => {
    const e = parseExpression(typed, 'pk', true);
    if ('error' in e) return e;
    const f = (p: number, k: number) => valueOf(e.node, p, k);
    const bad = POWERS.find(([p, k]) => !(Math.abs(f(p, k)) < 1e9));
    if (bad) return { error: `at p = ${bad[0]}, k = ${bad[1]} that ${Number.isNaN(f(...bad)) || Math.abs(f(...bad)) === Infinity ? 'has no value' : 'is too large'}` };
    return { f };
  }, [typed]);
  const [own, setOwn] = useState<{ f: (p: number, k: number) => number }>(() => ({ f: (p, k) => p ** k + k }));
  if (!('error' in parsed) && parsed.f !== own.f) setOwn(parsed);
  const f = which === 'own' ? own.f : KNOWN[which];
  const table = useMemo(() => tableOf(f, LIMIT, LEAST), [f]);
  const averages = useMemo(() => { let s = 0; return table.map((v, i) => (i ? (s += v) / i : 0)); }, [table]);
  const values = mean ? averages : table;
  const [lo, hi] = useMemo(() => {
    let [a, b] = [0, 0];
    for (let i = 1; i <= LIMIT; i++) { a = Math.min(a, values[i]); b = Math.max(b, values[i]); }
    return a === b ? [a - 1, b + 1] : [a, b];
  }, [values]);
  const parts = primeFactorization(n).factors.map((q) => ({ p: q.prime, e: q.exponent, v: f(q.prime, q.exponent) }));
  const box = (w: number, h: number) => ({ left: 46, right: w - 18, top: 26, bottom: h - 34 });
  // The axes lie over the canvas in the same place.
  const height = 330;
  return (
    <DemoFrame>
      <Board>
        <div className="relative">
            <Stage
              height={height}
              label={`A dot for each value. n = ${n} chosen, with value ${show(table[n])}.`}
              deps={[values, lo, hi, n, mean]}
              onDrag={(p) => { const b = box(p.w, p.h); setN(clamp(Math.round(((p.x - b.left) / (b.right - b.left)) * LIMIT), 1, LIMIT)); }}
              onNudge={(r, u) => setN(clamp(n + r + 10 * u, 1, LIMIT))}
              draw={(ctx, w, h) => {
                const b = box(w, h);
                const [X, Y] = [linear(0, LIMIT, b.left, b.right), linear(lo, hi, b.bottom, b.top + 6)];
                for (let i = 1; i <= LIMIT; i++) {
                  const many = mean ? 1 : countPrimes(i);
                  ctx.fillStyle = piece(many === 0 ? 5 : many - 1);
                  ctx.fillRect(X(i) - 1, Y(values[i]) - 1, mean ? 2.5 : 2, mean ? 2.5 : 2);
                }
                segment(ctx, X(n), b.top, X(n), b.bottom, INK.faint);
                dot(ctx, X(n), Y(values[n]), 6, INK.white, INK.background);
                const right = X(n) > w * 0.6;
                text(ctx, `f(${n}) = ${show(table[n])}`, X(n) + (right ? -10 : 10), clamp(Y(values[n]) - 12, b.top + 8, b.bottom - 10), { size: 13, align: right ? 'right' : 'left', halo: true, mono: true });
              }}
            />
          <div className="pointer-events-none absolute inset-0">
            <PixelSvg height={height} label={`Values up to ${LIMIT}`}>
              {(w, h) => { const b = box(w, h); return <Axes box={b} x={linear(0, LIMIT, b.left, b.right)} y={linear(lo, hi, b.bottom, b.top + 6)} xTicks={niceTicks(0, LIMIT, w < 480 ? 4 : 8)} yTicks={niceTicks(lo, hi, 5)} xLabel="n" yLabel={mean ? 'average of f(1), …, f(n)' : 'f(n)'} formatY={(v) => (Math.abs(v) < 0.01 && v ? String(v) : tickText(v))} />; }}
            </PixelSvg>
          </div>
        </div>
        {!mean && <Key items={[[piece(0), 'one prime in n'], [piece(1), 'two'], [piece(2), 'three'], [piece(3), 'four']]} />}
        <div className="rounded-lg p-3 text-sm" style={{ background: INK.panel }}>
          <Caption>How the value at {count(n)} is put together</Caption>
          <p className="mt-1 font-mono [overflow-wrap:anywhere]">f(<Factors of={parts} />) = {parts.length ? parts.map((q, i) => <React.Fragment key={q.p}>{i > 0 && ' × '}<span style={{ color: piece(i) }}>f({q.p}{q.e > 1 && <sup>{q.e}</sup>})</span></React.Fragment>) : '1'} {parts.length > 0 && <>= {parts.map((q) => (q.v < 0 ? `(${show(q.v)})` : show(q.v))).join(' × ')} = <strong>{show(table[n])}</strong></>}</p>
        </div>
        <Readings>
          <Reading name="Lowest value here">{show(Math.min(...table.subarray(1)))}</Reading>
          <Reading name="Highest value here">{show(Math.max(...table.subarray(1)))}</Reading>
          <Reading name="Highest at n =">{count(table.indexOf(Math.max(...table.subarray(1)), 1))}</Reading>
          <Reading name={`Average up to ${count(n)}`}>{show(averages[n])}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Function" value={which} options={CHOICES} onValueChange={setWhich} />
        {which === 'own' && <TextField label="Its value at the prime power p^k" value={typed} maxLength={40} onChange={setTyped} error={'error' in parsed ? parsed.error : null} />}
        <LabeledSlider label="n" value={n} min={1} max={LIMIT} displayValue={count(n)} onValueChange={setN} />
        <ToggleButton pressed={mean} onPressedChange={setMean}>Show the running average</ToggleButton>
        <DemoCallout>
          {which === 'own'
            ? `You chose only the values at prime powers. All the others are forced by the rule that f(ab) = f(a) × f(b) when a and b share no factor.`
            : which === 'd' ? 'A divisor of n chooses an exponent from 0 to k for each prime, so there are k + 1 choices each time. The average grows like the natural logarithm of n.'
              : which === 'sigma' ? 'The divisors of a prime power add up to 1 + p + … + p^k. Multiplying these sums out gives every divisor of n once. The average is close to 0.822 n.'
                : which === 'phi' ? 'Among the numbers up to p^k, one in every p is a multiple of p, which leaves p^k − p^(k−1). The average is close to 0.304 n.'
                  : which === 'mu' ? 'Möbius gives 0 whenever a square divides n. Otherwise the sign says whether the number of primes is even or odd. The average drifts towards 0, and that fact is as deep as the prime number theorem.'
                    : which === 'lambda' ? 'Liouville counts primes with repeats: even gives 1 and odd gives −1. The two are close to balanced.'
                      : 'Multiply by 4 for the number of ways to write n as a sum of two squares, counting signs and order. The average tends to π / 4 ≈ 0.785, because the points fill a circle.'}
        </DemoCallout>
        <DemoNote>Drag across the plot to choose n. {which === 'own' ? 'Formulas may use p, k, whole numbers, + − * / ^ and brackets, for example (p^(k+1) − 1)/(p − 1).' : ''}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** How many different primes divide i. */
function countPrimes(i: number): number {
  let many = 0;
  while (i > 1) {
    const p = LEAST[i];
    many++;
    while (i % p === 0) i /= p;
  }
  return many;
}
