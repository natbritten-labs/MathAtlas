'use client';

import { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { abs } from '@/lib/complex/arithmetic';
import { deg, showP, type Rat } from '@/lib/galois/exact';
import { findGroup, squarefree, type Finding } from '@/lib/galois/finder';
import { orbitsOf } from './orbits';
import { bead, BOLD, Callout, cnum, disc, drawGrid, Examples, fade, fillArea, gridStep, INK, Key, label, Legend, makeView, Pair, Panel, ring, ROOTS, Row, Rows, SMALL, Stage, usePoly, type P2 } from '../shared/kit';

const PRESETS = ['x^3 - 2', 'x^3 - 3x + 1', 'x^4 - 2', 'x^5 - 5x + 12', 'x^4 - x - 1', 'x^5 - 2', 'x^5 - x - 1', 'x^4 + x^3 + x^2 + x + 1'];
const check = (p: Rat[]) => { if (deg(p) < 2) return 'Use degree 2 to 5.'; const g = findGroup(p); return 'error' in g ? g.error : null; };
/** The hull of some points, blown up a little, as a closed loop. */
function rope(ps: P2[], r: number): P2[] {
  const all = ps.flatMap(([x, y]) => Array.from({ length: 16 }, (_, k): P2 => [x + r * Math.cos((k * Math.PI) / 8), y + r * Math.sin((k * Math.PI) / 8)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => { const out: P2[] = []; for (const p of list) { while (out.length > 1 && (out[out.length - 1][0] - out[out.length - 2][0]) * (p[1] - out[out.length - 2][1]) - (out[out.length - 1][1] - out[out.length - 2][1]) * (p[0] - out[out.length - 2][0]) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
  return [...half(all), ...half([...all].reverse())];
}
export function SplitItUp() {
  const poly = usePoly(PRESETS[2], 5, useCallback(check, []));
  const [picked, setPicked] = useState<number[]>([0]);
  const g = useMemo(() => findGroup(poly.p) as Finding, [poly.p]);
  const n = g.roots.length;
  const taken = picked.filter((i) => i < n);
  // After adjoining roots, only the shuffles that keep them are left, and the pieces are their orbits.
  const levels = useMemo(() => {
    let H = g.perms;
    const out = [{ root: -1, order: H.length, degree: 1, pieces: orbitsOf(H, n) }];
    for (const r of taken) { const before = H.length; H = H.filter((p) => p[r] === r); out.push({ root: r, order: H.length, degree: before / H.length, pieces: orbitsOf(H, n) }); }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, n, taken.join()]);
  const now = levels[levels.length - 1];
  const done = now.order === 1;
  const change = (v: string) => { poly.set(v); setPicked([]); };
  const pick = (i: number) => { if (!taken.includes(i)) setPicked([...taken, i]); };
  const reach = 1.4 * Math.max(0.6, ...g.roots.map(abs));
  const names = 'ABCDE';
  const free = (i: number) => now.pieces.some((o) => o.length === 1 && o[0] === i);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Tap a root to adjoin it">
          <Stage height={(w) => Math.min(400, w)} label={`Roots in pieces of ${now.pieces.map((o) => o.length).join(', ')}`} pointer={{ start: (x, y, w, h) => { const v = makeView(w, h, reach); let [b, d] = [-1, 30]; g.roots.forEach((r, i) => { const e = Math.hypot(v.X(r.re) - x, v.Y(r.im) - y); if (e < d) [b, d] = [i, e]; }); if (b >= 0) pick(b); return null; }, move: () => {} }} draw={(ctx, w, h) => {
            const v = makeView(w, h, reach);
            drawGrid(ctx, v, { step: gridStep(reach) });
            now.pieces.forEach((o) => { if (o.length > 1) fillArea(ctx, rope(o.map((i): P2 => [v.X(g.roots[i].re), v.Y(g.roots[i].im)]), 22), fade(INK.two, 0.13), INK.two, 1.8); });
            g.roots.forEach((r, i) => { const [x, y] = [v.X(r.re), v.Y(r.im)]; if (free(i)) ring(ctx, x, y, 17, INK.good, 2.5); if (taken.includes(i)) disc(ctx, x, y, 15, INK.exact); bead(ctx, x, y, i, { r: 11 }); });
          }} />
        </Panel>
        <Panel title="The tower that you are building">
          <Stage height={(w) => Math.min(400, w)} label={`Degrees ${levels.slice(1).map((l) => l.degree).join(' times ')}`} draw={(ctx, w, h) => {
            // One more floor is outlined for as long as something is left to adjoin.
            const top = levels.length + (done ? 0 : 1);
            const H = Math.min(130, (h - 20) / top);
            if (!done) {
              const y = h - 10 - top * H;
              ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = fade(INK.one, 0.5); ctx.lineWidth = 1.4; ctx.strokeRect(10, y + 3, w - 20, H - 6); ctx.restore();
              label(ctx, 'adjoin a root out of a rope', w / 2, y + H / 2, INK.dim, 'center');
            }
            levels.forEach((l, i) => {
              const y = h - 10 - (i + 1) * H;
              ctx.fillStyle = fade(l.order === 1 ? INK.good : INK.one, 0.16 + 0.06 * i);
              ctx.fillRect(10, y + 3, w - 20, H - 6);
              label(ctx, i === 0 ? 'ℚ' : `+ ${names[l.root]}`, 22, y + H / 2, i === 0 ? INK.exact : ROOTS[l.root], 'left', BOLD);
              // The pieces, as beads in ropes.
              const s = Math.min(24, (w - 170) / (n + l.pieces.length));
              let x = 74;
              l.pieces.forEach((o) => {
                const wide = o.length * s;
                ctx.strokeStyle = o.length > 1 ? INK.two : INK.good;
                ctx.lineWidth = 1.6;
                ctx.strokeRect(x, y + H / 2 - s / 2 - 2, wide, s + 4);
                o.forEach((j, k) => bead(ctx, x + (k + 0.5) * s, y + H / 2, j, { r: s / 2 - 3, text: s > 18 ? names[j] : '' }));
                x += wide + 6;
              });
              label(ctx, i === 0 ? `group: ${l.order}` : `degree ${l.degree}`, w - 18, y + H / 2 - 8, i === 0 ? INK.dim : INK.one, 'right', SMALL);
              label(ctx, i === 0 ? '' : `left: ${l.order}`, w - 18, y + H / 2 + 8, INK.dim, 'right', SMALL);
            });
          }} />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={INK.two}>rope: a piece that does not split yet</Key>
        <Key colour={INK.good}>green ring: this root is in the field</Key>
        <Key dot colour={INK.exact}>adjoined by you</Key>
      </Legend>
      <DemoControls>
        {poly.field('A polynomial of degree 2 to 5')}
        <Examples items={PRESETS} onPick={change} />
        <div className="flex flex-wrap gap-2">
          {g.roots.map((_, i) => <ActionButton key={i} disabled={taken.includes(i)} onClick={() => pick(i)}>Adjoin {names[i]}</ActionButton>)}
          <ActionButton disabled={!taken.length} onClick={() => setPicked(taken.slice(0, -1))}>Take the last one back</ActionButton>
          <ActionButton disabled={!taken.length} onClick={() => setPicked([])}>Start again</ActionButton>
        </div>
        <Callout>
          {done ? <><strong>All the roots are here.</strong> The splitting field has degree {levels.slice(1).map((l) => l.degree).join(' × ') || 1}{levels.length > 2 ? ` = ${g.order}` : ''} over ℚ{taken.length < n && taken.length ? <>, and {taken.length === 1 ? 'one root was' : `${taken.length} roots were`} enough to bring the rest</> : null}.</>
            : <><strong>Over {taken.length ? `ℚ(${taken.map((i) => names[i]).join(', ')})` : 'ℚ'} the polynomial splits into pieces of degree {now.pieces.map((o) => o.length).join(', ')}.</strong> Adjoin a root out of a rope to go on.</>}
        </Callout>
        <Rows>
          {taken.map((r, i) => <Row key={r} name={`Adjoining ${names[r]}`}>{levels[i + 1].degree === 1 ? <>nothing new, it was in the field</> : <>a step of degree {levels[i + 1].degree}</>}. {names[r]} ≈ {cnum(g.roots[r], 4)}</Row>)}
          <Row name="In all">the group has {g.order} members ({g.name}), as many as the degree of the splitting field</Row>
        </Rows>
        <DemoNote>{deg(squarefree(poly.p)) < deg(poly.p) ? 'Repeated roots are shown once. ' : ''}You are splitting {showP(poly.p)}. Which pieces you get is worked out from its exact Galois group.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
