'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { foldPlan, miss, realRoots, reflect } from '@/lib/galois/origami';
import { Callout, clamp, cross, disc, fade, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, ring, Row, Rows, SMALL, Stage, type P2 } from '../shared/kit';

interface Aim { label: string; c: [number, number, number]; eq: string; n: number; say: string }
const AIMS: Record<string, Aim> = {
  seven: { label: '7-gon', c: [1, -2, -1], eq: 'm^{3} + m^{2} − 2m − 1 = 0', n: 7, say: 'heptagon' },
  nine: { label: '9-gon', c: [0, -3, 1], eq: 'm^{3} − 3m + 1 = 0', n: 9, say: 'nonagon' },
  cube: { label: 'doubled cube', c: [0, 0, -2], eq: 'm^{3} − 2 = 0', n: 0, say: 'cube' },
};
export function FoldTheHeptagon() {
  const [id, setId] = useState('seven');
  const A = AIMS[id];
  const plan = useMemo(() => foldPlan(...A.c), [A]);
  const roots = useMemo(() => realRoots(...A.c).sort((a, b) => b - a), [A]);
  const [m, setM] = useState(0.75);
  const hit = roots.findIndex((r) => Math.abs(r - m) < 1e-9);
  const put = (v: number, snap = 0.018) => { const x = clamp(v, -2.4, 2.4); const r = roots.find((s) => Math.abs(s - x) < snap); setM(r ?? x); };
  const [P1, Q1] = [reflect(plan.P, m), reflect(plan.Q, m)];
  const off = miss(plan, m);
  const reach = id === 'cube' ? 3.4 : 5;
  const view = (w: number, h: number) => makeView(w, h, reach, 0, id === 'cube' ? 0.6 : -0.4);
  const k = A.n ? Math.round((Math.acos(clamp(m / 2, -1, 1)) * A.n) / (2 * Math.PI)) : 0;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="One fold: put P on the first line and Q on the second">
          <Stage height={(w) => Math.min(420, w)} label={`A crease with slope ${fmt(m, 4)}. Q lands ${fmt(off, 4)} from its line`} draw={(ctx, w, h) => {
            const v = view(w, h);
            const at = ([x, y]: readonly number[]): P2 => [v.X(x), v.Y(y)];
            line(ctx, 0, v.Y(-1), w, v.Y(-1), INK.one, 2.5);
            line(ctx, v.X(plan.d), 0, v.X(plan.d), h, INK.good, 2.5);
            const crease = (x: number) => m * x - m * m;
            const far = 40;
            // The half of the paper below the crease is the part that is lifted and turned over.
            ctx.save();
            ctx.fillStyle = 'rgba(248, 250, 252, 0.07)';
            ctx.beginPath();
            ctx.moveTo(...at([-far, crease(-far)])); ctx.lineTo(...at([far, crease(far)])); ctx.lineTo(...at([far, far * 3])); ctx.lineTo(...at([-far, far * 3])); ctx.fill();
            ctx.restore();
            line(ctx, ...at([-far, crease(-far)]), ...at([far, crease(far)]), INK.exact, 2.5, [9, 5]);
            for (const [a, b, c] of [[plan.P, P1, INK.one], [plan.Q, Q1, INK.good]] as const) { line(ctx, ...at(a), ...at(b), fade(c, 0.7), 1.5, [3, 4]); disc(ctx, ...at(a), 6, c); ring(ctx, ...at(b), 7, c, 2.5); }
            if (hit < 0) cross(ctx, ...at(Q1), INK.bad, 5, 2);
            label(ctx, 'P', at(plan.P)[0] + 11, at(plan.P)[1] - 9, INK.one, 'left');
            label(ctx, 'Q', at(plan.Q)[0] - 11, at(plan.Q)[1] - 11, INK.good, 'right');
            label(ctx, 'line for P', w - 8, v.Y(-1) + 12, INK.one, 'right', SMALL);
            label(ctx, 'line for Q', clamp(v.X(plan.d) + 7, 6, w - 66), 14, INK.good, 'left', SMALL);
            if (hit >= 0) label(ctx, 'both land', 10, h - 14, INK.good, 'left');
          }} overlay={(w, h) => { const v = view(w, h); return <Grip clear x={v.X(P1[0])} y={v.Y(-1)} colour={INK.one} name="Where P lands" value={`${fmt(P1[0], 3)} along its line`} onMove={(x) => put(v.x(x) / 2)} onNudge={(dx) => put(m + 0.02 * dx, 0.008)} />; }} />
        </Panel>
        <Panel title={A.n ? `What the crease gives: the ${A.say}` : 'What the crease gives: a cube twice as big'}>
          <Stage height={(w) => Math.min(420, w)} label={hit < 0 ? 'Not there yet' : A.n ? `Two corners of the ${A.say}` : 'The side of the doubled cube'} draw={(ctx, w, h) => {
            if (!A.n) {
              // Two cubes seen from the front corner, sides 1 and m.
              const s = Math.min(w / 5.2, h / 4.4);
              const box = (x0: number, a: number, colour: string, t: string) => { const y0 = h - 50; const q = 0.38 * a * s; const f = a * s; polyline(ctx, [[x0, y0], [x0 + f, y0], [x0 + f, y0 - f], [x0, y0 - f], [x0, y0]], colour, 2.6); polyline(ctx, [[x0, y0 - f], [x0 + q, y0 - f - q], [x0 + f + q, y0 - f - q], [x0 + f, y0 - f]], colour, 2.6); polyline(ctx, [[x0 + f + q, y0 - f - q], [x0 + f + q, y0 - q], [x0 + f, y0]], colour, 2.6); label(ctx, t, x0 + f / 2, y0 + 18, colour, 'center'); };
              box(20, 1, INK.one, 'side 1');
              if (m > 0.05) { box(40 + 1.38 * s, m, hit >= 0 ? INK.good : fade(INK.two, 0.8), `side ${fmt(m, 4)}`); label(ctx, `volume ${fmt(m ** 3, 4)}`, 40 + 1.38 * s + (m * s) / 2, h - 14, hit >= 0 ? INK.good : INK.two, 'center'); } else label(ctx, 'the slope has to be positive', w * 0.66, h / 2, INK.bad, 'center');
              return;
            }
            const v = makeView(w, h, 1.25);
            ring(ctx, v.X(0), v.Y(0), v.unit, fade('#94a3b8', 0.6), 1.5);
            line(ctx, 0, v.Y(0), w, v.Y(0), INK.axis);
            const x = m / 2;
            const corner = (j: number): P2 => [v.X(Math.cos((2 * Math.PI * j) / A.n)), v.Y(Math.sin((2 * Math.PI * j) / A.n))];
            if (hit >= 0) polyline(ctx, Array.from({ length: A.n + 1 }, (_, j) => corner(j)), INK.good, 2.6);
            if (Math.abs(x) <= 1) { const y = Math.sqrt(1 - x * x); line(ctx, v.X(x), v.Y(-1.2), v.X(x), v.Y(1.2), INK.two, 2, [6, 4]); for (const s of [1, -1]) disc(ctx, v.X(x), v.Y(s * y), 6, hit >= 0 ? INK.exact : INK.two); } else label(ctx, 'half the slope lies outside the circle', w / 2, 20, INK.bad, 'center', SMALL);
            disc(ctx, ...corner(0), 6, INK.exact);
            label(ctx, 'at half the slope', clamp(v.X(x) + 8, 4, w - 110), v.Y(-1.12), INK.two, 'left', SMALL);
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.exact} dashed>the crease</Key>
        <Key colour={INK.one}>P and its line</Key>
        <Key colour={INK.good}>Q and its line</Key>
        <Key colour={INK.two}>the corner that this slope would give</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="What to fold" value={id} onValueChange={(v) => { setId(v); setM(v === 'cube' ? 0.9 : 0.75); }} options={Object.entries(AIMS).map(([value, a]) => ({ value, label: a.label }))} />
        <LabeledSlider label="Slope of the crease" value={m} displayValue={fmt(m, 4)} min={-2.4} max={2.4} step={0.001} onValueChange={(v) => put(v, 0.004)} />
        <div className="flex flex-wrap gap-2">{roots.map((r, i) => <ActionButton key={i} onClick={() => setM(r)}>{roots.length > 1 ? `Crease ${i + 1} that works` : 'The crease that works'}</ActionButton>)}</div>
        <Callout>
          {hit >= 0 ? <><strong>Both points land. The slope {fmt(m, 6)} solves {A.eq.replace(' = 0', '')} = 0.</strong> {A.n ? <>It is 2cos({k} · 360°/{A.n}), so half of it marks two corners of the regular {A.say}.</> : <>It is the cube root of 2.</>}</>
            : <><strong>P is on its line. Q misses its line by {fmt(Math.abs(off), 3)}.</strong> Slide P along until Q lands too.</>}
        </Callout>
        <Rows>
          <Row name="Why it works">the miss is 2({A.eq.replace(' = 0', '')})/(1 + m<sup>2</sup>), for a crease with slope m. So Q lands exactly at the solutions</Row>
          <Row name="How many creases">{roots.length === 1 ? 'one' : 'three'}, one for each real solution of the cubic</Row>
        </Rows>
        <DemoNote>Margherita Piazzolla Beloch found this fold in 1936. It solves every cubic, which ruler and compasses cannot do. So folding paper reaches further than they do.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
