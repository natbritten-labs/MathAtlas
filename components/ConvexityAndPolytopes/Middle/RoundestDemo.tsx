'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { ellipseArea, ellipseLoop, roundEllipse } from '@/lib/polytopes/climb';
import { area, hull2, regular, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, fmt, frame2, Grip, INK, Key, Legend, Pair, Panel, polygon, Stage } from '../shared/kit';

const START: P2[] = [[-1.1, -0.5], [0.3, -0.75], [1.15, 0.2], [0.75, 0.55], [-0.6, 0.35]];
/** The smallest ellipse round a shape, and how much of it always fits inside. */
export function RoundestDemo() {
  const [pts, setPts] = useState<P2[]>(START);
  const [even, setEven] = useState(false);
  const K = useMemo(() => hull2(pts), [pts]);
  const e = useMemo(() => roundEllipse(K, 1e-6)!, [K]);
  const floor = even ? Math.SQRT1_2 : 0.5;
  const { centre: [cx, cy], shape: [[a, b], [, d]] } = e;
  // The largest copy of the ellipse about its centre that stays inside: the first wall it meets.
  const fits = Math.min(...K.map((p, i) => {
    const q = K[(i + 1) % K.length];
    const n = [q[1] - p[1], p[0] - q[0]];
    return (n[0] * (p[0] - cx) + n[1] * (p[1] - cy)) / Math.sqrt(a * n[0] * n[0] + 2 * b * n[0] * n[1] + d * n[1] * n[1]);
  }));
  // The stretch that makes the ellipse a disc: undo the Cholesky factor.
  const l = Math.sqrt(a);
  const m = b / l;
  const r = Math.sqrt(d - m * m);
  const even2 = ([x, y]: P2): P2 => [(x - cx) / l, (y - cy - (m * (x - cx)) / l) / r];
  const move = (i: number, to: P2) => {
    const v: P2 = [clamp(to[0], -1.3, 1.3), clamp(to[1], -1.1, 1.1)];
    const n = pts.length;
    const next = pts.map((q, j): P2 => (j === i ? v : even && j === (i + n / 2) % n ? [-v[0], -v[1]] : q));
    const h = hull2(next);
    if (h.length > 2 && area(h) > 0.12) setPts(next);
  };
  const touching = K.filter((p) => {
    const [x, y] = even2(p);
    return Math.hypot(x, y) > 0.9985;
  });
  const set = (p: P2[], sym: boolean) => {
    setPts(p);
    setEven(sym);
  };
  const pairUp = (v: boolean) => {
    if (!v) return setEven(false);
    const half = pts.length / 2;
    const p = pts.map((q, i): P2 => (i < half ? q : [-pts[i - half][0], -pts[i - half][1]]));
    set(area(hull2(p)) > 0.12 ? p : regular(pts.length, 1), true);
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A shape and the smallest ellipse round it" tone={INK.shape}>
          <Stage
            label="A polygon, the smallest ellipse round it, and a smaller copy inside"
            height={(w) => Math.min(430, Math.max(300, w * 0.9))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, 1.5);
              polygon(ctx, f, ellipseLoop(e), INK.answerSoft, INK.answer, 2.4);
              polygon(ctx, f, K, 'rgba(251, 113, 133, 0.35)', INK.shape, 2.4);
              polygon(ctx, f, ellipseLoop(e, fits), null, INK.answer, 1.6);
              polygon(ctx, f, ellipseLoop(e, floor), 'rgba(248, 250, 252, 0.14)', INK.law, 1.8, [5, 5]);
              for (const [x, y] of touching) disc(ctx, f.X(x), f.Y(y), 5, INK.answer);
            }}
            overlay={(w, h) => {
              const f = frame2(w, h, 1.5);
              return pts.length > 12 ? null : pts.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} size={20} colour={INK.shape} name={`Corner ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(p, q) => move(i, f.at(p, q))} onNudge={(dx, dy) => move(i, [x + 0.03 * dx, y + 0.03 * dy])} />);
            }}
          />
        </Panel>
        <Panel title="The same, stretched until the ellipse is a disc" tone={INK.answer}>
          <Stage
            label="The polygon after a stretch that makes its ellipse a disc"
            height={(w) => Math.min(430, Math.max(280, w * 0.85))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, 1.15);
              polygon(ctx, f, regular(90), INK.answerSoft, INK.answer, 2.4);
              polygon(ctx, f, K.map(even2), 'rgba(251, 113, 133, 0.35)', INK.shape, 2.4);
              polygon(ctx, f, regular(90, fits), null, INK.answer, 1.6);
              polygon(ctx, f, regular(90, floor), 'rgba(248, 250, 252, 0.14)', INK.law, 1.8, [5, 5]);
              for (const p of touching) disc(ctx, f.X(even2(p)[0]), f.Y(even2(p)[1]), 5, INK.answer);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => set(START, false)}>Five corners</ActionButton>
          <ActionButton onClick={() => set([[-1, -0.7], [1.2, -0.4], [0.1, 0.8]], false)}>Triangle</ActionButton>
          <ActionButton onClick={() => set([[-1.2, -0.55], [0.5, -0.65], [1.2, 0.55], [-0.5, 0.65]], true)}>Four, in pairs</ActionButton>
          <ActionButton onClick={() => set(regular(8, 1).map(([x, y]): P2 => [1.2 * x, 0.6 * y]), true)}>Eight, in pairs</ActionButton>
          <ToggleButton pressed={even} disabled={pts.length % 2 === 1} onPressedChange={pairUp} aria-label="Opposite corners move together">Opposite corners move together</ToggleButton>
        </div>
        <Legend>
          <Key colour={INK.answer}>smallest ellipse round it, and the largest copy that fits inside</Key>
          <Key colour={INK.law} dashed>the copy that always fits</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(fits, 3)} label="size of the largest copy inside" />
          <DemoStat value={even ? '0.707' : '0.500'} label={even ? 'never less, for shapes with opposite pairs' : 'never less, for any convex shape'} />
          <DemoStat value={`${fmt((100 * area(K)) / ellipseArea(e), 1)}%`} label="of the ellipse is filled by the shape" />
        </div>
        <Callout>
          {fits < floor + 0.004
            ? even ? 'As bad as it gets: a parallelogram. Its ellipse, shrunk by √2, just touches the sides.' : 'As bad as it gets: a triangle. Its ellipse, shrunk to half, just touches the sides.'
            : `This shape is rounder than it has to be: the ellipse fits inside once it is shrunk to ${fmt(fits, 3)}. Pull the corners and try to get below ${even ? '1/√2' : '½'}.`}
        </Callout>
        <DemoNote>Yellow dots are where the shape touches its ellipse. There are at least {even ? 'four' : 'three'}, or the ellipse could be made smaller.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
