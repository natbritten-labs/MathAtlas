'use client';

import React, { useMemo, useRef, useState } from 'react';
import { describe, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { orders, times, type FiniteGroup } from '@/lib/group-theory/finite';
import { QUESTIONS, piles } from '@/lib/group-theory/tests-of-kind';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, OptionGroup, ToggleButton, alpha, label, listed, shade, several, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { useGroupList } from '../shared/useHelper';

const SIZES = [8, 12, 16, 18, 24, 27, 32];
const pictures = new WeakMap<FiniteGroup, HTMLCanvasElement>();
/** The table of a group as a small picture, coloured by the order of each product. */
function picture(G: FiniteGroup): HTMLCanvasElement {
  const old = pictures.get(G);
  if (old) return old;
  const c = document.createElement('canvas');
  const px = Math.max(3, Math.floor(96 / G.n));
  c.width = c.height = G.n * px;
  const ctx = c.getContext('2d');
  const o = orders(G);
  const kinds = [...new Set(o)].sort((a, b) => a - b);
  if (ctx) for (let a = 0; a < G.n; a++) for (let b = 0; b < G.n; b++) {
    const k = kinds.indexOf(o[times(G, a, b)]);
    ctx.fillStyle = k === 0 ? INK.home : ORDER_COLOURS[(k - 1) % ORDER_COLOURS.length];
    ctx.fillRect(b * px, a * px, px, px);
  }
  pictures.set(G, c);
  return c;
}
const ORDER_COLOURS = [INK.chosen, INK.b, '#818cf8', INK.bad, '#a3e635', '#f97316', '#e879f9'];

/** Every group of one order, sorted into piles by the questions you ask. */
export function Order8Gallery() {
  const [n, setN] = useState(8);
  const list = useGroupList();
  const wanted = useRef(8);
  const [asked, setAsked] = useState<readonly string[]>(['orders']);
  const [pick, setPick] = useState<number | null>(null);
  const groups = groupsOfOrder(n);
  const names = useMemo(() => groups.map(describe), [groups]);
  const sorted = useMemo(() => piles(groups, asked), [groups, asked]);
  const pileOf = useMemo(() => {
    const out = new Array<number>(groups.length).fill(0);
    sorted.forEach((p, i) => p.members.forEach((m) => (out[m] = i)));
    return out;
  }, [groups, sorted]);
  const at = useRef<{ x: number; y: number }[]>([]);
  const goal = useRef<{ x: number; y: number }[]>([]);
  const size = useRef(40);
  const still = useStill();
  const alone = sorted.filter((p) => p.members.length === 1).length;
  const chosen = pick !== null && pick < groups.length ? pick : null;

  const shared = sorted.filter((p) => p.members.length > 1).map((p) => p.members.length);
  return (
    <DemoFrame>
      <Space
        still
        height={440}
        label={`The ${groups.length} groups of order ${n}, in ${several(sorted.length, 'pile')}: ${sorted.map((p) => p.members.map((m) => names[m]).join(' and ')).join('; ')}.`}
        frame={(dt) => {
          let moving = false;
          goal.current.forEach((g, i) => {
            const a = at.current[i];
            if (!a) return;
            const [dx, dy] = [g.x - a.x, g.y - a.y];
            if (Math.abs(dx) + Math.abs(dy) < 0.4) return;
            const k = still ? 1 : Math.min(1, 7 * dt);
            a.x += dx * k;
            a.y += dy * k;
            moving = true;
          });
          return moving;
        }}
        draw={(ctx, { width: w, height: h }) => {
          // Lay the piles out along rows, each a box of pictures, at the largest size that fits.
          const lay = (s: number) => {
            const spots: { x: number; y: number }[] = [];
            const boxes: { x: number; y: number; w: number; h: number }[] = [];
            const pad = s * 0.12 + 4;
            // Room for a name under each picture.
            const deep = s + (s > 58 ? 20 : 0);
            let [x, y, tall] = [10, 8, 0];
            let row: { box: number; members: number[] }[] = [];
            // Rows stand in the middle of the picture.
            const centre = () => {
              const dx = Math.max(0, (w - x) / 2);
              for (const r of row) {
                boxes[r.box].x += dx;
                for (const m of r.members) spots[m].x += dx;
              }
              row = [];
            };
            sorted.forEach((p) => {
              const perRow = Math.max(1, Math.min(p.members.length, Math.floor((w - 20 - pad) / (s + pad)), Math.max(3, Math.ceil(Math.sqrt(p.members.length * 2)))));
              const rows = Math.ceil(p.members.length / perRow);
              const [bw, bh] = [perRow * (s + pad) + pad, rows * (deep + pad) + pad];
              if (x + bw > w - 8 && x > 10) {
                centre();
                x = 10;
                y += tall + 10;
                tall = 0;
              }
              boxes.push({ x, y, w: bw, h: bh });
              p.members.forEach((m, i) => (spots[m] = { x: x + pad + (i % perRow) * (s + pad), y: y + pad + Math.floor(i / perRow) * (deep + pad) }));
              row.push({ box: boxes.length - 1, members: [...p.members] });
              x += bw + 10;
              tall = Math.max(tall, bh);
            });
            centre();
            const dy = Math.max(0, (h - 8 - y - tall) / 2);
            for (const p of spots) p.y += dy;
            for (const b of boxes) b.y += dy;
            return { spots, boxes, bottom: y + tall };
          };
          let s = 176;
          let L = lay(s);
          while (L.bottom > h - 8 && s > 14) L = lay((s *= 0.94));
          size.current = s;
          goal.current = L.spots;
          if (at.current.length !== groups.length) at.current = L.spots.map((p) => ({ ...p }));
          L.boxes.forEach((b, i) => {
            const c = shade(i, Math.max(sorted.length, 2));
            ctx.fillStyle = alpha(c, 0.13);
            ctx.strokeStyle = alpha(c, 0.8);
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(b.x, b.y, b.w, b.h, 8);
            ctx.fill();
            ctx.stroke();
          });
          groups.forEach((G, i) => {
            const p = at.current[i];
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(picture(G), p.x, p.y, s, s);
            if (i === chosen) {
              ctx.strokeStyle = INK.home;
              ctx.lineWidth = 3;
              ctx.strokeRect(p.x - 2, p.y - 2, s + 4, s + 4);
            }
            if (s > 58) label(ctx, names[i], p.x + s / 2, p.y + s + 12, INK.home, 'center', `600 ${s > 80 ? 14 : 11}px ui-sans-serif, system-ui, sans-serif`);
          });
        }}
        onTap={(x, y) => {
          const s = size.current;
          const i = at.current.findIndex((p) => x >= p.x && x <= p.x + s && y >= p.y && y <= p.y + s);
          setPick(i >= 0 && i !== pick ? i : null);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Number of elements" options={SIZES.map((v) => ({ value: v, label: `Order ${v}` }))} value={n} onValueChange={(v) => {
          wanted.current = v;
          list(v, () => {
            if (wanted.current !== v) return;
            setN(v);
            setPick(null);
          });
        }} />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Questions to sort them by</p>
          <div className="flex flex-wrap gap-2">
            {QUESTIONS.map((q) => <ToggleButton key={q.id} pressed={asked.includes(q.id)} onPressedChange={(on) => setAsked(on ? [...asked, q.id] : asked.filter((a) => a !== q.id))}>{q.ask}</ToggleButton>)}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={groups.length} label={`groups of order ${n}`} />
          <DemoStat value={sorted.length} label={sorted.length === 1 ? 'pile' : 'piles'} />
          <DemoStat value={alone} label="picked out for certain" />
        </div>
        <DemoCallout>
          {chosen !== null ? (
            <>
              This is <strong><MathText>{names[chosen]}</MathText></strong>.{' '}
              {asked.length ? QUESTIONS.filter((q) => asked.includes(q.id)).map((q) => <span key={q.id} className="block">{q.ask} <strong>{q.answer(groups[chosen])}</strong></span>) : 'Ask a question to learn something about it.'}
              {sorted[pileOf[chosen]].members.length > 1 && <span className="block">{several(sorted[pileOf[chosen]].members.length - 1, 'other group')} would answer in the same way.</span>}
            </>
          ) : sorted.length === groups.length ? (
            <>Every group stands alone, so {asked.length === 1 ? 'this question tells' : 'these questions together tell'} all {groups.length} apart.</>
          ) : asked.length === 0 ? (
            <>Nothing has been asked, so all {groups.length} lie in one pile. Choose a question.</>
          ) : (
            <>{shared.length === 1 ? `One pile of ${shared[0]} remains.` : `Piles of ${listed(shared)} remain.`} The answers agree inside a pile, but that does not make the groups the same. Tap a picture to see its answers.</>
          )}
        </DemoCallout>
        <DemoNote>Each picture is a multiplication table, white where a product is the identity and otherwise coloured by the order of the product.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
