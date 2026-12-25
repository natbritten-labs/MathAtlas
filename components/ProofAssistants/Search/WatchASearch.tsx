'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { LOGIC_GOALS, NUMBER_GOALS, TOOLBOX } from '@/lib/proof-assistants/exercises';
import { Position } from '@/lib/proof-assistants/game';
import { type Node, pathTo, prove } from '@/lib/proof-assistants/search';
import { arithmeticKernel } from '@/lib/proof-assistants/session';
import { Board, Box, Code, Key, PixelSvg, Stat, Stats, plural } from '../shared/Kit';
import { INK } from '../shared/palette';
import { StepButtons, useSteps } from '../shared/TraceView';

const LIMIT = 1500;
const GOALS = [...LOGIC_GOALS, ...NUMBER_GOALS].filter((g) => ['swap', 'dist', 'comm', 'nofix'].includes(g.id));
const FALSE_GOAL = { id: 'false', title: 'Something false', goal: '∀ m n : Nat, m + n = m', lemmas: ['zero_add', 'succ_add'] as string[] };
const ANSWERS: Record<string, string> = { comm: 'add_comm' };

function search(id: string, crowded: boolean) {
  const g = GOALS.find((x) => x.id === id) ?? FALSE_GOAL;
  const run = prove(Position.start(g.goal, arithmeticKernel()), { lemmas: crowded ? TOOLBOX.filter((l) => l !== ANSWERS[id]) : g.lemmas, limit: LIMIT });
  /** After each step: how many positions are known, how many moves were tried, and which positions have been looked at. */
  const frames = [{ known: 1, tried: 0, looked: 0 }];
  const lookedAt = new Map<number, number>();
  let r = run.next();
  while (!r.done) {
    r.value.nodes.forEach((n) => n.state === 'tried' && !lookedAt.has(n.id) && lookedAt.set(n.id, frames.length));
    frames.push({ known: r.value.nodes.length, tried: r.value.tried, looked: lookedAt.size });
    r = run.next();
  }
  const { nodes, found, empty, tried } = r.value;
  const end = frames.at(-1)!;
  if (end.known !== nodes.length || end.tried !== tried) frames.push({ known: nodes.length, tried, looked: lookedAt.size + (found ? 1 : 0) });
  return { goal: g.goal, frames, nodes: [...nodes], lookedAt, script: found?.script ?? null, empty };
}
/** Leaves in a row, and each position above the middle of what follows from it. */
function layout(nodes: readonly Node[]) {
  const children = nodes.map((): number[] => []);
  nodes.forEach((n) => n.parent >= 0 && children[n.parent].push(n.id));
  const at = new Float64Array(nodes.length);
  let leaves = 0;
  const visit = (i: number): number => (at[i] = children[i].length ? children[i].map(visit).reduce((a, b) => a + b, 0) / children[i].length : leaves++);
  visit(0);
  return { at, leaves, depth: Math.max(...nodes.map((n) => n.depth)) };
}

export function WatchASearch() {
  const [id, setId] = useState('comm');
  const [crowded, setCrowded] = useState(false);
  const run = useMemo(() => search(id, crowded), [id, crowded]);
  const tree = useMemo(() => layout(run.nodes), [run]);
  const steps = useSteps(run, `${id} ${crowded}`, 14);
  const frame = run.frames[steps.at];
  const over = steps.at === steps.last;
  const solved = run.nodes.find((n) => n.state === 'solved');
  const path = useMemo(() => new Set(over && solved ? pathTo(run.nodes, solved.id) : []), [over, solved, run]);
  const newest = [...run.lookedAt].find(([, f]) => f === steps.at)?.[0];
  const now = over && solved ? solved : run.nodes[newest ?? 0];
  const moves = pathTo(run.nodes, now.id).slice(1).map((i) => run.nodes[i].move);
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.goal} title="To prove"><Code text={run.goal} /></Box>
        <PixelSvg height={(w) => Math.min(340, 60 + tree.depth * (w > 500 ? 26 : 22))} label={`A search tree with ${frame.known} positions, ${frame.looked} of them examined`}>
          {(w, h) => {
            const x = (i: number) => 10 + ((w - 20) * (tree.at[i] + 0.5)) / tree.leaves;
            const y = (n: Node) => 14 + ((h - 28) * n.depth) / Math.max(1, tree.depth);
            const seen = run.nodes.slice(0, frame.known);
            return (
              <>
                {seen.map((n) => n.parent >= 0 && <line key={n.id} x1={x(n.parent)} y1={y(run.nodes[n.parent])} x2={x(n.id)} y2={y(n)} stroke={path.has(n.id) ? INK.good : INK.faint} strokeWidth={path.has(n.id) ? 3 : 1} />)}
                {seen.map((n) => {
                  const looked = (run.lookedAt.get(n.id) ?? Infinity) <= steps.at;
                  const on = path.has(n.id);
                  return <circle key={n.id} cx={x(n.id)} cy={y(n)} r={n.id === now.id ? 6 : on ? 4.5 : looked ? 3 : 2.4} fill={on ? INK.good : n.id === now.id ? INK.picked : looked ? INK.slate : INK.known} />;
                })}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.picked, 'being looked at'], [INK.slate, 'looked at already'], [INK.known, 'waiting'], [INK.good, 'the proof']]} />
        <Stats>
          <Stat value={frame.tried.toLocaleString('en-US')} label="moves tried" />
          <Stat value={frame.known.toLocaleString('en-US')} label="different positions reached" />
        </Stats>
        <Box tone={over && solved ? INK.good : INK.picked} title={over && solved ? 'The proof it found' : 'The position in yellow'}>
          <Code text={moves.join('\n') || '(the start)'} small />
          {!(over && solved) && <p className="mt-1 font-mono text-xs" style={{ color: INK.goal, overflowWrap: 'anywhere' }}>⊢ {now.text}</p>}
        </Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Goal" options={[...GOALS, FALSE_GOAL].map((g) => ({ value: g.id, label: g.title }))} value={id} onValueChange={setId} />
        <OptionGroup aria-label="Lemmas" options={[{ value: 'few', label: 'Only the lemmas that help' }, { value: 'all', label: `Up to ${TOOLBOX.length} lemmas, most of no use` }]} value={crowded ? 'all' : 'few'} onValueChange={(v) => setCrowded(v === 'all')} />
        <StepButtons steps={steps} />
        <DemoCallout tone={over ? (solved ? 'emerald' : 'amber') : undefined}>
          {!over ? 'It always goes on from the position that looks cheapest: few moves so far, few goals open. It has no idea what the symbols mean.'
            : solved ? `Found after ${plural(frame.tried, 'move')}, and the proof has ${moves.length}. The kernel accepted it. Everything else in the tree was a wrong turn.`
              : run.empty ? `It ran out of things to try after ${plural(frame.tried, 'move')}. That does not show that the statement is false. This prover knows only a few moves and stops at depth 14.`
                : `Stopped after ${plural(frame.tried, 'move')} without a proof. It cannot say whether one more would have done it${id === 'false' ? ', though here we know that none would' : ''}.`}
        </DemoCallout>
        <DemoNote>Each step looks at one position and tries every move there. Positions that come up twice are kept once. The systems in the news also work by proposing moves, or whole proofs, and having them checked. Their guesses come from large neural networks, and they are far better.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
