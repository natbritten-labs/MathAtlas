'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { noPureChance } from '@/lib/game-theory/counting';
import { Board, Key, ReadTable, TINT, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const letters = 'ABCDEF';
const deal = (n: number, seed: number) => {
  const rng = makeRng(seed);
  // Different payoffs in each line, so that there is always one best reply.
  const line = () => { const bag = Array.from({ length: 10 }, (_, i) => i); return Array.from({ length: n }, () => bag.splice(Math.floor(rng() * bag.length), 1)[0]); };
  const byColumn = Array.from({ length: n }, line);
  return { a: Array.from({ length: n }, (_, i) => byColumn.map((c) => c[i])), b: Array.from({ length: n }, line) };
};

/** A counter on a table, moved by whichever player would rather be elsewhere. */
export function ChaseTheBestReply() {
  const [n, setN] = useState(3);
  const [seed, setSeed] = useState(5);
  const [trail, setTrail] = useState<[number, number][]>([[0, 0]]);
  const { a, b } = deal(n, seed);
  const [i, j] = trail[trail.length - 1];
  const bestRow = (c: number) => a.reduce((k, r, x) => (r[c] > a[k][c] ? x : k), 0);
  const bestCol = (r: number) => b[r].reduce((k, v, x) => (v > b[r][k] ? x : k), 0);
  const stable = (r: number, c: number) => bestRow(c) === r && bestCol(r) === c;
  const resting = a.flatMap((r, x) => r.flatMap((_, y) => (stable(x, y) ? [[x, y]] : [])));
  const seen = trail.slice(0, -1).some(([r, c]) => r === i && c === j);
  const restart = (at: [number, number] = [0, 0]) => setTrail([at]);
  const go = (to: [number, number]) => setTrail((t) => [...t.slice(-40), to]);

  return (
    <DemoFrame>
      <Board>
        <ReadTable
          a={a} b={b}
          rows={a.map((_, r) => letters[r])} cols={a.map((_, c) => letters[c])}
          onPick={(r, c) => restart([r, c])}
          look={(r, c) => ({
            fill: r === i && c === j ? (stable(r, c) ? TINT.solved : 'rgba(56, 189, 248, 0.28)') : trail.some(([x, y]) => x === r && y === c) ? 'rgba(148, 163, 184, 0.28)' : undefined,
            note: r === i && c === j ? 'here' : bestRow(c) === r && bestCol(r) === c ? 'rest' : ' ',
          })}
        />
        <Key items={[[INK.you, 'you choose the row and get the first number'], [INK.other, 'they choose the column and get the second'], [INK.solved, 'the counter at rest']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={bestRow(j) === i} onClick={() => go([bestRow(j), j])}>You switch</ActionButton>
          <ActionButton primary disabled={bestCol(i) === j} onClick={() => go([i, bestCol(i)])}>They switch</ActionButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); restart(); }}>Deal a new table</ActionButton>
        </div>
        <LabeledSlider label="Choices for each player" value={n} min={2} max={6} onValueChange={(v) => { setN(v); restart(); }} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={resting.length} label="resting places in this table" tone={resting.length ? 'amber' : 'rose'} />
          <DemoStat value={trail.length - 1} label="switches so far" />
          <DemoStat value={percent(noPureChance(n))} label="of random tables this size have no resting place" />
        </div>
        <DemoCallout tone={stable(i, j) ? 'amber' : seen ? 'rose' : undefined}>
          {stable(i, j)
            ? `At rest. You are happy with your row given their column, and they are happy with their column given your row. That is a Nash equilibrium${resting.length > 1 ? `, one of ${resting.length} here` : ''}.`
            : seen
              ? `You have been here before. ${resting.length === 0 ? 'This table has no resting place, so switching goes on for ever.' : `Taking turns has led you round in a circle, although there ${resting.length === 1 ? 'is a resting place' : `are ${plural(resting.length, 'resting place')}`} elsewhere in the table.`}`
              : `${bestRow(j) !== i ? `You would rather be in row ${letters[bestRow(j)]}, worth ${a[bestRow(j)][j]} to you instead of ${a[i][j]}.` : 'You have no wish to move.'} ${bestCol(i) !== j ? `They would rather be in column ${letters[bestCol(i)]}, worth ${b[i][bestCol(i)]} to them instead of ${b[i][j]}.` : 'They have no wish to move.'}`}
        </DemoCallout>
        <DemoNote>Press any cell to start from there. The percentage is an exact count for payoffs that are independent and never tie. As tables grow it approaches 1/e, about 36.8%.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
