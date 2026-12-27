'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeSurface } from '@/lib/algebraic-topology/surface';
import { amount, cutsAt, fairCuts, pointOf, zeroLine } from '@/lib/algebraic-topology/weather';
import { unit } from '@/lib/polytopes/vec';
import { Callout, disc, fmt, INK, Key, Legend, line, Panel, plural, Scene3, Stage, type Shape3 } from '../shared/kit';
import { meet, skin, tube } from '../shared/draw';

const COLOURS = ['#fb7185', '#38bdf8', '#fde047', '#2dd4bf'];
const NAMES = ['red', 'blue', 'yellow', 'green'];
const START = [0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0];
const BALL = (() => {
  const s = makeSurface('sphere', 0.11);
  const points = s.points.map((p) => unit(p));
  return { ...s, points, normals: points };
})();
/** The three circles where one of the pieces has no length. */
const CIRCLES = [0, 1, 2].flatMap((i) => tube(Array.from({ length: 72 }, (_, k) => {
  const p = [0, 0, 0];
  [p[(i + 1) % 3], p[(i + 2) % 3]] = [1.004 * Math.cos((Math.PI * k) / 36), 1.004 * Math.sin((Math.PI * k) / 36)];
  return p;
}), '#64748b', 0.007, true));
/** Beads in a random order, an even number of each kind. */
const deal = (kinds: number): number[] => {
  const beads = Array.from({ length: kinds }, () => 2 * (2 + Math.floor(Math.random() * 3))).flatMap((n, k) => new Array<number>(n).fill(k));
  for (let i = beads.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [beads[i], beads[j]] = [beads[j], beads[i]];
  }
  return beads;
};
/** Two thieves share an open necklace fairly. With k kinds of beads, k cuts are always enough. */
export function NecklaceDemo() {
  const [kinds, setKinds] = useState(2);
  const [beads, setBeads] = useState(START);
  const [{ cuts, swapped }, setSplit] = useState<{ cuts: number[]; swapped: boolean }>({ cuts: [3, 14], swapped: false });
  const setCuts = (f: (l: number[]) => number[]) => setSplit((v) => ({ cuts: f(v.cuts), swapped: v.swapped }));
  const [cursor, setCursor] = useState(6);
  const n = beads.length;
  const first = Array.from({ length: kinds }, (_, k) => amount(beads, k, cuts, swapped));
  const whole = Array.from({ length: kinds }, (_, k) => beads.filter((b) => b === k).length);
  const fair = first.every((v, k) => Math.abs(2 * v - whole[k]) < 1e-6);
  const answer = useMemo(() => fairCuts(beads, kinds), [beads, kinds]);
  const toggle = (c: number) => {
    setCursor(c);
    if (c > 0 && c < n) setCuts((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c].sort((a, b) => a - b)));
  };
  /** The parts of a bead between the cuts, and who gets each: 0 above, 1 below. */
  const parts = (i: number) => {
    const ends = [i, ...cuts.filter((c) => c > i && c < i + 1), i + 1];
    return ends.slice(1).map((to, k) => ({ from: ends[k] - i, to: to - i, who: (cuts.filter((c) => c <= ends[k]).length + (swapped ? 1 : 0)) % 2 }));
  };
  const per = (w: number) => (w < 560 ? Math.ceil(n / 2) : n);
  const load = (k: number) => {
    const b = deal(k);
    setKinds(k);
    setBeads(b);
    setSplit({ cuts: [], swapped: false });
    setCursor(1);
  };
  const place = (w: number, i: number): [number, number, number] => {
    const p = per(w);
    const box = Math.min(40, (w - 24) / p);
    return [(w - box * p) / 2 + ((i % p) + 0.5) * box, 74 + Math.floor(i / p) * 130, box];
  };
  // With two kinds, every way to cut is a point of an ordinary ball.
  const lines = useMemo(() => (kinds > 2 ? [] : [0, 1].map((k) => zeroLine(BALL, BALL.points.map((p) => {
    const c = cutsAt(p, beads.length);
    return amount(beads, k, c.cuts, c.swapped) - beads.filter((b) => b === k).length / 2;
  })))), [beads, kinds]);
  const at = cuts.length < 3 ? pointOf(cuts, swapped, n) : null;
  const ball = useMemo((): Shape3 => ({
    faces: skin(BALL, '#312e81'),
    rods: [...CIRCLES, ...lines.flatMap((l, k) => l.flatMap(([a, b]) => tube([a, b].map((v) => v.map((x) => 1.008 * x)), COLOURS[k], 0.014)))],
  }), [lines]);
  const scene: Shape3 = { ...ball, balls: at ? [{ at: at.map((v) => 1.01 * v), colour: INK.law, r: 0.075, id: 0 }, { at: at.map((v) => -1.01 * v), colour: '#94a3b8', r: 0.045 }] : [] };
  /** Goes to a point of the ball. Cuts that come close to the gap between two beads slip into it. */
  const go = (p: readonly number[]) => {
    const c = cutsAt(p, n);
    const near = c.cuts.map((v) => (Math.abs(v - Math.round(v)) < 0.16 ? Math.round(v) : v));
    if (near.every((v, i) => v > 0 && v < n && (!i || v > near[i - 1]))) setSplit({ cuts: near, swapped: c.swapped });
  };
  return (
    <DemoFrame>
      <Stage
        label={`${n} beads with ${plural(cuts.length, 'cut')}. Arrow keys move along the string, space cuts.`}
        height={(w) => (per(w) < n ? 270 : 150)}
        draw={(ctx, w) => {
          beads.forEach((b, i) => {
            const [x, y, box] = place(w, i);
            const list = parts(i);
            const last = list[list.length - 1].who ? 22 : -22;
            if (i + 1 < n && (i + 1) % per(w) && !cuts.includes(i + 1)) line(ctx, x, y + last, x + box, y + last, INK.mute, 2);
            if (i === 0 && per(w) < n) line(ctx, 8, y, w - 8, y, INK.grid, 1);
            const r = Math.min(13, box * 0.42);
            for (const q of list) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(x - r + 2 * r * q.from, y - 50, 2 * r * (q.to - q.from), 100);
              ctx.clip();
              disc(ctx, x, y + (q.who ? 22 : -22), r, COLOURS[b]);
              ctx.restore();
            }
          });
          for (let c = 1; c < n; c++) {
            const [x, y, box] = place(w, c);
            const X = c % per(w) ? x - box / 2 : x - box / 2 - 1;
            if (c === cursor && !cuts.includes(c)) line(ctx, X, y - 40, X, y + 40, 'rgba(248, 250, 252, 0.35)', 1.5, [4, 4]);
          }
          for (const c of cuts) {
            const [x, y, box] = place(w, Math.floor(c));
            const X = x + (c % 1 ? Math.min(13, box * 0.42) * (2 * (c % 1) - 1) : -box / 2);
            line(ctx, X, y - 48, X, y + 48, INK.law, 2.5);
          }
        }}
        pointer={{
          start: (x, y, w) => {
            let [best, far] = [0, 22];
            for (let c = 1; c < n; c++) {
              const [px, py, box] = place(w, c);
              const d = Math.abs(px - box / 2 - x) + (Math.abs(py - y) > 65 ? 1000 : 0);
              if (d < far) [best, far] = [c, d];
            }
            if (best) toggle(best);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setCursor(Math.min(n - 1, cursor + 1));
          else if (e.key === 'ArrowLeft') setCursor(Math.max(1, cursor - 1));
          else if (e.key === ' ' || e.key === 'Enter') toggle(cursor);
          else return;
          e.preventDefault();
        }}
      />
      {kinds === 2 && (
        <Panel title="All ways to cut at most twice, one point for each. Drag the white dot">
          <Scene3 shape={scene} reach={1.2} label="A ball whose points are the ways to cut the string" height={(w) => Math.min(380, Math.max(270, w * 0.5))} start={[[0.919, 0.395, 0], [-0.231, 0.538, 0.811], [0.32, -0.745, 0.585]]}
            grab={(hit, eye) => (hit.kind === 'ball' && hit.id === 0 ? { move: (x, y) => { const m = meet(eye, BALL, x, y); if (m) go(unit(m.at)); } } : null)} />
        </Panel>
      )}
      <DemoControls>
        <OptionGroup aria-label="Kinds of beads" value={kinds} onValueChange={load} options={[2, 3, 4].map((k) => ({ value: k, label: `${k} kinds` }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!answer} onClick={() => answer && setSplit({ cuts: answer, swapped: false })}>Find fair cuts</ActionButton>
          <ActionButton onClick={() => setCuts(() => [])}>Mend the string</ActionButton>
          <ActionButton onClick={() => load(kinds)}>Another necklace</ActionButton>
        </div>
        <Legend>{NAMES.slice(0, kinds).map((name, k) => <Key key={name} colour={COLOURS[k]} dot>{fmt(first[k], Number.isInteger(first[k]) ? 0 : 1)} of {whole[k]} {name} above</Key>)}{kinds === 2 && <Key colour={INK.law}>on the ball: red line, red is shared fairly; blue line, blue is</Key>}</Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={cuts.length} label={`cuts made; ${kinds} are always enough`} alarming={cuts.length > kinds} />
          <DemoStat value={fair ? 'fair' : 'not fair'} label="each gets half of every kind" tone={fair ? 'cyan' : 'amber'} />
        </div>
        <Callout>{fair ? (cuts.length <= kinds ? `Fair, with ${plural(cuts.length, 'cut')} for ${kinds} kinds.` : `Fair, but with more cuts than needed: ${kinds} are enough.`) : 'Tap between two beads to cut or to mend. The pieces go in turn to the thief above and the thief below.'} However the beads are strung, {kinds} cuts can do it, and the reason is a sphere of dimension {kinds}.{kinds === 2 ? (at ? ' On the ball, the two lines have to cross, for the same reason as the lines of equal warmth and equal pressure on a globe.' : ' With more than two cuts there is no point on the ball for your string.') : ' It has too many dimensions to draw. With two kinds it is an ordinary ball.'}</Callout>
        <DemoNote>The lengths of the {kinds + 1} pieces, with a sign for who gets each, are the coordinates of a point on a sphere of dimension {kinds}. The opposite point swaps the thieves. A theorem of Karol Borsuk and Stanisław Ulam from 1933 then gives a point where both get the same. “Find fair cuts” does not use the theorem: it tries all cuts, few before many. Noga Alon and Douglas West gave this proof in 1986.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
