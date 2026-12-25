'use client';

import React, { useMemo, useRef, useState } from 'react';
import { group, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { centraliser, classes, conj, elementOrder, isAbelian, type FiniteGroup } from '@/lib/group-theory/finite';
import { factorise } from '@/lib/group-theory/sylow';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, OptionGroup, alpha, label, several, shade, useStill } from '../shared/kit';
import { Space } from '../shared/Space';
import { drawBall } from '../shared/perspective';
import { useGroupList } from '../shared/useHelper';

const CHOICES: { id: string; make: () => FiniteGroup }[] = [
  ...['D_4', 'Q_8'].map((id) => ({ id, make: () => group(id) })),
  // The two groups of order 27 that are not abelian have the same class sizes; this is the first of them.
  { id: 'Order 27', make: () => groupsOfOrder(27).find((G) => !isAbelian(G))! },
  { id: 'Order 32', make: () => groupsOfOrder(32).filter((G) => !isAbelian(G)).sort((a, b) => classes(a).length - classes(b).length)[0] },
  ...['S_3', 'A_4', 'S_4', 'A_5', 'S_5', 'PSL(2, 7)'].map((id) => ({ id, make: () => group(id) })),
];

/** A group sorted into its conjugacy classes, with each class a ring of dots that conjugation stirs. */
export function ClassEquation() {
  const [id, setId] = useState('D_4');
  const list = useGroupList();
  const wanted = useRef(id);
  const G = useMemo(() => CHOICES.find((c) => c.id === id)!.make(), [id]);
  const sorted = useMemo(() => [...classes(G)].sort((a, b) => a.length - b.length || a[0] - b[0]), [G]);
  const [pick, setPick] = useState(3);
  const at = Math.min(pick, sorted.length - 1);
  const [g, setG] = useState(1);
  const still = useStill();
  const clock = useRef(1);
  const layout = useRef<{ x: number; y: number; r: number }[]>([]);
  // Where each element's dot is now: conjugation moves the dots, not the seats.
  const [seat, setSeat] = useState<{ of: string; from: Int32Array; to: Int32Array }>(() => ({ of: id, from: Int32Array.from({ length: G.n }, (_, i) => i), to: Int32Array.from({ length: G.n }, (_, i) => i) }));
  const seats = seat.of === id ? seat : { of: id, from: Int32Array.from({ length: G.n }, (_, i) => i), to: Int32Array.from({ length: G.n }, (_, i) => i) };
  const alone = sorted.filter((c) => c.length === 1).length;
  const primes = factorise(G.n);
  const p = primes.length === 1 ? primes[0][0] : null;
  const C = sorted[at];
  const stab = centraliser(G, C[0]).length;
  const equation = sorted.length > 14 ? null : sorted.map((c) => c.length).join(' + ');
  const by = Math.min(g, G.n - 1);

  return (
    <DemoFrame>
      <Space
        still
        height={400}
        label={`${G.n} elements in ${sorted.length} classes, of sizes ${sorted.map((c) => c.length).join(', ')}.`}
        frame={(dt) => {
          if (clock.current >= 1) return false;
          clock.current = Math.min(1, clock.current + dt / 0.9);
          return true;
        }}
        draw={(ctx, { width: w, height: h }) => {
          // Pack the classes as discs whose areas go with their sizes, along rows.
          const radius = (len: number, k: number) => k * (len === 1 ? 0.62 : Math.sqrt(len) * 0.72 + 0.35);
          const lay = (k: number) => {
            const out: { x: number; y: number; r: number }[] = [];
            let y = 26;
            let row: { r: number }[] = [];
            const flush = () => {
              const width = row.reduce((s, q) => s + 2 * q.r + 8, -8);
              const tall = Math.max(...row.map((q) => q.r));
              let x = (w - width) / 2;
              for (const q of row) {
                out.push({ x: x + q.r, y: y + tall, r: q.r });
                x += 2 * q.r + 8;
              }
              y += 2 * tall + 12;
              row = [];
            };
            for (const c of sorted) {
              const r = radius(c.length, k);
              if (row.length && row.reduce((s, q) => s + 2 * q.r + 8, 0) + 2 * r > w - 24) flush();
              row.push({ r });
            }
            flush();
            return { out, bottom: y, wide: Math.max(...sorted.map((c) => 2 * radius(c.length, k))) };
          };
          let k = 88;
          let L = lay(k);
          while ((L.bottom > h - 6 || L.wide > w - 20) && k > 4) L = lay((k *= 0.95));
          layout.current = L.out;
          const dy = Math.max(0, (h - 6 - L.bottom) / 2);
          layout.current.forEach((q) => (q.y += dy));
          const spot = new Array<{ x: number; y: number; r: number }>(G.n);
          sorted.forEach((c, i) => {
            const q = L.out[i];
            const colour = shade(i, Math.max(sorted.length, 2));
            ctx.beginPath();
            ctx.arc(q.x, q.y, q.r, 0, 2 * Math.PI);
            ctx.fillStyle = alpha(colour, 0.12);
            ctx.fill();
            ctx.strokeStyle = i === at ? INK.home : alpha(colour, 0.6);
            ctx.lineWidth = i === at ? 2.5 : 1.2;
            ctx.stroke();
            // Seats on a sunflower, which fills a disc evenly.
            c.forEach((e, j) => {
              const a = j * 2.39996;
              const d = c.length === 1 ? 0 : q.r * 0.86 * Math.sqrt((j + 0.5) / c.length);
              spot[e] = { x: q.x + d * Math.cos(a), y: q.y + d * Math.sin(a), r: Math.min(k * 0.33, 24) };
            });
          });
          const t = clock.current * clock.current * (3 - 2 * clock.current);
          sorted.forEach((c, i) => c.forEach((e) => {
            const [a, b] = [spot[seats.from[e]], spot[seats.to[e]]];
            // Bend the way across so that dots changing places do not run into each other.
            const bow = Math.sin(Math.PI * t) * 0.28;
            const [x, y] = [a.x + (b.x - a.x) * t - (b.y - a.y) * bow, a.y + (b.y - a.y) * t + (b.x - a.x) * bow];
            drawBall(ctx, x, y, a.r, e === 0 ? INK.home : shade(i, Math.max(sorted.length, 2)));
            if (G.n <= 12) label(ctx, G.names[e], x, y - a.r - 7, INK.text, 'center', '14px ui-sans-serif, system-ui, sans-serif');
          }));
          sorted.forEach((c, i) => label(ctx, String(c.length), L.out[i].x + L.out[i].r * 0.72, L.out[i].y + L.out[i].r * 0.8, i === at ? INK.home : INK.dim, 'center', '600 12px ui-sans-serif, system-ui, sans-serif'));
        }}
        onTap={(x, y) => {
          const i = layout.current.findIndex((q) => Math.hypot(q.x - x, q.y - y) < Math.max(q.r, 14));
          if (i >= 0) setPick(i);
        }}
        onKey={(key) => {
          if (key !== 'ArrowLeft' && key !== 'ArrowRight') return false;
          setPick(Math.max(0, Math.min(sorted.length - 1, at + (key === 'ArrowRight' ? 1 : -1))));
          return true;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={CHOICES.map((c) => ({ value: c.id, label: <MathText>{c.id}</MathText> }))} value={id} onValueChange={(v) => {
          wanted.current = v;
          list(v.startsWith('Order') ? Number(v.slice(6)) : 1, () => {
            if (wanted.current !== v) return;
            setId(v);
            setG(1);
            clock.current = 1;
          });
        }} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={() => {
            const next = (by % (G.n - 1)) + 1;
            setG(next);
            const to = seats.to.map((s) => conj(G, s, next));
            setSeat({ of: id, from: seats.to, to: Int32Array.from(to) });
            clock.current = still ? 1 : 0;
          }}>Conjugate everything by one element</ActionButton>
          <span className="text-sm text-muted-foreground">last used: <MathText>{G.names[by]}</MathText></span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={sorted.length} label="classes" />
          <DemoStat value={alone} label="of a single element: the centre" />
          <DemoStat value={`${C.length} × ${stab}`} label={`chosen class × elements that commute with ${G.n <= 12 ? '' : 'one of '}it`} />
        </div>
        <DemoCallout>
          {equation && <span className="block">{G.n} = {equation}</span>}
          The chosen class holds {several(C.length, 'element')} of order {elementOrder(G, C[0])}, and its size divides {G.n}.{' '}
          {p !== null ? (
            <>Here every class has 1, {p}, {p}<sup>2</sup>, … elements. The total is a multiple of {p}, and so the number of single dots must be too. There is always more than one, so the centre is never just <em>e</em>.</>
          ) : alone === 1 ? (
            <>Only <em>e</em> stands alone, so nothing else commutes with everything.</>
          ) : (
            <>{alone} elements stand alone.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
