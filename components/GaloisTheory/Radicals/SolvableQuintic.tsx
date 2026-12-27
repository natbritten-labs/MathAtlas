'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs, add, cx, mul, polar, scale, type Complex } from '@/lib/complex/arithmetic';
import { deg, type Rat } from '@/lib/galois/exact';
import { findGroup, type Finding } from '@/lib/galois/finder';
import { bigText, quinticRadicals } from '@/lib/galois/lagrange';
import { arrow, bead, Callout, cnum, drawGrid, Examples, fade, gridStep, INK, Key, label, LabeledSlider, Legend, makeView, plainText, PlayButtons, polyline, ring, Row, Rows, SMALL, Stage, usePoly, useRunning, useSimLoop, type P2 } from '../shared/kit';

const PRESETS = ['x^5 - 5x + 12', 'x^5 + 15x + 12', 'x^5 + x^4 - 4x^3 - 3x^2 + 3x + 1', 'x^5 + 20x + 32', 'x^5 - 5x^3 + 5x - 3', 'x^5 - 2'];
const check = (p: Rat[]) => {
  if (deg(p) !== 5) return 'Use degree 5.';
  const g = findGroup(p);
  if ('error' in g) return g.error;
  if (g.factors.length > 1 || g.degree < 5) return 'This one splits over the fractions into equations of lower degree. Try one that does not.';
  if (g.order > 20) return `The group of this equation is ${plainText(g.name)}, with ${g.order} members. No formula with roots gives its solutions.`;
  return quinticRadicals(p, g) ? null : 'Those coefficients are too large to be worked out here.';
};
/** The frequencies 1, 2, 3, 4 taken as 1, 2, −2, −1: the same at whole steps, and smoother in between. */
const SPIN = [1, 2, -2, -1];
const COL = [INK.one, INK.two, INK.good, INK.out];
export function SolvableQuintic() {
  const poly = usePoly(PRESETS[0], 5, useCallback(check, []));
  const [step, setStep] = useState(0);
  const [running, setRunning] = useRunning(true);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setStep((s) => (s + 0.55 * dt) % 5), running, box);
  const g = useMemo(() => findGroup(poly.p) as Finding, [poly.p]);
  const q = useMemo(() => quinticRadicals(poly.p, g)!, [poly.p, g]);
  const k = 1 / (5 * Number(q.scale));
  const centre = cx(Number(q.sum) * k);
  const arms = (s: number): Complex[] => q.fifth.map((l, i) => scale(mul(l, polar(1, (-2 * Math.PI * SPIN[i] * s) / 5)), k));
  const reach = 1.12 * Math.max(0.5, abs(centre) + q.fifth.reduce((s, l) => s + abs(l) * k, 0));
  const near = Math.round(step) % 5;
  const home = Math.abs(step - Math.round(step)) < 0.02;
  const curve = useMemo(() => Array.from({ length: 301 }, (_, i) => arms((i / 300) * 5).reduce(add, centre)), [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const gname = g.name;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage height={(w) => Math.min(500, w)} label={`Four turning arms trace a curve through the five roots ${q.roots.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, h) => {
          const v = makeView(w, h, reach);
          drawGrid(ctx, v, { step: gridStep(reach) });
          polyline(ctx, curve.map((z): P2 => [v.X(z.re), v.Y(z.im)]), fade(INK.exact, 0.45), 2);
          let at = centre;
          arms(step).forEach((a, i) => { ring(ctx, v.X(at.re), v.Y(at.im), abs(a) * v.unit, fade(COL[i], 0.35), 1.2); const to = add(at, a); arrow(ctx, v.X(at.re), v.Y(at.im), v.X(to.re), v.Y(to.im), COL[i], 3, 9); at = to; });
          q.roots.forEach((r, i) => bead(ctx, v.X(r.re), v.Y(r.im), i, { r: 11 }));
          ring(ctx, v.X(at.re), v.Y(at.im), home ? 16 : 7, INK.exact, 2.5);
          label(ctx, home ? `at the root ${'ABCDE'[near]}` : 'on the way', 10, h - 14, INK.exact, 'left', SMALL);
        }} />
      </div>
      <Legend>
        {COL.map((c, i) => <Key key={c} colour={c}>arm {i + 1}, a fifth root{i === 0 ? '. One turn has five stops' : ''}</Key>)}
        <Key colour={INK.exact}>path of the end point</Key>
      </Legend>
      <DemoControls>
        {poly.field('A quintic that roots can solve')}
        <Examples items={PRESETS} onPick={(v) => { poly.set(v); setStep(0); }} />
        <LabeledSlider label="Turn the arms" value={Math.round(step * 20) / 20 >= 5 ? 0 : Math.round(step * 20) / 20} displayValue={step.toFixed(2)} min={0} max={5} step={0.05} onValueChange={(v) => { setRunning(false); setStep(v % 5); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout><strong>x = ({bigText(q.sum)} + ⁵√u<sub>1</sub> + ⁵√u<sub>2</sub> + ⁵√u<sub>3</sub> + ⁵√u<sub>4</sub>)/{bigText(q.scale * BigInt(5))}.</strong> The four numbers under the root signs solve an equation of degree four with whole coefficients. So the formula for degree four finishes the job.</Callout>
        <Rows>
          <Row name="Group">{gname}, with {g.order} members</Row>
          <Row name="The quartic for u">{showQuartic(q.quartic)} = 0</Row>
          {q.under.map((u, i) => <Row key={i} name={`u_{${i + 1}}`}>{cnum(u, Math.abs(u.re) > 1e5 ? 0 : 2)}, with the fifth root {cnum(q.fifth[i], 4)}</Row>)}
          <Row name="Roots">{q.roots.map((r, i) => `${'ABCDE'[i]} = ${cnum(r, 4)}`).join(', ')}</Row>
        </Rows>
        <DemoNote>Each number has five fifth roots. They cannot be chosen freely: turning the first arm by one fifth turns the others along, as the slider shows. Type x<sup>5</sup> − x − 1 to see an equation for which there is no such picture.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
function showQuartic(c: readonly bigint[]): string {
  let out = 'u^{4}';
  [3, 2, 1, 0].forEach((k) => { const v = c[k]; if (v === BigInt(0)) return; const minus = v < BigInt(0); out += ` ${minus ? '−' : '+'} ${bigText(minus ? -v : v)}${k ? `u${k > 1 ? `^{${k}}` : ''}` : ''}`; });
  return out;
}
