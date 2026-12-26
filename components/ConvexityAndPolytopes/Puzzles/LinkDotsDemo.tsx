'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { connected, dotsIn, LINKS, solidOfLinks, type Links } from '@/lib/polytopes/puzzles';
import { counts, edgesOf } from '@/lib/polytopes/solids';
import { mix, norm, scale } from '@/lib/polytopes/vec';
import { hull2, type P2 } from '@/lib/polytopes/flat';
import { Callout, disc, INK, LabeledSlider, line, Pair, Panel, Stage } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { nearestCorner, solid } from '../shared/solid';

const ALL: Links = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
const LETTERS = ['A', 'B', 'C', 'D'];
const TONES = [INK.shape, INK.answer, INK.partner];
const key = (links: Links) => links.map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join('')).sort().join(' ');
const sizeOf = (set: number) => dotsIn(set).length;
/** The five drawings with a name, whichever way round they are drawn. */
const nameOf = (links: Links): keyof typeof LINKS | null => {
  const deg = [0, 1, 2, 3].map((i) => links.filter((l) => l.includes(i)).length).sort().join('');
  const known: Record<string, keyof typeof LINKS> = { '0:0000': 'none', '3:1122': 'path', '3:1113': 'star', '4:2222': 'ring', '6:3333': 'all' };
  return known[`${links.length}:${deg}`] ?? null;
};
/** The dots of a row from end to end. */
const rowOf = (links: Links): number[] => {
  const near = (i: number) => links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []));
  const out = [[0, 1, 2, 3].find((i) => near(i).length === 1)!];
  while (out.length < 4) out.push(near(out[out.length - 1]).find((j) => !out.includes(j))!);
  return out;
};
/** Five letters with brackets: each group of neighbouring dots holds the letters on both sides of its signs. */
function bracketing(sets: readonly number[], row: readonly number[]): string {
  const open = Array(5).fill(0);
  const close = Array(5).fill(0);
  for (const s of sets) {
    const at = dotsIn(s).map((d) => row.indexOf(d));
    open[Math.min(...at)]++;
    close[Math.max(...at) + 1]++;
  }
  return [...'abcde'].map((c, i) => '('.repeat(open[i]) + c + ')'.repeat(close[i])).join('');
}
/** Four dots, some links, and the solid that belongs to them. */
export function LinkDotsDemo() {
  const [links, setLinks] = useState<Links>(LINKS.path.links);
  const [pick, setPick] = useState<number | null>(null);
  const [cuts, setCuts] = useState(99);
  const whole = useMemo(() => solidOfLinks(links)!, [links]);
  // First the four walls of the tetrahedron, then the cuts at its corners, then those at its edges.
  const order = useMemo(() => [...whole.sets].sort((a, b) => (sizeOf(a) === 1 ? 0 : 4 - sizeOf(a)) - (sizeOf(b) === 1 ? 0 : 4 - sizeOf(b)) || a - b), [whole]);
  const more = order.length - 4;
  const k = Math.min(cuts, more);
  const done = k >= more;
  const m = useMemo(() => (done ? whole : solidOfLinks(links, (s) => {
    const i = order.indexOf(s) - 4;
    return i < 0 ? 0 : 7 * (1 - Math.max(0, Math.min(1, k - i))) ** 1.6;
  }) ?? whole), [done, whole, links, order, k]);
  const size = useMemo(() => 1 / Math.max(...whole.points.map(norm)), [whole]);
  const front = useMemo(() => nearestCorner(whole.points), [whole]);
  const at = pick !== null && pick < whole.points.length ? pick : front;
  const wallsAt = (v: number) => whole.faces.flatMap((f, i) => (f.includes(v) ? [whole.wall[i]] : []));
  const mine = wallsAt(at).sort((a, b) => sizeOf(whole.sets[a]) - sizeOf(whole.sets[b]) || a - b);
  const near = edgesOf(whole.faces).flatMap(([a, b]) => (a === at ? [b] : b === at ? [a] : []));
  const over = mine.map((w) => near.find((v) => !wallsAt(v).includes(w))!);
  const swapped = over.map((v, i) => ({ to: v, out: whole.sets[mine[i]], in: whole.sets[wallsAt(v).find((w) => !mine.includes(w))!] }));
  const name = nameOf(links);
  const row = name === 'path' ? rowOf(links) : null;
  const say = (set: number) => dotsIn(set).map((i) => LETTERS[i]).join('');
  const shape = useMemo<Shape3>(() => {
    const s = solid({ points: m.points.map((p) => scale(p, size)), faces: m.faces }, {
      colour: (f) => {
        const i = done ? mine.indexOf(m.wall[f]) : -1;
        return i >= 0 ? TONES[i] : '#64748b';
      },
      alpha: 0.72, edge: '#e2e8f0', r: 0.011, corners: done ? INK.law : undefined, cornerIds: true, ball: 0.04,
    });
    if (!done) return s;
    const p = s.balls!.map((b) => b.at);
    s.balls![at] = { at: p[at], colour: INK.law, r: 0.075, id: at };
    s.labels = swapped.map((e, i) => ({ at: scale(mix(p[at], p[e.to], 0.5), 1.08), text: `${say(e.out)}→${say(e.in)}`, colour: TONES[i] }));
    return s;
  // The walls at the chosen corner follow from the solid and the corner.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, done, at, size]);
  const c = counts(m);
  const place = (w: number, h: number): P2[] => {
    const r = Math.min(w, h) * 0.27;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [w / 2 + x * r, h / 2 + y * r]);
  };
  const toggle = ([a, b]: readonly [number, number]) => {
    const has = links.some((l) => l.includes(a) && l.includes(b));
    setLinks(has ? links.filter((l) => !(l.includes(a) && l.includes(b))) : [...links, [a, b]]);
    setCuts(99);
    setPick(null);
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Groups that hang together, for the white corner" tone={INK.answer}>
          <Stage
            label={`Four dots with ${links.length} links and three groups`}
            height={(w) => Math.min(420, Math.max(270, w * 0.75))}
            draw={(ctx, w, h) => {
              const p = place(w, h);
              for (const [a, b] of ALL) line(ctx, ...p[a], ...p[b], 'rgba(148, 163, 184, 0.16)', 2, [3, 6]);
              for (const [a, b] of links) line(ctx, ...p[a], ...p[b], INK.law, 4);
              if (done) mine.forEach((q, i) => {
                const set = whole.sets[q];
                const gap = 14 + 9 * sizeOf(set);
                // A band round the dots: the hull of discs about them.
                const loop = hull2(dotsIn(set).flatMap((d) => Array.from({ length: 28 }, (_, t): P2 => [p[d][0] + gap * Math.cos((2 * Math.PI * t) / 28), p[d][1] + gap * Math.sin((2 * Math.PI * t) / 28)])));
                ctx.beginPath();
                loop.forEach(([x, y], t) => (t ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                ctx.closePath();
                ctx.fillStyle = `${TONES[i]}1c`;
                ctx.fill();
                ctx.strokeStyle = TONES[i];
                ctx.lineWidth = 2.6;
                ctx.stroke();
              });
              p.forEach(([x, y], i) => {
                disc(ctx, x, y, 12, INK.law);
                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 13px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(LETTERS[i], x, y + 0.5);
              });
            }}
          />
        </Panel>
        <Panel title={done ? 'The solid of this drawing: tap a corner' : 'The solid, being carved'} tone={INK.partner}>
          <Scene3 label={`A solid with ${c.V} corners and ${c.F} faces`} height={(w) => Math.min(420, Math.max(300, w * 0.95))} reach={done ? 1.12 : 1.12 + 0.9 * Math.min(1, (more - k) / 3)} shape={shape} onTap={(h) => done && h.kind === 'ball' && setPick(h.id)} />
        </Panel>
      </Pair>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Drawings">
          {Object.entries(LINKS).map(([id, l]) => (
            <button key={id} type="button" aria-pressed={key(l.links) === key(links)} onClick={() => { setLinks(l.links); setCuts(99); setPick(null); }} className="min-h-9 rounded-lg border border-border px-3 py-1.5 text-sm text-foreground aria-pressed:border-transparent aria-pressed:bg-rose-600 aria-pressed:text-white">{l.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Links">
          <span className="text-xs text-muted-foreground">Links</span>
          {ALL.map((l) => {
            const on = links.some((v) => v.includes(l[0]) && v.includes(l[1]));
            return <button key={l.join()} type="button" aria-pressed={on} onClick={() => toggle(l)} className="min-h-9 rounded-lg border border-border px-3 py-1.5 font-mono text-sm text-muted-foreground aria-pressed:border-white/70 aria-pressed:text-white">{LETTERS[l[0]]}–{LETTERS[l[1]]}</button>;
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Edges at the white corner">
          <span className="text-xs text-muted-foreground">Change a group</span>
          {swapped.map((e, i) => (
            <button key={i} type="button" disabled={!done} onClick={() => setPick(e.to)} className="min-h-9 rounded-lg border px-3 py-1.5 font-mono text-sm disabled:opacity-40" style={{ borderColor: TONES[i], color: TONES[i] }}>{say(e.out)} → {say(e.in)}</button>
          ))}
        </div>
        {more > 0 && <LabeledSlider label="Cuts made in the tetrahedron" value={k} min={0} max={more} step={0.05} displayValue={`${Math.floor(k)} of ${more}`} onValueChange={(v) => setCuts(v >= more ? 99 : v)} />}
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={c.V} label="corners" />
          <DemoStat value={c.F} label="faces" />
          <div className="col-span-2"><DemoStat value={name ? LINKS[name].solid : 'no common name'} label="what it is called" /></div>
        </div>
        <Callout>
          {!done
            ? 'Each cut takes off a corner or an edge of the tetrahedron, one for each group of two or three dots that hangs together.'
            : row
              ? `Read the dots along the row as the four signs in a product a·b·c·d·e. Each group is a bracket, so this corner says ${bracketing(mine.map((w) => whole.sets[w]), row)}. Crossing an edge moves one pair of brackets. All ${c.V} ways are here.`
              : name === 'all'
                ? 'Everything is linked, so every group counts. The three groups at a corner lie inside one another, which is the same as an order of the four dots.'
                : connected(15, links)
                  ? 'Every corner is a choice of three groups that do not cross or touch: one lies inside the other, or no link joins them. Change a group and you walk along an edge.'
                  : 'The drawing falls apart into pieces, and there are fewer groups. Add a link and the solid gets a new cut.'}
        </Callout>
        <DemoNote>A wall stands for a group; the three coloured faces are the three groups in the first picture. Adding a link never fills a cut, it only makes new ones.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
