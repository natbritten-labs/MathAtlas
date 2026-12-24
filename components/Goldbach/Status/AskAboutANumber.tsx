'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { CHECKED_EVEN } from '@/lib/goldbach/records';
import { MAX_DIGITS, PROVEN_LIMIT, parseEven, splitLarge } from '@/lib/goldbach/window';
import { Board, TextField, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

/** What is known about one even number, theorem by theorem, and what this page can find out now. */
export function AskAboutANumber() {
  const [text, setText] = useState('10^30');
  const [n, setN] = useState(BigInt(10) ** BigInt(30));
  const parsed = useMemo(() => parseEven(text), [text]);
  const set = (t: string) => {
    setText(t);
    const r = parseEven(t);
    if (r.n !== null) setN(r.n);
  };
  const split = useMemo(() => splitLarge(n), [n]);
  const inside = n <= BigInt(CHECKED_EVEN);
  const proven = n < PROVEN_LIMIT;
  const lines: { ok: boolean; c: string; text: string }[] = [
    { ok: inside, c: INK.prime, text: inside ? 'It is inside the range where every even number has been checked, up to 4 × 10^18.' : 'It is beyond the complete check, which stops at 4 × 10^18.' },
    { ok: true, c: INK.good, text: 'It is a sum of at most four primes. That is a theorem for every number (Helfgott, 2013).' },
    { ok: false, c: INK.bad, text: 'Chen’s theorem in its proved, explicit form starts at e^(e^32.7), a number with about 69 trillion digits. It says nothing about this one.' },
    { ok: false, c: INK.bad, text: 'The theorems on “almost all” even numbers say that failures are rare. They never say that a particular number is safe.' },
  ];

  return (
    <DemoFrame>
      <Board>
        <p className="font-mono text-base font-semibold [overflow-wrap:anywhere]" style={{ color: INK.sum }}>{whole(n)}</p>
        <ul className="space-y-2">
          {lines.map((l) => (
            <li key={l.text} className="flex gap-2 rounded-md p-2" style={{ background: INK.panel }}>
              <span aria-hidden className="font-bold" style={{ color: l.c }}>{l.ok ? '✓' : '–'}</span>
              <span><MathText>{l.text}</MathText></span>
            </li>
          ))}
        </ul>
        <div className="rounded-md p-3" style={{ border: `1px solid ${split.p ? INK.picked : INK.bad}` }}>
          {split.p ? (
            <>
              <p style={{ color: INK.dim }}>Found on this page, after {split.tries} {split.tries === 1 ? 'try' : 'tries'}:</p>
              <p className="font-mono [overflow-wrap:anywhere]"><span style={{ color: INK.picked }}>{whole(split.p)}</span> + <span style={{ color: INK.prime }}>{whole(n - BigInt(split.p))}</span></p>
            </>
          ) : 'No split with a first prime below 100,000. The search stops there.'}
        </div>
      </Board>
      <DemoControls>
        <TextField label={`Any even number, up to ${MAX_DIGITS} digits`} value={text} onChange={set} error={parsed.error} maxLength={90} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => set('1742')}>1742</ActionButton>
          <ActionButton onClick={() => set('4*10^18 + 2')}>Just past the check</ActionButton>
          <ActionButton onClick={() => set('10^30')}><span>10<sup>30</sup></span></ActionButton>
          <ActionButton onClick={() => set('10^50')}><span>10<sup>50</sup></span></ActionButton>
        </div>
        <DemoCallout>
          {split.p
            ? proven
              ? `For this one number the question is closed: both parts are proved prime. The conjecture is about all of them, and no list of examples can cover all.`
              : 'The larger part passes twenty rounds of a test that composite numbers almost never survive. At this size that is strong evidence and not a proof of primality.'
            : 'Giving up is a limit of this page and says nothing about the conjecture.'}
        </DemoCallout>
        <DemoNote>If your entry cannot be used, the page keeps the last number that could.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
