'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { Kernel } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import { arithmeticKernel, readStatement, readTerm } from '@/lib/proof-assistants/session';
import { type Free, type Term, app, cnst, fresh, lams, open, spine } from '@/lib/proof-assistants/term';
import { Board, Box, Caption, Code, Key, Tile } from '../shared/Kit';
import { INK } from '../shared/palette';

const PUZZLES = [
  { id: 'swap', label: 'Turn a pair around', text: '∀ (p q : Prop) (h : p ∧ q), q ∧ p', extra: [] },
  { id: 'chain', label: 'Two functions', text: '∀ (p q r : Prop) (f : p → q) (g : q → r) (x : p), r', extra: [] },
  { id: 'both', label: 'A function of two things', text: '∀ (p q r : Prop) (f : p → q → r) (h : q ∧ p), r', extra: [] },
  { id: 'even', label: 'Climb by twos', text: '∀ (E : Nat → Prop) (z : E 0) (s : ∀ n : Nat, E n → E (n + 2)), E 4', extra: ['0', '2', '4'] },
] as const;
interface Piece {
  term: Term;
  type: Term;
}
/** The pieces a puzzle starts with, and the type to be made. */
function setUp(id: string): { locals: Free[]; pieces: Piece[]; goal: Term; statement: Term; kernel: Kernel } {
  const kernel = arithmeticKernel().fork();
  const p = PUZZLES.find((x) => x.id === id)!;
  const statement = readStatement(p.text, kernel);
  const locals: Free[] = [];
  let t = statement;
  while (t.k === 'pi') {
    const x = fresh(t.x, t.a);
    locals.push(x);
    t = open(t.b, x);
  }
  kernel.begin();
  const things = locals.filter((x) => kernel.sortOf(x.type) === 0).map((x) => ({ term: x as Term, type: x.type }));
  return { locals, goal: t, statement, kernel, pieces: [...p.extra.map((n) => readTerm(n, kernel)), ...things] };
}

/** A piece as it was put together: whatever was given to a function sits inside it. */
function Assembled({ term, kernel, tone = INK.good }: { term: Term; kernel: Kernel; tone?: string }) {
  const [h, all] = spine(term);
  // The types handed to “and” are guessed, so they are left out here, as they are in what one types.
  const args = h.k === 'const' && h.name.startsWith('And.') ? all.slice(2) : all;
  const names: Record<string, string> = { 'And.left': 'first part of', 'And.right': 'second part of', 'And.intro': 'pair of' };
  const type = kernel.infer(term);
  const label = args.length ? (h.k === 'const' && names[h.name]) || print(h) : print(term);
  return (
    <span className="inline-block max-w-full rounded-md p-1.5 text-left align-top" style={{ border: `1.5px solid ${tone}`, background: INK.panel }}>
      <span className="block font-mono text-xs"><strong>{label}</strong></span>
      {args.length > 0 && <span className="my-1 flex flex-wrap gap-1.5">{args.map((a, i) => <Assembled key={i} term={a} kernel={kernel} tone={a.k === 'free' && kernel.whnf(a.type).k === 'pi' ? INK.known : INK.type} />)}</span>}
      <span className="block font-mono text-[11px]" style={{ color: tone, overflowWrap: 'anywhere' }}>: {print(type)}</span>
    </span>
  );
}
/** The opening position: one fit has been made already, so that the idea can be seen. */
function firstFit([f, , x]: readonly Piece[]): Piece[] {
  return f.type.k === 'pi' ? [{ term: app(f.term, x.term), type: open(f.type.b, x.term) }] : [];
}

export function FitThePieces() {
  const [id, setId] = useState('chain');
  const start = useMemo(() => setUp(id), [id]);
  const [made, setMade] = useState<Piece[]>(() => firstFit(start.pieces));
  const [first, setFirst] = useState<number | null>(null);
  const [said, setSaid] = useState<{ text: string; ok: boolean } | null>(null);
  const pieces = [...start.pieces, ...made];
  const last = made.at(-1);
  const { kernel } = start;
  kernel.begin();
  const done = pieces.find((p) => kernel.equal(p.type, start.goal));
  const verified = useMemo(() => {
    if (!done) return false;
    try {
      start.kernel.fork().add({ k: 'def', name: 'yours', type: start.statement, value: lams(start.locals, done.term), theorem: true });
      return true;
    } catch {
      return false;
    }
  }, [done, start]);
  const choose = (next: string) => {
    setId(next);
    setMade([]);
    setFirst(null);
    setSaid(null);
  };
  const add = (p: Piece, how: string) => {
    if (pieces.some((q) => print(q.term) === print(p.term))) setSaid({ ok: true, text: `You already have ${print(p.term)}.` });
    else if (made.length >= 24) setSaid({ ok: false, text: 'The bench is full. Clear it to go on.' });
    else {
      setMade([...made, p]);
      setSaid({ ok: true, text: how });
    }
  };
  const press = (i: number) => {
    if (first === null) {
      setFirst(i);
      setSaid({ ok: true, text: `${print(pieces[i].term)} is in your hand. Press the piece to give it, or take it apart.` });
      return;
    }
    const [f, a] = [pieces[first], pieces[i]];
    setFirst(null);
    if (first === i) {
      setSaid(null);
      return;
    }
    kernel.begin();
    const t = kernel.whnf(f.type);
    if (t.k !== 'pi') setSaid({ ok: false, text: `${print(f.term)} has type ${print(f.type)}. That is not a function, so you cannot give it anything.` });
    else if (!kernel.equal(a.type, t.a)) setSaid({ ok: false, text: `They do not fit. ${print(f.term)} takes something of type ${print(t.a)}, and ${print(a.term)} has type ${print(a.type)}.` });
    else {
      const type = open(t.b, a.term);
      add({ term: app(f.term, a.term), type }, `It fits. The result has type ${print(type)}.`);
    }
  };
  const held = first === null ? null : pieces[first];
  const isPair = (p: Piece | null) => {
    const [h, args] = p ? spine(p.type) : [null, []];
    return h?.k === 'const' && h.name === 'And' ? args : null;
  };
  const halves = isPair(held);
  const wanted = spine(start.goal);
  const pairGoal = wanted[0].k === 'const' && wanted[0].name === 'And' ? wanted[1] : null;
  const find = (t: Term) => pieces.find((p) => kernel.equal(p.type, t));
  const pair = () => {
    const [a, b] = [find(pairGoal![0]), find(pairGoal![1])];
    if (!a || !b) setSaid({ ok: false, text: `A pair of type ${print(start.goal)} needs a piece of type ${print(a ? pairGoal![1] : pairGoal![0])}, and you do not have one yet.` });
    else add({ term: app(cnst('And.intro'), pairGoal![0], pairGoal![1], a.term, b.term), type: start.goal }, `Paired. The result has type ${print(start.goal)}.`);
  };
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.goal} title="Make something of this type"><Code text={print(start.goal)} /></Box>
        <div role="group" aria-label="Pieces on the bench" className="flex flex-wrap gap-2">
          {pieces.map((p, i) => {
            const isGoal = p === done;
            const isFunction = p.type.k === 'pi';
            return (
              <Tile key={i} pressed={first === i} tone={isGoal ? INK.good : isFunction ? INK.known : INK.type} label={`${print(p.term)}, of type ${print(p.type)}`} onClick={() => press(i)}>
                {print(p.term)} <span className="opacity-75">: {print(p.type)}</span>
              </Tile>
            );
          })}
        </div>
        <Key items={[[INK.known, 'a function'], [INK.type, 'anything else'], [INK.good, 'what was asked for']]} />
        {done && <Box tone={INK.good} title={verified ? '✓ The kernel accepts it' : 'The kernel refuses it'}><Code text={print(lams(start.locals, done.term))} small /></Box>}
        {last && <Box tone={INK.type} title={done ? 'How it is put together' : 'The newest piece, and what went into it'}><Assembled term={(done ?? last).term} kernel={kernel} tone={done ? INK.good : INK.type} /></Box>}
        {!done && <Caption>Press a function, then the thing to give it.</Caption>}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Puzzle" options={PUZZLES.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!halves} onClick={() => { add({ term: app(cnst('And.left'), ...halves!, held!.term), type: halves![0] }, `The first part has type ${print(halves![0])}.`); setFirst(null); }}>First part</ActionButton>
          <ActionButton primary disabled={!halves} onClick={() => { add({ term: app(cnst('And.right'), ...halves!, held!.term), type: halves![1] }, `The second part has type ${print(halves![1])}.`); setFirst(null); }}>Second part</ActionButton>
          {pairGoal && <ActionButton primary onClick={pair}>Make the pair</ActionButton>}
          <ActionButton onClick={() => choose(id)}>Clear the bench</ActionButton>
        </div>
        <DemoCallout tone={done ? 'emerald' : said && !said.ok ? 'rose' : undefined}>
          {done ? <>You have made something of type {print(start.goal)}. Read the type as a statement, and what you made is its proof.</>
            : said?.text ?? 'You never have to think about truth here. Fit pieces by their types. Whatever ends up with the type you were asked for proves the statement.'}
        </DemoCallout>
        <DemoNote>In the last puzzle, E is any property of numbers that holds at 0 and passes from n to n + 2. The type of s mentions a number, so what it returns depends on which number you give it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
