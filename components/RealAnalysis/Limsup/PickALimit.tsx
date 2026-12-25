'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { closing } from '@/lib/real-analysis/sequences';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, caption, clamp, count, disc, line, makeFrame, plain, powerTick, sci, trace } from '../shared/kit';

const ROOT = Math.SQRT2;
const SEQUENCES = {
  sin: { label: 'sin n', a: Math.sin, lo: -1, hi: 1, turn: (n: number) => n / (2 * Math.PI), every: 'every value from −1 to 1' },
  root: { label: 'n√2, digits after the point', a: (n: number) => (n * ROOT) % 1, lo: 0, hi: 1, turn: (n: number) => (n * ROOT) % 1, every: 'every value from 0 to 1' },
  third: { label: 'sin(nπ/4)', a: (n: number) => Math.sin(((n % 8) * Math.PI) / 4), lo: -1, hi: 1, turn: (n: number) => (n % 8) / 8, every: 'five values and no others' },
} as const;
type Id = keyof typeof SEQUENCES;
const LAST = 1000000;

/** Choose any height, and collect terms that come closer to it than all terms before. */
export function PickALimit() {
  const [id, setId] = useState<Id>('sin');
  const [goal, setGoal] = useState(0.6);
  const s = SEQUENCES[id];
  const found = useMemo(() => closing(s.a, goal, LAST), [s, goal]);
  const last = found[found.length - 1];
  const wheel = (f: { w: number; h: number }) => {
    const r = Math.min(f.h * 0.38, f.w * 0.18, 140);
    return { r, x: r + 22, y: f.h / 2 };
  };
  // on the wheel, height is the value for sines; for √2 the turn itself is the value
  const spot = (turn: number, c: { r: number; x: number; y: number }) => (id === 'root' ? [c.x + c.r * Math.sin(2 * Math.PI * turn), c.y - c.r * Math.cos(2 * Math.PI * turn)] : [c.x + c.r * Math.cos(2 * Math.PI * turn), c.y - c.r * Math.sin(2 * Math.PI * turn)]);
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.48, 220, 400)}
        label={`Terms of ${s.label} closing in on ${plain(goal)}`}
        frame={(w, h) => {
          const r = Math.min(h * 0.38, w * 0.18, 140);
          return makeFrame(w, h, [0, 6], [s.lo, s.hi], id === 'root' ? { left: 2 * r + 78, right: 18, top: 30, bottom: 30 } : { left: 2 * r + 78, right: 18, top: h / 2 - r, bottom: h / 2 - r });
        }}
        deps={[id, goal, found]}
        handles={[{ id: 'goal', label: 'the value to aim for', axis: 'y', x: 0, y: goal, colour: INK.point, step: 0.01, set: (_, y) => setGoal(Math.round(clamp(y, s.lo, s.hi) * 1000) / 1000) }]}
        draw={(ctx, f) => {
          const c = wheel(f);
          axes(ctx, f, [0, 1, 2, 3, 4, 5, 6], [s.lo, (s.lo + s.hi) / 2, s.hi], powerTick);
          ctx.strokeStyle = INK.axis;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
          ctx.stroke();
          for (let n = 1; n <= 400; n++) {
            const [x, y] = spot(s.turn(n), c);
            disc(ctx, x, y, n < 45 ? 2.5 : 1.4, `rgba(52, 211, 153, ${n < 45 ? 0.75 : 0.35})`);
          }
          if (id === 'root') {
            const [x, y] = spot(goal, c);
            line(ctx, c.x, c.y, x, y, INK.point, 1.5, [4, 4]);
          } else line(ctx, c.x - c.r, f.y(goal), f.left, f.y(goal), INK.point, 1.2, [4, 4]);
          line(ctx, f.left, f.y(goal), f.left + f.width, f.y(goal), INK.point, 1.2, [4, 4]);
          for (let n = 1; n <= 3000; n = n < 300 ? n + 1 : n + 7) disc(ctx, f.x(Math.log10(n)), f.y(s.a(n)), 1.2, 'rgba(52, 211, 153, 0.4)');
          trace(ctx, f, found.map((p) => [Math.log10(p.n), s.a(p.n)]), INK.other, 2, [], 8);
          for (const p of found) {
            const y = f.y(s.a(p.n));
            disc(ctx, f.x(Math.log10(p.n)), y, 4.5, INK.other);
            const [x1, y1] = spot(s.turn(p.n), c);
            disc(ctx, x1, y1, 4, INK.other);
          }
          caption(ctx, id === 'root' ? 'one turn = 1' : 'height = value', c.x, c.y + c.r + 18, INK.dim, 'center');
          caption(ctx, 'value', f.left - 8, f.top - 12, INK.dim, 'right');
          caption(ctx, 'number of the term, n', f.w - 14, f.top - 12, INK.dim, 'right');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve} dot>terms</Key>
          <Key colour={INK.point}>the value you aim for</Key>
          <Key colour={INK.other}>terms closer than all before them</Key>
        </Legend>
        <OptionGroup aria-label="Sequence" options={(Object.keys(SEQUENCES) as Id[]).map((v) => ({ value: v, label: SEQUENCES[v].label }))} value={id} onValueChange={(v) => (setId(v), setGoal(0.6))} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${found.length > 5 ? '…, ' : ''}${found.slice(-5).map((p) => count(p.n)).join(', ')}`} label={found.length > 5 ? `the latest of ${found.length} record terms` : 'numbers of the record terms'} tone="blue" />
          <Stat value={last.gap === 0 ? 'exact hit' : sci(last.gap)} label={`closest approach in ${count(LAST)} terms, at term ${count(last.n)}`} />
        </div>
        <DemoCallout>
          {id !== 'third'
            ? `Aim anywhere you like. The points on the wheel never land on the same place twice and fill it ever more densely, so for ${s.every} there is a subsequence that converges to it. The sequence itself has no limit at all.`
            : last.gap < 1e-9
              ? 'This is one of the five values that come round again and again. The terms equal to it form a subsequence, and it converges because it is constant.'
              : 'The wheel has only eight stops, so the terms take five different values. The record ends as soon as the nearest one has come round, and no subsequence converges to the value you chose.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
