'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { value } from '@/lib/proof-assistants/evaluate';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { print } from '@/lib/proof-assistants/print';
import { run } from '@/lib/proof-assistants/reduce';
import { arithmeticKernel, messageOf, readTerm } from '@/lib/proof-assistants/session';
import { type Term, fresh, open } from '@/lib/proof-assistants/term';
import { Board, Box, Code, Panels, TextField, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';

const PAIRS = [
  { id: 'four', label: '2 + 2 and 4', a: '2 + 2', b: '4' },
  { id: 'back', label: 'n + 0 and n', a: 'n + 0', b: 'n' },
  { id: 'front', label: '0 + n and n', a: '0 + n', b: 'n' },
  { id: 'mix', label: 'm + 3 and m + 1 + 2', a: 'm + 3', b: 'm + 1 + 2' },
  { id: 'comm', label: 'm + n and n + m', a: 'm + n', b: 'n + m' },
  { id: 'differ', label: '2 * n and n + 1', a: '2 * n', b: 'n + 1' },
] as const;
interface Side {
  term: Term | null;
  normal: string;
  steps: number;
  finished?: boolean;
  error?: string;
}
function sideOf(text: string): Side {
  try {
    const k = arithmeticKernel();
    const { term, type } = readTerm(`fun (m n : Nat) => ((${text}) : Nat)`, k);
    if (term.k !== 'lam' || type.k !== 'pi') throw new Error('a number is expected');
    const m = fresh('m', term.a);
    const inner = open(term.b, m);
    const body = inner.k === 'lam' ? open(inner.b, fresh('n', inner.a)) : inner;
    const r = run(body, k, 1200);
    return { term, normal: r.finished ? print(r.result) : '', steps: r.steps, finished: r.finished };
  } catch (e) {
    return { term: null, normal: '', steps: 0, error: messageOf(e) };
  }
}
/** The first small case in which the two differ, null if none of them does, or undefined if they cannot be tested. */
function difference(a: string, b: string): string | null | undefined {
  try {
    const [x, y] = [parseExpr(a), parseExpr(b)];
    for (let m = 0; m <= 6; m++) for (let n = 0; n <= 6; n++) {
      const [u, v] = [value(x, { m, n }), value(y, { m, n })];
      if (u !== v) return `for m = ${m} and n = ${n}, the first is ${u} and the second is ${v}`;
    }
  } catch {
    return undefined;
  }
  return null;
}

export function SameByComputing() {
  const [a, setA] = useState<string>('0 + n');
  const [b, setB] = useState<string>('n');
  const [x, y] = useMemo(() => [sideOf(a), sideOf(b)], [a, b]);
  const verdict = useMemo(() => {
    if (!x.term || !y.term) return null;
    const agree = arithmeticKernel().fork().agree(x.term, y.term);
    return agree === null ? 'limit' : agree ? 'same' : 'not';
  }, [x, y]);
  const differs = useMemo(() => difference(a, b), [a, b]);
  const error = x.error ?? y.error;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          {([[a, x], [b, y]] as const).map(([text, s], i) => (
            <Box key={i} tone={s.error ? INK.bad : INK.known} title={i ? 'Second' : 'First'}>
              <Code text={text || ' '} />
              {s.error ? <p className="mt-1 text-xs" style={{ color: INK.bad }}>{sentence(s.error)}</p> : <p className="mt-1 text-xs" style={{ color: INK.dim }}>{!s.finished ? `is still computing after ${s.steps} steps, where we stop it` : s.normal.includes('Nat.rec') ? `gets stuck after ${s.steps} ${s.steps === 1 ? 'step' : 'steps'}, in a loop that waits for a letter:` : `computes in ${s.steps} ${s.steps === 1 ? 'step' : 'steps'} to`} <span className="break-words font-mono text-[13px]" style={{ color: INK.picked, overflowWrap: 'anywhere' }}>{s.normal}</span></p>}
            </Box>
          ))}
        </Panels>
        {verdict && <Box tone={verdict === 'same' ? INK.good : verdict === 'limit' ? INK.axiom : INK.bad} title={verdict === 'same' ? '✓ Eq.refl proves that they are equal' : verdict === 'limit' ? 'The kernel gave up at its step limit' : '✕ Eq.refl is refused'}><Code text={`theorem test (m n : Nat) : ${a} = ${b} := Eq.refl`} small /></Box>}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Pair" options={PAIRS.map((p) => ({ value: p.id, label: p.label }))} value={PAIRS.find((p) => p.a === a && p.b === b)?.id ?? ''} onValueChange={(id) => { const p = PAIRS.find((q) => q.id === id)!; setA(p.a); setB(p.b); }} />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="First expression, in m, n, numbers, + and *" value={a} onChange={setA} maxLength={40} />
          <TextField label="Second expression" value={b} onChange={setB} maxLength={40} />
        </div>
        <DemoCallout tone={verdict === 'same' ? 'emerald' : error || differs ? 'rose' : undefined}>
          {error ? 'One of the two cannot be read as a number.'
            : verdict === 'same' ? 'Both compute to the same expression, so they are equal by definition. The proof is one word, and the kernel does the computing.'
              : verdict === 'limit' ? 'The numbers are too large for this small kernel, so there is no verdict.'
                : differs === undefined ? 'The kernel cannot see by computing that they are equal. That alone does not say whether they are.' : differs ? `They are not equal: ${differs}.`
                  : 'They agree in every small case, but computing gets stuck on the letters before the two look alike. It takes a proof, by induction, to show that they are always equal.'}
        </DemoCallout>
        <DemoNote>Addition is defined by its second number: m + 0 is m, and m + (k + 1) is one more than m + k. So n + 0 computes, and 0 + n has to wait until it knows what n is.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
