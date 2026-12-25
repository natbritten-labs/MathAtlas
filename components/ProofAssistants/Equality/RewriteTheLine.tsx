'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { print } from '@/lib/proof-assistants/print';
import { LAWS, PUZZLES, board, certify, distances, places, rewriteAt } from '@/lib/proof-assistants/rewriting';
import type { Term } from '@/lib/proof-assistants/term';
import { Board, Box, Caption, Code, Tile, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Step {
  to: Term;
  proof: Term;
  law: string;
}
export function RewriteTheLine() {
  const [id, setId] = useState('three');
  const [steps, setSteps] = useState<Step[]>([]);
  const [at, setAt] = useState(0);
  const puzzle = PUZZLES.find((p) => p.id === id)!;
  const b = useMemo(() => board(puzzle), [puzzle]);
  const laws = useMemo(() => LAWS.filter((l) => puzzle.laws.includes(l.id)), [puzzle]);
  const far = useMemo(() => distances(b, laws), [b, laws]);
  const now = steps.at(-1)?.to ?? b.from;
  const spots = places(now);
  const spot = spots[Math.min(at, spots.length - 1)];
  const left = far.get(print(now));
  const done = print(now) === print(b.to);
  const checked = useMemo(() => done && certify(b, steps), [done, b, steps]);
  // Show the chosen part inside the whole.
  const marked = print(spot.wrap({ k: 'const', name: '\u25a1' }));
  const [before, after = ''] = marked.split('\u25a1');
  const inner = print(spot.term);
  const bare = `${before}${inner}${after}` === print(now);
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.goal} title="Turn the first line into"><Code text={print(b.to)} /></Box>
        <ol className="max-h-60 space-y-1 overflow-y-auto font-mono text-[13px]" tabIndex={0} aria-label="Steps so far">
          <li>{print(b.from)}</li>
          {steps.map((s, i) => <li key={i}><span style={{ color: INK.dim }}>= </span>{print(s.to)} <span className="text-xs" style={{ color: INK.dim }}>by {s.law}</span></li>)}
        </ol>
        {!done && (
          <Box tone={INK.picked} title="You are working on the yellow part">
            <p className="font-mono text-base">{before}{!bare && '('}<mark className="rounded px-0.5" style={{ background: 'rgba(254, 240, 138, 0.25)', color: INK.picked }}>{inner}</mark>{!bare && ')'}{after}</p>
            <div role="group" aria-label="Part to change" className="mt-2 flex flex-wrap gap-1.5">
              {spots.map((s, i) => <Tile key={i} pressed={s === spot} tone={INK.picked} label={`Work on ${print(s.term)}`} onClick={() => setAt(i)}>{print(s.term)}</Tile>)}
            </div>
          </Box>
        )}
        {done && <Box tone={checked ? INK.good : INK.bad} title={checked ? '✓ The kernel accepts the whole chain' : '✕ Refused'}><Caption>{plural(steps.length, 'step')}, joined into one proof of {print(b.from)} = {print(b.to)}.</Caption></Box>}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Puzzle" options={PUZZLES.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={(v) => { setId(v); setSteps([]); setAt(0); }} />
        <div role="group" aria-label="Laws" className="flex flex-wrap gap-2">
          {laws.map((l) => {
            const r = done ? null : rewriteAt(spot, l);
            return <ActionButton key={l.id} primary disabled={!r || steps.length >= 40} onClick={() => { setSteps([...steps, { ...r!, law: l.label }]); setAt(0); }}>{l.label}</ActionButton>;
          })}
          <ActionButton disabled={!steps.length} onClick={() => { setSteps(steps.slice(0, -1)); setAt(0); }}>Undo</ActionButton>
          <ActionButton disabled={!steps.length} onClick={() => { setSteps([]); setAt(0); }}>Start again</ActionButton>
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          {done ? 'Done. Each step was a small theorem used in one place, and equality let you replace one side by the other.' : left === undefined ? 'With these laws the goal cannot be reached from here. Undo a step.' : `The goal is ${plural(left, 'step')} away by the shortest route. Choose a part, then a law that fits it.`}
        </DemoCallout>
        <DemoNote>On paper you would write one line and say “rearranging”. A proof assistant needs to know which law, and where. Its automation finds chains like this for you.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
