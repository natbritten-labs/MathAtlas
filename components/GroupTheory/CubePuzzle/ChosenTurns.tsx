'use client';

import React, { useMemo, useState } from 'react';
import { StabiliserChain, orbit } from '@/lib/group-theory/chain';
import { CORNERS, CUBE_ORDER, EDGES, FACES, SOLVED, movePerm, movesText, type Face, type Move } from '@/lib/group-theory/cube';
import { compose, identity, type Perm } from '@/lib/group-theory/perm';
import type { Link } from '@/lib/group-theory/layout';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LETTERS, OptionGroup, blend, count, label, listed, several, shade } from '../shared/kit';
import { GraphView } from '../shared/GraphView';
import { Space } from '../shared/Space';
import { drawGround } from '../shared/perspective';
import { CubeView, useCube } from './CubeView';

type Allowed = 0 | 1 | 2;
const PRESETS: { value: string; label: string; turns: Partial<Record<Face, Allowed>> }[] = [
  { value: 'two-half', label: 'U2 and R2', turns: { U: 2, R: 2 } },
  { value: 'slab', label: 'U2, D2, R2, L2', turns: { U: 2, D: 2, R: 2, L: 2 } },
  { value: 'two', label: 'U and R', turns: { U: 1, R: 1 } },
  { value: 'halves', label: 'All half-turns', turns: { U: 2, D: 2, R: 2, L: 2, F: 2, B: 2 } },
  { value: 'five', label: 'All but B', turns: { U: 1, D: 1, R: 1, L: 1, F: 1 } },
  { value: 'all', label: 'Everything', turns: { U: 1, D: 1, R: 1, L: 1, F: 1, B: 1 } },
];
const DRAWABLE = BigInt(200);
/** Corners first and then edges, so that the numbers read as corners and edges. */
const BASE = [...CORNERS, ...EDGES].map((p) => p.stickers[0]);

/** All the elements of a small group, with an arrow for each generator. */
export function listOut(gens: readonly Perm[]): { depth: number[]; links: Link[] } {
  const e = identity(48);
  const index = new Map([[e.join(), 0]]);
  const all = [e];
  const depth = [0];
  const links: Link[] = [];
  for (let i = 0; i < all.length; i++) gens.forEach((g, k) => {
    const q = compose(all[i], g);
    const key = q.join();
    let j = index.get(key);
    if (j === undefined) {
      j = all.length;
      index.set(key, j);
      all.push(q);
      depth.push(depth[i] + 1);
    }
    const twoWay = compose(g, g).every((v, x) => v === x);
    if (!twoWay || i < j) links.push([i, j, k]);
  });
  return { depth, links };
}

/** Choose which turns are allowed, and find the exact number of positions they can reach. */
export function ChosenTurns() {
  const [turns, setTurns] = useState<Partial<Record<Face, Allowed>>>(PRESETS[0].turns);
  const moves = useMemo(() => FACES.filter((f) => turns[f]).map((face): Move => ({ face, quarters: turns[face] === 2 ? 2 : 1 })), [turns]);
  const gens = useMemo(() => moves.map(movePerm), [moves]);
  const chain = useMemo(() => new StabiliserChain(48, gens, BASE), [gens]);
  const order = chain.order;
  const small = useMemo(() => (order <= DRAWABLE && order > BigInt(1) ? listOut(gens) : null), [order, gens]);
  const cube = useCube(SOLVED);
  // Places that a sticker can travel between share a colour.
  const orbits = useMemo(() => {
    const of = new Array<number>(48).fill(-1);
    const sizes: number[] = [];
    for (let i = 0; i < 48; i++) if (of[i] < 0) {
      const o = orbit(i, gens);
      if (o.length < 2) continue;
      o.forEach((j) => (of[j] = sizes.length));
      sizes.push(o.length);
    }
    return { of, sizes };
  }, [gens]);
  const factors = chain.orbits.map((o) => o.size);
  const same = PRESETS.find((p) => FACES.every((f) => (p.turns[f] ?? 0) === (turns[f] ?? 0)));

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <CubeView
          cube={cube}
          locked
          spin={0.3}
          height={380}
          label={`A cube coloured by where stickers can go. The allowed turns split them into ${orbits.sizes.length} sets.`}
          look={{ colour: (p) => (p < 48 && orbits.of[p] >= 0 ? shade(orbits.of[p], Math.max(12, orbits.sizes.length)) : null), fade: (p) => (p < 48 && orbits.of[p] >= 0 ? 0 : 0.9) }}
        />
        {small ? (
          <GraphView
            id={movesText(moves)}
            n={small.depth.length}
            links={small.links}
            twoWay={moves.map((m) => m.quarters === 2)}
            height={380}
            label={`All ${small.depth.length} positions, joined by the allowed turns.`}
            colour={(i) => (i === 0 ? INK.home : blend(INK.chosen, INK.result, small.depth[i] / Math.max(...small.depth)))}
          />
        ) : (
          <Space
            still
            height={380}
            label={factors.length ? `The order as a product: ${factors.join(' times ')}.` : 'No turns are allowed.'}
            draw={(ctx, view) => {
              drawGround(ctx, view);
              const { width: w, height: h } = view;
              const n = factors.length;
              label(ctx, 'choices left for each piece in turn', w / 2, 22, INK.dim, 'center', '13px ui-sans-serif, system-ui, sans-serif');
              const [x0, y0] = [24, h - 40];
              const dx = (w - 48) / Math.max(n, 8);
              factors.forEach((f, i) => {
                const tall = ((y0 - 62) * f) / 24;
                ctx.fillStyle = shade(i, 12);
                ctx.beginPath();
                ctx.roundRect(x0 + i * dx + 2, y0 - tall, dx - 4, tall, 4);
                ctx.fill();
                label(ctx, String(f), x0 + (i + 0.5) * dx, y0 - tall - 11, INK.text, 'center', `600 ${Math.min(14, dx * 0.62).toFixed(0)}px ui-sans-serif, system-ui, sans-serif`);
              });
              label(ctx, 'corners first, then edges', w / 2, h - 18, INK.dim, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            }}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Example" options={PRESETS.map(({ value, label: l }) => ({ value, label: l }))} value={same?.value ?? ''} onValueChange={(v) => setTurns(PRESETS.find((p) => p.value === v)!.turns)} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          {FACES.map((f, i) => (
            <div key={f} className="flex items-center gap-2">
              <span className="w-4 font-mono text-sm font-semibold" style={{ color: turns[f] ? LETTERS[moves.findIndex((m) => m.face === f) % LETTERS.length] : undefined }}>{f}</span>
              <OptionGroup aria-label={`Turns of ${['the top', 'the right', 'the front', 'the bottom', 'the left', 'the back'][i]}`} options={[{ value: 0 as Allowed, label: 'No' }, { value: 2 as Allowed, label: `${f}2` }, { value: 1 as Allowed, label: f }]} value={turns[f] ?? 0} onValueChange={(v) => setTurns({ ...turns, [f]: v })} />
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DemoStat value={count(order)} label={order === BigInt(1) ? 'position' : 'positions within reach'} />
          <DemoStat value={order === CUBE_ORDER ? 'all of them' : `1 in ${count(CUBE_ORDER / order)}`} label="of all the positions of the cube" />
        </div>
        <DemoCallout>
          {moves.length === 0 ? 'With no turns allowed, the cube stays as it is.' : (
            <>
              <strong>{listed(movesText(moves).split(' '))}</strong> {moves.length === 1 ? 'generates' : 'generate'} a group of order {factors.length > 1 ? `${factors.join(' × ')} = ` : ''}{count(order)}. {small ? `That is few enough to draw every position, with the solved cube in white.` : 'That is too many to draw. Instead, fix the pieces one at a time, and multiply the number of places each still has to go.'}{' '}
              {order === CUBE_ORDER && moves.length < 6 ? 'That is every position: a turn of the sixth face can be made from the other five.' : `Stickers of one colour can change places with one another. ${orbits.of.filter((o) => o < 0).length ? `${several(orbits.of.filter((o) => o < 0).length, 'sticker')} never ${orbits.of.filter((o) => o < 0).length === 1 ? 'moves' : 'move'}.` : ''}`}
            </>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
