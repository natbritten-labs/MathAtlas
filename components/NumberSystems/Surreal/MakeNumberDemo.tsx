'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { born, CARDS, compareS, type Card, type Surreal } from '@/lib/number-systems/surreal';
import { plainS } from '@/lib/number-systems/surreal-tree';
import { BIG, BOLD, Callout, disc, fade, glow, INK, Key, label, Legend, line, roundRect, SMALL, stamp, Stage } from '../shared/kit';

type Where = 'left' | 'out' | 'right';
const START: Record<string, Where> = { n: 'left', w: 'right' };
const EXAMPLES: { name: string; left: string[]; right: string[] }[] = [
  { name: '{ | }', left: [], right: [] },
  { name: '{ 0 | 1 }', left: ['0'], right: ['1'] },
  { name: '{ 0 | 1, 1/2, 1/4, … }', left: ['0'], right: ['halves'] },
  { name: '{ 1, 2, 3, … | }', left: ['n'], right: [] },
  { name: '{ 1, 2, 3, … | ω }', left: ['n'], right: ['w'] },
  { name: '{ 1, 2, 3, … | ω, ω − 1, … }', left: ['n'], right: ['wn'] },
];
const as = (left: string[], right: string[]): Record<string, Where> => Object.fromEntries([...left.map((id) => [id, 'left']), ...right.map((id) => [id, 'right'])]);
/** The members of a card that are drawn: three and dots for an endless one. */
const shown = (c: Card): Surreal[] => (c.endless ? [0, 1, 2, 3, 4, 5].map((k) => c.list(k)) : [c.list(0)]);
export function MakeNumberDemo() {
  const [where, setWhere] = useState<Record<string, Where>>(START);
  const left = CARDS.filter((c) => where[c.id] === 'left');
  const right = CARDS.filter((c) => where[c.id] === 'right');
  const got = born(left, right);
  const names = (list: readonly Card[]) => list.map((c) => c.text).join(', ');
  const text = got.kind === 'number' ? plainS(got.value) : '';
  return (
    <DemoFrame>
      <Stage
        height={() => 210}
        label={got.kind === 'number' ? `Between ${names(left) || 'nothing'} and ${names(right) || 'nothing'} the simplest number is ${text}.` : 'These two sets do not make a number.'}
        draw={(ctx, w, h) => {
          // Every number in play, in its order, at equal distances.
          const all: { v: Surreal; who: 'left' | 'right' | 'new'; name: string }[] = [];
          const add = (c: Card, who: 'left' | 'right') => shown(c).forEach((v, k) => { if (!all.some((a) => a.who === who && !compareS(a.v, v))) all.push({ v, who, name: c.endless && k > 2 ? '' : plainS(v) }); });
          left.forEach((c) => add(c, 'left'));
          right.forEach((c) => add(c, 'right'));
          if (got.kind === 'number') all.push({ v: got.value, who: 'new', name: text });
          all.sort((a, b) => compareS(a.v, b.v));
          const y = 118;
          const gap = (w - 60) / Math.max(1, all.length - 1);
          const X = (i: number) => (all.length === 1 ? w / 2 : 30 + i * gap);
          line(ctx, 8, y, w - 8, y, INK.axis, 1.5);
          const at = all.findIndex((a) => a.who === 'new');
          if (at >= 0) {
            const [a, b] = [at ? X(at - 1) + 6 : 0, at < all.length - 1 ? X(at + 1) - 6 : w];
            ctx.fillStyle = fade(INK.out, 0.14);
            ctx.fillRect(a, y - 34, b - a, 68);
          }
          let lastUp = -99;
          let lastDown = -99;
          all.forEach((a, i) => {
            const x = X(i);
            if (a.who === 'new') { line(ctx, x, 62, x, y - 10, INK.out, 2); glow(ctx, x, y, 8, INK.out); return; }
            const up = a.who === 'left';
            const c = up ? INK.one : INK.two;
            disc(ctx, x, y, a.name ? 6 : 3.5, c);
            ctx.font = BOLD;
            const half = ctx.measureText(a.name).width / 2;
            if (!a.name) return;
            if (up ? x - half > lastUp : x - half > lastDown) { label(ctx, a.name, Math.max(half + 4, Math.min(w - half - 4, x)), y + (up ? 24 : 46), c, 'center', BOLD); if (up) lastUp = x + half + 6; else lastDown = x + half + 6; }
          });
          if (got.kind === 'number') {
            ctx.font = BIG;
            const wide = ctx.measureText(text).width + 28;
            const x = Math.max(wide / 2 + 6, Math.min(w - wide / 2 - 6, X(at)));
            roundRect(ctx, x - wide / 2, 26, wide, 36, 10);
            ctx.fillStyle = INK.out;
            ctx.fill();
            stamp(ctx, text, x, 45, '#0a0a1a', BIG);
          } else label(ctx, 'no number here', w / 2, 44, INK.bad, 'center', BIG);
          label(ctx, 'smaller to larger, not to scale', w - 8, h - 10, INK.dim, 'right', SMALL);
        }}
      />
      <Legend>
        <Key colour={INK.one}>numbers in the left set</Key>
        <Key colour={INK.two}>numbers in the right set</Key>
        <Key colour={INK.out}>the number they make</Key>
      </Legend>
      <DemoControls>
        <Callout tone={got.kind === 'number' ? 'emerald' : 'rose'}>
          {got.kind === 'number' ? <><strong>{`{ ${names(left)} | ${names(right)} } = ${text}`}</strong>, born on day {got.day}. It is the oldest number above everything in the left set and below everything in the right set.</>
            : got.kind === 'clash' ? <>This is not a number. Every number in the left set has to be below every number in the right set, and {got.low.text} against {got.high.text} fails.</>
              : <>There is a number between these sets, but it is younger than those that this demo keeps in store.</>}
        </Callout>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {CARDS.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">{c.text}</span>
              <OptionGroup aria-label={`Where to put ${c.text}`} value={where[c.id] ?? 'out'} onValueChange={(v) => setWhere({ ...where, [c.id]: v })} options={[{ value: 'left', label: 'Left' }, { value: 'out', label: 'Neither' }, { value: 'right', label: 'Right' }]} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => <ActionButton key={e.name} onClick={() => setWhere(as(e.left, e.right))}>{e.name}</ActionButton>)}
        </div>
        <DemoNote>A row with dots stands for endlessly many numbers, all put in at once. For 1, 1/2, 1/4, … that means every 1/2<sup>n</sup>. An empty side makes no demand.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
