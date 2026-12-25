'use client';

import React, { useState } from 'react';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, PixelSvg, plural, Stat, Verdict } from '../shared/Kit';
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
  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={304} label={`After ${moves.length} numbers there are ${free} free ones and ${moves.length} are demanded, so the balance is ${balance}`}>
          {(w) => {
            const [left, right, base] = [20, w - 20, 170];
            const step = Math.min(58, (right - left) / Math.max(w < 480 ? 7 : 12, moves.length));
            const y = (b: number) => base - (b * (base - 34)) / top;
            const box = Math.min(34, (right - left) / Math.max(12, free, moves.length));
            const r = Math.min(13, step * 0.46);
            const at = (k: number) => left + step * (k + 0.5);
            const row = (n: number, colour: string, name: string, at0: number, edge: number) => (
              <g>
                <text x={left} y={at0 - 6} fontSize={12} fill={INK.text}>{name}: {n}</text>
                {Array.from({ length: n }, (_, k) => <rect key={k} x={left + k * box} y={at0} width={box - 2} height={20} rx={3} fill={k < edge ? colour : INK.good} />)}
              </g>
            );
            return (
              <g>
                <text x={left} y={14} fontSize={12} fill={INK.text}>balance</text>
                <rect x={left} y={base} width={right - left} height={34} fill={INK.bad} opacity={0.16} />
                <text x={w / 2} y={base + 28} fontSize={12} textAnchor="middle" fill={INK.bad}>below 0: against Schanuel</text>
                {Array.from({ length: top }, (_, b) => <g key={b}><line x1={left} x2={right} y1={y(b)} y2={y(b)} stroke={INK.slate} strokeWidth={b ? 0.6 : 1.5} opacity={b ? 0.5 : 1} /><text x={left - 5} y={y(b) + 4} fontSize={11} textAnchor="end" fill={INK.dim}>{b}</text></g>)}
                <polyline points={[[left, y(0)], ...track.flatMap((t, k) => [[at(k), y(k ? track[k - 1].balance : 0)], [at(k), y(t.balance)], [at(k) + step / 2, y(t.balance)]])].map((p) => p.join(',')).join(' ')} fill="none" stroke={INK.path} strokeWidth={3} strokeLinejoin="round" />
                {track.map((t, k) => (
                  <g key={k}>
                    <circle cx={at(k)} cy={y(t.balance)} r={r} fill={t.free === 2 ? INK.good : t.free === 1 ? INK.free : INK.other} />
                    <text x={at(k)} y={y(t.balance) + 4} fontSize={11.5} fontWeight={700} textAnchor="middle" fill={INK.background}>{t.free === 2 ? '+1' : t.free === 1 ? '0' : '−1'}</text>
                  </g>
                ))}
                {refused && <text x={right} y={14} fontSize={12} textAnchor="end" fill={INK.bad}>refused</text>}
                {row(free, INK.free, 'Free numbers', 234, moves.length)}
                {row(moves.length, INK.input, 'What Schanuel demands', 278, Infinity)}
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.good, 'brings two free numbers'], [INK.free, 'brings one'], [INK.other, 'brings none'], [INK.input, 'demanded: one for each pair']]} />
      </Board>
      <DemoControls>
        <p className="text-sm text-muted-foreground">Add a number z, together with e<sup>z</sup>. “Old” means algebraic over what you already have.</p>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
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
