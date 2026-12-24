'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { switchScore, temperature, type Switch } from '@/lib/game-theory/numbers';
import { Board, Caption, Key, plain, signed } from '../shared/Kit';
import { INK } from '../shared/palette';

const FIRST: Switch[] = [{ blue: 9, red: 3 }, { blue: 4, red: -8 }, { blue: 12, red: 10 }, { blue: 1, red: -1 }, { blue: 6, red: -2 }];
interface State { list: Switch[]; taken: ('you' | 'red' | null)[]; score: number; said: string }
const fresh = (list: Switch[]): State => ({ list, taken: list.map(() => null), score: 0, said: '' });

/** A pile of switches: whoever moves in one settles it, so both hurry to where moving first matters most. */
export function HottestFirst() {
  const [state, setState] = useState(() => fresh(FIRST));
  const [seed, setSeed] = useState(1);
  const { list, taken, score, said } = state;
  const left = list.flatMap((s, i) => (taken[i] === null ? [i] : []));
  const over = left.length === 0;
  const best = switchScore(list, true);
  const pick = (i: number) => {
    if (taken[i] !== null) return;
    const next = [...taken];
    next[i] = 'you';
    let sum = score + list[i].blue;
    let text = `You settled a switch at ${signed(list[i].blue)}.`;
    const rest = list.flatMap((_, k) => (next[k] === null ? [k] : []));
    if (rest.length) {
      const hot = rest.reduce((a, b) => (temperature(list[b]) > temperature(list[a]) ? b : a));
      next[hot] = 'red';
      sum += list[hot].red;
      text += ` Red answered at ${signed(list[hot].red)}.`;
    }
    setState({ list, taken: next, score: sum, said: text });
  };
  const deal = () => {
    const rng = makeRng(100 + seed);
    setSeed(seed + 1);
    setState(fresh(Array.from({ length: 6 }, () => { const mid = Math.floor(rng() * 21) - 8; const half = 1 + Math.floor(rng() * 9); return { blue: mid + half, red: mid - half }; })));
  };
  const hottest = left.length ? left.reduce((a, b) => (temperature(list[b]) > temperature(list[a]) ? b : a)) : null;
  const richest = left.length ? left.reduce((a, b) => (list[b].blue > list[a].blue ? b : a)) : null;

  return (
    <DemoFrame>
      <Board>
        <Caption>Each card is settled once. If you move there, the score becomes the blue number; if red does, the red one. High totals are good for you. Press a card.</Caption>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {list.map((s, i) => (
            <button key={i} type="button" disabled={taken[i] !== null} aria-label={`Switch ${i + 1}: ${s.blue} for you, ${s.red} for red`} onClick={() => pick(i)} className="rounded p-2 text-center focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: INK.panel, border: `2px solid ${taken[i] === 'you' ? INK.you : taken[i] === 'red' ? INK.bad : INK.faint}` }}>
              <span className="block font-mono text-lg font-bold"><span style={{ color: taken[i] === 'red' ? INK.faint : INK.you }}>{signed(s.blue)}</span><span style={{ color: INK.dim }}> | </span><span style={{ color: taken[i] === 'you' ? INK.faint : INK.bad }}>{signed(s.red)}</span></span>
              <span className="mt-1 block h-1.5 rounded" style={{ background: INK.other, width: `${Math.min(100, 10 * temperature(s))}%`, opacity: taken[i] ? 0.25 : 1 }} />
              <span className="block text-[11px]" style={{ color: INK.dim }}>temperature {plain(temperature(s))}</span>
            </button>
          ))}
        </div>
        <Key items={[[INK.you, 'if you move there'], [INK.bad, 'if red moves there'], [INK.other, 'temperature: half the difference']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={over} onClick={() => setState(fresh(list))}>Play these again</ActionButton>
          <ActionButton onClick={deal}>Deal new ones</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(score)} label={over ? 'final total' : 'total so far'} tone="blue" />
          <DemoStat value={over ? signed(best) : '?'} label={over ? 'the most you could get, moving first' : 'the most you could get, shown at the end'} tone="amber" />
        </div>
        <DemoCallout tone={over ? (score === best ? 'emerald' : 'rose') : undefined}>
          {said}{' '}
          {over
            ? score === best ? 'You got everything there was to get.' : `With best play you would have ended on ${signed(best)}. Look for the card where moving first makes the biggest difference, not the one with the biggest number.`
            : hottest !== richest ? 'The card with your biggest number is not the most urgent one here.' : 'Here the card with your biggest number is also the most urgent.'}
        </DemoCallout>
        <DemoNote>For cards like these, taking the hottest first is always right; the total shown at the end was checked by trying every order. In richer games, such as the last stage of Go, temperature is a very good guide but not always the best move. Games that are numbers are cold: nobody wants to move in them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
