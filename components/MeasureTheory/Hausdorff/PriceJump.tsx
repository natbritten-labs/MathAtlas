'use client';

import React, { useMemo, useState } from 'react';
import { SHAPES, dimensionOf, logPrice, type Shape } from '@/lib/measure-theory/dimension';
import { kochStep, type Point } from '@/lib/measure-theory/regions';
import { sci } from '@/components/QuantumMechanics/shared/kit';
import { Board, axes, box, curve, inside, type Pen } from '../shared/Board';
import { cantorPieces } from '../shared/shapes';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, fmt, label } from '../shared/kit';

const DRAWN = 5;
const LINES = [2, 5, 10, 20, 40, 80];
type Triangle = [Point, Point, Point];
const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
function triangles(k: number): Triangle[] {
  let out: Triangle[] = [[[0, 0.07], [1, 0.07], [0.5, 0.07 + Math.sqrt(3) / 2]]];
  for (let i = 0; i < k; i++) out = out.flatMap(([a, b, c]): Triangle[] => [[a, mid(a, b), mid(a, c)], [mid(a, b), b, mid(b, c)], [mid(a, c), mid(b, c), c]]);
  return out;
}
function koch(k: number): Point[] {
  let p: Point[] = [[0, 0.35], [1, 0.35]];
  for (let r = 0; r < k; r++) p = p.slice(1).reduce<Point[]>((out, q, i) => [...out, ...kochStep(p[i], q).slice(1)], [p[0]]);
  return p;
}

export function PriceJump() {
  const [id, setId] = useState<Shape['id']>('triangle');
  const [s, setS] = useState(1.3);
  const [k, setK] = useState(3);
  const shape = SHAPES.find((o) => o.id === id)!;
  const d = dimensionOf(shape);
  const price = Math.exp(logPrice(shape, k, s));
  const at = Math.abs(s - d) < 1e-6;
  const parts = useMemo(() => ({ curve: koch(Math.min(k, DRAWN)), triangles: triangles(Math.min(k, DRAWN)), dust: cantorPieces(Math.min(k, 7)) }), [k]);
  const picture = (pen: Pen) => {
    const { ctx, x, y } = pen;
    const path = (pts: Point[], fill: string, stroke: string) => {
      ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(x(a), y(b)) : ctx.moveTo(x(a), y(b))));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    };
    const j = Math.min(k, DRAWN);
    if (id === 'triangle') for (const t of parts.triangles) path(t, INK.setSoft, INK.set);
    else if (id === 'koch') {
      curve(pen, koch5, 'rgba(148,163,184,0.5)', { width: 1 });
      // Each piece of round j spans one side and lies inside a flat triangle on it.
      for (let i = 1; i < parts.curve.length; i++) {
        const [a, b] = [parts.curve[i - 1], parts.curve[i]];
        const h = Math.sqrt(3) / 6;
        path([a, [(a[0] + b[0]) / 2 - h * (b[1] - a[1]), (a[1] + b[1]) / 2 + h * (b[0] - a[0])], b], INK.setSoft, INK.set);
      }
    } else if (id === 'square') for (let i = 0; i < 2 ** j; i++) for (let l = 0; l < 2 ** j; l++) box(pen, i / 2 ** j, l / 2 ** j, (i + 1) / 2 ** j, (l + 1) / 2 ** j, INK.setSoft, INK.set);
    else (id === 'cantor' ? parts.dust : Array.from({ length: 2 ** Math.min(k, 7) }, (_, i): [number, number] => [i / 2 ** Math.min(k, 7), (i + 1) / 2 ** Math.min(k, 7)])).forEach(([a, b]) => box(pen, a, 0.42, b, 0.58, INK.setSoft, INK.set));
  };
  const chart = (pen: Pen) => {
    axes(pen, [0, 0.5, 1, 1.5, 2, 2.5], [-2, -1, 0, 1, 2, 3], { yName: 'price of the cover', xName: 'power s', fy: (v) => (v < 0 ? `0.${'0'.repeat(-v - 1)}1` : (10 ** v).toLocaleString('en-US')) });
    inside(pen, () => {
      LINES.forEach((r, i) => curve(pen, [0, 2.5].map((v): [number, number] => [v, logPrice(shape, r, v) / Math.LN10]), `rgba(56,189,248,${0.18 + 0.1 * i})`, { width: 1.3 }));
      curve(pen, [0, 2.5].map((v): [number, number] => [v, logPrice(shape, k, v) / Math.LN10]), INK.outer, { width: 3 });
      curve(pen, [[s, -9], [s, 9]], INK.inner, { width: 2 });
      curve(pen, [[d, -9], [d, 9]], INK.mass, { width: 1.5, dash: [5, 4] });
    });
    label(pen.ctx, `s = ${fmt(d, 3)}`, pen.x(d) + (d > 1.6 ? -6 : 6), pen.top + 10, INK.mass, d > 1.6 ? 'right' : 'left');
  };
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={[-0.04, 1.04, -0.04, 1.04]} height={320} even draw={picture} label={`${shape.name} covered by its pieces of round ${k}`} />
        <Board view={[0, 2.5, -2.2, 3.2]} height={320} margin={{ left: 46, right: 14, top: 30, bottom: 40 }} draw={chart} onTap={(x) => setS(Math.max(0, Math.min(2.5, Math.round(100 * x) / 100)))} label="Price of the covers against the power s, for several rounds" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape" value={id} onValueChange={setId} options={SHAPES.map((o) => ({ value: o.id, label: o.name }))} />
        <LabeledSlider label="Power s in the price of a piece, size^s" displayValue={fmt(s, 3)} value={s} min={0} max={2.5} step={0.01} onValueChange={setS} />
        <LabeledSlider label="Round of cutting" value={k} min={0} max={80} onValueChange={setK} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setS(d)}>Set s to the dimension</ActionButton>
          <ActionButton onClick={() => setK(80)}>Go to round 80</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={sci(price)} label={`price of the cover of round ${k}`} />
          <DemoStat value={k < 40 ? count(shape.copies ** k) : sci(shape.copies ** k)} label="pieces in it" />
        </div>
        <DemoCallout>
          {at
            ? `At s = ${fmt(d, 4)} all the lines cross. Every round costs the same, and the price no longer depends on how finely you cut. This is the dimension.`
            : s < d
              ? `Below the dimension, each round costs ${fmt(shape.copies * shape.ratio ** s, 3)} times the one before, so the price goes to infinity. With this power the shape is too large to measure.`
              : `Above the dimension, each round costs only ${fmt(shape.copies * shape.ratio ** s, 3)} times the one before, so the price goes to 0. With this power the shape is too thin to notice.`}
          {k > DRAWN && (id === 'koch' || id === 'triangle' || id === 'square') ? ` The picture stops at round ${DRAWN}; the numbers do not.` : k > 7 ? ' The picture stops at round 7; the numbers do not.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const koch5 = koch(5);
