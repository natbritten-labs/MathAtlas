'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { jInvariant, rootsOf } from '@/lib/algebraic-geometry/cubicGroup';
import { clamp, DemoCallout, fmt, INK, Key, label, Legend } from '../shared/kit';
import { mark, Plane, throughLine, type Frame } from '../shared/Plane';
import { inkLevel } from '../shared/level';

const REACH = 4;
const SPOTS = [
  { name: 'Loop and branch', a: -2.5, b: 1 },
  { name: 'One branch', a: 1, b: 1 },
  { name: 'Crossing', a: -3, b: 2 },
  { name: 'Lonely point', a: -3, b: -2 },
  { name: 'Cusp', a: 0, b: 0 },
];
/** 4a³ + 27b² with a tolerance that treats a hit on the edge as a hit. */
const edge = (a: number, b: number) => 4 * a ** 3 + 27 * b * b;

function cuspidal(ctx: CanvasRenderingContext2D, f: Frame) {
  const pts: [number, number][] = [];
  for (let i = -80; i <= 80; i++) {
    const t = (i / 80) * 1.75; // (−3t², 2t³) runs along 4a³ + 27b² = 0
    pts.push([f.x(-3 * t * t), f.y(2 * t ** 3)]);
  }
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(167, 139, 250, 0.16)';
  ctx.fill();
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.strokeStyle = INK.singular;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

export function ParameterSpaceExplorer() {
  const [at, setAt] = useState({ a: -2.5, b: 1 });
  const [size, setSize] = useState(100);
  const u = size / 100;
  // x = u²·x′, y = u³·y′ turns (a, b) into (u⁴a, u⁶b) without changing the curve's type
  const [a, b] = [at.a * u ** 4, at.b * u ** 6];
  const d = edge(a, b);
  const singular = Math.abs(d) < 1e-9 * (1 + Math.abs(a) ** 3 + b * b);
  const cusp = singular && Math.abs(a) < 1e-9;
  const j = singular ? null : jInvariant(a, b);
  const roots = useMemo(() => rootsOf(a, b), [a, b]);
  const kind = cusp ? 'cusp' : singular ? (b > 0 ? 'crossing' : 'lonely point') : d < 0 ? 'loop and branch' : 'one branch';
  const go = (x: number, y: number) => {
    let [p, r] = [clamp(Math.round(x * 20) / 20, -REACH, REACH), clamp(Math.round(y * 20) / 20, -REACH, REACH)];
    // a gentle pull onto the edge, so that it can be hit
    const t = p <= 0 ? Math.sqrt(-p / 3) : NaN;
    for (const s of [2 * t ** 3, -2 * t ** 3]) if (Math.abs(s - r) < 0.06) {
      const k = Math.round(t * 20) / 20;
      [p, r] = [-3 * k * k, Math.sign(s) * 2 * k ** 3 + 0];
    }
    setAt({ a: p, b: r });
    setSize(100);
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: REACH * 1.06 }}
          className="aspect-square"
          label={`The plane of all pairs (a, b). The chosen curve has type: ${kind}.`}
          deps={[a, b, at]}
          handles={[{ id: 'p', x: a, y: b, label: 'The pair (a, b)', colour: INK.curve }]}
          onMove={(_, x, y) => go(x, y)}
          draw={(ctx, f) => {
            cuspidal(ctx, f);
            // all the curves with the same j
            ctx.save();
            ctx.beginPath();
            for (let i = 0; i <= 160; i++) {
              const v = (i / 160) * 2.6;
              const [p, r] = [at.a * v ** 4, at.b * v ** 6];
              if (i) ctx.lineTo(f.x(p), f.y(r));
              else ctx.moveTo(f.x(p), f.y(r));
            }
            ctx.strokeStyle = INK.other;
            ctx.setLineDash([6, 5]);
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
            label(ctx, 'a', f.width - 12, f.y(0) - 12, INK.text, 'right', 'bold 14px ui-sans-serif, system-ui, sans-serif');
            label(ctx, 'b', f.x(0) + 10, 14, INK.text, 'left', 'bold 14px ui-sans-serif, system-ui, sans-serif');
            if (f.width > 300) {
              label(ctx, 'two pieces', f.x(-3.0), f.y(0.35), INK.text, 'center', '12px ui-sans-serif, system-ui, sans-serif');
              label(ctx, 'one piece', f.x(2.1), f.y(2.4), INK.text, 'center', '12px ui-sans-serif, system-ui, sans-serif');
            }
          }}
        />
        <Plane
          window={{ cx: 0.4, cy: 0, span: 3.4 }}
          className="aspect-square border-t sm:border-l sm:border-t-0"
          label={`The curve y² = x³ + ax + b with a = ${a.toFixed(2)} and b = ${b.toFixed(2)}`}
          deps={[a, b]}
          draw={(ctx, f) => {
            throughLine(ctx, f, [0, 0], [1, 0], INK.axis, 1);
            inkLevel(ctx, f, (x, y) => y * y - x ** 3 - a * x - b, INK.curve, { width: 2.8, cell: 3 });
            for (const r of roots) mark(ctx, f.x(r), f.y(0), 'disc', INK.found, 4.5);
            if (singular) {
              const x = cusp ? 0 : (-3 * b) / (2 * a);
              mark(ctx, f.x(x), f.y(0), 'ring', INK.singular, 9);
              if (b < 0) mark(ctx, f.x(x), f.y(0), 'disc', INK.curve, 4);
            }
          }}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SPOTS.map((s) => <ActionButton key={s.name} onClick={() => { setAt({ a: s.a, b: s.b }); setSize(100); }}>{s.name}</ActionButton>)}
        </div>
        <LabeledSlider label="Stretch the curve, keeping its j" value={size} min={50} max={130} displayValue={`${u.toFixed(2)}×`} onValueChange={setSize} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(a, 1)}, ${fmt(b, 1)}`} label="a and b" />
          <DemoStat value={fmt(-16 * d, 1)} label="discriminant −16(4a^{3} + 27b^{2})" alarming={singular} />
          <DemoStat value={j === null ? 'none' : fmt(j, 1)} label="j, the type of the curve" />
        </div>
        <Legend>
          <Key colour={INK.singular}>curves that are not smooth</Key>
          <Key colour={INK.other} dashed>pairs with the same j as this one</Key>
          <Key colour={INK.found} dot>where the curve crosses the axis</Key>
        </Legend>
        <DemoCallout>
          {cusp ? (
            <p><strong>The sharpest corner of the map.</strong> At a = b = 0 the curve is y² = x³, with a cusp. Every way of making the curve smooth again starts from this one point.</p>
          ) : singular ? (
            <p><strong>On the edge.</strong> {b > 0 ? 'The loop has just touched the branch, and the curve crosses itself.' : 'The loop has shrunk to a single point.'} Two of the three roots have run together. That happens exactly when 4a³ + 27b² = 0, which is the rose curve.</p>
          ) : (
            <p>
              <strong>{d < 0 ? 'Inside the wedge: two real pieces.' : 'Outside the wedge: one real piece.'}</strong> The cubic x³ + ax + b has {roots.length === 3 ? 'three real roots' : 'one real root'}. Move the slider and the point runs along the gold path. The curve is only stretched, and j does not change. Two smooth curves can be turned into each other over the complex numbers
              exactly when they have the same j.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
