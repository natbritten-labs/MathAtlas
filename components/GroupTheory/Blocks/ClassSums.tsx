'use client';

import React, { useMemo, useState } from 'react';
import { alternating, dihedral, group, projectiveSpecialLinear, specialLinear } from '@/lib/group-theory/catalogue';
import { classes, normalSubgroups, orders, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { classUnions } from '@/lib/group-theory/routes';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, ToggleButton, alpha, count, label, line, listed, mark, several, shade } from '../shared/kit';
import { GraphView, arrowsOf } from '../shared/GraphView';
import { Space } from '../shared/Space';

const CHOICES: { name: string; make: () => FiniteGroup }[] = [
  { name: 'A_4', make: () => alternating(4) },
  { name: 'S_4', make: () => group('S_4') },
  { name: 'SL(2, 3)', make: () => specialLinear(3) },
  { name: 'D_9', make: () => dihedral(9) },
  { name: 'A_5', make: () => group('A_5') },
  { name: 'S_5', make: () => group('S_5') },
  { name: 'PSL(2, 7)', make: () => projectiveSpecialLinear(7) },
];
const made = new Map<string, FiniteGroup>();
const groupOf = (name: string) => {
  let G = made.get(name);
  if (!G) made.set(name, (G = CHOICES.find((c) => c.name === name)!.make()));
  return G;
};

/** A normal subgroup is a union of whole classes. Try every union and see which sizes are possible. */
export function ClassSums() {
  const [name, setName] = useState('A_5');
  const G = groupOf(name);
  const cs = classes(G);
  const [mask, setMask] = useState(0b1011);
  const unions = useMemo(() => classUnions(G, normalSubgroups(G)), [G]);
  const now = unions.find((u) => u.mask === (mask | 1)) ?? unions[0];
  const colour = (i: number) => (i === 0 ? INK.home : shade(i - 1, Math.max(6, cs.length - 1)));
  const classOf = useMemo(() => {
    const out = new Int32Array(G.n);
    cs.forEach((c, i) => c.forEach((x) => (out[x] = i)));
    return out;
  }, [G, cs]);
  const divisors = Array.from({ length: G.n }, (_, i) => i + 1).filter((d) => G.n % d === 0);
  const fits = unions.filter((u) => u.divides);
  const normal = unions.filter((u) => u.subgroup);
  const o = orders(G);
  const links = useMemo(() => arrowsOf(G, G.gens), [G]);
  // Unions of one size stand on top of one another.
  const columns = useMemo(() => {
    const m = new Map<number, typeof unions>();
    unions.forEach((u) => m.set(u.size, [...(m.get(u.size) ?? []), u]));
    return [...m].map(([size, us]) => ({ size, us: [...us].sort((a, b) => Number(b.subgroup) - Number(a.subgroup)) }));
  }, [unions]);
  const tallest = Math.max(...columns.map((c) => c.us.length));
  const lay = (w: number, h: number) => {
    const [x0, x1] = [16, w - 16];
    const r = Math.max(2.4, Math.min(8, (h - 150) / tallest / 2, (x1 - x0) / 46));
    return { X: (v: number) => x0 + ((x1 - x0) * v) / G.n, r, base: h - 92 };
  };
  const chosen = cs.flatMap((c, i) => (now.mask & (1 << i) ? [{ i, size: c.length }] : []));

  return (
    <DemoFrame>
      <div className="grid gap-px bg-white/10 md:grid-cols-2">
        <Space
          still
          height={400}
          label={`All ${unions.length} unions of classes by size. ${fits.length} have a size that divides ${G.n}. The chosen one has ${now.size} elements.`}
          draw={(ctx, { width: w, height: h }) => {
            const { X, r, base } = lay(w, h);
            const FONT = '12px ui-sans-serif, system-ui, sans-serif';
            label(ctx, 'every union of classes that includes e, by size', 16, 16, INK.dim, 'left', FONT);
            for (const d of divisors) {
              line(ctx, X(d), 32, X(d), base + 6, alpha(INK.b, 0.35));
              if (d === G.n || X(d) - X(divisors[divisors.indexOf(d) - 1] ?? -99) > 17) label(ctx, String(d), X(d), base + 18, INK.b, 'center', FONT);
            }
            label(ctx, `sizes that divide ${G.n}`, 16, base + 36, INK.b, 'left', FONT);
            for (const { size, us } of columns) us.forEach((u, k) => {
              const [x, y] = [X(size), base - r - 2 * r * k];
              ctx.fillStyle = u.subgroup ? INK.chosen : u.divides ? INK.bad : INK.idle;
              ctx.beginPath();
              ctx.arc(x, y, u.subgroup ? r + 1.5 : r * 0.85, 0, 2 * Math.PI);
              ctx.fill();
              if (u === now) {
                ctx.strokeStyle = INK.home;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(x, y, r + 4, 0, 2 * Math.PI);
                ctx.stroke();
              }
            });
            // The chosen classes laid end to end.
            let at = 0;
            for (const { i, size } of chosen) {
              const [a, b] = [X(at), X(at + size)];
              ctx.fillStyle = colour(i);
              ctx.fillRect(a, h - 40, Math.max(1.5, b - a - 1), 26);
              if (b - a > 16) mark(ctx, String(size), (a + b) / 2, h - 27, 13);
              at += size;
            }
            ctx.strokeStyle = INK.muted;
            ctx.lineWidth = 1;
            ctx.strokeRect(X(0), h - 40, X(G.n) - X(0), 26);
          }}
          onTap={(x, y, { width: w, height: h }) => {
            const { X, r, base } = lay(w, h);
            let best: number | null = null;
            let d = 18;
            for (const { size, us } of columns) us.forEach((u, k) => {
              const q = Math.hypot(X(size) - x, base - r - 2 * r * k - y);
              if (q < d) [best, d] = [u.mask, q];
            });
            if (best !== null) setMask(best);
          }}
        />
        <GraphView
          id={name}
          n={G.n}
          links={links}
          twoWay={G.gens.map((g) => times(G, g, g) === 0)}
          height={400}
          label={`The Cayley diagram of ${name}, with the ${now.size} chosen elements lit.`}
          colour={(i) => (now.mask & (1 << classOf[i]) ? colour(classOf[i]) : '#334155')}
          size={(i) => (now.mask & (1 << classOf[i]) ? 1.3 : 0.6)}
          look={() => ({ opacity: 0.35 })}
          onTap={(i) => setMask(now.mask ^ (classOf[i] ? 1 << classOf[i] : 0))}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Group" options={CHOICES.map((c) => ({ value: c.name, label: <MathText>{c.name}</MathText> }))} value={name} onValueChange={(v) => {
          setName(v);
          setMask(0b11);
        }} />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Classes to put together, by size (e is always in)</p>
          <div className="flex flex-wrap gap-2">
            {cs.map((c, i) => i > 0 && (
              <ToggleButton key={i} pressed={!!(now.mask & (1 << i))} onPressedChange={() => setMask(now.mask ^ (1 << i))}>
                <span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: colour(i) }} />{c.length} of order {o[c[0]]}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            const all = [...fits].sort((a, b) => a.size - b.size);
            setMask(all[(all.indexOf(now) + 1) % all.length].mask);
          }}>Next size that divides {G.n}</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(unions.length)} label="unions to try" />
          <DemoStat value={fits.length} label={`with a size that divides ${G.n}`} />
          <DemoStat value={normal.length} label="that are normal subgroups" />
        </div>
        <DemoCallout>
          <span className="block">
            {chosen.map((c) => c.size).join(' + ')} = <strong>{now.size}</strong>.{' '}
            {now.size === 1 ? 'Only the identity, which is always a normal subgroup.' : now.size === G.n ? 'That is the whole group.' : now.subgroup ? `It divides ${G.n}, and these elements do form a normal subgroup.` : now.divides ? `It divides ${G.n}, but these elements are not closed under multiplication.` : `It does not divide ${G.n}, so by Lagrange this cannot be a subgroup.`}
          </span>
          {normal.length === 2 ? (fits.length === 2 ? <>No sum but 1 and {G.n} divides {G.n}. That settles it by arithmetic: this group is <strong>simple</strong>.</> : <>This group is <strong>simple</strong>. {several(fits.length - 2, 'other union has', 'other unions have')} a size that divides {G.n}, but none of them is closed.</>)
            : <>It is not simple: it has normal subgroups of {normal.length === 3 ? 'order' : 'orders'} {listed(normal.map((u) => u.size).filter((v) => v > 1 && v < G.n).sort((a, b) => a - b))}.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
