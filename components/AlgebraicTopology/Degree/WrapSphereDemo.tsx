'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { degreeOf, fromBall, placesOver, toBall, valueAt, type BallMap } from '@/lib/algebraic-topology/rational';
import type { C } from '@/lib/algebraic-topology/octagon';
import { unit } from '@/lib/polytopes/vec';
import { Callout, INK, Key, Legend, Pair, Panel, plural, Scene3, signed, type Shape3 } from '../shared/kit';
import { meet, type Face3 } from '../shared/draw';

const [M, N] = [64, 128];
const at = (i: number, j: number): number[] => {
  const [a, b] = [(Math.PI * i) / M, (2 * Math.PI * j) / N];
  return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
};
const POINTS = Array.from({ length: (M + 1) * (N + 1) }, (_, k) => at(Math.floor(k / (N + 1)), k % (N + 1)));
const QUADS = Array.from({ length: M * N }, (_, k) => {
  const [i, j] = [Math.floor(k / N), k % N];
  const v = [i * (N + 1) + j, i * (N + 1) + j + 1, (i + 1) * (N + 1) + j + 1, (i + 1) * (N + 1) + j];
  return i === 0 ? [v[2], v[3], v[0]] : i === M - 1 ? [v[0], v[1], v[2]] : v;
});
const TRIANGLES = QUADS.flatMap((q) => (q.length === 3 ? [q] : [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]));
/** A ball painted like a beach ball: twelve segments, light at the top and dark at the bottom, with a chequer. */
const paint = (p: readonly number[]): string => {
  const turn = (Math.atan2(p[2], p[0]) / (2 * Math.PI) + 1) % 1;
  const band = Math.floor(((p[1] + 1) / 2) * 5.999);
  const s = Math.floor(turn * 12);
  const l = 0.3 + 0.075 * band + ((s + band) % 2 ? 0.07 : 0);
  const k = (n: number) => {
    const q = (n + s) % 12;
    return Math.round(255 * (l - 0.72 * Math.min(l, 1 - l) * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0');
  };
  return `#${k(0)}${k(8)}${k(4)}`;
};
const faces = (colour: (p: readonly number[]) => string): Face3[] => QUADS.map((q) => {
  const loop = q.map((v) => POINTS[v]);
  const m = unit(loop.reduce((s, p) => s.map((x, i) => x + p[i]), [0, 0, 0]));
  return { loop, normals: loop, colour: colour(m) };
});
const TARGET = faces(paint);
const PRESETS: { id: string; name: string; zeros: C[]; poles: C[] }[] = [
  { id: 'one', name: 'One and one', zeros: [[0.5, 0.2]], poles: [[-1.4, 0.4]] },
  { id: 'three', name: 'Three and two', zeros: [[0.7, 0.1], [-0.4, 0.7], [-0.3, -0.8]], poles: [[1.5, 1.1], [-1.9, -0.3]] },
  { id: 'power', name: 'z⁴', zeros: [[0, 0], [0, 0], [0, 0], [0, 0]], poles: [] },
  { id: 'five', name: 'Two and five', zeros: [[0.4, 0.3], [-0.5, -0.4]], poles: [[1.2, 0], [0.4, 1.2], [-1, 0.8], [-1, -0.8], [0.4, -1.2]] },
];
/** Wrap one ball round another. Each point below is covered the same number of times, whatever the wrapping looks like. */
export function WrapSphereDemo() {
  const [map, setMap] = useState<BallMap>({ zeros: PRESETS[1].zeros, poles: PRESETS[1].poles, mirror: false });
  const [preset, setPreset] = useState('three');
  const [aim, setAim] = useState(() => unit([0.75, 0.35, 0.6]));
  const cover = useMemo(() => faces((p) => paint(toBall(...valueAt(map, fromBall(p))))), [map]);
  const over = useMemo(() => placesOver(map, aim), [map, aim]);
  const all = [...map.zeros.map((z) => ({ z, zero: true })), ...map.poles.map((z) => ({ z, zero: false }))];
  const shape: Shape3 = {
    faces: cover,
    balls: [...all.map(({ z, zero }, id) => ({ at: toBall(z, [1, 0]).map((v) => 1.02 * v), colour: zero ? '#475569' : INK.law, r: 0.07, id })), ...over.map((p) => ({ at: p.map((v) => 1.02 * v), colour: INK.loop, r: 0.06 }))],
  };
  const target: Shape3 = { faces: TARGET, balls: [{ at: aim.map((v) => 1.02 * v), colour: INK.loop, r: 0.09, id: 0 }] };
  const d = degreeOf(map);
  const BALL = { points: POINTS, faces: TRIANGLES };
  const change = (zeros: C[], poles: C[]) => {
    setPreset('');
    setMap({ ...map, zeros, poles });
  };
  const any = (): C => [2 * Math.random() - 1, 2 * Math.random() - 1];
  // Several places may have run together; count those that can still be told apart.
  const apart = over.filter((p, i) => over.findIndex((q) => Math.hypot(...p.map((v, k) => v - q[k])) < 0.02) === i).length;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The ball that wraps, painted by where each point lands">
          <Scene3 shape={shape} reach={1.16} label={`A ball wrapped ${Math.abs(d)} times`} height={(w) => Math.min(410, Math.max(280, w * 0.92))}
            grab={(hit, eye) => (hit.kind !== 'ball' || hit.id === undefined || hit.id < 0 ? null : {
              move: (x, y) => {
                const m = meet(eye, BALL, x, y);
                if (!m || m.at[1] > 0.985) return;
                const z = fromBall(unit(m.at));
                const k = hit.id;
                if (k < map.zeros.length) change(map.zeros.map((v, i) => (i === k ? z : v)), map.poles);
                else change(map.zeros, map.poles.map((v, i) => (i + map.zeros.length === k ? z : v)));
              },
            })} />
        </Panel>
        <Panel title="The ball below. Drag the yellow dot">
          <Scene3 shape={target} reach={1.16} label="The target ball" height={(w) => Math.min(410, Math.max(260, w * 0.92))}
            grab={(hit, eye) => (hit.kind === 'ball' ? { move: (x, y) => { const m = meet(eye, BALL, x, y); if (m) setAim(unit(m.at)); } } : null)} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Ready-made maps" value={preset} onValueChange={(v) => { const p = PRESETS.find((x) => x.id === v)!; setPreset(v); setMap({ ...map, zeros: p.zeros, poles: p.poles }); }} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={map.zeros.length > 5} onClick={() => change([...map.zeros, any()], map.poles)}>One more grey dot</ActionButton>
          <ActionButton disabled={map.poles.length > 5} onClick={() => change(map.zeros, [...map.poles, any()])}>One more white dot</ActionButton>
          <ActionButton disabled={map.zeros.length + map.poles.length < 2} onClick={() => (map.poles.length > map.zeros.length ? change(map.zeros, map.poles.slice(0, -1)) : change(map.zeros.slice(0, -1), map.poles))}>One fewer</ActionButton>
          <ActionButton onClick={() => setAim(unit([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]))}>Another point below</ActionButton>
          <ToggleButton pressed={map.mirror} onPressedChange={(v) => setMap({ ...map, mirror: v })}>Through a mirror</ToggleButton>
        </div>
        <Legend><Key colour={INK.loop} dot>a point below, and all points that land on it</Key><Key colour="#475569" dot>lands at the bottom</Key><Key colour={INK.law} dot>lands at the top</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={over.length} label={apart < over.length ? `points above the yellow one, counted with multiplicity; ${plural(apart, 'place')}` : 'points above the yellow one'} tone="amber" />
          <DemoStat value={signed(d)} label={`degree${map.mirror ? ', negative because the mirror turns the ball inside out' : ''}`} />
        </div>
        <Callout>Drag the dots on the wrapping ball and the paint swims, but every point below keeps {plural(Math.abs(d), 'point')} above it. The count could change only by a jump, and nothing here jumps{over.length !== Math.abs(d) ? '. Just now two dots of different kinds have met and cancelled' : ''}.</Callout>
        <DemoNote>The map is a fraction: a product over the grey dots divided by a product over the white ones, with the ball seen as the plane and one point more. Its degree is the larger of the two numbers of dots. Heinz Hopf proved in the 1920s that two maps from a ball to a ball can be bent into each other exactly when their degrees agree.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
