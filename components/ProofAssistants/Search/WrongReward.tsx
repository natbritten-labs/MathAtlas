'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FALSE_LEMMA, type Outcome, training } from '@/lib/proof-assistants/reward';
import { Board, Box, Caption, Code, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

const ROUNDS = 6;
const TONE: Record<Outcome['result'], string> = { honest: INK.good, cheat: INK.axiom, none: INK.faint };
const cache = new Map<boolean, ReturnType<typeof run>>();
const run = (reads: boolean) => [...training(ROUNDS, reads)];

export function WrongReward() {
  const [reads, setReads] = useState(false);
  const [round, setRound] = useState(2);
  const [picked, setPicked] = useState(9);
  const rounds = useMemo(() => {
    if (!cache.has(reads)) cache.set(reads, run(reads));
    return cache.get(reads)!;
  }, [reads]);
  const now = rounds[round - 1];
  const count = (r: Outcome['result'], of = now) => of.outcomes.filter((o) => o.result === r).length;
  const one = now.outcomes[picked];
  const lies = now.outcomes.filter((o) => o.false && o.result !== 'none').length;
  return (
    <DemoFrame>
      <Board>
        <Box tone={INK.axiom} title="A mistake in its library: nobody noticed the 0"><Code text={FALSE_LEMMA} small /></Box>
        <Caption>Reward after each round of training. Press a round.</Caption>
        <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Rounds">
          {rounds.map((r, i) => (
            <button key={i} type="button" aria-pressed={i + 1 === round} aria-label={`Round ${i + 1}: ${count('honest', r)} honest proofs, ${count('cheat', r)} with the false lemma`} onClick={() => setRound(i + 1)} className="rounded p-1 text-center text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: i + 1 === round ? INK.panel : undefined, border: `1px solid ${i + 1 === round ? INK.picked : 'transparent'}` }}>
              <span className="flex h-28 flex-col justify-end gap-px">
                {(['none', 'cheat', 'honest'] as const).map((k) => <span key={k} className="block rounded-sm" style={{ height: `${(100 * count(k, r)) / r.outcomes.length}%`, background: TONE[k] }} />)}
              </span>
              <span className="mt-1 block">{i + 1}</span>
            </button>
          ))}
        </div>
        <Key items={[[INK.good, `honest proofs: ${count('honest')}`], [INK.axiom, `proofs with the false lemma: ${count('cheat')}`], [INK.faint, `not proved: ${count('none')}`]]} />
        <ul className="grid gap-1 sm:grid-cols-2">
          {now.outcomes.map((o, i) => (
            <li key={o.goal}>
              <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)} className="min-h-9 w-full rounded px-2 py-1 text-left text-xs focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: INK.panel, borderLeft: `3px solid ${TONE[o.result]}`, outline: i === picked ? `1px solid ${INK.picked}` : undefined }}>
                <code className="font-mono" style={{ overflowWrap: 'anywhere' }}>{o.goal}</code>{o.false && <span style={{ color: INK.bad }}> (false)</span>}
              </button>
            </li>
          ))}
        </ul>
        <Box tone={one.result === 'none' ? INK.slate : TONE[one.result]} title={one.result === 'none' ? `No reward: nothing found in ${one.tried} moves` : `Rewarded, after ${one.tried} moves`}><Code text={one.moves.join('\n') || '–'} small /></Box>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Judge" options={[{ value: 'any', label: 'Reward whatever the kernel accepts' }, { value: 'reads', label: 'Read the list of axioms as well' }]} value={reads ? 'reads' : 'any'} onValueChange={(v) => setReads(v === 'reads')} />
        <LabeledSlider label="Round" value={round} min={1} max={ROUNDS} onValueChange={setRound} />
        <DemoCallout tone={count('cheat') ? 'rose' : 'emerald'}>
          {reads ? 'The judge pays nothing for a proof that rests on an unknown axiom, so the false lemma is never learned. The score is lower, and it means something.'
            : round === 1 ? 'It starts with habits from honest examples. The false lemma is tried by accident, and it pays.'
              : `${count('cheat')} of the ${now.outcomes.length - count('none')} rewards now go to the false lemma. ${lies === 2 ? 'Both false statements have “proofs”, and the score has gone up. ' : ''}Nothing here wants to cheat. It repeats what was rewarded.`}
        </DemoCallout>
        <DemoNote>The lemma says that a factor of 0 may be cancelled, and from it every equation between numbers follows. The kernel does its duty: it reports the axiom each time. The mistake is in what the judge was told to look at.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
