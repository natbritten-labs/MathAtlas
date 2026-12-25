'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { at, freeVars, isQuantified, parse, pieces, show, showTerm, subst, substCarelessly, termVars, type Formula, type Term } from '@/lib/logic/formula';
import { Board, Caption, FormulaField, INK, Key, PixelSvg, Presets, Wide, listed, useFormula } from '../shared/kit';
import { HUES } from '../shared/palette';

interface Use {
  col: number;
  name: string;
  /** Column of the ∀ or ∃ that binds it, or −1 when it is free. */
  binder: number;
}
/** Where each variable stands in the printed formula, and which quantifier it answers to. */
function uses(f: Formula): { text: string; uses: Use[] } {
  const ps = pieces(f);
  let text = '';
  const binders = new Map<string, { col: number; name: string }>();
  const out: Use[] = [];
  for (const p of ps) {
    const g = at(f, p.path);
    if (isQuantified(g) && /^[∀∃]/.test(p.text)) binders.set(p.path, { col: text.length, name: g.v });
    else if (g.k === 'atom' || (g.k === 'not' && g.a.k === 'atom'))
      for (const m of p.text.matchAll(/(?<![A-Za-z0-9_])[r-z]\d*′*(?![A-Za-z0-9_(])/g)) {
        let binder = -1;
        for (const [path, b] of binders) if (p.path.startsWith(path) && b.name === m[0]) binder = Math.max(binder, b.col);
        out.push({ col: text.length + m.index, name: m[0], binder });
      }
    text += p.text;
  }
  return { text, uses: out };
}

function Arcs({ f, bad, label }: { f: Formula; bad?: ReadonlySet<number>; label: string }) {
  const { text, uses: us } = useMemo(() => uses(f), [f]);
  const chars = [...text];
  const binders = [...new Set(us.filter((u) => u.binder >= 0).map((u) => u.binder))].sort((a, b) => a - b);
  const LEAST = 9;
  const names = new Map(us.map((u) => [u.binder, u.name.length]));
  const reach = Math.max(0, ...us.map((u) => (u.binder >= 0 ? u.col - u.binder : 0)));
  const top = Math.min(110, 24 + reach * 11.5 * 0.28);
  return (
    <Wide label={label}>
      <div style={{ minWidth: chars.length * LEAST + 16 }}>
        <PixelSvg height={top + 42} label={`${label}: ${text}`}>
          {(w) => {
            const PITCH = Math.min(11.5, Math.max(LEAST, (w - 16) / chars.length));
            const x0 = Math.max(8, (w - chars.length * PITCH) / 2);
            const X = (c: number) => x0 + (c + 0.5) * PITCH;
            const hue = (b: number) => HUES[binders.indexOf(b) % 7];
            const wide = (u: Use) => (u.name.length - 1) / 2;
            return (
              <>
                {us.map((u) => {
                  if (u.binder < 0) return <rect key={u.col} x={X(u.col) - PITCH / 2 - 2} y={top + 2} width={u.name.length * PITCH + 4} height={26} rx={5} fill="none" stroke={INK.picked} strokeDasharray="4 3" strokeWidth={2} />;
                  const [a, b] = [X(u.binder + 1), X(u.col + wide(u))];
                  const high = Math.min(top - 8, 14 + (b - a) * 0.28);
                  const c = bad?.has(u.col) ? INK.bad : hue(u.binder);
                  return <g key={u.col}><path d={`M${a},${top + 1}C${a},${top - high * 1.25} ${b},${top - high * 1.25} ${b},${top + 1}`} fill="none" stroke={c} strokeWidth={bad?.has(u.col) ? 4 : 2.2} /><circle cx={b} cy={top + 1} r={3} fill={c} /></g>;
                })}
                {chars.map((c, i) => {
                  const u = us.find((v) => i >= v.col && i < v.col + v.name.length);
                  const b = binders.find((v) => i >= v && i <= v + names.get(v)!);
                  return <text key={i} x={X(i)} y={top + 21} textAnchor="middle" fontSize={PITCH * 1.56} fontWeight={u || b !== undefined ? 700 : 400} fontFamily="ui-monospace, monospace" fill={u ? (bad?.has(u.col) ? INK.bad : u.binder < 0 ? INK.picked : hue(u.binder)) : b !== undefined ? hue(b) : INK.text}>{c}</text>;
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}

const readTerm = (src: string): Term | null => {
  const r = parse(`P(${src})`, 'first-order');
  return r.ok && r.formula.k === 'atom' && r.formula.args.length === 1 ? r.formula.args[0] : null;
};
const needsFree = (f: Formula) => (freeVars(f).size ? null : 'every variable here is already bound, so there is nothing to put a term in for');

export function VariableBindingDemo() {
  const input = useFormula('∃y (y > x) ∧ ∀z. z < x → z ≠ y', 'first-order', needsFree);
  const f = input.formula;
  const free = [...freeVars(f)].sort();
  const [want, setWant] = useState('x');
  const x = free.includes(want) ? want : free[0];
  const [text, setText] = useState('y');
  const [careful, setCareful] = useState(true);
  const term = readTerm(text);
  const [last, setLast] = useState<Term>({ t: 'var', name: 'y' });
  if (term && showTerm(term) !== showTerm(last)) setLast(term);
  const t = term ?? last;
  const right = useMemo(() => subst(f, x, t), [f, x, t]);
  const careless = useMemo(() => substCarelessly(f, x, t), [f, x, t]);
  const names = termVars(t);
  // In the careless version every use lines up with the original, so newcomers that got bound can be found by counting.
  const caught = useMemo(() => {
    const before = uses(f).uses;
    const after = uses(careless).uses;
    const out = new Set<number>();
    let j = 0;
    for (const u of before) {
      const mine = u.name === x && u.binder < 0;
      const k = mine ? uses({ k: 'atom', p: 'P', args: [t] }).uses.length : 1;
      for (let i = 0; i < k; i++, j++) if (mine && after[j] && after[j].binder >= 0) out.add(after[j].col);
    }
    return out;
  }, [f, careless, x, t]);
  const shown = careful ? right : careless;
  const renamed = show(right) !== show(careless);
  return (
    <DemoFrame>
      <Board>
        <Caption>Each arc runs from a quantifier to the places it controls. Dashed yellow boxes mark free variables, which nothing controls yet.</Caption>
        <Arcs f={f} label="Your formula" />
        <Caption>Now write <strong className="font-mono" style={{ color: INK.picked }}>{showTerm(t)}</strong> for the free <strong className="font-mono" style={{ color: INK.picked }}>{x}</strong>{careful ? ', renaming where needed' : ', without looking'}:</Caption>
        <Arcs f={shown} bad={careful ? undefined : caught} label="After writing the term in" />
        <Key items={[[HUES[0], 'bound: joined to its quantifier'], [INK.picked, 'free'], [INK.bad, 'captured by mistake']]} />
      </Board>
      <DemoControls>
        <FormulaField label="Your formula" input={input} language="first-order" signs={['∀', '∃', '¬', '∧', '∨', '→', '(', ')', '<']} />
        <Presets items={[['∃y (y > x) ∧ ∀z. z < x → z ≠ y'], ['∃y (x = y + y)'], ['∀y. y ≤ x → ∃z (y · z = x)'], ['P(x) ∨ ∀x P(x)']]} onPick={input.setText} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={`What to write for ${x}`} value={text} onChange={setText} maxLength={30} error={term ? null : 'that is not a term; try y, 3 or y + 1'} />
          <div>
            <p className="mb-1 text-xs text-muted-foreground">Which free variable</p>
            <OptionGroup aria-label="Free variable" value={x} onValueChange={setWant} options={free.map((v) => ({ value: v, label: v }))} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={!careful} onPressedChange={(p) => setCareful(!p)}>Write it in without looking</ToggleButton>
          <ActionButton onClick={() => setText('y')}>Use y</ActionButton>
          <ActionButton onClick={() => setText('3')}>Use 3</ActionButton>
          <ActionButton onClick={() => setText('y + z')}>Use y + z</ActionButton>
        </div>
        <DemoCallout tone={!careful && caught.size ? 'rose' : renamed ? 'emerald' : undefined}>
          {!careful && caught.size ? <>The red variables were meant to come from outside, but a quantifier has caught them. The formula now says something else. Think of “someone is taller than x”. Write “someone” for x, and you get “someone is taller than themselves”.</> : careful && renamed ? <>{listed([...names])} would have been caught, so the bound variable was given a new name first. Nothing is lost: a bound variable is only a placeholder, and any unused name will do.</> : <>No clash here. {names.size ? `Nothing in this formula catches ${listed([...names])}` : `${showTerm(t)} contains no variables, so nothing can catch it`}, and both ways of writing it in agree.</>}
        </DemoCallout>
        <DemoNote>Letters from r to z are variables. Other small letters are names of particular things.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
