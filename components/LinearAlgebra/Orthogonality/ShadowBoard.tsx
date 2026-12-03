'use client';

import React from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dot, fmt, norm } from '@/lib/linear-algebra/dense';
import { angleBetween, angleKind, projectOntoLine, type AngleKind } from '@/lib/linear-algebra/orthogonality';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';

/**
 * The dot product three ways on one board. Drag u and v. The angle between them is shaded sky when
 * u·v > 0, white with a square when u·v = 0 and rose when u·v < 0. The shadow of v on u's line is
 * emerald, the drop from v to that line red, with a right-angle mark at its foot.
 */

type Id = 'u' | 'v';

const VIEW = { xMin: -4, xMax: 4, yMin: -3.3, yMax: 3.3 };
const snap = (x: number, lim: number) => Math.round(clamp(x, -lim, lim) * 10) / 10;

const KIND_COLOUR: Record<AngleKind, string> = {
  acute: INK.positive,
  right: INK.text,
  obtuse: INK.negative,
  undefined: INK.muted,
};

const PRESETS: { id: string; label: string; u: P; v: P }[] = [
  { id: 'start', label: 'Acute', u: { x: 2.5, y: 0.5 }, v: { x: 1.2, y: 2 } },
  { id: 'right', label: 'Right angle', u: { x: 2, y: 1 }, v: { x: -1, y: 2 } },
  { id: 'obtuse', label: 'Obtuse', u: { x: 2.5, y: 0.5 }, v: { x: -2, y: 1.5 } },
  { id: 'same', label: 'Same direction', u: { x: 1, y: 1 }, v: { x: 2, y: 2 } },
  { id: 'zero', label: 'v = 0', u: { x: 2.5, y: 0.5 }, v: { x: 0, y: 0 } },
];

const deg = (radians: number) => (radians * 180) / Math.PI;

export function ShadowBoard() {
  const [preset, setPreset] = React.useState('start');
  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { u: PRESETS[0].u, v: PRESETS[0].v },
    constrain: (_id, p) => {
      setPreset('');
      return { x: snap(p.x, 3.8), y: snap(p.y, 3.1) };
    },
    draw: (b, pts) => {
      const u = [pts.u.x, pts.u.y];
      const v = [pts.v.x, pts.v.y];
      const kind = angleKind(u, v);
      const colour = KIND_COLOUR[kind];
      const proj = projectOntoLine(v, u);
      const o = { x: 0, y: 0 };
      b.grid(1);
      b.axes(1);
      if (proj) {
        // u's line, the shadow of v on it, and the perpendicular drop.
        b.line(o, pts.u, { colour: 'rgba(129, 140, 248, 0.35)', width: 1, dash: [6, 5] });
        const foot = { x: proj.projection[0], y: proj.projection[1] };
        if (norm(proj.error) > 1e-9) {
          b.segment(pts.v, foot, { colour: INK.error, width: 2, dash: [5, 4] });
          const along = norm(proj.projection) > 1e-9 ? o : pts.u;
          b.angle(foot, pts.v, along, { colour: INK.error, radiusPx: 16 });
        }
        if (norm(proj.projection) > 1e-9) b.arrow(o, foot, INK.projection, 5);
        b.point(foot, INK.projection, 3.5);
        if (norm(proj.projection) > 0.3) b.text(foot, 'shadow', { colour: INK.projection, dx: 0, dy: 18, align: 'center' });
      }
      if (kind !== 'undefined') b.angle(o, pts.u, pts.v, { colour, radiusPx: 30, fill: true, text: `${fmt(deg(angleBetween(u, v) ?? 0), 1)}°` });
      b.arrow(o, pts.u, INK.accent, 3);
      b.arrow(o, pts.v, INK.vector, 3);
      b.handle(pts.u, undefined, INK.accent);
      b.handle(pts.v, undefined, INK.vector);
      b.text(pts.u, 'u', { colour: INK.accent, dx: 10, dy: 12 });
      b.text(pts.v, 'v', { colour: INK.vector, dx: 10, dy: -10 });
      b.point(o, INK.text, 3);
    },
  });

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setPoints({ u: p.u, v: p.v });
  };

  const u = [points.u.x, points.u.y];
  const v = [points.v.x, points.v.y];
  const d = dot(u, v);
  const theta = angleBetween(u, v);
  const kind = angleKind(u, v);
  const proj = projectOntoLine(v, u);
  const nu = norm(u);
  const nv = norm(v);
  const c = (x: number) => (x < 0 ? `(${fmt(x, 1)})` : fmt(x, 1));

  let story: string;
  if (nu === 0) story = 'u is the zero vector: it has no direction, so there is no angle and no line to cast a shadow on. The dot product is 0.';
  else if (nv === 0) story = 'v is the zero vector: its shadow is the origin and u·v = 0. A zero vector counts as perpendicular to everything.';
  else if (kind === 'right') story = 'u·v = 0: the vectors are perpendicular (orthogonal). v casts no shadow on u’s line; all of v is the perpendicular part.';
  else if (kind === 'acute') story = 'u·v > 0: the angle is less than 90°, and v’s shadow falls along u.';
  else story = 'u·v < 0: the angle is more than 90°, and v’s shadow falls behind the origin, pointing away from u.';

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="Two vectors u and v from the origin, the angle between them, and the shadow of v on the line through u. Drag the tips of u and v."
      />
      <DemoControls>
        <OptionGroup aria-label="Start from a preset pair" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="space-y-1 rounded-lg border border-slate-700/60 bg-slate-900/50 p-3 font-mono text-sm text-slate-200" aria-label="The dot product computed three ways">
          <div>
            <span className="text-slate-400">by coordinates: </span>u<sub>1</sub>v<sub>1</sub> + u<sub>2</sub>v<sub>2</sub> = {c(u[0])}·{c(v[0])} + {c(u[1])}·{c(v[1])} ={' '}
            <span style={{ color: KIND_COLOUR[kind] }}>{fmt(d, 2)}</span>
          </div>
          <div>
            <span className="text-slate-400">by lengths and angle: </span>|u| |v| cos θ ={' '}
            {theta === null ? (
              <span>— (no angle with a zero vector)</span>
            ) : (
              <>
                {fmt(nu, 2)} × {fmt(nv, 2)} × cos {fmt(deg(theta), 1)}° = <span style={{ color: KIND_COLOUR[kind] }}>{fmt(nu * nv * Math.cos(theta), 2)}</span>
              </>
            )}
          </div>
          <div>
            <span className="text-slate-400">by the shadow: </span>|u| × (shadow of v) ={' '}
            {proj ? (
              <>
                {fmt(nu, 2)} × <span style={{ color: INK.projection }}>{fmt(proj.scalar, 2)}</span> = <span style={{ color: KIND_COLOUR[kind] }}>{fmt(nu * proj.scalar, 2)}</span>
              </>
            ) : (
              <span>— (u has no line)</span>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat label="u·v" value={fmt(d, 2)} alarming={kind === 'obtuse'} />
          <DemoStat label="angle θ" value={theta === null ? '—' : `${fmt(deg(theta), 1)}°`} />
          <DemoStat label="shadow length (signed)" value={proj ? fmt(proj.scalar, 2) : '—'} />
        </div>
        <DemoCallout tone={kind === 'obtuse' ? 'rose' : undefined}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.accent}>u</Key>
          <Key colour={INK.vector}>v</Key>
          <Key colour={INK.projection}>shadow (projection of v on u’s line)</Key>
          <Key colour={INK.error}>the perpendicular drop, v minus its shadow</Key>
          <Key colour={INK.positive}>u·v &gt; 0</Key>
          <Key colour={INK.negative}>u·v &lt; 0</Key>
        </Legend>
        <DemoNote>
          Drag the tips of u and v (or focus the picture and use the arrow keys). The shaded angle is sky when u·v is positive and rose when it is negative; the emerald shadow is v’s projection on u’s line and the red dashes are the perpendicular drop.
        </DemoNote>
      </DemoControls>
    </>
  );
}
