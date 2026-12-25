'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { compile, degree, poly, substitute, text } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, fmt, INK, Key, Legend, PolyInput, usePoly } from '../shared/kit';
import { inkCurve, mark, Plane } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const MAPS = {
  square: { name: '(x² − y², 2xy)', u: 'x^2 - y^2', v: '2x*y', say: 'This is squaring a complex number. It wraps the plane twice round the origin.' },
  fold: { name: '(x², y)', u: 'x^2', v: 'y', say: 'This folds the plane along the vertical axis, like a sheet of paper.' },
  slide: { name: '(x, xy)', u: 'x', v: 'x*y', say: 'This squeezes the whole vertical axis to one point. Blowing up a point undoes it.' },
  shear: { name: '(x, y + x²)', u: 'x', v: 'y + x^2', say: 'This one can be undone by polynomials, so the two planes and all their functions match exactly.' },
} as const;
type Id = keyof typeof MAPS;

export function ArrowsReverse() {
  const [id, setId] = useState<Id>('square');
  const g = usePoly('(u - 1)^2 + v^2 - 1/2', 'uv', { maxDegree: 3, check: (p) => (degree(p) < 1 ? 'Type an equation with u or v in it.' : null) });
  const [p, setP] = useState<[number, number]>([1.1, 0.35]);
  const M = MAPS[id];
  const [U, V] = useMemo(() => [poly(M.u, 'xy'), poly(M.v, 'xy')], [M]);
  const back = useMemo(() => substitute(g.poly, [U, V]), [g.poly, U, V]);
  const [there, here] = [useCurve(g.poly).c, useCurve(back).c];
  const [fu, fv, fg] = useMemo(() => [compile(U), compile(V), compile(g.poly)], [U, V, g.poly]);
  const q: [number, number] = [fu(...p), fv(...p)];
  const value = fg(...q);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: 2 }}
          label="The first plane, with coordinates x and y"
          className="aspect-square"
          deps={[here, id]}
          draw={(ctx, f) => inkCurve(ctx, f, here, INK.curve)}
          handles={[{ id: 'p', x: p[0], y: p[1], label: 'Point in the first plane', colour: INK.found }]}
          onMove={(_, x, y) => setP([x, y])}
        />
        <Plane
          window={{ cx: 0, cy: 0, span: 2.6 }}
          label="The second plane, with coordinates u and v"
          className="aspect-square border-t border-white/10 sm:border-l sm:border-t-0"
          deps={[there, q[0], q[1]]}
          draw={(ctx, f) => {
            inkCurve(ctx, f, there, INK.other);
            mark(ctx, f.x(q[0]), f.y(q[1]), 'disc', INK.found, 8);
          }}
        />
      </div>
      <DemoControls>
        <div className="space-y-1.5"><p className="text-xs text-muted-foreground">Map from the first plane to the second: (x, y) goes to</p><OptionGroup aria-label="Map" options={(Object.keys(MAPS) as Id[]).map((k) => ({ value: k, label: MAPS[k].name }))} value={id} onValueChange={setId} /></div>
        <PolyInput state={g} label="Curve in the second plane, in u and v" colour={INK.other} />
        <Examples label="Curve" items={[{ name: 'circle', value: '(u - 1)^2 + v^2 - 1/2' }, { name: 'line', value: 'u - v - 1' }, { name: 'vertical line', value: 'u - 1' }, { name: 'cusp', value: 'v^2 - u^3' }]} onPick={g.setText} />
        <Legend>
          <Key colour={INK.found} dot>a point, carried forwards to ({fmt(q[0])}, {fmt(q[1])})</Key>
          <Key colour={INK.other}>g(u, v) = 0</Key>
          <Key colour={INK.curve}>the same equation carried backwards</Key>
        </Legend>
        <DemoCallout>
          <p>
            <strong>Points go forwards, functions go backwards.</strong> Put u = <MathText>{M.u.replace('*', '').replace(/\^2/g, '^{2}').replace(/ - /g, ' − ')}</MathText> and v = <MathText>{M.v.replace('*', '').replace(/\^2/g, '^{2}')}</MathText> into g, and you get a function on the first plane. It has the same value at the green point here as g has at its image there: {fmt(value, 3)}. {M.say}
          </p>
          <p className="mt-2 overflow-x-auto whitespace-nowrap font-mono text-xs text-muted-foreground"><MathText>{`carried back: ${text(back, 'xy', { max: 14 })} = 0`}</MathText></p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
