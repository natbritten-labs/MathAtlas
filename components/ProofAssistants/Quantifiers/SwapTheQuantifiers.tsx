'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Board, Box, Key, Panels, Verdicts } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useCheck } from '../shared/useCheck';

const PEOPLE = ['Ada', 'Ben', 'Cleo', 'Dev', 'Eve'];
const SONGS = 5;
const START = { own: [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]], hit: [[0, 0, 1, 0, 0], [1, 0, 1, 0, 0], [0, 0, 1, 0, 1], [0, 0, 1, 0, 0], [0, 1, 1, 0, 0]], gap: [[1, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 0, 0, 1]] };
const ONE_WAY = `theorem swap_order (R : Nat → Nat → Prop) :
    (∃ y : Nat, ∀ x : Nat, R x y) → ∀ x : Nat, ∃ y : Nat, R x y :=
  fun h x => match h with | intro y all => Exists.intro y (all x)`;

export function SwapTheQuantifiers() {
  const [grid, setGrid] = useState<number[][]>(START.own);
  const [preset, setPreset] = useState('own');
  const proof = useCheck(ONE_WAY);
  const choice = grid.map((r) => r.indexOf(1));
  const lonely = choice.indexOf(-1);
  const hit = Array.from({ length: SONGS }, (_, y) => y).find((y) => grid.every((r) => r[y]));
  const each = lonely < 0;
  const flip = (x: number, y: number) => {
    setGrid(grid.map((r, i) => (i === x ? r.map((v, j) => (j === y ? 1 - v : v)) : r)));
    setPreset('');
  };
  return (
    <DemoFrame>
      <Board>
        <div role="group" aria-label="Who knows which song" className="mx-auto grid max-w-md gap-1.5 text-center text-xs" style={{ gridTemplateColumns: `3rem repeat(${SONGS}, minmax(0, 1fr))` }}>
          <span />
          {Array.from({ length: SONGS }, (_, y) => <span key={y} style={{ color: y === hit ? INK.good : INK.dim }}>song {y + 1}</span>)}
          {grid.map((r, x) => (
            <React.Fragment key={x}>
              <span className="self-center text-left" style={{ color: x === lonely ? INK.bad : INK.text }}>{PEOPLE[x]}</span>
              {r.map((v, y) => {
                const column = y === hit;
                const chosen = v && choice[x] === y;
                return (
                  <button key={y} type="button" aria-pressed={!!v} aria-label={`${PEOPLE[x]} ${v ? 'knows' : 'does not know'} song ${y + 1}`} onClick={() => flip(x, y)} className="h-10 rounded text-base font-bold focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: v ? (column ? INK.good : chosen ? INK.known : INK.slate) : INK.panel, color: INK.background, border: `1px solid ${INK.faint}` }}>{v ? '♪' : ''}</button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
        <Key items={[[INK.known, 'the song chosen for that person'], [INK.good, 'one song for all'], [INK.slate, 'also known']]} />
        <Panels>
          <Box tone={each ? INK.good : INK.bad} title={`${each ? '✓' : '✕'} Everybody knows some song`}><p className="font-mono text-xs">∀ person, ∃ song, knows</p><p className="mt-1 text-xs" style={{ color: INK.dim }}>{each ? `Evidence: a function. ${choice.map((c, i) => `${PEOPLE[i]} → ${c + 1}`).join(', ')}` : `${PEOPLE[lonely]} knows none.`}</p></Box>
          <Box tone={hit !== undefined ? INK.good : INK.bad} title={`${hit !== undefined ? '✓' : '✕'} Some song is known by everybody`}><p className="font-mono text-xs">∃ song, ∀ person, knows</p><p className="mt-1 text-xs" style={{ color: INK.dim }}>{hit !== undefined ? `Evidence: one number, ${hit + 1}, and a check for each person.` : 'No column is full.'}</p></Box>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Starting picture" options={[{ value: 'own', label: 'Each to their own' }, { value: 'hit', label: 'One big hit' }, { value: 'gap', label: 'Somebody left out' }]} value={preset} onValueChange={(v) => { setPreset(v); setGrid(START[v as keyof typeof START]); }} />
        <ActionButton onClick={() => { setPreset(''); setGrid(grid.map((r) => r.map(() => 0))); }}>Clear the grid</ActionButton>
        <DemoCallout tone={hit !== undefined ? 'emerald' : each ? undefined : 'rose'}>
          {hit !== undefined ? `Song ${hit + 1} works for everybody, so it also works for each one. The second statement always gives the first.`
            : each ? 'The first statement holds and the second fails. The song is chosen after the person is named, so it may differ from person to person. Try to make the second hold without the first. You cannot.'
              : 'Both fail. One person without a song is enough to spoil “for all”.'}
        </DemoCallout>
        <Verdicts report={proof} />
        <DemoNote>That last line is the kernel’s verdict on the general theorem, for any relation between numbers: if one y serves every x, then every x has some y. The reverse has no proof, because the first picture refutes it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
