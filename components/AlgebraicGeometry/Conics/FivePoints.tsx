'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { classify, conicThrough, type Conic, type ConicKind } from '@/lib/algebraic-geometry/conics';
import { DemoCallout, Examples, INK } from '../shared/kit';
import { Plane } from '../shared/Plane';
import { inkConic } from '../shared/conicInk';

type P = [number, number][];
const SETS: Record<string, P> = {
  ellipse: [[-2.1, 0.3], [-0.6, 1.6], [1.7, 1.1], [1.9, -0.7], [-0.9, -1.3]],
  parabola: [[-2, 1.6], [-1, -0.2], [0, -0.8], [1, -0.2], [2, 1.6]],
  hyperbola: [[0.5, 2], [1, 1], [2, 0.5], [-0.5, -2], [-1.6, -0.625]],
  lines: [[-2, -1.4], [-0.5, -0.35], [1.5, 1.05], [-1.2, 1.4], [1.6, -0.7]],
};
const SAY: Record<ConicKind, string> = {
  ellipse: 'an ellipse',
  circle: 'a circle',
  parabola: 'a parabola',
  hyperbola: 'a hyperbola, in two separate branches',
  'two lines': 'two lines, because three of the points are in a row',
  'parallel lines': 'two parallel lines',
  'double line': 'a line counted twice',
  point: 'a single point',
  'nothing real': 'nothing real',
};
const TERMS = ['x²', 'xy', 'y²', 'x', 'y', ''];
export function conicText(q: Conic): string {
  const lead = q.find((v) => Math.abs(v) > 1e-6) ?? 1;
  const parts = q.map((v, i) => [v / lead, TERMS[i]] as const).filter(([v]) => Math.abs(v) > 0.0005);
  return parts.map(([v, t], i) => `${v < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${Math.abs(Math.abs(v) - 1) < 0.0005 && t ? '' : Math.abs(v).toFixed(3).replace(/\.?0+$/, '')}${t}`).join('') + ' = 0';
}

export function FivePoints() {
  const [pts, setPts] = useState<P>(SETS.ellipse);
  const q = useMemo(() => conicThrough(pts), [pts]);
  const kind = q ? classify(q, 1e-6) : null;
  const together = pts.some((p, i) => pts.some((r, j) => j > i && Math.hypot(p[0] - r[0], p[1] - r[1]) < 1e-6));
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: 2.6 }}
        label={kind ? `Five points and the conic through them: ${SAY[kind]}.` : 'Five points that do not fix one conic.'}
        deps={[q]}
        draw={(ctx, f) => {
          inkConic(ctx, f, q, INK.curveSoft, 9, [], kind === 'two lines' || kind === 'parallel lines');
          inkConic(ctx, f, q, INK.curve, 2.8, [], kind === 'two lines' || kind === 'parallel lines');
        }}
        handles={pts.map(([x, y], i) => ({ id: String(i), x, y, label: `Point ${i + 1}`, tag: String(i + 1), colour: INK.other }))}
        onMove={(id, x, y) => setPts((p) => p.map((v, i) => (i === Number(id) ? [x, y] : v)))}
      />
      <DemoControls>
        <Examples label="Place them on" items={[{ name: 'an ellipse', value: 'ellipse' }, { name: 'a parabola', value: 'parabola' }, { name: 'a hyperbola', value: 'hyperbola' }, { name: 'two lines', value: 'lines' }]} onPick={(v) => setPts(SETS[v])} />
        <ActionButton onClick={() => setPts((p) => p.map(([x, y]) => [Math.max(-2.4, Math.min(2.4, -y * 1.05)), Math.max(-2.4, Math.min(2.4, x * 1.05))]))}>Turn them a quarter turn</ActionButton>
        <DemoCallout>
          {q && kind ? (
            <>
              <p><strong>One conic, and only one.</strong> Through these five points it is {SAY[kind]}.</p>
              <p className="mt-2 overflow-x-auto whitespace-nowrap font-mono text-xs"><MathText>{conicText(q)}</MathText></p>
            </>
          ) : (
            <p>
              <strong>Not enough to fix a conic.</strong> {together ? 'Two of the points are in the same place, so there are really only four.' : 'Four of the points are in a row. The conic must contain that whole line, and its other line can turn freely about the fifth point.'}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
