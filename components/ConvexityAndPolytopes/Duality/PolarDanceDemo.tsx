'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { area, hull2, inside, polar, regular, type P2 } from '@/lib/polytopes/flat';
import { Callout, clamp, disc, fmt, frame2, Grip, HUES, INK, Pair, Panel, polygon, polyline, Stage } from '../shared/kit';

const START: P2[] = [[1.05, 0.15], [0.35, 0.95], [-0.75, 0.75], [-0.95, -0.35], [0.15, -0.9]];
const REACH = 1.75;
const tone = (i: number) => HUES[[0, 2, 3, 4, 6, 5, 7, 8, 9, 1][i % 10]];
/** A polygon and its partner: each corner of one is a wall of the other. */
export function PolarDanceDemo() {
  const [P, setP] = useState<P2[]>(START);
  const [even, setEven] = useState(false);
  const [lit, setLit] = useState<number | null>(0);
  const Q = useMemo(() => polar(P)!, [P]);
  const n = P.length;
  const good = (p: P2[]) => {
    const l = p.flat();
    if (l.some((v) => !Number.isFinite(v) || Math.abs(v) > 6)) return false;
    const c = hull2(p);
    const q = c.length === p.length && inside(c, [0, 0]) ? polar(c) : null;
    return !!q && q.every(([x, y]) => Math.hypot(x, y) < 6);
  };
  const paired = (p: P2[], i: number): P2[] => (even ? p.map((v, j) => (j === (i + n / 2) % n ? [-p[i][0], -p[i][1]] : v)) : p);
  const order = (p: P2[]) => {
    // Keep the corners in their order as long as the shape has no dents; refuse the move otherwise.
    const h = hull2(p);
    const at = h.findIndex((v) => v === p[0]);
    const same = h.length === p.length && p.every((v, i) => h[(at + i) % h.length] === v);
    return same;
  };
  const moveP = (i: number, to: P2) => {
    const next = paired(P.map((v, j) => (j === i ? [clamp(to[0], -1.6, 1.6), clamp(to[1], -1.6, 1.6)] : v)), i);
    if (good(next) && order(next)) setP(next);
    setLit(i);
  };
  // A corner of the partner is a side of the first: moving it means taking the partner of the partner.
  const moveQ = (i: number, to: P2) => {
    const next = paired(Q.map((v, j) => (j === i ? [clamp(to[0], -1.6, 1.6), clamp(to[1], -1.6, 1.6)] : v)), i);
    if (!good(next) || !order(next)) return;
    const back = polar(next)!;
    const p = back.map((_, j) => back[(j + n - 1) % n]);
    if (good(p)) setP(p);
  };
  const product = area(P) * area(Q);
  const make = (m: number, sym: boolean) => {
    setEven(sym);
    setLit(null);
    setP(regular(m, 1.05, 0.25));
  };
  const picture = (shape: P2[], other: 'P' | 'Q') => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const f = frame2(w, h, REACH);
    ctx.strokeStyle = INK.grid;
    ctx.beginPath();
    ctx.arc(f.X(0), f.Y(0), f.k, 0, 2 * Math.PI);
    ctx.stroke();
    polygon(ctx, f, shape, other === 'P' ? INK.shapeSoft : INK.partnerSoft, null);
    shape.forEach((a, i) => {
      const b = shape[(i + 1) % n];
      // Side i of P belongs to corner i of Q; side i of Q joins corners i and i + 1, which are sides of P at its corner i + 1.
      const j = other === 'P' ? i : (i + 1) % n;
      const on = other === 'P' ? false : lit === j;
      polyline(ctx, [[f.X(a[0]), f.Y(a[1])], [f.X(b[0]), f.Y(b[1])]], other === 'P' ? INK.shape : tone(j), on ? 6 : 2.6);
    });
    shape.forEach(([x, y], i) => disc(ctx, f.X(x), f.Y(y), 7, other === 'P' ? tone(i) : INK.partner));
    if (lit !== null) {
      const p = P[lit];
      const l = Math.hypot(...p);
      polyline(ctx, [[f.X(0), f.Y(0)], other === 'P' ? [f.X(p[0]), f.Y(p[1])] : [f.X(p[0] / l / l), f.Y(p[1] / l / l)]], tone(lit), 1.6, [4, 4]);
    }
    disc(ctx, f.X(0), f.Y(0), 3.5, INK.law);
  };
  const far = lit === null ? 1 : Math.hypot(...P[lit]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A shape: drag its corners" tone={INK.shape}>
          <Stage label="A polygon round the origin" height={(w) => Math.min(420, Math.max(290, w))} draw={picture(P, 'P')} overlay={(w, h) => {
            const f = frame2(w, h, REACH);
            return P.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} clear colour={tone(i)} name={`Corner ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(a, b) => moveP(i, f.at(a, b))} onNudge={(dx, dy) => moveP(i, [x + 0.03 * dx, y + 0.03 * dy])} />);
          }} />
        </Panel>
        <Panel title="Its partner: drag these, too" tone={INK.partner}>
          <Stage label="The polar partner of the polygon" height={(w) => Math.min(420, Math.max(290, w))} draw={picture(Q, 'Q')} overlay={(w, h) => {
            const f = frame2(w, h, REACH);
            return Q.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} clear colour={INK.partner} name={`Partner corner ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(a, b) => moveQ(i, f.at(a, b))} onNudge={(dx, dy) => moveQ(i, [x + 0.03 * dx, y + 0.03 * dy])} />);
          }} />
        </Panel>
      </Pair>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setEven(false); setLit(0); setP(START); }}>Five corners</ActionButton>
          <ActionButton onClick={() => make(3, false)}>Triangle</ActionButton>
          <ActionButton onClick={() => make(4, true)}>Square</ActionButton>
          <ActionButton onClick={() => make(6, true)}>Hexagon</ActionButton>
          <ActionButton onClick={() => make(20, true)}>Twenty corners</ActionButton>
          <ToggleButton pressed={even} disabled={n % 2 === 1} onPressedChange={(v) => { setEven(v); if (v) setP(regular(n, 1, 0.25)); }} aria-label="Opposite corners move together">Opposite corners move together</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(area(P))} label="area of the shape" />
          <DemoStat value={fmt(area(Q))} label="area of its partner" />
          <DemoStat value={fmt(product, 3)} label="one times the other" />
        </div>
        <Callout>
          {lit !== null ? `The marked corner is ${fmt(far)} from the middle, and the wall in its colour stands square to that direction at a distance of 1/${fmt(far)} = ${fmt(1 / far)}. Pull the corner out and the wall comes in. ` : ''}
          {even
            ? `For a shape whose opposite points match, the product always lies between 8, for any parallelogram, and π² ≈ 9.87, for an ellipse. Here it is ${fmt(product, 3)}.`
            : `The product of the areas is ${fmt(product, 3)}. It can be made as large as you like by going close to the middle, but never less than 27/4 = 6.75, which a triangle round its own middle reaches.`}
        </Callout>
        <DemoNote>The grey circle has radius 1. The partner of the partner is the shape itself, which is why you can drag either one. Moves that would make a dent, or leave the middle outside, are refused.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
