'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { cross3, type Pt } from '@/lib/algebraic-geometry/conics';
import { poly, text } from '@/lib/algebraic-geometry/poly';
import { prove, THEOREMS, type Theorem } from '@/lib/algebraic-geometry/theorems';
import { DemoCallout, INK, label, polyline, words } from '../shared/kit';
import { mark, Plane, throughLine, type Frame, type Handle } from '../shared/Plane';

type P = [number, number];
type Id = Theorem['id'];
/** The points a reader can move, and how each may move. */
const FREE: Record<Id, { id: string; at: P; only?: 'x' | 'y' }[]> = {
  altitudes: [{ id: 'A', at: [-1.7, -1] }, { id: 'B', at: [1.9, -1.2] }, { id: 'C', at: [0.4, 1.7] }],
  diagonals: [{ id: 'A', at: [-1.8, -1.1] }, { id: 'B', at: [1, -1.4] }, { id: 'C', at: [-0.8, 1] }],
  nine: [{ id: 'A', at: [-1.8, -1.1] }, { id: 'B', at: [2, -1.1] }, { id: 'C', at: [0.7, 1.6] }],
  pappus: [{ id: 'A', at: [-1.9, 0.9] }, { id: 'B', at: [0.1, 1.2] }, { id: 'C', at: [1.9, 1.5] }, { id: 'D', at: [-2.1, -1.2] }, { id: 'E', at: [-0.2, -1.1] }, { id: 'F', at: [2.1, -1] }],
  false: [{ id: 'A', at: [-1.7, -1] }, { id: 'B', at: [1.9, -1] }, { id: 'C', at: [0.7, 1.6] }],
};
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const len = (a: P) => Math.hypot(...a);
const foot = (p: P, a: P, b: P): P => {
  const d = sub(b, a);
  const t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1);
  return [a[0] + t * d[0], a[1] + t * d[1]];
};
const crossing = (a: P, b: P, c: P, d: P): P | null => {
  const l = (p: Pt, r: Pt) => cross3([...p, 1], [...r, 1]);
  const v = cross3(l(a, b), l(c, d));
  return Math.abs(v[2]) < 1e-9 ? null : [v[0] / v[2], v[1] / v[2]];
};
const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

function figure(ctx: CanvasRenderingContext2D, f: Frame, id: Id, p: Record<string, P>): void {
  const X = (v: P): P => [f.x(v[0]), f.y(v[1])];
  const seg = (a: P, b: P, c: string, w = 2.4, dash: number[] = []) => polyline(ctx, [X(a), X(b)], c, w, dash);
  const dot = (v: P | null, name: string, colour = INK.found) => {
    if (!v) return;
    mark(ctx, ...X(v), 'disc', colour, 7);
    label(ctx, name, X(v)[0] + 12, X(v)[1] + 16, INK.text, 'left', 'bold 13px ui-sans-serif, system-ui, sans-serif');
  };
  if (id === 'pappus') {
    const [a, b] = [['A', 'B', 'C'].map((k) => p[k]), ['D', 'E', 'F'].map((k) => p[k])];
    throughLine(ctx, f, a[0], a[2], INK.guide, 1.5);
    throughLine(ctx, f, b[0], b[2], INK.guide, 1.5);
    const hits = [[0, 1], [0, 2], [1, 2]].map(([i, j], k) => {
      const c = ['#a78bfa', '#38bdf8', '#fb923c'][k];
      seg(a[i], b[j], c);
      seg(a[j], b[i], c);
      return crossing(a[i], b[j], a[j], b[i]);
    });
    const real = hits.filter((h): h is P => !!h);
    if (real.length > 1) throughLine(ctx, f, real[0], real[real.length - 1], INK.other, 2.6);
    hits.forEach((h, i) => dot(h, 'PQR'[i]));
    return;
  }
  const [A, B, C] = [p.A, p.B, p.C];
  if (id === 'diagonals') {
    const D: P = [B[0] + C[0] - A[0], B[1] + C[1] - A[1]];
    ctx.fillStyle = INK.curveSoft;
    ctx.beginPath();
    [A, B, D, C].forEach((v, i) => (i ? ctx.lineTo(...X(v)) : ctx.moveTo(...X(v))));
    ctx.fill();
    for (const [u, v] of [[A, B], [B, D], [D, C], [C, A]] as const) seg(u, v, INK.curve);
    seg(A, D, INK.other, 2, [6, 5]);
    seg(B, C, INK.other, 2, [6, 5]);
    dot(D, 'D', '#e2e8f0');
    dot(mid(A, D), 'N');
    return;
  }
  ctx.fillStyle = 'rgba(167, 139, 250, 0.15)';
  ctx.beginPath();
  [A, B, C].forEach((v, i) => (i ? ctx.lineTo(...X(v)) : ctx.moveTo(...X(v))));
  ctx.fill();
  for (const [u, v] of [[A, B], [B, C], [C, A]] as const) seg(u, v, INK.curve);
  const feet = [foot(A, B, C), foot(B, C, A), foot(C, A, B)];
  if (id === 'altitudes') {
    [A, B, C].forEach((v, i) => len(sub(v, feet[i])) > 1e-6 && throughLine(ctx, f, v, feet[i], INK.other, 1.8, [6, 5]));
    dot(crossing(A, feet[0], B, feet[1]), 'H');
  } else if (id === 'nine') {
    const m = [mid(B, C), mid(C, A), mid(A, B)];
    const c = circleThrough(m[0], m[1], m[2]);
    if (c) {
      ctx.strokeStyle = INK.other;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(...X(c.at), c.r * f.unit, 0, 7);
      ctx.stroke();
    }
    [A, B, C].forEach((v, i) => seg(v, feet[i], INK.guide, 1.2, [4, 5]));
    m.forEach((v) => mark(ctx, ...X(v), 'square', '#e2e8f0', 5));
    feet.forEach((v, i) => dot(v, i ? '' : 'F'));
  } else {
    seg(C, feet[2], INK.other, 2, [6, 5]);
    mark(ctx, ...X(mid(A, B)), 'square', '#e2e8f0', 6);
    dot(feet[2], 'F');
  }
}
function circleThrough(a: P, b: P, c: P): { at: P; r: number } | null {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-9) return null;
  const [s, t, u] = [a, b, c].map((p) => p[0] ** 2 + p[1] ** 2);
  const at: P = [(s * (b[1] - c[1]) + t * (c[1] - a[1]) + u * (a[1] - b[1])) / d, (s * (c[0] - b[0]) + t * (a[0] - c[0]) + u * (b[0] - a[0])) / d];
  return { at, r: len(sub(at, a)) };
}
/** Where the letters of the equations sit in the figure. */
const COORDS: Record<Id, string> = {
  altitudes: 'A = (0, 0), B = (1, 0), C = (a, b), H = (x, y)',
  diagonals: 'A = (0, 0), B = (u, 0), C = (v, w), D = (x, y), N = (p, q)',
  nine: 'A = (a, 0), B = (b, 0), C = (0, c), F = (p, q)',
  pappus: 'A = (1, 0), B = (a, 0), C = (b, 0), D = (0, 1), E = (0, c), F = (0, d), P = (p, q), Q = (r, s), R = (t, u). The rows are the axes, which covers all rows that are not parallel.',
  false: 'A = (0, 0), B = (1, 0), C = (a, b), F = (x, 0)',
};

/** What a proof in these coordinates covers. A statement about figures is only as wide as its coordinates. */
const COVERS: Record<Id, string> = {
  altitudes: 'The coordinates ask only that A and B are different. No other condition was needed: C may even be on the line AB.',
  diagonals: 'The condition that A, B and C are not in a row is part of the theorem. Turn it off to see why.',
  nine: 'The coordinates ask that C is off the line AB, or the claim would not describe a circle. The other two feet follow by renaming the corners.',
  pappus: 'The coordinates ask that the rows cross, and that A and D are not at the crossing. No other condition was needed.',
  false: '',
};

export function TheoremProver() {
  const [id, setId] = useState<Id>('pappus');
  const [spots, setSpots] = useState<Record<string, P>>(() => Object.fromEntries(FREE.pappus.map((v) => [v.id, v.at])));
  const [condition, setCondition] = useState(true);
  const th = THEOREMS.find((t) => t.id === id)!;
  const v = useMemo(() => prove(th, condition), [th, condition]);
  const handles: Handle[] = FREE[id].map((h) => ({ id: h.id, x: spots[h.id][0], y: spots[h.id][1], label: `Point ${h.id}`, tag: h.id, colour: '#e2e8f0' }));
  const move = (k: string, x: number, y: number) =>
    setSpots((s) => {
      const next = { ...s, [k]: [x, y] as P };
      if (id !== 'pappus') return next;
      // the middle point of each row stays on its line
      for (const [a, m, b] of ['ABC', 'DEF']) {
        if (len(sub(next[a], next[b])) < 1e-6) return s;
        next[m] = foot(next[m], next[a], next[b]);
      }
      return next;
    });
  const kept = v.steps.filter((s) => s.type === 'pair' && s.remainder).length;
  return (
    <DemoFrame>
      <Plane window={{ cx: 0, cy: 0.1, span: 2.5 }} label={`A figure for the theorem: ${th.name}`} grid={false} deps={[id, spots]} draw={(ctx, f) => figure(ctx, f, id, spots)} handles={handles} onMove={move} />
      <DemoControls>
        <OptionGroup
          aria-label="Theorem"
          options={THEOREMS.map((t) => ({ value: t.id, label: t.name }))}
          value={id}
          onValueChange={(k) => {
            setId(k);
            setSpots(Object.fromEntries(FREE[k].map((p) => [p.id, p.at])));
            setCondition(true);
          }}
        />
        <div className="rounded-md border p-3 text-xs">
          <p className="mb-2 text-muted-foreground">Coordinates: {COORDS[id]}</p>
          <ul className="space-y-1">
            {th.hypotheses.map((h) => (
              <li key={h.eq} className="flex flex-wrap justify-between gap-x-4"><span>Given: {h.say}</span><span className="font-mono"><MathText>{`${text(poly(h.eq, th.letters), th.letters)} = 0`}</MathText></span></li>
            ))}
            <li className="flex flex-wrap justify-between gap-x-4 font-semibold text-module"><span>Claim: {th.claim.say}</span><span className="font-mono"><MathText>{`${text(poly(th.claim.eq, th.letters), th.letters)} = 0`}</MathText></span></li>
            {th.condition && condition && (
              <li className="flex flex-wrap justify-between gap-x-4"><span>Provided that {th.condition.say}</span><span className="font-mono"><MathText>{`${text(poly(th.condition.eq, th.letters), th.letters)} ≠ 0`}</MathText></span></li>
            )}
          </ul>
        </div>
        {th.condition && <ToggleButton pressed={condition} onPressedChange={setCondition}>Rule out collapsed figures</ToggleButton>}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={v.proved ? 'proved' : 'not proved'} alarming={!v.proved} label="verdict of the machine" />
          <DemoStat value={v.steps.length} label="pairs looked at" />
          <DemoStat value={kept} label="new polynomials found" />
        </div>
        <DemoCallout>
          {v.proved ? (
            <p>
              <strong>A proof, not a measurement.</strong> The computer assumed a figure that breaks the claim, by adding the equation 1 = t · (claim){th.condition && condition ? ' · (condition)' : ''}. After {words(v.steps.length, 'pair')} it reached 1 = 0. So no such figure exists. {COVERS[id]}
            </p>
          ) : id === 'false' ? (
            <p><strong>No contradiction, so no theorem.</strong> The machine finished without reaching 1 = 0, which means there are complex figures that break the claim. The claim holds only when CA = CB, and any triangle you can drag to with CA ≠ CB breaks it.</p>
          ) : (
            <p><strong>Strictly speaking, false.</strong> If A, B and C are in a row, the two diagonals lie along one line. Then N can be any point of it, and the claim fails. Drag C onto the line AB to see the collapse. School proofs assume it away without saying so; the machine will not.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
