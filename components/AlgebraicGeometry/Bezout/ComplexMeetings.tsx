'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { coefficient, poly, substitute, add, constant, scale, variable, degree } from '@/lib/algebraic-geometry/poly';
import { polyRoots } from '@/lib/complex/polynomial';
import { q, qnum } from '@/lib/algebraic-geometry/rational';
import { capital, DemoCallout, INK, Key, label, Legend, polyline, useSimLoop, useStill, words } from '../shared/kit';
import { inkCurve, mark, Plane, throughLine } from '../shared/Plane';
import { useCurve } from '../shared/curves';

const CURVES = {
  circle: { name: 'Circle', f: 'x^2 + y^2 - 1', span: 1.9 },
  cubic: { name: 'Cubic', f: 'y^2 - x^3 + 3x - 1', span: 2.9 },
  quartic: { name: 'Four ovals', f: '(4x^2 + y^2 - 4)(x^2 + 4y^2 - 4) + 1/2', span: 2.4 },
} as const;
type Id = keyof typeof CURVES;
type Z = { re: number; im: number };

/** The x of every meeting of the curve with y = m x + c. */
function meetings(f: ReturnType<typeof poly>, m: number, c: number): Z[] {
  const [mq, cq] = [q(Math.round(m * 100), 100), q(Math.round(c * 1e5), 1e5)];
  const x = variable(1, 0);
  const p = substitute(f, [x, add(scale(x, mq), constant(1, cq))]);
  const d = degree(p);
  const u = Array.from({ length: d + 1 }, (_, i) => ({ re: qnum(coefficient(p, [i])), im: 0 }));
  return polyRoots(u);
}

const isReal = (z: Z) => Math.abs(z.im) < 1e-6;
/** The meetings for heights from −top to top, closer together where they move fast, which is near a tangent. */
function journey(at: (h: number) => Z[], top: number): Z[][] {
  const out: Z[][] = [];
  const between = (a: number, za: Z[], b: number, zb: Z[], deep: number) => {
    out.push(zb);
    const gap = Math.max(...za.map((z) => (isReal(z) && zb.every(isReal) ? 0 : Math.min(...zb.map((w) => Math.hypot(z.re - w.re, z.im - w.im))))));
    if (!deep || gap < top / 90) return;
    const h = (a + b) / 2;
    const mid = at(h);
    between(a, za, h, mid, deep - 1);
    between(h, mid, b, zb, deep - 1);
  };
  let [h, z] = [-top, at(-top)];
  for (let i = 1; i <= 160; i++) {
    const g = -top + (2 * top * i) / 160;
    const next = at(g);
    between(h, z, g, next, 8);
    [h, z] = [g, next];
  }
  return out;
}

export function ComplexMeetings() {
  const still = useStill();
  const [id, setId] = useState<Id>('circle');
  const [m, setM] = useState(0.3);
  const [c, setC] = useState(0.55);
  const [run, setRun] = useState(false);
  const dir = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const C = CURVES[id];
  const f = useMemo(() => poly(C.f, 'xy'), [C]);
  const { c: curve } = useCurve(f);
  const roots = useMemo(() => meetings(f, m, c), [f, m, c]);
  const top = C.span * 0.95;
  // the whole journey of the meetings as the line slides, as faint dust
  const dust = useMemo(() => journey((h) => meetings(f, m, h), top), [f, m, top]);
  useSimLoop((dt) => {
    const next = c + dir.current * Math.min(dt, 0.05) * 0.45;
    if (Math.abs(next) > top) dir.current = -Math.sign(next);
    setC(Math.max(-top, Math.min(top, next)));
  }, run, box);
  const real = roots.filter(isReal).length;
  const close = roots.some((a, i) => roots.some((b, j) => j > i && Math.hypot(a.re - b.re, a.im - b.im) < 0.12));
  return (
    <DemoFrame>
      <div ref={box} className="grid sm:grid-cols-2">
        <Plane
          window={{ cx: 0, cy: 0, span: C.span }}
          label={`A curve and a line that meet at ${real} real points`}
          className="aspect-square"
          deps={[curve, m, c, roots]}
          draw={(ctx, fr) => {
            inkCurve(ctx, fr, curve, INK.curve);
            throughLine(ctx, fr, [0, c], [1, c + m], INK.other, 2.2);
            for (const z of roots) if (isReal(z)) mark(ctx, fr.x(z.re), fr.y(m * z.re + c), 'disc', INK.found, 7);
          }}
          handles={[{ id: 'c', x: 0, y: c, label: 'Height of the line', colour: INK.other }]}
          onMove={(_, __, y) => { setRun(false); setC(Math.max(-top, Math.min(top, y))); }}
        />
        <Plane
          window={{ cx: 0, cy: 0, span: C.span }}
          label={`The complex x-plane with all ${roots.length} meetings`}
          className="aspect-square border-t border-white/10 sm:border-l sm:border-t-0"
          deps={[roots, dust]}
          draw={(ctx, fr) => {
            polyline(ctx, [[0, fr.y(0)], [fr.width, fr.y(0)]], 'rgba(52, 211, 153, 0.7)', 2);
            label(ctx, 'imaginary part of x', 26, 16, INK.muted);
            label(ctx, 'real part of x →', fr.width - 10, fr.y(0) - 10, INK.muted, 'right');
            ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
            for (const row of dust) for (const z of row) if (!isReal(z)) ctx.fillRect(fr.x(z.re) - 1, fr.y(z.im) - 1, 2, 2);
            for (const z of roots) mark(ctx, fr.x(z.re), fr.y(z.im), isReal(z) ? 'disc' : 'diamond', isReal(z) ? INK.found : INK.complex, 7);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Curve" options={(Object.keys(CURVES) as Id[]).map((v) => ({ value: v, label: CURVES[v].name }))} value={id} onValueChange={(v) => { setId(v); setC(0.55); }} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Height of the line" value={c} min={-top} max={top} step={0.005} displayValue={c.toFixed(2).replace('-', '−')} onValueChange={(v) => { setRun(false); setC(v); }} />
          <LabeledSlider label="Slope of the line" value={m} min={-2} max={2} step={0.05} displayValue={m.toFixed(2).replace('-', '−')} onValueChange={setM} />
        </div>
        <ActionButton primary onClick={() => (still ? setC((v) => (v + top + 0.3 > 2 * top ? -top : v + 0.3)) : setRun((r) => !r))}>{still ? 'Move the line one step' : run ? 'Pause' : 'Slide the line'}</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={real} label="real meetings, on the green line" />
          <DemoStat value={roots.length - real} label="complex meetings, off it" />
        </div>
        <Legend>
          <Key colour={INK.found} dot>real meeting</Key>
          <Key colour={INK.complex} dot>complex meeting (diamond)</Key>
        </Legend>
        <DemoCallout>
          <p>
            {close ? <><strong>About to collide.</strong> Two meetings come together where the line is tangent to the curve, then usually leave at right angles: along the green line on one side, off it on the other.</>
              : <><strong>{capital(words(roots.length, 'meeting'))}, always.</strong> {real === roots.length ? 'At this moment they are all real.' : `The first picture shows ${words(real, 'meeting')}, and the others have not vanished: they are at complex values of x, in mirror-image pairs.`} Slide the line past a tangent to see them change over.</>}
          </p>
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
