'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { DISGUISES, PREDICATES, test } from '@/lib/proof-assistants/evaluate';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { Board, Caption } from '../shared/Kit';
import { INK } from '../shared/palette';

const MOST = 40;
const BOUND = 24;
const STATEMENTS = [
  { text: '∀ n : Nat, ∃ p : Nat, n < p ∧ prime p', name: 'infinitely many' },
  { text: '∀ n : Nat, ∃ p : Nat, n < p → prime p', name: 'one arrow in place of “and”' },
  { text: '∀ n : Nat, 2 < n ∧ even n → ∃ p q : Nat, prime p ∧ prime q ∧ p + q = n', name: 'Goldbach' },
  { text: '∀ n : Nat, 1 < n → ∃ p : Nat, prime p ∧ p ∣ n', name: 'everything has a prime factor' },
  { text: '∀ p a b : Nat, prime p ∧ p = a * b → a = 1 ∨ b = 1', name: 'primes do not split' },
  { text: 'prime 2 ∧ prime 3 ∧ ¬prime 4 ∧ ¬prime 1', name: 'four small tests' },
].map((s) => ({ ...s, e: parseExpr(s.text) }));
const NUMBERS = Array.from({ length: MOST + 1 }, (_, i) => i);
const TRUE_PRIMES = NUMBERS.filter(PREDICATES.prime);

export function WhatPrimeMeans() {
  const [set, setSet] = useState(() => new Set(NUMBERS.filter((n) => n % 2 === 1)));
  const results = useMemo(() => {
    const world = { bound: BOUND, reach: MOST, predicates: { ...PREDICATES, prime: (n: number) => set.has(n) } };
    // Three variables at once: a smaller limit is enough to break a wrong meaning, and keeps this quick.
    return STATEMENTS.map((s) => test(s.e, s.text.startsWith('∀ p a b') ? { ...world, bound: 16 } : world).ok);
  }, [set]);
  const real = set.size === TRUE_PRIMES.length && TRUE_PRIMES.every((p) => set.has(p));
  const passed = results.filter(Boolean).length;
  const now = real ? 'real' : DISGUISES.find((d) => NUMBERS.every((n) => d.is(n) === set.has(n)))?.id ?? '';
  const flip = (n: number) => {
    const next = new Set(set);
    if (!next.delete(n)) next.add(n);
    setSet(next);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>The numbers that count as “prime” in this file. Press one to change its mind.</Caption>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Numbers that count as prime">
          {NUMBERS.map((n) => (
            <button key={n} type="button" aria-pressed={set.has(n)} aria-label={`${n}`} onClick={() => flip(n)} className="h-9 w-9 rounded font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: set.has(n) ? INK.type : INK.panel, color: set.has(n) ? INK.background : INK.dim, fontWeight: set.has(n) ? 700 : 400 }}>{n}</button>
          ))}
        </div>
        <ul className="space-y-1.5">
          {STATEMENTS.map((s, i) => (
            <li key={s.name} className="rounded-md px-3 py-1.5" style={{ background: INK.panel, borderLeft: `3px solid ${results[i] ? INK.good : INK.bad}` }}>
              <p className="text-xs"><span className="font-semibold" style={{ color: results[i] ? INK.good : INK.bad }}>{results[i] ? '✓ still true' : '✕ now false'}</span> <span style={{ color: INK.dim }}>{s.name}</span></p>
              <code className="font-mono text-xs" style={{ overflowWrap: 'anywhere' }}>{s.text}</code>
            </li>
          ))}
        </ul>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Meaning of prime" options={[{ value: 'real', label: 'the true primes' }, ...DISGUISES.map((d) => ({ value: d.id, label: d.label }))]} value={now} onValueChange={(v) => setSet(new Set(v === 'real' ? TRUE_PRIMES : NUMBERS.filter(DISGUISES.find((d) => d.id === v)!.is)))} />
        <DemoCallout tone={real ? 'emerald' : 'amber'}>
          {real ? 'With the true primes all six hold, as far as they are tested here. Now give the word another meaning.'
            : passed === STATEMENTS.length ? 'Your meaning is wrong, and none of the six statements notices. More tests are needed.'
              : `The word “prime” now means something else, and ${passed === 1 ? 'one of the six statements is' : `${['none', 'one', 'two', 'three', 'four', 'five'][passed]} of the six statements are`} still true. The second one always is, so it says nothing about primes.`}
        </DemoCallout>
        <DemoNote>A definition is part of the statement. When reading somebody’s theorem, follow each word back to its definition, or check that it comes from a library that many people use. Tested for numbers up to {BOUND} (16 for “primes do not split”), looking for a p as far as {MOST}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
