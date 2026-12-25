'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { digits, factorial } from '@/lib/combinatorics/exact';
import { distanceFromUniform, perfectShuffle, riffle, risingSequences } from '@/lib/combinatorics/permutations';
import { makeRng, shuffled } from '@/lib/combinatorics/random';
import { DemoCallout, INK, drawAxes, drawCurve, disc, label, line, makePlot, several, tint, useCanvas, useSimLoop, useStill } from '../shared/kit';

type Kind = 'riffle' | 'out' | 'in';
interface Move {
  before: number[];
  after: number[];
  cut: number;
  from: number[];
}

/** A deck plotted card by card: old place across, new place down. Each riffle doubles the number of rising lines. */
export function RiffleShuffle() {
  const [size, setSize] = useState(52);
  const [kind, setKind] = useState<Kind>('riffle');
  const sorted = useMemo(() => Array.from({ length: size }, (_, i) => i), [size]);
  const rng = useRef(makeRng(77));
  // Two riffles in: four lines, still easy to see.
  const [deck, setDeck] = useState(() => riffle(riffle(sorted, rng.current).deck, rng.current).deck);
  const [times, setTimes] = useState(2);
  const [mixed, setMixed] = useState(false);
  const [kinds, setKinds] = useState<ReadonlySet<Kind>>(new Set(['riffle']));
  const [move, setMove] = useState<Move | null>(null);
  const [t, setT] = useState(0);
  const still = useStill();
  const box = useRef<HTMLDivElement>(null);

  const runs = useMemo(() => risingSequences(deck), [deck]);
  const runOf = useMemo(() => {
    const of = new Array<number>(deck.length).fill(0);
    runs.forEach((r, k) => r.forEach((c) => (of[c] = k)));
    return of;
  }, [runs, deck.length]);
  const curve = useMemo(() => Array.from({ length: 13 }, (_, k): [number, number] => [k, distanceFromUniform(size, k)]), [size]);

  useSimLoop((dt) => {
    const next = t + dt * 1.15;
    if (next < 1) setT(next);
    else {
      setT(0);
      setMove(null);
    }
  }, move !== null, box);

  const reset = (n = size) => {
    setSize(n);
    setDeck(Array.from({ length: n }, (_, i) => i));
    setTimes(0);
    setMixed(false);
    setKinds(new Set());
    setMove(null);
    setT(0);
  };
  const shuffle = () => {
    const r = kind === 'riffle' ? riffle(deck, rng.current) : perfectShuffle(deck, kind);
    if (!still) setMove({ before: deck, after: r.deck, cut: r.cut, from: r.from });
    setT(0);
    setDeck(r.deck);
    setTimes(times + 1);
    setKinds(new Set(kinds).add(kind));
  };

  const ref = useCanvas((ctx, w, h) => {
    const wide = w > 620;
    const side = wide ? h - 64 : Math.min(w - 56, h - 64);
    const left = wide ? 44 : (w - side) / 2 + 10;
    const top = 40;
    const n = deck.length;
    const step = side / n;
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, side, side);
    const at = (row: number) => top + (row + 0.5) * step;
    const shown = move ? move.before : deck;
    const goal = new Map(move?.after.map((c, i) => [c, i]));
    if (move) line(ctx, left - 10, top + move.cut * step, left + side + 10, top + move.cut * step, INK.point, 1.5, [5, 4]);
    // Lines joining the cards that are still in their old order.
    if (!move) for (const r of runs) {
      ctx.strokeStyle = tint(runOf[r[0]]);
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const rows = new Map(deck.map((c, i) => [c, i]));
      r.forEach((c, i) => (i ? ctx.lineTo(left + (c + 0.5) * step, at(rows.get(c)!)) : ctx.moveTo(left + (c + 0.5) * step, at(rows.get(c)!))));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const k = t * t * (3 - 2 * t);
    shown.forEach((c, i) => {
      const y = move ? at(i) + (at(goal.get(c)!) - at(i)) * k : at(i);
      const x = left + (c + 0.5) * step;
      const r = Math.max(2.4, Math.min(6, step * 0.55));
      ctx.fillStyle = move ? (i < move.cut ? INK.main : INK.other) : tint(runOf[c]);
      ctx.fillRect(x - r, y - r * 0.75, 2 * r, 1.5 * r);
    });
    label(ctx, 'card, by its place in the new deck →', left, top - 14, INK.dim);
    if (wide) {
      ctx.save();
      ctx.translate(left - 16, top + side / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'place now, from the top', 0, 0, INK.dim, 'center');
      ctx.restore();
    } else label(ctx, 'down: place now, from the top', left, top + side + 14, INK.dim);
    if (!wide) return;
    const plot = makePlot(w, h, [0, 12], [0, 1.02], { left: left + side + 66, right: 18, top: 40, bottom: 44 });
    drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10, 12], [0, 0.5, 1], { xLabel: 'riffles' });
    label(ctx, 'distance from well mixed', plot.left, 26, INK.text);
    drawCurve(ctx, plot, curve, INK.good, 2);
    curve.forEach(([x, y]) => disc(ctx, plot.x(x), plot.y(y), 3.5, INK.good));
    if (kinds.size === 1 && kinds.has('riffle') && !mixed && times <= 12) {
      disc(ctx, plot.x(times), plot.y(curve[times][1]), 7, INK.point);
      label(ctx, curve[times][1].toFixed(3), plot.x(times) + (times > 9 ? -10 : 12), plot.y(curve[times][1]) + (curve[times][1] > 0.9 ? 18 : -14), INK.point, times > 9 ? 'right' : 'left');
    }
  }, [deck, move, t, runs, curve, times, kinds, mixed]);

  const home = times > 0 && deck.every((c, i) => c === i);
  const pure = kinds.size === 1;
  const only = pure ? [...kinds][0] : null;
  const limit = 2 ** Math.min(times, 30);
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={ref} className="block h-[26rem] w-full sm:h-[28rem]" role="img" aria-label={`A deck of ${size} cards after ${several(times, 'shuffle')}, with ${several(runs.length, 'rising sequence')}`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={shuffle}>Shuffle once</ActionButton>
          <ActionButton onClick={() => reset()}>New deck</ActionButton>
          <ActionButton onClick={() => { reset(); setDeck(shuffled(size, rng.current)); setMixed(true); }}>A truly random order</ActionButton>
        </div>
        <OptionGroup aria-label="Kind of shuffle" value={kind} onValueChange={setKind} options={[{ value: 'riffle', label: 'Ordinary riffle' }, { value: 'out', label: 'Perfect, top card stays' }, { value: 'in', label: 'Perfect, top card goes second' }]} />
        <OptionGroup aria-label="Cards" value={size} onValueChange={reset} options={[{ value: 8, label: '8 cards' }, { value: 24, label: '24' }, { value: 52, label: '52' }]} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={times} label="shuffles so far" />
          <DemoStat value={runs.length} label={`rising sequences; ${Math.floor((size + 1) / 2)}${size % 2 ? '' : ' or ' + (size / 2 + 1)} is typical of a random order`} tone="cyan" />
          <DemoStat value={only === 'riffle' && !mixed ? distanceFromUniform(size, Math.min(times, 12)).toFixed(3) : '—'} label="distance from well mixed after this many riffles (1 is worst)" tone="teal" />
        </div>
        <DemoCallout>
          {mixed && times === 0
            ? `This order was picked evenly from all ${size}! of them, a number with ${digits(factorial(size))} digits. Its rising sequences are short and tangled.`
            : home
              ? `Back to the start after ${several(times, 'shuffle')}. ${only && only !== 'riffle' ? 'A perfect shuffle is no shuffle at all: it always returns.' : 'That is a rare piece of luck.'}`
              : times === 0
                ? 'A new deck is one rising line. Shuffle once and watch the cut (dashed) turn it into two.'
                : only === 'riffle' && !mixed
                  ? `One riffle at most doubles the number of rising sequences, so ${several(times, 'riffle')} can make no more than ${limit >= size ? `${size}, one for each card` : limit}. ${limit < size / 2 ? 'Far too few for this deck to be mixed yet: a random order has about half as many as it has cards.' : curve[Math.min(times, 12)][1] < 0.5 ? 'By the exact count of Bayer and Diaconis, the deck is now closer to mixed than not.' : 'By the exact count of Bayer and Diaconis, the order still gives itself away.'}`
                  : mixed
                    ? 'This deck began in a random order, and it is as random as before. No kind of shuffle can make a random order any less random.'
                  : !only
                    ? 'You have used more than one kind of shuffle. The exact distance is known for ordinary riffles alone, so it is not shown. The rising lines still show how much of the old order is left.'
                  : only === 'out' && size === 52
                    ? 'Eight perfect shuffles that keep the top card on top bring 52 cards back to their first order. Count along.'
                    : 'A perfect shuffle has no chance in it. Keep going and the deck must come back.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
