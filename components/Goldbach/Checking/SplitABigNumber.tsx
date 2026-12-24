'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MAX_DIGITS, PROVEN_LIMIT, parseEven, splitWindow } from '@/lib/goldbach/window';
import { Board, Caption, Key, PixelSvg, TextField, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const ROWS = 16;
const CHECKED = BigInt(4) * BigInt(10) ** BigInt(18);

/** Split a large even number and the ones after it, each with its smallest possible prime. */
export function SplitABigNumber() {
  const [text, setText] = useState('10^18');
  const [n, setN] = useState(() => BigInt(10) ** BigInt(18));
  const parsed = useMemo(() => parseEven(text), [text]);
  const set = (t: string) => {
    setText(t);
    const r = parseEven(t);
    if (r.n !== null) setN(r.n);
  };
  const splits = useMemo(() => splitWindow(n, ROWS), [n]);
  const hardest = splits.reduce((a, b) => (b.p > a.p ? b : a));
  const missed = splits.filter((s) => !s.p).length;
  const top = Math.max(10, hardest.p);
  const proven = n + BigInt(2 * ROWS) < PROVEN_LIMIT;
  const first = splits[0];

  return (
    <DemoFrame>
      <Board>
        <p className="[overflow-wrap:anywhere]">
          <span className="font-mono font-semibold" style={{ color: INK.sum }}>{whole(n)}</span> ={' '}
          {first.p ? <><span className="font-mono font-semibold" style={{ color: INK.picked }}>{whole(first.p)}</span> + <span className="font-mono font-semibold" style={{ color: INK.prime }}>{whole(n - BigInt(first.p))}</span></> : 'no split found with a first prime below 100,000'}
        </p>
        <Caption>The smallest prime that works, for this number and the next {ROWS - 1} even numbers</Caption>
        <PixelSvg height={ROWS * 20 + 8} label={`Smallest primes: ${splits.map((s) => s.p).join(', ')}.`}>
          {(w) => {
            const left = 44;
            return splits.map((s, i) => {
              const y = 4 + i * 20;
              const len = ((w - left - 56) * s.p) / top;
              return (
                <g key={i}>
                  <text x={left - 8} y={y + 13} fontSize={12} textAnchor="end" fill={INK.dim}>{i ? `+${2 * i}` : 'n'}</text>
                  <rect x={left} y={y + 2} width={Math.max(2, len)} height={14} rx={2} fill={i === 0 ? INK.picked : INK.prime} />
                  <text x={left + Math.max(2, len) + 6} y={y + 13} fontSize={12} fill={INK.text}>{s.p || 'none found'}</text>
                </g>
              );
            });
          }}
        </PixelSvg>
        <Key items={[[INK.picked, 'your number'], [INK.prime, 'the even numbers after it']]} />
      </Board>
      <DemoControls>
        <TextField label="Even number, or a form such as 10^18 + 2" value={text} onChange={set} error={parsed.error} maxLength={90} />
        <div className="flex flex-wrap gap-2">
          {['1000000', '4*10^18', '3325581707333960528', '10^24', '10^40'].map((t) => <ActionButton key={t} onClick={() => set(t)}>{t === '3325581707333960528' ? 'The hardest one checked' : t === '1000000' ? '1,000,000' : <span>{t.startsWith('4') ? '4 × ' : ''}10<sup>{t.split('^')[1]}</sup></span>}</ActionButton>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(hardest.p)} label={`largest first prime among these ${ROWS}`} />
          <DemoStat value={whole(splits.reduce((s, x) => s + x.tries, 0))} label="primes tried for all of them" />
        </div>
        <DemoCallout>
          {missed
            ? `The search gave up on ${missed} of these numbers after trying every first prime below 100,000. That is a limit of the search and not an exception to the conjecture.`
            : proven
              ? n + BigInt(2 * (ROWS - 1)) <= CHECKED
                ? 'These numbers are inside the range that has been checked completely. Notice how small the first prime is: usually well under a thousand.'
                : n <= CHECKED
                ? 'The complete check stops at 4 × 10^18, in the middle of this list. The numbers just past it split as easily as the ones before.'
                : 'These numbers are beyond the complete check, yet each one splits in a moment. One number at a time is easy. All of them at once is the problem.'
              : 'Beyond about 3.3 × 10^24 the quick test used here is no longer a proof, so the larger numbers in these sums are probable primes.'}
        </DemoCallout>
        <DemoNote>Up to {MAX_DIGITS} digits. If your entry cannot be used, the picture keeps the last number that could. Primality is decided by the Miller–Rabin test, which with these bases is a proof below 3.3 × 10<sup>24</sup> (Sorenson and Webster, 2017).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
