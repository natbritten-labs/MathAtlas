'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { letters, type Formula } from '@/lib/logic/formula';
import { value } from '@/lib/logic/truth';
import { Board, Caption, FormulaField, FormulaText, INK, Key, Presets, plural, useFormula } from '../shared/kit';
import { Person } from './people';

const only = (f: Formula) => letters(f).find((x) => !['d', 'h', 'b'].includes(x));
const refuse = (f: Formula) => (only(f) ? `“${only(f)}” means nothing here. Use d, h and b` : null);

function Door({ open, lit, label }: { open: boolean; lit: boolean; label: string }) {
  return (
    <svg viewBox="0 0 44 60" className="h-14 w-10" role="img" aria-label={label}>
      <path d="M4,58V20Q4,3 22,3Q40,3 40,20V58Z" fill={open ? '#0c4a6e' : '#1f1a17'} stroke={lit ? INK.picked : INK.slate} strokeWidth={lit ? 3 : 1.5} />
      {open ? <><circle cx={22} cy={22} r={7} fill="#fde68a" /><path d="M5,46Q14,36 22,44T39,42V57H5Z" fill="#15803d" /></> : <><path d="M12,16V56M22,8V56M32,16V56" stroke="#57483c" strokeWidth={2} /><circle cx={33} cy={36} r={2.5} fill={INK.slate} /></>}
    </svg>
  );
}

export function OneQuestion() {
  const q = useFormula('d', 'propositional', refuse);
  const [tongue, setTongue] = useState<'english' | 'island'>('english');
  const island = tongue === 'island';
  const cases = [true, false].flatMap((d) => [true, false].flatMap((h) => (island ? [true, false] : [true]).map((b) => ({ d, h, b }))));
  const answered = cases.map((c) => {
    const truth = value(q.formula, c);
    const yes = truth === c.h;
    return { ...c, truth, heard: island ? (yes === c.b ? 'bo' : 'ka') : yes ? 'yes' : 'no' };
  });
  const words = island ? ['bo', 'ka'] : ['yes', 'no'];
  const doorsFor = (word: string) => new Set(answered.filter((a) => a.heard === word).map((a) => a.d));
  const works = words.every((x) => doorsFor(x).size <= 1);
  const usesB = letters(q.formula).includes('b');
  return (
    <DemoFrame>
      <Board>
        <Caption>One of two doors leads out. A guard stands by, honest or a liar, and you may ask one yes-or-no question. Every case you might be in:</Caption>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {answered.map((a, i) => (
            <li key={i} className="rounded-lg p-2 text-center" style={{ background: INK.panel }}>
              <div className="flex items-end justify-center gap-1">
                <Door open={a.d} lit={false} label={a.d ? 'The first door leads out' : 'The first door is a dead end'} />
                <Person i={3} h={a.h} size={44} />
                <Door open={!a.d} lit={false} label={a.d ? 'The second door is a dead end' : 'The second door leads out'} />
              </div>
              <p className="mt-1 text-[11px]" style={{ color: INK.dim }}>{a.h ? 'honest' : 'liar'}, {a.d ? 'first' : 'second'} door{island ? `, “bo” is ${a.b ? 'yes' : 'no'}` : ''}</p>
              <p className="text-xs">true answer: {a.truth ? 'yes' : 'no'}</p>
              <p className="mt-1 inline-block rounded-full px-3 py-0.5 text-base font-bold" style={{ background: a.heard === words[0] ? INK.violet : 'transparent', color: a.heard === words[0] ? INK.background : INK.violet, border: `2px solid ${INK.violet}` }}>“{a.heard}”</p>
            </li>
          ))}
        </ul>
        <div className="grid gap-2 sm:grid-cols-2">
          {words.map((x) => {
            const s = doorsFor(x);
            return (
              <p key={x} className="rounded-lg px-3 py-2" style={{ border: `1px solid ${s.size === 2 ? INK.bad : INK.good}` }}>
                If you hear “{x}”: {s.size === 2 ? <strong style={{ color: INK.bad }}>✕ it could be either door</strong> : s.size === 0 ? <strong>this never happens</strong> : <strong style={{ color: INK.good }}>✓ take the {s.has(true) ? 'first' : 'second'} door</strong>}
              </p>
            );
          })}
        </div>
        <Key items={[[INK.yes, 'honest guard'], [INK.no, 'lying guard'], [INK.violet, 'what you hear']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="The guard's language" value={tongue} onValueChange={setTongue} options={[{ value: 'english', label: 'Answers yes or no' }, { value: 'island', label: 'Answers “bo” or “ka”' }]} />
        <FormulaField label="Your question: is it true that …" input={q} language="propositional" />
        <p className="text-sm text-muted-foreground"><strong className="font-mono text-foreground">d</strong> the first door leads out, <strong className="font-mono text-foreground">h</strong> you are honest{island && <>, <strong className="font-mono text-foreground">b</strong> “bo” means yes</>}</p>
        <Presets items={island ? [['d'], ['d ↔ h'], ['h'], ['b ↔ h']] : [['d'], ['h'], ['d ∧ h'], ['d ∨ ¬h']]} onPick={q.setText} />
        <DemoCallout tone={works ? 'emerald' : undefined}>
          {works ? (
            <><FormulaText f={q.formula} /> works. One answer from {island ? 'a guard you may not trust, in a language you do not know,' : 'a guard you may not trust'} is enough.</>
          ) : (
            <>Asking <FormulaText f={q.formula} /> does not settle it: {plural(words.filter((x) => doorsFor(x).size === 2).length, 'answer')} would leave you guessing. {island && !usesB ? 'You cannot tell yes from no, so the question itself has to make up for that.' : !letters(q.formula).includes('h') ? 'A liar and an honest guard give opposite answers. Can the question make them agree?' : 'Look at two cases with the same words and different doors, and change the question so that they come apart.'}</>
          )}
        </DemoCallout>
        {!island && usesB && <DemoNote>In English “b” is always true, so it changes nothing.</DemoNote>}
        <DemoNote>What you hear depends on the question and on who answers. You want the answer to depend on the door alone, so solve for the question that makes this so.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
