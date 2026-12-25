'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { parse, read, show, type Formula } from '@/lib/logic/formula';
import { lines, type Context, type Line, type LineRule } from '@/lib/logic/kernel';
import { checkLines } from '@/lib/logic/line-checker';
import { prove } from '@/lib/logic/prover';
import { Fitch } from '../shared/Fitch';
import { Board, Caption, INK, plural } from '../shared/kit';

const PROOFS: Record<string, { name: string; facts: string[]; goal: string }> = {
  morgan: { name: 'De Morgan', facts: ['¬(p ∨ q)'], goal: '¬p ∧ ¬q' },
  cases: { name: 'By cases', facts: ['A ∨ B', 'A → C', 'B → C'], goal: 'C' },
  middle: { name: 'p or not p', facts: [], goal: 'p ∨ ¬p' },
  peirce: { name: 'Peirce’s law', facts: [], goal: '((p → q) → p) → p' },
  swap: { name: 'One for all', facts: ['∃y∀x R(x, y)'], goal: '∀x∃y R(x, y)' },
  barber: { name: 'No such barber', facts: [], goal: '¬∃x∀y (S(x, y) ↔ ¬S(y, y))' },
};
const RULES: readonly LineRule[] = ['given', 'suppose', 'copy', '⊥', '∧ in', '∧ out', '∨ in', '∨ cases', '→ in', '→ out', '¬ in', '¬ out', '↔ in', '↔ out', 'contradiction', '∀ in', '∀ out', '∃ in', '∃ out'];
const WORDS: Partial<Record<LineRule, string>> = { given: 'given', suppose: 'suppose', copy: 'again', contradiction: 'its denial fails' };

function written(id: string): Line[] {
  const { facts, goal } = PROOFS[id];
  const ctx: Context = facts.map((f, i) => [`h${i + 1}`, read(f)] as const);
  const r = prove(ctx, read(goal), { classical: true });
  if (r.status !== 'proved') throw new Error(`no proof of ${goal}`);
  return lines(r.proof, ctx, true);
}
const swap = (f: Formula): Formula => (f.k === 'and' ? { ...f, k: 'or' } : f.k === 'or' ? { ...f, k: 'and' } : f.k === 'imp' ? { ...f, a: f.b, b: f.a } : f.k === 'not' ? f.a : f.k === 'all' ? { ...f, k: 'ex' } : f.k === 'ex' ? { ...f, k: 'all' } : { k: 'not', a: f });

export function ClassicProofsDemo() {
  const [id, setId] = useState('morgan');
  const good = useMemo(() => written(id), [id]);
  const [now, setNow] = useState<{ id: string; lines: readonly Line[] } | null>(null);
  const ls = now?.id === id ? now.lines : good;
  const [at, setAt] = useState<number | null>(3);
  const [text, setText] = useState<string | null>(null);
  const [hidden, setHidden] = useState<{ line: number; told: boolean } | null>(null);
  const [luck, setLuck] = useState(1);
  const facts = useMemo(() => PROOFS[id].facts.map((f) => read(f)), [id]);
  const fault = useMemo(() => checkLines(ls, { facts, classical: true }), [ls, facts]);
  const edit = (i: number, d: Partial<Line>) => {
    setNow({ id, lines: ls.map((l, j) => (j === i ? { ...l, ...d } : l)) });
    setHidden(null);
  };
  const go = (k: string) => {
    setId(k);
    setNow(null);
    setAt(null);
    setText(null);
    setHidden(null);
  };
  const i = at !== null && at < ls.length ? at : null;
  const l = i === null ? null : ls[i];
  const typed = text === null ? null : parse(text, 'first-order');
  const hide = () => {
    // Try places in a scattered order until a change really breaks the proof.
    for (let k = 0; k < 3 * good.length; k++) {
      const j = (luck * 7 + k * 5) % good.length;
      const l = good[j];
      if (l.rule === 'given' || l.rule === 'suppose') continue;
      const next = good.map((x, m) => (m === j ? { ...l, f: swap(l.f) } : x));
      if (checkLines(next, { facts, classical: true })) {
        setNow({ id, lines: next });
        setHidden({ line: j, told: false });
        break;
      }
    }
    setLuck(luck + 1);
    setAt(null);
    setText(null);
  };
  const quiet = hidden && !hidden.told;
  const press = (j: number) => {
    setAt(j);
    setText(null);
    if (quiet) setHidden({ ...hidden, told: true });
  };
  const goal = read(PROOFS[id].goal);
  const proves = !fault && !checkLines(ls, { facts, goal, classical: true });
  return (
    <DemoFrame>
      <Board>
        <Caption>{quiet ? 'One line is now wrong, or leads to a line that is. Press the first line that does not follow.' : 'Press a line to see which lines it rests on. Then change it.'} Colored bars show how long a supposition lasts.</Caption>
        <Fitch lines={ls} fault={quiet ? undefined : fault} picked={i} onPick={press} />
        <p className="text-sm">Claim: <span className="font-mono" style={{ color: INK.picked }}>{PROOFS[id].facts.length ? `${PROOFS[id].facts.join(', ')} ⊢ ` : ''}{PROOFS[id].goal}</span></p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Proof" value={id} onValueChange={go} options={Object.entries(PROOFS).map(([k, p]) => ({ value: k, label: p.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={hide}>Hide a mistake</ActionButton>
          <ActionButton disabled={ls === good} onClick={() => { setNow(null); setHidden(null); setText(null); }}>Repair the proof</ActionButton>
        </div>
        {l && i !== null && !quiet && (
          <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
            <TextField label={`Line ${i + 1} says`} value={text ?? show(l.f)} onChange={(x) => { setText(x); const r = parse(x, 'first-order'); if (r.ok) edit(i, { f: r.formula }); }} maxLength={120} error={typed && !typed.ok ? typed.error : null} />
            <label className="block text-xs text-muted-foreground">Reason given for line {i + 1}
              <select className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-base text-foreground sm:text-sm" value={l.rule} onChange={(e) => edit(i, { rule: e.target.value as LineRule })}>
                {RULES.map((r) => <option key={r} value={r}>{WORDS[r] ?? r}</option>)}
              </select>
            </label>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={ls.length} label="lines" />
          <DemoStat value={quiet ? '?' : fault ? fault.line : ls.length} label="lines accepted before the first fault" />
        </div>
        <DemoCallout tone={quiet ? undefined : fault ? 'rose' : 'emerald'}>
          {quiet ? <>Can you find it before the checker tells you?</> : hidden && fault ? <>{i === fault.line ? 'You found it. ' : `Not line ${(i ?? 0) + 1}. `}The checker stops at line {fault.line + 1}: {fault.why}.</> : fault ? <>The checker stops at line {fault.line + 1}: {fault.why}. Everything after it hangs in the air, however sensible it looks.</> : proves ? <>Every one of the {plural(ls.length, 'line')} follows from the lines it cites, so the last one is proved.</> : <>Every line follows, but this is now a proof of something else: <span className="font-mono">{show(ls[ls.length - 1].f)}</span>.</>}
        </DemoCallout>
        <DemoNote>The proofs were found by the prover on this page. The checker looks only at the shapes of the formulas. It needs no idea of what they mean.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
