'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { parseBig } from '@/lib/number-theory/big';
import { primeFactorization } from '@/lib/number-theory/primes';
import { SIEVE_DIGITS, combinations, combine, smallSieve, type SmallSieve } from '@/lib/number-theory/quadratic-sieve';
import { Board, Caption, Factors, Key, Reading, Readings, Stage, TextField, clamp, count, plural, useLoop, useStill } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRESETS = [{ value: '1649', label: '1649' }, { value: '87463', label: '87,463' }, { value: '16843009', label: '16,843,009' }, { value: '100192063', label: '100,192,063' }];
const START = smallSieve(87463) as SmallSieve;
const read = (text: string): SmallSieve | { error: string } => {
  const r = parseBig(text, SIEVE_DIGITS);
  return 'error' in r ? r : smallSieve(Number(r.value));
};

/** A quadratic sieve by hand: strike with small primes, then multiply survivors until every exponent is even. */
export function SquaresFromPieces() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [typed, setTyped] = useState('87463');
  const [sieve, setSieve] = useState(START);
  const [error, setError] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [chosen, setChosen] = useState<number[]>([]);
  const [spot, setSpot] = useState(0);
  const { n, base, values, left, relations, first } = sieve;
  const type = (s: string) => {
    setTyped(s);
    const r = read(s);
    if ('error' in r) { setError(r.error); return; }
    setError(null);
    setSieve(r);
    setChosen([]);
    setSpot(0);
    setTime(0);
    setRunning(true);
  };
  useLoop(box, running && !still && time < base.length, (dt) => setTime((t) => Math.min(base.length, t + dt * 1.6)));
  const struck = still && running ? base.length : Math.floor(time);
  const last = struck ? base[struck - 1] : null;
  const now = left[struck];
  const found = relations.map((r, i) => ({ ...r, i })).filter((r) => now[r.x - first] === 1);
  const picked = chosen.filter((i) => found.some((r) => r.i === i));
  const ways = useMemo(() => combinations(sieve), [sieve]);
  const sum = useMemo(() => combine(sieve, picked), [sieve, picked.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const odd = base.filter((_, k) => sum.powers[k] % 2);
  const at = clamp(spot, 0, values.length - 1);
  const strike = (k: number) => { setRunning(false); setTime(clamp(k, 0, base.length)); };
  const toggle = (i: number) => setChosen(picked.includes(i) ? picked.filter((v) => v !== i) : [...picked, i]);
  const suggest = () => {
    strike(base.length);
    const key = [...picked].sort((a, b) => a - b).join();
    setChosen(ways[(ways.findIndex((w) => w.join() === key) + 1) % ways.length]);
  };
  const shape = (w: number, h: number) => { const across = Math.ceil(Math.sqrt((values.length * w) / h)); return { across, s: w / across, t: h / Math.ceil(values.length / across) }; };
  const pieces = primeFactorization(values[at]).factors.map((f) => ({ p: f.prime, e: f.exponent }));
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Caption>Each cell holds x² − {count(n)}, for x from {count(first)} to {count(first + values.length - 1)}. Dividing by a small prime fills a cell further. A full cell has broken into small primes completely.</Caption>
        <Stage
          height="clamp(150px, 30vw, 220px)"
          label={`${values.length} values. ${found.length} have broken up after ${struck} primes. At x = ${first + at} the value is ${values[at]}.`}
          deps={[sieve, struck, at, chosen]}
          onDrag={(p) => { const { across, s, t } = shape(p.w, p.h); setSpot(clamp(clamp(Math.floor(p.y / t), 0, 1e4) * across + clamp(Math.floor(p.x / s), 0, across - 1), 0, values.length - 1)); }}
          onNudge={(r, u) => setSpot(clamp(at + r - 10 * u, 0, values.length - 1))}
          draw={(ctx, w, h) => {
            const { across, s, t } = shape(w, h);
            const gap = s > 9 ? 1.5 : 0.5;
            values.forEach((v, i) => {
              const [x, y] = [(i % across) * s + gap, Math.floor(i / across) * t + gap];
              const [cw, ch] = [s - 2 * gap, t - 2 * gap];
              const whole = now[i] === 1;
              const share = whole ? 1 : 1 - Math.log(now[i]) / Math.log(v);
              ctx.fillStyle = INK.panel;
              ctx.fillRect(x, y, cw, ch);
              ctx.fillStyle = whole ? INK.prime : alpha(INK.third, 0.6);
              ctx.fillRect(x, y + ch * (1 - share), cw, ch * share);
              if (last && struck <= base.length && v % last.p === 0 && time < base.length) {
                ctx.strokeStyle = INK.other;
                ctx.lineWidth = Math.min(2, s / 5);
                ctx.strokeRect(x, y, cw, ch);
              }
            });
            const mark = (i: number, colour: string) => { ctx.strokeStyle = colour; ctx.lineWidth = 2.5; ctx.strokeRect((i % across) * s, Math.floor(i / across) * t, s, t); };
            picked.forEach((i) => mark(relations[i].x - first, INK.good));
            mark(at, INK.white);
          }}
        />
        <Key items={[[INK.other, last ? `outlined: divisible by ${last.p}, at even spacing` : 'outlined: divisible by the latest prime'], [alpha(INK.third, 0.8), 'divided in part'], [INK.prime, 'broken up completely']]} />
        <p className="font-mono text-sm [overflow-wrap:anywhere]">{count(first + at)}<sup>2</sup> − {count(n)} = {count(values[at])}{(pieces.length > 1 || pieces.some((f) => f.e > 1)) && <> = <Factors of={pieces} /></>}</p>
        <Caption>The values that broke up, with their exponents. Choose rows by touching them. Make every total even.</Caption>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-center font-mono text-xs tabular-nums">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th scope="col" className="px-1 py-1 text-left font-normal">x</th>
                {base.map((b, k) => <th key={b.p} scope="col" className="px-0.5 font-normal" style={{ color: k < struck ? INK.text : INK.dim }}>{b.p}</th>)}
              </tr>
            </thead>
            <tbody>
              {found.map((r) => {
                const on = picked.includes(r.i);
                return (
                  // The button in the row takes keyboard presses, and its clicks reach the row as well.
                  <tr key={r.x} onClick={() => { toggle(r.i); setSpot(r.x - first); }} className="cursor-pointer" style={{ background: on ? alpha(INK.good, 0.18) : undefined }}>
                    <td className="p-0 text-left"><button type="button" aria-pressed={on} aria-label={`Row for x = ${r.x}`} className="min-h-7 px-1 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ color: on ? INK.good : INK.prime }}>{r.x}</button></td>
                    {r.powers.map((e, k) => <td key={k} className="px-0.5" style={{ color: e % 2 ? INK.white : INK.dim, fontWeight: e % 2 ? 700 : 400, background: e % 2 ? alpha(INK.other, 0.3) : undefined }}>{e || '·'}</td>)}
                  </tr>
                );
              })}
              {!found.length && <tr><td colSpan={base.length + 1} className="py-3 text-left font-sans" style={{ color: INK.dim }}>None yet. Strike with more primes.</td></tr>}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: `1px solid ${INK.axis}` }}>
                <th scope="row" className="px-1 py-1.5 text-left font-normal">total</th>
                {sum.powers.map((e, k) => <td key={k} className="px-0.5 font-bold" style={{ color: !picked.length ? INK.dim : e % 2 ? INK.bad : INK.good }}>{e}</td>)}
              </tr>
            </tfoot>
          </table>
        </div>
        <Key items={[[alpha(INK.other, 0.5), 'odd exponent'], [INK.bad, 'odd total: spoils the square'], [INK.good, 'even total']]} />
        <Readings>
          <Reading name="Rows chosen">{picked.length}</Reading>
          <Reading name="X, the x multiplied, mod n">{sum.square ? count(sum.X) : '—'}</Reading>
          <Reading name="Y, the square root, mod n">{sum.square ? count(sum.Y) : '—'}</Reading>
          <Reading name="Common factor of X − Y and n" colour={sum.factor ? INK.good : sum.square ? INK.bad : INK.text}>{sum.square ? (sum.factor ? count(sum.factor) : sum.X === sum.Y ? count(n) : '1') : '—'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-[14rem_1fr] sm:items-end">
          <TextField label={`An odd number of up to ${SIEVE_DIGITS} digits`} value={typed} maxLength={16} onChange={type} error={error} />
          <OptionGroup aria-label="Numbers to factor" value={typed} options={PRESETS} onValueChange={type} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => strike(struck + 1)} disabled={struck >= base.length}>{struck < base.length ? `Strike with ${base[struck].p}` : 'All primes used'}</ActionButton>
          <ActionButton onClick={() => { strike(0); setChosen([]); }} disabled={!struck}>Start again</ActionButton>
          <ActionButton onClick={suggest}>{picked.length && sum.square ? 'Show another choice' : 'Show a choice that works'}</ActionButton>
          <ActionButton onClick={() => setChosen([])} disabled={!picked.length}>Clear the rows</ActionButton>
        </div>
        <DemoCallout tone={sum.factor ? 'emerald' : sum.square ? 'rose' : undefined}>
          {sum.factor
            ? `X² and Y² leave the same remainder, so ${count(n)} divides (X − Y)(X + Y). It divides neither bracket alone, and so its factors are shared out between them: ${count(n)} = ${count(sum.factor)} × ${count(n / sum.factor)}.`
            : sum.square
              ? `A square, but no luck. ${count(n)} divides ${sum.X === sum.Y ? 'X − Y' : 'X + Y'} as a whole, so nothing splits. For a product of two primes this happens about half the time. Choose other rows.`
              : picked.length
                ? `Not a square yet. ${odd.length === 1 ? `The total for ${odd[0].p} is` : `The totals for ${odd.map((b) => b.p).join(', ')} are`} odd. Add a row that is odd in the same places, or take one away.`
                : struck < base.length
                  ? `${count(n)} is a square on the clocks of ${base.map((b) => b.p).join(', ')}, and only these small primes can divide the values. Each one hits at even spacing, so there is no need to try the others.`
                  : `${plural(found.length, 'row')} and only ${base.length} primes. With more rows than primes, some choice of rows must have even totals everywhere.`}
        </DemoCallout>
        <DemoNote>Carl Pomerance devised the quadratic sieve in 1981. In 1994 a large relative of it factored a number of 129 digits that had stood as a challenge since 1977.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
