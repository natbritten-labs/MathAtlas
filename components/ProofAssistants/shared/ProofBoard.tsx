'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import type { Exercise } from '@/lib/proof-assistants/exercises';
import { Position, playable } from '@/lib/proof-assistants/game';
import { print } from '@/lib/proof-assistants/print';
import { arithmeticKernel, messageOf } from '@/lib/proof-assistants/session';
import { Board, Box, Code, GoalView, TextField, Tile, plural, sentence } from './Kit';
import { INK } from './palette';

const MEANS: readonly [start: string, meaning: string][] = [
  ['intro', 'suppose the “if” part, or take any member'],
  ['constructor', 'prove each part'],
  ['left', 'prove the first of the two'],
  ['right', 'prove the second of the two'],
  ['assumption', 'it is among the things you know'],
  ['cases', 'take a fact apart'],
  ['induction', 'zero first, then from each number to the next'],
  ['apply', 'work backwards through this fact'],
  ['rw', 'replace one side of an equation by the other'],
  ['rfl', 'both sides compute to the same thing'],
  ['compute', 'work out what can be worked out'],
  ['exists', 'name the thing that is claimed to exist'],
];
const meaning = (move: string) => MEANS.find(([s]) => move.startsWith(s))?.[1] ?? '';

/** Prove a statement by moves. Nothing is scored: the board only says what is left. */
export function ProofBoard({ goals, opening, custom, note }: { goals: readonly Exercise[]; opening: { id: string; moves: number }; custom?: string; note: string }) {
  const [id, setId] = useState(opening.id);
  const [own, setOwn] = useState(custom ?? '');
  const [typed, setTyped] = useState('');
  const [said, setSaid] = useState<{ text: string; bad: boolean } | null>(null);
  const exercise = goals.find((g) => g.id === id);
  const first = (key: string): { start: Position | null; error?: string } => {
    try {
      return { start: Position.start(goals.find((g) => g.id === key)?.goal ?? own, arithmeticKernel()) };
    } catch (e) {
      return { start: null, error: messageOf(e) };
    }
  };
  const [path, setPath] = useState<Position[]>(() => {
    const out = [first(opening.id).start!];
    goals.find((g) => g.id === opening.id)!.solution.slice(0, opening.moves).forEach((m) => out.push(out.at(-1)!.playAll([m])));
    return out;
  });
  const now = path.at(-1);
  const lemmas = exercise ? exercise.lemmas ?? [] : ['zero_add', 'succ_add', 'add_comm', 'add_assoc', 'mul_add', 'succ_injective', 'zero_ne_succ'];
  const moves = useMemo(() => (now ? playable(now, lemmas) : []), [now]); // eslint-disable-line react-hooks/exhaustive-deps -- the lemmas change only with the goal
  const open = useMemo(() => now?.open() ?? [], [now]);
  const verdict = useMemo(() => (now?.done ? now.submit() : null), [now]);
  const term = useMemo(() => (now ? print(now.term()) : ''), [now]);
  const begin = (key: string) => {
    const r = first(key);
    setPath(r.start ? [r.start] : []);
    setSaid(r.error ? { text: r.error, bad: true } : null);
  };
  const play = (move: string) => {
    if (!now || !move.trim()) return;
    if (path.length > 60) {
      setSaid({ text: 'that is a lot of moves. Undo some, or start again', bad: true });
      return;
    }
    const r = now.play(move);
    if (r.ok) {
      setPath([...path, r.position]);
      setTyped('');
      setSaid(null);
    } else setSaid({ text: r.message, bad: true });
  };
  return (
    <DemoFrame>
      <Board>
        {now && <Box tone={INK.type} title="Statement"><Code text={print(now.statement)} /></Box>}
        {open.slice(0, 3).map((g, i) => (i === 0 ? <GoalView key={i} goal={g} title={open.length > 1 ? `Goal 1 of ${open.length}, the one you are working on` : 'The goal'} /> : (
          <p key={i} className="px-3 font-mono text-xs" style={{ color: INK.dim, overflowWrap: 'anywhere' }}>then ⊢ {g.text}</p>
        )))}
        {open.length > 3 && <p className="px-3 text-xs" style={{ color: INK.dim }}>and {plural(open.length - 3, 'more goal')}</p>}
        {verdict && <Box tone={!verdict.ok ? INK.bad : verdict.assumes.length ? INK.axiom : INK.good} title={verdict.ok ? (verdict.assumes.length ? `! No goals left, but the proof rests on ${verdict.assumes.join(', ')}` : '✓ No goals left, and the kernel accepts the proof') : `✕ The kernel refuses it: ${verdict.message}`}><p className="text-xs" style={{ color: INK.dim }}>{plural(now!.script.length, 'move')}.</p></Box>}
        {!!moves.length && (
          <div role="group" aria-label="Moves" className="flex flex-wrap gap-2">
            {moves.map(({ move }) => <Tile key={move} tone={INK.known} label={`${move}: ${meaning(move)}`} onClick={() => play(move)}>{move}<span className="block font-sans text-[11px] opacity-70">{meaning(move)}</span></Tile>)}
          </div>
        )}
        {now && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Box title="Your moves"><Code text={now.script.join('\n') || 'none yet'} small /></Box>
            <Box title="The proof they have written"><div className="max-h-48 overflow-y-auto" tabIndex={0} role="region" aria-label="Proof term"><Code text={term.length > 1400 ? `${term.slice(0, 1400)}…` : term} small /></div></Box>
          </div>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Statement to prove" options={[...goals.map((g) => ({ value: g.id, label: g.title })), ...(custom ? [{ value: 'own', label: 'Your own' }] : [])]} value={id} onValueChange={(v) => { setId(v); begin(v); }} />
        {id === 'own' && (
          <div className="flex flex-wrap items-end gap-2">
            <TextField className="min-w-0 flex-1 basis-56" label="A statement to prove" value={own} onChange={setOwn} maxLength={160} />
            <ActionButton primary onClick={() => begin('own')}>Use it</ActionButton>
          </div>
        )}
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); play(typed); }}>
          <TextField className="min-w-0 flex-1 basis-56" label="Or type a move, such as: exact h" value={typed} onChange={setTyped} maxLength={120} />
          <ActionButton primary disabled={!now || now.done} onClick={() => play(typed)}>Play</ActionButton>
        </form>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={path.length < 2} onClick={() => { setPath(path.slice(0, -1)); setSaid(null); }}>Undo</ActionButton>
          <ActionButton onClick={() => begin(id)}>Start again</ActionButton>
          {exercise && <ActionButton onClick={() => setSaid({ text: exercise.hint, bad: false })}>Hint</ActionButton>}
        </div>
        <DemoCallout tone={said?.bad ? 'rose' : verdict?.ok ? (verdict.assumes.length ? 'amber' : 'emerald') : undefined}>
          {said ? sentence(said.text)
            : !now ? 'There is no goal yet.'
              : verdict?.ok && verdict.assumes.length ? 'Nothing is left to do, but the statement has not been proved: sorry stands where a step is missing. The kernel lets it pass and keeps a note of it.'
              : verdict?.ok ? 'Proved. The moves are scaffolding and can be thrown away. What the kernel has checked is the proof on the board.'
                : `${plural(open.length, 'goal')} left. A box with a number in the proof marks each part that is missing.`}
        </DemoCallout>
        <DemoNote>{note}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
