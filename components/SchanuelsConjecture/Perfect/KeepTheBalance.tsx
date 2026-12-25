'use client';

import React, { useState } from 'react';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, plural, Stat, Verdict } from '../shared/Kit';
import { INK } from '../shared/palette';

const MOVES = [
  { id: 'first', free: 1, title: <>z old, e<sup>z</sup> new</>, like: <>like 1 and <i>e</i></> },
  { id: 'second', free: 1, title: <>z new, e<sup>z</sup> old</>, like: <>like log 2 and 2</> },
  { id: 'both', free: 2, title: <>both new</>, like: <>like π and <i>e</i><sup>π</sup></> },
  { id: 'tied', free: 1, title: <>new, but tied: e<sup>z</sup> = z</>, like: <>like 0.318… + 1.337…i</> },
  { id: 'none', free: 0, title: <>both old</>, like: <>like iπ and −1, once π is there</> },
] as const;
type Move = (typeof MOVES)[number]['id'];
const START: Move[] = ['first', 'both', 'none', 'tied'];
const LIMIT = 14;

/** Build an exponential field one number at a time, never letting the balance fall below 0. */
export function KeepTheBalance() {
  const [moves, setMoves] = useState<Move[]>(START);
  const [refused, setRefused] = useState(false);
  let [free, balance] = [0, 0];
  const track = moves.map((id) => {
    const m = MOVES.find((x) => x.id === id)!;
    free += m.free;
    balance += m.free - 1;
    return { id, free: m.free, balance };
  });
  const add = (id: Move) => {
    const change = MOVES.find((m) => m.id === id)!.free - 1;
    if (balance + change < 0) return setRefused(true);
    setRefused(false);
    setMoves([...moves, id]);
  };
  const top = Math.max(3, ...track.map((t) => t.balance)) + 1;
  const [W, H, base] = [360, 194, 150];
  const step = Math.min(44, (W - 40) / Math.max(6, moves.length));
  const y = (b: number) => base - (b * (base - 26)) / top;
  return (
    <DemoFrame>
      <Board>
        <div className="mx-auto w-full max-w-xl">
          <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`After ${moves.length} numbers the balance is ${balance}`}>
            <text x={20} y={14} fontSize={12} fill={INK.text}>balance</text>
            <rect x={20} y={base} width={W - 40} height={38} fill={INK.bad} opacity={0.16} />
            <text x={W / 2} y={base + 28} fontSize={12} textAnchor="middle" fill={INK.bad}>below 0: against Schanuel</text>
            <line x1={20} x2={W - 20} y1={base} y2={base} stroke={INK.slate} strokeWidth={1.5} />
            <polyline points={[[20, y(0)], ...track.flatMap((t, k) => [[20 + step * (k + 0.5), y(k ? track[k - 1].balance : 0)], [20 + step * (k + 0.5), y(t.balance)], [20 + step * (k + 1), y(t.balance)]])].map((p) => p.join(',')).join(' ')} fill="none" stroke={INK.path} strokeWidth={3} strokeLinejoin="round" />
            {track.map((t, k) => (
              <g key={k}>
                <circle cx={20 + step * (k + 0.5)} cy={y(t.balance)} r={11} fill={t.free === 2 ? INK.good : t.free === 1 ? INK.free : INK.other} />
                <text x={20 + step * (k + 0.5)} y={y(t.balance) + 4} fontSize={11.5} fontWeight={700} textAnchor="middle" fill={INK.background}>{t.free === 2 ? '+1' : t.free === 1 ? '0' : '−1'}</text>
              </g>
            ))}
            {refused && <text x={W - 20} y={14} fontSize={12} textAnchor="end" fill={INK.bad}>refused</text>}
          </svg>
        </div>
        <Key items={[[INK.good, 'brings two free numbers'], [INK.free, 'brings one'], [INK.other, 'brings none']]} />
      </Board>
      <DemoControls>
        <p className="text-sm text-muted-foreground">Add a number z, together with e<sup>z</sup>. “Old” means algebraic over what you already have.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {MOVES.map((m) => (
            <button key={m.id} type="button" disabled={moves.length >= LIMIT} onClick={() => add(m.id)} className="min-h-11 rounded-md border px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-40">
              <span className="block font-semibold">{m.title}</span>
              <span className="block text-xs text-muted-foreground">{m.like}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setMoves(moves.slice(0, -1)), setRefused(false))} disabled={!moves.length}>Undo</ActionButton>
          <ActionButton onClick={() => (setMoves([]), setRefused(false))} disabled={!moves.length}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={`${free}`} label="free numbers" />
          <Stat value={`${moves.length}`} label="independent z" />
          <Stat value={`${balance}`} label="balance: the difference" />
        </div>
        <DemoCallout>
          {refused ? (
            <><Verdict good={false}>Not allowed.</Verdict> A pair that brings nothing new would push the balance below 0. First bring in a pair with two free numbers.</>
          ) : moves.length >= LIMIT ? (
            <>The picture is full. Zilber’s construction goes on like this forever.</>
          ) : !moves.length ? (
            <>Start with nothing but algebraic numbers. Which pairs may come first?</>
          ) : balance === 0 ? (
            <><Verdict good={null}>The balance is 0.</Verdict> The {plural(moves.length, 'pair')} {moves.length === 1 ? 'has' : 'have'} just as many free numbers as Schanuel demands. The next pair must bring at least one.</>
          ) : (
            <><Verdict good>There is room to spare.</Verdict> With a balance of {balance}, you can afford {balance === 1 ? 'one pair' : `${balance} pairs`} with nothing new, like iπ and −1 after π.</>
          )}
        </DemoCallout>
        <DemoNote>Each new z has to be independent of the earlier ones over the fractions. Schanuel’s conjecture says exactly that the balance is never negative, for any list. The full construction also watches every part of the list, not only the whole.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
