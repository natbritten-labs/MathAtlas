'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { buchberger, byOrder, dimension, isOne, standardMonomials, type BasisResult, type Order, type Step } from '@/lib/algebraic-geometry/groebner';
import { meet } from '@/lib/algebraic-geometry/intersect';
import { compile, degree, isZero, terms, text, type Poly } from '@/lib/algebraic-geometry/poly';
import { DemoCallout, Examples, INK, Key, Legend, PolyInput, usePoly, words } from '../shared/kit';
import { inkCurve, mark, Plane, type Window } from '../shared/Plane';
import { traceOrSay } from '../shared/curves';

const SYSTEMS = [
  { name: 'Two ellipses', value: '2x^2 + x*y + y^2 - 3|x^2 + 2y^2 - 3' },
  { name: 'Circle and parabola', value: 'x^2 + y^2 - 5|y - x^2 + 3' },
  { name: 'Two cubics', value: 'y^2 - x^3 + 2x|x^2 + y^2 - 3' },
  { name: 'A curve in common', value: 'x*(x^2 + y^2 - 1)|y*(x^2 + y^2 - 1)' },
  { name: 'No solution', value: 'x^2 + y^2 - 1|x^2 + y^2 - 4' },
];
const ORDERS = { lex: 'Eliminate x (lex)', grevlex: 'By degree (grevlex)' } as const;

function runAll(gens: Poly[], order: Order): { steps: Step[]; result: BasisResult } {
  const run = buchberger(gens, order, { pairs: 60, terms: 90, digits: 60 });
  const steps: Step[] = [];
  for (;;) {
    const r = run.next();
    if (r.done) return { steps, result: r.value };
    if (r.value.type === 'pair') steps.push(r.value);
  }
}

export function BuchbergerWorkbench() {
  const f = usePoly('2x^2 + x*y + y^2 - 3', 'xy', { maxDegree: 4 });
  const g = usePoly('x^2 + 2y^2 - 3', 'xy', { maxDegree: 4 });
  const [order, setOrder] = useState<keyof typeof ORDERS>('lex');
  const [at, setAt] = useState(99);
  const [win, setWin] = useState<Window>({ cx: 0, cy: 0, span: 2.6 });
  const gens = useMemo(() => [f.poly, g.poly].filter((p) => !isZero(p)), [f.poly, g.poly]);
  const { steps, result } = useMemo(() => (gens.length ? runAll(gens, order) : { steps: [], result: { basis: [], complete: true, pairs: 0, useful: 0 } }), [gens, order]);
  const last = steps.length + 1; // the final tidy-up is a step of its own
  const k = Math.min(at, last);
  const tidy = k === last;
  const found = useMemo(() => steps.slice(0, k).flatMap((s) => (s.type === 'pair' && s.remainder ? [s.remainder] : [])), [steps, k]);
  const list = useMemo(() => (tidy && result.complete ? result.basis : [...gens, ...found]), [tidy, result, gens, found]);
  const now = steps[k - 1];
  const fresh = !tidy && now?.type === 'pair' && now.remainder ? found.length + gens.length - 1 : -1;
  const curves = useMemo(() => list.slice(0, 8).map((p) => (degree(p) > 0 && degree(p) <= 8 && terms(p).every((t) => String(t.c.n).length < 40) ? traceOrSay(p).c : null)), [list]);
  const points = useMemo(() => {
    if (gens.length < 2) return [];
    const r = meet(gens[0], gens[1]);
    return r.shared ? [] : r.meetings.filter((m) => m.kind === 'real').map((m) => [m.x!.re, m.y!.re] as const);
  }, [gens]);
  // compiled here so a wildly wrong curve would show up as a point off it
  const common = useMemo(() => points.filter(([x, y]) => gens.every((p) => Math.abs(compile(p)(x, y)) < 1e-6 * (1 + x ** 4 + y ** 4))), [points, gens]);
  const none = isOne(result.basis);
  const count = result.complete ? standardMonomials(result.basis, order)?.length : undefined;
  const dim = result.complete ? dimension(result.basis, order) : null;
  const inY = tidy && order === 'lex' ? list.find((p) => degree(p) > 0 && terms(p).every((t) => t.e[0] === 0)) : null;
  return (
    <DemoFrame>
      <Plane
        window={win}
        onWindow={setWin}
        label={`The curves of ${list.length} polynomials. All pass through the ${common.length} common points.`}
        deps={[curves, common, fresh]}
        draw={(ctx, fr) => {
          curves.forEach((c, i) => inkCurve(ctx, fr, c, i === fresh ? INK.found : i < gens.length && !tidy ? INK.curve : INK.other, i === fresh ? { width: 3 } : i < gens.length && !tidy ? { width: 2.2, glow: false } : { width: 1.8, glow: false, dash: tidy ? [] : [6, 5] }));
          for (const [x, y] of common) mark(ctx, fr.x(x), fr.y(y), 'disc', '#ffffff', 6);
        }}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <PolyInput state={f} label="First equation" />
          <PolyInput state={g} label="Second equation" />
        </div>
        <Examples label="Try" items={SYSTEMS} onPick={(v) => { const [a, b] = v.split('|'); f.setText(a); g.setText(b); setAt(99); }} />
        <OptionGroup aria-label="Order of terms" options={(Object.keys(ORDERS) as (keyof typeof ORDERS)[]).map((v) => ({ value: v, label: ORDERS[v] }))} value={order} onValueChange={(v) => { setOrder(v); setAt(99); }} />
        <LabeledSlider label="Step" value={k} min={0} max={last} displayValue={tidy ? 'finished and tidied' : `${k} of ${last}`} onValueChange={setAt} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setAt(0)}>Start from the two equations</ActionButton>
          <ActionButton primary disabled={tidy} onClick={() => setAt(k + 1)}>Next step</ActionButton>
        </div>
        <ol aria-label="The list of polynomials" className="max-h-52 space-y-1 overflow-auto rounded-md border p-2 font-mono text-xs">
          {list.slice(0, 30).map((p, i) => (
            <li key={i} className={i === fresh ? 'font-bold text-emerald-600 dark:text-emerald-400' : ''}>
              <MathText>{`${i + 1}.  ${text(p, 'xy', { order: byOrder(order), max: 14 })}`}</MathText>
            </li>
          ))}
        </ol>
        <Legend>
          <Key colour={INK.curve}>the two you started with</Key>
          <Key colour={INK.found}>just found</Key>
          <Key colour={INK.other}>{tidy ? 'the finished basis' : 'found before'}</Key>
          <Key colour="#ffffff" dot>real common solutions</Key>
        </Legend>
        <DemoCallout>
          {!result.complete ? (
            <p><strong>Stopped at the cap.</strong> This system grows too fast to finish here. Every polynomial listed is still a true consequence of the two you typed, but the list is not yet a Gröbner basis.</p>
          ) : tidy ? (
            none ? (
              <p><strong>The basis is just 1.</strong> The two equations imply 1 = 0, so they have no common solution, not even a complex one.</p>
            ) : (
              <p>
                <strong>{count !== undefined ? `Finished: ${count} complex ${count === 1 ? 'solution' : 'solutions'}, repeats counted.` : dim === 1 ? 'Finished: the solutions include a whole curve.' : 'Finished.'}</strong>{' '}
                {inY ? 'One polynomial in the list has no x in it. Its curve is a set of level lines through the solutions, so solving it gives every y. ' : ''}
                {common.length ? `The white points are on ${list.length === 1 ? 'its curve' : list.length === 2 ? 'both curves' : `all ${words(list.length, 'curve')}`}.` : ''}
              </p>
            )
          ) : k === 0 ? (
            <p><strong>Two equations to start.</strong> Combine them so that their leading terms cancel. If the result cannot be reduced to 0 by the list, it is new information.</p>
          ) : now?.type === 'pair' && now.remainder ? (
            <p><strong>Something new.</strong> Cancelling the leading terms of numbers {now.i + 1} and {now.j + 1} and reducing leaves the green polynomial. It is a combination of the others, so its curve has to pass through the white points too.</p>
          ) : now?.type === 'pair' ? (
            <p><strong>Nothing new.</strong> The combination of numbers {now.i + 1} and {now.j + 1} reduces to 0. When every pair does this, the list is a Gröbner basis.</p>
          ) : null}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
