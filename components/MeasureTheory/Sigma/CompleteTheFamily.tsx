'use client';

import React, { useMemo, useState } from 'react';
import { atomsOf, bell, everything, generated, lacking } from '@/lib/measure-theory/families';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, disc, several } from '../shared/kit';

const NAMES = '1234';
const show = (s: number) => (s ? `{${[...NAMES].filter((_, i) => (s >> i) & 1).join(', ')}}` : '∅');
const size = (s: number) => [0, 1, 2, 3].reduce((n, i) => n + ((s >> i) & 1), 0);

/** Where each subset sits: rows by size. */
function spots(n: number) {
  const out = new Map<number, [number, number]>();
  for (let k = 0; k <= n; k++) {
    const row = Array.from({ length: 1 << n }, (_, s) => s).filter((s) => size(s) === k);
    row.forEach((s, i) => out.set(s, [(i + 0.5) / row.length, k]));
  }
  return out;
}

export function CompleteTheFamily() {
  const [n, setN] = useState(4);
  const [family, setFamily] = useState<ReadonlySet<number>>(new Set([1, 6]));
  const at = useMemo(() => spots(n), [n]);
  const wants = useMemo(() => lacking(n, family), [n, family]);
  const done = wants.length === 0;
  const target = generated(n, [...family]);
  const draw = ({ ctx, x, y, narrow }: Pen) => {
    ctx.lineWidth = 1;
    for (const [s, [a, b]] of at) for (let i = 0; i < n; i++) {
      const t = at.get(s | (1 << i))!;
      if (s & (1 << i)) continue;
      const both = family.has(s) && family.has(s | (1 << i));
      ctx.strokeStyle = both ? INK.set : 'rgba(148,163,184,0.2)';
      ctx.beginPath();
      ctx.moveTo(x(a), y(b));
      ctx.lineTo(x(t[0]), y(t[1]));
      ctx.stroke();
    }
    const r = narrow ? 17 : 22;
    for (const [s, [a, b]] of at) {
      const [X, Y] = [x(a), y(b)];
      const inIt = family.has(s);
      const wanted = wants.some((w) => w.set === s);
      disc(ctx, X, Y, r, inIt ? INK.set : '#111827');
      ctx.strokeStyle = inIt ? INK.set : wanted ? INK.inner : INK.muted;
      ctx.lineWidth = wanted ? 3 : 1.2;
      ctx.setLineDash(wanted ? [5, 3] : []);
      ctx.beginPath();
      ctx.arc(X, Y, r, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      // The subset itself, as dots in a two by two box.
      for (let i = 0; i < n; i++) {
        const [dx, dy] = [(i % 2 ? 1 : -1) * r * 0.34, (i < 2 ? -1 : 1) * r * 0.34];
        const on = (s >> i) & 1;
        disc(ctx, X + dx, Y + dy, on ? r * 0.24 : r * 0.1, on ? (inIt ? '#0a0a1a' : INK.exact) : inIt ? 'rgba(10,10,26,0.5)' : INK.muted);
      }
    }
  };
  const tap = (px: number, py: number) => {
    let [best, d] = [-1, 0.09];
    for (const [s, [a, b]] of at) {
      const v = Math.hypot(px - a, (py - b) / (n + 1));
      if (v < d) [best, d] = [s, v];
    }
    if (best < 0) return;
    setFamily((old) => {
      const next = new Set(old);
      if (!next.delete(best)) next.add(best);
      return next;
    });
  };
  const w = wants[0];
  return (
    <DemoFrame>
      <Board view={[0, 1, -0.5, n + 0.5]} height={430} draw={draw} onTap={tap} label="All subsets of a few points, in rows by size" cursorStep={1 / 24} />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={done} onClick={() => setFamily(new Set([...family, ...wants.map((v) => v.set)]))}>Add what is missing</ActionButton>
          <ActionButton onClick={() => setFamily(new Set())}>Clear</ActionButton>
          <OptionGroup aria-label="Number of points" value={n} onValueChange={(v) => (setN(v), setFamily(new Set([...family].filter((s) => s <= everything(v)))))} options={[2, 3, 4].map((v) => ({ value: v, label: `${v} points` }))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={family.size} label="sets in your family" />
          <DemoStat value={target.length} label="once it is complete" />
          <DemoStat value={bell(n)} label={`complete families on ${n} points`} />
        </div>
        <DemoCallout>
          {done
            ? `Complete: this family is a sigma-algebra with ${several(family.size, 'set')}. Its smallest pieces are ${atomsOf(n, [...family]).map(show).join(', ')}, and every set in it is a union of those. The size is always a power of two.`
            : family.size === 0
              ? 'Tap sets to put them in your family. The empty set always has to be there.'
              : `Dashed rings are required and missing. ${w.kind === 'empty' ? 'The empty set always belongs.' : w.kind === 'complement' ? `${show(w.from[0])} is in, so its complement ${show(w.set)} must be too.` : `${show(w.from[0])} and ${show(w.from[1])} are in, so their union ${show(w.set)} must be too.`}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
