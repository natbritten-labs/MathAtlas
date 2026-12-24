'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { nimSum, sumMoves, winningMoves, type Heap } from '@/lib/game-theory/impartial';
import { Board, Caption, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const STARTS = { small: { name: '3, 4, 5', heaps: [3, 4, 5] }, classic: { name: '1, 3, 5, 7', heaps: [1, 3, 5, 7] }, big: { name: '6, 9, 12', heaps: [6, 9, 12] } } as const;
type Start = keyof typeof STARTS;
const asHeaps = (sizes: readonly number[]): Heap[] => sizes.map((size) => ({ game: 'nim', size }));
interface State { heaps: number[]; said: string; winner: 'you' | 'opponent' | null }

/** Nim against an opponent who never misses a winning move. */
export function NimGame() {
  const [start, setStart] = useState<Start>('small');
  const [state, setState] = useState<State>({ heaps: [...STARTS.small.heaps], said: '', winner: null });
  const [hint, setHint] = useState(false);
  const { heaps, said, winner } = state;
  const wide = 2 ** Math.ceil(Math.log2(Math.max(...STARTS[start].heaps) + 1));
  const bits = Array.from({ length: Math.log2(wide) }, (_, i) => 2 ** (Math.log2(wide) - 1 - i));
  const sum = nimSum(heaps);
  const good = winningMoves(asHeaps(heaps));

  /** The opponent takes a winning move if there is one, and otherwise a single counter, to make the game last. */
  const reply = (now: number[]): State => {
    if (now.every((h) => h === 0)) return { heaps: now, said: '', winner: 'you' };
    const wins = winningMoves(asHeaps(now));
    const rng = makeRng(now.reduce((s, h) => 31 * s + h, 7));
    const options = wins.length ? wins : sumMoves(asHeaps(now)).filter((m) => m.take === 1);
    const m = options[Math.floor(rng() * options.length)];
    const after = now.map((h, i) => (i === m.heap ? h - m.take : h));
    return { heaps: after, said: `The opponent took ${m.take} from heap ${m.heap + 1}.`, winner: after.every((h) => h === 0) ? 'opponent' : null };
  };
  const take = (heap: number, k: number) => { if (winner === null) setState(reply(heaps.map((h, i) => (i === heap ? h - k : h)))); };
  const begin = (s: Start, first: 'you' | 'opponent') => { setStart(s); const h = [...STARTS[s].heaps]; setState(first === 'you' ? { heaps: h, said: '', winner: null } : reply(h)); };

  return (
    <DemoFrame>
      <Board>
        <Caption>Take as many counters as you like from one heap. Whoever takes the last counter wins. Press a counter to take it and everything after it.</Caption>
        <div className="space-y-2">
          {heaps.map((h, i) => (
            <div key={i} className="flex min-h-9 items-center gap-2">
              <span className="w-5 shrink-0 text-xs" style={{ color: INK.dim }}>{i + 1}</span>
              <div className="flex flex-wrap gap-1">
                {Array.from({ length: h }, (_, k) => {
                  const wins = hint && good.some((m) => m.heap === i && m.take === h - k);
                  return <button key={k} type="button" disabled={winner !== null} aria-label={`Take ${h - k} from heap ${i + 1}`} onClick={() => take(i, h - k)} className="h-8 w-8 rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-yellow-300 sm:h-7 sm:w-7" style={{ background: wins ? INK.solved : INK.you, opacity: wins || !hint ? 1 : 0.55 }} />;
                })}
                {h === 0 && <span className="text-xs" style={{ color: INK.dim }}>empty</span>}
              </div>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="text-center font-mono text-sm">
            <thead><tr className="text-[11px]" style={{ color: INK.dim }}><th scope="col" className="pr-3 text-left font-normal">heap</th>{bits.map((b) => <th key={b} scope="col" className="w-9 font-normal">{b}s</th>)}</tr></thead>
            <tbody>
              {heaps.map((h, i) => <tr key={i}><th scope="row" className="pr-3 text-left font-normal">{h}</th>{bits.map((b) => <td key={b} style={{ color: h & b ? INK.text : INK.faint }}>{h & b ? 1 : 0}</td>)}</tr>)}
              <tr style={{ borderTop: `1px solid ${INK.dim}` }}><th scope="row" className="pr-3 text-left font-normal" style={{ color: INK.solved }}>odd?</th>{bits.map((b) => <td key={b} style={{ color: sum & b ? INK.solved : INK.good }}>{sum & b ? 1 : 0}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <Key items={hint ? [[INK.solved, 'press here to leave a lost position']] : [[INK.good, 'a column with an even number of ones'], [INK.solved, 'a column with an odd number']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Heaps" value={start} onValueChange={(s) => begin(s, 'you')} options={(Object.keys(STARTS) as Start[]).map((k) => ({ value: k, label: STARTS[k].name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={winner !== null} onClick={() => begin(start, 'you')}>New game, you start</ActionButton>
          <ActionButton onClick={() => begin(start, 'opponent')}>New game, they start</ActionButton>
          <ToggleButton pressed={hint} onPressedChange={setHint}>Show winning moves</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sum} label="nim-sum of the heaps" tone={sum ? 'amber' : 'emerald'} />
          <DemoStat value={winner ? '–' : good.length} label="winning moves for you" />
        </div>
        <DemoCallout tone={winner === 'you' ? 'emerald' : winner === 'opponent' ? 'rose' : undefined}>
          {said}{' '}
          {winner === 'you'
            ? 'You took the last counter and won. The opponent never misses a chance, so every move you made was right.'
            : winner === 'opponent'
              ? 'The last counter is gone and you lose. Somewhere you left columns that did not balance.'
              : sum === 0
                ? 'Every column is even. Any move you make unbalances some column, and the opponent can balance it again. Against this opponent you are lost.'
                : `Some column is odd, so you can win: ${plural(good.length, 'move')} ${good.length === 1 ? 'leaves' : 'leave'} every column even.`}
        </DemoCallout>
        <DemoNote>Charles Bouton published this solution in 1901. Write the heaps in twos, fours and eights, and leave an even number of ones in each column.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
