'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { dotsOf, emptyTriangles, twiceArea } from '@/lib/polytopes/dots';
import { crossesItself, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, frame2, Grip, HUES, INK, Key, Legend, polygon, Stage } from '../shared/kit';

const SETS: { name: string; shape: P2[] }[] = [
  { name: 'Fish', shape: [[-6, 0], [-2, 3], [3, 1], [6, 4], [5, 0], [6, -3], [3, -1], [-2, -3]] },
  { name: 'Triangle', shape: [[-5, -3], [5, -2], [1, 4]] },
  { name: 'Needle', shape: [[-6, -4], [6, 3], [5, 3]] },
  { name: 'Star', shape: [[0, 4], [1, 1], [5, 1], [2, -1], [3, -4], [0, -2], [-3, -4], [-2, -1], [-5, 1], [-1, 1]] },
];
const [WIDE, TALL] = [7, 5];
const show = (v: P2) => `${v[0]}, ${v[1]}`;
const cross = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** A polygon with a side lying on another, or a corner on another side, has no clear inside. */
const sound = (p: readonly P2[]) => {
  if (crossesItself(p) || twiceArea(p) === 0) return false;
  return p.every((v, k) => p.every((a, i) => {
    const j = (i + 1) % p.length;
    if (k === i || k === j) return true;
    const b = p[j];
    return cross(a, b, v) !== 0 || Math.min(a[0], b[0]) > v[0] || v[0] > Math.max(a[0], b[0]) || Math.min(a[1], b[1]) > v[1] || v[1] > Math.max(a[1], b[1]);
  }));
};
/** Pick's theorem on a board of dots: the area by counting. */
export function PickDemo() {
  const [shape, setShape] = useState<P2[]>(SETS[0].shape);
  const [cut, setCut] = useState(false);
  const dots = useMemo(() => dotsOf(shape), [shape]);
  const pieces = useMemo(() => (cut ? emptyTriangles(shape) : []), [shape, cut]);
  const [I, B] = [dots.inside.length, dots.border.length];
  const area = twiceArea(shape) / 2;
  const move = (i: number, [x, y]: P2) => {
    const to: P2 = [clamp(Math.round(x), -WIDE, WIDE), clamp(Math.round(y), -TALL, TALL)];
    const next = shape.map((p, j) => (j === i ? to : p));
    if (sound(next)) setShape(next);
  };
  const add = () => {
    // A new corner at a dot on the border, or next to the middle of the longest side.
    const tries = shape.flatMap((a, i) => {
      const b = shape[(i + 1) % shape.length];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ i, l, to: [clamp(Math.round(m[0]) + dx, -WIDE, WIDE), clamp(Math.round(m[1]) + dy, -TALL, TALL)] as P2 })));
    }).sort((a, b) => b.l - a.l);
    const good = tries.map(({ i, to }) => [...shape.slice(0, i + 1), to, ...shape.slice(i + 1)]).find(sound);
    if (good) setShape(good);
  };
  const drop = () => {
    const good = shape.map((_, i) => shape.filter((_v, j) => j !== shape.length - 1 - i)).find(sound);
    if (good) setShape(good);
  };
  const frame = (w: number, h: number) => frame2(w, h, (Math.min(w, h) * Math.max((2 * WIDE + 1.2) / w, (2 * TALL + 1.2) / h)) / 2);
  return (
    <DemoFrame>
      <Stage
        label={`A polygon with ${I} dots inside and ${B} on its border`}
        height={(w) => Math.min(520, Math.max(270, w * 0.72))}
        draw={(ctx, w, h) => {
          const f = frame(w, h);
          if (cut) pieces.forEach((t, i) => polygon(ctx, f, t, `${HUES[[0, 1, 4, 3][i % 4]]}55`, 'rgba(226, 232, 240, 0.55)', 1));
          polygon(ctx, f, shape, cut ? null : INK.shapeSoft, INK.shape, 2.6);
          for (let x = -WIDE; x <= WIDE; x++) for (let y = -TALL; y <= TALL; y++) disc(ctx, f.X(x), f.Y(y), 1.6, 'rgba(148, 163, 184, 0.6)');
          const r = clamp(f.k * 0.17, 3, 6);
          for (const [x, y] of dots.inside) disc(ctx, f.X(x), f.Y(y), r, INK.answer);
          for (const [x, y] of dots.border) disc(ctx, f.X(x), f.Y(y), r, INK.partner);
        }}
        overlay={(w, h) => {
          const f = frame(w, h);
          return shape.map((p, i) => <Grip key={i} x={f.X(p[0])} y={f.Y(p[1])} size={20} colour={INK.shape} name={`Corner ${i + 1}`} value={show(p)} onMove={(a, b) => move(i, f.at(a, b))} onNudge={(dx, dy) => move(i, [p[0] + Math.sign(dx), p[1] + Math.sign(dy)])} />);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SETS.map((s) => <ActionButton key={s.name} onClick={() => setShape(s.shape)}>{s.name}</ActionButton>)}
          <ActionButton disabled={shape.length >= 14} onClick={add}>One corner more</ActionButton>
          <ActionButton disabled={shape.length <= 3} onClick={drop}>One corner less</ActionButton>
          <ToggleButton pressed={cut} onPressedChange={setCut} aria-label="Cut into empty triangles">Cut into empty triangles</ToggleButton>
        </div>
        <Legend>
          <Key colour={INK.answer} dot>dots inside</Key>
          <Key colour={INK.partner} dot>dots on the border</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={I} label="dots inside" />
          <DemoStat value={B} label="dots on the border" />
          <DemoStat value={area} label="area, measured" />
        </div>
        <Callout>
          {cut
            ? `${pieces.length} triangles with no dots but their corners, each of area ½. However the shape is cut into such triangles, there are 2 × ${I} + ${B} − 2 = ${2 * I + B - 2} of them.`
            : `${I} inside, plus half of ${B} on the border, minus 1: that is ${I + B / 2 - 1}, and it is the area. Move a corner and count again.`}
        </Callout>
        <DemoNote>Corners jump from dot to dot. Moves that would make the border cross or touch itself are refused.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
