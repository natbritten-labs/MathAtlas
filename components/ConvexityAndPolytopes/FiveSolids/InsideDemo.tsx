'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { edgesOf, faceNormal, meshFromPoints, PLATONIC, platonic, volume, type Mesh } from '@/lib/polytopes/solids';
import { apply, mean, mix, norm, scale, turnAbout } from '@/lib/polytopes/vec';
import { Callout, fmt, HUES, LabeledSlider, plural } from '../shared/kit';
import { Scene3 } from '../shared/Scene3';
import { solid, together } from '../shared/solid';

const G = (1 + Math.sqrt(5)) / 2;
const sized = (m: Mesh, k: number): Mesh => ({ points: m.points.map((p) => scale(p, k)), faces: m.faces });
const DODECA = platonic('dodecahedron');
const R = norm(DODECA.points[0]);
const CUBE = sized(platonic('cube'), R / norm(platonic('cube').points[0]));
const FIFTH = [0, 1, 2, 3, 4].map((k) => turnAbout(faceNormal(DODECA.points, DODECA.faces[0]), (2 * Math.PI * k) / 5));
const TETRA = sized(platonic('tetrahedron'), R / norm(platonic('tetrahedron').points[0]));
const turned = (m: Mesh, t: number[][]): Mesh => ({ points: m.points.map((p) => apply(t, p)), faces: m.faces });
const OCTA = platonic('octahedron');
interface Pairing { name: string; outer: Mesh; inner: Mesh[]; tell: (n: number) => string }
const PAIRS: Record<string, Pairing> = {
  cubes: { name: 'Cubes in a dodecahedron', outer: DODECA, inner: FIFTH.map((t) => turned(CUBE, t)), tell: (n) => (n === 5 ? 'Each edge of a cube is a diagonal of a pentagon. A pentagon has five diagonals, one for each cube, and each of the 20 corners is used by two cubes.' : 'Every edge of the cube is a diagonal of one of the pentagons, so the cube’s corners are corners of the dodecahedron. Put in more.') },
  tetras: { name: 'Tetrahedra in a dodecahedron', outer: DODECA, inner: FIFTH.map((t) => turned(TETRA, t)), tell: (n) => (n === 5 ? 'Five tetrahedra use each of the 20 corners once. The tangle has a twist: its mirror image is a different one.' : 'Take one half of a cube’s corners, no two of them joined by an edge. They make a tetrahedron.') },
  two: { name: 'Tetrahedra in a cube', outer: CUBE, inner: [TETRA, sized(TETRA, -1)].map((m) => meshFromPoints(m.points)), tell: (n) => (n === 2 ? 'The two tetrahedra share all 8 corners of the cube between them. Johannes Kepler called this the stella octangula. What they have in common is an octahedron.' : 'Every edge of the tetrahedron is a diagonal of a square. It takes up just a third of the cube.') },
  middles: { name: 'Octahedron in a tetrahedron', outer: TETRA, inner: [meshFromPoints(edgesOf(TETRA.faces).map(([a, b]) => mix(TETRA.points[a], TETRA.points[b], 0.5)))], tell: () => 'Join the middles of the six edges. Four small tetrahedra are left over at the corners, each an eighth of the large one, so the octahedron is exactly half.' },
  golden: { name: 'Icosahedron in an octahedron', outer: OCTA, inner: [meshFromPoints(edgesOf(OCTA.faces).map(([a, b]) => {
    // Go round so that each face sees its three points in the same sense.
    const [p, q] = [OCTA.points[a], OCTA.points[b]];
    const at = (v: readonly number[]) => v.findIndex((x) => Math.abs(x) > 0.1);
    return (at(q) - at(p) + 3) % 3 === 1 ? mix(p, q, 1 / G) : mix(q, p, 1 / G);
  }))], tell: () => 'Cut each of the 12 edges in the golden ratio, always turning the same way round each face. The 12 points are the corners of a regular icosahedron.' },
  partner: { name: 'Cube in an octahedron', outer: OCTA, inner: [meshFromPoints(OCTA.faces.map((f) => mean(f.map((i) => OCTA.points[i]))))], tell: () => 'A corner in the middle of each of the 8 faces gives a cube. Do the same to the cube and you are back at an octahedron. The dodecahedron and the icosahedron are such a pair too.' },
};
/** The five solids inside one another. */
export function InsideDemo() {
  const [id, setId] = useState('cubes');
  const [many, setMany] = useState(1);
  const p = PAIRS[id];
  const n = Math.min(many, p.inner.length);
  const shape = useMemo(() => together(
    solid(p.outer, { colour: '#cbd5e1', alpha: 0.12, edge: '#cbd5e1', r: 0.012 }),
    ...p.inner.slice(0, n).map((m, i) => solid(m, { colour: HUES[[0, 1, 2, 3, 4][i]], r: 0.016 })),
  ), [p, n]);
  return (
    <DemoFrame>
      <Scene3 label={p.name} height={(w) => Math.min(480, Math.max(330, w * 0.64))} reach={1.06 * norm(p.outer.points[0])} shape={shape} spin />
      <DemoControls>
        <OptionGroup aria-label="Pair" value={id} onValueChange={(v) => { setId(v); setMany(1); }} options={Object.entries(PAIRS).map(([value, v]) => ({ value, label: v.name }))} />
        <LabeledSlider label="How many inside" value={n} min={1} max={Math.max(2, p.inner.length)} disabled={p.inner.length < 2} displayValue={`${n} of ${p.inner.length}`} onValueChange={setMany} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt((100 * volume(p.inner[0])) / volume(p.outer), 1)}%`} label="of the outer solid is taken up by one inner one" />
          <DemoStat value={plural(PLATONIC.length, 'solid')} label="that are regular in every way" />
        </div>
        <Callout>{p.tell(n)}</Callout>
      </DemoControls>
    </DemoFrame>
  );
}
