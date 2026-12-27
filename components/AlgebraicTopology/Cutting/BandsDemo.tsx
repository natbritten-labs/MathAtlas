'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { eulerOf, groupName, homology, wordComplex } from '@/lib/algebraic-topology/algebra';
import { Callout, INK, Key, LETTER, Legend, Pair, Panel, Scene3, signed, wordText, type Shape3 } from '../shared/kit';
import { tube, type Face3 } from '../shared/draw';

type Id = 'disc' | 'mobius' | 'handle' | 'klein';
/** Pieces with a single rim. The word says how the rim runs through the loops of the piece. */
const PARTS: Record<Id, { name: string; letters: number; word: number[] }> = {
  disc: { name: 'Disc', letters: 0, word: [] },
  mobius: { name: 'Möbius band', letters: 1, word: [1, 1] },
  handle: { name: 'Torus with a hole', letters: 2, word: [1, 2, -1, -2] },
  klein: { name: 'Klein bottle with a hole', letters: 2, word: [1, 2, 1, -2] },
};
const grid = (m: number, n: number, f: (u: number, v: number) => number[], colour: string, alpha = 0.85): Face3[] => {
  const e = 1e-3;
  const at = (i: number, j: number) => f(i / m, j / n);
  const normal = (i: number, j: number) => {
    const [u, v] = [i / m, j / n];
    const [a, b, c, d] = [f(u + e, v), f(u - e, v), f(u, v + e), f(u, v - e)];
    const [x, y] = [a.map((t, k) => t - b[k]), c.map((t, k) => t - d[k])];
    const q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const l = Math.hypot(...q) || 1;
    return q.map((t) => t / l);
  };
  return Array.from({ length: m * n }, (_, k) => {
    const [i, j] = [Math.floor(k / n), k % n];
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    return { loop: c.map(([a, b]) => at(a, b)), normals: c.map(([a, b]) => normal(a, b)), colour, alpha };
  });
};
const curve = (f: (t: number) => number[], n = 96) => Array.from({ length: n }, (_, i) => f(i / n));
const T = 2 * Math.PI;
const torus = (u: number, v: number) => [(0.86 + 0.38 * Math.cos(T * v)) * Math.cos(T * u), 0.38 * Math.sin(T * v), -(0.86 + 0.38 * Math.cos(T * v)) * Math.sin(T * u)];
/** The bagel form of the Klein bottle: a figure eight carried round a circle with half a turn. */
const bagel = (u: number, v: number) => {
  const [a, b] = [T * u, T * v];
  const r = 0.8 + 0.42 * (Math.cos(a / 2) * Math.sin(b) - Math.sin(a / 2) * Math.sin(2 * b));
  return [r * Math.cos(a), 0.42 * (Math.sin(a / 2) * Math.sin(b) + Math.cos(a / 2) * Math.sin(2 * b)), -r * Math.sin(a)];
};
/** From the ring between a hole and the edge of the unit square, s = 0 at the hole. */
const holed = (s: number, t: number, hole = 0.38): [number, number] => {
  const [c, d] = [Math.cos(T * t), Math.sin(T * t)];
  const edge = 0.5 / Math.max(Math.abs(c), Math.abs(d));
  const r = hole / 2 + s * (edge - hole / 2);
  return [0.5 + r * c, 0.5 + r * d];
};
const band = (u: number, v: number) => {
  const [a, s] = [T * u, 0.42 * (2 * v - 1)];
  return [(0.92 + s * Math.cos(a / 2)) * Math.cos(a), s * Math.sin(a / 2), -(0.92 + s * Math.cos(a / 2)) * Math.sin(a)];
};
function picture(id: Id, colour: string): Shape3 {
  if (id === 'disc') return {
    faces: grid(8, 48, (s, t) => { const r = 1.05 * Math.max(0.001, s); return [r * Math.cos(T * t), 0.45 * (1 - s * s), -r * Math.sin(T * t)]; }, colour),
    rods: tube(curve((t) => [1.05 * Math.cos(T * t), 0, -1.05 * Math.sin(T * t)]), INK.loop, 0.03, true),
  };
  if (id === 'mobius') return {
    faces: grid(72, 6, band, colour),
    rods: [...tube(curve((t) => (t < 0.5 ? band(2 * t, 1) : band(2 * t - 1, 0)), 144), INK.loop, 0.03, true), ...tube(curve((t) => band(t, 0.5)), LETTER[0], 0.022, true)],
  };
  const f = id === 'handle' ? torus : bagel;
  const at = ([x, y]: [number, number]) => f(x + 0.12, y + 0.02);
  return {
    faces: grid(10, 72, (s, t) => at(holed(s, t)), colour, id === 'klein' ? 0.6 : 0.85),
    rods: [...tube(curve((t) => at(holed(0, t))), INK.loop, 0.026, true), ...tube(curve((t) => at([t, 0])), LETTER[0], 0.02, id === 'handle'), ...tube(curve((t) => at([0, t])), LETTER[1], 0.02, true)],
  };
}
const nameOf = (chi: number, oriented: boolean) => {
  if (oriented) return ['a ball', 'a torus', 'a surface with two handles'][(2 - chi) / 2];
  return { 1: 'the projective plane', 0: 'the Klein bottle' }[chi] ?? `a one-sided surface, the sum of ${2 - chi} projective planes`;
};
/** Glue two pieces along their rims, and compute the homology of what comes out from the rim alone. */
export function BandsDemo() {
  const [ids, setIds] = useState<[Id, Id]>(['mobius', 'mobius']);
  const [p, q] = ids.map((i) => PARTS[i]);
  const shapes = useMemo(() => [picture(ids[0], INK.space), picture(ids[1], INK.hollow)], [ids]);
  const word = [...p.word, ...q.word.map((x) => x + Math.sign(x) * p.letters)];
  const letters = p.letters + q.letters;
  const c = letters ? wordComplex(letters, [word]) : { sizes: [1, 0, 1], d: [[], [], [new Map<number, number>()]] };
  const h = homology(c);
  const chi = eulerOf(c.sizes);
  const sums = Array.from({ length: letters }, (_, l) => word.reduce((s, x) => s + (Math.abs(x) === l + 1 ? Math.sign(x) : 0), 0));
  const [first, second] = [sums.slice(0, p.letters), sums.slice(p.letters)];
  const rim = (v: number[]) => (v.length ? (v.length === 1 ? signed(v[0]) : `(${v.map((x) => signed(x)).join(', ')})`) : '0');
  const dies = sums.every((v) => v === 0);
  const options = (Object.keys(PARTS) as Id[]).map((k) => ({ value: k, label: PARTS[k].name }));
  return (
    <DemoFrame>
      <Pair>
        {ids.map((id, i) => (
          <Panel key={i} title={`${i ? 'Second' : 'First'} piece. ${PARTS[id].name}`}>
            <Scene3 key={id} shape={shapes[i]} reach={1.42} label={PARTS[id].name} height={(w) => Math.min(370, Math.max(230, w * 0.8))} />
          </Panel>
        ))}
      </Pair>
      <DemoControls>
        <p className="text-xs text-muted-foreground">First piece</p>
        <OptionGroup aria-label="First piece" value={ids[0]} onValueChange={(v) => setIds([v, ids[1]])} options={options} />
        <p className="text-xs text-muted-foreground">Second piece</p>
        <OptionGroup aria-label="Second piece" value={ids[1]} onValueChange={(v) => setIds([ids[0], v])} options={options} />
        <Legend><Key colour={INK.loop}>the rim, a single circle on each</Key><Key colour={LETTER[0]}>basic loops of the piece</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${rim(first)} and ${rim(second)}`} label="the rim, written in the basic loops of the two pieces" tone="amber" />
          <DemoStat value={h.map(groupName).join(', ')} label="H₀, H₁ and H₂ of the glued surface" />
        </div>
        <Callout>
          Glued along the rim, the pieces make {nameOf(chi, h[2].rank === 1)}. {dies
            ? 'The rim is zero in both pieces, since the letters in it cancel. So gluing kills no loop, and the two halves close up to a class in dimension two.'
            : letters === 1 ? 'The rim runs twice along the middle of the band and is a rim of the disc, so twice the middle loop becomes nothing.'
              : `The rim is ${rim(first)} on one side and ${rim(second)} on the other. Gluing makes these equal, and that one equation is the whole difference between the parts and the sum.`}
        </Callout>
        <DemoNote>{letters ? <>Read as one polygon, the glued surface has the word {wordText(word)}. </> : null}The bands and the bottle are drawn in ordinary space, where the closed one-sided surfaces cannot fit without passing through themselves. The gluing does not mind. H₁ here is ℤ<sup>{letters}</sup> with one equation: the rim is the same seen from both sides, with signs that depend on how it is run.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
