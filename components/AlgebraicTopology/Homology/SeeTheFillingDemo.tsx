'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { addTo, combine, loopClasses } from '@/lib/algebraic-topology/algebra';
import { filling, makeSurface, nearest, shortWay, surfaceComplex, walkChain } from '@/lib/algebraic-topology/surface';
import { Callout, INK, Key, Legend, plural, Scene3, signed, type Eye, type Shape3 } from '../shared/kit';
import { meet, rounded, skin, tube } from '../shared/draw';

const S = makeSurface('double', 0.13);
const CLASSES = loopClasses(surfaceComplex(S));
const near = (list: number[][]) => list.map((p) => nearest(S.points, p));
/** A band round the tube of a ring at angle t, about the ring's middle at (x, 0). */
const cuff = (x: number, t: number) => near([0, 1, 2, 3].map((k) => {
  const a = (Math.PI * k) / 2;
  const r = 0.58 + 0.27 * Math.cos(a);
  return [x + r * Math.cos(t), r * Math.sin(t), 0.27 * Math.sin(a)];
}));
const round = (x: number, r = 0.58, z = 0.27) => near([0, 1, 2, 3, 4, 5].map((k) => [x + r * Math.cos((Math.PI * k) / 3), r * Math.sin((Math.PI * k) / 3), z]));
const PRESETS: { id: string; name: string; a: number[]; b: number[] | null }[] = [
  { id: 'cuffs', name: 'Two cuffs on one ring', a: cuff(-0.76, 2.5), b: cuff(-0.76, 4.3) },
  { id: 'waist', name: 'Round the waist', a: near([[0, 0.42, 0], [0, 0, 0.27], [0, -0.42, 0], [0, 0, -0.27]]), b: null },
  { id: 'cuff', name: 'One cuff', a: cuff(-0.76, 2.5), b: null },
  { id: 'patch', name: 'A small loop', a: near([[-1.5, 0.1, 0.18], [-1.3, 0.35, 0.27], [-1.1, 0.15, 0.24], [-1.25, -0.15, 0.27]]), b: null },
  { id: 'both', name: 'Round both holes', a: round(-0.76), b: round(0.76) },
];
const COLOURS = [INK.loop, INK.law];
/** Loops on a surface with two handles. If a loop, or the difference of two, is a rim, the inside lights up. */
export function SeeTheFillingDemo() {
  const [id, setId] = useState('cuffs');
  const [loops, setLoops] = useState<number[][]>(() => [PRESETS[0].a, PRESETS[0].b!]);
  const walks = useMemo(() => loops.map((l) => l.flatMap((v, i) => shortWay(S, v, l[(i + 1) % l.length]).slice(0, -1))), [loops]);
  const chains = useMemo(() => walks.map((w) => walkChain(S, w)), [walks]);
  const places = chains.map((c) => combine(CLASSES, [...c].map(([e, v]) => [CLASSES.places[e], v] as const)));
  const fill = useMemo(() => {
    const total = new Map(chains[0]);
    if (chains[1]) addTo(total, chains[1], -1);
    return filling(S, total);
  }, [chains]);
  const shape = useMemo((): Shape3 => ({
    faces: skin(S, '#9f3a55', { face: (k) => { const v = fill?.[k] ?? 0; return v === 0 ? null : v > 0 ? (v > 1 ? '#99f6e4' : INK.fill) : v < -1 ? '#67e8f9' : '#22b8cf'; } }),
    rods: walks.flatMap((w, i) => tube(rounded(w.map((v) => S.points[v].map((x, k) => x + 0.018 * S.normals[v][k])), 2, true), COLOURS[i], 0.021, true)),
    balls: loops.flatMap((l, i) => l.map((v, k) => ({ at: S.points[v].map((x, j) => x + 0.02 * S.normals[v][j]), colour: COLOURS[i], r: 0.052, id: 100 * i + k }))),
  }), [walks, loops, fill]);
  const load = (p: (typeof PRESETS)[number]) => {
    setId(p.id);
    setLoops(p.b ? [p.a, p.b] : [p.a]);
  };
  const grab = (which: number, k: number, eye: Eye) => ({
    move: (x: number, y: number) => {
      const m = meet(eye, S, x, y);
      if (m) setLoops((l) => l.map((loop, i) => (i === which ? loop.map((v, j) => (j === k ? m.corner : v)) : loop)));
    },
  });
  const slide = () => setLoops((l) => l.map((loop) => loop.map((v) => S.around[v][Math.floor(Math.random() * S.around[v].length)])));
  const text = (p: number[]) => `(${p.map((v) => signed(v)).join(', ')})`;
  const area = fill ? fill.reduce((n, v) => n + (v ? 1 : 0), 0) : 0;
  const zero = places.map((p) => p.every((v) => v === 0));
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={1.12} label={`A surface with two handles and ${plural(loops.length, 'loop')}`} height={(w) => Math.min(450, Math.max(210, w * 0.58))} start={[[1, 0, 0], [0, 0.86, 0.51], [0, -0.51, 0.86]]}
        grab={(hit, eye) => (hit.kind === 'ball' ? grab(Math.floor(hit.id / 100), hit.id % 100, eye) : null)} />
      <DemoControls>
        <OptionGroup aria-label="Loops" value={id} onValueChange={(v) => load(PRESETS.find((p) => p.id === v)!)} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={slide}>Shake the loops a little</ActionButton>
          <ActionButton onClick={() => setLoops((l) => [l[0].slice().reverse(), ...l.slice(1)])}>Turn the yellow one round</ActionButton>
          {loops.length > 1 && <ActionButton onClick={() => { setId(''); setLoops([loops[0]]); }}>Take the white one away</ActionButton>}
        </div>
        <Legend><Key colour={COLOURS[0]}>first loop</Key>{loops.length > 1 && <Key colour={COLOURS[1]}>second loop</Key>}<Key colour={INK.fill}>a patch with exactly this rim</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={text(places[0])} label="class of the yellow loop in H₁ = ℤ⁴" tone="amber" />
          <DemoStat value={places[1] ? text(places[1]) : fill ? plural(area, 'triangle') : 'no patch'} label={places[1] ? 'class of the white loop' : 'in the patch whose rim it is'} />
        </div>
        <Callout>
          {loops.length > 1
            ? fill ? (area ? `The two loops together are the rim of the lit patch, one side run forwards and the other backwards. So they count as the same class, ${zero[0] ? 'and that class is zero: each of them is a rim by itself' : 'although neither is a rim by itself'}.` : 'The two loops run over the same edges, so their difference is nothing at all.') : 'No patch has these two loops as its rim, however its triangles are weighted. Their classes differ.'
            : fill ? (area ? 'The loop is the rim of the lit patch, so in homology it counts as nothing. Whether it can be pulled in to a dot is another question. The loop round the waist cannot, because the patch on either side of it has a handle.' : 'The loop runs back over itself and bounds nothing, because nothing is left of it.') : 'No patch has this loop as its rim. It goes round something that the surface does not fill.'}
        </Callout>
        <DemoNote>Drag the balls. From ball to ball the loop takes the shortest way along the {S.edges.length.toLocaleString('en-US')} edges of the mesh. The four numbers depend on a choice of four basic loops made by the program. Whether they agree does not. Brighter patches count twice.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
