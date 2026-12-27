'use client';

import { useCallback, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs, cx, sub, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { readElt } from '@/lib/galois/elements';
import { deg, monic, negR, num, showP, type Rat } from '@/lib/galois/exact';
import { factorQ } from '@/lib/galois/finder';
import { Tower, type Elt } from '@/lib/galois/tower';
import { bead, Callout, cnum, drawGrid, Examples, fade, gridStep, INK, Key, Legend, line, makeView, Pair, Panel, pretty, Row, Rows, Stage, tags, TextField, usePoly } from '../shared/kit';

const PRESETS = ['x^3 - 2', 'x^4 - 10x^2 + 1', 'x^5 - x - 1', 'x^3 - 3x + 1', 'x^2 + 1'];
const TESTS = ['r^2', 'r^3 - 2', '1/r', 'r^2 + r', 'r^3 - 9r', 'r^4 - 10r^2 + 1'];
const check = (p: Rat[]) => (deg(p) < 2 ? 'Use degree 2 to 5.' : p.some((c) => Math.abs(num(c)) > 1e6) ? 'Those coefficients are too large to be worked out here.' : factorQ(p).length > 1 ? 'This one splits over the fractions, so its roots do not all belong together. Try one that does not split.' : null);
/** The fractions with one root r of p adjoined, whichever root that is. */
export function adjoin(p: readonly Rat[], at: Complex): Tower {
  const q = monic(p);
  return new Tower([{ name: 'r', degree: deg(q), relation: q.slice(0, -1).map((c) => [negR(c)]), value: at }]);
}
export function ShadowsOfANumber() {
  const poly = usePoly(PRESETS[1], 5, useCallback(check, []));
  const [text, setText] = useState('r^3 - 9r');
  const [good, setGood] = useState('r^3 - 9r');
  const roots = useMemo(() => polyRoots(monic(poly.p).map((c) => cx(num(c)))).sort((a, b) => b.re - a.re || b.im - a.im), [poly.p]);
  const t = useMemo(() => adjoin(poly.p, roots[0]), [poly.p, roots]);
  const letters = useMemo(() => ({ r: t.gen(0) }), [t]);
  const read = readElt(text, t, letters);
  const h = useMemo((): Elt => { const r = readElt(good, t, letters); return 'e' in r ? r.e : t.gen(0); }, [good, t, letters]);
  const change = (v: string) => { setText(v); if ('e' in readElt(v, t, letters)) setGood(v); };
  const minimal = useMemo(() => t.minimal(h), [t, h]);
  const values = roots.map((r) => t.value(h, [r]));
  const n = roots.length;
  const d = deg(minimal);
  // Which roots give the same value: exact in size, as all values are taken equally often.
  const size = Math.max(1e-9, ...values.map(abs));
  const groups: number[][] = [];
  values.forEach((v, i) => { const g = groups.find((q) => q.length < n / d && abs(sub(values[q[0]], v)) < 1e-6 * size); if (g) g.push(i); else groups.push([i]); });
  const [ra, rb] = [1.35 * Math.max(0.6, ...roots.map(abs)), 1.35 * Math.max(0.6, ...values.map(abs))];
  const names = 'ABCDE';
  return (
    <DemoFrame>
      <Pair>
        <Panel title="All solutions. Each of them could be r">
          <Stage height={(w) => Math.min(390, w)} label={`Roots ${roots.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, hh) => {
            const v = makeView(w, hh, ra);
            drawGrid(ctx, v, { step: gridStep(ra) });
            roots.forEach((r, i) => bead(ctx, v.X(r.re), v.Y(r.im), i, { r: 11 }));
          }} />
        </Panel>
        <Panel title="Your expression, worked out for each of them">
          <Stage height={(w) => Math.min(390, w)} label={`Values ${values.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, hh) => {
            const v = makeView(w, hh, rb);
            drawGrid(ctx, v, { step: gridStep(rb) });
            const tag = tags(ctx, w);
            groups.forEach((g) => {
              const z = values[g[0]];
              g.forEach((i, k) => { const s = (k - (g.length - 1) / 2) * 15; bead(ctx, v.X(z.re) + s, v.Y(z.im), i, { r: 10 }); });
              if (g.length > 1) tag(g.map((i) => names[i]).join(' = '), v.X(z.re), v.Y(z.im) + 22, INK.exact, 'center');
            });
            if (d === n) values.forEach((z) => line(ctx, v.X(z.re), v.Y(z.im), v.X(0), v.Y(0), fade(INK.exact, 0.12), 1));
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour="#22d3ee">same letter, same choice of r</Key>
        <Key colour={INK.exact}>beads side by side: equal values</Key>
      </Legend>
      <DemoControls>
        {poly.field('An equation that does not split')}
        <Examples items={PRESETS} onPick={poly.set} />
        <TextField label="An expression in r with whole numbers and fractions" value={text} onChange={change} problem={'error' in read ? read.error : null} mono max={60} />
        <Examples items={TESTS} onPick={change} />
        <Callout>
          {d === 1 ? <><strong>{pretty(good)} is the fraction {t.show(h)}, whichever solution r is.</strong> An equation with fractions that holds for one solution holds for all {n}.</>
            : d === n ? <><strong>{n} solutions, {n} different values.</strong> They are the {n} solutions of one new equation that does not split. No test with fractions can say which of them you hold.</>
              : <><strong>{n} solutions, but only {d} values, each taken {n / d} times.</strong> The value lives in a smaller field, of degree {d}.</>}
        </Callout>
        <Rows>
          <Row name="In lowest terms">{t.show(h)}</Row>
          <Row name="Equation of the values">{showP(minimal)} = 0</Row>
          {groups.slice(0, 5).map((g) => <Row key={g.join()} name={`r = ${g.map((i) => names[i]).join(', ')}`}>{cnum(values[g[0]], 5)}</Row>)}
        </Rows>
        <DemoNote>Try to find an expression that is 0 for one solution and not for another. It cannot be done, and the page says why.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
