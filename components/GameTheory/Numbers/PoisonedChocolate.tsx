'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { chomp, chompWins } from '@/lib/game-theory/impartial';
import { Board, Caption, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

interface State { bar: number[]; said: string; loser: 'you' | 'opponent' | null; moves: number }

/** Chomp: the first player can always win, by an argument that never says how. */
export function PoisonedChocolate() {
  const [size, setSize] = useState({ rows: 4, cols: 6 });
  const full = (r = size.rows, c = size.cols) => Array.from({ length: r }, () => c);
  const [state, setState] = useState<State>({ bar: full(4, 6), said: '', loser: null, moves: 0 });
  const [shown, setShown] = useState(false);
  const { bar, said, loser, moves } = state;
  const wins = useMemo(() => chompWins(bar), [bar]);
  const openings = useMemo(() => chompWins(Array.from({ length: size.rows }, () => size.cols)), [size]);
  const begin = (r = size.rows, c = size.cols) => { setSize({ rows: r, cols: c }); setState({ bar: full(r, c), said: '', loser: null, moves: 0 }); };
  const eat = (r: number, c: number) => {
    if (loser) return;
    if (r === 0 && c === 0) { setState({ ...state, bar: [], said: 'You took the poisoned square.', loser: 'you' }); return; }
    const now = chomp(bar, r, c);
    if (now.length === 1 && now[0] === 1) { setState({ bar: now, said: 'Only the poisoned square is left, and it is the opponent’s turn.', loser: 'opponent', moves: moves + 1 }); return; }
    const good = chompWins(now);
    const rng = makeRng(now.reduce((s, v) => 17 * s + v, 5));
    // From a lost position it nibbles a corner, to make the game last.
    const [y, x] = good.length ? good[Math.floor(rng() * good.length)] : [now.length - 1, now[now.length - 1] - 1];
    const next = chomp(now, y, x);
    setState({ bar: next, said: `The opponent bit at row ${y + 1}, column ${x + 1}.`, loser: next.length === 1 && next[0] === 1 ? 'you' : null, moves: moves + 1 });
  };

  return (
    <DemoFrame>
      <Board>
        <Caption>Pick a square and eat it with everything above it and to its right. Whoever is left with the poisoned square loses.</Caption>
        <div className="mx-auto grid w-full gap-1" style={{ maxWidth: size.cols * 46, gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: size.rows * size.cols }, (_, k) => {
            const r = size.rows - 1 - Math.floor(k / size.cols);
            const c = k % size.cols;
            const there = r < bar.length && c < bar[r];
            const poison = r === 0 && c === 0;
            const good = shown && wins.some(([y, x]) => y === r && x === c);
            return <button key={k} type="button" disabled={!there || loser !== null} aria-label={`Row ${r + 1}, column ${c + 1}${poison ? ', poisoned' : ''}`} onClick={() => eat(r, c)} className="aspect-square rounded text-xs font-bold focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: !there ? 'transparent' : poison ? INK.bad : good ? INK.solved : '#92400e', border: `1px solid ${there ? '#78350f' : INK.grid}`, color: INK.background }}>{poison && there ? '✕' : ''}</button>;
          })}
        </div>
        <Key items={[['#92400e', 'chocolate'], [INK.bad, 'poisoned'], ...(shown ? [[INK.solved, 'a winning bite'] as const] : [])]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Rows" value={size.rows} min={2} max={6} onValueChange={(r) => begin(r, size.cols)} />
          <LabeledSlider label="Columns" value={size.cols} min={2} max={8} onValueChange={(c) => begin(size.rows, c)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={loser !== null} onClick={() => begin()}>New bar</ActionButton>
          <ToggleButton pressed={shown} onPressedChange={setShown}>Show winning bites</ToggleButton>
        </div>
        <DemoStat value={openings.length} label={`winning first ${openings.length === 1 ? 'bite' : 'bites'} on a ${size.rows} by ${size.cols} bar, found by trying everything`} tone="amber" />
        <DemoCallout tone={loser === 'opponent' ? 'emerald' : loser === 'you' ? 'rose' : undefined}>
          {said}{' '}
          {loser === 'opponent'
            ? 'You win.'
            : loser === 'you'
              ? 'You lose. The winning line was there when you started.'
              : moves === 0
                ? 'You start, and you can win. To see why, imagine eating only the top right corner. If that wins, good. If it loses, the opponent has a winning answer, but any answer also eats that corner, so you could have made that bite yourself.'
                : wins.length ? `You still have ${plural(wins.length, 'winning bite')}.` : 'Against this opponent you are now lost.'}
        </DemoCallout>
        <DemoNote>The argument proves that a winning first bite exists for every bar larger than one square, and says nothing about where it is. David Gale described this form of the game in 1974. No general rule for the winning bite is known.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
