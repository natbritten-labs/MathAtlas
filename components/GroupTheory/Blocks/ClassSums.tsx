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
  // One row for each union, from the smallest to the largest.
  const rows = useMemo(() => [...unions].sort((x, y) => x.size - y.size || x.mask - y.mask), [unions]);
  const lay = (w: number, h: number) => {
    const [x0, x1, top] = [12, w - 34, 34];
    return { X: (v: number) => x0 + ((x1 - x0) * v) / G.n, top, tall: (h - 44 - top) / rows.length, base: h - 44 };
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
            const { X, top, tall, base } = lay(w, h);
            const FONT = '12px ui-sans-serif, system-ui, sans-serif';
            label(ctx, 'every union of classes that includes e, one to a row', 12, 16, INK.dim, 'left', FONT);
            const gap = tall > 9 ? 2 : tall > 6 ? 1 : 0.5;
            rows.forEach((u, k) => {
              const y = top + k * tall;
              const on = u === now;
              ctx.globalAlpha = on || u.divides ? 1 : 0.4;
              let at = 0;
              cs.forEach((c, i) => {
                if (!(u.mask & (1 << i))) return;
                ctx.fillStyle = colour(i);
                ctx.fillRect(X(at), y + gap / 2, Math.max(1.5, X(at + c.length) - X(at) - 1), tall - gap);
                if (on && tall > 13 && X(c.length) - X(0) > 18) mark(ctx, String(c.length), (X(at) + X(at + c.length)) / 2, y + tall / 2, 12);
                at += c.length;
              });
              ctx.globalAlpha = 1;
              if (on || tall >= 12) label(ctx, String(u.size), w - 6, y + tall / 2, u.subgroup ? INK.chosen : u.divides ? INK.bad : on ? INK.home : INK.dim, 'right', `${on || u.divides ? '700 ' : ''}${FONT}`);
            });
            // A row that ends on one of these lines has a size that divides the order.
            let last = -99;
            for (const d of divisors) {
              line(ctx, X(d), top - 4, X(d), base + 5, alpha(INK.b, 0.75));
              if (X(d) - last < 17) continue;
              label(ctx, String(d), X(d), base + 14, INK.b, 'center', FONT);
              last = X(d);
            }
            label(ctx, `sizes that divide ${G.n}`, 12, base + 33, INK.b, 'left', FONT);
            const k = rows.indexOf(now);
            ctx.strokeStyle = INK.home;
            ctx.lineWidth = 2;
            ctx.strokeRect(X(0) - 2, top + k * tall - 1, X(now.size) - X(0) + 3, tall + 2);
          }}
          onTap={(_, y, { width: w, height: h }) => {
            const { top, tall } = lay(w, h);
            const k = Math.floor((y - top) / tall);
            if (rows[k]) setMask(rows[k].mask);
          }}
          onKey={(key) => {
            if (key !== 'ArrowDown' && key !== 'ArrowUp') return false;
            setMask((rows[rows.indexOf(now) + (key === 'ArrowDown' ? 1 : -1)] ?? now).mask);
            return true;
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
            {chosen.length > 1 && `${chosen.map((c) => c.size).join(' + ')} = `}<strong>{now.size}</strong>.{' '}
            {now.size === 1 ? 'Only the identity, which is always a normal subgroup.' : now.size === G.n ? 'That is the whole group.' : now.subgroup ? `It divides ${G.n}, and these elements do form a normal subgroup.` : now.divides ? `It divides ${G.n}, but these elements are not closed under multiplication.` : `It does not divide ${G.n}, so by Lagrange this cannot be a subgroup.`}
          </span>
          {normal.length === 2 ? (fits.length === 2 ? <>No sum but 1 and {G.n} divides {G.n}. That settles it by arithmetic: this group is <strong>simple</strong>.</> : <>This group is <strong>simple</strong>. {several(fits.length - 2, 'other union has', 'other unions have')} a size that divides {G.n}, but none of them is closed.</>)
            : <>It is not simple: it has normal subgroups of {normal.length === 3 ? 'order' : 'orders'} {listed(normal.map((u) => u.size).filter((v) => v > 1 && v < G.n).sort((a, b) => a - b))}.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
