'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { pull } from '@/lib/algebraic-topology/morse';
import { makeSurface, normalsOf, type Kind, type Surface } from '@/lib/algebraic-topology/surface';
import { cross, dot, sub, unit } from '@/lib/polytopes/vec';
import { Callout, INK, Key, Legend, Pair, Panel, Scene3, signed, type Eye, type Shape3 } from '../shared/kit';
import { arrow3, blendHex, meet, skin } from '../shared/draw';

const KINDS: { id: Kind; name: string; reach: number; genus: number }[] = [{ id: 'sphere', name: 'Ball', reach: 1.5, genus: 0 }, { id: 'torus', name: 'Torus', reach: 1.65, genus: 1 }, { id: 'double', name: 'Two handles', reach: 1.85, genus: 2 }];
const BALL = makeSurface('sphere', 0.17);
const ROUND = { points: BALL.points.map((p) => unit(p)), normals: BALL.points.map((p) => unit(p)), faces: BALL.faces };
/** For every triangle, + if its three normals turn the way it does, − if the other way. */
const signOf = (s: Pick<Surface, 'normals'>, f: readonly number[]) => Math.sign(dot(s.normals[f[0]], cross(s.normals[f[1]], s.normals[f[2]])));
/**
 * How the surface bends at each corner: the area that the normals round it cover, over the area of the triangles round it.
 * Painted from corner to corner, so that the border between hills and saddles is not a saw.
 */
function paint(s: Surface): string[] {
  const [turn, area] = [s.points.map(() => 0), s.points.map(() => 0)];
  for (const f of s.faces) {
    const [a, b, c] = f.map((v) => s.points[v]);
    const t = dot(s.normals[f[0]], cross(s.normals[f[1]], s.normals[f[2]]));
    const size = Math.hypot(...cross(sub(b, a), sub(c, a)));
    for (const v of f) {
      turn[v] += t;
      area[v] += size;
    }
  }
  return turn.map((t, v) => blendHex('#2563a8', '#c2415c', 0.5 + (1.3 * t) / (area[v] || 1)));
}
/** Triangles whose normals surround a direction, with their signs. */
function facing(s: Surface, d: readonly number[]): { at: number[]; sign: number }[] {
  return s.faces.flatMap((f) => {
    const [a, b, c] = f.map((v) => s.normals[v]);
    const [u, v, w] = [dot(d, cross(b, c)), dot(d, cross(c, a)), dot(d, cross(a, b))];
    const sign = signOf(s, f);
    if (!sign || u * sign < 0 || v * sign < 0 || w * sign < 0) return [];
    const all = u + v + w;
    return [{ at: [0, 1, 2].map((k) => (u * s.points[f[0]][k] + v * s.points[f[1]][k] + w * s.points[f[2]][k]) / all), sign }];
  });
}
/** Every point of a surface faces some direction. Count the points that face a chosen one, with signs. */
export function GaussMapDemo() {
  const [kind, setKind] = useState<Kind>('torus');
  const { reach, genus } = KINDS.find((k) => k.id === kind)!;
  const base = useMemo(() => makeSurface(kind, kind === 'sphere' ? 0.17 : 0.15), [kind]);
  const [bent, setBent] = useState<{ of: Surface; at: number[][] } | null>(null);
  const [aim, setAim] = useState(() => unit([0.78, 0.5, 0.12]));
  const [tool, setTool] = useState<'turn' | 'out' | 'in'>('turn');
  const s = useMemo(() => {
    const at = bent?.of === base ? bent.at : base.points;
    return at === base.points ? base : { ...base, points: at, normals: normalsOf(at, base.faces) };
  }, [base, bent]);
  const hits = useMemo(() => facing(s, aim), [s, aim]);
  const up = hits.filter((h) => h.sign > 0).length;
  const down = hits.length - up;
  const shape = useMemo((): Shape3 => ({
    faces: skin(s, INK.space, { corner: paint(s) }),
    rods: hits.flatMap((h) => arrow3(h.at, h.at.map((v, i) => v + 0.42 * aim[i]), h.sign > 0 ? INK.loop : INK.law, 0.018)),
    balls: hits.map((h) => ({ at: h.at, colour: h.sign > 0 ? INK.loop : INK.law, r: 0.055 })),
  }), [s, hits, aim]);
  const ball: Shape3 = { faces: skin(ROUND, '#475569', { alpha: 0.8 }), rods: arrow3([0, 0, 0], aim.map((v) => 1.45 * v), INK.loop, 0.026), balls: [{ at: aim, colour: INK.loop, r: 0.09, id: 0 }] };
  const push = (eye: Eye) => ({
    move: (x: number, y: number) => {
      const hit = meet(eye, s, x, y);
      if (!hit) return;
      const next = pull(s.points, s.normals, hit.at, tool === 'out' ? 0.026 : -0.026, 0.26);
      if (next.every((p) => Math.hypot(...p) < reach * 1.1)) setBent({ of: base, at: next });
    },
  });
  const turnAim = (a: number, b: number) => setAim((v) => unit([v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1] + b, v[2] * Math.cos(a) - v[0] * Math.sin(a)]));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The surface, and the points that face the arrow’s way">
          <Scene3 shape={shape} reach={reach} label={`A surface with ${hits.length} points facing the chosen direction`} height={(w) => Math.min(410, Math.max(260, w * 0.9))} grab={tool === 'turn' ? undefined : (_, eye) => push(eye)} />
        </Panel>
        <Panel title="All directions. Drag the yellow one">
          <Scene3 shape={ball} reach={1.55} label="A ball of directions with one chosen" height={(w) => Math.min(410, Math.max(230, w * 0.9))}
            grab={(hit, eye) => (hit.kind === 'ball' ? { move: (x, y) => { const m = meet(eye, ROUND, x, y); if (m) setAim(unit(m.at)); } } : null)} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <OptionGroup aria-label="Dragging on the surface" value={tool} onValueChange={setTool} options={[{ value: 'turn', label: 'Turn' }, { value: 'out', label: 'Pull out' }, { value: 'in', label: 'Push in' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => turnAim(0.35, 0)}>Swing the arrow</ActionButton>
          <ActionButton onClick={() => turnAim(0, 0.25)}>Raise it</ActionButton>
          <ActionButton onClick={() => turnAim(0, -0.25)}>Lower it</ActionButton>
          <ActionButton disabled={bent?.of !== base} onClick={() => setBent(null)}>Smooth again</ActionButton>
        </div>
        <Legend><Key colour="#c2415c">bent like a hill or a bowl, +</Key><Key colour="#2563a8">bent like a saddle, −</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${up} − ${down} = ${signed(up - down)}`} label="hills and bowls minus saddles that face the arrow’s way" tone="amber" />
          <DemoStat value={signed(1 - genus)} label="1 − number of handles, half the Euler characteristic" />
        </div>
        <Callout>Move the arrow, or dent the surface as much as you like. Points appear and vanish in pairs, one of each colour, and the difference stays at {signed(1 - genus)}. That number is the degree of the map which sends each point to the direction it faces.</Callout>
        <DemoNote>The ball of all directions is covered {genus === 0 ? 'once on balance' : genus === 1 ? 'zero times on balance' : `${genus - 1} time${genus > 2 ? 's' : ''} backwards on balance`} here. Add up the curvature instead of counting and you get the theorem of Gauss and Bonnet. The mesh has {s.faces.length.toLocaleString('en-US')} triangles, and each covers a small triangle of directions.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
