'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { crossingRule, cup, gluedGrid, shiftAt, total, type GluedGrid, type Rule } from '@/lib/algebraic-topology/cup';
import { keyOf } from '@/lib/algebraic-topology/simplicial';
import { arrow, Callout, disc, INK, Key, Legend, line, plural, signed, Stage } from '../shared/kit';

const KINDS: { id: GluedGrid['kind']; name: string }[] = [{ id: 'torus', name: 'Torus' }, { id: 'klein', name: 'Klein bottle' }, { id: 'projective', name: 'Projective plane' }];
const N = 5;
const COLOUR = [INK.hollow, INK.loop];
interface State { kind: GluedGrid['kind']; rules: [Rule, Rule] }
const fresh = (kind: GluedGrid['kind']): State => {
  const g = gluedGrid(kind, N);
  let [a, b] = [crossingRule(g, 'across'), crossingRule(g, 'up')];
  // A few changes at corners, so that the lines are not straight from the start.
  for (const [i, j] of [[4, 2], [4, 1], [3, 2]]) a = shiftAt(g.complex, a, g.name(i, j), 1);
  for (const [i, j] of [[1, 4], [2, 4]]) b = shiftAt(g.complex, b, g.name(i, j), 1);
  return { kind, rules: [a, b] };
};
/** Multiply two rules on edges, triangle by triangle. The sum over all triangles does not care how the rules are bent. */
export function CupOnTrianglesDemo() {
  const [s, setS] = useState<State>(() => fresh('torus'));
  const [pair, setPair] = useState<'ab' | 'ba' | 'aa' | 'bb'>('ab');
  const [bend, setBend] = useState<0 | 1>(0);
  const [cursor, setCursor] = useState<[number, number]>([2, 2]);
  const g = useMemo(() => gluedGrid(s.kind, N), [s.kind]);
  const c = g.complex;
  const two = s.kind !== 'torus';
  const read = (v: number) => (two ? ((v % 2) + 2) % 2 : v + 0);
  const [x, y] = [s.rules[pair[0] === 'a' ? 0 : 1], s.rules[pair[1] === 'a' ? 0 : 1]];
  const lit = cup(c, x, y).map(read);
  const sum = (p: string) => read(total(g, cup(c, s.rules[p[0] === 'a' ? 0 : 1], s.rules[p[1] === 'a' ? 0 : 1])));
  const now = sum(pair);
  const shift = (i: number, j: number, k = 1) => {
    const next = shiftAt(c, s.rules[bend], g.name(i, j), k);
    if (next.every((v) => Math.abs(v) <= 3)) setS({ ...s, rules: bend === 0 ? [next, s.rules[1]] : [s.rules[0], next] });
  };
  const box = (w: number, h: number) => {
    const k = Math.min(w - 60, h - 54) / N;
    return { k, X: (u: number) => w / 2 + k * (u - N / 2), Y: (v: number) => h / 2 - k * (v - N / 2) };
  };
  const value = (r: Rule, p: [number, number], q: [number, number]) => {
    const [a, b] = [g.name(...p), g.name(...q)];
    return read((a < b ? 1 : -1) * r[c.index[1].get(keyOf([Math.min(a, b), Math.max(a, b)]))!]);
  };
  const count = lit.filter(Boolean).length;
  return (
    <DemoFrame>
      <Stage
        label={`Two rules on ${c.sizes[1]} edges. Arrow keys choose a corner, space bends the chosen rule there.`}
        height={(w) => Math.min(520, Math.max(330, w * 0.62))}
        draw={(ctx, w, h) => {
          const { X, Y } = box(w, h);
          g.drawn.forEach((t) => {
            const v = two ? lit[t.face] : t.sign * lit[t.face];
            ctx.fillStyle = v > 0 ? 'rgba(45, 212, 191, 0.55)' : v < 0 ? 'rgba(251, 146, 60, 0.55)' : '#17152a';
            ctx.beginPath();
            t.corners.forEach(([a, b], i) => (i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b))));
            ctx.fill();
            t.corners.forEach((p, i) => { const q = t.corners[(i + 1) % 3]; line(ctx, X(p[0]), Y(p[1]), X(q[0]), Y(q[1]), 'rgba(148, 163, 184, 0.28)', 1); });
          });
          s.rules.forEach((r, which) => g.drawn.forEach((t) => {
            const sides = t.corners.map((p, i) => ({ p, q: t.corners[(i + 1) % 3] })).map(({ p, q }) => ({ v: Math.abs(value(r, p, q)), at: [(p[0] + q[0]) / 2 + (which ? 0.07 : -0.07) * (q[0] - p[0]) * (p[0] + p[1] > q[0] + q[1] ? -1 : 1), (p[1] + q[1]) / 2 + (which ? 0.07 : -0.07) * (q[1] - p[1]) * (p[0] + p[1] > q[0] + q[1] ? -1 : 1)] }));
            const top = sides.reduce((a, b) => (b.v > a.v ? b : a));
            if (!top.v) return;
            for (const o of sides) if (o !== top && o.v) line(ctx, X(top.at[0]), Y(top.at[1]), X(o.at[0]), Y(o.at[1]), COLOUR[which], 2 + 1.5 * o.v);
          }));
          for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) disc(ctx, X(i), Y(j), i === cursor[0] && j === cursor[1] ? 7 : 4, i === cursor[0] && j === cursor[1] ? COLOUR[bend] : INK.mute);
          const side = (x0: number, y0: number, x1: number, y1: number, colour: string) => arrow(ctx, X(x0), Y(y0), X(x1), Y(y1), colour, 2.5, 11);
          const [m, d] = [N / 2, 0.24];
          side(-d, m - 0.5, -d, m + 0.5, INK.space);
          if (s.kind === 'torus') side(N + d, m - 0.5, N + d, m + 0.5, INK.space);
          else side(N + d, m + 0.5, N + d, m - 0.5, INK.space);
          side(m - 0.5, -d, m + 0.5, -d, INK.twist);
          if (s.kind === 'projective') side(m + 0.5, N + d, m - 0.5, N + d, INK.twist);
          else side(m - 0.5, N + d, m + 0.5, N + d, INK.twist);
        }}
        pointer={{
          start: (px, py, w, h) => {
            const { k, X, Y } = box(w, h);
            const [i, j] = [Math.round((px - X(0)) / k), Math.round((Y(0) - py) / k)];
            if (i < 0 || j < 0 || i > N || j > N) return null;
            setCursor([i, j]);
            shift(i, j);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
          if (d) setCursor([Math.max(0, Math.min(N, cursor[0] + d[0])), Math.max(0, Math.min(N, cursor[1] + d[1]))]);
          else if (e.key === ' ' || e.key === 'Enter') shift(...cursor);
          else return;
          e.preventDefault();
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Surface" value={s.kind} onValueChange={(v) => setS(fresh(v))} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Product" value={pair} onValueChange={setPair} options={(['ab', 'ba', 'aa', 'bb'] as const).map((v) => ({ value: v, label: `${v[0]} ∪ ${v[1]}` }))} />
          <OptionGroup aria-label="A tap on a corner bends" value={bend} onValueChange={setBend} options={[{ value: 0, label: 'Tap bends a' }, { value: 1, label: 'Tap bends b' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { let r = s.rules[bend]; for (let i = 0; i < 6; i++) { const n = shiftAt(c, r, g.name(Math.floor(Math.random() * N), Math.floor(Math.random() * N)), Math.random() < 0.5 ? 1 : -1); if (n.every((v) => Math.abs(v) <= 2)) r = n; } setS({ ...s, rules: bend === 0 ? [r, s.rules[1]] : [s.rules[0], r] }); }}>Bend {bend ? 'b' : 'a'} at random</ActionButton>
          <ActionButton onClick={() => setS(fresh(s.kind))}>Start again</ActionButton>
        </div>
        <Legend><Key colour={COLOUR[0]}>rule a: edges crossed by this line</Key><Key colour={COLOUR[1]}>rule b</Key><Key colour={INK.fill}>product {two ? '1' : 'above 0'}</Key>{!two && <Key colour={INK.wrong}>product below 0</Key>}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(now)} label={`${pair[0]} ∪ ${pair[1]}, summed over all triangles${two ? ' in ℤ/2' : ''}`} tone="amber" />
          <DemoStat value={`${signed(sum('aa'))} ${signed(sum('ab'))} / ${signed(sum('ba'))} ${signed(sum('bb'))}`} label="all four products: aa, ab / ba, bb" />
        </div>
        <Callout>
          {plural(count, 'triangle')} {count === 1 ? 'is' : 'are'} lit now. Bend the lines and other triangles light up, but the sum stays {signed(now)}.{' '}
          {s.kind === 'torus' ? 'It counts, with signs, how often the two lines cross. Swapping a and b changes the sign, and a line can be moved off itself, so a ∪ a and b ∪ b are 0.' : s.kind === 'klein' ? 'Counting is modulo 2 here. One of the two lines runs across a flip and cannot be moved off itself.' : 'Counting is modulo 2 here. On this surface any two such lines meet, even a line and a bent copy of itself. Projective geometry has no parallels.'}
        </Callout>
        <DemoNote>Number the corners. On a triangle with corners u &lt; v &lt; w the product is the value of the first rule on the edge uv times the value of the second on vw. A tap adds 1 to the edges that arrive at a corner and takes 1 from those that leave it, which does not change the class of the rule.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
