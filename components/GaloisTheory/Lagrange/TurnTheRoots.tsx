'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, cx, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { resolvents } from '@/lib/galois/lagrange';
import { allPerms } from '@/lib/galois/symmetric';
import { bead, Callout, clamp, cnum, disc, drawGrid, fade, Grip, gridStep, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, ring, ROOTS, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';

const START: Record<number, Complex[]> = {
  2: [cx(-1, 0.4), cx(1.3, -0.3)], 3: [cx(-1.2, 0.5), cx(0.9, 1.1), cx(0.6, -1.2)], 4: [cx(-1.3, 0.6), cx(0.6, 1.2), cx(1.4, -0.5), cx(-0.4, -1.1)], 5: [cx(-1.3, 0.6), cx(0.2, 1.3), cx(1.4, 0.4), cx(0.8, -1.1), cx(-0.6, -0.9)],
};
const UNIT = ['', '', '−1', 'ω', 'i', 'ζ'];
const same = (a: Complex, b: Complex) => abs(sub(a, b)) < 1e-6 * (1 + abs(a));
export function TurnTheRoots() {
  const [n, setN] = useState(3);
  const [z, setZ] = useState(START[3]);
  const [k, setK] = useState(0);
  const orders = useMemo(() => allPerms(n), [n]);
  const lines = useMemo(() => orders.map((p) => resolvents(p.map((i) => z[i]))[1]), [orders, z]);
  const powers = useMemo(() => lines.map((l) => powInt(l, n)), [lines, n]);
  const kinds = useMemo(() => { const out: Complex[] = []; const of = powers.map((q) => { let i = out.findIndex((o) => same(o, q)); if (i < 0) { out.push(q); i = out.length - 1; } return i; }); return { out, of }; }, [powers]);
  const at = Math.min(k, orders.length - 1);
  const p = orders[at];
  const usual = [0, 1, 2, 6, 24][n - 1];
  const count = kinds.out.length;
  const hue = (i: number, l = 65) => (count <= 2 ? [INK.two, INK.third][i] : `hsl(${(40 + (i * 360) / count) % 360} 80% ${l}%)`);
  const far = 1.25 * Math.max(0.6, ...lines.map(abs));
  const [L, Ln] = [lines[at], powers[at]];
  const move = (i: number, re: number, im: number) => setZ(z.map((c, j) => (j === i ? cx(clamp(re, -1.9, 1.9), clamp(im, -1.9, 1.9)) : c)));
  // Going back: the average and one n-th root for every line.
  const all = resolvents(p.map((i) => z[i]));
  const back = Array.from({ length: n }, (_, j) => scale(all.reduce((s, l, m) => { const a = (-2 * Math.PI * j * m) / n; return cx(s.re + l.re * Math.cos(a) - l.im * Math.sin(a), s.im + l.re * Math.sin(a) + l.im * Math.cos(a)); }, cx(0)), 1 / n));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The roots. Drag them">
          <Stage height={(w) => Math.min(380, w)} label={`Roots at ${z.map((c) => cnum(c)).join(', ')}`} draw={(ctx, w, h) => {
            const v = makeView(w, h, 2.1);
            drawGrid(ctx, v);
            const ringOf = [...p, p[0]].map((i): P2 => [v.X(z[i].re), v.Y(z[i].im)]);
            polyline(ctx, ringOf, fade(INK.exact, 0.4), 1.6, [5, 5]);
            z.forEach((c, i) => bead(ctx, v.X(c.re), v.Y(c.im), i));
            p.forEach((i, j) => label(ctx, `${j + 1}.`, v.X(z[i].re) + 17, v.Y(z[i].im) - 13, INK.dim, 'left', SMALL));
          }} overlay={(w, h) => { const v = makeView(w, h, 2.1); return z.map((c, i) => <Grip key={i} clear x={v.X(c.re)} y={v.Y(c.im)} colour={ROOTS[i]} name={`Root ${'ABCDE'[i]}`} value={cnum(c)} onMove={(x, y) => move(i, v.x(x), v.y(y))} onNudge={(x, y) => move(i, c.re + 0.05 * x, c.im + 0.05 * y)} />); }} />
        </Panel>
        <Panel title={`The weighted sum L, for all ${orders.length} orders of the roots`}>
          <Stage height={(w) => Math.min(380, w)} label={`${lines.length} values of L in ${count} families`} draw={(ctx, w, h) => {
            const v = makeView(w, h, far);
            drawGrid(ctx, v, { step: gridStep(far) });
            kinds.out.forEach((_, f) => {
              const pts = lines.filter((_, i) => kinds.of[i] === f).sort((a, b) => Math.atan2(a.im, a.re) - Math.atan2(b.im, b.re)).map((c): P2 => [v.X(c.re), v.Y(c.im)]);
              if (count <= 6) polyline(ctx, [...pts, pts[0]], fade(count <= 2 ? hue(f) : '#94a3b8', 0.5), 1.5);
              pts.forEach(([x, y]) => (f % 2 && count <= 2 ? ring(ctx, x, y, 6, hue(f), 3) : disc(ctx, x, y, count > 6 ? 3.6 : 6, hue(f))));
            });
            line(ctx, v.X(0), v.Y(0), v.X(L.re), v.Y(L.im), INK.exact, 2);
            ring(ctx, v.X(L.re), v.Y(L.im), 11, INK.exact, 2);
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour={hue(0)}>values of L with the same {n === 2 ? 'square' : n === 3 ? 'cube' : `${n === 4 ? 'fourth' : 'fifth'} power`} share a colour</Key>
        <Key colour={INK.exact}>white ring: L for the chosen order</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Number of roots" value={n} onValueChange={(m) => { setN(m); setZ(START[m]); setK(0); }} options={[2, 3, 4, 5].map((v) => ({ value: v, label: `${v} roots` }))} />
        <LabeledSlider label="Order of the roots" value={at + 1} displayValue={p.map((i) => 'ABCDE'[i]).join(' ')} min={1} max={orders.length} onValueChange={(v) => setK(v - 1)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { const q = [...p.slice(1), p[0]]; setK(orders.findIndex((o) => o.join() === q.join())); }}>Turn: the first goes last</ActionButton>
          <ActionButton onClick={() => { const q = [p[1], p[0], ...p.slice(2)]; setK(orders.findIndex((o) => o.join() === q.join())); }}>Swap the first two</ActionButton>
        </div>
        <Callout>
          <strong>L takes {orders.length === lines.length && new Set(lines.map((l) => cnum(l, 5))).size === orders.length ? orders.length : new Set(lines.map((l) => cnum(l, 5))).size} values, and L<sup>{n}</sup> takes only {count}.</strong> {count < usual ? 'For roots placed as neatly as these, even fewer than usual. ' : ''}{n === 2 ? 'So L² is known from the coefficients, and one square root finds L.' : n === 3 ? 'So L³ solves a quadratic equation, and then one cube root finds L. That is the cubic formula.' : n === 4 ? 'Six is more than four, so this route leads uphill. Pairing the roots works better for degree four.' : 'So L⁵ solves an equation of degree 24, far worse than the equation of degree 5 we began with. Here the method of 1770 breaks down.'}
        </Callout>
        <Rows>
          <Row name="L">{p.map((i, j) => (j ? ` + ${n === 2 ? '(−1)·' : `${UNIT[n]}${j > 1 ? `^{${j}}` : ''}·`}${'ABCDE'[i]}` : 'ABCDE'[i])).join('')} = {cnum(L)}</Row>
          <Row name={`L^{${n}}`}>{cnum(Ln)}</Row>
          <Row name="And back">the first root is the average of all {n} sums L<sub>0</sub>, …, L<sub>{n - 1}</sub>: {cnum(back[0])}</Row>
        </Rows>
        <DemoNote>{n === 2 ? 'With two roots the weights are 1 and −1.' : `The weights are the powers of ${UNIT[n]}, which is ${n === 4 ? 'a quarter' : n === 3 ? 'a third' : 'a fifth'} of a full turn.`} Turning the order multiplies L by such a number, so L<sup>{n}</sup> does not notice.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
