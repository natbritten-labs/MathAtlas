'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { dead, deadPair, discriminant, invertBy, kindOf, mulBy, normOf, unitCurve, type Pt, type Rule } from '@/lib/number-systems/planar';
import { arrow, BOLD, Callout, clamp, disc, drawGrid, fade, fillArea, Grip, INK, Keep, Key, label, LabeledSlider, Legend, line, makeView, Pair, Panel, polyline, Row, Rows, sgn, SMALL, stamp, Stage } from '../shared/kit';

const LEFT = 2.2;
const REACH = 3.2;
const EXAMPLES: { name: string; p: number; q: number }[] = [
  { name: 'i² = −1', p: -1, q: 0 }, { name: 'i² = 0', p: 0, q: 0 }, { name: 'i² = 1', p: 1, q: 0 }, { name: 'i² = −1 − i', p: -1, q: -1 }, { name: 'i² = 1 + i', p: 1, q: 1 },
];
const num = (v: number) => sgn(String(Number(v.toFixed(2)) + 0));
const show = ([a, b]: Pt) => { const [x, y] = [Number(a.toFixed(2)) + 0, Number(b.toFixed(2)) + 0]; const i = Math.abs(y) === 1 ? 'i' : `${Math.abs(y)}i`; return !y ? num(x) : !x ? `${y < 0 ? '−' : ''}${i}` : `${num(x)} ${y < 0 ? '−' : '+'} ${i}`; };
export function ChooseSquareDemo() {
  const [r, setR] = useState<Rule>({ p: -1, q: 0 });
  const [z, setZ] = useState<Pt>([0.95, 0.55]);
  const [n, setN] = useState(8);
  const kind = kindOf(r);
  const setRule = (p: number, q: number) => setR({ p: clamp(Math.round(p * 20) / 20, -2, 2), q: clamp(Math.round(q * 20) / 20, -2, 2) });
  const put = (a: number, b: number) => setZ([clamp(a, -REACH, REACH), clamp(b, -REACH, REACH)]);
  const powers: Pt[] = [[1, 0]];
  for (let k = 0; k < n; k++) powers.push(mulBy(r, powers[k], z));
  const size = normOf(r, z);
  const inverse = invertBy(r, z);
  const pair = deadPair(r);
  const D = discriminant(r);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="You choose where i² goes">
          <Stage
            height={(w) => Math.min(340, w)}
            label={`i squared is ${show([r.p, r.q])}. This gives ${kind === 'complex' ? 'the complex numbers' : kind === 'dual' ? 'the dual numbers' : 'the split numbers'}.`}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, LEFT);
              const edge: [number, number][] = Array.from({ length: 61 }, (_, i) => { const q = -3 + i / 10; return [v.X((-q * q) / 4), v.Y(q)]; });
              ctx.fillStyle = fade(INK.two, 0.16);
              ctx.fillRect(0, 0, w, h);
              ctx.fillStyle = INK.background;
              ctx.beginPath();
              edge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
              ctx.lineTo(-10, v.Y(3));
              ctx.lineTo(-10, v.Y(-3));
              ctx.fill();
              fillArea(ctx, [...edge, [-10, v.Y(3)], [-10, v.Y(-3)]], fade(INK.one, 0.2));
              drawGrid(ctx, v, { up: 'part with i', across: 'plain part' });
              polyline(ctx, edge, INK.exact, 2.5);
              label(ctx, 'complex', v.X(-1.45), v.Y(0.55), INK.one, 'center', BOLD);
              label(ctx, 'split', v.X(1.2), v.Y(0.55), INK.two, 'center', BOLD);
              label(ctx, 'dual: on the curve', v.X(0.15), v.Y(-1.7), INK.exact, 'left', SMALL);
              arrow(ctx, v.X(0), v.Y(0), v.X(r.p), v.Y(r.q), INK.out, 3, 10);
              label(ctx, 'i²', v.X(r.p) + (r.p > 1.6 ? -18 : 16), v.Y(r.q) + 16, INK.out, 'center', BOLD);
            }}
            overlay={(w, h) => { const v = makeView(w, h, LEFT); return <Grip x={v.X(r.p)} y={v.Y(r.q)} colour={INK.out} name="Where i squared goes" value={show([r.p, r.q])} onMove={(x, y) => setRule(v.x(x), v.y(y))} onNudge={(x, y) => setRule(r.p + 0.05 * x, r.q + 0.05 * y)} />; }}
          />
        </Panel>
        <Panel title="What multiplying is like then" tone={INK.two}>
          <Stage
            height={(w) => Math.min(340, w)}
            label={`The number z = ${show(z)} and its powers. ${kind === 'complex' ? 'Every number but 0 has an inverse.' : 'The numbers on the rose lines have no inverse.'}`}
            draw={(ctx, w, h) => {
              const v = makeView(w, h, REACH);
              drawGrid(ctx, v);
              for (const [a, b] of dead(r)) line(ctx, v.X(-9 * a), v.Y(-9 * b), v.X(9 * a), v.Y(9 * b), INK.bad, 2.5, [7, 5]);
              for (const piece of unitCurve(r, 7)) polyline(ctx, piece.map(([a, b]) => [v.X(a), v.Y(b)]), INK.good, 2.4);
              polyline(ctx, powers.map(([a, b]) => [v.X(a), v.Y(b)]), fade(INK.two, 0.55), 1.8);
              powers.forEach(([a, b], k) => { const [x, y] = [v.X(a), v.Y(b)]; if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return; disc(ctx, x, y, 9, INK.two); stamp(ctx, String(k), x, y + 0.5, '#0a0a1a', SMALL); });
              if (inverse) { const [x, y] = [v.X(inverse[0]), v.Y(inverse[1])]; disc(ctx, x, y, 6, INK.one); label(ctx, '1/z', x, y + 15, INK.one, 'center', SMALL); }
            }}
            overlay={(w, h) => { const v = makeView(w, h, REACH); return <Grip x={v.X(z[0])} y={v.Y(z[1])} size={14} colour={INK.two} name="z" value={show(z)} onMove={(x, y) => put(v.x(x), v.y(y))} onNudge={(x, y) => put(z[0] + 0.05 * x, z[1] + 0.05 * y)} />; }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.out}>i²</Key>
        <Key colour={INK.two}>z and its powers, numbered</Key>
        <Key colour={INK.good}>numbers of size 1</Key>
        {kind === 'complex' ? null : <Key colour={INK.bad}>numbers of size 0</Key>}
        <Key colour={INK.one}>1/z</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <ActionButton key={e.name} onClick={() => setR({ p: e.p, q: e.q })}>{e.name}</ActionButton>)}</div>
        <LabeledSlider label="Powers of z" value={n} min={1} max={16} onValueChange={setN} />
        <Callout tone={kind === 'complex' ? 'emerald' : 'rose'}>
          {kind === 'complex' ? <><strong>{r.p === -1 && !r.q ? 'These are the complex numbers as you know them.' : 'These are the complex numbers again, in a picture that is stretched or slanted.'}</strong> The numbers of size 1 form a closed curve, and you can divide by everything but 0.</>
            : pair ? <><strong>{kind === 'dual' ? 'You are on the edge: these are the dual numbers.' : 'These are the split numbers.'}</strong> There are two numbers, neither of them 0, whose product is 0: ({show(pair[0])}) × ({show(pair[1])}) = {show(mulBy(r, pair[0], pair[1]))}, up to rounding of what is shown. By those you cannot divide.</> : null}
        </Callout>
        <Rows>
          <Row name="z²">{show(mulBy(r, z, z))}</Row>
          <Row name="size of z">{num(size)}{size < 0 ? ', which is negative in this system' : ''}</Row>
          <Row name="1/z">{inverse ? show(inverse) : 'does not exist'}</Row>
        </Rows>
        <DemoNote>With i² = p + qi, the kind depends only on q² + 4p, which is {num(D)} here: complex below 0, dual at 0, split above. The size of a + bi is a² + qab − pb², which is a² + b² in the usual case. It obeys size(xy) = size(x) · size(y) for every choice. Here i is always drawn one unit straight up.</DemoNote>
        <Keep name="square, plain part" value={r.p} min={-2} max={2} onRestore={(v) => setR((o) => ({ ...o, p: v }))} />
        <Keep name="square, part with i" value={r.q} min={-2} max={2} onRestore={(v) => setR((o) => ({ ...o, q: v }))} />
        <Keep name="z plain" value={z[0]} min={-REACH} max={REACH} onRestore={(v) => setZ((o) => [v, o[1]])} />
        <Keep name="z with i" value={z[1]} min={-REACH} max={REACH} onRestore={(v) => setZ((o) => [o[0], v])} />
      </DemoControls>
    </DemoFrame>
  );
}
