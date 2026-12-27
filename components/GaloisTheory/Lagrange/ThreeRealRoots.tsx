'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { cardano, unit } from '@/lib/galois/lagrange';
import { mul, type Complex } from '@/lib/complex/arithmetic';
import { bead, Callout, chart, clamp, cnum, disc, drawGrid, fade, fmt, glow, Grip, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, ring, ROOTS, Row, Rows, Stage } from '../shared/kit';

export function ThreeRealRoots() {
  const [p, setP] = useState(-3);
  const [q, setQ] = useState(1);
  const w = useMemo(() => cardano(p, q), [p, q]);
  const three = w.under < -1e-12;
  const edge = Math.abs(w.under) <= 1e-12;
  const us = [0, 1, 2].map((k) => mul(w.u, unit(3, k)));
  const vs = [0, 1, 2].map((k) => mul(w.v, unit(3, -k)));
  const size = Math.hypot(w.u.re, w.u.im);
  const far = 1.2 * Math.max(1, ...w.roots.map((z) => Math.abs(z.re)), size * 1.6);
  const angle = (Math.atan2(w.u3.im, w.u3.re) * 180) / Math.PI;
  const set = (z: Complex) => {
    // Turning u turns q; for three real roots u lies on a circle fixed by p.
    if (p >= 0) return;
    const r = Math.sqrt(-p / 3);
    const a = Math.atan2(z.im, z.re);
    setQ(clamp(Math.round(-2 * r ** 3 * Math.cos(3 * a) * 100) / 100, -4, 4));
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The cube roots u, and u + v on the real line">
          <Stage height={(w0) => Math.min(400, w0)} label={`u is ${cnum(w.u)} and v is ${cnum(w.v)}. The roots are ${w.roots.map((z) => cnum(z)).join(', ')}`} draw={(ctx, wide, h) => {
            const v = makeView(wide, h, far);
            drawGrid(ctx, v);
            if (three || edge) ring(ctx, v.X(0), v.Y(0), size * v.unit, fade(INK.two, 0.5), 1.5);
            us.forEach((u, k) => {
              const s = w.roots[k];
              const V = vs[k];
              line(ctx, v.X(0), v.Y(0), v.X(u.re), v.Y(u.im), fade(ROOTS[k], 0.9), 2);
              line(ctx, v.X(u.re), v.Y(u.im), v.X(s.re), v.Y(s.im), fade(ROOTS[k], 0.55), 1.6, [5, 4]);
              disc(ctx, v.X(u.re), v.Y(u.im), 5.5, INK.two);
              ring(ctx, v.X(V.re), v.Y(V.im), 5, INK.third, 2);
              bead(ctx, v.X(s.re), v.Y(s.im), k);
            });
            if (three) label(ctx, 'u', v.X(us[0].re) + 10, v.Y(us[0].im) - 10, INK.two, 'left');
          }} overlay={(wide, h) => { if (!three) return null; const v = makeView(wide, h, far); return <Grip clear x={v.X(us[0].re)} y={v.Y(us[0].im)} colour={INK.two} name="The cube root u" value={cnum(us[0])} onMove={(x, y) => set({ re: v.x(x), im: v.y(y) })} onNudge={(x, y) => setQ(clamp(Math.round((q + 0.05 * (y || x)) * 100) / 100, -4, 4))} />; }} />
        </Panel>
        <Panel title="The graph">
          <Stage height={(w0) => Math.min(400, w0)} label="The graph of the cubic" draw={(ctx, wide, h) => {
            const top = 6;
            const g = chart(ctx, wide, h, { x: [-3.4, 3.4], y: [-top, top], xTicks: [-3, -2, -1, 0, 1, 2, 3], yTicks: [-4, -2, 0, 2, 4], xName: 'x', yName: 'x³ + px + q', left: 30, bottom: 38 });
            g.level(0, INK.axis, []);
            g.curve(Array.from({ length: 171 }, (_, i) => { const x = -3.4 + i / 25; return [x, clamp(x ** 3 + p * x + q, -40, 40)] as const; }), INK.exact, 2.4);
            w.roots.forEach((z, k) => { if (Math.abs(z.im) < 1e-6) { glow(ctx, g.X(z.re), g.Y(0), 4, ROOTS[k]); bead(ctx, g.X(z.re), g.Y(0), k, { r: 8 }); } });
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key dot colour={INK.two}>the three cube roots u</Key>
        <Key colour={INK.third}>rings: their partners v</Key>
        <Key dot colour={ROOTS[0]}>A, B, C: the sums u + v, which are the roots</Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="p" value={p} displayValue={fmt(p)} min={-4} max={2} step={0.05} onValueChange={setP} />
        <LabeledSlider label="q" value={q} displayValue={fmt(q)} min={-4} max={4} step={0.05} onValueChange={setQ} />
        <Callout>
          {three ? <><strong>All three roots are real, and the formula goes through complex numbers to reach them.</strong> Under the square root stands {fmt(w.under, 3)}. The partners u and v are mirror images, so each sum lies on the real line.</>
            : edge ? <><strong>Two roots are equal.</strong> Under the square root stands zero.</> : <><strong>One real root.</strong> Under the square root stands {fmt(w.under, 3)}, so u and v can be taken real, and the real root needs real numbers only.</>}
        </Callout>
        <Rows>
          <Row name="u^{3} and v^{3}">{cnum(w.u3, 3)} and {cnum(w.v3, 3)}{three ? ', mirror images' : ''}</Row>
          {three ? <Row name="An angle in three">u<sup>3</sup> points in the direction {fmt(angle, 1)}°, and u in a third of that, {fmt((Math.atan2(us[0].im, us[0].re) * 180) / Math.PI, 1)}°, or 120° further on</Row> : null}
          <Row name="Roots">{w.roots.map((z, k) => `${'ABC'[k]} = ${cnum(z, 4)}`).join(', ')}</Row>
        </Rows>
        <DemoNote>{three ? 'Drag u round its circle: the three roots are the shadows, twice as long, of three points a third of a turn apart. ' : ''}For x<sup>3</sup> − 15x − 4 Rafael Bombelli followed this path in 1572 and came out at 4.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
