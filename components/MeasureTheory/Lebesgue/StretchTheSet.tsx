'use client';

import React, { useMemo, useState } from 'react';
import { tile } from '@/lib/measure-theory/regions';
import { Board, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, SqueezeBar, fmt, label, line } from '../shared/kit';
import { REGIONS, type ShapeId } from '../shared/shapes';

type M = [number, number, number, number];
const MOVES: Record<string, { name: string; m: M }> = {
  turn: { name: 'Turn', m: [0.8, 0.6, -0.6, 0.8] },
  shear: { name: 'Slant', m: [1, 0, 0.7, 1] },
  stretch: { name: 'Stretch', m: [1.3, 0, 0, 0.6] },
  mirror: { name: 'Mirror', m: [-1, 0, 0, 1] },
  flat: { name: 'Flatten', m: [1.1, 0.5, 0.66, 0.3] },
};

export function StretchTheSet() {
  const [shape, setShape] = useState<ShapeId>('snowflake');
  const [m, setM] = useState<M>([1, 0.25, 0.45, 1]);
  const t = useMemo(() => tile(REGIONS[shape].region, 6), [shape]);
  const det = m[0] * m[3] - m[1] * m[2];
  const [a, b, c, d] = m;
  const size = Math.abs(det) < 1e-9 ? 0 : Math.abs(det);
  const near = (v: number, w: number) => Math.abs(v - w) < 1e-3;
  const rigid = near(Math.hypot(a, b), 1) && near(Math.hypot(c, d), 1) && near(a * c + b * d, 0);
  const at = (x: number, y: number): [number, number] => [a * (x - 0.5) + c * (y - 0.5), b * (x - 0.5) + d * (y - 0.5)];
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    for (let v = -2; v <= 2; v += 0.5) {
      line(ctx, x(v), 0, x(v), pen.height, INK.grid);
      line(ctx, 0, y(v), pen.width, y(v), INK.grid);
    }
    const quad = (px: number, py: number, s: number) => {
      const p = [at(px, py), at(px + s, py), at(px + s, py + s), at(px, py + s)];
      p.forEach(([u, v], i) => (i ? ctx.lineTo(x(u), y(v)) : ctx.moveTo(x(u), y(v))));
      ctx.closePath();
    };
    ctx.beginPath();
    for (let i = 0; i < t.edge.length; i += 2) quad(t.edge[i], t.edge[i + 1], 2 ** -t.level);
    ctx.fillStyle = 'rgba(56,189,248,0.55)';
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < t.inside.length; i += 3) quad(t.inside[i], t.inside[i + 1], t.inside[i + 2]);
    ctx.fillStyle = INK.inner;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,10,26,0.55)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.beginPath();
    quad(0, 0, 1);
    ctx.strokeStyle = INK.exact;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    line(ctx, x(0), y(0), x(a), y(b), INK.set, 3);
    line(ctx, x(0), y(0), x(c), y(d), INK.mass, 3);
    // Each name sits just beyond the tip of its arrow.
    for (const [u, v, name, colour] of [[a, b, 'one step across', INK.set], [c, d, 'one step up', INK.mass]] as const) {
      const l = Math.hypot(u, v) || 1;
      label(ctx, name, x(u) + (16 * u) / l, y(v) - (22 * v) / l + (Math.abs(v) < 0.3 ? 20 : 0), colour, 'center');
    }
  };
  const clean = (v: number) => (Math.abs(v) < 0.04 ? 0 : v);
  return (
    <DemoFrame>
      <Board
        view={[-1.35, 1.35, -1.12, 1.18]}
        height={440}
        even
        draw={draw}
        label="A set and the boxes that measure it, carried along by a linear map"
        handles={[
          { id: 'across', label: 'where one step across goes', x: a, y: b, colour: INK.set, step: 0.05, onMove: (x, y) => setM((o) => [clean(x), clean(y), o[2], o[3]]) },
          { id: 'up', label: 'where one step up goes', x: c, y: d, colour: INK.mass, step: 0.05, onMove: (x, y) => setM((o) => [o[0], o[1], clean(x), clean(y)]) },
        ]}
      />
      <DemoControls>
        <OptionGroup aria-label="Set" value={shape} onValueChange={setShape} options={(['snowflake', 'disc', 'leaf', 'fat'] as const).map((k) => ({ value: k, label: REGIONS[k].name }))} />
        <OptionGroup aria-label="Ready-made maps" value={Object.keys(MOVES).find((k) => MOVES[k].m.every((v, i) => Math.abs(v - m[i]) < 1e-9)) ?? ''} onValueChange={(k) => k && setM(MOVES[k].m)} options={Object.entries(MOVES).map(([value, v]) => ({ value, label: v.name }))} />
        <SqueezeBar lower={t.lower * size} upper={t.upper * size} exact={REGIONS[shape].region.area! * size} max={2} label="area of the image" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(REGIONS[shape].region.area!, 4)} label="area before" />
          <DemoStat value={fmt(size, size > 0 && size < 0.1 ? 4 : 3)} label="area of the image of the unit square" />
          <DemoStat value={fmt(REGIONS[shape].region.area! * size, 4)} label="area after" />
        </div>
        <DemoCallout>
          {size === 0
            ? 'The two arrows lie along one line. The whole plane has been pressed flat, and everything in it has area 0.'
            : Math.abs(size - 1) < 5e-4
              ? `The unit square keeps its area, so every set does. ${near(a, 1) && near(d, 1) && rigid ? 'This map leaves every point where it is.' : rigid ? `This map only ${det < 0 ? 'mirrors' : 'turns'} the plane.` : 'This map changes shapes and lengths, but no area.'}`
              : `Every box becomes a parallelogram ${fmt(size, size < 0.1 ? 4 : 2)} times its size, so the bounds and the area are all multiplied by the same number, the determinant${det < 0 ? ' without its sign, since the map also flips the plane over' : ''}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
