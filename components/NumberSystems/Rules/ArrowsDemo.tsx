'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { inspect } from '@/lib/number-systems/peano';
import { arrow, BOLD, Callout, disc, fade, INK, Key, label, Legend, Row, Rows, SMALL, stamp, Stage } from '../shared/kit';

const N = 8;
interface Drawing { next: (number | null)[]; endless: number | null }
const row = (last: number | null): (number | null)[] => Array.from({ length: N }, (_, i) => (i < N - 1 ? i + 1 : last));
const PRESETS: { name: string; d: Drawing }[] = [
  { name: 'A row that stops', d: { next: row(null), endless: null } },
  { name: 'A ring', d: { next: row(0), endless: null } },
  { name: 'A lasso', d: { next: row(3), endless: null } },
  { name: 'A row and a ring', d: { next: [1, 2, 3, 4, null, 6, 7, 5], endless: 4 } },
  { name: 'A row for ever', d: { next: row(null), endless: 7 } },
];
const list = (v: number[]) => v.join(', ');
export function ArrowsDemo() {
  const [d, setD] = useState<Drawing>(PRESETS[2].d);
  const [from, setFrom] = useState<number | null>(null);
  const raw = inspect({ next: d.next, zero: 0 });
  const missing = raw.missing.filter((i) => i !== d.endless);
  const total = !missing.length;
  const fresh = raw.fresh;
  const all = total && fresh && raw.separate && !raw.unreached.length;
  const spot = (i: number, w: number, h: number): [number, number] => { const a = -Math.PI / 2 - Math.PI / N + ((i - 0.5) * 2 * Math.PI) / N + Math.PI / N; const r = Math.min(w, h) * 0.33; return [w / 2 + r * 1.08 * Math.cos(a), h / 2 + r * Math.sin(a)]; };
  const tap = (i: number) => {
    if (from === null) { setFrom(i); return; }
    setD({ next: d.next.map((v, k) => (k === from ? i : v)), endless: d.endless === from ? null : d.endless });
    setFrom(null);
  };
  return (
    <DemoFrame>
      <Stage
        height={() => 360}
        label={`Eight dots with arrows: ${d.next.map((v, i) => (v === null ? (d.endless === i ? `${i} goes on for ever` : `${i} has none`) : `${i} to ${v}`)).join(', ')}`}
        draw={(ctx, w, h) => {
          d.next.forEach((to, i) => {
            const [x, y] = spot(i, w, h);
            const lit = raw.reached.includes(i);
            const c = lit ? INK.one : INK.dim;
            if (to === null) {
              if (d.endless !== i) return;
              const [ux, uy] = [x - w / 2, y - h / 2].map((v) => v / Math.hypot(x - w / 2, y - h / 2));
              arrow(ctx, x + 20 * ux, y + 20 * uy, x + 44 * ux, y + 44 * uy, c, 2.5, 9);
              for (let k = 0; k < 3; k++) disc(ctx, x + (52 + 8 * k) * ux, y + (52 + 8 * k) * uy, 2.2, c);
              return;
            }
            const bad = to === 0 || raw.meet?.includes(i);
            const col = bad ? INK.bad : c;
            if (to === i) { ctx.beginPath(); ctx.arc(x, y - 27, 13, 0.6 * Math.PI, 2.35 * Math.PI); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); arrow(ctx, x + 11, y - 21, x + 7, y - 16, col, 2.5, 8); return; }
            const [a, b] = spot(to, w, h);
            const len = Math.hypot(a - x, b - y);
            const [ux, uy] = [(a - x) / len, (b - y) / len];
            // Bent a little, so that two arrows between the same dots stay apart.
            const [mx, my] = [(x + a) / 2 - uy * 14, (y + b) / 2 + ux * 14];
            const e = [a - ux * 22 - uy * 3, b - uy * 22 + ux * 3];
            ctx.beginPath();
            ctx.moveTo(x + ux * 20, y + uy * 20);
            ctx.quadraticCurveTo(mx, my, e[0] - ux * 5, e[1] - uy * 5);
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.5;
            ctx.stroke();
            arrow(ctx, e[0] - ux * 7 - uy * 2, e[1] - uy * 7 + ux * 2, e[0], e[1], col, 2.5, 10);
          });
          for (let i = 0; i < N; i++) {
            const [x, y] = spot(i, w, h);
            const lit = raw.reached.includes(i);
            disc(ctx, x, y, 17, lit ? INK.one : '#475569');
            if (from === i) { ctx.beginPath(); ctx.arc(x, y, 21, 0, 2 * Math.PI); ctx.strokeStyle = INK.two; ctx.lineWidth = 3; ctx.stroke(); }
            stamp(ctx, String(i), x, y + 1, lit ? '#0a0a1a' : INK.text, BOLD);
          }
          label(ctx, 'start', spot(0, w, h)[0], spot(0, w, h)[1] - 26, d.next[0] === 0 ? fade(INK.dim, 0) : INK.dim, 'center', SMALL);
          if (from !== null) label(ctx, 'now tap where the arrow should go', w / 2, h / 2, INK.two, 'center', SMALL);
        }}
        overlay={(w, h) => Array.from({ length: N }, (_, i) => { const [x, y] = spot(i, w, h); return <button key={i} type="button" aria-label={from === null ? `Move the arrow of dot ${i}` : `Send the arrow of dot ${from} to dot ${i}`} aria-pressed={from === i} onClick={() => tap(i)} className="absolute size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-white" style={{ left: x, top: y }} />; })}
      />
      <Legend>
        <Key colour={INK.one}>reached by counting from 0</Key>
        <Key colour={INK.dim}>never reached</Key>
        <Key colour={INK.bad}>an arrow that breaks a law</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setD(p.d); setFrom(null); }}>{p.name}</ActionButton>)}</div>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={from === null} onClick={() => { setD({ next: d.next.map((v, k) => (k === from ? null : v)), endless: d.endless === from ? null : d.endless }); setFrom(null); }}>{from === null ? 'Remove an arrow: tap a dot first' : `Remove the arrow of ${from}`}</ActionButton>
          <ActionButton disabled={from === null} onClick={() => { setD({ next: d.next.map((v, k) => (k === from ? null : v)), endless: from }); setFrom(null); }}>{from === null ? 'Go on for ever: tap a dot first' : `Let ${from} go on for ever`}</ActionButton>
        </div>
        <Rows>
          <Row name="everything has a next one" tone={total ? 'good' : 'bad'}>{total ? 'yes' : `no arrow leaves ${list(missing)}`}</Row>
          <Row name="0 comes next after nothing" tone={fresh ? 'good' : 'bad'}>{fresh ? 'yes' : `there is an arrow to 0 from ${list(raw.intoZero)}`}</Row>
          <Row name="no two have the same next one" tone={raw.separate ? 'good' : 'bad'}>{raw.meet ? `${raw.meet[0]} and ${raw.meet[1]} both lead to ${d.next[raw.meet[0]]}` : 'yes'}</Row>
          <Row name="counting from 0 reaches everything" tone={raw.unreached.length ? 'bad' : 'good'}>{raw.unreached.length ? `it never gets to ${list(raw.unreached)}` : 'yes'}</Row>
        </Rows>
        <Callout tone={all ? 'emerald' : undefined}>
          {all ? <><strong>These are the counting numbers.</strong> The names of the dots may be different, but any two drawings that pass all four tests have the same shape.</> : `Every law is needed: each rules out a kind of drawing that the others let through. ${d.endless === null ? 'With finitely many dots you can never pass all four. Try it, then let one dot go on for ever.' : ''}`}
        </Callout>
        <DemoNote>Tap a dot and then another to move its arrow. A dot that “goes on for ever” is followed by a new dot, and another, without end and without coming back.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
