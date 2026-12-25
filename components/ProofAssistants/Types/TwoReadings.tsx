'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { arithmeticKernel, checkFile } from '@/lib/proof-assistants/session';
import { type Free, type Term, fresh, open, spine } from '@/lib/proof-assistants/term';
import { Board, Box, Code } from '../shared/Kit';
import { INK } from '../shared/palette';

const OBJECTS = [
  { id: 'swap', label: 'Swap', source: 'theorem x (p q : Prop) : p ∧ q → q ∧ p := fun h => And.intro (And.right h) (And.left h)' },
  { id: 'compose', label: 'One after another', source: 'theorem x (p q r : Prop) : (p → q) → (q → r) → p → r := fun f g a => g (f a)' },
  { id: 'share', label: 'Use twice', source: 'theorem x (p q r : Prop) : (p → q) → (p → r) → p → q ∧ r := fun f g a => And.intro (f a) (g a)' },
  { id: 'contra', label: 'Backwards', source: 'theorem x (p q : Prop) : (p → q) → ¬q → ¬p := fun f n a => n (f a)' },
  { id: 'choice', label: 'A choice', source: 'theorem x (p q r : Prop) : (p → r) → p ∧ q → r ∨ q := fun f h => Or.inl (f (And.left h))' },
] as const;
interface Row {
  depth: number;
  says: string;
  program: string;
  proof: string;
}
const WORDS: Record<string, [program: string, proof: string]> = {
  'And.intro': ['Make a pair of these two values.', 'Both halves are proved, so “and” holds.'],
  'And.left': ['Take the first part of this pair.', 'From “and”, its first half follows.'],
  'And.right': ['Take the second part of this pair.', 'From “and”, its second half follows.'],
  'Or.inl': ['Label this value “first”.', 'The first of the two holds, so “or” does.'],
};
function rowsOf(source: string): Row[] {
  const report = checkFile(source, arithmeticKernel());
  const d = report.lines[0].decl;
  if (d?.k !== 'def') throw new Error(report.lines[0].message);
  const k = report.kernel;
  const rows: Row[] = [];
  const visit = (t: Term, depth: number): void => {
    if (t.k === 'lam') {
      const x: Free = fresh(t.x, t.a);
      if (t.a.k !== 'sort') {
        rows.push({ depth, says: print(k.infer(t)), program: `A function. Call its input ${t.x}.`, proof: `Suppose ${print(t.a)}. Call this fact ${t.x}.` });
        depth++;
      }
      visit(open(t.b, x), depth);
      return;
    }
    const says = print(k.infer(t));
    const [h, args] = spine(t);
    if (h.k === 'const' && WORDS[h.name]) {
      const [program, proof] = WORDS[h.name];
      rows.push({ depth, says, program, proof });
      args.slice(2).forEach((a) => visit(a, depth + 1));
    } else if (args.length) {
      const f = print(h);
      rows.push({ depth, says, program: `Call ${f} with this value.`, proof: `${f} says: if ${print((k.whnf(k.infer(h)) as Extract<Term, { k: 'pi' }>).a)}, then this. And its condition holds.` });
      args.forEach((a) => visit(a, depth + 1));
    } else rows.push({ depth, says, program: `The input ${print(t)}.`, proof: `This was supposed: it is ${print(t)}.` });
  };
  k.begin();
  k.watch = undefined;
  visit(d.value, 0);
  return rows;
}

export function TwoReadings() {
  const [id, setId] = useState('swap');
  const [row, setRow] = useState(1);
  const object = OBJECTS.find((o) => o.id === id)!;
  const rows = useMemo(() => rowsOf(object.source), [object]);
  const at = Math.min(row, rows.length - 1);
  const column = (key: 'program' | 'proof', title: string, tone: string) => (
    <Box tone={tone} title={title}>
      <div role="group" aria-label={title} className="space-y-1">
        {rows.map((r, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === at}
            onClick={() => setRow(i)}
            className="block min-h-9 w-full rounded px-2 py-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
            style={{ marginLeft: r.depth * 12, width: `calc(100% - ${r.depth * 12}px)`, background: i === at ? INK.picked : INK.panel, color: i === at ? INK.background : INK.text }}
          >
            {r[key]}
          </button>
        ))}
      </div>
    </Box>
  );
  return (
    <DemoFrame>
      <Board>
        <Code text={object.source.slice(object.source.indexOf(':= ') + 3)} />
        <div className="grid gap-3 sm:grid-cols-2">
          {column('program', 'Read as a program', INK.known)}
          {column('proof', 'Read as a proof', INK.type)}
        </div>
        <Box tone={INK.picked} title="The type of the chosen part, which is also the statement it proves"><Code text={rows[at].says} /></Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Object" options={OBJECTS.map((o) => ({ value: o.id, label: o.label }))} value={id} onValueChange={(v) => { setId(v); setRow(1); }} />
        <DemoCallout>The program reads “{rows[at].program}” The proof reads “{rows[at].proof}” It is one and the same line of text, and a checker does not know which reading you have in mind.</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
