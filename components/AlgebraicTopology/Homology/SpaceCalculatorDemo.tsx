'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { eulerOf, groupName, homology, lensComplex, product, projectiveComplex, sphereComplex, suspend, wedge, withCoefficients, wordComplex, type ChainComplex } from '@/lib/algebraic-topology/algebra';
import { arrow, Callout, disc, INK, Key, label, Legend, low, signed, SMALL, Stage } from '../shared/kit';

const BLOCKS: { id: string; name: string; c: ChainComplex }[] = [
  { id: 's1', name: 'S¹', c: sphereComplex(1) },
  { id: 's2', name: 'S²', c: sphereComplex(2) },
  { id: 's3', name: 'S³', c: sphereComplex(3) },
  { id: 't2', name: 'T²', c: wordComplex(2, [[1, 2, -1, -2]]) },
  { id: 'g2', name: 'Two handles', c: wordComplex(4, [[1, 2, -1, -2, 3, 4, -3, -4]]) },
  { id: 'k', name: 'Klein bottle', c: wordComplex(2, [[1, 2, 1, -2]]) },
  { id: 'p2', name: 'ℝP²', c: projectiveComplex(2) },
  { id: 'p3', name: 'ℝP³', c: projectiveComplex(3) },
  { id: 'l3', name: 'L(3)', c: lensComplex(3) },
];
interface Made { name: string; c: ChainComplex; simple: boolean }
const start = (id: string): Made => { const b = BLOCKS.find((x) => x.id === id)!; return { name: b.name, c: b.c, simple: true }; };
const COEFFICIENTS = [{ value: 0, label: 'ℤ' }, { value: 2, label: 'ℤ/2' }, { value: 3, label: 'ℤ/3' }];
const wrap = (m: Made) => (m.simple ? m.name : `(${m.name})`);
/** Build spaces by multiplying, joining and suspending, and read off their homology. */
export function SpaceCalculatorDemo() {
  const [past, setPast] = useState<Made[]>(() => {
    const [a, b] = [start('p2'), start('p2')];
    return [a, { name: 'ℝP² × ℝP²', c: product(a.c, b.c), simple: false }];
  });
  const [block, setBlock] = useState('p2');
  const [m, setM] = useState(0);
  const now = past[past.length - 1];
  const groups = useMemo(() => {
    const h = homology(now.c);
    return m ? withCoefficients(h, m) : h;
  }, [now, m]);
  const other = start(block);
  const big = (sizes: number[]) => sizes.reduce((a, b) => a + b, 0) > 2500 || sizes.length > 12;
  const push = (next: Made) => {
    if (!big(next.c.sizes) && next.name.length < 80) setPast([...past, next]);
  };
  const cells = now.c.sizes.reduce((a, b) => a + b, 0);
  const others = other.c.sizes.reduce((a, b) => a + b, 0);
  const full = now.c.sizes.length > 11 || now.name.length > 60;
  const most = Math.max(4, ...groups.map((g) => g.rank + g.torsion.length));
  return (
    <DemoFrame>
      <Stage
        label={`Homology of ${now.name}: ${groups.map(groupName).join(', ')}`}
        height={(w) => Math.min(520, Math.max(400, w * 0.6))}
        draw={(ctx, w, h) => {
          const n = groups.length;
          const wide = Math.min(112, (w - 24) / n);
          const x0 = (w - wide * n) / 2;
          const base = h - 48;
          const half = Math.round(h * 0.56);
          const unit = Math.min(34, (base - half - 26) / most);
          label(ctx, now.name, w / 2, 24, INK.law, 'center', `600 ${now.name.length * 10 > w ? 12 : 17}px ui-sans-serif, system-ui`);
          // The cells, one column for each dimension, and what their boundaries hit.
          const sizes = now.c.sizes;
          const spot = (k: number, i: number): [number, number] => [x0 + (k + 0.5) * wide, 50 + ((half - 62) * (i + 0.5)) / sizes[k]];
          const links = now.c.d.flatMap((cols, k) => cols.flatMap((c, i) => [...c].map(([r, v]) => ({ k, i, r, v }))));
          for (const { k, i, r, v } of links) {
            const [[x, y], [X, Y]] = [spot(k, i), spot(k - 1, r)];
            const l = Math.hypot(X - x, Y - y);
            const at = (t: number): [number, number] => [x + (t * (X - x)) / l, y + (t * (Y - y)) / l];
            const colour = Math.abs(v) > 1 ? INK.twist : INK.mute;
            ctx.globalAlpha = links.length > 60 ? 0.35 : 1;
            arrow(ctx, ...at(9), ...at(l - 9), colour, 1.6);
            ctx.globalAlpha = 1;
            if (links.length < 16 && wide > 44) label(ctx, signed(v), ...at(l * 0.5 - 2), colour, 'center', SMALL);
          }
          sizes.forEach((s, k) => {
            for (let i = 0; i < s; i++) disc(ctx, ...spot(k, i), Math.max(1.5, Math.min(6, (half - 62) / s / 2.6)), INK.law);
          });
          groups.forEach((g, k) => {
            const x = x0 + k * wide;
            const blocks = [...Array.from({ length: g.rank }, () => 0), ...g.torsion];
            blocks.forEach((t, i) => {
              ctx.fillStyle = t ? INK.twist : k === 0 ? INK.space : k % 2 ? INK.loop : INK.hollow;
              ctx.fillRect(x + 4, base - (i + 1) * unit + 1, wide - 8, unit - 2);
              if (t && unit > 11 && wide > 26) {
                ctx.fillStyle = '#1b0b2e';
                ctx.font = `600 ${Math.min(15, unit * 0.8)}px ui-sans-serif, system-ui`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(t), x + wide / 2, base - (i + 0.5) * unit);
              }
            });
            ctx.fillStyle = INK.axis;
            ctx.fillRect(x + 4, base, wide - 8, 1.5);
            label(ctx, `H${low(k)}`, x + wide / 2, base + 16, INK.text, 'center', SMALL);
            label(ctx, String(now.c.sizes[k]), x + wide / 2, base + 34, INK.dim, 'center', SMALL);
          });
        }}
      />
      <DemoControls>
        <p className="text-xs text-muted-foreground">The next piece</p>
        <OptionGroup aria-label="The next piece" value={block} onValueChange={setBlock} options={BLOCKS.map((b) => ({ value: b.id, label: b.name }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={full || cells * others > 2500 || now.c.sizes.length + other.c.sizes.length > 12} onClick={() => push({ name: `${wrap(now)} × ${other.name}`, c: product(now.c, other.c), simple: false })}>Multiply by {other.name}</ActionButton>
          <ActionButton disabled={full} onClick={() => push({ name: `${wrap(now)} ∨ ${other.name}`, c: wedge(now.c, other.c), simple: false })}>Join {other.name} at a point</ActionButton>
          <ActionButton disabled={full} onClick={() => push({ name: `Σ${wrap(now)}`, c: suspend(now.c), simple: true })}>Suspend</ActionButton>
          <ActionButton onClick={() => setPast([other])}>Begin with {other.name}</ActionButton>
          <ActionButton disabled={past.length < 2} onClick={() => setPast(past.slice(0, -1))}>Undo</ActionButton>
        </div>
        <OptionGroup aria-label="Coefficients" value={m} onValueChange={setM} options={COEFFICIENTS.map((c) => ({ value: c.value, label: `Count in ${c.label}` }))} />
        <Legend><Key colour={INK.law} dot>a cell</Key><Key colour={INK.mute}>an arrow to each cell its boundary runs over, with the number of times</Key><Key colour={INK.loop}>free parts, odd dimension</Key><Key colour={INK.hollow}>free parts, even dimension</Key><Key colour={INK.twist}>cyclic parts with their order</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(eulerOf(now.c.sizes))} label="Euler characteristic, from the numbers of cells, which stand at the bottom" tone="amber" />
          <DemoStat value={cells} label="cells in the machine’s copy of the space" />
        </div>
        <p className="break-words font-mono text-sm text-foreground">{groups.map((g, k) => <span key={k} className="mr-4 inline-block">H{low(k)} = {groupName(g)}</span>)}</p>
        <Callout>Joining at a point adds the groups above dimension 0. Suspending moves them up by one. Multiplying mixes them, and two cyclic parts whose orders have a common factor meet twice: once where you expect them and once more, one dimension higher.</Callout>
        <DemoNote>Each column holds the cells of one dimension, and the bars below it what is left of them. Suspending pinches the space to a point at the top and at the bottom of a cylinder. L(3) is the lens space L(3, 1). Everything is worked out from the boundary matrices in whole numbers. With counting in ℤ/2 or ℤ/3 the groups follow by the universal coefficient theorem.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
