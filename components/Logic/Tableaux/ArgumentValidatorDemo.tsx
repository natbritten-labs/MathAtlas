'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fn, freeVars, letters, show, showTerm, size, walk, type Term } from '@/lib/logic/formula';
import { branch, clash, ends, expand, expansion, finish, namesFor, openEnds, ready, startArgument, suggest, type Tree } from '@/lib/logic/tableau';
import { ArgumentFields, useArgument, type Argument } from '../shared/useArgument';
import { WorldGraph, arrowInk, type Drawn } from '../shared/WorldGraph';
import { Board, Caption, FormulaText, INK, Key, Presets, listed, plural } from '../shared/kit';
import { TreeView, opened } from './TreeView';

const ARGUMENTS: Record<string, readonly [string, string]> = {
  'all, so this one': ['∀x (P(x) → Q(x)), P(a)', 'Q(a)'],
  'the drinker': ['', '∃x (P(x) → ∀y P(y))'],
  'one loved by all': ['∃y∀x L(x, y)', '∀x∃y L(x, y)'],
  'the other way': ['∀x∃y L(x, y)', '∃y∀x L(x, y)'],
  'from some to all': ['∃x P(x), ∃x Q(x)', '∃x (P(x) ∧ Q(x))'],
};
const MOST = 120;
const refuse = ({ premises, conclusion }: Argument): string | null => {
  const fs = [...premises, conclusion];
  const free = fs.flatMap((f) => [...freeVars(f)])[0];
  if (free) return `${free} is loose: bind it with ∀${free} or ∃${free}, or use a name such as a`;
  if (fs.some((f) => size(f) > 40)) return 'that is more than this tree has room for';
  let equal = false;
  for (const f of fs) walk(f, (g) => (equal ||= g.k === 'atom' && g.p === '='));
  return equal ? 'this tree has no rules for =' : null;
};
/** The world an open branch describes: its names, and only what it says outright. */
function worldOn(t: Tree, end: number): Drawn | null {
  const facts = branch(t, end).map((i) => t.nodes[i].f).flatMap((f) => (f.k === 'atom' ? [f] : []));
  const names = [...new Set(namesFor(t, 0).map((x) => showTerm(x)))];
  if (names.length > 9 || facts.some((f) => f.args.length > 2)) return null;
  const id = (x: Term) => names.indexOf(showTerm(x));
  const two = [...new Set(facts.filter((f) => f.args.length === 2).map((f) => f.p))];
  return {
    size: names.length,
    names,
    labels: names.map((_, i) => [...new Set(facts.filter((f) => f.args.length === 1 && id(f.args[0]) === i).map((f) => f.p))].sort().join(' ')),
    arrows: two.map((p) => ({ name: p, pairs: facts.filter((f) => f.p === p && f.args.length === 2).map((f) => [id(f.args[0]), id(f.args[1])] as const) })),
  };
}

export function ArgumentValidatorDemo() {
  const input = useArgument(ARGUMENTS['the drinker'], 'first-order', refuse);
  const begin = (a: Argument) => startArgument(a.premises, a.conclusion);
  const [past, setPast] = useState<Tree[]>(() => opened(begin(input.argument), 2));
  const [pick, setPick] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const retype = (f: string, g: string) => {
    const a = input.set(f, g);
    if (!a) return;
    setPast([begin(a)]);
    setPick(null);
    setEnd(null);
  };
  const tree = past[past.length - 1];
  const more = useMemo(() => ready(tree), [tree]);
  const open = useMemo(() => openEnds(tree), [tree]);
  const all = useMemo(() => ends(tree), [tree]);
  const done = !more.length;
  const full = tree.nodes.length >= MOST;
  const go = (t: Tree) => {
    setPast([...past, t]);
    setPick(null);
    setEnd(null);
  };
  const press = (id: number) => {
    if (full) return;
    if (expansion(tree.nodes[id].f).kind === 'any') {
      setPick(id);
      setEnd(null);
    } else go(expand(tree, id));
  };
  const hint = () => {
    const s = suggest(tree);
    if (s) go(expand(tree, s.id, s.name));
  };
  const known = pick === null ? [] : namesFor(tree, pick);
  const tried = pick === null ? [] : (tree.tried[pick] ?? []);
  const spare = 'abcdefghijklmnopq'.split('').find((c) => !known.some((k) => showTerm(k) === c) && !tree.nodes.some((n) => show(n.f).includes(c)));
  const shown = end !== null && all.includes(end) ? end : (done || full) && open.length ? open[open.length - 1] : null;
  const isOpen = shown !== null && !clash(tree, shown);
  const world = shown !== null && isOpen ? worldOn(tree, shown) : null;
  const props = letters(...input.argument.premises, input.argument.conclusion);
  return (
    <DemoFrame>
      <Board>
        <Caption>The premises hold and the conclusion is denied. Can that happen? Press a blue formula. A “for all” asks you for a name, and you may come back to it with others.</Caption>
        <TreeView tree={tree} onPick={press} picked={pick} end={shown} onEnd={setEnd} />
        {pick !== null && (
          <div className="space-y-2 rounded-lg p-3" style={{ background: INK.panel }}>
            <p className="text-sm"><FormulaText f={tree.nodes[pick].f} /> holds for everything. Use it for:</p>
            <div className="flex flex-wrap gap-2">
              {known.slice(0, 12).map((x) => {
                const s = showTerm(x);
                return <button key={s} type="button" disabled={tried.includes(s)} onClick={() => go(expand(tree, pick, x))} className="min-h-10 min-w-10 rounded-lg border border-white/30 px-3 font-mono text-base hover:bg-white/10 disabled:opacity-40">{s}{tried.includes(s) ? ' (done)' : ''}</button>;
              })}
              {spare && <button type="button" onClick={() => go(expand(tree, pick, fn(spare)))} className="min-h-10 rounded-lg border border-dashed border-white/30 px-3 text-sm hover:bg-white/10">a new thing, {spare}</button>}
            </div>
          </div>
        )}
        {world && (
          <div>
            <Caption>The world this branch describes. Whatever it does not mention is false.</Caption>
            <WorldGraph world={world} height={240} label="World read off the open branch" />
            {world.arrows.length > 0 && <Key items={world.arrows.map((a, k) => [arrowInk(k), `${a.name}(from, to)`] as const)} />}
          </div>
        )}
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || full} onClick={hint}>One sensible step</ActionButton>
          <ActionButton disabled={done || full} onClick={() => go(finish(tree, MOST))}>Keep going</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => { setPast(past.slice(0, -1)); setPick(null); setEnd(null); }}>Take back</ActionButton>
        </div>
        <Presets items={Object.keys(ARGUMENTS).map((k) => [k] as const)} onPick={(k) => retype(...ARGUMENTS[k])} />
        <ArgumentFields input={input} onChange={retype} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={tree.nodes.length} label="formulas in the tree" />
          <DemoStat value={namesFor(tree, 0).length} label="things with a name on open branches" />
          <DemoStat value={`${all.length - open.length} of ${all.length}`} label="branches closed" />
        </div>
        <DemoCallout tone={done && !open.length ? 'emerald' : done || full ? 'rose' : undefined}>
          {done && !open.length ? <>Every branch closes. The conclusion follows, in every world whatever, large or small.</> : done && isOpen ? <>Nothing is left to do on this branch, and it is still open. So the argument fails, and the branch is a world that shows it{props.length ? `, with ${listed(props)} as the branch says` : ''}.</> : full ? <>The tree has reached {tree.nodes.length} formulas and was stopped. Each new thing calls for another one, so this branch may never end. A tree that does not end proves nothing here, and no program can always tell you in advance that it will not end.</> : pick !== null ? <>A name that is already on the branch usually helps more than a new one, because it can clash with what is there.</> : shown !== null && !isOpen ? <>This branch is closed by the two red formulas.</> : <>{plural(open.length, 'branch is', 'branches are')} still open. Take “there is” before “for all”: it brings a new name, and then “for all” has something to talk about.</>}
        </DemoCallout>
        <DemoNote>Names here are a to q, and r to z are variables. The page stops at about {MOST} formulas.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
