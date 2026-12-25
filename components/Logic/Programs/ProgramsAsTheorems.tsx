'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { at, read, show } from '@/lib/logic/formula';
import { decide } from '@/lib/logic/kripke';
import { isInstanceOf, parseLam, prettyNames, programOf, showLam, typeOf, type Lam } from '@/lib/logic/lambda';
import { prove } from '@/lib/logic/prover';
import { Board, Caption, FormulaText, INK, Presets, listed, plural } from '../shared/kit';
import { TermTree } from './TermTree';

const GOALS = ['A → A', 'A → B → A', 'A ∧ B → B ∧ A', '(A → B) → (B → C) → A → C', 'A ∨ B → B ∨ A', 'A → ¬¬A', '¬¬(A ∨ ¬A)', '¬¬A → A'] as const;
const READING: Record<Lam['k'], string> = {
  var: 'A name on its own is a supposition put to use.',
  lam: 'λ takes an input. In the proof, you suppose the part before the arrow.',
  app: 'A function is given its input. In the proof, you use an arrow whose first part you have.',
  pair: 'A pair holds two values. In the proof, you prove both parts of an “and”.',
  fst: 'fst takes the first half of a pair. In the proof, an “and” gives you one of its parts.',
  snd: 'snd takes the second half of a pair. In the proof, an “and” gives you one of its parts.',
  inl: 'inl marks a value as the first of two kinds. In the proof, one side of an “or” is enough.',
  inr: 'inr marks a value as the second of two kinds. In the proof, one side of an “or” is enough.',
  absurd: 'absurd takes a value of the impossible type, which nobody can supply. In the proof, anything follows from a contradiction.',
  case: 'case looks at which kind of value it has. In the proof, you argue by cases.',
  unit: 'unit is the one value that carries no information. In the proof, it proves what is always true.',
};

export function ProgramsAsTheorems() {
  const [text, setText] = useState('λp. (snd p, fst p)');
  const [last, setLast] = useState<Lam>(() => (parseLam(text) as { term: Lam }).term);
  const [as, setAs] = useState<'program' | 'proof'>('program');
  const [goal, setGoal] = useState<string>('A ∧ B → B ∧ A');
  const [pick, setPick] = useState<string>('');
  const [told, setTold] = useState<string | null>(null);
  const parsed = useMemo(() => parseLam(text), [text]);
  const typed = useMemo(() => (parsed.ok ? typeOf(parsed.term) : null), [parsed]);
  const shown = parsed.ok ? parsed.term : last;
  const type = useMemo(() => typeOf(shown), [shown]);
  const change = (t: string) => {
    setText(t);
    setTold(null);
    const r = parseLam(t);
    if (r.ok) {
      setLast(r.term);
      setPick('');
    }
  };
  const target = read(goal, 'propositional');
  const hit = !!typed?.ok && !typed.inputs.length && isInstanceOf(target, typed.type);
  const solve = () => {
    const r = prove([], target, { classical: false });
    if (r.status === 'proved') change(showLam(prettyNames(programOf(r.proof))));
    else setTold(decide(target).status === 'refuted' ? 'refuted' : 'unknown');
  };
  const part = [...pick].reduce<Lam>((t, k) => (t as unknown as Record<string, Lam>)[k] ?? t, shown);
  const partType = type.ok ? type.parts.get(pick) : undefined;
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Caption>The program</Caption><p className="font-mono text-lg [overflow-wrap:anywhere]">{showLam(shown)}</p></div>
          <div><Caption>The theorem it proves</Caption>{type.ok ? <FormulaText f={type.type} className="text-lg" ink={(p) => (at(type.type, p).k === 'atom' ? INK.yes : undefined)} /> : <p style={{ color: INK.bad }}>None. This program has no type.</p>}</div>
        </div>
        <TermTree term={shown} types={type.ok ? type.parts : undefined} as={type.ok ? as : 'program'} picked={pick} onPick={setPick} height={220} />
        <p className="min-h-14 rounded-lg p-3 text-sm" style={{ background: INK.panel }}>{READING[part.k]}{partType && <> This part proves <span className="font-mono">{show(partType)}</span>.</>}</p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Reading of the tree" value={as} onValueChange={(v) => setAs(v as 'program' | 'proof')} options={[{ value: 'program', label: 'Read it as a program' }, { value: 'proof', label: 'Read it as a proof' }]} />
        <TextField label="Your program (type \x. for λx.)" value={text} onChange={change} maxLength={200} error={parsed.ok ? null : parsed.error} />
        <Presets items={[['λx y. x', 'keep the first'], ['λf g x. g (f x)', 'one after the other'], ['λs. case s of x. inr x | y. inl y', 'swap the kinds'], ['λx k. k x', 'answer a denial'], ['λf. f (inr (λx. f (inl x)))', 'not not (A or not A)'], ['λx. x x', 'itself of itself']]} onPick={change} />
        <OptionGroup aria-label="Theorem to prove" value={goal} onValueChange={(g) => { setGoal(g); setTold(null); }} options={GOALS.map((g) => ({ value: g, label: g }))} />
        <ActionButton primary onClick={solve}>Find a program for {goal}</ActionButton>
        <DemoCallout tone={hit ? 'emerald' : told || (typed && !typed.ok) ? 'rose' : undefined}>
          {told === 'refuted' ? <>There is no such program. A constructive proof of {goal} does not exist, as an exact search confirms. It would have to produce an A from nothing but the refusal to refuse one.</> : told ? <>The search gave up.</> : typed && !typed.ok ? <>No type fits: {typed.error}. The rules of types stop this program, and with it a circular proof.</> : typed?.ok && typed.inputs.length ? <>This uses {listed(typed.inputs.map((i) => i.x))} without saying where {typed.inputs.length === 1 ? 'it comes' : 'they come'} from. So the theorem rests on {plural(typed.inputs.length, 'assumption')}: {typed.inputs.map((i) => `${i.x} proves ${show(i.type)}`).join('; ')}.</> : hit ? <>Your program is a proof of <span className="font-mono">{goal}</span>.{typed?.ok && show(typed.type) !== goal ? ` It proves something more general: ${show(typed.type)}.` : ''}</> : <>A correct program, and a proof of its own type. It is not a proof of <span className="font-mono">{goal}</span>, the theorem chosen above.</>}
        </DemoCallout>
        <DemoNote>A, B, C stand for any types, or any claims. ¬A means a function from A to the impossible. The page works out the most general type of what you write.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
