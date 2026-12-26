'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { addN, invN, mulN, sqrtN, subN, textN, valueN, type Num, type Tower } from '@/lib/number-systems/build';
import { q } from '@/lib/real-analysis/rational';
import { arrow, BOLD, Callout, disc, fade, INK, Key, label, Legend, line, Row, Rows, sgn, SMALL, Stage } from '../shared/kit';

export type Op = '+' | '−' | '×' | '÷' | '√';
export interface Step { op: Op; i: number; j: number }
export interface Shelf { t: Tower; items: Num[] }
const MOST = 9;
/** Works out every step exactly. A step that is not possible gives null. */
export function build(steps: readonly Step[]): Shelf | null {
  let t: Tower = { roots: [] };
  const items: Num[] = [q(1)];
  for (const { op, i, j } of steps) {
    const [x, y] = [items[i], items[j]];
    if (!x || (op !== '√' && !y)) return null;
    let z: Num;
    if (op === '+') z = addN(x, y);
    else if (op === '−') z = subN(x, y);
    else if (op === '×') z = mulN(t, x, y);
    else if (op === '÷') z = mulN(t, x, invN(t, y));
    else { const r = sqrtN(t, x); t = r.t; z = r.root; }
    if (!(valueN(t, z) > 1e-9)) return null;
    items.push(z);
  }
  return { t, items };
}
const PLANS: { name: string; steps: Step[] }[] = [
  { name: '√2', steps: [{ op: '+', i: 0, j: 0 }, { op: '√', i: 1, j: 0 }] },
  { name: 'golden ratio', steps: [{ op: '+', i: 0, j: 0 }, { op: '×', i: 1, j: 1 }, { op: '+', i: 2, j: 0 }, { op: '√', i: 3, j: 0 }, { op: '+', i: 4, j: 0 }, { op: '÷', i: 5, j: 1 }] },
  { name: 'side of an octagon in a circle of radius 1', steps: [{ op: '+', i: 0, j: 0 }, { op: '√', i: 1, j: 0 }, { op: '−', i: 1, j: 2 }, { op: '√', i: 3, j: 0 }] },
  { name: '3/7', steps: [{ op: '+', i: 0, j: 0 }, { op: '+', i: 1, j: 0 }, { op: '×', i: 1, j: 1 }, { op: '+', i: 3, j: 2 }, { op: '÷', i: 2, j: 4 }] },
];
const names = 'abcdefghij';
const num = (v: number) => sgn(String(Number(v.toFixed(6))));
export function CompassDemo() {
  const [steps, setSteps] = useState<Step[]>(PLANS[1].steps);
  const [i, setI] = useState(0);
  const [j, setJ] = useState(0);
  const shelf = useMemo(() => build(steps)!, [steps]);
  const { t, items } = shelf;
  const value = (k: number) => valueN(t, items[k]);
  const last = steps[steps.length - 1];
  const full = steps.length >= MOST;
  const [x, y] = [Math.min(i, items.length - 1), Math.min(j, items.length - 1)];
  const can = (op: Op) => {
    // Sizes that a drawing can show, and towers that stay readable.
    const next = !full ? build([...steps, { op, i: x, j: y }]) : null;
    if (!next || next.t.roots.length > 3) return false;
    const v = valueN(next.t, next.items[next.items.length - 1]);
    return v > 0.02 && v < 60;
  };
  const add = (op: Op) => { setSteps([...steps, { op, i: x, j: y }]); setI(items.length); };
  const text = (k: number) => textN(t, items[k]);
  const deg = 2 ** t.roots.length;
  const top = items.length - 1;
  return (
    <DemoFrame>
      <Stage
        height={() => 300}
        label={last ? `The last step: ${names[last.i]} ${last.op} ${last.op === '√' ? '' : names[last.j]} is ${text(top)}, about ${num(value(top))}` : 'Only the unit length so far'}
        draw={(ctx, w, h) => {
          if (!last) { const u = w / 3; line(ctx, u, h / 2, 2 * u, h / 2, INK.one, 4); disc(ctx, u, h / 2, 5, INK.one); disc(ctx, 2 * u, h / 2, 5, INK.one); label(ctx, '1', w / 2, h / 2 + 18, INK.one, 'center', BOLD); return; }
          const [a, b, c] = [value(last.i), value(last.j), value(top)];
          const base = h - 46;
          const tag = (k: number) => `${names[k]} ≈ ${Number(value(k).toFixed(3))}`;
          if (last.op === '+' || last.op === '−') {
            const long = last.op === '+' ? c : a;
            const u = (w - 60) / long;
            const my = 150;
            line(ctx, 14, my, w - 14, my, INK.axis);
            arrow(ctx, 30, my, 30 + a * u, my, INK.one, 4, 10);
            const [s, e] = last.op === '+' ? [30 + a * u, 30 + c * u] : [30 + a * u, 30 + c * u];
            arrow(ctx, s, my - (last.op === '+' ? 0 : 14), e, my - (last.op === '+' ? 0 : 14), INK.two, 4, 10);
            // The compasses carry the second length to the end of the first.
            ctx.beginPath();
            ctx.arc(s, my, Math.min(b * u, w), last.op === '+' ? -0.6 : Math.PI - 0.6, last.op === '+' ? 0.6 : Math.PI + 0.6);
            ctx.strokeStyle = fade(INK.exact, 0.6);
            ctx.lineWidth = 1.4;
            ctx.stroke();
            line(ctx, 30, my + 44, 30 + c * u, my + 44, INK.out, 6);
            label(ctx, tag(last.i), 30 + (a * u) / 2, my + 17, INK.one, 'center', BOLD);
            label(ctx, tag(last.j), (s + e) / 2, my - 32, INK.two, 'center', BOLD);
            label(ctx, `${names[top]} ≈ ${Number(c.toFixed(3))}`, 30 + (c * u) / 2, my + 64, INK.out, 'center', BOLD);
            return;
          }
          if (last.op === '√') {
            // Height over the point where 1 and a meet in a half-circle.
            const u = Math.min((w - 50) / (1 + a), (base - 40) / ((1 + a) / 2));
            const x0 = (w - (1 + a) * u) / 2;
            const xm = x0 + u;
            ctx.beginPath();
            ctx.arc(x0 + ((1 + a) * u) / 2, base, ((1 + a) * u) / 2, Math.PI, 0);
            ctx.strokeStyle = INK.axis;
            ctx.lineWidth = 2;
            ctx.stroke();
            line(ctx, x0, base, xm, base, INK.exact, 4);
            line(ctx, xm, base, xm + a * u, base, INK.one, 4);
            line(ctx, x0, base, xm, base - c * u, fade(INK.exact, 0.4), 1.5);
            line(ctx, xm + a * u, base, xm, base - c * u, fade(INK.exact, 0.4), 1.5);
            line(ctx, xm, base, xm, base - c * u, INK.out, 5);
            label(ctx, '1', x0 + u / 2, base + 16, INK.exact, 'center', BOLD);
            label(ctx, tag(last.i), xm + (a * u) / 2, base + (a * u < 60 ? 34 : 16), INK.one, 'center', BOLD);
            label(ctx, `${names[top]} ≈ ${Number(c.toFixed(3))}`, xm + 8, base - (c * u) / 2, INK.out, 'left', BOLD);
            return;
          }
          // Two rays and two parallels: 1 is to b as a is to the product. For a ÷ b the roles are exchanged.
          const [on1, on2, end1, end2] = last.op === '×' ? [1, b, a, c] : [b, a, 1, c];
          const [r1, r2] = [Math.max(on1, end1), Math.max(on2, end2)];
          const tilt = 0.72;
          const u = Math.min((w - 70) / Math.max(r1, r2 * Math.cos(tilt)), 1e6);
          const v = Math.min((base - 40) / (r2 * Math.sin(tilt)), (w - 90) / (r2 * Math.cos(tilt)));
          const P = (d: number): [number, number] => [30 + d * u, base];
          const Q = (d: number): [number, number] => [30 + d * v * Math.cos(tilt), base - d * v * Math.sin(tilt)];
          line(ctx, 30, base, w - 14, base, INK.axis, 1.5);
          line(ctx, 30, base, ...Q(r2 * 1.08), INK.axis, 1.5);
          line(ctx, ...P(on1), ...Q(on2), fade(INK.exact, 0.7), 1.8);
          line(ctx, ...P(end1), ...Q(end2), fade(INK.exact, 0.7), 1.8, [6, 4]);
          const mark = (p: [number, number], s: string, c1: string, up: boolean) => { disc(ctx, ...p, 5.5, c1); label(ctx, s, Math.max(p[0] + (up ? -8 : 0), up ? 74 : 30), p[1] + (up ? -14 : 17), c1, 'center', BOLD); };
          mark(P(on1), last.op === '×' ? '1' : tag(last.j), last.op === '×' ? INK.exact : INK.two, false);
          mark(Q(on2), tag(last.op === '×' ? last.j : last.i), last.op === '×' ? INK.two : INK.one, true);
          if (Math.abs(end1 - on1) > 1e-9) { mark(P(end1), last.op === '×' ? tag(last.i) : '1', last.op === '×' ? INK.one : INK.exact, false); }
          line(ctx, 30, base, ...Q(c), fade(INK.out, 0.8), 5);
          disc(ctx, ...Q(c), 6.5, INK.out);
          label(ctx, `${names[top]} ≈ ${Number(c.toFixed(3))}`, Q(c)[0] + 14, Q(c)[1] + 5, INK.out, 'left', BOLD);
          label(ctx, 'the two crossing lines are parallel', w - 10, 14, INK.dim, 'right', SMALL);
        }}
      />
      <Legend>
        <Key colour={INK.one}>first length</Key>
        <Key colour={INK.two}>second length</Key>
        <Key colour={INK.exact}>the unit, and helping lines</Key>
        <Key colour={INK.out}>the new length</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{PLANS.map((p) => <ActionButton key={p.name} onClick={() => { setSteps(p.steps); setI(0); setJ(0); }}>{p.name}</ActionButton>)}</div>
        <Rows>
          {items.map((_, k) => <Row key={k} name={`${names[k]}${k ? ` = ${steps[k - 1].op === '√' ? `√${names[steps[k - 1].i]}` : `${names[steps[k - 1].i]} ${steps[k - 1].op} ${names[steps[k - 1].j]}`}` : ', the unit'}`}>{text(k)}{/^\d+$/.test(text(k)) ? '' : ` ≈ ${num(value(k))}`}</Row>)}
        </Rows>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">First length</span><OptionGroup aria-label="First length" value={x} onValueChange={setI} options={items.map((_, k) => ({ value: k, label: names[k] }))} /></div>
        <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted-foreground">Second length</span><OptionGroup aria-label="Second length" value={y} onValueChange={setJ} options={items.map((_, k) => ({ value: k, label: names[k] }))} /></div>
        <div className="flex flex-wrap gap-2">
          {(['+', '−', '×', '÷'] as const).map((op) => <ActionButton key={op} primary onClick={() => add(op)} disabled={!can(op)}>{names[x]} {op} {names[y]}</ActionButton>)}
          <ActionButton primary onClick={() => add('√')} disabled={!can('√')}>√{names[x]}</ActionButton>
          <ActionButton onClick={() => setSteps(steps.slice(0, -1))} disabled={!steps.length}>Undo</ActionButton>
          <ActionButton onClick={() => { setSteps([]); setI(0); setJ(0); }}>Start with 1</ActionButton>
        </div>
        <Callout tone="emerald">
          {t.roots.length ? <>So far {t.roots.length === 1 ? 'one new root was' : `${t.roots.length} new roots were`} needed. Every length here is a root of some equation with whole coefficients whose lowest degree is {deg === 2 ? '1 or 2' : deg === 4 ? '1, 2 or 4' : '1, 2, 4 or 8'}, never 3.</> : 'So far no root was needed, and every length is a fraction.'}
        </Callout>
        <DemoNote>All lengths are kept exactly, and a root is only added when it is not there already. {full ? 'There is room for nine steps. Undo one to go on.' : 'A step is switched off when the result would be 0 or negative, too large or too small to draw, or would need more than three different roots.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
