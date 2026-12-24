'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { solveZeroSum } from '@/lib/game-theory/bimatrix';
import { q, show, toNumber, isZero, type Q } from '@/lib/game-theory/exact';
import { blotto } from '@/lib/game-theory/regions';
import { Bars, Board, Caption, Key, Panels, ReadTable, TINT, list, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const five = blotto(5);
const GAMES = {
  blotto: { name: 'Colonel Blotto', sixths: five.sixths, moves: five.splits.map((s) => s.join('+')), story: 'You and a rival each split five regiments among three posts, which are then matched up at random. The score is posts won minus posts lost.' },
  morra: { name: 'Two-finger Morra', sixths: [[0, 2, -3, 0], [-2, 0, 0, 3], [3, 0, 0, -4], [0, -3, 4, 0]].map((r) => r.map((v) => 6 * v)), moves: ['show 1, say 1', 'show 1, say 2', 'show 2, say 1', 'show 2, say 2'], story: 'Each shows one or two fingers and says how many the other will show. If only one of you is right, they win as many points as there are fingers in all.' },
  spock: { name: 'With lizard and Spock', sixths: [[0, -1, 1, 1, -1], [1, 0, -1, -1, 1], [-1, 1, 0, 1, -1], [-1, 1, -1, 0, 1], [1, -1, 1, -1, 0]].map((r) => r.map((v) => 6 * v)), moves: ['rock', 'paper', 'scissors', 'lizard', 'Spock'], story: 'Rock, paper, scissors with two more moves. Each beats two others and loses to two.' },
} as const;
type Name = keyof typeof GAMES;
const text = (v: Q) => show(v).replace('-', '−');

/** Tables too big for a picture: choose weights by hand, then let linear programming do it. */
export function WhatEachCanGuarantee() {
  const [name, setName] = useState<Name>('blotto');
  const [weights, setWeights] = useState<number[]>([1, 1, 1, 1, 1]);
  const [exact, setExact] = useState(false);
  const game = GAMES[name];
  const a = useMemo(() => GAMES[name].sixths.map((r) => r.map((v) => q(v, 6))), [name]);
  const solved = useMemo(() => solveZeroSum(a), [a]);
  const m = a.map((r) => r.map(toNumber));
  const sum = weights.reduce((s, v) => s + v, 0);
  const x = exact ? solved.x.map(toNumber) : weights.map((v) => (sum ? v / sum : 0));
  const against = m[0].map((_, j) => m.reduce((s, r, i) => s + x[i] * r[j], 0));
  const floor = Math.min(...against);
  const worst = against.flatMap((v, j) => (v < floor + 1e-9 ? [j] : []));
  const value = toNumber(solved.value);
  const idle = solved.x.flatMap((v, i) => (isZero(v) ? [game.moves[i]] : []));

  return (
    <DemoFrame>
      <Board>
        <Caption>{game.story}</Caption>
        <ReadTable a={m} rows={game.moves} cols={game.moves} look={(i, j) => ({ fill: m[i][j] > 0 ? TINT.good : m[i][j] < 0 ? TINT.bad : undefined })} format={(v) => plain(v, 1)} />
        <Key items={[['#34d399', 'you come out ahead'], ['#fb7185', 'you come out behind']]} />
        <Panels>
          <div className="space-y-1">
            <Caption>Your mix{exact ? ' (solved)' : ''}; yellow marks the solver’s</Caption>
            <Bars rows={game.moves.map((n, i) => ({ name: n, value: x[i], colour: INK.you, mark: toNumber(solved.x[i]), text: exact ? text(solved.x[i]) : plain(x[i]) }))} format={plain} />
          </div>
          <div className="space-y-1">
            <Caption>Your average payoff against each reply</Caption>
            <div className="space-y-1.5 text-xs">
              {game.moves.map((n, j) => (
                <div key={n} className="flex justify-between gap-2 rounded px-2 py-0.5" style={{ background: worst.includes(j) ? TINT.bad : INK.panel }}><span style={{ color: INK.other }}>{n}</span><span className="font-mono tabular-nums">{sum || exact ? signed(against[j]) : '–'}</span></div>
              ))}
            </div>
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={name} onValueChange={(n) => { setName(n); setWeights(GAMES[n].moves.map(() => 1)); setExact(false); }} options={(Object.keys(GAMES) as Name[]).map((k) => ({ value: k, label: GAMES[k].name }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          {game.moves.map((n, i) => <LabeledSlider key={n} label={`Weight on ${n}`} value={weights[i]} min={0} max={12} onValueChange={(v) => { setExact(false); setWeights(weights.map((u, k) => (k === i ? v : u))); }} />)}
        </div>
        <ActionButton primary disabled={exact} onClick={() => setExact(true)}>Use the solver’s mix</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sum || exact ? signed(floor) : '–'} label="your worst case" tone="blue" />
          <DemoStat value={text(solved.value)} label="the value of the game" tone="amber" />
        </div>
        <DemoCallout tone={value - floor < 1e-9 && (sum > 0 || exact) ? 'amber' : undefined}>
          {!sum && !exact
            ? 'Give at least one move some weight.'
            : value - floor < 1e-9
              ? `No reply beats this mix. The game is fair, so a worst case of ${text(solved.value)} is all anyone can promise themselves.`
              : `Someone who knows your weights answers with ${list(worst.map((j) => game.moves[j]), 'or')} and wins ${plain(-floor)} a round from you on average.`}{' '}
          {exact && idle.length > 0 ? `The solver never plays ${list(idle, 'or')}.` : ''}
        </DemoCallout>
        <DemoNote>The solver runs the simplex method on fractions. It finds the best floor for you and, from the same calculation, a mix for the rival that keeps you from doing better, so the answer proves itself: both come to {text(solved.value)}. Other mixes can be equally safe.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
