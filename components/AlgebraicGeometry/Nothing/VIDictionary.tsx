'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { membership, picture, tidy } from '@/lib/algebraic-geometry/ideals';
import { isZero, text } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, Legend, PolyInput, usePoly } from '../shared/kit';
import { inkCurve, mark, Plane, type Window } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const SETS = [
  { name: 'Fat point', value: 'x^2|y^3|x + y' },
  { name: 'Tangent line', value: 'y - x^2|y|x' },
  { name: 'Doubled circle', value: '(x^2 + y^2 - 1)^2|0|x^2 + y^2 - 1' },
  { name: 'Two points', value: 'x^2 + y^2 - 2|x - y|x*y - 1' },
  { name: 'Not zero there', value: 'x^2 + y^2 - 2|x - y|x - 1' },
  { name: 'Only complex', value: 'x^2 + 1|y|x' },
];

export function VIDictionary() {
  const f = usePoly('x^2', 'xy', { maxDegree: 5 });
  const g = usePoly('y^3', 'xy', { maxDegree: 5 });
  const h = usePoly('x + y', 'xy', { maxDegree: 4 });
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: 2.1 });
  const I = useMemo(() => [f.poly, g.poly].filter((p) => !isZero(p)), [f.poly, g.poly]);
  const pic = useMemo(() => picture(I), [I]);
  const m = useMemo(() => membership(I.length ? I : [f.poly], h.poly), [I, f.poly, h.poly]);
  const { c: hc } = useCurve(h.poly);
  const basis = useMemo(() => tidy(I), [I]);
  const power = m?.powers.indexOf(true) ?? -1;
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label="The common zeros of the two equations, and the curve where the test polynomial is zero"
        deps={[pic, hc]}
        draw={(ctx, fr) => {
          inkCurve(ctx, fr, hc, INK.other, { width: 1.8, glow: false, dash: [8, 6] });
          inkCurve(ctx, fr, pic.curve, INK.curve, { width: 3.4 });
          for (const [x, y] of pic.points) mark(ctx, fr.x(x), fr.y(y), 'disc', INK.curve, 8);
        }}
      />
      <DemoControls>
        <Examples label="Try" items={SETS} onPick={(v) => { const [a, b, t] = v.split('|'); f.setText(a); g.setText(b); h.setText(t); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <PolyInput state={f} label="First equation, f" />
          <PolyInput state={g} label="Second equation, g" />
          <PolyInput state={h} label="Test polynomial, h" colour={INK.other} suffix="= h" />
        </div>
        {m && (
          <div className="flex flex-wrap items-center gap-2" role="img" aria-label={power >= 0 ? `The first power of h in the ideal is number ${power + 1}` : m.vanishes ? 'None of the powers tried is in the ideal' : 'No power of h is in the ideal'}>
            <span className="text-xs text-muted-foreground">Is it in the ideal of f and g?</span>
            {m.powers.map((yes, i) => (
              <span key={i} className={`rounded border-2 px-2.5 py-1 font-mono text-sm ${yes ? 'border-emerald-500 bg-emerald-500/20 font-bold' : 'border-border text-muted-foreground'}`}>
                <MathText>{i ? `h^{${i + 1}}` : 'h'}</MathText> {yes ? '✓' : '✗'}
              </span>
            ))}
            {!m.vanishes && <span className="text-sm text-muted-foreground">… and never</span>}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={m ? (m.vanishes ? 'yes' : 'no') : '—'} label="h is zero at every common zero, complex ones included" />
          <DemoStat value={m ? (power >= 0 ? `power ${power + 1}` : m.vanishes ? 'higher' : 'none') : '—'} label="first power of h that f and g generate" />
        </div>
        <Legend>
          <Key colour={INK.curve}>common zeros of f and g</Key>
          <Key colour={INK.other} dashed>where h is zero</Key>
        </Legend>
        <DemoCallout>
          {!m ? (
            <p>This system is too large to settle here. Try lower degrees.</p>
          ) : m.vanishes ? (
            <p>
              <strong>{power === 0 ? 'Zero there, and in the ideal.' : power < 0 ? 'Zero there, but every power tried is outside the ideal.' : `Zero there, but only h to the power ${power + 1} is in the ideal.`}</strong>{' '}
              {power < 0 ? 'Hilbert’s theorem says that some higher power is in it.' : power > 0 ? 'The equations remember more than the picture does: they know how thick the point or curve is. Taking the square, the cube and so on is what it costs to forget.' : 'Here h itself is a combination of f and g, so it has to be zero wherever they are.'}
              {!pic.curve && !pic.points.length ? ' All the common zeros are complex or there are none, so the picture is empty.' : ''}
            </p>
          ) : (
            <p><strong>Not zero everywhere on it.</strong> At some common zero of f and g, possibly a complex one, h is not zero. Then no power of h can be a combination of f and g.{!pic.curve && !pic.points.length ? ' The common zeros here are complex, so the picture shows none of them.' : ''}</p>
          )}
          {basis.length > 0 && <p className="mt-2 font-mono text-xs text-muted-foreground"><MathText>{`Gröbner basis: ${basis.slice(0, 6).map((p) => text(p, 'xy', { max: 8 })).join(',  ')}`}</MathText></p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
