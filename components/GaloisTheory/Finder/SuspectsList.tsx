'use client';

import { useCallback, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, OptionGroup } from '@/components/shared/DemoControls';
import { deg, primitive, showP, type Rat } from '@/lib/galois/exact';
import { findGroup, primesUpTo, splitting, transitive, typeShares, type Finding } from '@/lib/galois/finder';
import { cycleType } from '@/lib/group-theory/perm';
import { BOLD, Callout, clamp, Examples, fade, INK, Key, label, LabeledSlider, Legend, line, ROOTS, Row, Rows, SMALL, Stage, usePoly } from '../shared/kit';

const PRIMES = primesUpTo(4000);
const PRESETS = ['x^4 - 2', 'x^4 + 1', 'x^4 + 8x + 12', 'x^4 - x - 1', 'x^5 - 5x + 12', 'x^5 + 20x + 16', 'x^5 - 2', 'x^5 - x - 1', 'x^3 - 3x + 1'];
const check = (p: Rat[]) => {
  if (deg(p) < 3) return 'Use degree 3, 4 or 5.';
  const g = findGroup(p);
  if ('error' in g) return g.error;
  return g.factors.length > 1 || g.degree < deg(p) ? 'This one splits over the fractions. Use a polynomial that does not.' : null;
};
const TYPES: Record<number, string[]> = { 3: ['1+1+1', '2+1', '3'], 4: ['1+1+1+1', '2+1+1', '2+2', '3+1', '4'], 5: ['1+1+1+1+1', '2+1+1+1', '2+2+1', '3+1+1', '3+2', '4+1', '5'] };
export function SuspectsList() {
  const poly = usePoly(PRESETS[0], 5, useCallback(check, []));
  const [count, setCount] = useState(40);
  const n = deg(poly.p);
  const rows = useMemo(() => splitting(primitive(poly.p), PRIMES), [poly.p]);
  const truth = useMemo(() => findGroup(poly.p) as Finding, [poly.p]);
  const good = rows.filter((r) => r.type);
  const used = good.slice(0, count);
  const seen = new Map<string, number>();
  used.forEach((r) => seen.set(r.type!, (seen.get(r.type!) ?? 0) + 1));
  const suspects = useMemo(() => transitive(n).map((s) => ({ ...s, shares: new Map(typeShares(s.perms).map((t) => [t.type, t.share])) })), [n]);
  const out = (s: (typeof suspects)[number]) => [...seen.keys()].find((t) => !s.shares.has(t));
  const left = suspects.filter((s) => !out(s));
  const [pick, setPick] = useState('D_{4}');
  const shown = suspects.find((s) => s.name === pick) ?? left[left.length - 1];
  const gap = (s: (typeof suspects)[number]) => TYPES[n].reduce((d, t) => d + ((seen.get(t) ?? 0) / used.length - (s.shares.get(t) ?? 0)) ** 2, 0);
  const best = [...left].sort((a, b) => gap(a) - gap(b))[0];
  const first = (s: (typeof suspects)[number]) => { const r = used.find((q) => !s.shares.has(q.type!)); return r ? `${r.type} appears at ${r.p}, and no member does that` : ''; };
  return (
    <DemoFrame>
      <Stage height={(w) => (w < 600 ? 400 : 430)} label={`Splitting types of ${showP(poly.p)} at ${used.length} primes`} draw={(ctx, w, h) => {
        const types = TYPES[n];
        label(ctx, 'the first primes, each with its splitting', 10, 13, INK.dim, 'left', SMALL);
        const cols = Math.floor((w - 16) / 30);
        used.slice(0, cols * 3).forEach((r, i) => {
          const [x, y] = [8 + (i % cols) * 30, 26 + Math.floor(i / cols) * 30];
          const k = types.indexOf(r.type!);
          ctx.fillStyle = fade(ROOTS[k], 0.85);
          ctx.fillRect(x, y, 27, 27);
          ctx.save();
          ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
          ctx.fillStyle = '#0a0a1a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(r.p), x + 13.5, y + 14);
          ctx.restore();
        });
        const [top, bottom, left0, right] = [158, h - 34, 44, w - 10];
        const Y = (v: number) => bottom - (bottom - top) * clamp(v, 0, 1);
        label(ctx, 'share of the primes', 8, 136, INK.dim, 'left', SMALL);
        for (const v of [0, 0.25, 0.5, 0.75, 1]) { line(ctx, left0, Y(v), right, Y(v), v ? INK.grid : INK.axis); label(ctx, `${v * 100}%`, left0 - 5, Y(v), INK.dim, 'right', SMALL); }
        const step = (right - left0) / types.length;
        types.forEach((t, k) => {
          const x = left0 + step * k;
          const share = (seen.get(t) ?? 0) / Math.max(1, used.length);
          ctx.fillStyle = fade(ROOTS[k], 0.85);
          ctx.fillRect(x + step * 0.18, Y(share), step * 0.64, bottom - Y(share));
          const want = shown.shares.get(t) ?? 0;
          line(ctx, x + step * 0.04, Y(want), x + step * 0.96, Y(want), INK.exact, 2.5, want ? [] : [3, 4]);
          label(ctx, w < 600 && t.length > 7 ? `1×${t.split('+').length}` : t, x + step / 2, bottom + 12, ROOTS[k], 'center', step < 50 ? SMALL : BOLD);
        });
        label(ctx, 'degrees of the pieces', (left0 + right) / 2, h - 8, INK.dim, 'center', SMALL);
      }} />
      <Legend>
        <Key colour={ROOTS[0]}>bars: what the primes show</Key>
        <Key colour={INK.exact}>white marks: what {shown.name.replace(/[_{}]/g, '')} would give in the long run</Key>
      </Legend>
      <DemoControls>
        {poly.field('A polynomial of degree 3, 4 or 5 that does not split')}
        <Examples items={PRESETS} onPick={poly.set} />
        <LabeledSlider label="Primes to look at" value={count} min={1} max={500} onValueChange={setCount} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Compare with</span>
          <OptionGroup aria-label="Suspect" value={shown.name} onValueChange={setPick} options={suspects.map((s) => ({ value: s.name, label: s.name }))} />
        </div>
        <Rows>
          {suspects.map((s) => { const no = out(s); return <Row key={s.name} name={`${s.name}, ${s.perms.length} members`} tone={no ? 'bad' : 'good'}>{no ? `Ruled out: ${first(s)}.` : 'Still possible.'}</Row>; })}
        </Rows>
        <Callout>
          {left.length === 1 ? <><strong>Only {left[0].name} is left.</strong> That settles it: the group of this equation is {left[0].name}.</>
            : <><strong>{left.length} suspects are left</strong>, and {best.name} fits the shares best. {best.name === truth.name ? '' : 'More primes may change that. '}Primes can rule a suspect out for good, but a smaller group inside a larger one is never proved by shares alone.</>}
        </Callout>
        <p className="text-xs text-muted-foreground">
          The exact method in the finder above says {truth.name.replace(/[_{}]/g, '')}. Left out here: primes that divide the discriminant or the first coefficient. The largest cycle type of the group has rings of {cycleType(truth.perms.reduce((a, b) => (cycleType(b)[0] > cycleType(a)[0] ? b : a))).join(' + ')}.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
