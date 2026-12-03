'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, toDegrees, vec } from '@/lib/geometry/core';
import { type DoubleAngleFigure, doubleAngleFigure, workedExamples } from '@/lib/geometry/identities';
import { cosDeg, sinDeg } from '@/lib/geometry/trig';
import { type Board, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { FN, soft } from './shared';

/**
 * Set β = α. In the unit circle, the isosceles triangle with apex angle 2α at
 * the centre splits into two right triangles with angle α, and measuring it two
 * ways gives sin 2α = 2 sin α cos α and cos 2α = 1 − 2 sin²α. Below, exact
 * values such as sin 15° worked out from 45° − 30° and from half of 30°.
 */

const VIEW = { xMin: -1.3, xMax: 1.3, yMin: -0.38, yMax: 1.28 };
const START = 35;
const O = vec(0, 0);
const EXAMPLES = workedExamples();
const EXAMPLE_OPTIONS = [
  { value: 'sub', label: 'sin 15° from 45° − 30°' },
  { value: 'half', label: 'sin 15° from half of 30°' },
  { value: 'add', label: 'sin 75° from 45° + 30°' },
];

export function DoublePanel() {
  const [alpha, setAlpha] = useState(START);
  const [example, setExample] = useState('sub');
  const alphaRef = useRef(alpha);
  alphaRef.current = alpha;

  const figure = doubleAngleFigure(alpha) as DoubleAngleFigure;

  const { ref, setPoints, bind } = useBoard({
    view: VIEW,
    initial: { B: figure.B },
    constrain: (_id, p) => {
      if (Math.hypot(p.x, p.y) < 1e-6) return (doubleAngleFigure(alphaRef.current) as DoubleAngleFigure).B;
      // B goes round the top half of the circle: 2α from 0° to 180°.
      let heading = toDegrees(Math.atan2(p.y, p.x));
      if (heading < 0) heading = p.x >= 0 ? 0 : 180;
      const next = clamp(Math.round(heading) / 2, 0, 90);
      alphaRef.current = next;
      setAlpha(next);
      return (doubleAngleFigure(next) as DoubleAngleFigure).B;
    },
    draw: (b) => {
      const f = doubleAngleFigure(alphaRef.current);
      if (f) drawDouble(b, f, alphaRef.current);
    },
  });

  useEffect(() => {
    const f = doubleAngleFigure(alpha);
    if (f) setPoints({ B: f.B });
  }, [alpha, setPoints]);

  const s = sinDeg(alpha);
  const c = cosDeg(alpha);
  const worked = EXAMPLES.find((w) => w.id === example) ?? EXAMPLES[0];

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[400px]"
          aria-label={`An isosceles triangle in the unit circle with apex angle 2α = ${fixed(2 * alpha, 0)}° at the centre. Drag B round the top half of the circle, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="α" value={alpha} displayValue={`${fixed(alpha, 1)}°  (2α = ${fixed(2 * alpha, 0)}°)`} min={0} max={90} step={0.5} onValueChange={setAlpha} tone="violet" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat label="sin 2α = BF, measured" value={fixed(figure.BF, 4)} tone="rose" />
          <DemoStat label="2 · AM · OM, measured" value={fixed(2 * figure.AM * figure.OM, 4)} tone="rose" />
          <DemoStat label="2 sin α cos α, computed" value={fixed(2 * s * c, 4)} tone="teal" />
          <DemoStat label="cos 2α = OF (signed), measured" value={fixed(figure.OF, 4)} tone="cyan" />
          <DemoStat label="OM² − AM², measured" value={fixed(figure.OM ** 2 - figure.AM ** 2, 4)} tone="cyan" />
          <DemoStat label="1 − 2 sin²α, computed" value={fixed(1 - 2 * s * s, 4)} tone="teal" />
        </div>
        <DemoCallout>
          {alpha === 0
            ? 'At α = 0 the triangle has collapsed onto the radius OA: sin 0 = 0 and cos 0 = 1.'
            : `The area of triangle OAB, measured, is ${fixed(figure.area, 4)}. With base OA = 1 and height BF it is ½ sin 2α; as two right triangles with legs AM = sin α and OM = cos α it is 2 × ½ sin α cos α. So sin 2α = 2 sin α cos α. And the chord AB = 2 sin α = ${fixed(figure.AB, 4)}: Pythagoras in triangle ABF gives AB² = 2 − 2 cos 2α, which is cos 2α = 1 − 2 sin²α.${alpha > 45 ? ' Past 2α = 90°, F lies beyond O and cos 2α is negative.' : ''}`}
        </DemoCallout>
        <Legend>
          <Key colour={FN.sin}>sin 2α = BF</Key>
          <Key colour={FN.cos}>cos 2α = OF</Key>
          <Key colour={INK.angle}>α, twice, and the half-chords sin α</Key>
          <Key colour={INK.measured}>OM = cos α</Key>
          <Key colour={INK.handle}>B, drag it</Key>
        </Legend>

        <div className="space-y-3 rounded-lg border border-white/10 p-3">
          <div className="text-sm font-medium">Worked exact values</div>
          <OptionGroup options={EXAMPLE_OPTIONS} value={example} onValueChange={setExample} aria-label="Worked example" />
          <div className="overflow-x-auto">
            <div className="min-w-max space-y-1 font-mono text-sm">
              {worked.steps.map((line) => (
                <div key={line}>{line}</div>
              ))}
              <div className="font-semibold" style={{ color: INK.exact }}>
                = {worked.answer} = {fixed(worked.value, 9)}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat label="the working above gives" value={fixed(worked.value, 9)} tone="teal" />
            <DemoStat label={`sin ${worked.target}°, from the calculator`} value={fixed(Math.sin((worked.target * Math.PI) / 180), 9)} />
          </div>
        </div>

        <DemoNote>
          Drag B round the top half of the circle, or use the slider; the apex angle at O is 2α and the dashed bisector cuts
          it into two angles α. Measured values are lengths and areas taken from the drawn points; teal values come from the
          formulas. The worked examples use the exact values sin 30° = ½, cos 30° = √3⁄2, sin 45° = cos 45° = √2⁄2.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawDouble(b: Board, f: DoubleAngleFigure, alpha: number) {
  const { A, B, M, F } = f;
  b.grid(0.5);
  b.segment(vec(VIEW.xMin, 0), vec(VIEW.xMax, 0), { colour: INK.axis, width: 1 });
  b.circle(O, 1, { colour: INK.measured, width: 1.25 });
  if (alpha > 0) {
    b.polygon([O, M, A], { fill: soft(INK.angle, 0.16), colour: 'none' });
    b.polygon([O, M, B], { fill: soft(INK.angle, 0.1), colour: 'none' });
  }
  // The isosceles triangle and its bisector.
  b.segment(O, A, { colour: INK.measured, width: 2 });
  b.segment(O, B, { colour: INK.measured, width: 2 });
  b.segment(A, M, { colour: INK.angle, width: 3 });
  b.segment(M, B, { colour: INK.angle, width: 3 });
  b.segment(O, M, { colour: INK.measured, width: 1.5, dash: [6, 4] });
  if (f.AM > 0.04) {
    b.ticks(A, M, 1, INK.angle);
    b.ticks(M, B, 1, INK.angle);
    b.angle(M, O, A, { colour: INK.muted, radiusPx: 10 });
  }
  // sin 2α and cos 2α.
  b.segment(O, F, { colour: FN.cos, width: 4 });
  b.segment(F, B, { colour: FN.sin, width: 3.5, dash: [7, 4] });
  if (f.BF > 0.05 && Math.abs(F.x) > 0.05) b.angle(F, B, F.x > 0 ? O : A, { colour: INK.muted, radiusPx: 9 });

  if (alpha >= 2) {
    b.angle(O, A, M, { colour: INK.angle, radiusPx: 34, text: 'α', fill: true, right: false });
    b.angle(O, M, B, { colour: INK.angle, radiusPx: 34, text: 'α', fill: true, right: false });
  }
  const half = (a: Vec, c: Vec) => vec((a.x + c.x) / 2, (a.y + c.y) / 2);
  const out = (p: Vec, px: number) => {
    const r = Math.hypot(p.x, p.y) || 1;
    return { dx: (p.x / r) * px, dy: -(p.y / r) * px + 4 };
  };
  if (f.AM > 0.08) {
    b.text(half(A, M), 'sin α', { colour: INK.angle, align: 'center', ...out(half(A, M), 22) });
    b.text(half(M, B), 'sin α', { colour: INK.angle, align: 'center', ...out(half(M, B), 22) });
  }
  if (f.OM > 0.2 && f.AM > 0.08) b.text(half(O, M), 'cos α', { colour: INK.measured, align: 'center', dx: -10 * Math.sin((alpha * Math.PI) / 180), dy: -10 });
  if (f.BF > 0.08) b.text(half(F, B), 'sin 2α', { colour: FN.sin, align: F.x >= 0 ? 'right' : 'left', dx: F.x >= 0 ? -6 : 6, dy: 4 });
  if (Math.abs(f.OF) > 0.12) b.text(half(O, F), 'cos 2α', { colour: FN.cos, align: 'center', dy: 18 });
  b.text(O, 'O', { colour: INK.dim, dx: -6, dy: 16, align: 'right' });
  b.text(A, 'A', { colour: INK.text, dx: 6, dy: 16 });
  if (f.AM > 0.04) b.text(M, 'M', { colour: INK.dim, ...out(M, -14), align: 'center' });
  if (f.BF > 0.04) b.text(F, 'F', { colour: INK.dim, dy: 16, align: 'center' });
  b.handle(B, 'B');
}
