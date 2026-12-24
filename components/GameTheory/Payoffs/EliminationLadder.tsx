'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { eliminate, nextRemoval, type Removal } from '@/lib/game-theory/bimatrix';
import { isZero, show } from '@/lib/game-theory/exact';
import { Board, Key, PayoffTable, TINT, list, plural, useTypedGame } from '../shared/Kit';
import { INK } from '../shared/palette';

const ROWS = ['A', 'B', 'C', 'D'];
const COLS = ['P', 'Q', 'R', 'S'];
const GAMES = {
  ladder: { name: 'All the way', a: [[6, 2, 0, 5], [2, 3, 6, 7], [0, 7, 9, 2], [8, 5, 2, 8]], b: [[5, 6, 4, 2], [8, 9, 2, 4], [5, 5, 6, 1], [6, 7, 9, 3]] },
  mix: { name: 'Beaten only by a mix', a: [[6, 0], [0, 6], [2, 2]], b: [[1, 0], [0, 1], [2, 1]] },
  stuck: { name: 'Stops early', a: [[4, 1, 0], [1, 4, 0], [0, 0, -1]], b: [[1, 4, 0], [4, 1, 0], [2, 2, 5]] },
} as const;
type Name = keyof typeof GAMES;

/** Strike out strategies that are worse whatever happens, one after another. */
export function EliminationLadder() {
  const [name, setName] = useState<Name>('ladder');
  const typed = useTypedGame(GAMES.ladder.a, GAMES.ladder.b);
  const [done, setDone] = useState(1);
  const full = eliminate(typed.game);
  const steps = full.steps.slice(0, done);
  const gone = (player: Removal['player'], k: number) => steps.some((s) => s.player === player && s.index === k);
  const rows = typed.game.a.map((_, i) => i).filter((i) => !gone('row', i));
  const cols = typed.game.a[0].map((_, j) => j).filter((j) => !gone('column', j));
  const next = nextRemoval(typed.game, rows, cols);
  const names = (s: Removal) => (s.player === 'row' ? ROWS : COLS);
  const how = (s: Removal) => {
    const parts = s.by.flatMap((p, k) => (isZero(p) ? [] : [s.pure ? names(s)[k] : `${names(s)[k]} with chance ${show(p)}`]));
    return `${s.player === 'row' ? 'Your' : 'Their'} ${names(s)[s.index]} is out: ${s.pure ? `${parts[0]} always pays more` : `playing ${list(parts)} pays more on average, whatever the other one does`}.`;
  };
  const last = steps[steps.length - 1];
  const single = rows.length * cols.length === 1;

  return (
    <DemoFrame>
      <Board>
        <PayoffTable
          typed={typed}
          rows={typed.game.a.map((_, i) => ROWS[i])}
          cols={typed.game.a[0].map((_, j) => COLS[j])}
          look={(i, j) => ({ dim: gone('row', i) || gone('column', j), fill: !next && !gone('row', i) && !gone('column', j) ? TINT.solved : undefined })}
        />
        <Key items={[[INK.faint, 'faded: struck out'], [INK.solved, 'what survives when nothing more can go']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Table" value={name} onValueChange={(n) => { setName(n); typed.load(GAMES[n].a, GAMES[n].b); setDone(1); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!next} onClick={() => setDone(steps.length + 1)}>Strike out the next one</ActionButton>
          <ActionButton disabled={steps.length === 0} onClick={() => setDone(steps.length - 1)}>Take one back</ActionButton>
          <ActionButton disabled={!next} onClick={() => setDone(full.steps.length)}>To the end</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={steps.length} label="strategies struck out" />
          <DemoStat value={rows.length * cols.length} label="cells still possible" />
        </div>
        <DemoCallout tone={next ? undefined : single ? 'amber' : 'violet'}>
          {last ? how(last) : 'Nothing has been struck out yet.'}{' '}
          {next
            ? 'There is more to strike out.'
            : single
              ? `One cell is left. Two players who each know that the other reasons like this, know that the other knows it, and so on for ${plural(steps.length, 'step')}, end up here.`
              : steps.length ? 'What is left cannot be cut down this way. The argument narrows the game without settling it.' : 'No strategy is worse whatever happens, so this argument says nothing about the game.'}
        </DemoCallout>
        <DemoNote>A strategy goes only if something else pays strictly more against everything still in play. That something may be a mix; the computer looks for the best one with exact fractions. The order of striking out never changes what survives.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
