'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { Kernel } from '@/lib/proof-assistants/kernel';
import { numeral, print } from '@/lib/proof-assistants/print';
import { run } from '@/lib/proof-assistants/reduce';
import { VECTORS } from '@/lib/proof-assistants/samples';
import { arithmeticKernel, checkFile, messageOf, readTerm } from '@/lib/proof-assistants/session';
import { type Term, spine } from '@/lib/proof-assistants/term';
import { Board, Box, Code, Key, TextField, sentence } from '../shared/Kit';
import { INK } from '../shared/palette';

const PRESETS = [
  { text: 'append a b', note: 'Two and three make five. Nobody counted: the length was worked out from the types.' },
  { text: 'first (append a b)', note: 'Taking the first entry is allowed, because the length is visibly a successor.' },
  { text: 'first Vec.nil', note: 'An empty list has no first entry. In many languages this fails while the program runs. Here it is refused before anything runs.' },
  { text: 'rest (rest (rest a))', note: 'There are only two entries, so there is no third to drop. The mistake is caught by its type.' },
  { text: 'same_length a b', note: 'This function asks for two lists of the same length n. For a, that n must be 2, and b does not fit.' },
  { text: 'same_length (append a b) (append b a)', note: 'One length is 3 + 2 and the other is 2 + 3. Both compute to 5, so the types agree.' },
  { text: 'fun (m n : Nat) (v : Vec m) (w : Vec n) => same_length (append v w) (append w v)', note: 'With letters in place of numbers the lengths are n + m and m + n. They are equal, but that takes a theorem. Computing alone does not show it, so this is refused.' },
];
let library: Kernel | null = null;
const vectors = () => (library ??= checkFile(VECTORS, arithmeticKernel()).kernel);
const entries = (t: Term): number[] | null => {
  const [h, args] = spine(t);
  if (h.k !== 'const') return null;
  if (h.name === 'Vec.nil') return [];
  if (h.name !== 'Vec.cons') return null;
  const tail = entries(args[2]);
  const n = numeral(args[1]);
  return tail && n !== null ? [n, ...tail] : null;
};
function look(text: string): { type: string; list: number[] | null; value: string; error?: string } {
  try {
    const k = vectors();
    const { term, type } = readTerm(text, k);
    const value = run(term, k, 1500);
    return { type: print(run(type, k, 500).result), list: entries(value.result), value: value.finished ? print(value.result) : 'too long to compute here' };
  } catch (e) {
    return { type: '', list: null, value: '', error: messageOf(e) };
  }
}

export function LengthInTheType() {
  const [text, setText] = useState('append a b');
  const seen = useMemo(() => look(text), [text]);
  const preset = PRESETS.find((p) => p.text === text);
  const row = (name: string, xs: readonly number[], tone: string) => (
    <div className="flex flex-wrap items-center gap-1 font-mono text-sm">
      <span className="mr-1" style={{ color: tone }}>{name}</span>
      {xs.map((x, i) => <span key={i} className="flex h-8 min-w-8 items-center justify-center rounded px-1 font-bold" style={{ background: tone, color: INK.background }}>{x}</span>)}
      <span className="ml-1 text-xs" style={{ color: INK.type }}>: Vec {xs.length}</span>
    </div>
  );
  return (
    <DemoFrame>
      <Board>
        {row('a', [3, 1], INK.known)}
        {row('b', [4, 1, 5], INK.goal)}
        <Box tone={seen.error ? INK.bad : INK.good} title={seen.error ? '✕ Refused before running' : '✓ Accepted'}>
          <Code text={text || ' '} />
          {seen.error ? <p className="mt-2 text-xs" style={{ color: INK.bad }}>{sentence(seen.error)}</p> : (
            <div className="mt-2 space-y-1">
              {seen.list ? row('=', seen.list, INK.good) : <Code text={`= ${seen.value.length > 160 ? `${seen.value.slice(0, 160)}…` : seen.value}`} small />}
              <Code text={`type: ${seen.type}`} small colour={INK.type} />
            </div>
          )}
        </Box>
        <Key items={[[INK.known, 'the list a'], [INK.goal, 'the list b'], [INK.good, 'the result']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Expression" options={PRESETS.map((p, i) => ({ value: p.text, label: i === 6 ? 'the same, for any two lists' : p.text }))} value={text} onValueChange={setText} />
        <TextField label="Or write your own with append, first, rest, same_length, Vec.nil and Vec.cons" value={text} onChange={setText} maxLength={120} />
        <DemoCallout tone={seen.error ? 'rose' : 'emerald'}>{preset?.note ?? (seen.error ? 'The types do not fit, so there is nothing to run.' : 'The types fit. The length in the type is right without a test.')}</DemoCallout>
        <DemoNote>Vec n is the type of lists of exactly n numbers. append has a type that reads: for all m and n, from a list of length m and one of length n it makes a list of length n + m. A type that mentions a value is called a dependent type.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
