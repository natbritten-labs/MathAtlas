'use client';

import { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { deg, primitive, type Rat } from '@/lib/galois/exact';
import { findGroup, primesUpTo, splitting, type Finding } from '@/lib/galois/finder';
import { closure } from '@/lib/galois/monodromy';
import { compose, gcd, identity, isIdentity } from '@/lib/group-theory/perm';
import { arrow, bead, BOLD, Callout, comma, Examples, fade, INK, Key, label, LabeledSlider, Legend, line, onRing, Row, Rows, Stage, tags, usePoly, type P2 } from '../shared/kit';

const PRIMES = primesUpTo(230);
const five = (p: Rat[]) => { if (deg(p) !== 5) return 'Use a polynomial of degree 5.'; const g = findGroup(p); return 'error' in g ? g.error : g.degree < 5 ? 'Two of the five roots of this equation are equal. Use one with five different roots.' : null; };
const PRESETS = ['x^5 - x - 1', 'x^5 - 4x + 2', 'x^5 + 20x + 16', 'x^5 - 5x + 12', 'x^5 - 2'];
/** The shortest list of turns and swaps that leads home from an arrangement. */
function wayHome(from: readonly number[], turn: readonly number[], swap: readonly number[]): ('turn' | 'swap')[] | null {
  const home = identity(from.length).join();
  const seen = new Map<string, { back: string; by: 'turn' | 'swap' } | null>([[from.join(), null]]);
  const queue = [from.slice()];
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i];
    if (at.join() === home) {
      const out: ('turn' | 'swap')[] = [];
      for (let k = home, s = seen.get(k); s; k = s.back, s = seen.get(k)) out.unshift(s.by);
      return out;
    }
    for (const [by, g] of [['turn', turn], ['swap', swap]] as const) { const next = compose(at, g); const k = next.join(); if (!seen.has(k)) { seen.set(k, { back: at.join(), by }); queue.push(next); } }
  }
  return null;
}
export function TwoPrimes() {
  const check = useCallback(five, []);
  const poly = usePoly('x^5 - x - 1', 5, check);
  const g = useMemo(() => findGroup(poly.p) as Finding, [poly.p]);
  const rows = useMemo(() => splitting(primitive(poly.p), PRIMES), [poly.p]);
  const ringAt = rows.find((r) => r.type === '5');
  const swapAt = rows.find((r) => r.type === '3+2' || r.type === '2+1+1+1');
  const [n, setN] = useState(5);
  const [k, setK] = useState(2);
  // where[i]: the place of bead i.
  const [where, setWhere] = useState([2, 0, 4, 1, 3]);
  const [moves, setMoves] = useState(0);
  const [hint, setHint] = useState<('turn' | 'swap')[] | null>(null);
  const turn = useMemo(() => Array.from({ length: n }, (_, i) => (i + 1) % n), [n]);
  const swap = useMemo(() => identity(n).map((i) => (i === 0 ? k : i === k ? 0 : i)), [n, k]);
  const count = useMemo(() => closure([turn, swap]).length, [turn, swap]);
  const whole = Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
  const act = (p: readonly number[], by?: 'turn' | 'swap') => { setWhere(compose(where, p)); setMoves(moves + 1); setHint(hint && by && hint[0] === by && hint.length > 1 ? hint.slice(1) : null); };
  const size = (m: number, far: number) => { setN(m); setK(Math.min(far, m - 1)); setWhere(identity(m).map((i) => (m % 2 ? 2 * i + 2 : i + 2) % m)); setMoves(0); setHint(null); };
  const home = isIdentity(where);
  const full = g.order === 120;
  return (
    <DemoFrame>
      <Stage height={() => 150} label={`How ${poly.good} splits modulo the first primes`} draw={(ctx, w) => {
        label(ctx, 'How the equation splits modulo each prime p', 10, 13, INK.dim, 'left');
        const show = rows.filter((r) => r.type).slice(0, Math.floor((w - 16) / (w < 600 ? 30 : 40)));
        const gap = (w - 16) / show.length;
        const tag = tags(ctx, w);
        show.forEach((r, i) => {
          const x = 8 + gap * (i + 0.5);
          const parts = r.type!.split('+').map(Number);
          const mark = r === ringAt ? INK.good : r === swapAt ? INK.two : null;
          let y = 30;
          parts.forEach((d) => { const tall = d * 16 - 4; ctx.fillStyle = mark ?? fade(INK.one, 0.35); ctx.fillRect(x - gap * 0.32, y, gap * 0.64, tall); if (d > 1) label(ctx, String(d), x, y + tall / 2, '#ffffff', 'center', BOLD); y += d * 16; });
          tag(String(r.p), x, 124, mark ?? INK.dim, 'center');
        });
        label(ctx, 'the prime p', w / 2, 142, INK.dim, 'center');
      }} />
      <div className="border-t border-white/10">
        <Stage height={(w) => Math.min(340, w * 0.86)} label={`${n} beads on a ring`} draw={(ctx, w, h) => {
          const [cx0, cy0, r] = [w / 2, h / 2 + 4, Math.min(w, h) / 2 - 46];
          const at = (i: number): P2 => onRing(n, i, cx0, cy0, r);
          for (let i = 0; i < n; i++) { const [a, b] = [at(i), at((i + 1) % n)]; const s = 26 / Math.hypot(b[0] - a[0], b[1] - a[1]); arrow(ctx, a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, b[0] - (b[0] - a[0]) * s, b[1] - (b[1] - a[1]) * s, INK.good, 2, 8); }
          const [p, q] = [at(0), at(k)];
          line(ctx, p[0], p[1], q[0], q[1], INK.two, 3, [7, 5]);
          for (let i = 0; i < n; i++) { const [x, y] = onRing(n, i, cx0, cy0, r + 28); label(ctx, 'ABCDEFG'[i].toLowerCase(), x, y, INK.dim, 'center', BOLD); }
          where.forEach((j, i) => bead(ctx, ...at(j), i, { r: 16 }));
        }} />
      </div>
      <Legend>
        <Key colour={INK.good}>a turn of the whole ring</Key>
        <Key colour={INK.two} dashed>a swap of two places</Key>
      </Legend>
      <DemoControls>
        {poly.field('An equation of degree 5')}
        <Examples items={PRESETS} onPick={poly.set} />
        <Rows>
          <Row name="A turn of five" tone={ringAt ? 'good' : 'bad'}>{ringAt ? `Modulo ${ringAt.p} it does not split at all. So the group has a member that turns all five roots in one ring.` : `No prime up to 229 leaves it whole.`}</Row>
          <Row name="A single swap" tone={swapAt ? 'good' : 'bad'}>{swapAt ? <>Modulo {swapAt.p} it splits as {swapAt.type}. {swapAt.type === '3+2' ? 'So the group has a member that turns three roots and swaps two. Done three times, it is a single swap.' : 'So the group has a member that swaps two roots and moves nothing else.'}</> : 'No prime up to 229 shows a swap of two roots alone.'}</Row>
        </Rows>
        <Callout>
          {ringAt && swapAt ? <><strong>A ring of five and a swap make all 120 orders.</strong> So the group of this equation is S<sub>5</sub>, and no formula with roots gives its solutions.</>
            : full ? 'The group is S_{5}, but these primes do not show both pieces of evidence.'
              : <><strong>One piece of evidence is missing, and for a reason.</strong> The group of this equation has {g.order === 1 ? 'only 1 member' : `only ${g.order} members`}{g.order === 60 ? ', all of them even, so it holds no single swap. It is A_{5}, and there is still no formula' : g.factors.length > 1 ? ', since the equation splits over the fractions' : '. This equation does have a solution in roots'}.</>}
        </Callout>
        <p className="text-sm text-muted-foreground">Try it by hand. Bring every bead home, so that A sits at a, B at b, and so on.</p>
        <OptionGroup aria-label="Beads" value={n} onValueChange={(v) => size(v, 2)} options={[4, 5, 6, 7].map((v) => ({ value: v, label: `${v} beads` }))} />
        <LabeledSlider label="The swap reaches this many places round" value={k} min={1} max={n - 1} onValueChange={(v) => { setK(v); setHint(null); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => act(turn, 'turn')}>Turn</ActionButton>
          <ActionButton primary onClick={() => act(swap, 'swap')}>Swap</ActionButton>
          <ActionButton onClick={() => setHint(wayHome(where, turn, swap) ?? [])} disabled={home}>Show a way home</ActionButton>
          <ActionButton onClick={() => { let p = identity(n); for (let i = 0; i < 40; i++) p = compose(p, (i * i + moves) % 3 ? turn : swap); setWhere(isIdentity(p) ? swap.slice() : p); setMoves(0); setHint(null); }}>Mix</ActionButton>
        </div>
        <DemoNote>
          {home ? 'Every bead is home. ' : hint ? hint.length ? `${hint.length} moves: ${hint.slice(0, 24).join(', ')}${hint.length > 24 ? ', …' : ''}. ` : 'From here there is no way home with these two moves. ' : ''}
          This turn and this swap make {comma(count)} of the {comma(whole)} orders of {n} beads. {count === whole ? '' : `${k} and ${n} share the factor ${gcd(k, n)}. Two beads whose places are a multiple of ${gcd(k, n)} apart stay a multiple of ${gcd(k, n)} apart, whatever you do.`} {n === 5 || n === 7 ? `${n} is prime, so any swap will do.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
