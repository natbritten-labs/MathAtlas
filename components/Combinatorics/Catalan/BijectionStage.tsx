'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bigBelow, makeRng } from '@/lib/combinatorics/random';
import { catalan, full } from '@/lib/combinatorics/exact';
import { depths, diagonals, exitsToWord, pullTo, reconnect, rotateUp, swapAt, treeToTriangles, treeToWord, wordAt, wordRank, wordToExits, wordToPairs, wordToTree, type Word } from '@/lib/combinatorics/catalan';
import { useTween } from '../shared/useTween';
import { DemoCallout, INK, Stage, WRAP_STAT, Words, pressable, tint } from '../shared/kit';

const VIEWS = ['path', 'polygon', 'tree', 'hands', 'brackets', 'siding', 'table'] as const;
type View = (typeof VIEWS)[number];
const NAME: Record<View, string> = { path: 'Mountain path', polygon: 'Cut polygon', tree: 'Binary tree', hands: 'Handshakes', brackets: 'Brackets', siding: 'Railway siding', table: 'Two-row table' };
const TRY: Record<View, string> = {
  path: 'Drag the path up or down anywhere, or tap a yellow corner to turn it over. The path may touch the ground but never go below it.',
  polygon: 'Tap a cut to flip it to the other diagonal of its four-sided gap. The cuts never cross.',
  tree: 'Tap a node to lift it above its parent. The order from side to side stays the same.',
  hands: 'Tap two people who should shake hands. Their old partners then shake with each other, as long as no arms cross.',
  brackets: 'Tap a bracket to swap it with the next one. Every bracket that opens must close.',
  siding: 'Cars 1, 2, 3 and so on roll into a dead-end siding and back out. Tap a car to let it leave one place later, if the siding allows it.',
  table: 'Rows grow to the side and columns grow downwards. Tap a number to swap it with the next one.',
};
const START: Word = [true, true, false, true, true, false, false, false, true, false, true, true, false, false].map(Boolean);

/** Everything the views draw, as one list of numbers in a unit square, so that all of them move together. */
function layout(w: Word): number[] {
  const n = w.length / 2;
  const tree = wordToTree(w);
  const out: number[] = [];
  let height = 0;
  out.push(0);
  for (const up of w) out.push((height += up ? 1 : -1));
  // Where the k-th pair opens and closes.
  for (const [a, b] of wordToPairs(w)) out.push(a, b);
  // Corners of triangle k as places round the polygon.
  for (const t of treeToTriangles(tree)) out.push(...t);
  const d = depths(tree);
  out.push(...d);
  // Place in the order of leaving of car c, for c = 1 … n.
  const exits = wordToExits(w);
  for (let c = 1; c <= n; c++) out.push(exits.indexOf(c));
  return out;
}

/** Seven pictures of one Catalan object. Change any of them and the rest follow. */
export function BijectionStage() {
  const [word, setWord] = useState<Word>(START);
  const [focus, setFocus] = useState<View>('path');
  const [hand, setHand] = useState<number | null>(null);
  const [refused, setRefused] = useState(false);
  const rng = useRef(makeRng(14));
  // Where the large path lies on the page, for dragging it.
  const ground = useRef({ left: 0, step: 1, base: 0 });
  const pulled = useRef(false);
  const n = word.length / 2;
  const target = useMemo(() => layout(word), [word]);
  const v = useTween(target);
  const tree = useMemo(() => wordToTree(word), [word]);
  const total = catalan(n);
  const rank = wordRank(word);

  const heights = v.slice(0, 2 * n + 1);
  const pair = (k: number): [number, number] => [v[2 * n + 1 + 2 * k], v[2 * n + 2 + 2 * k]];
  const corner = (k: number): [number, number, number] => [v[4 * n + 1 + 3 * k], v[4 * n + 2 + 3 * k], v[4 * n + 3 + 3 * k]];
  const depth = (k: number) => v[7 * n + 1 + k];
  const leaving = (c: number) => v[8 * n + 1 + c - 1];
  const nodes = Array.from({ length: n }, (_, k) => k);
  /** The colour of place i in the word is that of its bracket pair. */
  const owner = useMemo(() => {
    const of = new Array<number>(2 * n).fill(0);
    wordToPairs(word).forEach(([a, b], k) => (of[a] = of[b] = k));
    return of;
  }, [word, n]);

  const edit = (next: Word | null) => {
    setRefused(next === null);
    if (next) setWord(next);
  };
  const jump = (k: bigint) => {
    setRefused(false);
    setHand(null);
    setWord(wordAt(n, k));
  };
  const shake = (i: number) => {
    if (hand === null || hand === i) return setHand(hand === i ? null : i);
    edit(reconnect(word, hand, i));
    setHand(null);
  };
  const delay = (c: number) => {
    const exits = wordToExits(word);
    const i = exits.indexOf(c);
    if (i === n - 1) return setRefused(true);
    [exits[i], exits[i + 1]] = [exits[i + 1], exits[i]];
    edit(exitsToWord(exits));
  };

  /** One view, drawn w by h. `live` views can be edited; the small ones are only pictures. */
  const draw = (view: View, w: number, h: number, live: boolean): React.ReactNode => {
    const press = (label: string, act: () => void) => (live ? pressable(label, act) : {});
    const thin = live ? 1 : 0.6;
    const m = live ? 26 : 8;
    if (view === 'path') {
      // The large picture has room for the highest path, so that its scale stays put while it is dragged.
      const top = live ? n : Math.max(2, ...heights);
      const step = Math.min((w - 2 * m) / (2 * n), (h - 2 * m) / top, live ? 58 : 99);
      const left = (w - 2 * n * step) / 2;
      const base = (h + top * step) / 2;
      if (live) ground.current = { left, step, base };
      const at = (i: number, y = heights[i]): [number, number] => [left + i * step, base - y * step];
      const between = (x: number) => {
        const i = Math.min(2 * n - 1, Math.floor(x));
        return heights[i] + (heights[i + 1] - heights[i]) * (x - i);
      };
      return (
        <>
          {live && Array.from({ length: 2 * n + 1 }, (_, i) => Array.from({ length: Math.floor(Math.min(i, 2 * n - i) / 2) + 1 }, (_, j) => <circle key={`${i}-${j}`} cx={at(i)[0]} cy={at(i, (i % 2) + 2 * j)[1]} r={1.6} fill={INK.muted} />))}
          <line x1={left - 8} x2={left + 2 * n * step + 8} y1={base} y2={base} stroke={INK.axis} />
          {nodes.map((k) => {
            // The layer between the two steps of a pair, in its colour.
            const [a, b] = pair(k);
            const low = between(a);
            return <polygon key={k} points={[at(a, low), at(a + 1, low + 1), at(b, low + 1), at(b + 1, low)].map((p) => p.join()).join(' ')} fill={tint(k)} fillOpacity={0.26} style={{ pointerEvents: 'none' }} />;
          })}
          {word.map((_, i) => {
            const [a, b] = [at(i), at(i + 1)];
            return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={tint(owner[i])} strokeWidth={live ? 6 : 3} strokeLinecap="round" />;
          })}
          {live && Array.from({ length: 2 * n - 1 }, (_, i) => i + 1).map((i) => {
            const ok = word[i - 1] !== word[i] && swapAt(word, i - 1) !== null;
            const [x, y] = at(i);
            return ok ? (
              <g key={i} {...pressable(word[i - 1] ? `Push peak ${i} down` : `Pull valley ${i} up`, () => {})} onClick={(e) => { if (e.detail === 0) edit(swapAt(word, i - 1)); }} onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                edit(swapAt(word, i - 1));
              }}>
                <circle cx={x} cy={y} r={Math.max(14, step / 2)} fill="transparent" />
                <circle cx={x} cy={y} r={7} fill={INK.background} stroke={INK.point} strokeWidth={2.5} />
              </g>
            ) : <circle key={i} cx={x} cy={y} r={3} fill={INK.dim} />;
          })}
        </>
      );
    }
    if (view === 'polygon') {
      const r = Math.min(w, h) / 2 - (live ? 24 : 6);
      const at = (i: number, q = r): [number, number] => {
        const a = Math.PI / 2 + Math.PI / (n + 2) + (2 * Math.PI * i) / (n + 2);
        return [w / 2 + q * Math.cos(a), h / 2 + q * Math.sin(a)];
      };
      return (
        <>
          {nodes.map((k) => {
            const pts = corner(k).map((c) => at(c));
            const [x, y] = [0, 1].map((j) => pts.reduce((s, p) => s + p[j], 0) / 3);
            return (
              <g key={k}>
                <polygon points={pts.map((p) => p.join()).join(' ')} fill={tint(k)} fillOpacity={0.82} stroke={INK.background} strokeWidth={2 * thin} strokeLinejoin="round" />
                {live && <Words x={x} y={y} size={12} bold colour={INK.background} halo={false}>{String(k + 1)}</Words>}
              </g>
            );
          })}
          {live && diagonals(tree).map(({ node, ends }) => {
            const [a, b] = [at(ends[0]), at(ends[1])];
            return (
              <g key={node} {...press(`Flip the cut from corner ${ends[0]} to corner ${ends[1]}`, () => edit(treeToWord(rotateUp(tree, node))))}>
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="transparent" strokeWidth={22} />
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK.exact} strokeWidth={3} />
              </g>
            );
          })}
        </>
      );
    }
    if (view === 'tree') {
      const deep = Math.max(1, ...nodes.map(depth));
      const dx = Math.min((w - 2 * m) / n, live ? 74 : 99);
      const dy = Math.min((h - 2 * m) / deep, live ? 62 : 99);
      const at = (k: number): [number, number] => [w / 2 + (k - (n - 1) / 2) * dx, (h - deep * dy) / 2 + depth(k) * dy];
      return (
        <>
          {nodes.flatMap((k) => [tree.left[k], tree.right[k]].filter((c) => c >= 0).map((c) => <line key={`${k}-${c}`} x1={at(k)[0]} y1={at(k)[1]} x2={at(c)[0]} y2={at(c)[1]} stroke={INK.dim} strokeWidth={2.5 * thin} />))}
          {nodes.map((k) => {
            const [x, y] = at(k);
            const top = k === tree.root;
            return (
              <g key={k} {...(top ? {} : press(`Lift node ${k + 1} above its parent`, () => edit(treeToWord(rotateUp(tree, k)))))}>
                {live && <circle cx={x} cy={y} r={20} fill="transparent" />}
                <circle cx={x} cy={y} r={live ? 14 : 5} fill={tint(k)} stroke={top && live ? INK.exact : 'none'} strokeWidth={2} />
                {live && <Words x={x} y={y + 1} size={12} bold colour={INK.background} halo={false}>{String(k + 1)}</Words>}
              </g>
            );
          })}
        </>
      );
    }
    if (view === 'hands') {
      const r = Math.min(w, h) / 2 - (live ? 28 : 8);
      const at = (i: number): [number, number] => {
        const a = -Math.PI / 2 + Math.PI / (2 * n) + (Math.PI * i) / n;
        return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)];
      };
      return (
        <>
          <circle cx={w / 2} cy={h / 2} r={r} fill="none" stroke={INK.grid} />
          {nodes.map((k) => {
            const [a, b] = pair(k);
            const [p, q] = [at(a), at(b)];
            const pull = 0.35;
            const c = [w / 2 + ((p[0] + q[0]) / 2 - w / 2) * pull, h / 2 + ((p[1] + q[1]) / 2 - h / 2) * pull];
            return <path key={k} d={`M${p[0]},${p[1]} Q${c[0]},${c[1]} ${q[0]},${q[1]}`} fill="none" stroke={tint(k)} strokeWidth={live ? 5 : 3} strokeLinecap="round" />;
          })}
          {word.map((_, i) => {
            const [x, y] = at(i);
            return (
              <g key={i} {...press(`Person ${i + 1}${hand === i ? ', picked' : ''}`, () => shake(i))}>
                {live && <circle cx={x} cy={y} r={18} fill="transparent" />}
                <circle cx={x} cy={y} r={live ? 12 : 3.5} fill={live ? INK.panel : tint(owner[i])} stroke={hand === i && live ? INK.point : tint(owner[i])} strokeWidth={hand === i ? 4 : 2} />
                {live && <Words x={x} y={y + 1} size={11} halo={false}>{String(i + 1)}</Words>}
              </g>
            );
          })}
        </>
      );
    }
    if (view === 'brackets') {
      const across = live && w < 480 && n > 6 ? n : 2 * n;
      const cell = Math.min((w - (live ? 16 : 6)) / across, live ? 46 : 18);
      const rows = (2 * n) / across;
      const at = (i: number): [number, number] => [w / 2 + ((i % across) - (across - 1) / 2) * cell, h / 2 + (Math.floor(i / across) - (rows - 1) / 2) * 70];
      return word.map((up, i) => {
        const [x, y] = at(i);
        return (
          <g key={i} {...(live && i < 2 * n - 1 ? press(`Place ${i + 1}, ${up ? 'opening' : 'closing'}: swap with the next`, () => (word[i] === word[i + 1] ? setRefused(true) : edit(swapAt(word, i)))) : {})}>
            {live && <rect x={x - cell / 2} y={y - 32} width={cell} height={64} fill="transparent" />}
            <text x={x} y={y} fontSize={live ? Math.min(46, cell * 1.6) : Math.min(24, cell * 2)} textAnchor="middle" dominantBaseline="central" fill={tint(owner[i])} fontWeight={700}>{up ? '(' : ')'}</text>
            {live && <Words x={x} y={y + 38} size={10} colour={INK.dim}>{String(owner[i] + 1)}</Words>}
          </g>
        );
      });
    }
    if (view === 'siding') {
      const cell = Math.min((w - (live ? 24 : 8)) / n, live ? 54 : 22);
      const size = cell * 0.82;
      const x = (i: number) => w / 2 + (i - (n - 1) / 2) * cell;
      const [y1, y2] = live ? [h * 0.2, h * 0.8] : [h * 0.22, h * 0.78];
      // Car c completes pair k: the pair that opens c-th.
      const opened = word.map((up, i) => (up ? owner[i] : -1)).filter((k) => k >= 0);
      return (
        <>
          <line x1={x(0) - cell / 2} x2={x(n - 1) + cell / 2} y1={y1 + size / 2 + 3} y2={y1 + size / 2 + 3} stroke={INK.axis} />
          <line x1={x(0) - cell / 2} x2={x(n - 1) + cell / 2} y1={y2 + size / 2 + 3} y2={y2 + size / 2 + 3} stroke={INK.axis} />
          {live && <Words x={12} y={y1 - size / 2 - 12} anchor="start" size={11} colour={INK.dim}>arriving, 1 first</Words>}
          {live && <Words x={12} y={y2 + size / 2 + 18} anchor="start" size={11} colour={INK.dim}>leaving, first to last</Words>}
          {nodes.map((i) => {
            const c = i + 1;
            const to = x(leaving(c));
            const colour = tint(opened[i]);
            return (
              <g key={c}>
                <path d={`M${x(i)},${y1 + size / 2} C${x(i)},${(y1 + y2) / 2} ${to},${(y1 + y2) / 2} ${to},${y2 - size / 2}`} fill="none" stroke={colour} strokeWidth={live ? 2.5 : 1.5} opacity={0.7} />
                {[[x(i), y1], [to, y2]].map(([px, py], j) => (
                  <g key={j} {...(j ? press(`Car ${c}: leave one place later`, () => delay(c)) : {})}>
                    <rect x={px - size / 2} y={py - size / 2} width={size} height={size} rx={live ? 6 : 3} fill={colour} />
                    {size > 14 && <Words x={px} y={py + 1} size={Math.max(10, Math.min(16, size * 0.45))} bold colour={INK.background} halo={false}>{String(c)}</Words>}
                  </g>
                ))}
              </g>
            );
          })}
        </>
      );
    }
    const cell = Math.min((w - (live ? 20 : 8)) / n, live ? 58 : 30, h / 2.4);
    const opens = word.flatMap((up, i) => (up ? [i] : []));
    const closes = word.flatMap((up, i) => (up ? [] : [i]));
    return [opens, closes].map((row, r) => row.map((i, c) => {
      const [x, y] = [w / 2 + (c - (n - 1) / 2) * cell, h / 2 + (r - 0.5) * cell];
      return (
        <g key={`${r}-${c}`} {...(live && i < 2 * n - 1 ? press(`${i + 1}: swap with ${i + 2}`, () => (word[i] === word[i + 1] ? setRefused(true) : edit(swapAt(word, i)))) : {})}>
          <rect x={x - cell / 2 + 1} y={y - cell / 2 + 1} width={cell - 2} height={cell - 2} rx={live ? 6 : 2} fill={INK.panel} stroke={tint(owner[i])} strokeWidth={live ? 2.5 : 1.5} />
          {cell > 15 && <Words x={x} y={y + 1} size={Math.max(10, Math.min(18, cell * 0.42))} bold halo={false} colour={tint(owner[i])}>{String(i + 1)}</Words>}
        </g>
      );
    }));
  };
  const resize = (m: number) => {
    setHand(null);
    setRefused(false);
    // Keep the start of the old object where it fits.
    const next: boolean[] = [];
    let h = 0;
    for (let i = 0; i < 2 * m; i++) {
      const left = 2 * m - i;
      const up = h === 0 || (h < left && (word[i] ?? true));
      next.push(up);
      h += up ? 1 : -1;
    }
    setWord(next);
  };
  const share = Number((rank * BigInt(1000)) / (total > BigInt(1) ? total - BigInt(1) : BigInt(1)));
  return (
    <DemoFrame>
      <Stage<{ i: number; word: Word }>
        height={(w) => (w < 480 ? 300 : 370)}
        label={`${NAME[focus]}, object ${full(rank + BigInt(1))} of ${full(total)}`}
        drag={focus === 'path' ? {
          start: (x, y) => {
            const { left, step, base } = ground.current;
            const i = Math.round((x - left) / step);
            if (i < 1 || i >= 2 * n || Math.abs(base - heights[i] * step - y) > Math.max(24, step)) return null;
            pulled.current = false;
            return { i, word };
          },
          move: (_x, y, from) => {
            const { step, base } = ground.current;
            // Always from the path as it was, so that going back undoes the pull.
            const next = pullTo(from.word, from.i, (base - y) / step);
            if (next.join() === word.join()) return;
            pulled.current = true;
            edit(next);
          },
          end: ({ i, word: old }) => {
            if (!pulled.current && old[i - 1] !== old[i]) edit(swapAt(old, i - 1));
          },
        } : undefined}
      >
        {(w, h) => draw(focus, w, h, true)}
      </Stage>
      <div className="grid grid-cols-3 gap-px p-px sm:grid-cols-6" style={{ background: INK.grid }}>
        {VIEWS.filter((x) => x !== focus).map((x) => (
          <button key={x} type="button" onClick={() => { setFocus(x); setRefused(false); setHand(null); }} className="group cursor-pointer text-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-300" style={{ background: INK.background }} aria-label={`Bring forward: ${NAME[x]}`}>
            <span className="pointer-events-none block">
              <svg viewBox="0 0 132 96" className="block w-full" aria-hidden>{draw(x, 132, 96, false)}</svg>
            </span>
            <span className="block px-1 pb-1.5 text-[11px] leading-tight group-hover:underline" style={{ color: INK.dim }}>{NAME[x]}</span>
          </button>
        ))}
      </div>
      <DemoControls>
        <LabeledSlider label="Size n" value={n} min={2} max={10} onValueChange={resize} />
        <LabeledSlider label="All of them, in order" displayValue={`${full(rank + BigInt(1))} of ${full(total)}`} value={share} min={0} max={1000} onValueChange={(s) => jump(((total - BigInt(1)) * BigInt(s) + BigInt(500)) / BigInt(1000))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => jump((rank + total - BigInt(1)) % total)}>Previous</ActionButton>
          <ActionButton onClick={() => jump((rank + BigInt(1)) % total)}>Next</ActionButton>
          <ActionButton onClick={() => jump(bigBelow(total, rng.current))}>Any one</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={full(total)} label={`objects of size ${n}, in every one of the seven forms`} />
          <DemoStat className={WRAP_STAT} value={Array.from({ length: Math.min(n, 7) }, (_, i) => full(catalan(i + 1))).join(', ')} label={`the Catalan numbers for n = 1 to ${Math.min(n, 7)}`} tone="cyan" />
        </div>
        <DemoCallout tone={refused ? 'rose' : undefined}>
          {refused
            ? { path: 'That would take the path underground.', polygon: 'That cut cannot be flipped.', tree: 'That node cannot be lifted.', hands: 'Those two cannot shake hands now: some arms would cross, or they already do.', brackets: 'That swap changes nothing, or closes a bracket before it opens.', siding: 'The siding cannot do that. A car further in is stuck behind the ones in front of it.', table: 'That swap would put a larger number above or before a smaller one.' }[focus]
            : `${TRY[focus]} ${hand !== null ? `Person ${hand + 1} is waiting for a partner.` : 'Each colour and number marks the same item in all seven pictures.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
