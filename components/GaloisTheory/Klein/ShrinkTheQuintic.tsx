'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs, add, cx, mul, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { fromRoots } from '@/lib/complex/polynomial';
import { solveByBring } from '@/lib/galois/bring';
import { bead, Callout, clamp, cnum, drawGrid, fade, gridStep, Grip, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, PlayButtons, polyline, ROOTS, Row, Rows, Stage, useRunning, useSimLoop, type P2 } from '../shared/kit';

const START = [cx(1.4, 0.3), cx(0.2, 1.3), cx(-1.3, 0.6), cx(-0.7, -1.1), cx(0.9, -1)];
const OTHER = [cx(-1.7), cx(-0.8), cx(0.1), cx(0.9), cx(1.6)];
const at = (t: readonly Complex[], u: Complex) => t.reduceRight<Complex>((s, c) => add(mul(s, u), c), cx(0));
export function ShrinkTheQuintic() {
  const [z, setZ] = useState(START);
  const [u, setU] = useState(100);
  const [running, setRunning] = useRunning(false);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(100);
  useSimLoop((dt) => { live.current = live.current >= 100 ? 0 : Math.min(100, live.current + 25 * dt); setU(live.current); if (live.current >= 100) setRunning(false); }, running, box);
  const W = useMemo(() => solveByBring(fromRoots(z)), [z]);
  const s = u / 100;
  // From y = x, by way of ever more of the higher powers, to the y that leaves two terms.
  const values = (k: number) => z.map((r) => { const v = scale(sub(r, W!.middle), 1 / W!.size); return add(scale(v, 1 - k), scale(at(W!.t, v), k)); });
  const y = W ? values(s) : z;
  const c = fromRoots(y);
  const big = Math.max(1e-9, ...y.map(abs));
  const trail = useMemo(() => (W ? Array.from({ length: 61 }, (_, i) => values(i / 60)) : []), [W]); // eslint-disable-line react-hooks/exhaustive-deps
  const far = 1.25 * Math.max(0.2, ...trail.flat().map(abs));
  // Sizes that do not change when all y are stretched together.
  const bars = [4, 3, 2, 1, 0].map((k) => abs(c[k]) / big ** (5 - k));
  const move = (i: number, re: number, im: number) => {
    const w = cx(clamp(re, -1.9, 1.9), clamp(im, -1.9, 1.9));
    // Two solutions in one place are left out.
    if (z.some((r, j) => j !== i && abs(sub(r, w)) < 0.12)) return;
    setZ(z.map((r, j) => (j === i ? w : r)));
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Five solutions x. Drag them">
            <Stage height={(w) => Math.min(370, w)} label={`Five solutions at ${z.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, h) => { const v = makeView(w, h, 2.1); drawGrid(ctx, v); z.forEach((r, i) => bead(ctx, v.X(r.re), v.Y(r.im), i, { r: 11 })); }}
              overlay={(w, h) => { const v = makeView(w, h, 2.1); return z.map((r, i) => <Grip key={i} clear x={v.X(r.re)} y={v.Y(r.im)} colour={ROOTS[i]} name={`Solution ${'ABCDE'[i]}`} value={cnum(r)} onMove={(x, q) => move(i, v.x(x), v.y(q))} onNudge={(x, q) => move(i, r.re + 0.05 * x, r.im + 0.05 * q)} />); }} />
          </Panel>
          <Panel title="The same five, seen through y">
            <Stage height={(w) => Math.min(370, w)} label={`Five values of y at ${y.map((r) => cnum(r)).join(', ')}`} draw={(ctx, w, h) => {
              const v = makeView(w, h, far);
              drawGrid(ctx, v, { step: gridStep(far) });
              z.forEach((_, i) => polyline(ctx, trail.map((t): P2 => [v.X(t[i].re), v.Y(t[i].im)]), fade(ROOTS[i], 0.4), 1.6));
              y.forEach((r, i) => bead(ctx, v.X(r.re), v.Y(r.im), i, { r: 11 }));
            }} />
          </Panel>
        </Pair>
        <Stage height={(w) => (w < 500 ? 190 : 210)} label={`Sizes of the coefficients: ${bars.map((b) => b.toFixed(3)).join(', ')}`} draw={(ctx, w, h) => {
          const [left, right, top, base] = [14, w - 14, 34, h - 30];
          const step = (right - left) / 5;
          const most = Math.max(1, ...bars);
          label(ctx, 'size of each coefficient of the equation for y', left, 14, INK.dim, 'left');
          line(ctx, left, base, right, base, INK.axis);
          bars.forEach((b, i) => {
            const x = left + step * i;
            const zero = b < 1e-7;
            const H = zero ? 0 : Math.max(2, (b / most) * (base - top));
            ctx.fillStyle = fade(i < 3 ? INK.bad : INK.good, 0.85);
            ctx.fillRect(x + step * 0.2, base - H, step * 0.6, H);
            label(ctx, ['y⁴', 'y³', 'y²', 'y', '1'][i], x + step / 2, base + 14, i < 3 ? INK.bad : INK.good, 'center');
            label(ctx, zero ? 'gone' : b.toFixed(b < 0.1 ? 3 : 2), x + step / 2, base - H - 11, INK.exact, 'center');
          });
        }} />
      </div>
      <Legend>
        <Key dot colour={INK.bad}>terms that should go</Key>
        <Key dot colour={INK.good}>terms that may stay</Key>
        <Key colour={ROOTS[0]}>path of each value from x to the final y</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Change x into y" value={Math.round(u)} displayValue={`${Math.round(u)}%`} min={0} max={100} onValueChange={(v) => { setRunning(false); live.current = v; setU(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <div className="flex flex-wrap gap-2"><ActionButton onClick={() => setZ(START)}>Anywhere</ActionButton><ActionButton onClick={() => setZ(OTHER)}>On the real line</ActionButton></div>
        <Callout>
          {!W ? <><strong>For these five places the steps degenerate.</strong> Move one solution a little.</>
            : u >= 100 ? <><strong>Three of the five coefficients are gone.</strong> y solves y<sup>5</sup> + Ay + B = 0, and dividing polynomials takes you from y back to x.</>
              : <><strong>On the way.</strong> Only at the end do all three red terms vanish together.</>}
        </Callout>
        <Rows>
          {W ? <Row name="y at the end">{W.t.map((q, i) => `(${cnum(q, 3)})${i ? `v${i > 1 ? `^{${i}}` : ''}` : ''}`).join(' + ')}</Row> : null}
          {W ? <Row name="where v is">(x − ({cnum(W.middle, 3)}))/{W.size}, which only keeps the numbers handy</Row> : null}
          <Row name="First red term">the sum of the y. Taking off the average removes it</Row>
          <Row name="Second red term">then the sum of the squares. A square root does it</Row>
          <Row name="Third red term">then the sum of the cubes, kept together with the others. More square roots and one cubic do it</Row>
        </Rows>
        <DemoNote>A substitution of this kind is named after Tschirnhaus, who hoped in 1683 to remove all the terms in the middle. For degree five the fourth one resists: that would need a formula with roots, and there is none.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
