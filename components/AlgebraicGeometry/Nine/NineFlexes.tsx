'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { hessian } from '@/lib/algebraic-geometry/ninePoints';
import { meet } from '@/lib/algebraic-geometry/intersect';
import { degree, isZero } from '@/lib/algebraic-geometry/poly';
import { abs, add, mul, sub, type Complex } from '@/lib/complex/arithmetic';
import { cn } from '@/lib/utils';
import { DemoCallout, Examples, INK, Key, Legend, PolyInput, usePoly, words } from '../shared/kit';
import { inkCurve, mark, Plane, throughLine, type Window } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const LIST = [
  { name: 'Smooth cubic', value: 'y^2 - x^3 + x - 1' },
  { name: 'Three in view', value: '(x^2 - 1)*(x + 3y)/3 + y^3 - y - 1/4' },
  { name: 'Fermat’s cubic', value: 'x^3 + y^3 - 1' },
  { name: 'Crossing', value: 'x^3 + y^3 - 3x*y' },
  { name: 'Cusp', value: 'y^2 - x^3' },
];
type C3 = readonly Complex[];
const det = (a: C3, b: C3, c: C3) => {
  const m = (i: number, j: number) => sub(mul(b[i], c[j]), mul(b[j], c[i]));
  return abs(add(sub(mul(a[0], m(1, 2)), mul(a[1], m(0, 2))), mul(a[2], m(0, 1))));
};

export function NineFlexes() {
  const state = usePoly(LIST[1].value, 'xy', { maxDegree: 3, check: (p) => (degree(p) === 3 ? null : 'Type an equation of degree 3.') });
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: 2.6 });
  const [line, setLine] = useState(0);
  const { c, message } = useCurve(state.poly);
  const H = useMemo(() => hessian(state.poly), [state.poly]);
  const h = useCurve(H);
  const all = useMemo(() => (isZero(H) ? null : meet(state.poly, H)), [state.poly, H]);
  const spots = useMemo(() => (all && !all.shared ? [...all.meetings].sort((a, b) => +(b.kind === 'real') - +(a.kind === 'real')) : []), [all]);
  const flexes = spots.filter((s) => s.multiplicity === 1);
  const lines = useMemo(() => {
    const out: number[][] = [];
    for (let i = 0; i < flexes.length; i++) for (let j = i + 1; j < flexes.length; j++) for (let k = j + 1; k < flexes.length; k++) if (det(flexes[i].at, flexes[j].at, flexes[k].at) < 1e-6) out.push([i, j, k]);
    return out;
  }, [flexes]);
  const real = flexes.filter((s) => s.kind === 'real');
  const chosen = lines[Math.min(line, lines.length - 1)] ?? [];
  const smooth = c?.singular.length === 0 && flexes.length === 9;
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label={`A cubic with ${words(real.length, 'real inflection point')}, and its Hessian curve`}
        deps={[c, h.c, spots]}
        draw={(ctx, f) => {
          const r = real.map((s) => [s.x!.re, s.y!.re] as [number, number]);
          inkCurve(ctx, f, h.c, INK.other, { width: 1.6, glow: false, dash: [6, 5] });
          if (r.length > 1) throughLine(ctx, f, r[0], r[1], INK.found, 1.8);
          inkCurve(ctx, f, c, INK.curve);
          for (const p of r) mark(ctx, f.x(p[0]), f.y(p[1]), 'disc', INK.found, 7);
          for (const s of spots) if (s.multiplicity > 1 && s.kind === 'real') mark(ctx, f.x(s.x!.re), f.y(s.y!.re), 'cross', INK.singular, 7, s.multiplicity);
        }}
      />
      <DemoControls>
        <PolyInput state={state} label="Equation of the cubic" />
        <Examples items={LIST} onPick={(v) => { state.setText(v); setLine(0); setWin({ cx: 0, cy: 0, span: 2.6 }); }} />
        {spots.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">The nine meetings of the cubic with its Hessian</p>
            <ul className="flex flex-wrap gap-1.5">
              {spots.map((s, i) => {
                const at = flexes.indexOf(s);
                const bad = s.multiplicity > 1;
                return (
                  <li key={i} className={cn('rounded-md border px-2 py-1 text-xs', chosen.includes(at) && at >= 0 && 'border-primary bg-primary/15 font-semibold', bad && 'border-rose-500/60')}>
                    {bad ? `singular point ×${s.multiplicity}` : `${at + 1}: ${s.kind === 'real' ? 'real' : s.kind === 'infinite' ? 'real, at infinity' : s.kind === 'complex' ? 'complex' : 'complex, at infinity'}`}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {lines.length > 1 && <OptionGroup aria-label="Lines through three inflection points" options={lines.map((l, i) => ({ value: i, label: l.map((v) => v + 1).join('·') }))} value={Math.min(line, lines.length - 1)} onValueChange={setLine} />}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={all && !all.shared ? flexes.length : '—'} label="inflection points, complex ones included" />
          <DemoStat value={flexes.filter((s) => s.kind === 'real' || s.kind === 'infinite').length} label="of them real" />
          <DemoStat value={lines.length} label="lines through three" />
        </div>
        <Legend>
          <Key colour={INK.curve}>the cubic</Key>
          <Key colour={INK.other} dashed>its Hessian, another cubic</Key>
          <Key colour={INK.found} dot>real inflection point</Key>
          <Key colour={INK.singular} dot>singular point (cross)</Key>
        </Legend>
        <DemoCallout>
          {!c ? (
            <p>{message}</p>
          ) : !all || all.shared ? (
            <p><strong>This cubic contains a line.</strong> Every point of a line counts as an inflection point, so the cubic and its Hessian share a whole piece. {h.message}</p>
          ) : smooth ? (
            <p>
              <strong>Nine inflection points, and at most three can be real.</strong> At each of them the tangent meets the cubic three times. Take any two, and the line through them passes through a third, so there are {lines.length} lines with three points on each. A real picture can show all three points on only one of these lines. The buttons go through all of them.
            </p>
          ) : (
            <p>
              <strong>A singular point swallows inflection points.</strong> The Hessian passes through it {words(spots.find((s) => s.multiplicity > 1)?.multiplicity ?? 0, 'time')} over, counted as Bézout counts. That leaves {words(flexes.length, 'true inflection point')}. A crossing takes away six, and a cusp takes away eight.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
