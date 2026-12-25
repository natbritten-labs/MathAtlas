'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { letters, not, show, size, type Formula } from '@/lib/logic/formula';
import { clash, ends, expand, finish, openEnds, readBranch, ready, startTree, suggest, type Tree } from '@/lib/logic/tableau';
import { Board, Caption, FormulaField, INK, Key, Presets, plural, reduced, useFormula } from '../shared/kit';
import { TreeView, opened } from './TreeView';

const MOST = 160;
const refuse = (f: Formula) => (size(f) > 40 ? 'that is more than the 40 parts this tree has room for' : null);
const top = (f: Formula, question: string) => startTree([question === 'always' ? not(f) : f]);

export function TableauBuilderDemo() {
  const input = useFormula('(p → q) ∧ (q → r) → (p → r)', 'propositional', refuse);
  const [question, setQuestion] = useState('always');
  const [past, setPast] = useState<Tree[]>(() => opened(top(input.formula, 'always'), 2));
  const [end, setEnd] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [of, setOf] = useState(show(input.formula));
  // A new formula or question starts a new tree.
  const now = show(input.formula);
  if (now !== of) {
    setOf(now);
    setPast([top(input.formula, question)]);
    setEnd(null);
    setRunning(false);
  }
  const tree = past[past.length - 1];
  const more = useMemo(() => ready(tree), [tree]);
  const open = useMemo(() => openEnds(tree), [tree]);
  const all = useMemo(() => ends(tree), [tree]);
  const auto = useMemo(() => finish(past[0], MOST), [past]);
  const done = !more.length;
  const full = tree.nodes.length >= MOST;
  const press = (id: number) => {
    if (full) return;
    setPast([...past, expand(tree, id)]);
    setEnd(null);
  };
  useEffect(() => {
    if (!running) return;
    const s = full ? null : suggest(tree);
    const t = setTimeout(() => {
      if (!s) return setRunning(false);
      setPast((p) => [...p, expand(p[p.length - 1], s.id, s.name)]);
    }, 450);
    return () => clearTimeout(t);
  }, [running, tree, full]);
  const grow = () => {
    setEnd(null);
    if (reduced()) setPast([...past, finish(tree, MOST)]);
    else setRunning(true);
  };
  const shown = end !== null && all.includes(end) ? end : done && open.length ? open[0] : null;
  const row = shown !== null && !clash(tree, shown) ? readBranch(tree, shown) : null;
  const say = row ? letters(input.formula).map((p) => `${p} ${row.has(p) ? (row.get(p) ? 'true' : 'false') : 'either way'}`).join(', ') : '';
  return (
    <DemoFrame>
      <Board>
        <Caption>{question === 'always' ? 'At the top is the claim, denied. If every way to make that true breaks down, the claim is always true.' : 'At the top is the claim itself. An open branch tells you how to make it true.'} Press a blue formula to take it apart.</Caption>
        <TreeView tree={tree} onPick={press} end={shown} onEnd={setEnd} />
        <Key items={[[INK.blue, 'still to be taken apart'], [INK.bad, '✕ contradiction'], [INK.good, '○ still open']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || full} onClick={() => (running ? setRunning(false) : grow())}>{running && !done ? 'Pause' : 'Let it grow'}</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => { setRunning(false); setEnd(null); setPast(past.slice(0, -1)); }}>Take back</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => { setRunning(false); setEnd(null); setPast([past[0]]); }}>Start again</ActionButton>
        </div>
        <OptionGroup aria-label="Question" value={question} onValueChange={(q) => { setQuestion(q); setPast([top(input.formula, q)]); setEnd(null); setRunning(false); }} options={[{ value: 'always', label: 'Is it always true?' }, { value: 'ever', label: 'Can it be true?' }]} />
        <FormulaField label="The claim" input={input} language="propositional" />
        <Presets items={[['(p → q) ∧ (q → r) → (p → r)'], ['(p → q) → (q → p)'], ['((p → q) → p) → p'], ['p ∧ (q ∨ r) ↔ (p ∧ q) ∨ (p ∧ r)'], ['(p ∨ q) ∧ (¬p ∨ q) ∧ (p ∨ ¬q) ∧ (¬p ∨ ¬q)']]} onPick={input.setText} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={tree.nodes.length} label="formulas in your tree" />
          <DemoStat value={all.length - open.length} label="branches closed" />
          <DemoStat value={auto.nodes.length >= MOST ? `over ${MOST}` : auto.nodes.length} label="formulas if the page grows it from the start" />
        </div>
        <DemoCallout tone={done || full ? (done && !open.length ? 'emerald' : 'rose') : undefined}>
          {full && !done ? <>The tree has reached {MOST} formulas, which is the limit here. Take some moves back and open the formulas that do not split first.</> : done && !open.length ? (
            question === 'always' ? <>Every branch contradicts itself, so the claim can never be false. This tree is a proof{tree.nodes.length < auto.nodes.length ? ', and a smaller one than the page would find' : ''}.</> : <>Every branch contradicts itself, so nothing can make the claim true.</>
          ) : done ? (
            row ? <>This branch is finished and still open. It says: {say}. {question === 'always' ? 'There the claim is false.' : 'There the claim is true.'}</> : <>This branch is closed: it contains a formula and its denial. But another one is open.</>
          ) : shown !== null && clash(tree, shown) ? <>The two red formulas deny each other. No case can satisfy both, so this branch is dead.</> : <>{plural(more.length, 'formula is', 'formulas are')} waiting, and {plural(open.length, 'branch is', 'branches are')} open. Those that do not split are best taken first. Every split doubles the work below it.</>}
        </DemoCallout>
        <DemoNote>A formula is taken apart at the end of every open branch below it. The mark under a branch can be pressed too.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
