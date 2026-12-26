'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { area, hull2, regular, rotate, stretch, sum, type P2 } from '@/lib/polytopes/flat';
import { Callout, chart, clamp, disc, fmt, frame2, Grip, INK, Key, LabeledSlider, Legend, Pair, Panel, polygon, polyline, Stage } from '../shared/kit';

type Two = [P2[], P2[]];
const plank = (angle: number) => rotate([[-0.8, -0.05], [0.8, -0.05], [0.8, 0.05], [-0.8, 0.05]], angle);
const SETS: { name: string; two: Two }[] = [
  { name: 'Triangle and kite', two: [[[-0.75, -0.5], [0.8, -0.35], [-0.1, 0.8]], [[0, -0.7], [0.42, 0.1], [0, 0.45], [-0.42, 0.1]]] },
  { name: 'Square and disc', two: [regular(4, 0.85, Math.PI / 4), regular(40, 0.6)] },
  { name: 'Triangle and its mirror', two: [regular(3, 0.85, Math.PI / 2), regular(3, 0.85, -Math.PI / 2)] },
  { name: 'Two thin planks', two: [plank(0), plank(Math.PI / 2)] },
  { name: 'One shape, twice', two: [regular(5, 0.85, 0.3), regular(5, 0.5, 0.3)] },
];
const REACH = 1.12;
const TOP = 1.5;
const along = (a: P2, b: P2, shape: readonly P2[]) => shape.some((p, i) => {
  const q = shape[(i + 1) % shape.length];
  const [x, y, u, v] = [b[0] - a[0], b[1] - a[1], q[0] - p[0], q[1] - p[1]];
  const l = Math.hypot(x, y) * Math.hypot(u, v);
  return l > 1e-12 && Math.abs(x * v - y * u) < 1e-6 * l && x * u + y * v > 0;
});
/** Two shapes added, point by point, with the Brunn–Minkowski inequality checked as they are pulled about. */
export function AddShapesDemo() {
  const [pts, setPts] = useState<Two>(SETS[0].two);
  const [t, setT] = useState(1);
  const [A, B] = useMemo(() => [hull2(pts[0]), hull2(pts[1])], [pts]);
  const tB = useMemo(() => stretch(B, t), [B, t]);
  const S = useMemo(() => (t > 0 ? sum(A, tB) : A), [A, tB, t]);
  const [a, b, s] = [area(A), area(B), area(S)];
  const [mine, floor] = [Math.sqrt(s), Math.sqrt(a) + t * Math.sqrt(b)];
  const mixed = useMemo(() => (area(sum(A, B)) - a - b) / 2, [A, B, a, b]);
  const top = Math.sqrt(a + 2 * TOP * mixed + TOP * TOP * b);
  const move = (which: 0 | 1, i: number, to: P2) => {
    const next = pts[which].map((p, j): P2 => (j === i ? [clamp(to[0], -1, 1), clamp(to[1], -1, 1)] : p));
    if (area(hull2(next)) < 0.02) return;
    setPts(which ? [pts[0], next] : [next, pts[1]]);
  };
  const editor = (which: 0 | 1) => {
    const [shape, raw, colour, soft, name] = which ? ([B, pts[1], INK.partner, INK.partnerSoft, 'Second shape'] as const) : ([A, pts[0], INK.shape, INK.shapeSoft, 'First shape'] as const);
    return (
      <Panel title={which ? 'The second shape: drag its corners' : 'The first shape: drag its corners'} tone={colour}>
        <Stage
          label={name}
          height={(w) => Math.min(300, Math.max(200, w * 0.62))}
          draw={(ctx, w, h) => {
            const f = frame2(w, h, REACH);
            polygon(ctx, f, shape, soft, colour, 2.4);
            disc(ctx, f.X(0), f.Y(0), 3, INK.law);
          }}
          overlay={(w, h) => {
            const f = frame2(w, h, REACH);
            return raw.length > 12 ? null : raw.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} size={18} colour={colour} name={`${name}, corner ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(p, q) => move(which, i, f.at(p, q))} onNudge={(dx, dy) => move(which, i, [x + 0.03 * dx, y + 0.03 * dy])} />);
          }}
        />
      </Panel>
    );
  };
  const gap = mine / floor - 1;
  return (
    <DemoFrame>
      <Pair>
        {editor(0)}
        {editor(1)}
      </Pair>
      <Pair>
        <Panel title="The sum: the second, stamped on every point of the first" tone={INK.answer}>
          <Stage
            label="The sum of the two shapes"
            height={(w) => Math.min(420, Math.max(290, w * 0.85))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, Math.max(1.1, 1.06 * Math.max(...S.flat().map(Math.abs))));
              polygon(ctx, f, S, INK.answerSoft, null);
              if (t > 0) for (const [x, y] of A) polygon(ctx, f, tB.map(([u, v]): P2 => [x + u, y + v]), INK.partnerSoft, 'rgba(56, 189, 248, 0.45)', 1);
              polygon(ctx, f, A, INK.shapeSoft, 'rgba(251, 113, 133, 0.7)', 1.2, [4, 4]);
              S.forEach((p, i) => {
                const q = S[(i + 1) % S.length];
                const [one, two] = [along(p, q, A), along(p, q, B)];
                polyline(ctx, [[f.X(p[0]), f.Y(p[1])], [f.X(q[0]), f.Y(q[1])]], one && two ? INK.answer : two ? INK.partner : INK.shape, 3.4);
              });
              disc(ctx, f.X(0), f.Y(0), 3, INK.law);
            }}
          />
        </Panel>
        <Panel title="Square root of the area, as the second grows" tone={INK.answer}>
          <Stage
            label="The square root of the area of the sum against the size of the second shape, above a straight line"
            height={(w) => Math.min(420, Math.max(240, w * 0.7))}
            draw={(ctx, w, h) => {
              const y1 = Math.ceil(top * 1.1);
              const c = chart(ctx, w, h, { x: [0, TOP], y: [0, y1], xTicks: [0, 0.5, 1, 1.5], yTicks: Array.from({ length: y1 + 1 }, (_, i) => i), xText: (v) => `× ${v}`, yName: '√area of the sum', xName: 'size of the second shape' });
              c.curve([[0, Math.sqrt(a)], [TOP, Math.sqrt(a) + TOP * Math.sqrt(b)]], INK.law, 1.8, [6, 5]);
              c.curve(Array.from({ length: 61 }, (_, i): [number, number] => {
                const u = (TOP * i) / 60;
                return [u, Math.sqrt(a + 2 * u * mixed + u * u * b)];
              }), INK.answer, 2.6);
              c.dot(t, mine, INK.answer, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SETS.map((v) => <ActionButton key={v.name} onClick={() => setPts(v.two)}>{v.name}</ActionButton>)}
        </div>
        <LabeledSlider label="Size of the second shape" value={t} min={0} max={TOP} step={0.05} displayValue={`× ${fmt(t)}`} onValueChange={setT} />
        <Legend>
          <Key colour={INK.shape}>sides that come from the first</Key>
          <Key colour={INK.partner}>from the second</Key>
          <Key colour={INK.answer}>from both</Key>
          <Key colour={INK.law} dashed>what equal shapes would give</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(mine, 3)} label="√area of the sum" />
          <DemoStat value={fmt(floor, 3)} label="the two √areas, added" />
          <DemoStat value={`${A.length} + ${B.length}`} label={`sides of the two; the sum has ${S.length}`} />
        </div>
        <Callout>
          {t === 0
            ? 'The second shape has shrunk to a point, and adding a point changes nothing. Let it grow.'
            : gap < 1e-6
              ? 'Exactly on the dashed line. That happens only when the two are the same shape, at different sizes.'
              : `The sum is larger than it has to be: its √area beats the dashed line by ${fmt(100 * gap, 1)}%. Pull the corners about as you like. You can get close to the line, but never below it.`}
        </Callout>
        <DemoNote>A corner pulled inside the others stops counting: each shape is the hull of its corners. The white dot is the origin; moving a shape only moves the sum.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
