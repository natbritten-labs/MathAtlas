'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { splitFacts } from '@/lib/logic/assistant';
import { freeVars, parse, show, signature, size, type Formula } from '@/lib/logic/formula';
import { LARGEST, answer, fitsTogether, next, openBook, wordWorld, type Book } from '@/lib/logic/henkin';
import { truth } from '@/lib/logic/model';
import { WorldGraph, arrowInk, type Drawn } from '../shared/WorldGraph';
import { Board, Caption, FormulaText, INK, Panels, Presets, Tf, plural } from '../shared/kit';

const THEORIES: Record<string, string> = {
  'everyone likes someone': '∀x∃y L(x, y)',
  'some do, some do not': '∃x S(x), ∃x ¬S(x)',
  'nobody likes back': '∀x∃y L(x, y), ∀x∀y (L(x, y) → ¬L(y, x))',
  'one who likes all': '∃x∀y L(x, y), ∀x∃y ¬L(y, x)',
};
/** The book stops growing here: a branch that needs more names is taken to go on. */
const NAMES = LARGEST - 1;
function readTheory(text: string): { theory?: Formula[]; error: string | null } {
  const rs = splitFacts(text).map((s) => parse(s, 'first-order'));
  const bad = rs.find((r) => !r.ok);
  if (bad && !bad.ok) return { error: bad.error };
  const fs = rs.flatMap((r) => (r.ok ? [r.formula] : []));
  if (!fs.length) return { error: 'type a sentence' };
  if (fs.length > 4 || fs.some((f) => size(f) > 30)) return { error: 'at most four short sentences fit here' };
  const loose = fs.flatMap((f) => [...freeVars(f)])[0];
  if (loose) return { error: `${loose} is loose: bind it with ∀ or ∃` };
  const s = signature(fs);
  if ('error' in s) return { error: s.error };
  if (s.functions.size > 3 || [...s.functions.values()].some((n) => n > 0) || s.predicates.has('=')) return { error: 'use up to three names, and no functions and no =' };
  if (s.predicates.size > 2 || [...s.predicates.values()].some((n) => n > 2)) return { error: 'use one or two predicates with at most two places' };
  return fitsTogether(fs) ? { theory: fs, error: null } : { error: `no world with ${LARGEST} things or fewer makes this true, so the page cannot follow it` };
}

export function WorldOfWords() {
  const [text, setText] = useState(THEORIES['everyone likes someone']);
  const [error, setError] = useState<string | null>(null);
  // The page opens a few answers into the story, with some names already invented.
  const [past, setPast] = useState<Book[]>(() => {
    const books = [openBook(readTheory(text).theory!)];
    for (let i = 0; i < 4; i++) {
      const b = books[books.length - 1];
      books.push(answer(b, next(b), i === 1));
    }
    return books;
  });
  const book = past[past.length - 1];
  const step = useMemo(() => next(book), [book]);
  const retype = (t: string) => {
    setText(t);
    const r = readTheory(t);
    setError(r.error);
    if (r.theory) setPast([openBook(r.theory)]);
  };
  const endless = step.kind === 'need' && book.names.length >= NAMES;
  const over = step.kind === 'done' || step.kind === 'stuck' || endless;
  const go = (yes: boolean) => setPast([...past, answer(book, step, yes)]);
  const rush = (pick: (i: number) => boolean) => {
    let b = book;
    const out: Book[] = [];
    for (let i = 0; i < 60; i++) {
      const s = next(b);
      if (s.kind === 'done' || s.kind === 'stuck' || (s.kind === 'need' && b.names.length >= NAMES)) break;
      b = answer(b, s, pick(i));
      out.push(b);
    }
    setPast([...past, ...out]);
  };
  const world = wordWorld(book);
  const s = signature(book.theory);
  const ps = 'error' in s ? [] : [...s.predicates];
  const drawn: Drawn = {
    size: book.names.length,
    names: book.names.map((n) => `“${n}”`),
    labels: book.names.map((_, i) => ps.filter(([p, n]) => n === 1 && world.holds(p, [i])).map(([p]) => p).join(' ')),
    arrows: ps.filter(([, n]) => n === 2).map(([name]) => ({ name, pairs: book.names.flatMap((_, i) => book.names.flatMap((_n, j) => (world.holds(name, [i, j]) ? [[i, j] as const] : []))) })),
  };
  const free = book.settled.filter((x) => x.how === 'chosen').length;
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-2">
            <Caption>The world so far. Its things are the names themselves.</Caption>
            <WorldGraph world={drawn} height={300} label="The world of names" />
            {drawn.arrows.map((a, k) => <p key={a.name} className="text-xs" style={{ color: arrowInk(k) }}>{k % 2 ? 'dashed' : 'solid'} arrow: {a.name}(from, to)</p>)}
          </div>
          <div className="space-y-2">
            <Caption>The book: what is settled about them</Caption>
            <ul className="space-y-1 text-sm">
              {book.theory.map((f, i) => <li key={i} className="flex gap-2 rounded px-2 py-1" style={{ background: INK.panel }}><FormulaText f={f} className="flex-1" /><Tf x={truth(f, world)} /></li>)}
            </ul>
            <div className="flex max-h-52 flex-wrap gap-1.5 overflow-y-auto" tabIndex={0} role="region" aria-label="Settled sentences">
              {book.settled.map(({ f, how }, i) => <span key={i} className="rounded border px-1.5 py-0.5 font-mono text-xs" style={{ borderColor: how === 'chosen' ? INK.picked : how === 'witness' ? INK.pink : INK.faint, borderStyle: how === 'forced' ? 'dashed' : 'solid' }}>{show(f)}</span>)}
              {!book.settled.length && <span className="text-sm" style={{ color: INK.dim }}>Nothing yet beyond the theory.</span>}
            </div>
            <p className="text-xs" style={{ color: INK.dim }}>Yellow: your choice. Dashed: forced. Pink: said of a new name.</p>
          </div>
        </Panels>
        <div className="space-y-2 rounded-lg p-3" style={{ background: 'rgba(253,224,71,0.08)', border: `1px solid ${INK.picked}` }}>
          {over ? <p className="text-sm">{step.kind === 'done' ? 'The book is finished. Every sentence about these names is settled.' : endless ? `The book wants a name number ${book.names.length + 1}. It may go on for ever, and that is allowed.` : `No world with up to ${LARGEST} things fits the choices made. Take one back.`}</p> : step.kind === 'ask' ? (
            <>
              <p className="text-sm">Is this so? <FormulaText f={step.atom} className="text-lg" /></p>
              <div className="flex flex-wrap gap-2">
                <ActionButton primary={step.yes} disabled={!step.yes} onClick={() => go(true)}>Yes{step.no ? '' : ' (forced)'}</ActionButton>
                <ActionButton primary={step.no} disabled={!step.no} onClick={() => go(false)}>No{step.yes ? '' : ' (forced)'}</ActionButton>
              </div>
            </>
          ) : step.kind === 'need' ? (
            <>
              <p className="text-sm">The book says <FormulaText f={step.sentence} className="text-lg" />, and no name so far will do.</p>
              <ActionButton primary onClick={() => go(true)}>Invent the name “{step.name}” for it</ActionButton>
            </>
          ) : null}
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={over} onClick={() => rush(() => true)}>Yes to all the rest</ActionButton>
          <ActionButton disabled={over} onClick={() => rush(() => false)}>No to all the rest</ActionButton>
          <ActionButton disabled={over} onClick={() => rush((i) => (i + past.length) % 3 === 0)}>A mixture</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>Take back</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => setPast([past[0]])}>Start again</ActionButton>
        </div>
        <TextField label="The theory: sentences separated by commas" value={text} onChange={retype} maxLength={160} error={error} />
        <Presets items={Object.keys(THEORIES).map((k) => [k] as const)} onPick={(k) => retype(THEORIES[k])} />
        <DemoCallout tone={step.kind === 'done' ? 'emerald' : step.kind === 'stuck' ? 'rose' : undefined}>
          {step.kind === 'done' ? <>The theory is true in this world, and nothing went into it but sentences. You made {plural(free, 'free choice')}. Other choices give other worlds.</> : endless ? <>Each new name needs another one. Henkin’s construction has no trouble with that. It takes all the names at the end of an endless process, and the world is infinite.</> : step.kind === 'stuck' ? <>The page checks each choice against worlds with up to {LARGEST} things. These choices may need a larger one.</> : <>Every answer is allowed, as long as the whole book can still be true together. {book.names.length === 1 ? 'Say no to the first question and see what the theory asks for.' : ''}</>}
        </DemoCallout>
        <DemoNote>“Forced” means that the other answer fits no world with up to {LARGEST} things, checked by a search. In the real proof, the test is whether a contradiction can be derived.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
