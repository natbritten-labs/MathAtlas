'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { firstPairing, letterOrder, LETTER_PRIMES, moveOf, pairUp, shapes, squareRoot, type Move } from '@/lib/galois/lastletter';
import { arrowKey, bend, BOLD, Callout, clamp, disc, fade, INK, Key, label, Legend, line, onRing, Pair, Panel, permText, ring, ROOTS, Row, Rows, SMALL, Stage, useGlide, type P2 } from '../shared/kit';

const SHOWN = 24;
const small = (p: number) => p < 12;
/** Colour a pair by its smaller sign in the first shape, so that pairs can be followed while they move. */
const hue = (i: number) => ROOTS[i % ROOTS.length];
const spot = (p: number, x: number, cx: number, cy: number, r: number): P2 => (x === p ? [cx, cy] : onRing(p, x, cx, cy, r));

export function TheLastLetter() {
  const [p, setP] = useState<number>(7);
  const [base, setBase] = useState(() => firstPairing(7));
  const [k, setK] = useState(0);
  const [last, setLast] = useState<{ move: Move; from: number } | null>(null);
  const [turns, setTurns] = useState(0);
  const [held, setHeld] = useState<number | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const glide = useGlide(turns, 5);
  const { list, go } = useMemo(() => shapes(p, base), [p, base]);
  const now = list[k];
  const count = list.length;
  const s = last ? moveOf(p, last.move) : null;
  const u = last ? clamp(1 - (turns - glide), 0, 1) : 1;
  const sign = (x: number) => (x === p ? '∞' : String(x));
  const load = (q: number, a: number[]) => { setP(q); setBase(a); setK(0); setLast(null); setHeld(null); };
  const press = (m: Move) => { setLast({ move: m, from: k }); setK(go[m][k]); setTurns(turns + 1); setHeld(null); };
  const tap = (x: number) => {
    if (held === null) setHeld(x);
    else if (held === x) setHeld(null);
    else load(p, pairUp(now, held, x));
  };
  const radius = (w: number, h: number) => Math.min(w, h) / 2 - 26;
  const names: Record<Move, string> = { shift: 'x → x + 1', stretch: `x → ${squareRoot(p)}x`, turn: 'x → −1/x' };
  const cols = (w: number) => (small(p) ? (p === 5 ? 3 : 4) : w < 420 ? 4 : 6);
  const cells = Math.min(SHOWN, count);
  const cell = (w: number) => w / cols(w);
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`${p + 1} signs in ${(p + 1) / 2} pairs. Tap two to pair them up`}>
          <Stage
            height={(w) => Math.min(390, w)}
            label={`The signs ${Array.from({ length: p + 1 }, (_, x) => sign(x)).join(', ')} in pairs: ${now.flatMap((y, x) => (x < y ? [`${sign(x)} with ${sign(y)}`] : [])).join(', ')}`}
            pointer={{ start: (x, y, w, h) => { let [b, d] = [-1, 30]; for (let i = 0; i <= p; i++) { const [a, c] = spot(p, i, w / 2, h / 2, radius(w, h)); const q = Math.hypot(a - x, c - y); if (q < d) [b, d] = [i, q]; } if (b >= 0) { setCursor(null); tap(b); } return null; }, move: () => {} }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(cursor ?? 0); if (cursor === null) setCursor(0); return; }
              const d = arrowKey(e);
              if (d) setCursor(cursor === null ? 0 : d[1] ? (cursor === p ? 0 : p) : cursor === p ? 0 : (cursor + d[0] + p) % p);
            }}
            draw={(ctx, w, h) => {
              const at = Array.from({ length: p + 1 }, (_, x) => spot(p, x, w / 2, h / 2, radius(w, h)));
              ring(ctx, w / 2, h / 2, radius(w, h), INK.grid, 1);
              const from = last ? list[last.from] : now;
              if (s && u < 1) s.forEach((y, x) => { if (x !== y) bend(ctx, at[x], at[y], fade('#94a3b8', 0.5 * (1 - u)), { gap: 14, lift: 0.12, width: 1.2 }); });
              from.forEach((y, x) => {
                if (x > y) return;
                const end = (z: number): P2 => (s ? [at[z][0] + (at[s[z]][0] - at[z][0]) * u, at[z][1] + (at[s[z]][1] - at[z][1]) * u] : at[z]);
                line(ctx, ...end(x), ...end(y), hue(x), 4);
              });
              at.forEach(([x, y], i) => {
                disc(ctx, x, y, 13, '#0a0a1a');
                ring(ctx, x, y, 13, i === held ? INK.out : fade(INK.exact, 0.75), i === held ? 3.5 : 1.5);
                label(ctx, sign(i), x, y, i === held ? INK.out : INK.exact, 'center', BOLD);
                if (i === cursor) ring(ctx, x, y, 18, INK.two, 2);
              });
            }}
          />
        </Panel>
        <Panel title={count > SHOWN ? `Its shapes: the first ${SHOWN} of ${count}` : `All its shapes: ${count}`}>
          <Stage
            height={(w) => Math.max(120, cell(w) * Math.ceil(cells / cols(w)))}
            label={`The shapes that the pairing takes under the three moves: ${count}. Shape ${k + 1} is chosen`}
            pointer={{ start: (x, y, w) => { const i = Math.floor(y / cell(w)) * cols(w) + clamp(Math.floor(x / cell(w)), 0, cols(w) - 1); if (i >= 0 && i < cells) { setK(i); setLast(null); setHeld(null); } return null; }, move: () => {} }}
            onKeyDown={(e) => { const d = arrowKey(e); if (d) { setK(clamp(k + d[0] - d[1] * 4, 0, cells - 1)); setLast(null); setHeld(null); } }}
            draw={(ctx, w) => {
              const c = cell(w);
              for (let i = 0; i < cells; i++) {
                const [x, y] = [(i % cols(w)) * c, Math.floor(i / cols(w)) * c];
                const [mx, my, r] = [x + c / 2, y + c / 2 + (small(p) ? 4 : 0), c / 2 - (small(p) ? 15 : 7)];
                ctx.fillStyle = i === k ? fade(INK.out, 0.18) : fade('#94a3b8', 0.06);
                ctx.fillRect(x + 2, y + 2, c - 4, c - 4);
                if (i === k) { ctx.strokeStyle = INK.out; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, c - 4, c - 4); }
                list[i].forEach((b, a) => { if (a < b) line(ctx, ...spot(p, a, mx, my, r), ...spot(p, b, mx, my, r), i === k ? INK.exact : fade(INK.one, 0.8), 1.8); });
                for (let a = 0; a <= p; a++) disc(ctx, ...spot(p, a, mx, my, r), 2, INK.dim);
                if (small(p)) label(ctx, String(i + 1), x + 7, y + 12, i === k ? INK.out : INK.dim, 'left', SMALL);
              }
            }}
          />
        </Panel>
      </Pair>
      <Legend>
        <Key colour={ROOTS[0]}>a line joins the two signs of a pair</Key>
        <Key dot colour={INK.out}>the chosen shape</Key>
      </Legend>
      <DemoControls>
        <OptionGroup aria-label="Prime p" value={String(p)} onValueChange={(v) => load(Number(v), firstPairing(Number(v)))} options={LETTER_PRIMES.map((q) => ({ value: String(q), label: `p = ${q}` }))} />
        <div className="flex flex-wrap gap-2">
          {(['shift', 'stretch', 'turn'] as const).map((m) => <ActionButton key={m} onClick={() => press(m)}>{names[m]}</ActionButton>)}
          <ActionButton onClick={() => load(p, firstPairing(p))}>{small(p) ? 'The pairs of Galois' : 'First pairs again'}</ActionButton>
        </div>
        <Callout>
          {count === p
            ? <><strong>{p + 1} signs, but only {p} shapes.</strong> Every move sends shapes to shapes, so the group that shuffles {p + 1} signs also shuffles {p} things. An equation of degree {p + 1} with this group can be traded for one of degree {p}.</>
            : <><strong>{count} shapes, more than the {p + 1} signs.</strong> {small(p) ? 'These pairs gain nothing. Others do.' : 'These pairs gain nothing.'}</>}
        </Callout>
        <Rows>
          {small(p) && count === p ? (['shift', 'stretch', 'turn'] as const).map((m) => <Row key={m} name={names[m]}>shapes {permText(go[m], list.map((_, i) => String(i + 1)))}</Row>) : null}
          <Row name="The group">{letterOrder(p)} members. All of them are made from the three moves</Row>
          <Row name="Fewest shapes of any pairs">{small(p) ? `${p}, found by trying them all` : p === 13 ? '78, found by trying all 135135 ways of making pairs' : `more than ${p}, by the theorem below`}</Row>
        </Rows>
        <DemoNote>Count modulo {p}: after {p - 1} comes 0. The sign ∞ stands for 1/0, so x → −1/x swaps it with 0. Arrow keys and Enter work too.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
