'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { allCovers, deckMoves, formatPerm, isRegular, loopsUpstairs, subgroupCount, type Cover } from '@/lib/algebraic-topology/covers';
import { arrow, Callout, disc, INK, Key, label, Legend, LETTER, plural, polyline, Stage, wordText } from '../shared/kit';

const SPACES: { id: string; name: string; letters: number; words: number[][]; most: number }[] = [
  { id: 'eight', name: 'Figure eight', letters: 2, words: [], most: 4 },
  { id: 'torus', name: 'Torus', letters: 2, words: [[1, 2, -1, -2]], most: 5 },
  { id: 'klein', name: 'Klein bottle', letters: 2, words: [[1, 2, 1, -2]], most: 5 },
  { id: 'projective', name: 'Projective plane', letters: 1, words: [[1, 1]], most: 5 },
  { id: 'double', name: 'Two handles', letters: 4, words: [[1, 2, -1, -2, 3, 4, -3, -4]], most: 2 },
];
/** One covering as a network: a dot for each sheet and an arrow for each letter leaving it. */
function drawCover(ctx: CanvasRenderingContext2D, c: Cover, X: number, Y: number, R: number, thick: number, names: boolean) {
  const at = (s: number): [number, number] => {
    const a = (2 * Math.PI * s) / c.sheets - Math.PI / 2;
    return c.sheets === 1 ? [X, Y] : [X + R * Math.cos(a), Y + R * Math.sin(a)];
  };
  const L = c.perms.length;
  c.perms.forEach((p, l) => p.forEach((to, s) => {
    const [a, b] = [at(s), at(to)];
    const colour = LETTER[l];
    let path: (t: number) => [number, number];
    if (to === s) {
      const out = c.sheets === 1 ? (2 * Math.PI * l) / L : Math.atan2(a[1] - Y, a[0] - X) + (l - (L - 1) / 2) * 0.95;
      const r = R * (0.24 + 0.05 * l);
      path = (t) => [a[0] + r * (Math.cos(out) - Math.cos(out + 2 * Math.PI * t)), a[1] + r * (Math.sin(out) - Math.sin(out + 2 * Math.PI * t))];
    } else {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Bend each arrow to its own right, more for later letters, so that a pair there and back stays apart.
      const bend = 0.13 + 0.15 * l;
      const m = [(a[0] + b[0]) / 2 - bend * (b[1] - a[1]), (a[1] + b[1]) / 2 + bend * (b[0] - a[0])];
      path = (t) => [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * (2 * m[k] - (a[k] + b[k]) / 2) + t * t * b[k]) as [number, number];
      if (d < 1) return;
    }
    polyline(ctx, Array.from({ length: 25 }, (_, i) => path(i / 24)), colour, thick);
    arrow(ctx, ...path(0.5), ...path(0.62), colour, thick, 4 + 3.2 * thick);
  }));
  for (let s = 0; s < c.sheets; s++) {
    disc(ctx, ...at(s), names ? 11 : 2.5 + 1.6 * thick, s ? INK.space : INK.law);
    if (!names) continue;
    ctx.fillStyle = '#0a0a1a';
    ctx.font = '700 13px ui-sans-serif, system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s + 1), at(s)[0], at(s)[1] + 1);
  }
}
/** Every connected covering with a given number of sheets, found by trying all wirings. */
export function CoverAtlasDemo() {
  const [id, setId] = useState('eight');
  const [sheets, setSheets] = useState(3);
  const [pick, setPick] = useState(2);
  const space = SPACES.find((s) => s.id === id)!;
  const n = Math.min(sheets, space.most);
  const covers = useMemo(() => allCovers(space.letters, space.words, n), [space, n]);
  const chosen = covers.length ? covers[Math.min(pick, covers.length - 1)] : null;
  const k = chosen ? covers.indexOf(chosen) : 0;
  const columns = (w: number) => Math.max(3, Math.min(9, Math.floor(w / 92)));
  const moves = chosen ? deckMoves(chosen).length : 0;
  const all = subgroupCount(covers);
  return (
    <DemoFrame>
      <Stage
        label={`${plural(covers.length, 'covering')} with ${plural(n, 'sheet')}. Arrow keys choose one.`}
        height={(w) => {
          const c = columns(w);
          return 250 + Math.ceil(Math.max(1, covers.length) / c) * (w / c);
        }}
        draw={(ctx, w) => {
          if (!chosen) {
            label(ctx, `No connected covering with ${n} sheets exists`, w / 2, 130, INK.text, 'center');
            return;
          }
          drawCover(ctx, chosen, w / 2, 125, n === 1 ? 60 : 72, 3, true);
          const c = columns(w);
          const box = w / c;
          covers.forEach((x, i) => {
            const [a, b] = [(i % c) * box, 250 + Math.floor(i / c) * box];
            ctx.fillStyle = i === k ? 'rgba(251, 113, 133, 0.22)' : isRegular(x) ? 'rgba(45, 212, 191, 0.12)' : 'rgba(148, 163, 184, 0.06)';
            ctx.fillRect(a + 3, b + 3, box - 6, box - 6);
            drawCover(ctx, x, a + box / 2, b + box / 2, box * 0.25, 1.5, false);
          });
        }}
        pointer={{
          start: (x, y, w) => {
            const c = columns(w);
            const i = Math.floor((y - 250) / (w / c)) * c + Math.floor(x / (w / c));
            if (y > 250 && i < covers.length) setPick(i);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d || !covers.length) return;
          e.preventDefault();
          setPick((k + d + covers.length) % covers.length);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Space below" value={id} onValueChange={(v) => { setId(v); setPick(0); }} options={SPACES.map((s) => ({ value: s.id, label: s.name }))} />
        <OptionGroup aria-label="Sheets" value={n} onValueChange={(v) => { setSheets(v); setPick(0); }} options={[1, 2, 3, 4, 5].filter((v) => v <= space.most).map((v) => ({ value: v, label: plural(v, 'sheet') }))} />
        <Legend>
          {Array.from({ length: space.letters }, (_, l) => <Key key={l} colour={LETTER[l]}>{'abcd'[l]}</Key>)}
          <Key colour={INK.fill}>teal ground: regular</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={covers.length} label="really different coverings" />
          <DemoStat value={all} label={`subgroups of index ${n} in the group of loops`} tone="amber" />
          <DemoStat value={moves || '–'} label="moves of the chosen one over itself" />
        </div>
        <Callout>
          {!chosen ? 'The group of the projective plane has two elements, so it has subgroups of index 1 and 2 and no others.'
            : <>The chosen one wires its sheets by {chosen.perms.map((p, l) => `${'abcd'[l]} = ${formatPerm(p)}`).join(', ')}. {moves === n ? 'It is regular: all its sheets look alike, and its subgroup is normal.' : `It is not regular. Seen from its ${n} dots it belongs to ${n / moves} different subgroups, which are conjugate to each other.`} From dot 1 the loops that close are built from {loopsUpstairs(chosen).map((w) => wordText(w)).slice(0, 9).join(', ') || 'nothing at all: this is the universal covering'}.</>}
        </Callout>
        <DemoNote>Each covering in one piece belongs to a subgroup of the group of loops, once a dot has been chosen as the place above home, and to a family of conjugate subgroups if none has been. That holds for every space with a universal covering. All {n === 1 ? 'wirings' : 'ways to shuffle the sheets'} were tried here, and those that differ only in the names of the sheets are shown once.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
