'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { CHAIN, CHAIN_FACTS, CHAIN_RULES, derive } from '@/lib/fermat/chain';
import { Board, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const COLOUR = { assumption: INK.data, input: INK.quoted, step: INK.z, goal: INK.fails } as const;
const LABEL: Record<string, string> = { solution: 'The solution', frey: 'Frey’s curve', mazur: 'Irreducibility', wiles: 'Modularity', ribet: 'Level lowering', empty: 'Level 2 is empty' };
const EFFECT: Record<string, string> = {
  solution: 'Without the supposed solution there is no curve to talk about, and the theorems contradict nothing. That is how it should be: the contradiction belongs to the solution alone.',
  frey: 'Without Frey’s curve the solution has no link to elliptic curves, and modularity has nothing to act on.',
  mazur: 'Ribet’s theorem cannot be applied to a representation that might be reducible, so the form stays at its high level, where there are plenty of forms.',
  wiles: 'This was the position from 1986 to 1994. Everything else was in place, and the Frey curve might simply have been a curve with no modular form.',
  ribet: 'This was the position in 1985. The Frey curve would be modular, at a level that contains every prime of abc, and nobody could say what was wrong with that.',
  empty: 'A form of level 2 is reached, and there is no longer anything impossible about it.',
};

/** The whole argument. Remove a link and see which conclusions fall. */
export function ChainBreaker() {
  const [removed, setRemoved] = useState<readonly string[]>([]);
  const { known } = useMemo(() => derive(CHAIN_FACTS, CHAIN_RULES, new Set(removed)), [removed]);
  const proved = known.has('contradiction');
  const fallen = CHAIN.filter((l) => (l.kind === 'step' || l.kind === 'goal') && !known.has(l.id));

  return (
    <DemoFrame>
      <Board>
        <ol className="grid gap-2 sm:grid-cols-2">
          {CHAIN.map((l) => {
            const on = known.has(l.id);
            return (
              <li key={l.id} className={`rounded-lg border-l-4 p-2.5 ${l.kind === 'goal' ? 'sm:col-span-2' : ''}`} style={{ borderColor: on ? COLOUR[l.kind] : INK.faint, background: INK.grid, opacity: on ? 1 : 0.5 }}>
                <p className="font-medium" style={{ color: on ? COLOUR[l.kind] : INK.dim, textDecoration: on ? undefined : 'line-through' }}>{l.title}</p>
                <p className="text-[11px]" style={{ color: INK.dim }}>{l.who}</p>
                <p className="mt-1 text-xs">{l.statement}</p>
              </li>
            );
          })}
        </ol>
        <Key items={[[INK.data, 'assumed'], [INK.quoted, 'theorem quoted'], [INK.z, 'follows'], [INK.fails, 'the end']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Links in place">
          {CHAIN_FACTS.map((f) => (
            <ToggleButton key={f} pressed={!removed.includes(f)} onPressedChange={(on) => setRemoved((r) => (on ? r.filter((x) => x !== f) : [...r, f]))}>
              {LABEL[f]}
            </ToggleButton>
          ))}
          {removed.length > 0 && <ActionButton onClick={() => setRemoved([])}>Restore all</ActionButton>}
        </div>
        <DemoCallout tone={proved ? 'emerald' : 'rose'}>
          {proved
            ? 'All six links are in place, and the supposed solution ends in a contradiction. Press a link to take it away.'
            : `${removed.length === 1 ? EFFECT[removed[0]] : `With ${removed.length} links gone the argument does not close.`} ${fallen.length} of the 4 conclusions fall${fallen.length === 1 ? 's' : ''}.`}
        </DemoCallout>
        <DemoNote>The demo tracks which statement needs which. The violet cards are theorems with long proofs of their own, quoted here. Exponents 3 and 4 have separate, older proofs.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
