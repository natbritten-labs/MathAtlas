'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { certificate, checks } from '@/lib/algebraic-geometry/certificate';
import { groebner, isOne } from '@/lib/algebraic-geometry/groebner';
import { picture } from '@/lib/algebraic-geometry/ideals';
import { degree, isZero, text } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, PolyInput, usePoly } from '../shared/kit';
import { inkCurve, mark, Plane, type Window } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const COLOURS = [INK.curve, INK.other, '#fb923c'];
const SETS = [
  { name: 'Three lines', value: 'x + y - 2|x - y|x - 2y + 2' },
  { name: 'Circle and two lines', value: 'x^2 + y^2 - 1|x + y - 1|x - y' },
  { name: 'Two circles, one line', value: 'x^2 + y^2 - 4|(x - 1)^2 + y^2 - 1|x - y - 1' },
  { name: 'They do meet', value: 'x^2 + y^2 - 2|x - y|x*y - 1' },
  { name: 'Only complex', value: 'x^2 + y^2 + 1|x|y^2 + 1' },
];
const MOST = 9;

export function CertificateOfNothing() {
  const a = usePoly('x^2 + y^2 - 1', 'xy', { maxDegree: 3 });
  const b = usePoly('x + y - 1', 'xy', { maxDegree: 3 });
  const c = usePoly('x - y', 'xy', { maxDegree: 3 });
  const [reach, setReach] = useState(1);
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: 2.6 });
  const all = useMemo(() => [a.poly, b.poly, c.poly], [a.poly, b.poly, c.poly]);
  // 0 = 0 asks for nothing
  const fs = useMemo(() => all.filter((p) => !isZero(p)), [all]);
  const curves = [useCurve(a.poly).c, useCurve(b.poly).c, useCurve(c.poly).c];
  const least = Math.max(1, ...fs.map((p) => degree(p)));
  const D = Math.max(reach, 1);
  const r = useMemo(() => certificate(all, D), [all, D]);
  const basis = useMemo(() => (fs.length ? groebner(fs, 'grevlex', { pairs: 300 }) : null), [fs]);
  const none = !!basis && isOne(basis.basis);
  const shared = useMemo(() => picture(fs), [fs]);
  const common = shared.points;
  const ok = r.multipliers ? checks(all, r.multipliers) : false;
  const find = () => {
    for (let d = 1; d <= MOST; d++) if (certificate(all, d).multipliers) {
      setReach(d);
      return;
    }
    setReach(MOST);
  };
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label={none ? 'Three curves with no common point' : 'Three curves with a common solution'}
        deps={[...curves, shared]}
        draw={(ctx, f) => {
          curves.forEach((k, i) => inkCurve(ctx, f, k, COLOURS[i], { width: 2.4, dash: i === 2 ? [9, 5] : [] }));
          for (const [x, y] of [...common, ...(shared.curve?.singular ?? []).filter((s) => s.kind === 'isolated').map((s): [number, number] => [s.x, s.y])]) mark(ctx, f.x(x), f.y(y), 'disc', INK.found, 8);
        }}
      />
      <DemoControls>
        <Examples label="Try" items={SETS} onPick={(v) => { const p = v.split('|'); a.setText(p[0]); b.setText(p[1]); c.setText(p[2]); setReach(1); }} />
        <div className="grid gap-3 sm:grid-cols-3">
          <PolyInput state={a} label="First equation" colour={COLOURS[0]} />
          <PolyInput state={b} label="Second equation" colour={COLOURS[1]} />
          <PolyInput state={c} label="Third equation" colour={COLOURS[2]} />
        </div>
        <LabeledSlider label="Largest degree allowed in the products" value={D} min={1} max={MOST} onValueChange={setReach} />
        <ActionButton primary onClick={find}>Search until one is found</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={r.multipliers ? 'found' : 'none'} label="certificate" alarming={!r.multipliers} />
          <DemoStat value={r.unknowns} label="unknown coefficients" />
          <DemoStat value={r.equations} label="linear equations for them" />
        </div>
        <DemoCallout>
          {r.multipliers && ok ? (
            <>
              <p><strong>Certified: no solution, real or complex.</strong> Multiply the three polynomials by these and add. Everything cancels except 1. At a common solution the left side would be 0, and 0 is not 1.</p>
              <ul className="mt-2 space-y-1 overflow-x-auto font-mono text-xs">
                {all.map((f, i) => (
                  <li key={i} className="whitespace-nowrap"><span aria-hidden style={{ color: COLOURS[i] }}>■</span> <MathText>{`(${text(r.multipliers![i], 'xy', { max: 12 })}) · (${text(f, 'xy')})${i < all.length - 1 ? ' +' : ' = 1'}`}</MathText></li>
                ))}
              </ul>
            </>
          ) : none ? (
            <p><strong>Nothing yet with products up to degree {D}.</strong> {D < least ? 'That is below the degree of one of the equations, so it cannot even be used.' : 'That is a fact about this size only. There is no common solution here, so a larger certificate must exist. Allow a higher degree.'}</p>
          ) : basis && !basis.complete ? (
            <p><strong>Nothing with products up to degree {D}.</strong> This system is too large to settle here whether the three curves have a common point.</p>
          ) : (
            <p>
              <strong>There will never be one.</strong> {shared.everything ? 'Every point solves 0 = 0.' : `The three equations have ${shared.curve?.closed || shared.curve?.unbounded || common.length > 1 ? 'common solutions' : 'a common solution'}${shared.curve?.closed || shared.curve?.unbounded ? `: a whole curve${common.length ? ', and the points marked in green' : ''}` : common.length || shared.curve?.isolated ? ', marked in green' : ', but only a complex one, so the picture does not show it'}.`} A certificate of any degree would say 0 = 1 there.
            </p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
