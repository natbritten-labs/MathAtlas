'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { bestReplies, pureEquilibria, strictDominator, weakDominator } from '@/lib/game-theory/bimatrix';
import { ONE, ZERO, compare, transpose, type Matrix } from '@/lib/game-theory/exact';
import { Board, Key, PayoffTable, TINT, useTypedGame, type CellLook } from '../shared/Kit';
import { INK } from '../shared/palette';

const GAMES = {
  prisoners: { name: 'Prisoner’s dilemma', a: [[3, 0], [5, 1]], b: [[3, 5], [0, 1]], moves: ['cooperate', 'defect'], cols: ['cooperate', 'defect'] },
  stag: { name: 'Stag hunt', a: [[4, 0], [3, 3]], b: [[4, 3], [0, 3]], moves: ['stag', 'hare'], cols: ['stag', 'hare'] },
  chicken: { name: 'Chicken', a: [[3, 1], [5, 0]], b: [[3, 5], [1, 0]], moves: ['swerve', 'drive on'], cols: ['swerve', 'drive on'] },
  evening: { name: 'Two for the evening', a: [[3, 0], [0, 2]], b: [[2, 0], [0, 3]], moves: ['concert', 'match'], cols: ['concert', 'match'] },
  pennies: { name: 'Matching pennies', a: [[1, -1], [-1, 1]], b: [[-1, 1], [1, -1]], moves: ['heads', 'tails'], cols: ['heads', 'tails'] },
} as const;
type Name = keyof typeof GAMES;

/** In words, whether one of two strategies is better whatever the other player does. */
function advice(m: Matrix, names: readonly string[], who: 'You' | 'They'): string {
  for (const i of [0, 1]) if (strictDominator(m, i)) return `${who} do better with “${names[1 - i]}” whatever the other one does: it dominates.`;
  for (const i of [0, 1]) if (weakDominator(m, i) !== null) return `For ${who === 'You' ? 'you' : 'them'} “${names[1 - i]}” is never worse and sometimes better.`;
  return `${who === 'You' ? 'Your' : 'Their'} best choice depends on what the other one does.`;
}

/** Two players, two choices each, and payoffs the reader can change. */
export function PayoffMatrixBuilder() {
  const [name, setName] = useState<Name>('prisoners');
  const typed = useTypedGame(GAMES.prisoners.a, GAMES.prisoners.b);
  const { moves, cols } = GAMES[name];
  const { a, b } = typed.game;
  const stable = pureEquilibria(typed.game);
  const isStable = (i: number, j: number) => stable.some(([r, c]) => r === i && c === j);
  const pure = (k: number) => [k === 0 ? ONE : ZERO, k === 1 ? ONE : ZERO];
  const improves = (i: number, j: number, r: number, c: number) => {
    const x = compare(a[r][c], a[i][j]);
    const y = compare(b[r][c], b[i][j]);
    return x >= 0 && y >= 0 && x + y > 0;
  };
  const cells = [0, 1].flatMap((i) => [0, 1].map((j) => [i, j] as const));
  const better = stable.flatMap(([i, j]) => cells.filter(([r, c]) => improves(i, j, r, c)).map((to) => ({ from: [i, j] as const, to })));
  const look = (i: number, j: number): CellLook => ({
    fill: isStable(i, j) ? TINT.solved : better.some((x) => x.to[0] === i && x.to[1] === j) ? TINT.good : undefined,
    aBest: bestReplies(a, pure(j)).includes(i),
    bBest: bestReplies(transpose(b), pure(i)).includes(j),
  });
  const cell = ([i, j]: readonly [number, number]) => `${moves[i]} and ${cols[j]}`;

  return (
    <DemoFrame>
      <Board>
        <PayoffTable typed={typed} rows={moves} cols={cols} look={look} />
        <Key items={[[INK.you, 'your payoff; a dot marks your best reply to that column'], [INK.other, 'their payoff; a dot marks their best reply to that row'], [INK.solved, 'neither gains by switching alone'], [INK.good, 'better for one and no worse for the other than a yellow cell']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={(n) => { setName(n); typed.load(GAMES[n].a, GAMES[n].b); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <DemoCallout tone={better.length > 0 ? 'rose' : stable.length ? 'amber' : 'violet'}>
          {advice(a, moves, 'You')} {advice(transpose(b), cols, 'They')}{' '}
          {stable.length === 0
            ? 'No cell is stable: from every one of them somebody would rather switch.'
            : better.length > 0
              ? `Once at ${cell(better[0].from)}, neither gains by switching alone. Yet ${cell(better[0].to)} would be better for ${compare(a[better[0].to[0]][better[0].to[1]], a[better[0].from[0]][better[0].from[1]]) > 0 && compare(b[better[0].to[0]][better[0].to[1]], b[better[0].from[0]][better[0].from[1]]) > 0 ? 'both' : 'one of you and no worse for the other'}.`
              : stable.length === 1
                ? `The only stable cell is ${cell(stable[0])}, and no other cell beats it for both.`
                : `There are ${stable.length} stable cells, so knowing the payoffs does not tell you which one to expect.`}
        </DemoCallout>
        <DemoNote>Type any payoff: whole numbers, decimals or fractions. Only the order of a player’s own payoffs matters for the dots, not whether they are more or less than the other player’s.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
