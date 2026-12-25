'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { START, asks, dropped, factMoves, fill, firstStep, goalMoves, holes, nudge, readClaim, splitFacts, tied, together, type AnyMove, type Ask, type Hole, type Nudge } from '@/lib/logic/assistant';
import { letters, parse, show, walk, type Formula, type Term } from '@/lib/logic/formula';
import { lines, proves, usesClassical, type Context, type Proof } from '@/lib/logic/kernel';
import { checkLines } from '@/lib/logic/line-checker';
import { rowOf, value } from '@/lib/logic/truth';
import { useJob } from '../shared/useJob';
import { Fitch } from '../shared/Fitch';
import { Board, Caption, FormulaText, INK, Presets, plural } from '../shared/kit';
import { ProofMap } from './ProofMap';

interface Theorem {
  facts: string;
  goal: string;
  /** What the letters say, for a first proof that is about something. */
  means?: Record<string, string>;
}
const THEOREMS: Record<string, Theorem> = {
  'the late bus': { facts: 'p, p → q, q → r', goal: 'r', means: { p: 'it rains', q: 'the roads are full', r: 'the bus is late' } },
  'tea and cake': { facts: 'p ∧ q', goal: 'q ∧ p', means: { p: 'there is tea', q: 'there is cake' } },
  'lost keys': { facts: 'p ∨ q, ¬p', goal: 'q', means: { p: 'the keys are in the coat', q: 'the keys are in the car' } },
  'turn an arrow around': { facts: 'p → q', goal: '¬q → ¬p', means: { p: 'it rains', q: 'the roads are full' } },
  'De Morgan': { facts: '', goal: '¬(p ∨ q) ↔ ¬p ∧ ¬q' },
  'one for all, so each has one': { facts: '∃y∀x R(x, y)', goal: '∀x∃y R(x, y)' },
  'from all and some': { facts: '∀x (P(x) → Q(x)), ∃x P(x)', goal: '∃x Q(x)' },
  'the barber': { facts: '', goal: '¬∃x∀y (S(x, y) ↔ ¬S(y, y))' },
  'p or not p': { facts: '', goal: 'p ∨ ¬p' },
};
const FIRST = 'the late bus';
/** A formula in plain words, when every letter in it has a meaning. */
function inWords(f: Formula, means: Record<string, string>): string | null {
  const two = (a: Formula, b: Formula, join: (x: string, y: string) => string) => {
    const [x, y] = [inWords(a, means), inWords(b, means)];
    return x && y && join(x, y);
  };
  switch (f.k) {
    case 'atom': return means[f.p] ?? null;
    case 'and': return two(f.a, f.b, (x, y) => `${x} and ${y}`);
    case 'or': return two(f.a, f.b, (x, y) => `${x} or ${y}`);
    case 'imp': return two(f.a, f.b, (x, y) => `if ${x}, then ${y}`);
    case 'not': return f.a.k === 'atom' && means[f.a.p] ? `it is not so that ${means[f.a.p]}` : null;
    case 'bot': return 'a contradiction';
    default: return null;
  }
}
interface Task {
  ctx: Context;
  goal: Formula;
}
function readTask(facts: string, goal: string): { task?: Task; factError: string | null; goalError: string | null } {
  const fs = splitFacts(facts).map(readClaim);
  const g = readClaim(goal);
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
  const [facts, setFacts] = useState(THEOREMS[FIRST].facts);
  const [goalText, setGoalText] = useState(THEOREMS[FIRST].goal);
  const read = readTask(facts, goalText);
  const [task, setTask] = useState<Task>(read.task!);
  const [classical, setClassical] = useState(true);
  const fresh: Snapshot[] = [{ tree: START, plan: new Map(), said: '' }];
  const [past, setPast] = useState<Snapshot[]>(fresh);
  const [want, setWant] = useState<number | null>(null);
  const [pick, setPick] = useState<Chosen>({ on: 'goal' });
  const [ask, setAsk] = useState<Ask | null>(null);
  const [typed, setTyped] = useState('');
  /** What is being dragged: a fact by its name, or a rule by its place in the list. */
  const [drag, setDrag] = useState<{ what: string | number; dx: number; dy: number; over: string | null } | null>(null);
  const [helped, setHelped] = useState(true);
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
  const fault = useMemo(() => (written ? checkLines(written, { facts: task.ctx.map(([, f]) => f), goal: task.goal, classical }) : null), [written, task, classical]);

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

  const menu: AnyMove[] = !at ? [] : pick?.on === 'fact' && at.ctx.some(([h]) => h === pick.h) ? factMoves(tree, at, pick.h) : goalMoves(tree, at, classical);
  const about = pick?.on === 'fact' && at?.ctx.some(([h]) => h === pick.h) ? pick.h : 'goal';
  /** What letting go here would do. */
  const landing = (what: string | number, on: string | null): AnyMove | null => {
    if (!at || !on) return null;
    if (typeof what === 'number') return on === about ? (menu[what] ?? null) : null;
    return on === what ? null : on === 'goal' ? dropped(tree, at, what) : (together(tree, at, on, what)[0] ?? null);
  };
  const drop = (what: string | number, on: string | null) => {
    if (!on || on === what) return;
    const m = landing(what, on);
    if (m) return take(m);
    if (typeof what === 'number') return setTalk(<>This rule belongs to {about === 'goal' ? 'the goal' : about}. Drop it there, or just press it.</>);
    choose({ on: 'fact', h: what });
    setTalk(<>{what} does not lead to that goal by itself. Here is what it can do.</>);
  };
  const target = (what: string | number) => {
    const under = document.elementsFromPoint?.(last.current.x, last.current.y) ?? [];
    return under.map((e) => e.closest<HTMLElement>('[data-drop]')?.dataset.drop).find((d) => d && d !== what) ?? null;
  };
  const dragging = useSinglePointerDrag<{ what: string | number; x: number; y: number; moved: boolean }, HTMLElement>({
    onStart: (e) => ({ what: e.currentTarget.dataset.rule !== undefined ? Number(e.currentTarget.dataset.rule) : e.currentTarget.dataset.drop!, x: e.clientX, y: e.clientY, moved: false }),
    onMove: (e, s) => {
      const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
      if (Math.hypot(dx, dy) > 6) s.moved = true;
      last.current = { x: e.clientX, y: e.clientY };
      if (s.moved) setDrag({ what: s.what, dx, dy, over: target(s.what) });
    },
    onEnd: (s) => {
      setDrag(null);
      if (s.moved) drop(s.what, target(s.what));
      else if (typeof s.what === 'number') take(menu[s.what]);
      else choose({ on: 'fact', h: s.what });
    },
    onCancel: () => setDrag(null),
  });
  const preview: AnyMove | null = drag ? landing(drag.what, drag.over) : null;

  const call = (whole: boolean) => {
    if (!at) return;
    const known = plan.get(at.id);
    if (known && (classical || !usesClassical(known))) {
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
    else if (r?.status === 'unprovable' && classical) setTalk(<>There is no proof. The prover tried every way.</>);
    else if (r?.status === 'unprovable') setTalk(<>There is no proof without the rule of contradiction. The prover tried every way.{letters(h.goal, ...h.ctx.map(([, f]) => f)).length <= 12 ? ' The goal does follow in classical logic, so switch that rule on, or prove something weaker.' : ''}</>);
    else setTalk(<>The prover gave up after looking at {r ? r.looked.toLocaleString('en-US') : 'some'} goals. That says nothing about whether a proof exists.</>);
    // Runs once for each answer. Anything the reader does meanwhile clears `waiting`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer, waiting]);

  const parsed = ask ? (ask.needs === 'term' ? parse(`P(${typed})`, 'first-order') : readClaim(typed)) : null;
  const said = parsed?.ok && at ? tied(parsed.formula, at) : undefined;
  const term: Term | undefined = ask?.needs === 'term' && said?.k === 'atom' && said.args.length === 1 ? said.args[0] : undefined;
  const claim = ask?.needs === 'claim' ? said : undefined;
  const means = Object.values(THEOREMS).find((t) => t.facts === facts && t.goal === goalText)?.means;
  const hint: Nudge | null = helped && at && !waiting && !ask ? nudge(tree, at, classical) : null;
  /** A rule already used that has since been switched off. */
  const stray = !classical && usesClassical(tree);
  const lit = (h: string) => !!hint && (('h' in hint && hint.h === h) || (hint.do === 'fact to fact' && hint.onto === h));
  const advice = !hint ? null
    : hint.do === 'ask' ? <>nothing stands out here. Take a step back, or press “Give me one step”.</>
    : hint.do === 'fact to goal' ? <>Drag {hint.h} onto the goal.</>
    : hint.do === 'fact to fact' ? <>Drag {hint.h} onto {hint.onto}, and see what they give together.</>
    : hint.do === 'open fact' ? <>{hint.h} has something inside. Drag it onto the goal to open it.</>
    : about === 'goal' ? <>Press “{hint.label}”{menu.some((m) => m.label === hint.label && asks(m)) ? '' : ', or drag it onto the goal'}.</>
    : <>Press the goal, then “{hint.label}”.</>;

  return (
    <DemoFrame>
      <Board>
        {at ? (
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-3">
              <div>
                <Caption>What you know. Drag a fact onto the goal, or onto another fact. Or press it to see what it can do.</Caption>
                <div className="mt-2 flex flex-col items-start gap-2">
                  {at.ctx.map(([h, f]) => {
                    const mine = drag?.what === h;
                    const words = means && inWords(f, means);
                    return (
                      <div key={h} data-drop={h} role="button" tabIndex={0} aria-pressed={about === h} aria-label={`Fact ${h}: ${show(f)}${lit(h) ? ', suggested' : ''}`} {...dragging} onClick={(e) => e.detail === 0 && choose({ on: 'fact', h })} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose({ on: 'fact', h }); } }}
                        className="flex min-h-11 min-w-32 max-w-full cursor-grab select-none items-center gap-2 rounded-lg px-3 py-2 focus-visible:outline-2 focus-visible:outline-yellow-300 active:cursor-grabbing"
                        style={{ touchAction: 'pinch-zoom', background: mine ? '#1e3a5f' : '#16243b', border: `2px ${lit(h) && !drag ? 'dashed' : 'solid'} ${drag?.over === h || (lit(h) && !drag) ? INK.picked : about === h ? INK.blue : 'rgba(148,163,184,0.35)'}`, transform: mine ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined, position: 'relative', zIndex: mine ? 20 : undefined, boxShadow: mine ? '0 10px 30px rgba(0,0,0,0.6)' : undefined }}>
                        <span aria-hidden="true" style={{ color: INK.slate }}>⠿</span>
                        <span className="font-mono text-[11px]" style={{ color: INK.dim }}>{h}</span>
                        <span className="min-w-0"><FormulaText f={f} className="text-base" />{words && <span className="block text-xs" style={{ color: INK.dim }}>{words}</span>}</span>
                      </div>
                    );
                  })}
                  {!at.ctx.length && <p className="rounded-lg px-3 py-2 text-sm" style={{ border: `1px dashed ${INK.faint}`, color: INK.dim }}>Nothing yet. Start from the goal.</p>}
                </div>
              </div>
              <div data-drop="goal" role="button" tabIndex={0} aria-pressed={about === 'goal'} aria-label={`Goal: ${show(at.goal)}`} onClick={() => choose({ on: 'goal' })} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose({ on: 'goal' }); } }} className="cursor-pointer rounded-lg p-3 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: drag?.over === 'goal' ? 'rgba(253,224,71,0.22)' : 'rgba(253,224,71,0.08)', border: `2px solid ${drag?.over === 'goal' || about === 'goal' ? INK.picked : 'rgba(253,224,71,0.35)'}` }}>
                <Caption>To prove{open.length > 1 ? `, gap ${open.indexOf(at) + 1} of ${open.length}` : ''}</Caption>
                <FormulaText f={at.goal} className="text-xl" />
                {means && inWords(at.goal, means) && <p className="text-xs" style={{ color: INK.dim }}>{inWords(at.goal, means)}</p>}
              </div>
              <p className="min-h-10 text-sm" aria-live="polite" style={{ color: INK.picked }}>
                {drag ? (preview ? `Let go: ${preview.label}` : drag.over ? 'Nothing happens there.' : 'Carry it to the goal or to a fact.') : advice && <><strong>Try this:</strong> {advice}</>}
              </p>
            </div>
            <div className="space-y-3">
              <Caption>{about === 'goal' ? 'Rules for the goal. Press one, or drag it onto the goal.' : `What you can do with ${about}. Press a move, or drag it onto ${about}.`}</Caption>
              <div className="flex flex-col items-start gap-1.5">
                {menu.map((m, i) => {
                  const mine = drag?.what === i;
                  const tip = hint?.do === 'rule' && about === 'goal' && m.label === hint.label && !drag;
                  return (
                    <button key={i} type="button" data-rule={i} {...dragging} onClick={(e) => e.detail === 0 && take(m)} className="flex min-h-10 max-w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ touchAction: 'pan-y pinch-zoom', border: `1.5px ${tip ? 'dashed' : 'solid'} ${tip ? INK.picked : 'rgba(255,255,255,0.22)'}`, background: mine ? '#3b2a52' : ask === m ? 'rgba(253,224,71,0.15)' : undefined, transform: mine ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined, position: 'relative', zIndex: mine ? 20 : undefined }}>
                      <span aria-hidden="true" className="-my-1.5 py-1.5 pr-1" style={{ touchAction: 'pinch-zoom', color: INK.slate }}>⠿</span>
                      <span className="min-w-0">{m.label}{asks(m) ? ' …' : ''}</span>
                    </button>
                  );
                })}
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
            <Caption>Every gap is filled. The kernel accepts the tree. A second checker, which shares no rules with the first, has gone through these {plural(written.length, 'line')}.</Caption>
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
          <ToggleButton pressed={helped} onPressedChange={() => setHelped(!helped)}>Suggest what to try</ToggleButton>
        </div>
        <DemoCallout tone={done && verdict?.ok && !fault ? 'emerald' : talk || stray ? 'rose' : undefined}>
          {waiting ? <>The prover is looking …</> : stray ? <>An earlier step used the rule of contradiction, which is now switched off. Take that step back, or switch the rule on again.</> : talk ?? (done && verdict?.ok ? (
            fault ? <>The two checkers disagree at line {fault.line + 1}: {fault.why}. That would be a fault in this page.</> : <>Proved, in {plural(past.length - 1, 'move')}. The same steps would prove it whatever the letters stand for. {usesClassical(tree) ? 'It uses the rule of contradiction, so it is a classical proof.' : 'It never uses the rule of contradiction, so it also counts for those who reject that rule.'}</>
          ) : past.length > 1 ? <>{past[past.length - 1].said}. {plural(open.length, 'gap is', 'gaps are')} left.</> : means ? <>The facts are in blue and the goal is in yellow. Get to the goal using nothing but the facts. You cannot break anything: “Take back” undoes every move.</> : <>Read the goal and ask what its main sign needs: an arrow asks you to suppose, an “and” to prove two things, a “there is” to give an example.</>)}
        </DemoCallout>
        <Presets items={Object.keys(THEOREMS).map((k) => [k] as const)} onPick={(k) => retype(THEOREMS[k].facts, THEOREMS[k].goal)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Facts you may use, separated by commas" value={facts} onChange={(x) => retype(x, goalText)} maxLength={160} error={read.factError} />
          <TextField label="What to prove (type -> for →, & for ∧, forall for ∀)" value={goalText} onChange={(x) => retype(facts, x)} maxLength={160} error={read.goalError} />
        </div>
        <OptionGroup aria-label="Kind of logic" value={classical ? 'yes' : 'no'} onValueChange={(x) => setClassical(x === 'yes')} options={[{ value: 'yes', label: 'Classical: contradiction allowed' }, { value: 'no', label: 'Constructive: not allowed' }]} />
        {(read.factError || read.goalError) && <DemoNote>The board still shows the last statement that could be read: <span className="font-mono">{task.ctx.map(([, f]) => show(f)).join(', ')} ⊢ {show(task.goal)}</span></DemoNote>}
        <DemoNote>Suggestions follow the shape of the goal and may lead into a dead end. “Give me one step” asks the prover, which looks for a whole proof first. Neither is trusted: a proof counts when the kernel, one function of about 90 lines, accepts it. In a claim with quantifiers, small letters r to z are variables, and capital letters are predicates such as P(x).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
