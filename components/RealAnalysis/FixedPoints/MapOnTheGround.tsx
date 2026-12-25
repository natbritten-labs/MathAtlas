'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { applyMap, fixedPoint, fromCorners, stretch, type Affine, type Pt } from '@/lib/real-analysis/fixed-points';
import { INK, Key, Legend, Stage, Stat, DemoCallout, clamp, cross, disc, equalScales, line, plain, type Ctx } from '../shared/kit';

const [W, H] = [1.5, 1];
interface Corners {
  /** Where the map's lower corners and one upper corner lie on the ground. */
  o: Pt;
  u: Pt;
  v: Pt;
}
const WAYS: Record<string, Corners> = {
  Dropped: { o: [0.42, 0.14], u: [1.22, 0.36], v: [0.27, 0.68] },
  'Face down': { o: [1.2, 0.2], u: [0.42, 0.3], v: [1.27, 0.72] },
  Rolled: { o: [0.35, 0.3], u: [1.15, 0.3], v: [0.55, 0.42] },
  'Too large': { o: [-0.12, 0.08], u: [1.5, -0.14], v: [0.05, 1.08] },
};
const COAST: Pt[] = Array.from({ length: 140 }, (_, i) => {
  const t = (i / 140) * 2 * Math.PI;
  const r = 0.86 + 0.09 * Math.sin(3 * t + 0.6) + 0.06 * Math.sin(5 * t + 2) + 0.035 * Math.sin(9 * t + 1) + 0.02 * Math.sin(17 * t);
  return [0.75 + 0.7 * r * Math.cos(t), 0.5 + 0.47 * r * Math.sin(t)];
});
const RIVER: Pt[] = Array.from({ length: 40 }, (_, i) => [0.78 + 0.35 * (i / 39) + 0.03 * Math.sin(i / 3), 0.62 - 0.52 * (i / 39) + 0.025 * Math.sin(i / 2.2)]);
const ROAD: Pt[] = [[0.24, 0.4], [0.45, 0.52], [0.62, 0.42], [0.85, 0.36], [1.08, 0.5], [1.22, 0.68]];
const TOWNS: Pt[] = [[0.24, 0.4], [0.62, 0.42], [1.08, 0.5], [1.22, 0.68], [0.55, 0.76]];
const PEAKS: Pt[] = [[0.7, 0.7], [0.78, 0.76], [0.86, 0.7], [0.4, 0.27]];

/** A made-up island, drawn in its own units. `px` is the size of one pixel in those units. */
function island(ctx: Ctx, px: number, edge: string) {
  const path = (p: readonly Pt[]) => {
    ctx.beginPath();
    p.forEach(([x, y]) => ctx.lineTo(x, y));
  };
  ctx.fillStyle = '#0b2447';
  ctx.fillRect(0, 0, W, H);
  path(COAST);
  ctx.closePath();
  ctx.fillStyle = '#14532d';
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = Math.max(0.006, 0.6 * px);
  ctx.stroke();
  path(RIVER);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = Math.max(0.008, 0.5 * px);
  ctx.stroke();
  path(ROAD);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = Math.max(0.006, 0.4 * px);
  ctx.stroke();
  for (const [x, y] of PEAKS) {
    ctx.beginPath();
    ctx.moveTo(x - 0.04, y - 0.03);
    ctx.lineTo(x, y + 0.04);
    ctx.lineTo(x + 0.04, y - 0.03);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();
  }
  for (const [x, y] of TOWNS) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x - 0.016, y - 0.016, 0.032, 0.032);
  }
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.6 * px;
  ctx.strokeRect(0, 0, W, H);
}

/** Drop a map of the country in the country: one point of the map lies on the place it shows. */
export function MapOnTheGround() {
  const [c, setC] = useState<Corners>(WAYS.Dropped);
  const [steps, setSteps] = useState(3);
  const [p, setP] = useState<Pt>([0.24, 0.4]);
  // the map lies flat, so three corners fix the fourth
  const m: Affine = fromCorners(c.o, [c.o[0] + (c.u[0] - c.o[0]) / W, c.o[1] + (c.u[1] - c.o[1]) / W], c.v);
  const k = stretch(m);
  const fix = fixedPoint(m);
  const corners: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]].map((q) => applyMap(m, q as unknown as Pt));
  const inside = corners.every(([x, y]) => x > -1e-9 && x < W + 1e-9 && y > -1e-9 && y < H + 1e-9);
  const trail = Array.from({ length: steps }).reduce<Pt[]>((t) => [...t, applyMap(m, t[t.length - 1])], [p]);
  const limit = (x: number, y: number): Pt => [clamp(x, -0.18, W + 0.18), clamp(y, -0.18, H + 0.18)];
  const away = fix ? Math.hypot(trail[steps][0] - fix[0], trail[steps][1] - fix[1]) : NaN;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.68, 290, 560)}
        label={`A map of an island lying on the island, ${steps} maps deep`}
        frame={(w, h) => equalScales(w, h, [-0.03, W + 0.03], [-0.03, H + 0.03])}
        deps={[c, steps, p]}
        handles={[
          { id: 'o', label: 'first corner of the map', x: c.o[0], y: c.o[1], colour: INK.other, step: 0.01, set: (x, y) => setC({ ...c, o: limit(x, y) }) },
          { id: 'u', label: 'second corner of the map', x: c.u[0], y: c.u[1], colour: INK.other, step: 0.01, set: (x, y) => setC({ ...c, u: limit(x, y) }) },
          { id: 'v', label: 'third corner of the map', x: c.v[0], y: c.v[1], colour: INK.other, step: 0.01, set: (x, y) => setC({ ...c, v: limit(x, y) }) },
          { id: 'p', label: 'a place on the ground', x: p[0], y: p[1], colour: INK.point, step: 0.01, set: (x, y) => setP([clamp(x, 0, W), clamp(y, 0, H)]) },
        ]}
        draw={(ctx, f) => {
          const s = f.x(1) - f.x(0);
          ctx.save();
          ctx.transform(s, 0, 0, -s, f.x(0), f.y(0));
          let px = 1 / s;
          for (let i = 0; i <= steps; i++) {
            if (i) {
              ctx.transform(m.a, m.c, m.b, m.d, m.e, m.f);
              px /= Math.max(k, 1e-3);
              if (px > 2 || !(k > 0)) break;
            }
            island(ctx, px, i ? '#38bdf8' : '#475569');
          }
          ctx.restore();
          for (let i = 1; i < trail.length; i++) {
            const [a, b] = [trail[i - 1], trail[i]];
            line(ctx, f.x(a[0]), f.y(a[1]), f.x(b[0]), f.y(b[1]), INK.point, 2, [5, 4]);
            disc(ctx, f.x(b[0]), f.y(b[1]), Math.max(2.5, 5 - i * 0.4), INK.point);
          }
          if (fix) {
            cross(ctx, f.x(fix[0]), f.y(fix[1]), 10, '#0a0a1a');
            cross(ctx, f.x(fix[0]), f.y(fix[1]), 8, INK.fail);
          }
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.other} dot>corners of the map: drag them</Key>
          <Key colour={INK.point} dot>a place, where the map shows it, where the map in the map shows that …</Key>
          <Key colour={INK.fail}>the point that lies on itself</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(WAYS).map(([name, w]) => <ActionButton key={name} primary={c === w} onClick={() => setC(w)}>{name}</ActionButton>)}
        </div>
        <LabeledSlider label="Maps within maps" value={steps} min={1} max={14} onValueChange={setSteps} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={k < 1 && k > 0.9995 ? 'just below 1' : plain(Number(k.toFixed(3)))} label="k: no distance grows by more than this factor" tone="blue" alarming={k >= 1} />
          <Stat value={fix ? `(${fix.map((t) => t.toFixed(3)).join(', ')})`.replaceAll('-', '−') : 'none'} label="fixed point" alarming />
          <Stat value={Number.isFinite(away) ? plain(Number(away.toPrecision(3))) : 'none'} label={`distance to it after ${steps} step${steps > 1 ? 's' : ''}`} tone="amber" />
        </div>
        <DemoCallout>
          {k >= 1
            ? 'This map lengthens some distances, or at least does not shorten them. Then nothing is promised: there may still be a point that lies on itself, but the steps from other places need not lead there.'
            : inside
              ? 'Every distance on the map is shorter than on the ground. So maps within maps shrink to one point, and that point lies exactly on the place it shows. Wherever you start, the steps lead there.'
              : 'The map shortens every distance, but it sticks out over the edge. There is still exactly one fixed point in the whole plane, though it may lie outside the country.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
