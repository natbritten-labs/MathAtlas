'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dualComplex, groupName, homology } from '@/lib/algebraic-topology/algebra';
import { crushMany } from '@/lib/algebraic-topology/crush';
import { eulerCount, makeSurface, surfaceComplex, surfaceOf, type Kind } from '@/lib/algebraic-topology/surface';
import { Callout, INK, Key, LabeledSlider, Legend, Scene3, useGlide, type Shape3 } from '../shared/kit';
import type { Face3, Rod3 } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number; keep: number }[] = [{ id: 'sphere', name: 'Ball', reach: 1.25, keep: 26 }, { id: 'torus', name: 'Torus', reach: 1.42, keep: 40 }, { id: 'double', name: 'Two handles', reach: 1.6, keep: 62 }];
/** Swap corners for faces. Every edge meets one partner, and the matrices are the same ones transposed. */
export function DualCellsDemo() {
  const [kind, setKind] = useState<Kind>('torus');
  const [pick, setPick] = useState<number | null>(null);
  const morph = useGlide(0.45, 1.6);
  const { reach, keep } = KINDS.find((k) => k.id === kind)!;
  const s = useMemo(() => {
    const m = makeSurface(kind, 0.2);
    const c = crushMany({ points: m.points, faces: m.faces }, m.points.length - keep).shape;
    const used = [...new Set(c.faces.flat())];
    return surfaceOf(used.map((v) => c.points[v]), c.faces.map((f) => f.map((v) => used.indexOf(v))));
  }, [kind, keep]);
  const [one, other] = useMemo(() => {
    const c = surfaceComplex(s);
    return [homology(c).map(groupName), homology(dualComplex(c)).map(groupName)];
  }, [s]);
  const middle = useMemo(() => s.faces.map((f) => [0, 1, 2].map((k) => (s.points[f[0]][k] + s.points[f[1]][k] + s.points[f[2]][k]) / 3)), [s]);
  const t = morph.now;
  const edge = useMemo(() => {
    if (pick !== null) return pick % s.edges.length;
    // To begin with, an edge on the reader's side.
    const front = s.edges.map(([a, b]) => [0.45, 0.4, 0.8].reduce((x, v, k) => x + v * (s.points[a][k] + s.points[b][k]), 0));
    return front.indexOf(Math.max(...front));
  }, [pick, s]);
  const shape = useMemo((): Shape3 => {
    const p = (v: number, f: number) => s.points[v].map((x, k) => x + t * (middle[f][k] - x));
    const faces: Face3[] = [];
    const rods: Rod3[] = [];
    const quads = s.edges.map(([a, b], e) => { const [f, g] = s.sides[e]; return [p(a, f), p(b, f), p(b, g), p(a, g)]; });
    if (t < 0.995) s.faces.forEach((f, k) => faces.push({ loop: f.map((v) => p(v, k)), colour: INK.space }));
    if (t > 0.005) s.around.forEach((ring, v) => {
      // The faces round a corner, in turn.
      const round = ring.map((w, i) => s.faces.findIndex((f) => f.includes(v) && f.includes(w) && f.includes(ring[(i + 1) % ring.length])));
      const pts = round.map((f) => p(v, f));
      const c = [0, 1, 2].map((k) => pts.reduce((x, q) => x + q[k], 0) / pts.length);
      pts.forEach((q, i) => faces.push({ loop: [c, q, pts[(i + 1) % pts.length]], colour: INK.hollow }));
    });
    quads.forEach((q, e) => {
      const chosen = e === edge;
      if (t > 0.005 && t < 0.995) faces.push({ loop: q, colour: chosen ? INK.loop : '#312e4a', id: e });
      const colour = chosen ? INK.loop : t < 0.5 ? '#4c0519' : '#0c4a6e';
      if (t <= 0.005) rods.push({ from: q[0], to: q[1], colour, r: chosen ? 0.028 : 0.011, id: e });
      else if (t >= 0.995) rods.push({ from: q[0], to: q[3], colour, r: chosen ? 0.028 : 0.011, id: e });
      else rods.push(...q.map((a, i) => ({ from: a, to: q[(i + 1) % 4], colour, r: chosen ? 0.014 : 0.006, id: e })));
    });
    return { faces, rods };
  }, [s, middle, t, edge]);
  const [V, E, F] = [s.points.length, s.edges.length, s.faces.length];
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={reach} label={`A surface between its cells and the dual cells, ${Math.round(100 * t)} percent`} height={(w) => Math.min(480, Math.max(300, w * 0.6))} onTap={(hit) => { if (hit.kind !== 'ball' && hit.id !== undefined && hit.id >= 0) setPick(hit.id); }} />
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <LabeledSlider label="From the cells to the dual cells" value={t} min={0} max={1} step={0.01} onValueChange={morph.set} displayValue={`${Math.round(100 * t)}%`} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={morph.moving} onClick={() => morph.go(t > 0.5 ? 0 : 1)}>{t > 0.5 ? 'Back to the triangles' : 'Go all the way over'}</ActionButton>
          <ActionButton onClick={() => setPick(Math.floor(Math.random() * E))}>Another edge</ActionButton>
        </div>
        <Legend><Key colour={INK.space}>triangles, each on its way to a corner</Key><Key colour={INK.hollow}>corners, each on its way to a face</Key><Key colour={INK.loop}>one edge turning into its partner</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${V}, ${E}, ${F}`} label={`corners, edges, faces: homology ${one.join(', ')}`} tone="amber" />
          <DemoStat value={`${F}, ${E}, ${V}`} label={`dual corners, edges, faces: homology ${other.join(', ')}`} tone="cyan" />
        </div>
        <Callout>Corners and faces change places, and every edge crosses exactly one partner. The boundary matrices of the dual cells are the old ones, transposed and in the opposite order. So what is homology for one is cohomology for the other, and both belong to the same surface. That is Poincaré duality, and it is why the list {one.join(', ')} reads the same from both ends.</Callout>
        <DemoNote>Both counts give {V} − {E} + {F} = {eulerCount(s) < 0 ? `−${-eulerCount(s)}` : eulerCount(s)}. Turning the picture keeps an orientation in mind: on a one-sided surface the signs cannot be matched, and duality holds with ℤ/2 only, or with coefficients that change sign along the way.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
