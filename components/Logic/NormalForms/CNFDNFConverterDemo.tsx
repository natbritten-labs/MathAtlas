'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { letters, show, size, type Formula } from '@/lib/logic/formula';
import { applyLaw, blocks, nextSpot, spots, tseitin, type Goal } from '@/lib/logic/forms';
import { Board, Caption, FormulaField, FormulaText, INK, Presets, plural, useFormula } from '../shared/kit';

const LONGEST = 260;
const family = (n: number) => Array.from({ length: n }, (_, i) => `(${'abcdefgh'[i]} ∧ ${'klmnopqr'[i]})`).join(' ∨ ');
const LAW_INK: Record<string, string> = { iff: INK.pink, imp: INK.violet, double: INK.good, morgan: INK.yes, const: INK.good, spread: INK.no };

function Card({ block, joiner }: { block: readonly string[]; joiner: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1 rounded-md px-2 py-1 font-mono text-xs" style={{ background: INK.panel, border: `1px solid ${INK.faint}` }}>
      {block.length ? block.map((l, i) => (
        <React.Fragment key={l}>
          {i > 0 && <span style={{ color: INK.dim }}>{joiner}</span>}
          <span style={{ color: l[0] === '¬' ? INK.no : INK.yes }}>{l}</span>
        </React.Fragment>
      )) : joiner === '∨' ? '⊥' : '⊤'}
    </span>
  );
}

export function CNFDNFConverterDemo() {
  const [goal, setGoal] = useState<Goal>('cnf');
  const [past, setPast] = useState<{ f: Formula; law: string }[]>([]);
  const input = useFormula('¬(p → q) ∨ (r ↔ p)', 'propositional');
  const start = input.formula;
  const [n, setN] = useState(4);
  // A new formula in the box starts a new rewriting.
  const [origin, setOrigin] = useState(start);
  if (origin !== start) {
    setOrigin(start);
    setPast([]);
  }
  const f = past.length ? past[past.length - 1].f : start;
  const open = useMemo(() => new Map(spots(f, goal).map((s) => [s.path, s])), [f, goal]);
  const done = open.size === 0;
  const long = size(f) > LONGEST;
  const act = (path: string) => {
    const s = open.get(path);
    if (s && !long) setPast([...past, { f: applyLaw(f, s), law: s.law.name }]);
  };
  const next = nextSpot(f, goal);
  const result = useMemo(() => blocks(start, goal), [start, goal]);
  const named = useMemo(() => tseitin(start), [start]);
  const joiner = goal === 'cnf' ? '∨' : '∧';
  const word = goal === 'cnf' ? 'clause' : 'term';
  return (
    <DemoFrame>
      <Board>
        <Caption>Press an underlined sign to rewrite that part. Every version below says exactly the same thing.</Caption>
        <div className="max-h-52 space-y-1 overflow-y-auto text-xs" style={{ color: INK.dim }}>
          {past.map((_, i) => (
            <p key={i}>
              <FormulaText f={i ? past[i - 1].f : start} /> <span className="whitespace-nowrap" style={{ color: INK.violet }}>⇣ {past[i].law}</span>
            </p>
          ))}
        </div>
        <p className="min-h-16 max-h-72 overflow-y-auto rounded-lg p-3 text-lg leading-9" style={{ background: INK.panel, border: `1px solid ${done ? INK.good : 'transparent'}` }}>
          <FormulaText f={f} onPick={act} can={(p) => open.has(p)} ink={(p) => (open.has(p) ? LAW_INK[open.get(p)!.law.id] : undefined)} describe={(p) => `${open.get(p)?.law.name ?? ''}`} />
        </p>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || long} onClick={() => next && act(next.path)}>{next ? `Do one: ${next.law.name}` : 'Nothing left to do'}</ActionButton>
          <ActionButton disabled={!past.length} onClick={() => setPast(past.slice(0, -1))}>Undo</ActionButton>
          <ActionButton disabled={!past.length} onClick={() => setPast([])}>Start again</ActionButton>
        </div>
        <div>
          <Caption>The finished form, with repeats and useless parts removed: {result.cut ? 'too long to show.' : result.blocks.length ? `${plural(result.blocks.length, word)}.` : goal === 'cnf' ? 'no clauses are left, so the formula is always true.' : 'no terms are left, so the formula is never true.'}</Caption>
          <div className="mt-1.5 flex max-h-44 flex-wrap items-center gap-1.5 overflow-y-auto">
            {result.blocks.slice(0, 80).map((b, i) => <Card key={i} block={b} joiner={joiner} />)}
            {result.blocks.length > 80 && <span className="text-xs">and {result.blocks.length - 80} more</span>}
          </div>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Form to reach" value={goal} onValueChange={(g) => { setGoal(g); setPast([]); }} options={[{ value: 'cnf', label: 'An “and” of “or”s (CNF)' }, { value: 'dnf', label: 'An “or” of “and”s (DNF)' }]} />
        <FormulaField label="Your formula" input={input} language="propositional" />
        <Presets items={[['¬(p → q) ∨ (r ↔ p)'], ['p ↔ (q ↔ r)'], ['¬((p ∨ q) → (r ∧ ¬s))']]} onPick={input.setText} />
        <LabeledSlider label="Or a family that explodes: pairs joined by “or”" value={n} min={2} max={8} onValueChange={(k) => { setN(k); input.setText(family(k)); }} />
        <div className="grid grid-cols-2 gap-4">
          <DemoStat value={result.raw.toLocaleString('en-US')} label={`${word}s from spreading everything out`} />
          <DemoStat value={named.clauses.length} label="clauses if each sign gets a name instead" />
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          {long ? (
            <>The formula now has {size(f)} letters and signs. This is the usual fate of spreading by hand. Undo a few steps, or use names instead.</>
          ) : done ? (
            <>Done: {goal === 'cnf' ? 'a list of demands that must all hold' : 'a list of cases, any one of which is enough'}. {past.length ? `That took ${plural(past.length, 'step')}.` : 'It was already in this form.'}</>
          ) : result.raw > 4 * named.clauses.length ? (
            <>Spreading this formula out gives {result.raw.toLocaleString('en-US')} {word}s. Tseitin’s trick gives each of its signs a new letter and needs only {named.clauses.length} clauses. The new formula is not equivalent to the old one, but it can be satisfied exactly when the old one can.</>
          ) : (
            <>There {open.size === 1 ? 'is one place' : `are ${open.size} places`} where a law applies. Take arrows and negations first, then spread.</>
          )}
        </DemoCallout>
        {named.helpers.length > 0 && <DemoNote>The names: {named.helpers.slice(0, 6).map((h) => `${h.name} for ${h.stands.length > 34 ? `${h.stands.slice(0, 32)}…` : h.stands}`).join('; ')}{named.helpers.length > 6 ? `; and ${named.helpers.length - 6} more` : ''}. Formula with {plural(letters(start).length, 'letter')}: {show(start).length > 90 ? `${show(start).slice(0, 88)}…` : show(start)}.</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
