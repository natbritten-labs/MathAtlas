'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { lookalikes } from '@/lib/game-theory/regions';
import { Board, Caption, Key, Panels, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const FILL = ['#334155', '#fb923c', '#38bdf8'];
const plainBoard = (n: number) => Array.from({ length: n * n }, () => 0);
const one = (n: number, at: number) => plainBoard(n).map((_, i) => (i === at ? 1 : 0));

/** You and a partner must pick the same tile without talking, and the partner's copy of the board may be turned. */
export function PickTheSameTile() {
  const [size, setSize] = useState(4);
  const [board, setBoard] = useState(() => plainBoard(4));
  const [painting, setPainting] = useState(false);
  const [last, setLast] = useState<{ you: number; partner: number } | null>(null);
  const [round, setRound] = useState(0);
  const groups = lookalikes(board);
  const smallest = Math.min(...groups.map((g) => g.length));
  // The partner aims at the rarest kind of tile. Between equally rare kinds it prefers colour, then the middle.
  const middle = (size - 1) / 2;
  const far = (i: number) => Math.hypot(Math.floor(i / size) - middle, (i % size) - middle);
  const target = groups.filter((g) => g.length === smallest).sort((g, h) => board[h[0]] - board[g[0]] || far(g[0]) - far(h[0]) || g[0] - h[0])[0];
  const pick = last?.you ?? null;
  const mine = last ? groups.find((g) => g.includes(last.you))! : null;
  const together = last !== null && last.you === last.partner;
  const change = (b: number[]) => { setBoard(b); setLast(null); };
  const press = (i: number) => {
    if (painting) { change(board.map((v, k) => (k === i ? (v + 1) % 3 : v))); return; }
    setLast({ you: i, partner: target[Math.floor(makeRng(500 + round)() * target.length)] });
    setRound(round + 1);
  };

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div role="group" aria-label="Board" className="mx-auto grid w-full max-w-64 gap-1.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
            {board.map((v, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}, ${['grey', 'orange', 'blue'][v]}`}
                onClick={() => press(i)}
                className="flex aspect-square items-center justify-center rounded text-xs font-bold focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ background: FILL[v], color: '#0a0a1a', boxShadow: mine?.includes(i) ? `inset 0 0 0 3px ${INK.solved}` : undefined }}
              >
                {pick === i && together ? <span className="rounded bg-white/90 px-1">both</span> : pick === i ? <span className="rounded bg-white/90 px-1">you</span> : last?.partner === i ? <span className="rounded bg-violet-300 px-1">partner</span> : null}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Caption>Kinds of tile a player can tell apart when the board may be turned or flipped</Caption>
            <div className="flex flex-wrap gap-1.5">
              {[...groups].sort((g, h) => g.length - h.length).map((g) => (
                <span key={g[0]} className="rounded px-2 py-1 text-xs" style={{ background: INK.panel, border: `1px solid ${g.length === smallest ? INK.good : INK.faint}` }}>{g.length === 1 ? 'one of a kind' : `${g.length} alike`}</span>
              ))}
            </div>
            <Key items={[[INK.solved, 'yellow frames: tiles that look like yours'], [INK.good, 'the rarest kinds']]} />
          </div>
        </Panels>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Board size" value={size} onValueChange={(n) => { setSize(n); change(plainBoard(n)); }} options={[{ value: 3, label: '3 by 3' }, { value: 4, label: '4 by 4' }]} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={painting} onPressedChange={setPainting}>Paint tiles instead of choosing</ToggleButton>
          <ActionButton onClick={() => change(one(size, 1))}>Paint one tile</ActionButton>
          <ActionButton onClick={() => change(plainBoard(size))}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={percent(1 / smallest)} label="best chance of meeting" tone="emerald" />
          <DemoStat value={mine ? (mine === target ? percent(1 / target.length) : '0%') : '–'} label="chance with the kind of tile you picked" tone="amber" />
        </div>
        <DemoCallout tone={pick === null ? undefined : together ? 'emerald' : 'rose'}>
          {painting ? 'Press tiles to colour them, then turn painting off and choose. ' : ''}
          {pick === null
            ? `Every tile pays the same: you both win if you pick the same one. ${smallest === 1 ? 'Some tile here is one of a kind, so two people who look for it can be sure of meeting.' : `No tile here is unique. The rarest kind has ${plural(smallest, 'tile')}, so no way of choosing meets more than ${percent(1 / smallest)} of the time.`}`
            : together ? `You met. ${target.length === 1 ? 'That tile stands out from every side, and that is the only reason to choose it.' : `Partly luck: your partner had ${target.length} tiles of that kind to choose from.`}`
              : mine === target ? `Right kind of tile, wrong one. Your partner chose at random among ${target.length} that look alike.` : `Your partner went for ${target.length === 1 ? 'the tile that is one of a kind' : `one of the ${target.length} rarest`}. Nothing in the payoffs said so.`}
        </DemoCallout>
        <DemoNote>The partner never sees your choice. It takes the rarest kind of tile and, between equally rare kinds, a painted one and then the most central. That tie-break is a guess about you, which is what makes focal points hard to put into a theory.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
