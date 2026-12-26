'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { centroid, common, hull2, nearest, regular, rotate, shift, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, fmt, frame2, Grip, INK, Key, KeepPoint, LabeledSlider, Legend, line, polygon, Stage } from '../shared/kit';

const bean: P2[] = Array.from({ length: 41 }, (_, i): P2 => {
  const a = -2.35 + (4.7 * i) / 40;
  return [0.62 * Math.cos(a + Math.PI), 0.62 * Math.sin(a + Math.PI)];
});
const HOOK: P2[] = [...bean, ...bean.slice().reverse().map(([x, y]): P2 => [x * 0.56, y * 0.56])];
const FIRST: Record<string, { name: string; shape: P2[] }> = {
  five: { name: 'Five corners', shape: regular(5, 0.45, 0.3) },
  long: { name: 'Long', shape: [[-0.62, -0.12], [0.62, -0.12], [0.62, 0.12], [-0.62, 0.12]] },
  hook: { name: 'With a dent', shape: HOOK },
};
const cross = (a: P2, b: P2, c: P2, d: P2) => {
  const t = (p: P2, q: P2, r: P2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return t(a, b, c) * t(a, b, d) < 0 && t(c, d, a) * t(c, d, b) < 0;
};
/** Two shapes with no dents that do not touch can always be parted by a straight line. */
export function SeparateDemo() {
  const [kind, setKind] = useState('five');
  const [a, setA] = useState<P2>([-0.55, 0.1]);
  const [b, setB] = useState<P2>([0.5, -0.1]);
  const [spin, setSpin] = useState(20);
  const A = useMemo(() => shift(FIRST[kind].shape, a), [kind, a]);
  const B = useMemo(() => shift(rotate(regular(3, 0.42), (spin * Math.PI) / 180), b), [spin, b]);
  const hollow = kind === 'hook';
  const wrap = useMemo(() => (hollow ? hull2(A) : A), [hollow, A]);
  const near = nearest(wrap, B);
  const touch = useMemo(() => {
    if (!hollow) return near.gap <= 1e-9;
    const sides = (p: P2[]) => p.map((q, i): [P2, P2] => [q, p[(i + 1) % p.length]]);
    if (sides(A).some(([p, q]) => sides(B).some(([r, s]) => cross(p, q, r, s)))) return true;
    const c = centroid(B);
    let odd = false;
    A.forEach(([x, y], i) => {
      const [u, v] = A[(i + 1) % A.length];
      if (y > c[1] !== v > c[1] && c[0] < x + ((c[1] - y) / (v - y)) * (u - x)) odd = !odd;
    });
    return odd;
  }, [hollow, A, B, near.gap]);
  const apart = near.gap > 1e-9;
  const bound = (p: P2): P2 => [clamp(p[0], -1.35, 1.35), clamp(p[1], -0.85, 0.85)];
  return (
    <DemoFrame>
      <Stage
        label="Two shapes and, if there is one, the widest gap between them"
        height={(w) => Math.min(440, Math.max(290, w * 0.6))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, 1);
          if (apart) {
            const m: P2 = [(near.from[0] + near.to[0]) / 2, (near.from[1] + near.to[1]) / 2];
            const [nx, ny] = [(near.to[0] - near.from[0]) / near.gap, (near.to[1] - near.from[1]) / near.gap];
            // The empty street between the shapes, and the line down its middle.
            const L = 4;
            polygon(ctx, f, [[near.from[0] - ny * L, near.from[1] + nx * L], [near.from[0] + ny * L, near.from[1] - nx * L], [near.to[0] + ny * L, near.to[1] - nx * L], [near.to[0] - ny * L, near.to[1] + nx * L]], INK.cutSoft, null);
            line(ctx, f.X(m[0] - ny * L), f.Y(m[1] + nx * L), f.X(m[0] + ny * L), f.Y(m[1] - nx * L), INK.cut, 2.5);
          }
          if (hollow) polygon(ctx, f, wrap, null, INK.mute, 1.4, [5, 5]);
          polygon(ctx, f, A, INK.shapeSoft, INK.shape, 2.5);
          polygon(ctx, f, B, INK.partnerSoft, INK.partner, 2.5);
          if (!apart) {
            const both = common(wrap, B);
            if (both.length > 2) polygon(ctx, f, both, INK.wrongSoft, INK.wrong, 2, hollow && !touch ? [4, 4] : []);
          } else {
            line(ctx, f.X(near.from[0]), f.Y(near.from[1]), f.X(near.to[0]), f.Y(near.to[1]), INK.answer, 2.5);
            for (const p of [near.from, near.to]) disc(ctx, f.X(p[0]), f.Y(p[1]), 4.5, INK.answer);
          }
        }}
        overlay={(w, h) => {
          const f = frame2(w, h, 1);
          return ([[a, setA, INK.shape, 'Red shape'], [b, setB, INK.partner, 'Blue triangle']] as const).map(([p, set, colour, name]) => (
            <Grip key={name} x={f.X(p[0])} y={f.Y(p[1])} colour={colour} size={20} name={name} value={`${fmt(p[0])}, ${fmt(p[1])}`} onMove={(x, y) => set(bound(f.at(x, y)))} onNudge={(dx, dy) => set(bound([p[0] + 0.03 * dx, p[1] + 0.03 * dy]))} />
          ));
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Red shape" value={kind} onValueChange={setKind} options={Object.entries(FIRST).map(([value, s]) => ({ value, label: s.name }))} />
        <LabeledSlider label="Turn the triangle" value={spin} min={0} max={120} displayValue={`${spin}°`} onValueChange={setSpin} />
        <KeepPoint name="red" x={a[0]} y={a[1]} max={1.7} onRestore={(x, y) => setA(bound([x, y]))} />
        <KeepPoint name="blue" x={b[0]} y={b[1]} max={1.7} onRestore={(x, y) => setB(bound([x, y]))} />
        <Legend>
          <Key colour={INK.cut}>a line that parts them</Key>
          <Key colour={INK.answer}>shortest way across</Key>
          {hollow && <Key colour={INK.mute} dashed>string round the red shape</Key>}
        </Legend>
        <DemoStat value={apart ? fmt(near.gap, 3) : 'no straight gap'} label="width of the widest straight street between them" />
        <Callout>
          {apart
            ? 'The teal street is as wide as any straight street between the two can be. Its walls stand square to the shortest way across, at both ends of it.'
            : touch
              ? 'They overlap, so of course no line can part them. Pull them apart by any amount, and one will appear.'
              : 'They do not touch, and still no straight line parts them: the triangle is inside the dent. A shape with no dents could never do this.'}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
