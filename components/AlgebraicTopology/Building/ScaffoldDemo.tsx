'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupName } from '@/lib/algebraic-topology/algebra';
import { complexOf, homologyOf, keyOf, SMALL } from '@/lib/algebraic-topology/simplicial';
import { Callout, INK, Key, Legend, plural, Scene3, type Shape3 } from '../shared/kit';

interface Build { points: number[][]; facets: number[][] }
const ring = (n: number, r: number, y: number, a = 0): number[][] => Array.from({ length: n }, (_, i) => [r * Math.cos(a + (2 * Math.PI * i) / n), y, r * Math.sin(a + (2 * Math.PI * i) / n)]);
const PRESETS: { id: string; name: string; make: () => Build; note: string }[] = [
  { id: 'start', name: 'Something to finish', make: () => ({ points: [...ring(5, 0.95, -0.35), [0, 0.95, 0], [0.1, 0.1, 0.1]], facets: [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 4, 5], [0, 4], [0, 6], [2, 6]] }), note: 'A tent with its door open. Close holes or make new ones.' },
  { id: 'mobius', name: 'Möbius band', make: () => ({ points: ring(5, 0.95, 0).map((p, i) => [p[0], 0.4 * Math.sin((4 * Math.PI * i) / 5 + 0.5), p[2]]), facets: SMALL.mobius }), note: 'Five corners are enough for a Möbius band.' },
  { id: 'projective', name: 'Projective plane', make: () => ({ points: [[0, 0.85, 0], ...ring(5, 0.95, -0.25)], facets: SMALL.projective }), note: 'Six corners and every edge between them. In ordinary space the triangles have to run through one another. As a list of triangles there is nothing wrong with it.' },
  { id: 'torus', name: 'Torus', make: () => ({ points: [[3, -3, 0], [-3, 3, 1], [1, 2, 3], [-1, -2, 3], [-3, -3, 1], [3, 3, 0], [0, 0, 15]].map(([x, y, z]) => [x / 3.4, z / 8 - 0.95, y / 3.4]), facets: [] }), note: 'Seven corners, and an edge between any two of them.' },
  { id: 'dots', name: 'Loose dots', make: () => ({ points: [...ring(4, 0.9, -0.4, 0.4), ...ring(3, 0.6, 0.6)], facets: [] }), note: 'Seven dots and nothing else yet.' },
];
const make = (id: string): Build => {
  const p = PRESETS.find((x) => x.id === id)!.make();
  return id === 'torus' ? { ...p, facets: SMALL.torus } : p;
};
const WORD = ['', 'dot', 'edge', 'triangle', 'solid block'];
/** Build a space out of dots, edges, triangles and solid tetrahedra, and read off its holes. */
export function ScaffoldDemo() {
  const [id, setId] = useState('start');
  const [build, setBuild] = useState<Build>(() => make('start'));
  const [chosen, setChosen] = useState<number[]>([]);
  const { points, facets } = build;
  const complex = useMemo(() => complexOf([...points.map((_, i) => [i]), ...facets]), [points, facets]);
  const groups = useMemo(() => homologyOf([...points.map((_, i) => [i]), ...facets]), [points, facets]);
  const [V, E, F, T] = [0, 1, 2, 3].map((k) => complex.sizes[k] ?? 0);
  const key = keyOf(chosen.slice().sort((a, b) => a - b));
  const has = chosen.length > 0 && !!complex.index[chosen.length - 1]?.has(key);
  const shape = useMemo((): Shape3 => ({
    faces: (complex.simplices[2] ?? []).map((t) => ({ loop: t.map((v) => points[v]), colour: (complex.simplices[3] ?? []).some((s) => t.every((v) => s.includes(v))) ? '#be123c' : INK.space, alpha: 0.6 })),
    rods: (complex.simplices[1] ?? []).map(([a, b]) => ({ from: points[a], to: points[b], colour: chosen.includes(a) && chosen.includes(b) ? INK.loop : '#fecdd3', r: 0.014 })),
    balls: points.map((p, i) => ({ at: p, colour: chosen.includes(i) ? INK.loop : INK.law, r: 0.055, id: i })),
  }), [complex, points, chosen]);
  const load = (v: string) => {
    setId(v);
    setBuild(make(v));
    setChosen([]);
  };
  const toggle = () => {
    const c = chosen.slice().sort((a, b) => a - b);
    // Taking a piece away takes everything that contains it; what is left keeps its other faces.
    const next = has ? complex.simplices.slice(1).flat().filter((s) => !c.every((v) => s.includes(v))) : [...facets, c];
    setBuild({ points, facets: next });
    setChosen([]);
  };
  const [b0, b1, b2, b3] = [0, 1, 2, 3].map((k) => groups[k]?.rank ?? 0);
  const twist = groups[1]?.torsion.length;
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={1.45} label={`A space with ${V} dots, ${E} edges and ${F} triangles`} height={(w) => Math.min(470, Math.max(320, w * 0.62))}
        onTap={(hit) => { if (hit.kind === 'ball') setChosen((c) => (c.includes(hit.id) ? c.filter((v) => v !== hit.id) : [...c, hit.id].slice(-4))); }}
        grab={(hit, eye) => (hit.kind !== 'ball' ? null : {
          move: (x, y) => setBuild((b) => {
            const p = eye.beside(x, y, b.points[hit.id]);
            return Math.hypot(...p) > 1.4 ? b : { ...b, points: b.points.map((q, i) => (i === hit.id ? p : q)) };
          }),
        })} />
      <DemoControls>
        <OptionGroup aria-label="Start from" value={id} onValueChange={load} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          {points.map((_, i) => <ActionButton key={i} primary={chosen.includes(i)} aria-label={`Dot ${i + 1}`} onClick={() => setChosen((c) => (c.includes(i) ? c.filter((v) => v !== i) : [...c, i].slice(-4)))}>{i + 1}</ActionButton>)}
          <ActionButton primary disabled={chosen.length < 2} onClick={toggle}>{chosen.length < 2 ? 'Choose 2, 3 or 4 dots' : `${has ? 'Take out' : 'Put in'} the ${WORD[chosen.length]}`}</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.loop} dot>chosen</Key>
          <Key colour={INK.space}>triangles</Key>
          {T > 0 && <Key colour="#be123c">triangles of solid blocks</Key>}
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${b0}, ${b1}, ${b2}`} label="pieces, loops, hollows" />
          <DemoStat value={T ? `${V}−${E}+${F}−${T}` : `${V}−${E}+${F}`} label={`dots − edges + triangles${T ? ' − solids' : ''} = ${V - E + F - T}`} />
          <DemoStat value={`${b0}−${b1}+${b2}${b3 ? `−${b3}` : ''}`} label={`pieces − loops + hollows${b3 ? ' − closed solids' : ''} = ${b0 - b1 + b2 - b3}`} tone="amber" />
        </div>
        <Callout>{PRESETS.find((p) => p.id === id)!.note} H₁ = {groups[1] ? groupName(groups[1]) : '0'}.{twist ? ' The finite part comes from a loop that bounds only when it is run twice.' : ''}</Callout>
        <DemoNote>Tap dots in the picture or use the numbered buttons, and drag a dot to move it. Moving dots changes nothing that is counted. The computer knows the space only as {plural(facets.length ? complex.simplices.flat().length : V, 'item')} in a list: which dots make an edge, a triangle, a solid.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
