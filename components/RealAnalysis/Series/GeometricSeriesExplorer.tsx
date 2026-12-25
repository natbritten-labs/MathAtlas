'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { INK, Key, Legend, Stage, Stat, DemoCallout, box, caption, clamp, disc, equalScales, line, plain } from '../shared/kit';

const PRESETS: { name: string; r: [number, number] }[] = [
  { name: '1/2', r: [0.5, 0] },
  { name: '−3/4', r: [-0.75, 0] },
  { name: 'a slow spiral', r: [0.86, 0.36] },
  { name: 'a pentagon', r: [Math.cos((2 * Math.PI) / 5), Math.sin((2 * Math.PI) / 5)] },
  { name: 'too long', r: [0.95, 0.4] },
];
const text = ([x, y]: readonly [number, number]) => {
  const [a, b] = [Number(x.toFixed(3)), Number(y.toFixed(3))];
  return b === 0 ? plain(a) : `${a === 0 ? '' : `${plain(a)} `}${b < 0 ? '−' : a === 0 ? '' : '+'}${a === 0 ? '' : ' '}${plain(Math.abs(b))}i`;
};

/** 1 + r + r² + … with r anywhere in the plane: each step is the one before, turned and shrunk by r. */
export function GeometricSeriesExplorer() {
  const [r, setR] = useState<[number, number]>([0.86, 0.36]);
  const [steps, setSteps] = useState(60);
  const size = Math.hypot(...r);
  const turn = Math.atan2(r[1], r[0]);
  const edge = Math.abs(size - 1) < 1e-9;
  const inside = size < 1 && !edge;
  const d = (1 - r[0]) ** 2 + r[1] ** 2;
  const limit: [number, number] = [(1 - r[0]) / d, r[1] / d];
  const pts: [number, number][] = [[0, 0]];
  let [x, y] = [1, 0];
  for (let k = 0; k < steps; k++) {
    const p = pts[k];
    pts.push([p[0] + x, p[1] + y]);
    [x, y] = [x * r[0] - y * r[1], x * r[1] + y * r[0]];
  }
  const far = pts[pts.length - 1];
  const move = (a: number, b: number) => {
    let [u, v] = [clamp(a, -1.25, 1.25), clamp(b, -1.25, 1.25)];
    if (Math.abs(v) < 0.035) v = 0;
    const s = Math.hypot(u, v);
    if (Math.abs(s - 1) < 0.02) [u, v] = [u / s, v / s];
    setR([u, v]);
  };
  // hold the whole spiral, and always the disc in which r moves
  const wide = inside ? pts : pts.slice(0, 14);
  const xs = [-1.15, 1.15, ...wide.map((p) => clamp(p[0], -4, 6)), inside ? clamp(limit[0], -4, 6) : 0];
  const ys = [-1.15, 1.15, ...wide.map((p) => clamp(p[1], -4, 5)), inside ? clamp(limit[1], -4, 5) : 0];
  const range = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.62, 320, 500)}
        label={`Partial sums of the geometric series with ratio ${text(r)}`}
        frame={(w, h) => equalScales(w, h, [range[0], range[1]], [range[2], range[3]], { left: 16, right: 16, top: 16, bottom: 16 })}
        deps={[r, steps]}
        handles={[{ id: 'r', label: 'the ratio r', x: r[0], y: r[1], colour: INK.point, step: 0.01, text: text(r), set: move }]}
        draw={(ctx, f) => {
          const unit = f.x(1) - f.x(0);
          line(ctx, 0, f.y(0), f.w, f.y(0), INK.grid, 1);
          line(ctx, f.x(0), 0, f.x(0), f.h, INK.grid, 1);
          disc(ctx, f.x(0), f.y(0), unit, 'rgba(251, 191, 36, 0.05)');
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(f.x(0), f.y(0), unit, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);
          // triangles from the limit to each step: all of one shape, each r times the last
          if (inside) for (let k = 0; k < pts.length - 1; k++) {
            ctx.fillStyle = k % 2 ? 'rgba(52, 211, 153, 0.13)' : 'rgba(56, 189, 248, 0.13)';
            ctx.beginPath();
            ctx.moveTo(f.x(limit[0]), f.y(limit[1]));
            ctx.lineTo(f.x(pts[k][0]), f.y(pts[k][1]));
            ctx.lineTo(f.x(pts[k + 1][0]), f.y(pts[k + 1][1]));
            ctx.fill();
          }
          ctx.save();
          ctx.shadowColor = INK.curve;
          ctx.shadowBlur = 10;
          for (let k = 0; k < pts.length - 1; k++) line(ctx, f.x(pts[k][0]), f.y(pts[k][1]), f.x(pts[k + 1][0]), f.y(pts[k + 1][1]), INK.curve, Math.max(1, 3.2 - k * 0.05));
          ctx.restore();
          pts.slice(0, 14).forEach((p) => disc(ctx, f.x(p[0]), f.y(p[1]), 3, INK.curve));
          line(ctx, f.x(0), f.y(0), f.x(r[0]), f.y(r[1]), INK.point, 1.5, [3, 4]);
          if (d > 1e-6) {
            const [a, b] = [f.x(limit[0]), f.y(limit[1])];
            disc(ctx, a, b, 11, 'rgba(226, 232, 240, 0.18)');
            disc(ctx, a, b, 4.5, INK.exact);
          }
          box(ctx, 8, 7, 118, 18, 'rgba(10, 10, 26, 0.7)');
          caption(ctx, 'dashed circle: size 1', 12, 16);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.point} dot>the ratio r</Key>
          <Key colour={INK.curve}>the terms, laid end to end</Key>
          <Key colour={INK.exact} dot>1/(1 − r)</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
          {PRESETS.map((p) => <ActionButton key={p.name} primary={p.r[0] === r[0] && p.r[1] === r[1]} onClick={() => setR(p.r)}>{p.name}</ActionButton>)}
        </div>
        <LabeledSlider label="Terms added" value={steps} min={1} max={150} onValueChange={setSteps} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat value={text(r)} label="r" tone="amber" />
          <Stat value={`${size.toFixed(3)}, ${Math.round((turn * 180) / Math.PI)}°`.replace('-', '−')} label="size of r, and its turn" />
          <Stat value={text(far)} label={`sum of ${steps} ${steps === 1 ? 'term' : 'terms'}`} />
          <Stat value={d > 1e-6 ? text(limit) : 'undefined'} label="1/(1 − r)" />
        </div>
        <DemoCallout>
          {inside
            ? 'Each step is the one before it, multiplied by r. So the figure from the second step on is a copy of the whole figure, multiplied by r and moved along by 1. The pale point belongs to both, and that fixes it: S = 1 + rS, or S = 1/(1 − r).'
            : edge
              ? d < 1e-6
                ? 'Every step is 1. The sums march off to infinity.'
                : 'With r of size exactly 1 no step is shorter than the one before. The path circles round the pale point for ever, always at the same distance.'
              : 'The steps grow, so the path runs away. The formula 1/(1 − r) still gives a number, but the sums do not go there.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
