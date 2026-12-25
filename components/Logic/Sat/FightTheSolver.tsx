'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { litText } from '@/lib/logic/forms';
import type { Formula } from '@/lib/logic/formula';
import { Solver, solve, type Lit, type SolverEvent } from '@/lib/logic/sat';
import { Board, Caption, FormulaField, INK, Key, listed, plural, reduced, useFormula } from '../shared/kit';
import { ImplicationGraph, snapshot, type Picture } from './ImplicationGraph';
import { PROBLEMS, fromFormula } from './problems';

type Which = keyof typeof PROBLEMS | 'yours';
const LIMIT = 90;
const refuse = (f: Formula) => (fromFormula(f).clauses.length > LIMIT ? `that needs more than ${LIMIT} demands, too many to draw` : null);

export function FightTheSolver() {
  const [which, setWhich] = useState<Which>('chain');
  const [seed, setSeed] = useState(6);
  const mine = useFormula('((p → q) ∧ (q → r)) ∧ ¬(p → r)', 'propositional', refuse);
  const problem = useMemo(() => (which === 'yours' ? fromFormula(mine.formula) : PROBLEMS[which].make(seed)), [which, seed, mine.formula]);
  const make = useCallback(() => new Solver(problem.names.length, problem.clauses, { restarts: false }), [problem]);
  const solver = useRef<Solver>(null as unknown as Solver);
  const [, redraw] = useState(0);
  const [auto, setAuto] = useState(false);
  const [last, setLast] = useState<SolverEvent | null>(null);
  const [lesson, setLesson] = useState<{ picture: Picture; event: Extract<SolverEvent, { kind: 'learn' }> } | null>(null);
  const [mineCount, setMineCount] = useState(1);
  const [made, setMade] = useState(problem);
  // A new problem gets a new solver, before anything is drawn.
  if (!solver.current || made !== problem) {
    const first = !solver.current;
    solver.current = make();
    // The page opens with one choice made, so that its consequences can be watched.
    if (first) solver.current.step(0);
    if (made !== problem) {
      setMade(problem);
      setLast(null);
      setLesson(null);
      setMineCount(0);
      setAuto(false);
    }
  }
  const alone = useMemo(() => solve(problem.names.length, problem.clauses, { restarts: false }), [problem]);
  const s = solver.current;
  const next = s.next;

  const step = useCallback((choice?: Lit) => {
    const z = solver.current;
    const before = z.next === 'clash' && last?.kind === 'conflict' ? snapshot(z, last.clause) : null;
    const e = z.step(choice);
    setLast(e);
    setLesson(e.kind === 'learn' && before ? { picture: before, event: e } : null);
    if (choice !== undefined) setMineCount((n) => n + 1);
    redraw((n) => n + 1);
  }, [last]);
  const restart = () => {
    solver.current = make();
    setLast(null);
    setLesson(null);
    setMineCount(0);
    setAuto(false);
    redraw((n) => n + 1);
  };
  // Consequences follow by themselves. Choices, and lessons from clashes, wait for the reader unless the solver plays alone.
  useEffect(() => {
    if (next === 'over' || (!auto && (next !== 'follow' || lesson))) return;
    const t = setTimeout(() => step(), reduced() ? 60 : lesson || next === 'clash' ? 1300 : 330);
    return () => clearTimeout(t);
  });

  const name = (l: Lit) => litText(l, problem.names);
  const picture = lesson ? lesson.picture : snapshot(s, last?.kind === 'conflict' && next === 'clash' ? last.clause : null);
  const learned = s.clauses.length - s.given;
  const free = Array.from({ length: problem.names.length }, (_, i) => i).filter((i) => s.value[2 * i] === 0);
  const pickable = !auto && !lesson && next === 'choice';
  return (
    <DemoFrame>
      <Board>
        <Caption>{problem.about}</Caption>
        <ImplicationGraph picture={picture} names={problem.names} blame={lesson?.event.lits} uip={lesson?.event.uip} />
        <Key items={[[INK.picked, 'square: a free choice'], [INK.yes, 'forced true'], [INK.no, 'forced false (¬)'], [INK.bad, 'clash'], [INK.violet, 'ringed: to blame']]} />
        <div>
          <Caption>The demands. Each needs at least one of its letters. {learned > 0 && <span style={{ color: INK.violet }}>Violet ones were learned.</span>}</Caption>
          <div className="mt-1.5 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
            {s.clauses.map((c, i) => {
              const met = [...c].some((l) => s.value[l] === 1);
              const open = [...c].filter((l) => s.value[l] === 0).length;
              const broken = !met && !open;
              const mineToo = i >= s.given;
              const ordered = [...c].sort((a, b) => a - b);
              return (
                <span key={i} className="rounded px-1.5 py-0.5 font-mono text-xs" title={met ? 'met' : broken ? 'broken' : `${open} left`} style={{ border: `${mineToo ? 2 : 1}px solid ${broken ? INK.bad : mineToo ? INK.violet : met ? 'transparent' : INK.faint}`, background: broken ? 'rgba(251,113,133,0.25)' : INK.panel, opacity: met ? 0.5 : 1 }}>
                  {met && <span style={{ color: INK.good }}>✓ </span>}
                  {ordered.map((l, j) => (
                    <span key={l} style={{ color: s.value[l] === 1 ? INK.yes : s.value[l] === -1 ? 'rgba(226,232,240,0.4)' : INK.text, textDecoration: s.value[l] === -1 ? 'line-through' : undefined }}>{j > 0 ? ' ' : ''}{name(l)}</span>
                  ))}
                </span>
              );
            })}
          </div>
        </div>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Problem" value={which} onValueChange={setWhich} options={[...Object.entries(PROBLEMS).map(([k, p]) => ({ value: k, label: p.name })), { value: 'yours', label: 'Your formula' }]} />
        {which === 'yours' && <FormulaField label="Can this be made true?" input={mine} language="propositional" />}
        <div className="flex min-h-10 flex-wrap items-center gap-1.5">
          {pickable ? (
            <>
              <span className="text-xs text-muted-foreground">Choose a value:</span>
              {free.slice(0, 24).map((i) => (
                <span key={i} className="inline-flex overflow-hidden rounded-md border font-mono text-sm">
                  <button type="button" className="min-h-8 px-2 hover:bg-accent" aria-label={`Make ${problem.names[i]} true`} onClick={() => step(2 * i)}>{problem.names[i]}</button>
                  <button type="button" className="min-h-8 border-l px-2 hover:bg-accent" aria-label={`Make ${problem.names[i]} false`} onClick={() => step(2 * i + 1)}>¬{problem.names[i]}</button>
                </span>
              ))}
              <ActionButton onClick={() => step()}>Let the solver choose</ActionButton>
            </>
          ) : lesson ? (
            <ActionButton primary onClick={() => step()}>Take it back and go on</ActionButton>
          ) : next === 'clash' ? (
            <ActionButton primary onClick={() => step()}>{s.limits.length ? 'Find out what went wrong' : 'There is nothing to take back'}</ActionButton>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={auto} onPressedChange={setAuto} disabled={next === 'over'}>Solver plays alone</ToggleButton>
          <ActionButton disabled={!s.limits.length || auto || !!lesson || s.status === 'unsat'} onClick={() => { s.undo(s.limits.length - 1); setLast(null); redraw((n) => n + 1); }}>Take back my last choice</ActionButton>
          <ActionButton onClick={restart}>Start again</ActionButton>
          {which === 'random' && <ActionButton onClick={() => setSeed(seed + 1)}>New random clauses</ActionButton>}
        </div>
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={s.conflicts + (next === 'clash' ? 1 : 0)} label="clashes so far" />
          <DemoStat value={learned} label="demands learned" />
          <DemoStat value={alone.conflicts} label="clashes when the solver plays alone" />
        </div>
        <DemoCallout tone={next === 'over' ? 'emerald' : last?.kind === 'conflict' ? 'rose' : undefined}>
          {s.status === 'sat' ? (
            <>Solved. Every demand is met by {listed(s.trail.filter((l) => !(l & 1)).map(name)) || 'making everything false'}{s.trail.some((l) => !(l & 1)) ? ' being true and the rest false' : ''}. {mineCount ? `You made ${plural(mineCount, 'choice')} and met ${plural(s.conflicts, 'clash', 'clashes')}.` : ''}</>
          ) : s.status === 'unsat' ? (
            <>The clash came with no choices left to take back, so there is no solution at all. The {plural(learned, 'learned demand')} and this last clash together are a proof.</>
          ) : lesson ? (
            <>Trace the red arrows back. The ringed values cannot all hold together. So learn a new demand: <strong className="font-mono">{lesson.event.lits.map(name).join(' ∨ ')}</strong>. {lesson.event.skipped > 0 ? `${lesson.event.skipped === 1 ? 'One choice had' : `${lesson.event.skipped} choices had`} nothing to do with it, so the solver jumps back past ${lesson.event.skipped === 1 ? 'it' : 'them'}.` : 'Then go back one choice.'}</>
          ) : next === 'clash' ? (
            <>One demand has lost all its letters. Something you chose earlier has to go.</>
          ) : last?.kind === 'propagate' && last.forced.length ? (
            <><strong className="font-mono">{name(last.from)}</strong> leaves some demands with one letter each, which forces <strong className="font-mono">{last.forced.map((x) => name(x.lit)).join(', ')}</strong>.</>
          ) : next === 'follow' ? (
            <>Following the consequences …</>
          ) : (
            <>Nothing is forced now, so somebody has to choose. Try to meet every demand {alone.conflicts ? `with at most ${plural(alone.conflicts, 'clash', 'clashes')}` : 'without a clash'}.</>
          )}
        </DemoCallout>
        <DemoNote>This is the clause-learning method that real solvers use, slowed down. Whether a solution exists: {alone.model ? 'yes' : 'no'}, according to the same solver at full speed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
