'use client';

import { useCallback, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { deg, plain, showP, type Rat } from '@/lib/galois/exact';
import { findGroup, type Finding } from '@/lib/galois/finder';
import { cycles } from '@/lib/group-theory/perm';
import { bead, Callout, clamp, cnum, Examples, fade, fmt, Grip, INK, Key, label, Legend, line, makeView, drawGrid, gridStep, polyline, ROOTS, Row, Rows, Stage, usePoly, type P2 } from '../shared/kit';
import { rootFromRoot, valueAt } from './orbits';

const PRESETS = ['x^3 - 3x + 1', 'x^3 + x^2 - 2x - 1', 'x^4 - 10x^2 + 1', 'x^4 - 4x^2 + 2', 'x^5 + x^4 - 4x^3 - 3x^2 + 3x + 1', 'x^3 - 4x + 1'];
const check = (p: Rat[]) => {
  if (deg(p) < 2) return 'Use degree 2 to 5.';
  const g = findGroup(p);
  if ('error' in g) return g.error;
  if (g.factors.length > 1 || g.degree < deg(p)) return 'This one splits over the fractions. Use a polynomial that does not.';
  if (g.roots.some((r) => Math.abs(r.im) > 1e-9)) return 'For this picture all solutions have to be real. This equation has complex ones.';
  // A formula that the group allows but that is not found must not be reported as missing.
  const first = g.roots.reduce((b, r, i) => (r.re < g.roots[b].re ? i : b), 0);
  const allowed = (b: number) => g.perms.every((q) => q[first] !== first || q[b] === b);
  return g.roots.some((_, b) => allowed(b) && !rootFromRoot(p, g.roots, g.perms, first, b)) ? 'Those coefficients are too large for the formula to be worked out here.' : null;
};
const N = 'ABCDE';
export function RootsFromRoots() {
  const poly = usePoly(PRESETS[0], 5, useCallback(check, []));
  const [to, setTo] = useState(1);
  const [start, setStart] = useState(0.9);
  const g = useMemo(() => findGroup(poly.p) as Finding, [poly.p]);
  const order = useMemo(() => g.roots.map((_, i) => i).sort((a, b) => g.roots[a].re - g.roots[b].re), [g]);
  const xs = order.map((i) => g.roots[i].re);
  const n = xs.length;
  const target = Math.min(to, n - 1);
  const h = useMemo(() => rootFromRoot(poly.p, g.roots, g.perms, order[0], order[target]), [poly.p, g, order, target]);
  const far = 1.35 * Math.max(1, ...xs.map(Math.abs));
  const f = (x: number) => (h ? valueAt(h, x) : x);
  // Where the formula takes each root, by position on the line.
  const goes = xs.map((x) => { const y = f(x); let b = 0; xs.forEach((r, i) => { if (Math.abs(r - y) < Math.abs(xs[b] - y)) b = i; }); return b; });
  const walk: number[] = [start];
  for (let k = 0; k < 40 && Math.abs(walk[walk.length - 1]) < 4 * far; k++) walk.push(f(walk[walk.length - 1]));
  const near = xs.findIndex((r) => Math.abs(r - start) < 0.012 * far);
  const put = (x: number) => { const v = clamp(x, -far, far); const k = xs.findIndex((r) => Math.abs(r - v) < 0.035 * far); setStart(k >= 0 ? xs[k] : v); };
  const shapeOf = cycles(goes, true).map((c) => c.length);
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(480, w)} label={h ? `The curve y = ${plain(showP(h))} takes the root A to ${N[goes[0]]}` : 'No formula takes A to this root'} draw={(ctx, w, hh) => {
        const v = makeView(w, hh, far);
        drawGrid(ctx, v, { step: gridStep(far), across: 'x', up: 'the formula of x' });
        line(ctx, v.X(-far * 2), v.Y(-far * 2), v.X(far * 2), v.Y(far * 2), INK.axis, 1.5);
        xs.forEach((r, i) => { line(ctx, v.X(r), 0, v.X(r), hh, fade(ROOTS[i], 0.25), 1); });
        if (h) {
          const pts: P2[] = [];
          for (let k = 0; k <= 240; k++) { const x = v.x(0) + (k / 240) * (v.x(w) - v.x(0)); pts.push([v.X(x), clamp(v.Y(f(x)), -300, hh + 300)]); }
          polyline(ctx, pts, INK.one, 2.6);
          for (let k = 0; k + 1 < walk.length; k++) { const [a, b] = [walk[k], walk[k + 1]]; const c = near >= 0 ? INK.good : fade(INK.two, Math.max(0.15, 0.95 - k * 0.022)); line(ctx, v.X(a), v.Y(a), v.X(a), v.Y(b), c, near >= 0 ? 2.5 : 1.6); line(ctx, v.X(a), v.Y(b), v.X(b), v.Y(b), c, near >= 0 ? 2.5 : 1.6); }
          xs.forEach((r) => { ctx.fillStyle = INK.exact; ctx.fillRect(v.X(r) - 3, v.Y(f(r)) - 3, 6, 6); });
        } else label(ctx, `No formula with fractions takes A to ${N[target]}.`, w / 2, 40, INK.bad, 'center');
        xs.forEach((r, i) => bead(ctx, v.X(r), v.Y(r), i, { r: 11 }));
      }} overlay={(w, hh) => { const v = makeView(w, hh, far); return h ? <Grip x={v.X(start)} y={v.Y(start)} colour={INK.two} name="Starting number" value={fmt(start, 3)} clear={near >= 0} onMove={(x) => put(v.x(x))} onNudge={(dx) => { const k = near >= 0 ? clamp(near + dx, 0, n - 1) : -1; if (k >= 0 && dx) setStart(k === near ? clamp(xs[near] + 0.06 * far * dx, -far, far) : xs[k]); else put(start + 0.04 * far * dx); }} /> : null; }} />
      <Legend>
        <Key colour={INK.one}>the formula as a curve</Key>
        <Key colour={INK.good}>steps from root to root</Key>
        <Key colour={INK.two}>steps from any other start</Key>
      </Legend>
      <DemoControls>
        {poly.field('An equation with real solutions only')}
        <Examples items={PRESETS} onPick={(p) => { poly.set(p); setTo(1); setStart(0.9); }} />
        <OptionGroup aria-label="Root to reach from A" value={String(target)} onValueChange={(v) => setTo(Number(v))} options={xs.slice(1).map((_, i) => ({ value: String(i + 1), label: `From A to ${N[i + 1]}` }))} />
        <Callout>
          {h ? <><strong>{N[target]} = {showP(h, 'A')}.</strong> The same formula takes {xs.map((_, i) => `${N[i]} to ${N[goes[i]]}`).join(', ')}{shapeOf.length === 1 ? ': one ring through all of them' : ''}.</>
            : <><strong>{N[target]} is not in ℚ(A).</strong> A symmetry of this equation keeps A in place and moves {N[target]}, and no formula made of fractions and A could survive that.</>}
        </Callout>
        <Rows>
          <Row name="The roots">{xs.map((x, i) => `${N[i]} = ${fmt(x, 5)}`).join(', ')}</Row>
          <Row name="The group">{g.name}, with {g.order} members{g.order === n ? '. As many as there are roots, so each root gives all the others' : ''}</Row>
          {h ? <Row name="You start at" tone={near >= 0 ? 'good' : undefined}>{near >= 0 ? `the root ${N[near]}. The steps go round and come back` : `${fmt(start, 3)}, which is not a root. Drag the yellow point onto a root`}</Row> : null}
        </Rows>
        <DemoNote>Go up to the curve, then across to the slanted line, and repeat. Formulas are found exactly and checked by putting them into the equation. First root: A ≈ {cnum(g.roots[order[0]], 4)}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
