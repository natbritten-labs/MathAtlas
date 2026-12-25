'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { degree } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, label, Legend, PolyInput, usePoly, words, capital } from '../shared/kit';
import { inkCurve, mark, Plane, type Window } from '../shared/Plane';
import { pieceText, singularText, useCurve } from '../shared/curves';

const CURVES = [
  { name: 'Devil’s curve', value: 'y^4 - x^4 - 4y^2 + 5x^2', span: 3.6 },
  { name: 'Oval and branch', value: 'y^2 - x^3 + 3x - 1', span: 3.6 },
  { name: 'Four-leaf clover', value: '(x^2 + y^2)^3 - 4x^2y^2', span: 1.4 },
  { name: 'Heart', value: '(x^2 + y^2 - 1)^3 - x^2y^3', span: 1.7 },
  { name: 'Figure eight', value: '(x^2 + y^2)^2 - 4(x^2 - y^2)', span: 2.6 },
  { name: 'Cusp', value: 'y^2 - x^3', span: 2.4 },
  { name: 'Lonely point', value: 'y^2 - x^3 + x^2', span: 2.4 },
  { name: 'Four ovals', value: '(4x^2 + y^2 - 4)(x^2 + 4y^2 - 4) + 1/2', span: 2.7 },
] as const;

export function AlgebraicCurveGallery() {
  const state = usePoly(CURVES[0].value, 'xy', { maxDegree: 6 });
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: CURVES[0].span });
  const [work, setWork] = useState(false);
  const { c, message } = useCurve(state.poly);
  const d = degree(state.poly);
  const real = useMemo(() => c?.critical.filter((k) => Number.isFinite(k.Y)) ?? [], [c]);
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label={c ? `The curve, with ${pieceText(c)}.` : 'No curve.'}
        className="aspect-square sm:aspect-[8/5]"
        deps={[c, work]}
        draw={(ctx, f) => {
          if (c && work) {
            // lines X = x + s·y, along which the strands are counted
            const at = (X: number, y: number): [number, number] => [f.x(X - c.slant * y), f.y(y)];
            ctx.save();
            ctx.setLineDash([4, 5]);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
            for (const k of c.critical) {
              ctx.beginPath();
              ctx.moveTo(...at(k.X, f.view.y0));
              ctx.lineTo(...at(k.X, f.view.y1));
              ctx.stroke();
            }
            ctx.restore();
          }
          inkCurve(ctx, f, c, INK.curve);
          if (!c) return;
          if (work) {
            for (const k of real) mark(ctx, f.x(k.X - c.slant * k.Y), f.y(k.Y), 'disc', INK.other, 4);
            const y = f.view.y1 - 20 / f.unit;
            const lo = f.view.x0 + c.slant * y;
            const hi = f.view.x1 + c.slant * y;
            c.counts.forEach((n, i) => {
              const a = Math.max(lo, i ? c.critical[i - 1].X : lo);
              const b = Math.min(hi, i < c.critical.length ? c.critical[i].X : hi);
              if ((b - a) * f.unit > 15) label(ctx, String(n), f.x((a + b) / 2 - c.slant * y), f.y(y), INK.other, 'center', 'bold 14px ui-sans-serif, system-ui, sans-serif');
            });
          }
          for (const s of c.singular) mark(ctx, f.x(s.x), f.y(s.y), 'ring', INK.singular, 9);
        }}
      />
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples
          label="Show"
          items={CURVES}
          onPick={(v) => {
            state.setText(v);
            setWin({ cx: 0, cy: 0, span: CURVES.find((e) => e.value === v)!.span });
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={work} onPressedChange={setWork}>Show how it was counted</ToggleButton>
          <ActionButton onClick={() => setWin({ cx: 0, cy: 0, span: 3 })}>Back to the origin</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={d} label="degree" />
          <DemoStat value={c ? c.closed : '—'} label="closed loops" />
          <DemoStat value={c ? c.unbounded : '—'} label="branches going to infinity" />
          <DemoStat value={c ? c.singular.length : '—'} label="singular points" />
        </div>
        <Legend>
          <Key colour={INK.curve}>the curve</Key>
          <Key colour={INK.singular} dot>singular point (ring)</Key>
          {work && <Key colour={INK.other} dashed>a value where the count can change</Key>}
        </Legend>
        <DemoCallout>
          {!c ? (
            <p>{message}</p>
          ) : c.closed + c.unbounded + c.isolated === 0 ? (
            <p><strong>No real points.</strong> The equation is not empty, though: over the complex numbers it still has a whole curve of solutions.</p>
          ) : work ? (
            <p>
              Along any dashed line the curve is met a fixed number of times until the line sweeps over a turning point or a singular point. {capital(words(c.critical.length, 'such line'))} matter{c.critical.length === 1 ? 's' : ''} here. An exact count between each two of them gives the gold numbers, and joining up the
              strands gives {pieceText(c)}. No pixel is ever tested.
            </p>
          ) : (
            <p>
              <strong>{capital(pieceText(c))}.</strong>{' '}
              {c.singular.length ? `The curve is not smooth: it has ${singularText(c)}.` : 'The curve is smooth: it has a tangent line at every real point.'} This count comes from exact fractions, not from the picture, so nothing off the edge of the frame or too small to see has been missed.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
