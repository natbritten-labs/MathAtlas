'use client';

import React, { useMemo, useRef, useState } from 'react';
import { conjugate, cycleText, cycleType, cycles, fromCycles, inverse, parseCycles, permOrder, seeded, shuffled, sign, type Perm } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, SERIES, TextBox, alpha, count, ease, label, mark, useStill } from '../shared/kit';
import { Space } from '../shared/Space';

/** The ways of writing n as a sum, largest parts first. */
export function partitions(n: number, most = n): number[][] {
  if (n === 0) return [[]];
  const out: number[][] = [];
  for (let k = Math.min(n, most); k >= 1; k--) for (const rest of partitions(n - k, k)) out.push([k, ...rest]);
  return out;
}
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));
/** How many permutations have cycles of these lengths. */
export function classSize(type: readonly number[]): number {
  const n = type.reduce((a, b) => a + b, 0);
  let d = 1;
  for (const k of new Set(type)) {
    const m = type.filter((t) => t === k).length;
    d *= k ** m * factorial(m);
  }
  return factorial(n) / d;
}
const ofType = (type: readonly number[]): Perm => {
  let at = 0;
  return fromCycles(type.map((k) => Array.from({ length: k }, () => at++)), at);
};

/** Conjugating a permutation renames the numbers in its cycles, and the shape of the cycles is all that survives. */
export function RelabelledCycles() {
  const [n, setN] = useState(6);
  const types = useMemo(() => partitions(n), [n]);
  const [x, setX] = useState<Perm>(() => ofType([3, 2, 1]));
  const [g, setG] = useState<Perm>(() => fromCycles([[0, 3, 1], [2, 5]], 6));
  const [text, setText] = useState<[string | null, string | null]>([null, null]);
  const seed = useRef(11);
  const clock = useRef(1);
  const still = useStill();
  const y = conjugate(x, inverse(g));
  const type = cycleType(x);
  const at = types.findIndex((t) => t.join() === type.join());
  const loops = useMemo(() => cycles(x, true).sort((a, b) => b.length - a.length), [x]);
  const size = classSize(type);
  const total = factorial(n);
  const go = () => (clock.current = still ? 1 : 0);
  const typed = (which: 0 | 1, v: string) => {
    setText((t) => (which ? [t[0], v] : [v, t[1]]));
    const r = parseCycles(v, n);
    if ('error' in r) return;
    (which ? setG : setX)(fromCycles(r.cycles, n));
    go();
  };
  const errors = text.map((t) => {
    if (t === null) return null;
    const r = parseCycles(t, n);
    return 'error' in r ? r.error : null;
  });
  const [H, split] = [470, 290];

  return (
    <DemoFrame>
      <Space
        still
        height={H}
        label={`The permutation ${cycleText(x)}, and the same rings with every number i replaced by g(i), which is ${cycleText(y)}. Below, the ${types.length} shapes that a permutation of ${n} things can have.`}
        frame={(dt) => {
          if (clock.current >= 1) return false;
          clock.current = Math.min(1, clock.current + dt / 1.4);
          return true;
        }}
        draw={(ctx, { width: w }) => {
          // Rings of x above, rings of g⁻¹xg below, and each number travelling from one to the other.
          const weight = (l: readonly number[]) => (l.length === 1 ? 1.2 : l.length + 0.6);
          const all = loops.reduce((s, l) => s + weight(l), 0);
          let left = 8;
          const unit = (w - 16) / all;
          const spots: { i: number; x: number; y: number }[] = [];
          const r0 = Math.min(13, unit * 0.52);
          for (const row of [0, 1]) {
            left = 8;
            const cy = row ? 212 : 82;
            loops.forEach((l, k) => {
              const share = weight(l) * unit;
              const cx = left + share / 2;
              const R = l.length === 1 ? 0 : Math.min(42, share / 2 - r0 - 2);
              const c = SERIES[k % SERIES.length];
              if (R > 0) {
                ctx.strokeStyle = alpha(c, 0.8);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, R, 0, 2 * Math.PI);
                ctx.stroke();
              }
              l.forEach((v, j) => {
                const a = -Math.PI / 2 + (j / l.length) * 2 * Math.PI;
                const [px, py] = [cx + R * Math.cos(a), cy + R * Math.sin(a)];
                if (R > 0) {
                  // An arrowhead halfway to the next bead.
                  const m = a + Math.PI / l.length;
                  const [ax, ay, ux, uy] = [cx + R * Math.cos(m), cy + R * Math.sin(m), -Math.sin(m), Math.cos(m)];
                  ctx.fillStyle = c;
                  ctx.beginPath();
                  ctx.moveTo(ax + 5 * ux, ay + 5 * uy);
                  ctx.lineTo(ax - 3 * ux - 4 * uy, ay - 3 * uy + 4 * ux);
                  ctx.lineTo(ax - 3 * ux + 4 * uy, ay - 3 * uy - 4 * ux);
                  ctx.fill();
                }
                if (!row) spots.push({ i: v, x: px, y: py });
                ctx.fillStyle = row ? '#334155' : c;
                ctx.beginPath();
                ctx.arc(px, py, r0, 0, 2 * Math.PI);
                ctx.fill();
                if (!row) mark(ctx, String(v + 1), px, py + 0.5, Math.min(14, r0 * 1.15));
              });
              left += share;
            });
          }
          // Beads g(i) arrive below the beads i.
          const t = ease(clock.current);
          loops.flat().forEach((v, j) => {
            const s = spots[j];
            const start = 82;
            const c = SERIES[loops.findIndex((l) => l.includes(v)) % SERIES.length];
            const yy = s.y + (212 - start) * t;
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(s.x, yy, r0, 0, 2 * Math.PI);
            ctx.fill();
            mark(ctx, String((t < 0.5 ? v : g[v]) + 1), s.x, yy + 0.5, Math.min(14, r0 * 1.15));
          });
          label(ctx, 'x', 10, 16, INK.a, 'left', 'italic 700 17px ui-serif, Georgia, serif');
          label(ctx, 'every number i becomes g(i)', w / 2, 147, INK.b, 'center', '12px ui-sans-serif, system-ui, sans-serif');
          label(ctx, 'g^{−1}xg', 10, 156, INK.result, 'left', 'italic 700 15px ui-serif, Georgia, serif');
          // Shapes, with how common each is.
          label(ctx, 'share of all permutations with each shape', 10, split + 6, INK.dim, 'left', '12px ui-sans-serif, system-ui, sans-serif');
          const u = (w - 16) / types.length;
          const most = Math.max(...types.map(classSize)) / total;
          types.forEach((ty, i) => {
            const s = classSize(ty) / total;
            const hgt = Math.max(1.5, 74 * (s / most));
            ctx.fillStyle = i === at ? INK.chosen : 'rgba(148, 163, 184, 0.4)';
            ctx.fillRect(8 + i * u + 1, split + 94 - hgt, u - 2, hgt);
            // The shape itself, one row of boxes for each cycle.
            const b = Math.min(7, (u - 3) / Math.max(...types.map((q) => q[0])), 66 / n);
            ty.forEach((len, r) => {
              ctx.fillStyle = i === at ? INK.home : 'rgba(148, 163, 184, 0.75)';
              for (let q = 0; q < len; q++) ctx.fillRect(8 + i * u + 1.5 + q * b, split + 102 + r * b, b - 0.8, b - 0.8);
            });
          });
        }}
        onTap={(px, py, { width: w }) => {
          if (py < split) return;
          const i = Math.floor(((px - 8) / (w - 16)) * types.length);
          if (i < 0 || i >= types.length) return;
          setX(ofType(types[i]));
          setText([null, text[1]]);
          go();
        }}
        onKey={(k) => {
          if (k !== 'ArrowLeft' && k !== 'ArrowRight') return false;
          setX(ofType(types[Math.max(0, Math.min(types.length - 1, at + (k === 'ArrowRight' ? 1 : -1)))]));
          setText([null, text[1]]);
          go();
          return true;
        }}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextBox label="x, in cycles" value={text[0] ?? cycleText(x)} onChange={(v) => typed(0, v)} error={errors[0]} />
          <TextBox label="g, in cycles" value={text[1] ?? cycleText(g)} onChange={(v) => typed(1, v)} error={errors[1]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            setG(shuffled(n, seeded(seed.current++)));
            setText([text[0], null]);
            go();
          }}>Another g</ActionButton>
          <ActionButton onClick={() => {
            setX(shuffled(n, seeded(100 + seed.current++)));
            setText([null, text[1]]);
            go();
          }}>Another x</ActionButton>
        </div>
        <LabeledSlider label="Numbers to permute" value={n} min={3} max={9} onValueChange={(v) => {
          setN(v);
          setX(ofType(partitions(v)[1] ?? [v]));
          setG(shuffled(v, seeded(v)));
          setText([null, null]);
        }} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={types.length} label="shapes, so classes" />
          <DemoStat value={count(size)} label={`of ${count(total)} permutations have this shape`} />
          <DemoStat value={`${permOrder(x)}, ${sign(x) === 1 ? 'even' : 'odd'}`} label="order and parity, the same for both" />
        </div>
        <DemoCallout>
          <strong className="font-mono">{cycleText(x)}</strong> becomes <strong className="font-mono">{cycleText(y)}</strong>. The rings have not changed, only the numbers on them. So two permutations are conjugate in S<sub>{n}</sub> exactly when their cycles have the same lengths. Tap a shape to try it.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
