'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { abs, add, cx, mul, scale, type Complex } from '@/lib/complex/arithmetic';
import { polyRoots } from '@/lib/complex/polynomial';
import { discriminant, poly, showP, showR, sqrtR } from '@/lib/galois/exact';
import { factorQ } from '@/lib/galois/finder';
import { bead, Callout, clamp, cnum, drawGrid, Examples, fade, fillArea, INK, Key, LabeledSlider, Legend, makeView, ROOTS, Row, Rows, Stage } from '../shared/kit';

const PICKS: [number, number][] = [[0, -2], [-3, 1], [-1, -1], [-21, 28], [1, 1], [-7, 7]];
const text = ([p, q]: [number, number]) => showP(poly(q, p, 0, 1)).replace(/\^\{(\d)\}/g, '^$1');
const SHOW = ['A', 'B', 'C', 'all'] as const;
const NAME = 'ABC';
const REACH = 3.4;
export function ThreeCopies() {
  const [[p, q], set] = useState<[number, number]>([0, -2]);
  const [show, setShow] = useState<(typeof SHOW)[number]>('all');
  const [c, setC] = useState([1, 1, 0]);
  const f = useMemo(() => poly(q, p, 0, 1), [p, q]);
  const whole = useMemo(() => factorQ(f).length === 1, [f]);
  const D = useMemo(() => discriminant(f), [f]);
  const normal = whole && sqrtR(D) !== null;
  const roots = useMemo(() => polyRoots([cx(q), cx(p), cx(0), cx(1)]).map((r) => (Math.abs(r.im) < 1e-9 ? cx(r.re) : r)).sort((a, b) => Number(a.im !== 0) - Number(b.im !== 0) || b.re - a.re || b.im - a.im), [p, q]);
  const of = (r: Complex, k: readonly number[]) => add(add(cx(k[0]), scale(r, k[1])), scale(mul(r, r), k[2]));
  const clouds = useMemo(() => roots.map((r) => {
    const out: Complex[] = [];
    for (let k = -14; k <= 14; k++) for (let l = -9; l <= 9; l++) for (let m = -5; m <= 5; m++) { const z = of(r, [k, l, m]); if (Math.abs(z.re) < 2.1 * REACH && Math.abs(z.im) < REACH) out.push(z); }
    return out;
  }), [roots]);
  const values = roots.map((r) => of(r, c));
  const realCount = roots.filter((r) => r.im === 0).length;
  const expr = c.map((v, i) => (v ? `${v < 0 ? '−' : '+'}${Math.abs(v) === 1 && i ? '' : Math.abs(v)}${i ? (i > 1 ? 'r^{2}' : 'r') : ''}` : '')).join(' ').trim().replace(/^\+/, '').replace(/ ([+−])/g, ' $1 ') || '0';
  return (
    <DemoFrame>
      <Stage height={(w) => Math.min(480, w)} label={`Small numbers of the fields of the three roots ${roots.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, h) => {
        const v = makeView(w, h, REACH);
        drawGrid(ctx, v);
        clouds.forEach((cl, i) => {
          if (show !== 'all' && show !== NAME[i]) return;
          ctx.fillStyle = fade(ROOTS[i], show === 'all' ? 0.4 : 0.75);
          // Real fields lie on one line; they are drawn a little apart so that all of them can be seen.
          const up = roots[i].im === 0 && realCount > 1 ? (i - 1) * 7 : 0;
          for (const z of cl) ctx.fillRect(v.X(z.re) - 1.3, v.Y(z.im) - 1.3 + up, 2.6, roots[i].im === 0 ? 5 : 2.6);
        });
        const at = values.map((z): [number, number] => [v.X(z.re), v.Y(z.im)]);
        if (values.every((z) => abs(z) < 40)) fillArea(ctx, at, fade(INK.exact, 0.08), INK.exact, 1.5);
        at.forEach(([x, y], i) => { if (x > -20 && x < w + 20 && y > -20 && y < h + 20) bead(ctx, x, y, i, { r: 11 }); });
      }} />
      <Legend>
        {roots.map((r, i) => <Key key={i} dot colour={ROOTS[i]}>ℚ({NAME[i]}), {NAME[i]} ≈ {cnum(r, 3)}</Key>)}
        <Key colour={INK.exact}>one expression, three values</Key>
      </Legend>
      <DemoControls>
        <Examples items={PICKS.map(text)} onPick={(s) => set(PICKS.find((x) => text(x) === s)!)} />
        <OptionGroup aria-label="Field to show" value={show} onValueChange={setShow} options={SHOW.map((v) => ({ value: v, label: v === 'all' ? 'All three' : `ℚ(${v})` }))} />
        <LabeledSlider label="p, times x" value={p} min={-30} max={10} onValueChange={(v) => set([v, q])} />
        <LabeledSlider label="q" value={q} min={-30} max={30} onValueChange={(v) => set([p, v])} />
        {['Your number: whole part', 'times r', 'times r^{2}'].map((l, i) => <LabeledSlider key={l} label={l.replace('^{2}', '²')} value={c[i]} min={-3} max={3} onValueChange={(v) => setC(c.map((o, j) => (j === i ? clamp(v, -3, 3) : o)))} />)}
        <Callout>
          {!whole ? <><strong>{showP(f)} splits over the fractions.</strong> So at least one root is a fraction, and its field is just ℚ. Change p or q.</>
            : normal ? <><strong>The three fields are one and the same.</strong> Each root can be written with any other, so ℚ(A) = ℚ(B) = ℚ(C), of degree 3.</>
              : <><strong>Three different fields, all built alike.</strong> No root lies in the field of another. To have all three you need degree 6.</>}
        </Callout>
        <Rows>
          <Row name="Discriminant">−4p<sup>3</sup> − 27q<sup>2</sup> = {showR(D)}, {sqrtR(D) ? `the square of ${showR(sqrtR(D)!)}` : 'not a square'}</Row>
          <Row name={`${expr} for each root`}>{values.map((z) => cnum(z, 3)).join(', ')}</Row>
        </Rows>
        <DemoNote>{realCount === 3 ? 'All three fields lie on the real line. Their dots are drawn on three levels here so that you can compare them. ' : ''}You see only small whole combinations of 1, r and r<sup>2</sup>. A complex field of degree 3 comes near every point of the plane, and a real one near every point of the line.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
