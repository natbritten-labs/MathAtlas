'use client';

import React, { useState } from 'react';
import { compose, cycles, cycleText, fromCycles, identity, inverse, parseCycles, permOrder, seeded, shuffled, sign, type Perm } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, SERIES, TextBox, alpha, label, mark, several } from '../shared/kit';
import { Space } from '../shared/Space';

/** The pairs of strings that cross on the way down, and how far down each crossing is (0 to 1). */
export function crossings(p: Perm): { i: number; j: number; s: number }[] {
  const out: { i: number; j: number; s: number }[] = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) out.push({ i, j, s: (j - i) / (j - i + p[i] - p[j]) });
  return out;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Undoes `smooth` on 0 … 1. */
const unsmooth = (s: number) => 0.5 - Math.sin(Math.asin(1 - 2 * s) / 3);

const HEIGHT = 500;
const TOP = 34;
const GAP = 128;
const word = (p: Perm) => cycleText(p);

/** Two permutations as strings, one hung below the other. Drag the ends to change them. */
export function StringDiagram() {
  const [perms, setPerms] = useState<[Perm, Perm]>(() => [fromCycles([[0, 2, 4], [1, 5]], 7), fromCycles([[0, 1, 2, 3], [5, 6]], 7)]);
  const [typed, setTyped] = useState<[string | null, string | null]>([null, null]);
  const [seed, setSeed] = useState(3);
  const [held, setHeld] = useState<{ row: 0 | 1; from: number; x: number } | null>(null);
  const [a, b] = perms;
  const n = a.length;
  const both = compose(a, b);
  const loops = cycles(both, true);
  const colour = (() => {
    const c: string[] = new Array(n).fill(INK.idle);
    loops.filter((l) => l.length > 1).forEach((l, i) => l.forEach((x) => (c[x] = SERIES[i % SERIES.length])));
    return c;
  })();
  const errors = typed.map((t) => {
    if (t === null) return null;
    const r = parseCycles(t, n);
    return 'error' in r ? r.error : null;
  });
  const set = (next: [Perm, Perm]) => {
    setPerms(next);
    setTyped([null, null]);
  };
  const type = (row: 0 | 1, text: string) => {
    setTyped((t) => (row ? [t[0], text] : [text, t[1]]));
    const r = parseCycles(text, n);
    if (!('error' in r)) setPerms((p) => (row ? [p[0], fromCycles(r.cycles, n)] : [fromCycles(r.cycles, n), p[1]]));
  };
  const swapEnds = (row: 0 | 1, from: number, to: number) => {
    // The strings that end at two places change over.
    const q = perms[row].map((x) => (x === from ? to : x === to ? from : x));
    set(row ? [perms[0], q] : [q, perms[1]]);
  };
  const xOf = (i: number, w: number) => (w / n) * (i + 0.5);
  const [ca, cb] = [crossings(a), crossings(b)];
  const even = (p: Perm) => (sign(p) === 1 ? 'even' : 'odd');
  const order = permOrder(both);

  return (
    <DemoFrame>
      <Space
        still
        touch="pinch-zoom"
        height={HEIGHT}
        label={`Strings for a = ${word(a)} hung above strings for b = ${word(b)}. Together they give ${word(both)}. Use the text boxes below to change them without dragging.`}
        draw={(ctx, { width: w }) => {
          const rows = [TOP, TOP + GAP, TOP + 2 * GAP];
          [a, b].forEach((p, row) => {
            ctx.fillStyle = alpha(row ? INK.b : INK.a, 0.06);
            ctx.fillRect(0, rows[row], w, GAP);
            const start = row ? inverse(a) : identity(n);
            const paint = (i: number, halo: boolean) => {
              const x0 = xOf(i, w);
              const x1 = held && held.row === row && held.from === p[i] ? held.x : xOf(p[i], w);
              ctx.beginPath();
              for (let k = 0; k <= 26; k++) {
                const t = k / 26;
                const [x, y] = [x0 + (x1 - x0) * smooth(t), rows[row] + 8 + (GAP - 16) * t];
                if (k) ctx.lineTo(x, y);
                else ctx.moveTo(x, y);
              }
              ctx.strokeStyle = halo ? INK.background : colour[start[i]];
              ctx.lineWidth = halo ? 8 : 3.5;
              ctx.stroke();
            };
            for (let i = 0; i < n; i++) {
              paint(i, true);
              paint(i, false);
            }
            if (!held) for (const c of row ? cb : ca) {
              const x = xOf(c.i, w) + (xOf(p[c.i], w) - xOf(c.i, w)) * c.s;
              ctx.strokeStyle = INK.home;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(x, rows[row] + 8 + (GAP - 16) * unsmooth(c.s), 6, 0, 2 * Math.PI);
              ctx.stroke();
            }
            label(ctx, row ? 'b' : 'a', 8, rows[row] + GAP / 2, row ? INK.b : INK.a, 'left', 'italic 700 20px ui-serif, Georgia, serif');
          });
          rows.forEach((y, row) => {
            const whose = row === 0 ? identity(n) : row === 1 ? inverse(a) : inverse(both);
            for (let i = 0; i < n; i++) {
              const x = held && held.row === row - 1 && held.from === i ? held.x : xOf(i, w);
              const r = Math.min(13, w / n / 2 - 2);
              ctx.fillStyle = blendDot(colour[whose[i]]);
              ctx.beginPath();
              ctx.arc(x, y, r, 0, 2 * Math.PI);
              ctx.fill();
              mark(ctx, String(whose[i] + 1), x, y + 0.5, 14);
            }
          });
          // The cycles of the whole journey, as rings.
          const y0 = rows[2] + 30;
          const room = HEIGHT - y0 - 8;
          const total = loops.reduce((s, l) => s + Math.max(1.3, l.length), 0) + 0.5 * loops.length;
          let x = 0;
          for (const l of loops) {
            const share = ((Math.max(1.3, l.length) + 0.5) / total) * w;
            const r = l.length === 1 ? 0 : Math.max(8, Math.min(room / 2 - 16, share / 2 - 14, 11 * l.length));
            const [cx, cy] = [x + share / 2, y0 + room / 2];
            l.forEach((point, k) => {
              const at = (j: number) => -Math.PI / 2 + (j / l.length) * 2 * Math.PI;
              if (l.length > 1) {
                ctx.strokeStyle = colour[point];
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, r, at(k), at(k + 1));
                ctx.stroke();
                const m = at(k + 0.55);
                const [mx, my] = [cx + r * Math.cos(m), cy + r * Math.sin(m)];
                const [ux, uy] = [-Math.sin(m), Math.cos(m)];
                ctx.fillStyle = colour[point];
                ctx.beginPath();
                ctx.moveTo(mx + 5 * ux, my + 5 * uy);
                ctx.lineTo(mx - 3 * ux - 4 * uy, my - 3 * uy + 4 * ux);
                ctx.lineTo(mx - 3 * ux + 4 * uy, my - 3 * uy - 4 * ux);
                ctx.fill();
              }
            });
            l.forEach((point, k) => {
              const m = -Math.PI / 2 + (k / l.length) * 2 * Math.PI;
              const [px, py] = [cx + r * Math.cos(m), cy + r * Math.sin(m)];
              ctx.fillStyle = blendDot(colour[point]);
              ctx.beginPath();
              ctx.arc(px, py, 10, 0, 2 * Math.PI);
              ctx.fill();
              mark(ctx, String(point + 1), px, py + 0.5, 12);
            });
            x += share;
          }
        }}
        onGrab={(x, y, { width: w }) => {
          const row = Math.abs(y - (TOP + GAP)) < 30 ? 0 : Math.abs(y - (TOP + 2 * GAP)) < 30 ? 1 : -1;
          if (row < 0) return null;
          const from = Math.max(0, Math.min(n - 1, Math.floor((x / w) * n)));
          let to = from;
          return {
            move: (px) => {
              to = Math.max(0, Math.min(n - 1, Math.floor((px / w) * n)));
              setHeld({ row: row as 0 | 1, from, x: Math.max(8, Math.min(w - 8, px)) });
            },
            end: () => {
              setHeld(null);
              if (to !== from) swapEnds(row as 0 | 1, from, to);
            },
          };
        }}
      />
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextBox label="a, in cycles" value={typed[0] ?? cycleText(a)} onChange={(v) => type(0, v)} error={errors[0]} />
          <TextBox label="b, in cycles" value={typed[1] ?? cycleText(b)} onChange={(v) => type(1, v)} error={errors[1]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
            const r = seeded(seed);
            setSeed(seed + 1);
            set([shuffled(n, r), shuffled(n, r)]);
          }}>Two at random</ActionButton>
          <ActionButton onClick={() => set([a, inverse(a)])}>Make b undo a</ActionButton>
          <ActionButton onClick={() => set([a, a])}>Make b the same as a</ActionButton>
          <ActionButton onClick={() => set([b, a])}>Change their order</ActionButton>
        </div>
        <LabeledSlider label="Strings" value={n} min={3} max={10} onValueChange={(v) => {
          const r = seeded(40 + v);
          set([shuffled(v, r), shuffled(v, r)]);
        }} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${ca.length}, ${even(a)}`} label="crossings in a" />
          <DemoStat value={`${cb.length}, ${even(b)}`} label="crossings in b" />
          <DemoStat value={`${ca.length + cb.length}, ${even(both)}`} label="crossings in ab" />
        </div>
        <DemoCallout>
          Follow the strings from top to bottom and <em>a</em> then <em>b</em> comes to <strong className="font-mono">{word(both)}</strong>. {order === 1 ? <>Every number is back where it began, so each of the two undoes the other.</> : <>The rings show it as {several(loops.filter((l) => l.length > 1).length, 'cycle')}. Repeat it {several(order, 'time')} and everything is home again.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const blendDot = (c: string) => (c === INK.idle ? '#cbd5e1' : c);
