'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupName } from '@/lib/algebraic-topology/algebra';
import { crushEdge, crushMany, riskyEdge, safeToCrush, type Crushed } from '@/lib/algebraic-topology/crush';
import { complexOf, homologyOf } from '@/lib/algebraic-topology/simplicial';
import { makeSurface, type Kind } from '@/lib/algebraic-topology/surface';
import { Callout, INK, Key, Legend, plural, Scene3, type Shape3 } from '../shared/kit';

const KINDS: { id: Kind; name: string; reach: number }[] = [{ id: 'sphere', name: 'Ball', reach: 1.35 }, { id: 'torus', name: 'Torus', reach: 1.6 }, { id: 'double', name: 'Two handles', reach: 1.9 }];
const fresh = (k: Kind): Crushed => {
  const s = makeSurface(k, 0.22);
  return crushMany({ points: s.points, faces: s.faces }, Math.round(s.points.length * 0.55)).shape;
};
/** Push the corners of a mesh together. While a simple local rule holds, the homology cannot change. */
export function CrushDemo() {
  const [kind, setKind] = useState<Kind>('torus');
  const [shape, setShape] = useState<Crushed>(() => fresh('torus'));
  const [broken, setBroken] = useState(false);
  const [stuck, setStuck] = useState(false);
  const groups = useMemo(() => homologyOf(shape.faces).map(groupName), [shape]);
  const first = useMemo(() => homologyOf(fresh(kind).faces).map(groupName), [kind]);
  const complex = useMemo(() => complexOf(shape.faces), [shape]);
  const risky = useMemo(() => riskyEdge(shape), [shape]);
  const edges = complex.simplices[1];
  const scene = useMemo((): Shape3 => ({
    faces: shape.faces.map((f) => ({ loop: f.map((v) => shape.points[v]), colour: INK.space })),
    rods: edges.map(([a, b], id) => {
      const bad = risky && ((a === risky[0] && b === risky[1]) || (a === risky[1] && b === risky[0]));
      return { from: shape.points[a], to: shape.points[b], colour: bad ? INK.loop : '#4c0519', r: bad ? 0.026 : edges.length > 260 ? 0.006 : 0.012, id };
    }),
  }), [shape, edges, risky]);
  const go = (times: number) => {
    const r = crushMany(shape, times);
    setShape(r.shape);
    setStuck(r.done < times);
  };
  const load = (k: Kind) => {
    setKind(k);
    setShape(fresh(k));
    setBroken(false);
    setStuck(false);
  };
  const corners = new Set(shape.faces.flat()).size;
  const same = groups.join() === first.join();
  return (
    <DemoFrame>
      <Scene3 shape={scene} reach={KINDS.find((k) => k.id === kind)!.reach} label={`A mesh with ${corners} corners`} height={(w) => Math.min(460, Math.max(310, w * 0.6))}
        onTap={(hit) => {
          if (hit.kind !== 'rod') return;
          const [a, b] = edges[hit.id];
          if (!safeToCrush(shape.faces, a, b)) setBroken(true);
          setShape(crushEdge(shape, a, b));
          setStuck(false);
        }} />
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={load} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={stuck} onClick={() => go(12)}>Crush 12 edges</ActionButton>
          <ActionButton disabled={stuck} onClick={() => go(1e6)}>Crush all that is safe</ActionButton>
          <ActionButton disabled={!risky} onClick={() => { if (risky) { setShape(crushEdge(shape, ...risky)); setBroken(true); setStuck(false); } }}>Crush a forbidden one</ActionButton>
          <ActionButton onClick={() => load(kind)}>Start again</ActionButton>
        </div>
        {risky && <Legend><Key colour={INK.loop}>an edge that the rule forbids</Key></Legend>}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={corners} label={`corners, with ${edges.length} edges and ${shape.faces.length} triangles`} />
          <DemoStat value={groups.join(', ')} label="homology now, in dimensions 0, 1, 2" alarming={!same} />
          <DemoStat value={first.join(', ')} label="homology at the start" />
        </div>
        <Callout>
          {!broken
            ? stuck ? `No safe edge is left. The mesh is down to ${plural(corners, 'corner')} and its homology is still the same.` : 'Each crush pushes the two ends of an edge together. The triangles at the edge go flat and vanish. The holes stay.'
            : same ? 'A forbidden edge was crushed, and this time the numbers happen to agree. The rule promises nothing either way once it is broken.' : 'A forbidden edge was crushed. Its two ends had a common neighbour that belongs to no triangle at the edge, so a loop of three edges went flat with nothing inside it, and the homology has changed.'}
        </Callout>
        <DemoNote>The rule: the two ends of an edge may meet if they have no common neighbours except the corners of the triangles at that edge. Tap any edge to crush it, allowed or not. The homology is computed afresh from the mesh each time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
