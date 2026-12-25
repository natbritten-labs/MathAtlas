'use client';

import React, { useMemo, useState } from 'react';
import { CORNERS, EDGES, SOLVED, STICKERS, canBeSolved, faults, fromPieces, toPieces, type Pieces } from '@/lib/group-theory/cube';
import { solve } from '@/lib/group-theory/cube-solver';
import { compose, identity, inverse, isIdentity, shuffled, type Perm } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, count, several } from '../shared/kit';
import { CubeView, useCube } from './CubeView';

const whole = (): Pieces => ({ cp: identity(8), co: new Array<number>(8).fill(0), ep: identity(12), eo: new Array<number>(12).fill(0) });
export const atRandom = (random: () => number): Pieces => ({
  cp: shuffled(8, random), co: identity(8).map(() => Math.floor(random() * 3) % 3), ep: shuffled(12, random), eo: identity(12).map(() => Math.floor(random() * 2) % 2),
});
/** The smallest damage with the same faults: a corner twisted, an edge flipped, two edges exchanged. */
export function remainder(q: Pieces): Perm {
  const f = faults(q);
  const r = whole();
  r.co[0] = f.corners;
  r.eo[2] = f.edges;
  if (f.parity) [r.ep[0], r.ep[1]] = [1, 0];
  return fromPieces(r);
}
/** Turns that bring a cube as near to solved as turns can, leaving only the remainder. */
export const asFarAsItGoes = (p: Perm, budget: number) => solve(compose(inverse(remainder(toPieces(p)!)), p), budget);

const pieceAt = (place: number) => {
  const c = CORNERS.findIndex((q) => q.stickers.includes(place));
  return c >= 0 ? { corner: true, i: c } : { corner: false, i: EDGES.findIndex((q) => q.stickers.includes(place)) };
};
const TWISTED = (() => {
  const q = whole();
  q.co[0] = 1;
  return fromPieces(q);
})();

/** Pull the pieces out and put them back however you like. Only one way in twelve leaves a cube that turns can solve. */
export function TakenApart() {
  const [held, setHeld] = useState<number | null>(null);
  const [thinking, setThinking] = useState(false);
  const [rate, setRate] = useState(5);
  const [tally, setTally] = useState<number[]>(() => new Array<number>(12).fill(0));
  const cube = useCube(TWISTED, { rate });
  const { state } = cube;
  const q = useMemo(() => toPieces(state)!, [state]);
  const f = faults(q);
  const good = canBeSolved(q);
  const nearest = useMemo(() => remainder(q), [q]);
  const stuck = state.every((v, i) => v === nearest[i]);
  const cell = f.corners * 4 + f.edges * 2 + f.parity;
  const trials = tally.reduce((a, b) => a + b, 0);
  const busy = thinking || cube.waiting > 0;
  const put = (n: Pieces) => {
    setHeld(null);
    cube.put(fromPieces(n));
  };
  const copy = (): Pieces => ({ cp: [...q.cp], co: [...q.co], ep: [...q.ep], eo: [...q.eo] });
  const picked = held === null ? null : pieceAt(held);
  const tap = (place: number) => {
    if (place >= 48 || busy) return;
    const b = pieceAt(place);
    if (picked && picked.corner === b.corner && picked.i !== b.i) {
      const n = copy();
      const [which, twist] = b.corner ? [n.cp, n.co] : [n.ep, n.eo];
      [which[picked.i], which[b.i]] = [which[b.i], which[picked.i]];
      [twist[picked.i], twist[b.i]] = [twist[b.i], twist[picked.i]];
      put(n);
    } else setHeld(picked && picked.corner === b.corner && picked.i === b.i ? null : place);
  };
  const reassemble = (times: number) => {
    const add = new Array<number>(12).fill(0);
    let last = whole();
    for (let k = 0; k < times; k++) {
      last = atRandom(Math.random);
      const g = faults(last);
      add[g.corners * 4 + g.edges * 2 + g.parity]++;
    }
    setTally((t) => t.map((v, i) => v + add[i]));
    put(last);
  };
  const wrong = [
    f.corners ? `the corner twists add up to ${f.corners === 1 ? 'a third of a turn' : 'two thirds of a turn'}` : '',
    f.edges ? 'an odd number of edges are flipped' : '',
    f.parity ? 'the pieces are an odd number of swaps from home' : '',
  ].filter(Boolean);

  return (
    <DemoFrame>
      <CubeView
        cube={cube}
        height={400}
        label={`A cube put back together. ${good ? 'Turns can solve it.' : 'Turns cannot solve it.'} Tap a piece to hold it, then another of the same kind to exchange them.`}
        onPick={tap}
        look={{ fade: (p) => (picked && !(p < 48 && pieceAt(p).corner === picked.corner && pieceAt(p).i === picked.i) ? 0.6 : 0) }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={busy || stuck} onClick={() => {
            setHeld(null);
            cube.finish();
            setThinking(true);
            setTimeout(() => {
              const s = asFarAsItGoes(cube.now.current!, 60_000);
              setThinking(false);
              if (s) cube.play(s.moves);
            }, 40);
          }}>{thinking ? 'Searching…' : 'Solve as far as turns can'}</ActionButton>
          <ActionButton disabled={busy || !picked} onClick={() => {
            if (!picked) return;
            const n = copy();
            if (picked.corner) n.co[picked.i] = (n.co[picked.i] + 1) % 3;
            else n.eo[picked.i] = (n.eo[picked.i] + 1) % 2;
            put(n);
          }}>{picked && !picked.corner ? 'Flip this edge' : 'Twist this corner'}</ActionButton>
          <ActionButton disabled={busy} onClick={() => reassemble(1)}>Reassemble at random</ActionButton>
          <ActionButton disabled={busy} onClick={() => reassemble(1000)}>A thousand times</ActionButton>
          <ActionButton disabled={busy} onClick={() => put(toPieces(SOLVED)!)}>Whole again</ActionButton>
          <OptionGroup aria-label="Speed" options={[{ value: 2, label: 'Slow' }, { value: 5, label: 'Steady' }, { value: 12, label: 'Fast' }]} value={rate} onValueChange={setRate} />
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">The twelve kinds of cube. Turns never leave the box you are in.</p>
          <div className="grid grid-cols-4 gap-1.5 text-center text-xs sm:grid-cols-6">
            {tally.map((n, i) => (
              <div key={i} aria-current={i === cell} className={`rounded-md border px-1 py-1.5 ${i === cell ? (good ? 'border-teal-500 bg-teal-500/20 font-semibold' : 'border-rose-500 bg-rose-500/20 font-semibold') : 'border-border'}`}>
                <span className="block">{i === 0 ? 'solvable' : [Math.floor(i / 4) ? `twist ${Math.floor(i / 4)}` : '', i & 2 ? 'flip' : '', i & 1 ? 'swap' : ''].filter(Boolean).join(', ')}</span>
                <span className="block font-mono text-muted-foreground">{count(n)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={good ? 'yes' : 'no'} label="can turns solve it?" alarming={!good} />
          <DemoStat value={trials ? `${count(tally[0])} of ${count(trials)}` : 'none tried'} label={trials ? `solvable; one in twelve would be ${(trials / 12).toFixed(trials < 120 ? 1 : 0)}` : 'random reassemblies'} />
        </div>
        <DemoCallout>
          {isIdentity(state) ? 'Whole and solved. Hold a piece and twist it, or exchange it with another, and see which box you land in.' : good ? 'Nothing is wrong with this one: turns can solve it.' : <>Turns cannot solve this cube: {wrong.join(', and ')}. {stuck ? 'This is as near to solved as turns can bring it.' : 'No turn changes any of that.'}</>}
          {picked && ` You are holding ${picked.corner ? 'a corner' : 'an edge'}, ${(picked.corner ? CORNERS : EDGES)[picked.i].stickers.map((s) => STICKERS[s].face).join('')}. Tap another ${picked.corner ? 'corner' : 'edge'} to exchange them.`}
          {trials >= 1000 && ` After ${several(trials, 'random reassembly', 'random reassemblies')}, all twelve boxes have filled about equally.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
