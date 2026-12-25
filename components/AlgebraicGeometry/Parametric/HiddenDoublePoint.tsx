'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { bezierPowers, cubicAt, doublePoint, implicitCubic, type DoublePoint } from '@/lib/algebraic-geometry/parametric';
import { degree, primitive, text } from '@/lib/algebraic-geometry/poly';
import { qnum, snap } from '@/lib/algebraic-geometry/rational';
import { DemoCallout, Examples, fmt, INK, Key, Legend, polyline } from '../shared/kit';
import { inkCurve, mark, Plane, type Window } from '../shared/Plane';
import { useCurve } from '../shared/curves';

type P = [number, number][];
const SETS: Record<string, P> = {
  arch: [[-1.6, -0.9], [-0.9, 1.6], [0.9, 1.5], [1.7, -0.9]],
  loop: [[-1.2, -0.8], [2.2, 1.4], [-2.2, 1.4], [1.2, -0.8]],
  cusp: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  s: [[-1.6, -0.8], [0.6, -1.6], [-0.6, 1.6], [1.6, 0.8]],
};
const HOME: Window = { cx: 0, cy: 0, span: 2.6 };
const kindSay = (d: DoublePoint, inside: boolean): string =>
  d.kind === 'crossing' ? (inside ? 'It is a real crossing, on the part you drew: the curve ties a loop.' : 'It is a real crossing, on the part of the curve beyond the ends you drew.')
  : d.kind === 'cusp' ? 'Here the crossing has tightened into a cusp.'
  : d.kind === 'isolated' ? 'It is an isolated real point, off the visible curve. The curve passes through it at two complex times.'
  : d.kind === 'at infinity' ? 'It has gone off to infinity.'
  : 'With the control points here the curve is only a parabola or a line, or runs along one line or parabola twice. Those have no double point.';

export function HiddenDoublePoint() {
  const [pts, setPts] = useState<P>(SETS.arch);
  const [win, setWin] = useState<Window>(HOME);
  const [whole, setWhole] = useState(true);
  const m = useMemo(() => {
    const [x, y] = bezierPowers(pts.map(([a, b]) => [snap(a, 20), snap(b, 20)] as const));
    const f = implicitCubic(x, y);
    return { nx: x.map(qnum), ny: y.map(qnum), f, d: doublePoint(x, y) };
  }, [pts]);
  const { c } = useCurve(m.f);
  const inside = !!m.d.times && m.d.times.every((t) => t >= 0 && t <= 1);
  const at = m.d.at;
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label="A Bézier curve with four control points, the whole cubic it belongs to, and that cubic’s double point"
        deps={[m, c, whole]}
        draw={(ctx, f) => {
          if (whole) inkCurve(ctx, f, c, INK.curve, { width: 1.8 });
          polyline(ctx, pts.map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), INK.guide, 1.2, [5, 5]);
          const N = 120;
          polyline(ctx, Array.from({ length: N + 1 }, (_, i) => [f.x(cubicAt(m.nx, i / N)), f.y(cubicAt(m.ny, i / N))] as [number, number]), INK.other, 4.5);
          if (at) {
            mark(ctx, f.x(at[0]), f.y(at[1]), 'ring', INK.singular, 10);
            if (m.d.kind === 'isolated') mark(ctx, f.x(at[0]), f.y(at[1]), 'cross', INK.singular, 4);
          }
        }}
        handles={pts.map(([x, y], i) => ({ id: String(i), x, y, label: `Control point ${i + 1}`, tag: String(i + 1), colour: INK.other, hollow: i === 1 || i === 2 }))}
        onMove={(id, x, y) => setPts((p) => p.map((v, i) => (i === Number(id) ? [Math.round(x * 20) / 20, Math.round(y * 20) / 20] : v)))}
      />
      <DemoControls>
        <Examples label="Shape" items={[{ name: 'arch', value: 'arch' }, { name: 'loop', value: 'loop' }, { name: 'cusp', value: 'cusp' }, { name: 'S', value: 's' }]} onPick={(v) => { setPts(SETS[v]); setWin(HOME); }} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={whole} onPressedChange={setWhole}>Show the whole cubic</ToggleButton>
          {at && <ActionButton onClick={() => setWin({ cx: (at[0]) / 2, cy: at[1] / 2, span: Math.min(150, Math.max(2.6, 0.75 * Math.hypot(...at) + 2)) })}>Find the double point</ActionButton>}
          <ActionButton onClick={() => setWin(HOME)}>Back to the start</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.other}>the drawn curve, 0 ≤ t ≤ 1</Key>
          <Key colour={INK.curve}>all solutions of its equation</Key>
          <Key colour={INK.singular} dot>double point (ring)</Key>
        </Legend>
        <DemoCallout>
          <p>
            <strong>{m.d.kind === 'none' ? 'Not a cubic.' : 'There is always a double point.'}</strong> {kindSay(m.d, inside)} {at ? `Its place is (${fmt(at[0])}, ${fmt(at[1])}).` : ''}
          </p>
          {degree(m.f) > 0 && <p className="mt-2 max-h-24 overflow-auto font-mono text-xs text-muted-foreground"><MathText>{`${text(primitive(m.f), 'xy')} = 0`}</MathText></p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
