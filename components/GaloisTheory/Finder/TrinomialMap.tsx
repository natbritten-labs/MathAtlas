'use client';

import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { poly, primitive, showP } from '@/lib/galois/exact';
import { findGroup, primesUpTo, splitting } from '@/lib/galois/finder';
import { arrowKey, Callout, clamp, comma, disc, INK, Key, label, LabeledSlider, Legend, line, ring, SMALL, Stage } from '../shared/kit';

const PRIMES = primesUpTo(60);
const [WIDE, TALL] = [41, 34];
type Kind = 'S_{5}' | 'A_{5}' | 'F_{20}' | 'D_{5}' | 'C_{5}' | 'splits';
const known = new Map<string, Kind>();
/** The group of x⁵ + ax + b. Two splitting types prove S₅ at once; the rest go through the exact method. */
function kind(a: number, b: number): Kind {
  const key = `${a},${b}`;
  const old = known.get(key);
  if (old) return old;
  const p = poly(b, a, 0, 0, 0, 1);
  let [whole, swap] = [false, false];
  let out: Kind | null = null;
  for (const q of PRIMES) {
    const t = splitting(primitive(p), [q])[0].type;
    whole ||= t === '5';
    swap ||= t === '3+2' || t === '2+1+1+1';
    if (whole && swap) { out = 'S_{5}'; break; }
  }
  if (!out) { const g = findGroup(p); out = 'error' in g || g.factors.length > 1 || g.degree < 5 ? 'splits' : (g.name as Kind); }
  known.set(key, out);
  return out;
}
const COLOURS: Record<Kind, string> = { 'S_{5}': '#1e293b', 'A_{5}': INK.bad, 'F_{20}': INK.two, 'D_{5}': INK.good, 'C_{5}': INK.exact, splits: '#0e7490' };
export function TrinomialMap() {
  const [middle, setMiddle] = useState(0);
  const [low, setLow] = useState(1);
  const [at, setAt] = useState<[number, number]>([-5, 12]);
  const [, more] = useReducer((n: number) => n + 1, 0);
  const box = useRef<HTMLDivElement>(null);
  const cells = useMemo(() => Array.from({ length: WIDE * TALL }, (_, i): [number, number] => [middle - 20 + (i % WIDE), low + Math.floor(i / WIDE)]), [middle, low]);
  useEffect(() => {
    let live = true;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const work = () => {
      const end = performance.now() + 12;
      let fresh = false;
      while (i < cells.length && performance.now() < end) { const [a, b] = cells[i++]; if (!known.has(`${a},${b}`)) { kind(a, b); fresh = true; } }
      if (!live) return;
      if (fresh || i >= cells.length) more();
      if (i < cells.length) timer = setTimeout(work, 4);
    };
    work();
    return () => { live = false; clearTimeout(timer); };
  }, [cells]);
  const tally = new Map<Kind, number>();
  let done = 0;
  for (const [a, b] of cells) { const k = known.get(`${a},${b}`); if (k) { done++; tally.set(k, (tally.get(k) ?? 0) + 1); } }
  const chosen = kind(...at);
  const size = (w: number) => (w - 38) / WIDE;
  const move = (a: number, b: number) => { const [x, y] = [clamp(a, -100, 100), clamp(b, 1, 163)]; setAt([x, y]); if (Math.abs(x - middle) > 20) setMiddle(clamp(x, -80, 80)); if (y < low || y >= low + TALL) setLow(clamp(y - 16, 1, 130)); };
  const say: Record<Kind, string> = {
    'S_{5}': 'S_{5}, all 120 orders. No roots can solve it.', 'A_{5}': 'A_{5}, the 60 even orders. No roots can solve it.', 'F_{20}': 'F_{20}, with 20 members. Its solutions can be written with roots.',
    'D_{5}': 'D_{5}, with 10 members. Its solutions can be written with roots.', 'C_{5}': 'C_{5}, with 5 members. Its solutions can be written with roots.', splits: 'It splits into pieces of degree 4 or less, and those always have solutions in roots.',
  };
  const pick = (x: number, y: number, w: number) => { const c = size(w); const [i, j] = [Math.floor((x - 32) / c), Math.floor((y - 20) / c)]; if (i >= 0 && i < WIDE && j >= 0 && j < TALL) setAt([middle - 20 + i, low + TALL - 1 - j]); };
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          height={(w) => TALL * size(w) + 60}
          label={`A map of the equations x^5 + ax + b for a from ${middle - 20} to ${middle + 20} and b from ${low} to ${low + TALL - 1}`}
          pointer={{ start: (x, y, w) => { pick(x, y, w); return true; }, move: (x, y, _s, w) => pick(x, y, w) }}
          onKeyDown={(e) => { const d = arrowKey(e); if (d) move(at[0] + d[0], at[1] + d[1]); }}
          draw={(ctx, w, h) => {
            const c = size(w);
            const X = (a: number) => 32 + (a - middle + 20) * c;
            const Y = (b: number) => 20 + (low + TALL - 1 - b) * c;
            label(ctx, 'b', 8, 11, INK.dim, 'left', SMALL);
            for (const [a, b] of cells) {
              const k = known.get(`${a},${b}`);
              ctx.fillStyle = k ? COLOURS[k === 'F_{20}' || k === 'D_{5}' || k === 'A_{5}' || k === 'C_{5}' ? 'S_{5}' : k] : '#111827';
              ctx.fillRect(X(a) + 0.5, Y(b) + 0.5, c - 1, c - 1);
            }
            // The rare ones on top, each with a shape of its own.
            for (const [a, b] of cells) {
              const k = known.get(`${a},${b}`);
              if (!k || k === 'S_{5}' || k === 'splits') continue;
              const [x, y, r] = [X(a) + c / 2, Y(b) + c / 2, Math.max(4, c * 0.48)];
              if (k === 'F_{20}') disc(ctx, x, y, r * 0.85, COLOURS[k]);
              else if (k === 'A_{5}') { ctx.fillStyle = COLOURS[k]; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
              else { ctx.fillStyle = COLOURS[k]; ctx.beginPath(); ctx.moveTo(x, y - 1.4 * r); ctx.lineTo(x + 1.3 * r, y + r); ctx.lineTo(x - 1.3 * r, y + r); ctx.fill(); }
            }
            if (Math.abs(middle) <= 20) line(ctx, X(0) + c / 2, h - 38, X(0) + c / 2, h - 33, INK.axis, 1.5);
            for (let a = Math.ceil((middle - 20) / 10) * 10; a <= middle + 20; a += 10) label(ctx, String(a).replace('-', '−'), X(a) + c / 2, h - 26, INK.dim, 'center', SMALL);
            for (let b = Math.ceil(low / 10) * 10; b < low + TALL; b += 10) label(ctx, String(b), 27, Y(b) + c / 2, INK.dim, 'right', SMALL);
            label(ctx, 'a', w / 2, h - 9, INK.dim, 'center', SMALL);
            const [i, j] = at;
            if (Math.abs(i - middle) <= 20 && j >= low && j < low + TALL) ring(ctx, X(i) + c / 2, Y(j) + c / 2, Math.max(9, c * 0.95), INK.exact, 2);
          }}
        />
      </div>
      <Legend>
        <Key colour="#475569">S<sub>5</sub>: no roots will do</Key>
        <Key colour={COLOURS.splits}>splits into smaller pieces</Key>
        <Key dot colour={COLOURS['F_{20}']}>disc: F<sub>20</sub></Key>
        <Key colour={COLOURS['D_{5}']}>triangle: D<sub>5</sub></Key>
        <Key colour={COLOURS['A_{5}']}>square: A<sub>5</sub></Key>
      </Legend>
      <DemoControls>
        <LabeledSlider label="Move across: a in the middle" value={middle} min={-80} max={80} onValueChange={setMiddle} />
        <LabeledSlider label="Move up: smallest b" value={low} min={1} max={130} onValueChange={setLow} />
        <div className="flex flex-wrap gap-2">
          {([[-5, 12], [20, 32], [15, 12], [20, 16], [11, 44], [0, 2], [-1, 1]] as const).map(([a, b]) => <ActionButton key={`${a}.${b}`} onClick={() => move(a, b)}>a = {String(a).replace('-', '−')}, b = {b}</ActionButton>)}
        </div>
        <Callout><strong>{showP(poly(at[1], at[0], 0, 0, 0, 1))}:</strong> {say[chosen]}</Callout>
        <DemoNote>
          {done < cells.length ? `${comma(done)} of ${comma(cells.length)} worked out so far. ` : `Of the ${comma(cells.length)} equations in view, ${comma(tally.get('S_{5}') ?? 0)} have the group S_{5}, and ${comma(tally.get('splits') ?? 0)} split. `}
          Along the line a = 0 lie the equations x<sup>5</sup> = −b, which one fifth root solves. Changing b to −b only turns every solution round, so half of the map is enough. Tap a cell or use the arrow keys.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
