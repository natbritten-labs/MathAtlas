'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs, add, cx, div, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { BRING_RADIUS, solveByBring } from '@/lib/galois/bring';
import { deg, num, type Rat } from '@/lib/galois/exact';
import { squarefree } from '@/lib/galois/finder';
import { arrow, bead, Callout, cnum, disc, drawGrid, Examples, fade, gridStep, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, PlayButtons, polyline, ring, ROOTS, Row, Rows, SMALL, Stage, usePoly, useRunning, useSimLoop, type P2 } from '../shared/kit';

const PRESETS = ['x^5 - x - 1', 'x^5 + 20x + 16', 'x^5 - 5x^3 + x^2 + 4x - 2', '2x^5 + x^4 - 3x^2 + 7', 'x^5 - 4x + 2'];
const solve = (p: readonly Rat[]) => solveByBring(p.map((c) => cx(num(c))));
const check = (p: Rat[]) => {
  if (deg(p) !== 5) return 'Use degree 5.';
  if (deg(squarefree(p)) < 5) return 'This one has a repeated solution, and the method here needs five different ones.';
  const w = solve(p);
  return !w || !(w.residual < 1e-6) ? 'The steps degenerate for this one, or its numbers are too far apart in size. Try another.' : null;
};
/** The five solutions of w⁵ + w + sa = 0 for s from 0 to 1, each followed without a jump. */
export function follow(a: Complex, steps = 200): Complex[][] {
  let w = [cx(0), ...[1, 3, 5, 7].map((k) => cx(Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)))];
  const out = w.map((z) => [z]);
  const fine = Math.max(1, Math.ceil((abs(a) * 60) / steps));
  const total = Math.min(fine, 20) * steps;
  for (let i = 1; i <= total; i++) {
    const b = scale(a, i / total);
    w = w.map((z) => { let v = z; for (let k = 0; k < 20; k++) { const d = add(scale(powInt(v, 4), 5), cx(1)); if (abs(d) < 1e-14) break; const h = div(add(add(powInt(v, 5), v), b), d); v = sub(v, h); if (abs(h) < 1e-14 * (1 + abs(v))) break; } return v; });
    if (i % (total / steps) === 0) w.forEach((z, j) => out[j].push(z));
  }
  return out;
}
export function BringSolver() {
  const poly = usePoly(PRESETS[0], 5, useCallback(check, []));
  const [s, setS] = useState(100);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(100);
  useSimLoop((dt) => { live.current = live.current >= 100 ? 0 : Math.min(100, live.current + 28 * dt); setS(live.current); if (live.current >= 100) setRunning(false); }, running, box);
  const W = useMemo(() => solve(poly.p)!, [poly.p]);
  const paths = useMemo(() => follow(W.a), [W]);
  const at = Math.round(2 * s);
  const w = paths.map((p) => p[Math.min(p.length - 1, at)]);
  // Which solution x belongs to which end of a path.
  const match = w.map((_, j) => { const e = paths[j][paths[j].length - 1]; return W.w.reduce((b, z, i) => (abs(sub(z, e)) < abs(sub(W.w[b], e)) ? i : b), 0); });
  const done = s >= 100;
  const [ra, rb] = [1.2 * Math.max(1.1, ...paths.flat().map(abs)), 1.35 * Math.max(0.5, ...W.roots.map(abs))];
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={<>Five solutions of w<sup>5</sup> + w + a = 0</>}>
            <Stage height={(q) => Math.min(400, q)} label={`At ${Math.round(s)} percent of a the five values are ${w.map((z) => cnum(z)).join(', ')}`} draw={(ctx, cw, h) => {
              const inset = cw < 420 ? 66 : 92;
              const v = makeView(cw, h, cw < 420 ? 1.25 * ra : ra);
              drawGrid(ctx, v, { step: gridStep(ra) });
              paths.forEach((p, j) => { polyline(ctx, p.slice(0, at + 1).map((z): P2 => [v.X(z.re), v.Y(z.im)]), fade(ROOTS[j], 0.75), 2.2); ring(ctx, v.X(p[0].re), v.Y(p[0].im), 5, fade(ROOTS[j], 0.7), 1.5); });
              w.forEach((z, j) => bead(ctx, v.X(z.re), v.Y(z.im), j, { r: 10 }));
              // A small picture of a itself.
              // In the corner that the paths leave emptiest.
              const all = paths.flat().map((z): P2 => [v.X(z.re), v.Y(z.im)]);
              const near = ([x, y]: P2) => Math.min(...all.map(([px, py]) => Math.hypot(px - x - inset / 2, py - y - inset / 2)));
              const [ox, oy] = ([[cw - inset - 8, h - inset - 8], [8, h - inset - 8], [cw - inset - 8, 30], [8, 30]] as P2[]).reduce((a, b) => (near(b) > near(a) + 1 ? b : a));
              ctx.fillStyle = 'rgba(10, 10, 26, 0.88)';
              ctx.fillRect(ox, oy, inset, inset);
              ctx.strokeStyle = INK.axis;
              ctx.strokeRect(ox, oy, inset, inset);
              const [mx, my] = [ox + inset / 2, oy + inset / 2 + 5];
              const k = (inset / 2 - 14) / Math.max(abs(W.a), BRING_RADIUS);
              ring(ctx, mx, my, BRING_RADIUS * k, fade(INK.good, 0.8), 1.4);
              line(ctx, mx, my, mx + W.a.re * k, my - W.a.im * k, fade(INK.out, 0.4), 1.4);
              if (s > 1) arrow(ctx, mx, my, mx + (W.a.re * k * s) / 100, my - (W.a.im * k * s) / 100, INK.out, 2.4, 6);
              disc(ctx, mx, my, 2.5, INK.exact);
              label(ctx, 'a', ox + 7, oy + 10, INK.out, 'left', SMALL);
            }} />
          </Panel>
          <Panel title="Back to your equation">
            <Stage height={(q) => Math.min(400, q)} label={`Its solutions ${W.roots.map((z) => cnum(z, 4)).join(', ')}`} draw={(ctx, cw, h) => {
              const v = makeView(cw, h, rb);
              drawGrid(ctx, v, { step: gridStep(rb) });
              match.forEach((i, j) => { const z = W.roots[i]; if (done) bead(ctx, v.X(z.re), v.Y(z.im), j, { r: 11 }); else ring(ctx, v.X(z.re), v.Y(z.im), 11, fade('#94a3b8', 0.5), 1.5); });
              if (!done) label(ctx, 'Let a arrive first.', cw / 2, 18, INK.dim, 'center');
            }} />
          </Panel>
        </Pair>
      </div>
      <Legend>
        <Key dot colour={ROOTS[0]}>the new function BR(a), which starts at 0</Key>
        <Key colour={INK.out}>small picture: a on its way from 0</Key>
        <Key colour={INK.good}>inside this circle a power series is enough</Key>
      </Legend>
      <DemoControls>
        {poly.field('Any equation of degree five')}
        <Examples items={PRESETS} onPick={poly.set} />
        <LabeledSlider label="Carry a out from 0" value={Math.round(s)} displayValue={`${Math.round(s)}%`} min={0} max={100} onValueChange={(v) => { setRunning(false); live.current = v; setS(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Callout><strong>{done ? `Solved: ${match.map((i) => cnum(W.roots[i], 5)).join(', ')}.` : 'On the way.'}</strong> Square roots and a cube root turn your equation into w<sup>5</sup> + w + a = 0 with a = {cnum(W.a, 4)}. After that, one new function does the rest.</Callout>
        <Rows>
          <Row name="1. New unknown">y = a polynomial of degree 4 in x, chosen so that y<sup>4</sup>, y<sup>3</sup> and y<sup>2</sup> drop out. This takes square roots and one cubic</Row>
          <Row name="2. What is left">y<sup>5</sup> + ({short(W.A)})y + ({short(W.B)}) = 0</Row>
          <Row name="3. Scale">y = {cnum(W.stretch, 4)} · w, with a fourth root</Row>
          <Row name="4. Solve and go back">each w gives one y, and each y gives one x by dividing polynomials</Row>
          <Row name="Check" tone="good">multiplied out, the five solutions give your coefficients back to about {W.residual < 1e-15 ? '15' : Math.max(1, Math.floor(-Math.log10(W.residual)))} digits</Row>
        </Rows>
        <DemoNote>Erland Bring found the shape with only two terms in 1786, and George Jerrard found it again in the 1830s. The names are kept in BR, the Bring radical. A machine works out every step here, as the numbers in between are long.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
const short = (z: Complex) => (abs(z) < 1e-3 ? `${(z.re).toExponential(2)}${Math.abs(z.im) > 1e-12 ? ` ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toExponential(2)}i` : ''}`.replace(/-/g, '−') : cnum(z, 4));
