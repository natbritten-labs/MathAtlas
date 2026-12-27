'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { orderOfStem, STABLE, stableFrom, UNSTABLE } from '@/lib/algebraic-topology/stems';
import { Callout, INK, Key, label, Legend, SMALL, Stage, sup } from '../shared/kit';

const PRIME: Record<number, string> = { 2: '#fb7185', 3: '#fde047', 5: '#2dd4bf', 7: '#38bdf8' };
const primeOf = (n: number) => { for (let p = 2; p * p <= n; p++) if (n % p === 0) return p; return n; };
const colourOf = (n: number) => PRIME[primeOf(n)] ?? '#c084fc';
const write = (g: readonly number[]) => (g.length ? g.map((v) => (v ? `ℤ/${v}` : 'ℤ')).join(' ⊕ ') : '0');
const NMAX = 12;
const ROWS = UNSTABLE.length;
const KERVAIRE = [2, 6, 14, 30, 62];
const LAST = STABLE.length - 1;
/** The height of the tallest stem, in doublings, with 3 for an infinite group. */
const TALLEST = Math.max(...STABLE.map(([j, o]) => [...j, ...o].reduce((t, v) => t + (v ? Math.log2(v) : 3), 0)));
/** The homotopy groups of spheres as they are known: the table with its stable zone, and the skyline of stable groups. */
export function StableStemsDemo() {
  const [view, setView] = useState<'skyline' | 'table'>('skyline');
  const [k, setK] = useState(23);
  const [n, setN] = useState(4);
  const row = Math.min(k, ROWS - 1);
  const [J, rest] = STABLE[k];
  const all = [...J.map((v) => ({ v, j: true })), ...rest.map((v) => ({ v, j: false }))].sort((a, b) => (primeOf(a.v) || 0) - (primeOf(b.v) || 0));
  const lines = (w: number) => (w < 560 ? 4 : 2);
  const spot = (w: number, h: number) => {
    const r = lines(w);
    const per = STABLE.length / r;
    return { r, per, high: h / r, wide: (w - 20) / per };
  };
  const cell = (w: number, h: number) => ({ cw: (w - 44) / (NMAX - 1), ch: (h - 34) / ROWS });
  const short = (g: readonly number[]) => {
    if (!g.length) return '·';
    const m = new Map<number, number>();
    g.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
    return [...m].map(([v, c]) => (v || '∞') + (c > 1 ? sup(c) : '')).join('·');
  };
  const group = UNSTABLE[row][n - 1];
  const stable = n >= stableFrom(row);
  return (
    <DemoFrame>
      <Stage
        label={view === 'skyline' ? `Stem ${k}: ${write(all.map((x) => x.v))}. Arrow keys move along.` : `Maps from a sphere of dimension ${n + row} to one of dimension ${n}: ${write(group)}. Arrow keys move about.`}
        height={(w) => (view === 'skyline' ? (w < 560 ? 520 : 440) : Math.max(400, Math.min(500, w * 0.62)))}
        draw={(ctx, w, h) => {
          if (view === 'skyline') {
            const { per, high, wide } = spot(w, h);
            STABLE.forEach(([j, o], i) => {
              const [x, y] = [10 + (i % per) * wide, (Math.floor(i / per) + 1) * high - 20];
              if (i === k) {
                ctx.fillStyle = 'rgba(248, 250, 252, 0.13)';
                ctx.fillRect(x, y - high + 24, wide, high - 6);
              }
              const unit = (high - 34) / TALLEST;
              let top = y;
              for (const [v, inJ] of [...j.map((q) => [q, true] as const), ...o.map((q) => [q, false] as const)].sort((a, b) => primeOf(a[0]) - primeOf(b[0]))) {
                const tall = v ? Math.log2(v) * unit : 3 * unit;
                ctx.fillStyle = v ? colourOf(v) : INK.law;
                ctx.globalAlpha = inJ || !v ? 1 : 0.5;
                ctx.fillRect(x + 1.5, top - tall + 1, wide - 3, Math.max(1.5, tall - 1.2));
                top -= tall;
              }
              ctx.globalAlpha = 1;
              ctx.fillStyle = INK.axis;
              ctx.fillRect(x + 1, y, wide - 2, 1.5);
              if (i % (w < 560 ? 4 : 5) === 0) label(ctx, String(i), x + wide / 2, y + 11, INK.dim, 'center', SMALL);
            });
            return;
          }
          const { cw, ch } = cell(w, h);
          for (let i = 2; i <= NMAX; i++) label(ctx, `S${sup(i)}`, 44 + (i - 1.5) * cw, 16, INK.dim, 'center', SMALL);
          UNSTABLE.forEach((r, q) => {
            label(ctx, `n+${q}`, 22, 34 + (q + 0.5) * ch, INK.dim, 'center', SMALL);
            r.slice(1).forEach((g, i) => {
              const [x, y] = [44 + i * cw, 34 + q * ch];
              const here = q === row && i + 2 === n;
              ctx.fillStyle = g.includes(0) ? 'rgba(253, 224, 71, 0.3)' : i + 2 >= stableFrom(q) ? 'rgba(56, 189, 248, 0.17)' : 'rgba(251, 113, 133, 0.15)';
              ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
              if (here) {
                ctx.strokeStyle = INK.law;
                ctx.lineWidth = 2;
                ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
              }
              const t = short(g);
              ctx.font = SMALL;
              if (ctx.measureText(t).width < cw - 2) label(ctx, t, x + cw / 2, y + ch / 2, g.length ? INK.text : INK.mute, 'center', SMALL);
              else label(ctx, '…', x + cw / 2, y + ch / 2, INK.text, 'center', SMALL);
            });
          });
        }}
        pointer={{
          start: (x, y, w, h) => { tap(x, y, w, h); return 0; },
          move: (_, x, y, w, h) => tap(x, y, w, h),
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
          if (!d) return;
          e.preventDefault();
          if (view === 'skyline') setK(Math.max(0, Math.min(LAST, k + d[0] + d[1])));
          else {
            setN(Math.max(2, Math.min(NMAX, n + d[1])));
            setK(Math.max(0, Math.min(ROWS - 1, row + d[0])));
          }
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="View" value={view} onValueChange={setView} options={[{ value: 'skyline', label: 'Skyline of the stable groups' }, { value: 'table', label: 'Table sphere by sphere' }]} />
        {view === 'skyline' ? (
          <>
            <Legend>{[2, 3, 5, 7].map((p) => <Key key={p} colour={PRIME[p]}>powers of {p}</Key>)}<Key colour="#c084fc">larger primes</Key><Key colour="rgba(251, 113, 133, 0.5)">pale: outside the image of J</Key></Legend>
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={k} label="the stem: how many dimensions are lost" />
              <DemoStat value={k ? orderOfStem(k).toLocaleString('en-US') : 'infinite'} label="maps, up to bending" tone="amber" />
            </div>
            <p className="break-words font-mono text-sm">{write(all.map((x) => x.v))}</p>
            <Callout>
              {k === 0 ? 'Maps from a sphere to one of the same dimension: one for each whole number, the degree.'
                : KERVAIRE.includes(k) ? `Dimension ${k} is one of those where a framed manifold with Kervaire invariant one exists. The complete list is 2, 6, 14, 30, 62 and, by a preprint of December 2024, 126.`
                  : k % 4 === 3 ? `Every fourth stem is tall. This one holds a cyclic group of order ${J.reduce((a, b) => a * b, 1).toLocaleString('en-US')} that comes from rotations, the image of J, and its order can be read from the denominator of a Bernoulli number.`
                    : orderOfStem(k) === 1 ? 'Nothing at all: once the spheres are large enough, every such map can be pulled in to a point.' : 'Finite, like all stable stems after the first. No formula is known for these groups.'}
            </Callout>
          </>
        ) : (
          <>
            <Legend><Key colour={INK.hollow}>stable: the row no longer changes</Key><Key colour={INK.space}>not yet stable</Key><Key colour={INK.loop}>infinite</Key></Legend>
            <p className="break-words font-mono text-base">π<sub>{n + row}</sub>(S<sup>{n}</sup>) = {write(group)}</p>
            <Callout>
              {row === 0 ? 'The degree is all there is.' : group.includes(0) ? (n === 2 ? 'The whole numbers here count how often two fibres are linked. The Hopf map is the first of them.' : 'An infinite group again: for spheres of even dimension the Hopf invariant can take infinitely many values here.')
                : stable ? `From n = ${stableFrom(row)} on this row stays the same for ever, as Hans Freudenthal proved in 1937.` : 'Still changing. Suspending the map to the next sphere may add to the group or kill part of it.'}
            </Callout>
          </>
        )}
        <DemoNote>{view === 'skyline' ? 'The height of a block is the logarithm of its order. ' : 'A number m stands for ℤ/m, a dot for the group with one element and ∞ for ℤ. '}Values from the tables collected in Wikipedia, December 2026: Toda 1962 for the first dimensions, Isaksen, Wang and Xu 2023 for the powers of 2, Ravenel for 3 and 5.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
  function tap(x: number, y: number, w: number, h: number) {
    if (view === 'skyline') {
      const { r, per, high, wide } = spot(w, h);
      const [i, j] = [Math.floor((x - 10) / wide), Math.floor(y / high)];
      if (i >= 0 && i < per && j >= 0 && j < r) setK(j * per + i);
      return;
    }
    const { cw, ch } = cell(w, h);
    const [i, j] = [Math.floor((x - 44) / cw), Math.floor((y - 34) / ch)];
    if (i < 0 || j < 0 || i > NMAX - 2 || j >= ROWS) return;
    setN(i + 2);
    setK(j);
  }
}
