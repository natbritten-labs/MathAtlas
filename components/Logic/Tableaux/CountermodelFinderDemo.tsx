'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { freeVars, not, show, signature, size } from '@/lib/logic/formula';
import { truth, worldOf, type FoundModel } from '@/lib/logic/model';
import { ArgumentFields, useArgument, type Argument } from '../shared/useArgument';
import { useJob } from '../shared/useJob';
import { WorldGraph, arrowInk, type Drawn } from '../shared/WorldGraph';
import { Board, Caption, FormulaText, INK, Presets, Tf, plural } from '../shared/kit';

const ARGUMENTS: Record<string, readonly [string, string]> = {
  'someone for each': ['∀x∃y L(x, y)', '∃y∀x L(x, y)'],
  'friends of friends': ['∀x∀y (F(x, y) → F(y, x)), ∀x∃y F(x, y)', '∀x∀y∀z (F(x, y) ∧ F(y, z) → F(x, z))'],
  'three without a triangle': ['∀x∀y (F(x, y) → F(y, x)), ∀x ¬F(x, x), ∀x∃y∃z (¬(y = z) ∧ F(x, y) ∧ F(x, z))', '∃x∃y∃z (F(x, y) ∧ F(y, z) ∧ F(z, x))'],
  'always something larger': ['∀x ¬L(x, x), ∀x∀y∀z (L(x, y) ∧ L(y, z) → L(x, z))', '∃x∀y ¬L(x, y)'],
  'symmetric and transitive': ['∀x∀y (S(x, y) → S(y, x)), ∀x∀y∀z (S(x, y) ∧ S(y, z) → S(x, z))', '∀x S(x, x)'],
};
const refuse = ({ premises, conclusion }: Argument): string | null => {
  const fs = [...premises, conclusion];
  const free = fs.flatMap((f) => [...freeVars(f)])[0];
  if (free) return `${free} is loose: bind it with ∀${free} or ∃${free}, or use a name such as a`;
  if (fs.some((f) => size(f) > 60)) return 'that is more than fits here';
  const s = signature(fs);
  if ('error' in s) return s.error;
  if ([...s.functions.values()].some((n) => n > 0)) return 'functions such as f(x) cannot be drawn here; use a predicate or a name';
  if ([...s.predicates].some(([p, n]) => n > 2 && p !== '=')) return 'predicates with three places cannot be drawn here';
  return [...s.predicates].filter(([p, n]) => n === 2 && p !== '=').length > 3 ? 'at most three two-place predicates can be drawn' : null;
};
/** The page never needs a search to show something at once. */
const FIRST: FoundModel = { size: 3, functions: {}, predicates: { L: { arity: 2, cells: [0, 1, 0, 0, 0, 1, 1, 0, 0] } } };
const drawn = (m: FoundModel): Drawn => {
  const ps = Object.entries(m.predicates).filter(([p]) => p !== '=');
  const names = Array.from({ length: m.size }, (_, i) => Object.entries(m.functions).filter(([, t]) => t.cells[0] === i).map(([f]) => f).join('=') || String(i + 1));
  return {
    size: m.size,
    names,
    labels: names.map((_, i) => ps.filter(([, t]) => t.arity === 1 && t.cells[i]).map(([p]) => p).join(' ')),
    arrows: ps.filter(([, t]) => t.arity === 2).map(([name, t]) => ({ name, pairs: t.cells.flatMap((c, k) => (c ? [[Math.floor(k / m.size), k % m.size] as const] : [])) })),
  };
};

/** The argument that only an infinite world refutes. */
const ENDLESS = '∀x¬L(x,x);∀x∀y∀z(L(x,y)∧L(y,z)→L(x,z))|∃x∀y¬L(x,y)|';
function judged(holds: readonly (boolean | null)[]): string {
  const premises = holds.slice(0, -1);
  const end = holds[holds.length - 1];
  if (holds.includes(null)) return 'This world does not say what every word of the argument means. Search again.';
  if (end) return premises.every(Boolean) ? `The conclusion is true here${premises.length ? ', and so are the premises' : ''}. This world is no objection.` : 'The conclusion is true here, although some premise is false. This world is no objection.';
  return 'The conclusion fails here, but so does some premise. Such a world says nothing about the argument.';
}

export function CountermodelFinderDemo() {
  const input = useArgument(ARGUMENTS['someone for each'], 'first-order', refuse);
  const [max, setMax] = useState(5);
  const [world, setWorld] = useState<FoundModel | null>(FIRST);
  const [edited, setEdited] = useState(true);
  const [pen, setPen] = useState('L');
  const [pick, setPick] = useState<number | null>(null);
  const job = useJob('model');
  const { premises, conclusion } = input.argument;
  const key = `${premises.map(show).join(';')}|${show(conclusion)}|${max}`;
  const state = job.state?.key === key ? job.state : null;
  const answer = state?.value ?? null;
  const search = (a: Argument, upTo: number) => {
    setWorld(null);
    setPick(null);
    setEdited(false);
    job.start(`${a.premises.map(show).join(';')}|${show(a.conclusion)}|${upTo}`, { sentences: [...a.premises, not(a.conclusion)], max: upTo });
  };
  useEffect(() => {
    if (answer?.status === 'found') setWorld(answer.model);
  }, [answer]);
  const retype = (f: string, g: string) => {
    const a = input.set(f, g);
    if (a) search(a, max);
  };
  const names = world ? Object.entries(world.predicates).filter(([p, t]) => p !== '=' && t.arity > 0) : [];
  const chosen = names.find(([p]) => p === pen) ?? names[0];
  const press = (i: number) => {
    if (!world || !chosen) return;
    const [p, t] = chosen;
    const flip = (k: number) => {
      setWorld({ ...world, predicates: { ...world.predicates, [p]: { ...t, cells: t.cells.map((c, j) => (j === k ? 1 - c : c)) } } });
      setEdited(true);
      setPick(null);
    };
    if (t.arity === 1) flip(i);
    else if (pick === null) setPick(i);
    else flip(pick * world.size + i);
  };
  const holds = useMemo(() => (world ? [...premises, conclusion].map((f) => { try { return truth(f, worldOf(world)); } catch { return null; } }) : null), [world, premises, conclusion]);
  const against = !!holds && holds.slice(0, -1).every((x) => x === true) && holds[holds.length - 1] === false;
  const view = world ? drawn(world) : null;
  return (
    <DemoFrame>
      <Board>
        <Caption>A world for the argument. {chosen ? (chosen[1].arity === 2 ? 'Press one thing and then another to add an arrow or remove it. Press one twice for a loop.' : 'Press a thing to change what is true of it.') : ''}</Caption>
        {view ? <WorldGraph world={view} onPress={press} picked={pick} height={340} /> : <div className="flex h-[340px] items-center justify-center rounded-lg text-center text-sm" style={{ border: `1px dashed ${INK.faint}`, color: INK.dim }}>{state?.status === 'running' ? 'Looking for a world …' : answer ? 'No world to show' : 'Press “Search” to look for a world'}</div>}
        <ul className="space-y-1.5 text-sm">
          {[...premises, conclusion].map((f, i) => (
            <li key={i} className="flex items-start gap-3 rounded-lg px-3 py-1.5" style={{ background: INK.panel }}>
              <span className="w-24 shrink-0 text-xs leading-6" style={{ color: INK.dim }}>{i < premises.length ? 'premise' : 'conclusion'}</span>
              <FormulaText f={f} className="min-w-0 flex-1" />
              {holds && holds[i] !== null && <Tf x={holds[i]!} />}
            </li>
          ))}
        </ul>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (state?.status === 'running' ? job.stop() : search(input.argument, max))}>{state?.status === 'running' ? 'Stop' : 'Search'}</ActionButton>
          {names.length > 1 && <OptionGroup aria-label="Predicate to draw" value={chosen?.[0] ?? ''} onValueChange={(p) => { setPen(p); setPick(null); }} options={names.map(([p, t]) => ({ value: p, label: t.arity === 2 ? `${p} arrows` : p }))} />}
          {view && view.arrows.map((a, k) => <span key={a.name} className="text-xs" style={{ borderBottom: `3px ${k % 2 ? 'dashed' : 'solid'} ${arrowInk(k)}` }}>{a.name}(from, to)</span>)}
        </div>
        <Presets items={Object.keys(ARGUMENTS).map((k) => [k] as const)} onPick={(k) => retype(...ARGUMENTS[k])} />
        <ArgumentFields input={input} onChange={retype} />
        <LabeledSlider label="Try worlds with up to" value={max} min={1} max={7} step={1} onValueChange={(v) => { setMax(v); setWorld(null); setPick(null); }} displayValue={plural(max, 'thing')} />
        <DemoCallout tone={against ? 'rose' : answer?.status === 'none' && !edited ? 'emerald' : undefined}>
          {against ? <>Here every premise is true and the conclusion is false. One such world is enough: the argument is not valid.{!edited && answer?.status === 'found' ? ' No smaller world would do, because the search starts from one thing.' : ''}</> : world ? <>{judged(holds!)}</> : state?.status === 'running' ? <>Trying one thing, then two, and so on.</> : state?.status === 'failed' ? <>The search broke down. Try a shorter argument.</> : answer?.status === 'none' ? <>No world with {answer.upTo === 1 ? 'one thing' : `${answer.upTo} things or fewer`} is a counterexample. That is all this shows. A larger one may exist, or only an infinite one.{key.replaceAll(' ', '').startsWith(ENDLESS) ? ' Here an infinite one does: the whole numbers, with L for “less than”, have no largest.' : ''}</> : answer?.status === 'gave-up' ? <>The search gave up at the next size, after 20,000 dead ends or 60,000 clauses. {answer.upTo ? `Up to ${plural(answer.upTo, 'thing')} there is no counterexample.` : 'It settled no size.'}</> : <>Choose how far to look, then search.</>}
        </DemoCallout>
        <DemoNote>For each size the argument is turned into clauses and given to a SAT solver. It then checks every sentence again in the world that was found.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
