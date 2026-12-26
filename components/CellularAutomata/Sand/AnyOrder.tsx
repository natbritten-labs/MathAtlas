'use client';

import React, { useMemo, useState } from 'react';
import { copyPile, fourOrMore, newPile, samePile, settle, settleShuffled, toppleOnce, type Pile } from '@/lib/cellular-automata/sandpile';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Stats, count, several, useTick } from '../shared/Kit';
import { paintSand } from './colours';

const N = 6;
const startPile = (seed: number): Pile => {
  const random = mulberry(seed);
  const p = newPile(N, N);
  for (let i = 0; i < N * N; i++) p.grains[i] = 1 + Math.floor(random() * 3);
  p.grains[2 * N + 2] = 13;
  p.grains[3 * N + 4] = 10;
  return p;
};

export function AnyOrder() {
  const [seed, setSeed] = useState(1);
  const start = useMemo(() => startPile(seed), [seed]);
  const [mine, setMine] = useState(() => ({ pile: copyPile(startPile(1)), counts: new Uint32Array(N * N), steps: 0 }));
  const [other, setOther] = useState(1);
  const [, redraw] = useTick();
  const theirs = useMemo(() => {
    const pile = copyPile(start);
    return { pile, ...settleShuffled(pile, other) };
  }, [start, other]);
  const total = useMemo(() => settle(copyPile(start)).topplings, [start]);
  const topple = (i: number) => {
    if (mine.pile.grains[i] < 4) return;
    const counts = mine.counts.slice();
    const pile = copyPile(mine.pile);
    toppleOnce(pile, [i], counts);
    setMine({ pile, counts, steps: mine.steps + 1 });
  };
  const restart = (s: number) => {
    setSeed(s);
    setMine({ pile: copyPile(startPile(s)), counts: new Uint32Array(N * N), steps: 0 });
  };
  const left = fourOrMore(mine.pile);
  const done = !left.length;
  const numbers = (pile: Pile, counts: Uint32Array, tall: boolean) => (ctx: CanvasRenderingContext2D, cell: number) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    pile.grains.forEach((g, i) => {
      const [x, y] = [((i % N) + 0.5) * cell, (Math.floor(i / N) + 0.5) * cell];
      ctx.fillStyle = g >= 2 ? '#0a0a1a' : '#e2e8f0';
      ctx.font = `600 ${Math.round(Math.min(26, cell * 0.42))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText(String(g), x, y - cell * 0.1);
      ctx.font = `${Math.max(10, Math.round(cell * 0.2))}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText(counts[i] ? `×${counts[i]}` : '', x, y + cell * 0.3);
      if (tall && g >= 4) {
        ctx.strokeStyle = INK.warn;
        ctx.lineWidth = 3;
        ctx.strokeRect((i % N) * cell + 2, Math.floor(i / N) * cell + 2, cell - 4, cell - 4);
      }
    });
    ctx.textBaseline = 'alphabetic';
  };
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 min-[360px]:grid-cols-2" style={{ background: INK.background }}>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Your order. Tap a square with a red frame.</p>
          <CellBoard width={N} height={N} read={() => mine.pile.grains} colours={paintSand} redraw={mine} label="Your table of sand, six by six squares" onPaint={(x, y, first) => { if (first) topple(y * N + x); }} overlay={numbers(mine.pile, mine.counts, true)} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">The same start, toppled in a random order</p>
          <CellBoard width={N} height={N} read={() => theirs.pile.grains} colours={paintSand} redraw={theirs} label="The same table after toppling in a random order" overlay={numbers(theirs.pile, theirs.counts, false)} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done} onClick={() => topple(left[Math.floor(mulberry(mine.steps * 77 + seed)() * left.length)])}>Topple one for me</ActionButton>
          <ActionButton disabled={done} onClick={() => {
            const pile = copyPile(mine.pile);
            const counts = mine.counts.slice();
            const a = settle(pile, left, counts);
            setMine({ pile, counts, steps: mine.steps + a.topplings });
          }}>Finish</ActionButton>
          <ActionButton onClick={() => restart(seed)}>Back to the start</ActionButton>
          <ActionButton onClick={() => { setOther(other + 1); redraw(); }}>Another random order</ActionButton>
          <ActionButton onClick={() => restart(seed + 1)}>New sand</ActionButton>
        </div>
        <Stats>
          <DemoStat value={count(mine.steps)} label="topplings in your order" />
          <DemoStat value={count(theirs.topplings)} label="in the random order" />
        </Stats>
        <DemoCallout>
          {done
            ? samePile(mine.pile, theirs.pile)
              ? `Both tables are the same, and it took ${total} topplings either way. Even the number of times each square toppled, written below the grains, agrees.`
              : 'The two tables differ.'
            : `${several(left.length, 'square')} can topple now. Choose any of them. You might expect the order to matter.`}
        </DemoCallout>
        <DemoNote>The large number is the grains on a square, the small one how often it has toppled.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
