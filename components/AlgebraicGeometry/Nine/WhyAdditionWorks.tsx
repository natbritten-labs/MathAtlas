'use client';

import React, { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { addPoints, nearest, slope, third, type Point } from '@/lib/algebraic-geometry/cubicGroup';
import { poly } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, INK, Key, label, Legend } from '../shared/kit';
import { inkCurve, mark, Plane, throughLine, type Frame } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const [A, B] = [-2.2, 1.7];
const CURVE = poly('y^2 - x^3 + 11/5*x - 17/10', 'xy');
const STAGES = [
  { name: 'P, Q and R', say: 'Three points on a cubic. The question is whether (P + Q) + R and P + (Q + R) are the same point.' },
  { name: 'P + Q', say: 'Gold line through P and Q, then the blue upright line through the third meeting. It passes through P + Q.' },
  { name: '(P + Q) + R, nearly', say: 'Gold line through P + Q and R. Its third meeting is the mirror image of (P + Q) + R.' },
  { name: 'Q + R', say: 'Now the other order. Blue line through Q and R, then the gold upright line. It passes through Q + R.' },
  { name: 'P + (Q + R), nearly', say: 'Blue line through P and Q + R. Its third meeting is the mirror image of P + (Q + R). Both routes end on the same green point.' },
];

const through = (ctx: CanvasRenderingContext2D, f: Frame, p: Point, r: Point, colour: string, dash: number[] = []) => {
  const at = p ?? r;
  if (!at) return;
  const m = slope(A, p, r);
  throughLine(ctx, f, at, m === null ? [at[0], at[1] + 1] : [at[0] + 1, at[1] + m], colour, 2, dash);
};

export function WhyAdditionWorks() {
  const [spots, setSpots] = useState<Record<string, [number, number]>>({ P: [-1.5, 1.27], Q: [0.6, 0.77], R: [-1.35, -1.49] });
  const [stage, setStage] = useState(4);
  const { c } = useCurve(CURVE);
  const [P, Q, R] = ['P', 'Q', 'R'].map((k) => nearest(A, B, ...spots[k]));
  const pq = addPoints(A, P, Q);
  const qr = addPoints(A, Q, R);
  const one = third(A, pq, R);
  const two = third(A, P, qr);
  const gap = one && two ? Math.hypot(one[0] - two[0], one[1] - two[1]) / (1 + Math.hypot(...one)) : one === two ? 0 : 1;
  const far = one && (Math.abs(one[0]) > 5 || Math.abs(one[1]) > 3.4);
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0.5, cy: 0, span: 3.3 }}
        label="Three gold lines and three blue lines meeting a cubic in the same nine points"
        deps={[c, spots, stage]}
        handles={[P, Q, R].map((p, i) => ({ id: 'PQR'[i], x: p[0], y: p[1], label: `Point ${'PQR'[i]}`, colour: '#94a3b8', tag: 'PQR'[i] }))}
        onMove={(id, x, y) => setSpots((s) => ({ ...s, [id]: [x, y] }))}
        draw={(ctx, f) => {
          inkCurve(ctx, f, c, INK.curve);
          const [g, b] = [INK.other, INK.complex];
          const name = (p: Point, t: string) => {
            if (!p) return;
            mark(ctx, f.x(p[0]), f.y(p[1]), 'disc', '#e2e8f0', 5);
            label(ctx, t, f.x(p[0]) + 9, f.y(p[1]) + 13, INK.text, 'left', 'bold 12px ui-sans-serif, system-ui, sans-serif');
          };
          const dot = (p: Point) => p && mark(ctx, f.x(p[0]), f.y(p[1]), 'disc', '#e2e8f0', 4);
          if (stage >= 1) {
            through(ctx, f, P, Q, g);
            through(ctx, f, pq, null, b, [9, 5]);
            dot(third(A, P, Q));
            name(pq, 'P + Q');
          }
          if (stage >= 2) through(ctx, f, pq, R, g);
          if (stage >= 3) {
            through(ctx, f, Q, R, b, [9, 5]);
            through(ctx, f, qr, null, g);
            dot(third(A, Q, R));
            name(qr, 'Q + R');
          }
          if (stage >= 4) through(ctx, f, P, qr, b, [9, 5]);
          if (stage >= 2 && one) mark(ctx, f.x(one[0]), f.y(one[1]), 'disc', INK.found, 8);
          if (stage >= 4 && two) mark(ctx, f.x(two[0]), f.y(two[1]), 'ring', '#ffffff', 11);
        }}
      />
      <DemoControls>
        <LabeledSlider label="Step" value={stage} min={0} max={4} displayValue={STAGES[stage].name} onValueChange={setStage} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setStage((s) => (s + 1) % 5)}>{stage === 4 ? 'Start again' : 'Next step'}</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.other}>first set of three lines</Key>
          <Key colour={INK.complex} dashed>second set of three lines</Key>
          <Key colour={INK.found} dot>the ninth point, ringed when both routes reach it</Key>
        </Legend>
        <DemoCallout>
          <p><strong>{STAGES[stage].name}.</strong> {STAGES[stage].say}</p>
          {stage === 4 && (
            <p className="mt-2">
              Three gold lines together form one cubic, and so do the three blue ones. They share eight points with the violet curve: 0, P, Q, R, P + Q, Q + R and two mirror images. So they share the ninth. {gap < 1e-6 ? 'Drag the points: the two routes agree to the last digit this page can hold.' : 'At this position the rounding on this page is too coarse to compare them well.'} {far && 'The meeting is outside the frame just now.'}
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
