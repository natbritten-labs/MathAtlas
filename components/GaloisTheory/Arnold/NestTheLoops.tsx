'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { closure, family, reachable } from '@/lib/galois/monodromy';
import { commutator, cycles, inverse, isIdentity, type Perm } from '@/lib/group-theory/perm';
import { arrowKey, BOLD, Callout, clamp, disc, fade, INK, Key, label, Legend, line, permText, ROOTS, roundRect, Stage } from '../shared/kit';

const WORD = ['every', 'every commutator of', 'every commutator of commutators of'];
/** A little wiring diagram, from the top row to the bottom row. */
function wires(ctx: CanvasRenderingContext2D, p: Perm, x: number, y: number, w: number, h: number, lit: boolean, thick = 1.6) {
  const at = (i: number) => x + (w * (i + 0.5)) / p.length;
  p.forEach((j, i) => line(ctx, at(i), y, at(j), y + h, lit ? ROOTS[i] : fade('#94a3b8', 0.22), thick));
}
export function NestTheLoops() {
  const [n, setN] = useState(5);
  const [depth, setDepth] = useState(1);
  const [at, setAt] = useState(4);
  const levels = useMemo(() => [0, 1, 2, 3, 4].map((d) => reachable(d, family(n).basic)), [n]);
  const all = useMemo(() => {
    const deep = (p: Perm) => levels.reduce((m, l, d) => (l.some((q) => q.join() === p.join()) ? d : m), 0);
    return closure(family(n).basic).map((p) => ({ p, d: deep(p) })).sort((a, b) => b.d - a.d || Number(!isIdentity(a.p)) - Number(!isIdentity(b.p)) || cycles(a.p).length - cycles(b.p).length || a.p.join().localeCompare(b.p.join()));
  }, [levels, n]);
  const lit = levels[depth];
  const isLit = (p: Perm) => lit.some((q) => q.join() === p.join());
  const chosen = all[Math.min(at, all.length - 1)].p;
  const recipe = useMemo(() => {
    if (!depth || !lit.some((q) => q.join() === chosen.join())) return null;
    const from = levels[depth - 1];
    const goal = chosen.join();
    for (const x of from) for (const y of from) if (commutator(x, y).join() === goal) return [x, y] as const;
    return null;
  }, [chosen, depth, levels, lit]);
  const cols = (w: number) => (n === 5 ? (w < 600 ? 12 : 20) : n === 4 ? (w < 600 ? 6 : 12) : all.length);
  const wide = useRef(1000);
  const cell = (w: number) => Math.min(64, (w - 16) / cols(w));
  const rows = (w: number) => Math.ceil(all.length / cols(w));
  const top = 26;
  const size = (d: number) => levels[d].length;
  const forever = n === 5;
  return (
    <DemoFrame>
      <Stage
        height={(w) => top + rows(w) * cell(w) + (w < 600 ? 128 : 136)}
        label={`All ${all.length} orders of ${n} roots. ${lit.length} of them can be reached at level ${depth}.`}
        onKeyDown={(e) => { const k = arrowKey(e); if (k) setAt((v) => clamp(v + k[0] - k[1] * cols(wide.current), 0, all.length - 1)); }}
        pointer={{
          start: (x, y, w) => { const c = cell(w); const left = (w - c * cols(w)) / 2; const i = Math.floor((x - left) / c) + cols(w) * Math.floor((y - top) / c); if (x >= left && x < left + c * cols(w) && y >= top && i >= 0 && i < all.length) setAt(i); return null; },
          move: () => {},
        }}
        draw={(ctx, w, h) => {
          wide.current = w;
          const c = cell(w);
          const left = (w - c * cols(w)) / 2;
          label(ctx, `${lit.length} of ${all.length} light up at level ${depth}. Tap one.`, 10, 13, INK.dim, 'left');
          all.forEach(({ p }, i) => {
            const [x, y] = [left + (i % cols(w)) * c, top + Math.floor(i / cols(w)) * c];
            const on = isLit(p);
            roundRect(ctx, x + 1.5, y + 1.5, c - 3, c - 3, 4);
            ctx.fillStyle = on ? fade(INK.two, 0.14) : 'rgba(148, 163, 184, 0.05)';
            ctx.fill();
            if (p === chosen) { ctx.strokeStyle = INK.exact; ctx.lineWidth = 2; ctx.stroke(); }
            wires(ctx, p, x + 3, y + 0.2 * c, c - 6, 0.6 * c, on, c < 40 ? 1.5 : 2);
          });
          // The chosen one, large, as the four moves that make it.
          const y0 = h - 92;
          const parts: [string, Perm][] = recipe ? [['x', recipe[0]], ['y', recipe[1]], ['x back', inverse(recipe[0])], ['y back', inverse(recipe[1])], ['together', chosen]] : [['chosen', chosen]];
          const each = Math.min(110, (w - 20) / 5 - 8);
          parts.forEach(([name, p], k) => {
            const x = recipe ? 10 + k * ((w - 20) / 5) + ((w - 20) / 5 - each) / 2 : w / 2 - each / 2;
            wires(ctx, p, x, y0, each, 50, true, 2.4);
            p.forEach((_, i) => { const dx = x + (each * (i + 0.5)) / n; disc(ctx, dx, y0, 3.5, ROOTS[i]); disc(ctx, dx, y0 + 50, 3.5, ROOTS[p.indexOf(i)]); });
            label(ctx, name, x + each / 2, y0 + 72, name === 'together' ? INK.exact : INK.two, 'center', BOLD);
          });
        }}
      />
      <Legend>
        <Key colour={INK.two}>framed in colour: some loop of this level does it</Key>
        <Key colour="#475569">grey: out of reach</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Degree" value={n} onValueChange={(v) => { setN(v); setAt(v === 2 ? 1 : v === 3 ? 1 : v === 4 ? 1 : 4); }} options={[2, 3, 4, 5].map((v) => ({ value: v, label: `${v} roots` }))} />
        <OptionGroup aria-label="Level" value={depth} onValueChange={setDepth} options={[0, 1, 2, 3, 4].map((v) => ({ value: v, label: `Level ${v}: ${size(v)}` }))} />
        <Callout>
          {lit.length === 1
            ? <><strong>Only one is left, and it moves nothing.</strong> With {n} roots, loops of level {depth} bring every root home. That leaves room for a formula with {depth === levels.findIndex((l) => l.length === 1) ? 'that many' : 'fewer'} nested roots.</>
            : forever && depth ? <><strong>60 are left, at this level and at every deeper one.</strong> With five roots, each of the 60 is a commutator of two of the same 60. The nesting never runs dry.</>
              : <><strong>{lit.length} orders can be reached</strong> with {WORD[depth] ?? 'nested commutators of'} loops{depth ? '' : ', in any combination'}.{forever ? '' : ' Go one level down.'}</>}
        </Callout>
        <DemoNote>
          Chosen: {permText(chosen)}. {depth === 0 ? 'At level 0 every order can be reached.' : recipe ? `It is x, y, x back, y back with x = ${permText(recipe[0])} and y = ${permText(recipe[1])}, both from level ${depth - 1}.` : `No loop of level ${depth} does this.`} Colours show the place where each root starts.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
