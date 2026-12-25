'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type Formula, Theorem, assume, detach, discharge, equal, text, valid } from '@/lib/proof-assistants/door';
import { Board, Box, Caption } from '../shared/Kit';
import { INK } from '../shared/palette';

const [p, q, r] = ['p', 'q', 'r'].map((name): Formula => ({ k: 'atom', name }));
const imp = (a: Formula, b: Formula): Formula => ({ k: 'imp', a, b });
const pq = imp(p, q);
const qr = imp(q, r);
const FORMULAS = [p, q, pq, qr, imp(p, qr)];
const chain = () => {
  const x = assume(p);
  const f = assume(pq);
  const g = assume(qr);
  return [x, f, g, detach(f, x)];
};
const GOALS = [
  { goal: imp(p, p), hint: 'Assume p, then take p out as a condition.' },
  { goal: imp(p, imp(q, p)), hint: 'Assume p. Take out q, although it was never used, and then p.' },
  { goal: imp(pq, imp(qr, imp(p, r))), hint: 'Assume all three. Feed p to the first and the result to the second. Then take out p, then q → r, then p → q.' },
];
const MAX = 12;
type Note = { good: boolean; says: string };

export function MilnersDoor() {
  const [shelf, setShelf] = useState<Theorem[]>(chain);
  const [first, setFirst] = useState(2);
  const [second, setSecond] = useState(3);
  const [formula, setFormula] = useState(0);
  const [note, setNote] = useState<Note>({ good: true, says: 'The four objects on the shelf were made by the rules. Give the third one (q → r) the fourth one (q), and see what comes out.' });
  const line = (t: Theorem) => `${t.given.length ? `${t.given.map((g) => text(g)).join(',  ')}  ` : ''}⊢ ${text(t.says)}`;
  const keep = (make: () => Theorem, how: string) => {
    if (shelf.length >= MAX) return setNote({ good: false, says: `The shelf is full at ${MAX}. Clear it to go on.` });
    try {
      const t = make();
      setShelf([...shelf, t]);
      setNote({ good: true, says: `${how} The new object says: ${line(t)}.` });
    } catch (e) {
      setNote({ good: false, says: `The door stays shut: ${(e as Error).message}.` });
    }
  };
  const [a, b] = [shelf[first], shelf[second]];
  const options = shelf.map((_, i) => ({ value: i, label: `${i + 1}` }));
  const reset = (s: Theorem[]) => {
    setShelf(s);
    setFirst(0);
    setSecond(Math.min(1, Math.max(0, s.length - 1)));
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>The shelf: known facts before ⊢, the conclusion after it</Caption>
        <ol className="space-y-1.5" aria-label="Theorems made so far">
          {shelf.map((t, i) => (
            <li key={i} className="flex items-baseline justify-between gap-2 rounded-md px-3 py-1.5" style={{ background: INK.panel, borderLeft: `3px solid ${i === first || i === second ? INK.picked : INK.good}` }}>
              <span className="min-w-0 font-mono text-[13px]" style={{ overflowWrap: 'anywhere' }}><span style={{ color: INK.dim }}>{i + 1}</span>&nbsp; {t.given.length > 0 && <span style={{ color: INK.known }}>{t.given.map((g) => text(g)).join(',  ')} </span>}⊢ {text(t.says)}</span>
              <span className="shrink-0 text-xs" style={{ color: valid(t) ? INK.good : INK.bad }}>{valid(t) ? 'true in all cases' : 'fails in some case'}</span>
            </li>
          ))}
        </ol>
        {!shelf.length && <Caption>Empty. Everything starts with “assume”.</Caption>}
        <Box tone={INK.goal} title="Things to make, with nothing before the ⊢">
          <ul className="space-y-1 text-xs">
            {GOALS.map(({ goal, hint }) => {
              const made = shelf.some((t) => !t.given.length && equal(t.says, goal));
              return <li key={text(goal)}><span className="font-mono" style={{ color: made ? INK.good : INK.goal }}>{made ? '✓' : '○'} {text(goal)}</span> <span style={{ color: INK.dim }}>{hint}</span></li>;
            })}
          </ul>
        </Box>
      </Board>
      <DemoControls>
        <div className="space-y-2">
          <OptionGroup aria-label="Statement for the rules" options={FORMULAS.map((f, i) => ({ value: i, label: text(f) }))} value={formula} onValueChange={setFormula} />
          <ActionButton primary onClick={() => keep(() => assume(FORMULAS[formula]), 'From a statement, that statement follows.')}>Assume {text(FORMULAS[formula])}</ActionButton>
        </div>
        {shelf.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">First object</p>
            <OptionGroup aria-label="First object" options={options} value={first} onValueChange={setFirst} />
            <p className="text-xs text-muted-foreground">Second object</p>
            <OptionGroup aria-label="Second object" options={options} value={second} onValueChange={setSecond} />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => keep(() => detach(a, b), 'The first one’s condition was met by the second.')}>Feed the second to the first</ActionButton>
              <ActionButton onClick={() => keep(() => discharge(FORMULAS[formula], a), 'What was a known fact is now a condition.')}>Take {text(FORMULAS[formula])} out of the first</ActionButton>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => keep(() => new Theorem(Symbol('a forged key'), [], q), 'Forged.')}>Forge “⊢ q” directly</ActionButton>
          <ActionButton onClick={() => { reset([]); setNote({ good: true, says: 'The shelf is empty. Assume something.' }); }}>Clear the shelf</ActionButton>
        </div>
        <DemoCallout tone={note.good ? 'emerald' : 'rose'}>{note.says}</DemoCallout>
        <DemoNote>“True in all cases” is computed separately, by trying every truth value for p, q and r. The rules do not know about that column. Whatever is on the shelf came through the same three functions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
