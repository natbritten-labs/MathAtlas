'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { REGULAR4, roomRoundAnEdge } from '@/lib/polytopes/four';
import { edgesOf, fan, PLATONIC, platonic, type PlatonicName } from '@/lib/polytopes/solids';
import { cross, dist, dot, mix, multiply, norm, scale, sub, turnAbout, unit, type Vec } from '@/lib/polytopes/vec';
import { Callout, fmt, HUES, INK, LabeledSlider, plural, useGlide } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';

const SYMBOL: Record<PlatonicName, [number, number]> = { tetrahedron: [3, 3], cube: [4, 3], octahedron: [3, 4], dodecahedron: [5, 3], icosahedron: [3, 5] };
const MANY: Record<PlatonicName, string> = { tetrahedron: 'tetrahedra', cube: 'cubes', octahedron: 'octahedra', dodecahedron: 'dodecahedra', icosahedron: 'icosahedra' };
/** A solid moved so that one edge runs through the origin; each corner as (along the first face, along the second, along the edge). */
function wedge(name: PlatonicName) {
  const s = platonic(name);
  const [a, b] = edgesOf(s.faces)[0];
  const [A, B] = [s.points[a], s.points[b]];
  const size = 1 / dist(A, B);
  const m = mix(A, B, 0.5);
  const z = unit(sub(B, A));
  const sides = s.faces.filter((f) => f.includes(a) && f.includes(b)).map((f) => {
    const c = f.reduce<number[]>((t, v) => t.map((x, i) => x + (s.points[v][i] - m[i]) / f.length), [0, 0, 0]);
    return unit(sub(c, scale(z, dot(c, z))));
  });
  const n = unit(cross(z, sides[0]));
  const flip = dot(sides[1], n) < 0 ? -1 : 1;
  const [x1, y1] = [dot(sides[1], sides[0]), flip * dot(sides[1], n)];
  const corners = s.points.map((p) => {
    const q = scale(sub(p, m), size);
    const [x, y] = [dot(q, sides[0]), flip * dot(q, n)];
    return [x - (y * x1) / y1, y / y1, dot(q, z)];
  });
  return { corners, faces: s.faces };
}
/** Looking down on the edge, with the gap towards the reader. */
const FROM_ABOVE = multiply(turnAbout([1, 0, 0], 0.7), turnAbout([0, 1, 0], -1.35));
const put = ([a, b, z]: Vec, u: Vec, v: Vec): number[] => {
  const p = [a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2]];
  const k = 1 / (1 - 0.42 * p[2]);
  return [p[0] * k, z * k, p[1] * k];
};
/** Solids round an edge: if they leave a gap, the gap can be closed in the fourth dimension. */
export function RoundAnEdgeDemo() {
  const [name, setName] = useState<PlatonicName>('tetrahedron');
  const [count, setCount] = useState(5);
  const fold = useGlide(0, 1.6);
  const [p, q] = SYMBOL[name];
  const room = roomRoundAnEdge(p, q, count);
  const tight = Math.abs(room.left) < 1e-9;
  const over = room.left < -1e-9;
  const t = tight || over ? 0 : fold.now;
  const [shape, reach] = useMemo(() => {
    const { corners, faces } = wedge(name);
    const build = (t: number): Shape3 => {
      const rays = fan(room.angle, count, t) ?? Array.from({ length: count + 1 }, (_, i) => [Math.cos(i * room.angle), Math.sin(i * room.angle), 0]);
      const out: Shape3 = { faces: [], rods: [{ from: put([0, 0, -0.5], rays[0], rays[1]), to: put([0, 0, 0.5], rays[0], rays[1]), colour: INK.law, r: 0.03 }] };
      for (let i = 0; i < count; i++) {
        const at = corners.map((c) => put(c, rays[i], rays[i + 1]));
        const bad = over && (i + 1) * room.angle > 2 * Math.PI + 1e-9;
        const colour = bad ? INK.wrong : HUES[[0, 1, 2, 3, 4, 6][i]];
        faces.forEach((f) => out.faces!.push({ loop: f.map((v) => at[v]), colour, alpha: 0.5 }));
        edgesOf(faces).forEach(([a, b]) => out.rods!.push({ from: at[a], to: at[b], colour, r: 0.012 }));
      }
      return out;
    };
    // The picture has to hold the solids both before and after folding.
    const size = (s: Shape3) => Math.max(...s.faces!.flatMap((f) => f.loop.map(norm)));
    return [build(t), 1.04 * Math.max(size(build(0)), size(build(1)))];
  }, [name, count, room.angle, t, over]);
  const pick = (n: PlatonicName, c: number) => {
    setName(n);
    setCount(c);
    fold.set(0);
  };
  const deg = (v: number) => `${fmt((v * 180) / Math.PI, 1)}°`;
  const many = `${count} ${MANY[name]}`;
  return (
    <DemoFrame>
      <Scene3 label={`${many} round one edge`} height={(w) => Math.min(480, Math.max(320, w * 0.62))} reach={reach} shape={shape} start={FROM_ABOVE} />
      <DemoControls>
        <OptionGroup aria-label="Solid" value={name} onValueChange={(n) => pick(n, count)} options={PLATONIC.map((n) => ({ value: n, label: MANY[n] }))} />
        <LabeledSlider label="How many round the white edge" value={count} min={3} max={6} onValueChange={(c) => pick(name, c)} />
        <LabeledSlider label="Fold into the fourth dimension" value={Math.round(t * 100) / 100} min={0} max={1} step={0.01} displayValue={`${Math.round(t * 100)}%`} disabled={tight || over} onValueChange={fold.set} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={tight || over} onClick={() => fold.go(fold.now > 0.5 ? 0 : 1)}>{t > 0.5 ? 'Lay them flat' : 'Close the gap'}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={deg(room.angle)} label="between two faces of the solid" />
          <DemoStat value={deg(count * room.angle)} label={`taken up by ${count}`} />
          <DemoStat value={deg(Math.abs(room.left))} label={over ? 'more than 360°' : 'left of 360°'} alarming={over} />
        </div>
        <Callout>
          {over
            ? `${many} do not fit round an edge: they would need ${deg(count * room.angle)}, and there are only 360°. The orange ones run into others.`
            : tight
              ? `${many} fill the space round the edge exactly. With no gap there is nothing to fold. They go on for ever and fill our space, like boxes in a warehouse.`
              : room.id
                ? `${many} leave a gap of ${deg(room.left)}. In our space it stays open. In the fourth dimension the solids can lean until it closes, and if every edge is made like this the result is the ${REGULAR4[room.id].name}, with ${plural(Number(room.id), 'cell')}.`
                : `${many} leave a gap, but no regular shape comes of it.`}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
