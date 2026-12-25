'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { jacobiB, parseBig, showBig } from '@/lib/number-theory/big';
import { legendre } from '@/lib/number-theory/reciprocity';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Caption, Key, Reading, Readings, Stage, TextField, clamp, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRIMES = sieveOfEratosthenes(1000).slice(1);
const word = (v: number) => (v === 1 ? 'a square' : v === -1 ? 'not a square' : 'zero');

/** A chessboard of primes: row p and column q say whether q is a square on the clock of p. */
export function QuadraticReciprocityVisualizer() {
  const [size, setSize] = useState(60);
  const [order, setOrder] = useState<'size' | 'rest'>('size');
  const [flips, setFlips] = useState(false);
  const [pick, setPick] = useState<[number, number]>([3, 7]);
  const [top, setTop] = useState('1234567891011');
  const [bottom, setBottom] = useState('10^15+37');
  const primes = useMemo(() => {
    const some = PRIMES.slice(0, size);
    return order === 'size' ? some : [...some].sort((a, b) => (a % 4) - (b % 4) || a - b);
  }, [size, order]);
  const [p, q] = pick;
  const [pq, qp] = [legendre(q, p), legendre(p, q)];
  const both = p % 4 === 3 && q % 4 === 3;
  const at = (v: number, wide: number) => clamp(Math.floor(((v - 26) / (wide - 26)) * size), 0, size - 1);
  const [a, n] = [parseBig(top, 60), parseBig(bottom, 60)];
  const problem = 'error' in n ? n.error : !(n.value & BigInt(1)) || n.value < BigInt(3) ? 'use an odd number of at least 3' : null;
  const sum = !('error' in a) && !('error' in n) && !problem ? jacobiB(a.value, n.value) : null;
  return (
    <DemoFrame>
      <Board>
        <Caption>Rows are clocks p, columns are primes q. Filled means that q is a square on the clock of p. Touch a cell to compare it with its mirror image.</Caption>
        <Stage
          height="min(92vw, 560px)"
          label={`Squares among primes. On the clock of ${p}, ${q} is ${word(pq)}; on the clock of ${q}, ${p} is ${word(qp)}.`}
          deps={[primes, flips, pick]}
          onDrag={(e) => { const s = Math.min(e.w, e.h); const left = (e.w - s) / 2; const [c, r] = [at(e.x - left, s), at(e.y, s)]; setPick([primes[r], primes[c]]); }}
          onNudge={(r, u) => { const [i, j] = [primes.indexOf(p), primes.indexOf(q)]; setPick([primes[clamp((i < 0 ? 0 : i) - u, 0, size - 1)], primes[clamp((j < 0 ? 0 : j) + r, 0, size - 1)]]); }}
          draw={(ctx, w, h) => {
            const s = Math.min(w, h);
            const left = (w - s) / 2;
            const cell = (s - 26) / size;
            const X = (c: number) => left + 26 + c * cell;
            const Y = (r: number) => 26 + r * cell;
            const pad = Math.min(1, cell * 0.1);
            primes.forEach((pr, r) => primes.forEach((qc, c) => {
              const v = legendre(qc, pr);
              const odd = pr % 4 === 3 && qc % 4 === 3 && r !== c;
              const base = flips && odd ? INK.third : INK.prime;
              ctx.fillStyle = v === 1 ? base : v === 0 ? INK.axis : alpha(base, flips && odd ? 0.25 : 0.1);
              ctx.fillRect(X(c) + pad / 2, Y(r) + pad / 2, cell - pad, cell - pad);
            }));
            const every = Math.ceil(24 / cell);
            primes.forEach((v, i) => { if (i % every) return; text(ctx, String(v), X(i) + cell / 2, 14, { size: 10, colour: INK.dim }); text(ctx, String(v), left + 22, Y(i) + cell / 2, { size: 10, colour: INK.dim, align: 'right' }); });
            const [i, j] = [primes.indexOf(p), primes.indexOf(q)];
            if (i >= 0 && j >= 0) for (const [r, c, colour] of [[i, j, INK.white], [j, i, INK.other]] as const) {
              ctx.strokeStyle = colour;
              ctx.lineWidth = 2.5;
              ctx.strokeRect(X(c) - 1.5, Y(r) - 1.5, cell + 3, cell + 3);
            }
          }}
        />
        <Key items={[[INK.prime, 'q is a square'], [alpha(INK.prime, 0.2), 'it is not'], ...(flips ? [[INK.third, 'p and q both leave 3 on division by 4'] as const] : []), [INK.other, 'outlined in blue: the mirror image']]} />
        <Readings>
          <Reading name={`${q} on the clock of ${p}`} colour={pq === 1 ? INK.good : INK.bad}>{word(pq)}</Reading>
          <Reading name={`${p} on the clock of ${q}`} colour={qp === 1 ? INK.good : INK.bad}>{word(qp)}</Reading>
          <Reading name={`${p} and ${q}, divided by 4, leave`}>{p % 4} and {q % 4}</Reading>
          <Reading name="The two answers">{p === q ? '—' : pq === qp ? 'agree' : 'differ'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="Order of the primes" value={order} options={[{ value: 'size', label: 'By size' }, { value: 'rest', label: 'By remainder on division by 4' }]} onValueChange={setOrder} />
          <ToggleButton pressed={flips} onPressedChange={setFlips}>Mark where the mirror flips</ToggleButton>
        </div>
        <LabeledSlider label="Primes along each side" value={size} min={10} max={150} onValueChange={(v) => { setSize(v); setPick(([a, b]) => (PRIMES.indexOf(Math.max(a, b)) < v ? [a, b] : [3, 7])); }} />
        <DemoCallout tone={both ? 'violet' : undefined}>
          {p === q
            ? 'On the diagonal p and q are the same prime.'
            : both
              ? `${p} and ${q} both leave 3 on division by 4, so exactly one of them is a square on the other’s clock.`
              : `At least one of ${p} and ${q} leaves 1 on division by 4, so the two answers must agree.`}
        </DemoCallout>
        <div className="space-y-3 rounded-lg border p-3">
          <p className="text-sm font-medium">Use the law on numbers of any size</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label="Is this number a square…" value={top} onChange={setTop} error={'error' in a ? a.error : null} />
            <TextField label="…on this odd clock?" value={bottom} onChange={setBottom} error={problem} />
          </div>
          {sum && (
            <>
              <ol className="max-h-52 list-inside list-decimal space-y-0.5 overflow-y-auto font-mono text-xs [overflow-wrap:anywhere]">
                {sum.steps.map((s, i) => <li key={i}>{s.rule === 'reduce' ? 'take the remainder: ' : s.rule === 'twos' ? `take out ${s.twos} factor${s.twos === 1 ? '' : 's'} of 2: ` : `swap${s.both ? ' and change sign: ' : ': '}`}{s.sign < 0 ? '−' : '+'}({showBig(s.top, 24)} | {showBig(s.bottom, 24)})</li>)}
              </ol>
              <p className="text-sm"><strong>{sum.value === 0 ? '0: they share a factor.' : sum.value === 1 ? '1.' : '−1: not a square.'}</strong> {sum.value === 1 && 'If the clock is prime, the number is a square on it. On other clocks 1 leaves the question open.'}</p>
            </>
          )}
        </div>
        <DemoNote>The table is symmetric except in the marked cells, where every colour is reversed by the mirror. Carl Jacobi extended the symbol to clocks that are not prime, which is why no factoring is needed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
