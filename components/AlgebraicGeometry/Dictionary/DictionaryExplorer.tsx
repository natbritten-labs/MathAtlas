'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { intersection, picture, productOf, quotient, sumOf, tidy, type Picture } from '@/lib/algebraic-geometry/ideals';
import { isOne } from '@/lib/algebraic-geometry/groebner';
import { add, constant, degree, equal, poly, substitute, text, variable, type Poly } from '@/lib/algebraic-geometry/poly';
import { q } from '@/lib/algebraic-geometry/rational';
import { capital, DemoCallout, INK, listing, words } from '../shared/kit';
import { inkCurve, mark, Plane, type Frame } from '../shared/Plane';

const SHAPES = {
  circle: { name: 'circle', grip: [0, 0], eqs: ['x^2 + y^2 - 1'] },
  line: { name: 'line', grip: [0, 0], eqs: ['y - x'] },
  parabola: { name: 'parabola', grip: [0, -1], eqs: ['y - 2x^2 + 1'] },
  cross: { name: 'two lines', grip: [0, 0], eqs: ['x*y'] },
  point: { name: 'point', grip: [1, 0], eqs: ['x - 1', 'y'] },
  lineAndPoint: { name: 'line and a point', grip: [0, 0], eqs: ['x*(x - 1)', 'x*y'] },
  double: { name: 'doubled line', grip: [0, 0], eqs: ['x^2'] },
  four: { name: 'four points', grip: [0, 0], eqs: ['x^2 - 1', 'y^2 - 1'] },
} as const;
type Spot = [number, number];
type Shape = keyof typeof SHAPES;
const OPS = {
  sum: { name: 'Add: I + J', run: sumOf, shape: 'the points in both', rule: 'V(I + J) = V(I) ∩ V(J)' },
  meet: { name: 'Overlap: I ∩ J', run: intersection, shape: 'the points in either', rule: 'V(I ∩ J) = V(I) ∪ V(J)' },
  product: { name: 'Multiply: I · J', run: productOf, shape: 'the points in either', rule: 'V(I · J) = V(I) ∪ V(J)' },
  colon: { name: 'Divide: I : J', run: quotient, shape: 'what is left of the first when the second is taken away', rule: 'V(I : J) contains the closure of V(I) − V(J)' },
} as const;
type Op = keyof typeof OPS;
const same = (A: Poly[], B: Poly[]) => A.length === B.length && A.every((p, i) => equal(p, B[i]));
const say = (p: Picture) =>
  p.everything ? 'the whole plane'
  : listing([
    ...(p.curve ? [p.curve.closed + p.curve.unbounded === 1 ? 'a curve in one piece' : `a curve in ${words(p.curve.closed + p.curve.unbounded, 'piece')}`] : []),
    ...(p.points.length ? [words(p.points.length, 'point')] : []),
  ]) || 'nothing real';

/** Moved by whole tenths, so that the equations stay short. */
const moved = (p: Poly, [x, y]: Spot) => substitute(p, [add(variable(2, 0), constant(2, q(-x, 10))), add(variable(2, 1), constant(2, q(-y, 10)))]);

function Small({ pic, colour, title, ideal, ghost, grip, onGrip }: { pic: Picture; colour: string; title: string; ideal: Poly[]; ghost?: { pic: Picture; colour: string }[]; grip?: Spot; onGrip?: (x: number, y: number) => void }) {
  const draw = (ctx: CanvasRenderingContext2D, f: Frame) => {
    const [w, h] = [f.width, f.height];
    ctx.strokeStyle = INK.grid;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    if (pic.everything) {
      ctx.fillStyle = INK.curveSoft;
      ctx.fillRect(0, 0, w, h);
    }
    for (const g of ghost ?? []) {
      ctx.globalAlpha = 0.28;
      inkCurve(ctx, f, g.pic.curve, g.colour, { width: 1.5, glow: false, dash: [5, 5] });
      for (const [x, y] of g.pic.points) mark(ctx, f.x(x), f.y(y), 'ring', g.colour, 5);
      ctx.globalAlpha = 1;
    }
    inkCurve(ctx, f, pic.curve, colour, { width: 3 });
    for (const [x, y] of pic.points) mark(ctx, f.x(x), f.y(y), 'disc', colour, 7);
  };
  return (
    <figure className="min-w-0">
      <Plane
        window={{ cx: 0, cy: 0, span: 1.9 }}
        grid={false}
        className="aspect-square"
        label={`${title}: ${say(pic)}`}
        deps={[pic, colour, ghost]}
        draw={draw}
        handles={grip && [{ id: 'grip', x: grip[0], y: grip[1], label: `Handle that moves the shape of the ${title.toLowerCase()}`, colour }]}
        onMove={onGrip && ((_, x, y) => onGrip(x, y))}
      />
      <figcaption className="space-y-0.5 p-2 text-xs">
        <strong style={{ color: 'inherit' }}>{title}</strong>
        <div className="overflow-x-auto font-mono text-muted-foreground"><MathText>{`(${ideal.length ? ideal.map((p) => text(p, 'xy', { max: 6 })).join(', ') : '0'})`}</MathText></div>
      </figcaption>
    </figure>
  );
}

export function DictionaryExplorer() {
  const [a, setA] = useState<Shape>('circle');
  const [b, setB] = useState<Shape>('lineAndPoint');
  const [op, setOp] = useState<Op>('sum');
  // how far each shape has been carried, in tenths
  const [sa, setSa] = useState<Spot>([0, 0]);
  const [sb, setSb] = useState<Spot>([0, 0]);
  const [I, J] = useMemo(() => [[a, sa] as const, [b, sb] as const].map(([s, by]) => SHAPES[s].eqs.map((e) => moved(poly(e, 'xy'), by))), [a, b, sa, sb]);
  const gripOf = (s: Shape, by: Spot): Spot => [SHAPES[s].grip[0] + by[0] / 10, SHAPES[s].grip[1] + by[1] / 10];
  const carry = (s: Shape, set: (v: Spot) => void) => (x: number, y: number) => set([Math.round(10 * (x - SHAPES[s].grip[0])), Math.round(10 * (y - SHAPES[s].grip[1]))]);
  const R = useMemo(() => tidy(OPS[op].run(I, J)), [op, I, J]);
  const [pi, pj, pr] = useMemo(() => [I, J, R].map(picture), [I, J, R]);
  const ghost = useMemo(() => [{ pic: pi, colour: INK.curve }, { pic: pj, colour: INK.other }], [pi, pj]);
  const [prod, over] = useMemo(() => [tidy(productOf(I, J)), tidy(intersection(I, J))], [I, J]);
  const options = (Object.keys(SHAPES) as Shape[]).map((k) => ({ value: k, label: capital(SHAPES[k].name) }));
  return (
    <DemoFrame>
      <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 [&>*]:bg-card [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1">
        <Small pic={pi} colour={INK.curve} title="First ideal, I" ideal={I} grip={gripOf(a, sa)} onGrip={carry(a, setSa)} />
        <Small pic={pj} colour={INK.other} title="Second ideal, J" ideal={J} grip={gripOf(b, sb)} onGrip={carry(b, setSb)} />
        <Small pic={pr} colour={INK.found} title={`Result, ${OPS[op].name.split(': ')[1]}`} ideal={R} ghost={ghost} />
      </div>
      <DemoControls>
        <div className="space-y-1.5"><p className="text-xs text-muted-foreground">First shape</p><OptionGroup aria-label="First shape" options={options} value={a} onValueChange={(v) => { setA(v); setSa([0, 0]); }} /></div>
        <div className="space-y-1.5"><p className="text-xs text-muted-foreground">Second shape</p><OptionGroup aria-label="Second shape" options={options} value={b} onValueChange={(v) => { setB(v); setSb([0, 0]); }} /></div>
        <div className="space-y-1.5"><p className="text-xs text-muted-foreground">What to do with the equations</p><OptionGroup aria-label="Operation" options={(Object.keys(OPS) as Op[]).map((k) => ({ value: k, label: OPS[k].name }))} value={op} onValueChange={setOp} /></div>
        <DemoCallout>
          <p>
            <strong>{OPS[op].rule}.</strong> On the side of shapes this gives {OPS[op].shape}: here {say(pr)}.{' '}
            {op === 'product' || op === 'meet'
              ? same(prod, over)
                ? 'For this pair the product and the overlap are the same ideal.'
                : 'For this pair the product and the overlap are different ideals with the same picture. The product counts the shared part twice.'
              : op === 'colon' && a === 'double' && R.length === 1 && degree(R[0]) === 1
                ? 'The second shape covers the whole line, but the first ideal counts the line twice. Dividing once removes one copy, so the line is still there.'
                : op === 'colon' && isOne(R)
                ? 'The second shape covers all of the first, so nothing remains.'
                : op === 'sum' && !pr.curve && !pr.points.length ? isOne(R) ? 'The ideal is (1), so the shapes do not meet even over the complex numbers.' : 'They meet, but only at complex points.' : ''}
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
