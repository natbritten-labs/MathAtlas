'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { START, asks, factMoves, fill, firstStep, goalMoves, holes, splitFacts, together, towards, type AnyMove, type Ask, type Hole } from '@/lib/logic/assistant';
import { letters, parse, show, walk, type Formula, type Term } from '@/lib/logic/formula';
import { checkLines, lines, proves, usesClassical, type Context, type Proof } from '@/lib/logic/kernel';
import { rowOf, value } from '@/lib/logic/truth';
import { useJob } from '../shared/useJob';
import { Fitch } from '../shared/Fitch';
import { Board, Caption, FormulaText, INK, Presets, plural } from '../shared/kit';
import { ProofMap } from './ProofMap';

const THEOREMS: Record<string, { facts: string; goal: string }> = {
  'swap an “and”': { facts: 'p ∧ q', goal: 'q ∧ p' },
  'rule one out': { facts: 'p ∨ q, ¬p', goal: 'q' },
  'turn an arrow around': { facts: 'p → q', goal: '¬q → ¬p' },
  'De Morgan': { facts: '', goal: '¬(p ∨ q) ↔ ¬p ∧ ¬q' },
  'one for all, so each has one': { facts: '∃y∀x R(x, y)', goal: '∀x∃y R(x, y)' },
  'from all and some': { facts: '∀x (P(x) → Q(x)), ∃x P(x)', goal: '∃x Q(x)' },
  'the barber': { facts: '', goal: '¬∃x∀y (S(x, y) ↔ ¬S(y, y))' },
  'p or not p': { facts: '', goal: 'p ∨ ¬p' },
};
interface Task {
  ctx: Context;
  goal: Formula;
}
function readTask(facts: string, goal: string): { task?: Task; factError: string | null; goalError: string | null } {
  const fs = splitFacts(facts).map((s) => parse(s, 'first-order'));
  const g = parse(goal, 'first-order');
  const bad = fs.find((f) => !f.ok);
  const factError = fs.length > 6 ? 'at most six facts fit here' : bad && !bad.ok ? bad.error : null;
  const goalError = g.ok ? null : g.error;
  if (factError || !g.ok) return { factError, goalError };
  return { task: { ctx: fs.map((f, i) => [`h${i + 1}`, (f as { formula: Formula }).formula] as const), goal: g.formula }, factError, goalError };
}
const quantified = (fs: readonly Formula[]) => {
  let yes = false;
  for (const f of fs) walk(f, (g) => (yes ||= g.k === 'all' || g.k === 'ex' || (g.k === 'atom' && g.args.length > 0)));
  return yes;
};
/** A row of the truth table where the facts hold and the goal fails. */
function rowAgainst({ ctx, goal }: Pick<Hole, 'ctx' | 'goal'>): Record<string, boolean> | null {
  const names = letters(goal, ...ctx.map(([, f]) => f));
  if (names.length > 12) return null;
  for (let i = 0; i < 2 ** names.length; i++) {
    const r = rowOf(names, i);
    if (ctx.every(([, f]) => value(f, r)) && !value(goal, r)) return r;
  }
  return null;
}

interface Snapshot {
  tree: Proof;
  plan: ReadonlyMap<number, Proof>;
  said: string;
}
type Chosen = { on: 'goal' } | { on: 'fact'; h: string } | null;

export function ProofTreeBuilderDemo() {
  const [facts, setFacts] = useState(THEOREMS['from all and some'].facts);
  const [goalText, setGoalText] = useState(THEOREMS['from all and some'].goal);
  const read = readTask(facts, goalText);
  const [task, setTask] = useState<Task>(read.task!);
  const [classical, setClassical] = useState(true);
  const fresh: Snapshot[] = [{ tree: START, plan: new Map(), said: '' }];
  const [past, setPast] = useState<Snapshot[]>(fresh);
  const [want, setWant] = useState<number | null>(null);
  const [pick, setPick] = useState<Chosen>({ on: 'goal' });
  const [ask, setAsk] = useState<Ask | null>(null);
  const [typed, setTyped] = useState('');
  const [drag, setDrag] = useState<{ h: string; dx: number; dy: number; over: string | null } | null>(null);
  const [talk, setTalk] = useState<React.ReactNode>(null);
  const prover = useJob('prove');
  const [waiting, setWaiting] = useState<{ key: string; hole: Hole; whole: boolean } | null>(null);
  const last = useRef({ x: 0, y: 0 });

  const { tree, plan } = past[past.length - 1];
  const open = useMemo(() => holes(tree, task.ctx, task.goal), [tree, task]);
  const at = open.find((h) => h.id === want) ?? open[0];
  const done = !open.length;
  const verdict = useMemo(() => (done ? proves(tree, task.ctx, task.goal, classical) : null), [done, tree, task, classical]);
  const written = useMemo(() => (verdict?.ok ? lines(tree, task.ctx, classical) : null), [verdict, tree, task, classical]);
  const fault = useMemo(() => (written ? checkLines(written, classical) : null), [written, classical]);

  const clear = (t: Task) => {
    setTask(t);
    setPast(fresh);
    setWant(null);
    setPick({ on: 'goal' });
    setAsk(null);
    setTalk(null);
    setWaiting(null);
  };
  const retype = (f: string, g: string) => {
    setFacts(f);
    setGoalText(g);
    const r = readTask(f, g);
    if (r.task) clear(r.task);
  };
  const apply = (by: Proof, said: string, rest: ReadonlyMap<number, Proof> = new Map()) => {
    if (!at) return;
    const next = fill(tree, at.id, by);
    // Stay near the gap that was just worked on.
    const before = new Set(open.map((h) => h.id));
    setPast([...past, { tree: next, plan: new Map([...plan, ...rest]), said }]);
    setWaiting(null);
    setWant(holes(next, task.ctx, task.goal).find((h) => !before.has(h.id))?.id ?? null);
    setPick({ on: 'goal' });
    setAsk(null);
    setTyped('');
    setTalk(null);
  };
  const take = (m: AnyMove) => {
    if (asks(m)) {
      setAsk(m);
      setTyped('');
    } else apply(m.proof, m.label);
  };
  const choose = (p: Chosen) => {
    setPick(p);
    setAsk(null);
  };

  const drop = (h: string, on: string | null) => {
    if (!at || !on || on === h) return;
    const moves = on === 'goal' ? towards(tree, at, h) : together(tree, at, on, h);
    if (moves.length) apply(moves[0].proof, moves[0].label);
    else {
      choose({ on: 'fact', h });
      setTalk(<>Dropping {h} there does not lead anywhere by itself. These are the things it can do.</>);
    }
  };
  const target = (h: string) => {
    const under = document.elementsFromPoint?.(last.current.x, last.current.y) ?? [];
    return under.map((e) => e.closest<HTMLElement>('[data-drop]')?.dataset.drop).find((d) => d && d !== h) ?? null;
  };
  const dragging = useSinglePointerDrag<{ h: string; x: number; y: number; moved: boolean }, HTMLDivElement>({
    onStart: (e) => ({ h: e.currentTarget.dataset.drop!, x: e.clientX, y: e.clientY, moved: false }),
    onMove: (e, s) => {
      const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
      if (Math.hypot(dx, dy) > 6) s.moved = true;
      last.current = { x: e.clientX, y: e.clientY };
      if (s.moved) setDrag({ h: s.h, dx, dy, over: target(s.h) });
    },
    onEnd: (s) => {
      setDrag(null);
      if (s.moved) drop(s.h, target(s.h));
      else choose({ on: 'fact', h: s.h });
    },
    onCancel: () => setDrag(null),
  });

  const call = (whole: boolean) => {
    if (!at) return;
    const known = plan.get(at.id);
    if (known) {
      const r = firstStep(known, tree, at.ctx);
      return apply(whole ? known : r.step, whole ? 'The prover finished this goal' : 'A step from the prover', whole ? undefined : r.rest);
    }
    const key = `${past.length}:${at.id}:${classical}:${show(at.goal)}:${whole}`;
    setTalk(null);
    setWaiting({ key, hole: at, whole });
    prover.start(key, { hyps: at.ctx, goal: at.goal, classical });
  };
  const answer = waiting && prover.state?.key === waiting.key ? prover.state : null;
  useEffect(() => {
    if (!answer || !waiting || (!answer.value && answer.status !== 'failed')) return;
    const { hole: h, whole } = waiting;
    setWaiting(null);
    if (at?.id !== h.id) return;
    const r = answer.value;
    if (r?.status === 'proved') {
      const s = firstStep(r.proof, tree, h.ctx);
      apply(whole ? r.proof : s.step, whole ? 'The prover finished this goal' : 'A step from the prover', whole ? undefined : s.rest);
      return;
    }
    const plain = !quantified([h.goal, ...h.ctx.map(([, f]) => f)]);
    const row = plain ? rowAgainst(h) : null;
    if (row) setTalk(<>There is no proof, because the goal does not follow. Take {Object.entries(row).map(([x, v]) => `${x} ${v ? 'true' : 'false'}`).join(', ') || 'any case'}: the facts hold there, and the goal fails.{past.length > 1 ? ' An earlier step may have led into this dead end. Take it back.' : ''}</>);
    else if (r?.status === 'unprovable') setTalk(<>There is no proof without the rule of contradiction. The prover tried every way. The goal does follow in classical logic, so switch that rule on, or prove something weaker.</>);
    else setTalk(<>The prover gave up after looking at {r ? r.looked.toLocaleString('en-US') : 'some'} goals. That says nothing about whether a proof exists.</>);
    // Runs once for each answer. Anything the reader does meanwhile clears `waiting`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer, waiting]);

  const parsed = ask ? (ask.needs === 'term' ? parse(`P(${typed})`, 'first-order') : parse(typed, 'first-order')) : null;
  const term: Term | undefined = parsed?.ok && ask?.needs === 'term' && parsed.formula.k === 'atom' && parsed.formula.args.length === 1 ? parsed.formula.args[0] : undefined;
  const claim = parsed?.ok && ask?.needs === 'claim' ? parsed.formula : undefined;
  const menu: AnyMove[] = !at ? [] : pick?.on === 'fact' && at.ctx.some(([h]) => h === pick.h) ? factMoves(tree, at, pick.h) : goalMoves(tree, at, classical);
  const about = pick?.on === 'fact' && at?.ctx.some(([h]) => h === pick.h) ? pick.h : 'goal';

  return (
    <DemoFrame>
      <Board>
        {at ? (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-3">
              <div>
                <Caption>What you know here. Drag a fact onto the goal, or onto another fact. Or press it to see what it can do.</Caption>
                <div className="mt-2 flex flex-col gap-1.5">
                  {at.ctx.map(([h, f]) => {
                    const mine = drag?.h === h;
                    return (
                      <div key={h} data-drop={h} role="button" tabIndex={0} aria-pressed={about === h} aria-label={`Fact ${h}: ${show(f)}`} {...dragging} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose({ on: 'fact', h }); } }}
                        className="flex min-h-11 cursor-grab select-none items-center gap-2 rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-yellow-300"
                        style={{ touchAction: 'pinch-zoom', background: mine ? '#1e3a5f' : '#16243b', border: `2px solid ${drag?.over === h ? INK.picked : about === h ? INK.blue : 'transparent'}`, transform: mine ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined, position: 'relative', zIndex: mine ? 20 : undefined, boxShadow: mine ? '0 10px 30px rgba(0,0,0,0.6)' : undefined }}>
                        <span className="font-mono text-[11px]" style={{ color: INK.dim }}>{h}</span>
                        <FormulaText f={f} className="text-base" />
                      </div>
                    );
                  })}
                  {!at.ctx.length && <p className="rounded-lg px-3 py-2 text-sm" style={{ border: `1px dashed ${INK.faint}`, color: INK.dim }}>Nothing yet. Start from the goal.</p>}
                </div>
              </div>
              <div data-drop="goal" role="button" tabIndex={0} aria-pressed={about === 'goal'} aria-label={`Goal: ${show(at.goal)}`} onClick={() => choose({ on: 'goal' })} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose({ on: 'goal' }); } }} className="cursor-pointer rounded-lg p-3 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: 'rgba(253,224,71,0.08)', border: `2px solid ${drag?.over === 'goal' || about === 'goal' ? INK.picked : 'rgba(253,224,71,0.35)'}` }}>
                <Caption>To prove{open.length > 1 ? `, gap ${open.indexOf(at) + 1} of ${open.length}` : ''}</Caption>
                <FormulaText f={at.goal} className="text-xl" />
              </div>
            </div>
            <div className="space-y-3">
              <Caption>{about === 'goal' ? 'What you can do with the goal' : `What you can do with ${about}`}</Caption>
              <div className="flex flex-col gap-1.5">
                {menu.map((m, i) => (
                  <button key={i} type="button" onClick={() => take(m)} className="min-h-10 rounded-lg border border-white/20 px-3 py-1.5 text-left text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: ask === m ? 'rgba(253,224,71,0.15)' : undefined }}>{m.label}{asks(m) ? ' …' : ''}</button>
                ))}
                {!menu.length && <p className="text-sm" style={{ color: INK.dim }}>Nothing on its own. Try it together with something else.</p>}
              </div>
              {ask && (
                <div className="space-y-2 rounded-lg p-3" style={{ background: INK.panel }}>
                  <TextField label={ask.needs === 'term' ? 'Which thing? A name like a, or a variable you have' : 'What do you want to prove first?'} value={typed} onChange={setTyped} maxLength={80} error={typed && !term && !claim ? (parsed && !parsed.ok ? parsed.error : 'that is not a name for a thing') : null} />
                  <ActionButton primary disabled={!term && !claim} onClick={() => apply(ask.use({ term, claim }), ask.label)}>Use it</ActionButton>
                </div>
              )}
            </div>
          </div>
        ) : verdict?.ok && written ? (
          <div className="space-y-2">
            <Caption>Every gap is filled. The kernel accepts the tree. A second program, which knows nothing about the first, has gone through these {written.length} lines.</Caption>
            <Fitch lines={written} fault={fault} />
          </div>
        ) : (
          <p className="rounded-lg p-3" style={{ border: `1px solid ${INK.bad}` }}>The gaps are filled, but the kernel does not accept this proof here: {verdict && !verdict.ok ? verdict.why : ''}.</p>
        )}
        <div>
          <Caption>The proof so far, goal at the top. Yellow marks are gaps.</Caption>
          <ProofMap tree={tree} at={at?.id ?? null} onHole={(id) => { setWant(id); setPick({ on: 'goal' }); setAsk(null); }} />
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={done || !!waiting} onClick={() => call(false)}>Give me one step</ActionButton>
          <ActionButton disabled={done || !!waiting} onClick={() => call(true)}>Finish this goal for me</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => { setPast(past.slice(0, -1)); setTalk(null); setAsk(null); setWaiting(null); }}>Take back</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => clear(task)}>Start again</ActionButton>
        </div>
        <DemoCallout tone={done && verdict?.ok && !fault ? 'emerald' : talk ? 'rose' : undefined}>
          {waiting ? <>The prover is looking …</> : talk ?? (done && verdict?.ok ? (
            fault ? <>The two checkers disagree at line {fault.line + 1}: {fault.why}. That would be a fault in this page.</> : <>Proved, in {plural(past.length - 1, 'move')}. {usesClassical(tree) ? 'It uses the rule of contradiction, so it is a classical proof.' : 'It never uses the rule of contradiction, so it also counts for those who reject that rule.'}</>
          ) : past.length > 1 ? <>{past[past.length - 1].said}. {plural(open.length, 'gap is', 'gaps are')} left.</> : <>Read the goal and ask what its main sign needs: an arrow asks you to suppose, an “and” to prove two things, a “there is” to give an example.</>)}
        </DemoCallout>
        <Presets items={Object.keys(THEOREMS).map((k) => [k] as const)} onPick={(k) => retype(THEOREMS[k].facts, THEOREMS[k].goal)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Facts you may use, separated by commas" value={facts} onChange={(x) => retype(x, goalText)} maxLength={160} error={read.factError} />
          <TextField label="What to prove (type -> for →, & for ∧, forall for ∀)" value={goalText} onChange={(x) => retype(facts, x)} maxLength={160} error={read.goalError} />
        </div>
        <OptionGroup aria-label="Kind of logic" value={classical ? 'yes' : 'no'} onValueChange={(x) => setClassical(x === 'yes')} options={[{ value: 'yes', label: 'Classical: contradiction allowed' }, { value: 'no', label: 'Constructive: not allowed' }]} />
        {(read.factError || read.goalError) && <DemoNote>The board still shows the last statement that could be read: <span className="font-mono">{task.ctx.map(([, f]) => show(f)).join(', ')} ⊢ {show(task.goal)}</span></DemoNote>}
        <DemoNote>Moves, hints and the prover only suggest. A proof counts when the kernel, a separate function of under 100 lines, says so. Small letters r to z are variables, and capital letters are predicates such as P(x).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
