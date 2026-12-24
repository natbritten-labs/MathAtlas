'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { afterMove, heapMoves, heapValue, nimSum, sumMoves, winningMoves, type Heap, type HeapMove } from '@/lib/game-theory/impartial';
import { Board, Caption, Key, Tile, list } from '../shared/Kit';
import { INK } from '../shared/palette';

const RULE: Record<Heap['game'], string> = {
  nim: 'Nim: take any number',
  'Take 1, 2 or 3': 'Take 1, 2 or 3',
  'Take 1, 3 or 4': 'Take 1, 3 or 4',
  Kayles: 'Kayles: one skittle or two neighbours',
  'Dawson’s Kayles': 'Dawson’s Kayles: exactly two neighbours',
};
const STARTS = {
  three: { name: 'Three games', heaps: [{ game: 'Kayles', size: 6 }, { game: 'nim', size: 4 }, { game: 'Take 1, 2 or 3', size: 9 }] },
  twins: { name: 'Twins', heaps: [{ game: 'Kayles', size: 5 }, { game: 'Kayles', size: 5 }] },
  long: { name: 'Four games', heaps: [{ game: 'Dawson’s Kayles', size: 7 }, { game: 'Take 1, 3 or 4', size: 8 }, { game: 'Kayles', size: 4 }, { game: 'nim', size: 2 }] },
} as const satisfies Record<string, { name: string; heaps: readonly Heap[] }>;
type Start = keyof typeof STARTS;
interface State { heaps: Heap[]; said: string; winner: 'you' | 'opponent' | null }
const describe = (m: HeapMove, h: Heap) => `took ${m.take} from ${h.game === 'nim' ? 'Nim' : `“${h.game}”`}${m.left.length === 2 ? `, leaving ${m.left[0]} and ${m.left[1]}` : m.left.length ? `, leaving ${m.left[0]}` : ', leaving nothing'}`;

/** Several different games side by side: move in one of them, and lose when no move is left anywhere. */
export function AddGamesTogether() {
  const [start, setStart] = useState<Start>('three');
  const [state, setState] = useState<State>({ heaps: [...STARTS.three.heaps], said: '', winner: null });
  const [open, setOpen] = useState(0);
  const [shown, setShown] = useState(true);
  const { heaps, said, winner } = state;
  const values = heaps.map(heapValue);
  const sum = nimSum(values);
  const wins = winningMoves(heaps);
  const at = Math.min(open, heaps.length - 1);
  const reply = (now: Heap[]): State => {
    const moves = sumMoves(now);
    if (moves.length === 0) return { heaps: now, said: '', winner: 'you' };
    const best = winningMoves(now);
    const rng = makeRng(now.reduce((s, h) => 31 * s + h.size, 3));
    const small = Math.min(...moves.map((m) => m.take));
    const list_ = best.length ? best : moves.filter((m) => m.take === small);
    const m = list_[Math.floor(rng() * list_.length)];
    const after = afterMove(now, m);
    return { heaps: after, said: `The opponent ${describe(m, now[m.heap])}.`, winner: sumMoves(after).length === 0 ? 'opponent' : null };
  };
  const play = (m: HeapMove) => { setState(reply(afterMove(heaps, m))); setOpen(0); };
  const begin = (s: Start, first: boolean) => { setStart(s); setOpen(0); const h: Heap[] = [...STARTS[s].heaps]; setState(first ? { heaps: h, said: '', winner: null } : reply(h)); };

  return (
    <DemoFrame>
      <Board>
        <div className="space-y-2">
          {heaps.map((h, i) => (
            <button key={i} type="button" aria-pressed={i === at} onClick={() => setOpen(i)} className="block w-full rounded p-2 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: INK.panel, border: `1px solid ${i === at ? INK.you : 'transparent'}` }}>
              <span className="flex items-baseline justify-between gap-2 text-xs"><span style={{ color: INK.dim }}>{RULE[h.game]}</span>{shown && <span className="font-mono font-semibold" style={{ color: INK.solved }}>worth {values[i]}</span>}</span>
              <span className="mt-1 flex flex-wrap gap-1">{Array.from({ length: h.size }, (_, k) => <span key={k} className={`h-5 ${h.game.includes('Kayles') ? 'w-2.5 rounded-t-full' : 'w-5 rounded-full'}`} style={{ background: i === at ? INK.you : INK.dim }} />)}</span>
            </button>
          ))}
          {heaps.length === 0 && <Caption>Nothing is left.</Caption>}
        </div>
        {winner === null && heaps.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Moves in the chosen game">
            {heapMoves(heaps[at]).map((m, k) => {
              const good = shown && wins.some((w) => w.heap === at && w.take === m.take && w.left.join() === m.left.join());
              return <Tile key={k} colour={good ? INK.solved : INK.text} onClick={() => play({ heap: at, ...m })}>{`take ${m.take}${m.left.length ? `, leave ${m.left.join(' + ')}` : ''}`}</Tile>;
            })}
            {heapMoves(heaps[at]).length === 0 && <Caption>No move is possible in this one. Choose another.</Caption>}
          </div>
        )}
        {shown && <Key items={[[INK.solved, 'winning moves in the chosen game']]} />}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Games" value={start} onValueChange={(s) => begin(s, true)} options={(Object.keys(STARTS) as Start[]).map((k) => ({ value: k, label: STARTS[k].name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={winner !== null} onClick={() => begin(start, true)}>Again, you start</ActionButton>
          <ActionButton onClick={() => begin(start, false)}>Again, they start</ActionButton>
          <ToggleButton pressed={shown} onPressedChange={setShown}>Show values</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={shown ? `${values.join(' ⊕ ') || '0'} = ${sum}` : 'hidden'} label="nim-sum of the values" tone={sum ? 'amber' : 'emerald'} />
          <DemoStat value={shown && winner === null ? wins.length : '–'} label="winning moves" />
        </div>
        <DemoCallout tone={winner === 'you' ? 'emerald' : winner === 'opponent' ? 'rose' : undefined}>
          {said}{' '}
          {winner === 'you'
            ? 'The opponent has no move left. You win, against somebody who makes no mistakes.'
            : winner === 'opponent'
              ? 'You have no move left, and lose.'
              : !shown
                ? 'Move in any one game. When nothing can be moved anywhere, whoever has to move loses.'
                : sum === 0
                  ? `The values cancel, so you are lost against perfect play.${start === 'twins' && heaps.length === 2 && heaps[0].size === heaps[1].size ? ' With twins it is easy to see why: whatever you do in one, the opponent copies in the other.' : ''}`
                  : `The values leave ${sum}, so you can win. ${wins.length === 1 ? 'The only winning move is' : `There are ${wins.length} winning moves,`} in ${list([...new Set(wins.map((w) => (heaps[w.heap].game === 'nim' ? 'Nim' : `“${heaps[w.heap].game}”`)))], 'or')}.`}
        </DemoCallout>
        <DemoNote>Knowing who wins each game alone is not enough: two games that the first player wins can add up to one that they lose. The values carry just enough more to combine.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
