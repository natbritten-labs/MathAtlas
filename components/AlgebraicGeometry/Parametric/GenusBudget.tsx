'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { genusReport } from '@/lib/algebraic-geometry/monodromy';
import type { CurveTopology } from '@/lib/algebraic-geometry/curve';
import { degree } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, Legend, listing, PolyInput, usePoly, words } from '../shared/kit';
import { inkCurve, mark, Plane, type Window } from '../shared/Plane';
import { hasRepeats, REPEATED, singularText, useCurve } from '../shared/curves';

const CURVES = [
  { name: 'Smooth cubic', value: 'y^2 - x^3 + 2x - 1', span: 3 },
  { name: 'Looped cubic', value: 'y^2 - x^3 - x^2', span: 2.2 },
  { name: 'Smooth quartic', value: 'x^4 + y^4 - 1', span: 1.6 },
  { name: 'One crossing', value: 'y^4 - x^4 - 4y^2 + 5x^2', span: 3.4 },
  { name: 'Figure eight', value: '(x^2 + y^2)^2 - 4(x^2 - y^2)', span: 2.6 },
  { name: 'Three petals', value: '(x^2 + y^2)^2 - x^3 + 3x*y^2', span: 1.3 },
  { name: 'Heart', value: '(x^2 + y^2 - 1)^3 - x^2y^3', span: 1.7 },
  { name: 'Clover', value: '(x^2 + y^2)^3 - 4x^2y^2', span: 1.3 },
];

export function GenusBudget() {
  const state = usePoly(CURVES[3].value, 'xy', { maxDegree: 6 });
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: CURVES[3].span });
  const { c, message } = useCurve(state.poly);
  const reduced = c?.reduced ?? null;
  const report = useMemo(() => (reduced && degree(reduced) > 0 ? genusReport(reduced) : null), [reduced]);
  const d = reduced ? degree(reduced) : 0;
  const budget = ((d - 1) * (d - 2)) / 2;
  // a single upright line has no value of y to follow, but it is a line all the same
  const genus = !report ? undefined : report.pieces.length === 1 && !report.vertical ? report.pieces[0].genus : !report.pieces.length && report.vertical === 1 ? 0 : undefined;
  const spent = genus === undefined ? 0 : budget - genus;
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label={genus === undefined ? 'A plane curve' : `A plane curve of genus ${genus}`}
        deps={[c]}
        draw={(ctx, f) => {
          inkCurve(ctx, f, c, INK.curve);
          for (const s of c?.singular ?? []) mark(ctx, f.x(s.x), f.y(s.y), 'ring', INK.singular, 9);
        }}
      />
      <DemoControls>
        <PolyInput state={state} label="Equation of the curve" />
        <Examples label="Show" items={CURVES} onPick={(v) => { state.setText(v); setWin({ cx: 0, cy: 0, span: CURVES.find((e) => e.value === v)!.span }); }} />
        {genus !== undefined && (
          <>
            <div role="img" aria-label={`Budget of ${budget}: ${spent} spent on singular points, ${genus} left as genus.`} className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs text-muted-foreground">Budget</span>
              {budget === 0 && <span className="text-sm">nothing to spend</span>}
              {Array.from({ length: budget }, (_, i) => (
                <span key={i} className={`flex h-8 w-8 items-center justify-center rounded border-2 text-sm font-bold ${i < spent ? 'border-rose-400 text-rose-500' : 'border-violet-400 bg-violet-500/25 text-violet-700 dark:text-violet-200'}`}>{i < spent ? '×' : '○'}</span>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <DemoStat value={budget} label={`budget (d − 1)(d − 2)/2 for degree ${d}`} />
              <DemoStat value={spent} label="spent on singular points" />
              <DemoStat value={genus} label="left over: the genus" />
            </div>
          </>
        )}
        <Legend>
          <Key colour={INK.singular} dot>singular point (×: one unit spent)</Key>
          <Key colour={INK.curve} dot>unit left over (○)</Key>
        </Legend>
        <DemoCallout>
          {!c ? (
            <p>{message}</p>
          ) : genus === undefined ? (
            report ? (
              <p><strong>Several curves in one.</strong> Over the complex numbers this equation falls apart into {listing([...report.pieces.map((p) => `a curve of genus ${p.genus}`), ...(report.vertical ? [words(report.vertical, 'vertical line')] : [])])}. The budget is for one curve at a time.</p>
            ) : (
              <p>The genus of this curve could not be settled here: its special points are too close together to walk round safely.</p>
            )
          ) : genus === 0 ? (
            <p>
              <strong>{spent ? 'All spent, so it can be parametrised.' : 'Nothing to spend, so it can be parametrised.'}</strong> A curve that cannot be factorised and has genus 0 is traced out by two rational functions of one variable t, if complex coefficients are allowed.{spentWhere(c, spent)}
            </p>
          ) : (
            <p>
              <strong>Genus {genus}: no parametrisation exists.</strong> No pair of rational functions of t, even with complex coefficients, traces this curve.{spentWhere(c, spent)}
            </p>
          )}
          {hasRepeats(state.poly, c) && <p className="mt-2">{REPEATED}</p>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}

/** What each kind of real singular point costs, where the kind settles it. */
const COST = { node: 1, isolated: 1, cusp: 1, tacnode: 2, other: NaN };
function spentWhere(c: CurveTopology, spent: number): string {
  if (!spent) return ' The curve is smooth, even at its complex points and at infinity, so nothing was spent.';
  if (!c.singular.length) return ' All of it was spent at complex points or at infinity, which the picture cannot show.';
  const seen = c.singular.reduce((n, s) => n + COST[s.kind], 0);
  return ` In the picture the curve has ${singularText(c)}.${seen === spent ? '' : ' Units may also have been spent at complex points or at infinity, which the picture cannot show.'}`;
}
