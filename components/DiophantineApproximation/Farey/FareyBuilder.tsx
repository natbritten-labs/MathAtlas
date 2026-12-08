'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { farey, fareyLength, newInFarey, neighboursUnimodular, type SmallFraction } from '@/lib/diophantine/farey';
import { INK, label, useCanvas } from '../shared/canvas';

/**
 * Farey sequences built level by level. Fₙ is every reduced fraction in [0, 1] with denominator at
 * most n. Going from Fₙ₋₁ to Fₙ, each new fraction p/n appears between two neighbours a/b and c/d as
 * their mediant (a + c)/(b + d), and neighbours always satisfy bc − ad = 1.
 */

const N_MAX = 40;

export function FareyBuilder() {
  const [n, setN] = useState(5);
  const seq = useMemo(() => farey(n), [n]);
  const fresh = useMemo(() => (n === 1 ? [] : newInFarey(n)), [n]);
  const ok = useMemo(() => neighboursUnimodular(seq), [seq]);
  const freshKey = new Set(fresh.map((f) => `${f.p}/${f.q}`));
  const parents = useMemo(() => fresh.map((f) => mediantParents(seq, f)), [seq, fresh]);
  const approx = 1 + (3 * n * n) / Math.PI ** 2;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 18;
      const right = width - 18;
      const w = right - left;
      const base = height - 34;
      const x = (v: number) => left + v * w;
      const tick = (q: number) => Math.max(6, (base - 30) / q);
      // mediant arcs for the newest level
      if (fresh.length <= 24) {
        ctx.strokeStyle = INK.convergentSoft;
        ctx.lineWidth = 1.2;
        parents.forEach(([a, c], i) => {
          const f = fresh[i];
          for (const g of [a, c]) {
            ctx.beginPath();
            ctx.moveTo(x(g.p / g.q), base - tick(g.q));
            ctx.quadraticCurveTo(x((g.p / g.q + f.p / f.q) / 2), base - tick(f.q) - 20, x(f.p / f.q), base - tick(f.q));
            ctx.stroke();
          }
        });
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, base);
      ctx.lineTo(right, base);
      ctx.stroke();
      for (const f of seq) {
        const isNew = freshKey.has(`${f.p}/${f.q}`);
        ctx.strokeStyle = isNew ? INK.convergent : INK.target;
        ctx.globalAlpha = isNew ? 1 : 0.35 + 0.65 / f.q;
        ctx.lineWidth = isNew ? 2 : 1.2;
        ctx.beginPath();
        ctx.moveTo(x(f.p / f.q), base);
        ctx.lineTo(x(f.p / f.q), base - tick(f.q));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Labels without overlaps: the new fractions first (dropping to a second row when crowded),
      // then the older ones wherever the first row still has room.
      const rows: number[][] = [[], []];
      const free = (row: number, px: number, gap: number) => rows[row].every((o) => Math.abs(o - px) >= gap);
      const place = (f: { p: number; q: number }, isNew: boolean) => {
        const px = x(f.p / f.q);
        const text = `${f.p}/${f.q}`;
        const gap = text.length * 7 + 4;
        for (const row of isNew ? [0, 1] : [0]) {
          if (free(row, px, gap)) {
            rows[row].push(px);
            label(ctx, text, px, base + 14 + row * 14, isNew ? INK.convergent : INK.dim, 'center');
            return;
          }
        }
      };
      for (const f of fresh) place(f, true);
      for (const f of [seq[0], seq[seq.length - 1], ...seq]) if (!freshKey.has(`${f.p}/${f.q}`)) place(f, false);
      label(ctx, `F${sub(n)}: ${seq.length} fractions; tick height ∝ 1/q`, left, 12, INK.dim);
    },
    [seq, fresh, parents, n]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)]">
        <canvas ref={ref} className="h-[260px] w-full rounded" role="img" aria-label={`The Farey sequence of order ${n}`} />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={seq.length} label={`|F${sub(n)}|`} />
          <DemoStat value={approx.toFixed(1)} label="1 + 3n²/π², the asymptotic count" />
          <DemoStat value={fresh.length} label={`new at level ${n}: φ(${n})`} tone="teal" />
          <DemoStat value={ok ? 'all' : 'not all'} label="neighbours with bc − ad = 1" tone={ok ? 'emerald' : undefined} alarming={!ok} />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="order n" min={1} max={N_MAX} step={1} value={n} onValueChange={setN} />
        <Legend>
          <Key colour={INK.target}>fractions already in F{sub(Math.max(1, n - 1))}</Key>
          <Key colour={INK.convergent}>new in F{sub(n)}, with the two neighbours it is the mediant of</Key>
        </Legend>
        <FareyCallout n={n} fresh={fresh} parents={parents} length={seq.length} />
        <DemoNote>
          Fₙ is listed by the next-term rule (a/b, c/d → (kc − a)/(kd − b) with k = ⌊(n + b)/d⌋), and the count is checked against 1 + Σφ(q) from a
          totient sieve: {fareyLength(n)}. Farey sequences are named after John Farey, who described the mediant property in 1816; Charles Haros had
          used them in 1802.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** The neighbours of f in the previous level: its left and right neighbours in Fₙ. */
function mediantParents(seq: readonly SmallFraction[], f: SmallFraction): [SmallFraction, SmallFraction] {
  const i = seq.findIndex((g) => g.p === f.p && g.q === f.q);
  return [seq[Math.max(0, i - 1)], seq[Math.min(seq.length - 1, i + 1)]];
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUBS[Number(d)]).join('');

function FareyCallout({ n, fresh, parents, length }: { n: number; fresh: SmallFraction[]; parents: [SmallFraction, SmallFraction][]; length: number }) {
  if (n === 1) return <DemoCallout>F₁ is just 0/1 and 1/1. Raise n to start filling in the gaps.</DemoCallout>;
  const f = fresh[Math.floor(fresh.length / 2)];
  const [a, c] = parents[Math.floor(fresh.length / 2)];
  return (
    <DemoCallout tone="teal">
      Level {n} adds {fresh.length} fractions, one for each p &lt; {n} coprime to {n}. Take {f.p}/{f.q}: its neighbours are {a.p}/{a.q} and {c.p}/{c.q}, and
      ({a.p} + {c.p})/({a.q} + {c.q}) = {f.p}/{f.q}. Every new fraction is the mediant of its neighbours, and {a.q}·{f.p} − {a.p}·{f.q} = 1.{' '}
      {n >= 20 ? `The ${length} fractions are close to 3n²/π² + 1, since a fraction p/q is reduced with probability 6/π².` : ''}
    </DemoCallout>
  );
}
