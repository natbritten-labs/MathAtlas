'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { dyadic, hackenbush, standing, type Colour, type Drawing } from '@/lib/game-theory/numbers';
import { Board, Caption, Key, PixelSvg } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Edges with the places of their points, in tenths of a small canvas; y counts up from the ground. */
interface Picture { name: string; points: readonly (readonly [number, number])[]; edges: readonly (readonly [number, number, Colour])[] }
const stalks = (list: readonly (readonly Colour[])[]): Pick<Picture, 'points' | 'edges'> => {
  const points: [number, number][] = [[0, 0]];
  const edges: [number, number, Colour][] = [];
  list.forEach((s, k) => s.forEach((c, i) => {
    points.push([(k + 1) / (list.length + 1), (i + 1) / 5]);
    edges.push([i === 0 ? 0 : points.length - 2, points.length - 1, c]);
  }));
  return { points, edges };
};
const PICTURES = {
  halves: { name: 'Two halves', ...stalks([['blue', 'red'], ['red'], ['blue', 'red']]) },
  mixed: { name: 'Three stalks', ...stalks([['blue', 'red', 'red'], ['red', 'blue'], ['blue', 'red', 'blue']]) },
  house: {
    name: 'A house',
    points: [[0, 0], [0.3, 0.42], [0.7, 0.42], [0.5, 0.72], [0.5, 0.95]],
    edges: [[0, 1, 'blue'], [0, 2, 'red'], [1, 2, 'blue'], [1, 3, 'red'], [2, 3, 'blue'], [3, 4, 'red']],
  },
} as const satisfies Record<string, Picture>;
type Name = keyof typeof PICTURES | 'own';
const PAINT = { blue: INK.you, red: INK.bad };

/** Red-blue Hackenbush: you cut blue edges, the computer cuts red ones, and what no longer reaches the ground falls. */
export function CutTheStalks() {
  const [name, setName] = useState<Name>('halves');
  const [own, setOwn] = useState<readonly Colour[]>(['blue', 'red', 'blue']);
  const picture: Picture = useMemo(() => (name === 'own' ? { name: 'Your own', ...stalks([own]) } : PICTURES[name]), [name, own]);
  const drawing: Drawing = useMemo(() => ({ edges: picture.edges.map(([from, to, colour]) => ({ from, to, colour })) }), [picture]);
  const value = useMemo(() => hackenbush(drawing), [drawing]);
  const full = 2 ** drawing.edges.length - 1;
  const [state, setState] = useState<{ set: number; said: string; turn: 'you' | 'red'; over: 'you' | 'red' | null }>({ set: 0b11111, said: '', turn: 'you', over: null });
  const [shown, setShown] = useState(true);
  const { set, said, over } = state;
  const count = (s: number, c: Colour) => drawing.edges.filter((e, i) => (s >> i) & 1 && e.colour === c).length;
  const redMoves = (s: number, before: string): typeof state => {
    if (count(s, 'red') === 0) return { set: s, said: before, turn: 'red', over: 'you' };
    // Red looks for the cut that leaves the lowest value.
    const best = drawing.edges.map((e, i) => ({ i, v: e.colour === 'red' && (s >> i) & 1 ? value(s & ~(1 << i)) : Infinity })).reduce((a, b) => (b.v < a.v ? b : a));
    const next = standing(drawing, s & ~(1 << best.i));
    const fell = count(s, 'red') + count(s, 'blue') - count(next, 'red') - count(next, 'blue') - 1;
    return { set: next, said: `Red cut an edge${fell ? ` and ${fell} more fell` : ''}.`, turn: 'you', over: count(next, 'blue') === 0 ? 'red' : null };
  };
  const cut = (i: number) => { if (!over && drawing.edges[i].colour === 'blue' && (set >> i) & 1) setState(redMoves(standing(drawing, set & ~(1 << i)), '')); };
  const begin = (s: number, first: boolean, d: Drawing = drawing) => {
    const blue = d.edges.some((e) => e.colour === 'blue');
    setState(first ? { set: s, said: '', turn: 'you', over: blue ? null : 'red' } : redMoves(s, ''));
  };
  const change = (n: Name, stalk = own) => {
    setName(n);
    setOwn(stalk);
    const edges = n === 'own' ? stalk.map((colour, i) => ({ from: i, to: i + 1, colour })) : PICTURES[n].edges.map(([from, to, colour]) => ({ from, to, colour }));
    begin(2 ** edges.length - 1, true, { edges });
  };
  const v = value(set);
  const bestCut = drawing.edges.flatMap((e, i) => (e.colour === 'blue' && (set >> i) & 1 ? [value(set & ~(1 << i))] : []));

  return (
    <DemoFrame>
      <Board>
        <Caption>You cut blue edges and the computer cuts red ones, in turn. Anything no longer joined to the ground falls. Whoever has nothing to cut loses. Press a blue edge.</Caption>
        <PixelSvg height={250} label={`Hackenbush position worth ${dyadic(v)} to blue.`}>
          {(w, h) => {
            const ground = h - 24;
            const at = (p: number): [number, number] => [picture.points[p][0] * w, ground - picture.points[p][1] * (h - 44)];
            return (
              <>
                {drawing.edges.map((e, i) => {
                  const there = (set >> i) & 1;
                  const end = at(e.to);
                  // An edge from the ground rises straight up to its other end.
                  const from = e.from === 0 ? [end[0], ground] : at(e.from);
                  const mine = e.colour === 'blue' && there && !over;
                  return (
                    <g key={i} role={mine ? 'button' : undefined} tabIndex={mine ? 0 : undefined} aria-label={mine ? `Cut blue edge ${i + 1}` : undefined} onClick={() => cut(i)} onKeyDown={(k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); cut(i); } }} style={{ cursor: mine ? 'pointer' : 'default' }} className="focus-visible:outline-2 focus-visible:outline-yellow-300">
                      <line x1={from[0]} y1={from[1]} x2={end[0]} y2={end[1]} stroke="transparent" strokeWidth={34} />
                      <line x1={from[0]} y1={from[1]} x2={end[0]} y2={end[1]} stroke={there ? PAINT[e.colour] : INK.faint} strokeWidth={there ? 8 : 1.5} strokeLinecap="round" strokeDasharray={there ? undefined : '2 6'} />
                    </g>
                  );
                })}
                {picture.points.slice(1).map((_, k) => { const p = at(k + 1); return drawing.edges.some((e, i) => (set >> i) & 1 && (e.to === k + 1 || e.from === k + 1)) && <circle key={k} cx={p[0]} cy={p[1]} r={5} fill={INK.text} />; })}
                <line x1={8} x2={w - 8} y1={ground} y2={ground} stroke={INK.good} strokeWidth={4} />
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.you, 'blue: yours to cut'], [INK.bad, 'red: the computer’s'], [INK.good, 'the ground']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Picture" value={name} onValueChange={(n) => change(n)} options={[...(Object.keys(PICTURES) as (keyof typeof PICTURES)[]).map((k) => ({ value: k as Name, label: PICTURES[k].name })), { value: 'own' as Name, label: 'Your own stalk' }]} />
        {name === 'own' && (
          <div className="flex flex-wrap gap-2">
            <ActionButton disabled={own.length >= 5} onClick={() => change('own', [...own, 'blue'])}>Add blue on top</ActionButton>
            <ActionButton disabled={own.length >= 5} onClick={() => change('own', [...own, 'red'])}>Add red on top</ActionButton>
            <ActionButton disabled={own.length <= 1} onClick={() => change('own', own.slice(0, -1))}>Take the top off</ActionButton>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={over !== null} onClick={() => begin(full, true)}>Again, you start</ActionButton>
          <ActionButton onClick={() => begin(full, false)}>Again, red starts</ActionButton>
          <ToggleButton pressed={shown} onPressedChange={setShown}>Show the value</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={shown ? dyadic(v) : 'hidden'} label="moves blue is ahead by" tone={v > 0 ? 'blue' : v < 0 ? 'rose' : 'amber'} />
          <DemoStat value={shown && !over && bestCut.length ? dyadic(Math.max(...bestCut)) : '–'} label="after your best cut" />
        </div>
        <DemoCallout tone={over === 'you' ? 'emerald' : over === 'red' ? 'rose' : undefined}>
          {said}{' '}
          {over === 'you'
            ? 'Red has nothing left to cut, so you win.'
            : over === 'red'
              ? 'You have nothing left to cut, so red wins.'
              : v > 0
                ? `It is your turn, and the position is worth ${dyadic(v)} to you. Blue can win whoever starts, but a careless cut can throw that away.`
                : v < 0
                  ? `The position is worth ${dyadic(v)}, below zero. Red wins with good play, whoever starts.`
                  : 'The position is worth exactly 0, which means that whoever has to move loses. It is your move.'}{' '}
          {name === 'halves' && set === full ? 'A blue edge with a red one on top is worth half a move: two of them together balance one red edge.' : ''}
        </DemoCallout>
        <DemoNote>John Conway showed that every red and blue picture of this kind is worth a definite number of moves to blue, and that side by side the numbers simply add. The computer finds each value from the best cut for each side.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
