'use client';

import React, { useMemo, useRef, useState } from 'react';
import { group } from '@/lib/group-theory/catalogue';
import { classes, comm, conj, generate, leftCosets, orders, times, words, type FiniteGroup } from '@/lib/group-theory/finite';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, DemoControls, DemoFrame, INK, OptionGroup, blend, count, label, rgb, shade } from '../shared/kit';
import { Space } from '../shared/Space';

type Rule = 'product' | 'commutator' | 'conjugate' | 'order';
type Listing = 'cosets' | 'classes' | 'distance';
const RULES: { value: Rule; label: string }[] = [{ value: 'product', label: 'Product ab' }, { value: 'commutator', label: 'Commutator' }, { value: 'conjugate', label: 'Conjugate' }, { value: 'order', label: 'Order of ab' }];
const LISTINGS: { value: Listing; label: string }[] = [{ value: 'cosets', label: 'Nested cosets' }, { value: 'classes', label: 'Classes' }, { value: 'distance', label: 'Steps from e' }];
const GROUPS = ['Q_8', 'S_4', 'A_5', 'S_5', 'PSL(2, 7)'];

/** An order in which subgroups inside subgroups come out as blocks inside blocks. */
export function nested(G: FiniteGroup): number[] {
  // Build up a chain ⟨g₁⟩ ⊂ ⟨g₁, g₂⟩ ⊂ …, taking the smallest next step each time.
  let H: number[] = [0];
  let order = [0];
  while (H.length < G.n) {
    let best: number[] | null = null;
    for (let g = 1; g < G.n; g++) {
      if (H.includes(g)) continue;
      const K = generate(G, [...H, g]);
      if (!best || K.length < best.length) best = K;
      if (best.length === 2 * H.length) break;
    }
    const inside = new Set(best!);
    order = leftCosets(G, H).filter((c) => inside.has(c[0])).flatMap((c) => order.map((h) => times(G, c[0], h)));
    H = best!;
  }
  return order;
}

/** Whole multiplication tables as pictures, up to 168 elements on a side. */
export function LargerGroupsShowcase() {
  const [name, setName] = useState('A_5');
  const [rule, setRule] = useState<Rule>('product');
  const [listing, setListing] = useState<Listing>('cosets');
  const [spot, setSpot] = useState<[number, number]>([0.36, 0.62]);
  const G = group(name);
  const order = useMemo(() => (listing === 'cosets' ? nested(G) : listing === 'classes' ? [...classes(G)].sort((a, b) => a.length - b.length).flat() : words(G).order), [G, listing]);
  const place = useMemo(() => {
    const p = new Int32Array(G.n);
    order.forEach((e, i) => (p[e] = i));
    return p;
  }, [G, order]);
  const f = useMemo(() => (rule === 'product' ? (a: number, b: number) => times(G, a, b) : rule === 'commutator' ? (a: number, b: number) => comm(G, a, b) : rule === 'conjugate' ? (a: number, b: number) => conj(G, b, a) : (a: number, b: number) => times(G, a, b)), [G, rule]);
  const o = orders(G);
  const kinds = useMemo(() => [...new Set(o)].sort((a, b) => a - b), [o]);
  const colour = useMemo(() => Array.from({ length: G.n }, (_, x) => (x === 0 ? '#ffffff' : rule === 'order' ? shade(kinds.indexOf(o[x]) - 1, Math.max(2, kinds.length - 1)) : rainbow(place[x] / G.n))), [G, rule, kinds, o, place]);
  const made = useRef<HTMLCanvasElement | null>(null);
  const image = useMemo(() => {
    const c = made.current ?? (made.current = document.createElement('canvas'));
    c.width = c.height = G.n;
    const ctx = c.getContext('2d');
    if (!ctx) return c;
    const px = ctx.createImageData(G.n, G.n);
    const table = colour.map(rgb);
    order.forEach((a, i) => order.forEach((b, j) => {
      const [r, g, bl] = table[f(a, b)];
      px.data.set([r, g, bl, 255], 4 * (i * G.n + j));
    }));
    ctx.putImageData(px, 0, 0);
    return c;
  }, [G, colour, order, f]);
  const row = Math.min(G.n - 1, Math.floor(spot[1] * G.n));
  const col = Math.min(G.n - 1, Math.floor(spot[0] * G.n));
  const [a, b] = [order[row], order[col]];
  const c = f(a, b);
  const box = (w: number, h: number) => {
    const s = Math.min(w, h) - 20;
    return { x: (w - s) / 2, y: (h - s) / 2, s };
  };
  const cellsUsed = useMemo(() => {
    const seen = new Set<number>();
    for (let x = 0; x < G.n; x++) for (let y = 0; y < G.n; y++) seen.add(f(x, y));
    return seen.size;
  }, [G, f]);

  return (
    <DemoFrame>
      <Space
        still
        touch="pinch-zoom"
        height={500}
        label={`The ${G.n} by ${G.n} table of ${name}, as a picture. Use the arrow keys to move the lens.`}
        draw={(ctx, { width: w, height: h }) => {
          const { x, y, s } = box(w, h);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(image, x, y, s, s);
          // A lens over the spot, showing the squares round it at full size.
          const R = Math.min(74, s * 0.2);
          const u = Math.max(s / G.n, 22);
          const [px, py] = [x + ((col + 0.5) / G.n) * s, y + ((row + 0.5) / G.n) * s];
          const lx = Math.max(R + 4, Math.min(w - R - 4, px + (px > w / 2 ? -1 : 1) * R * 0.9));
          const ly = Math.max(R + 4, Math.min(h - R - 4, py + (py > h / 2 ? -1 : 1) * R * 0.9));
          ctx.save();
          ctx.beginPath();
          ctx.arc(lx, ly, R, 0, 2 * Math.PI);
          ctx.fillStyle = INK.background;
          ctx.fill();
          ctx.clip();
          const reach = Math.ceil(R / u) + 1;
          for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
            const [p, q] = [row + i, col + j];
            if (p < 0 || q < 0 || p >= G.n || q >= G.n) continue;
            ctx.fillStyle = colour[f(order[p], order[q])];
            ctx.fillRect(lx + (j - 0.5) * u + 0.5, ly + (i - 0.5) * u + 0.5, u - 1, u - 1);
          }
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(lx - u / 2, ly - u / 2, u, u);
          ctx.restore();
          ctx.strokeStyle = INK.home;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(lx, ly, R, 0, 2 * Math.PI);
          ctx.stroke();
          label(ctx, `${row + 1}, ${col + 1}`, lx, ly + R - 14, INK.home, 'center', '600 12px ui-sans-serif, system-ui, sans-serif');
        }}
        onGrab={(x, y, { width: w, height: h }) => {
          const at = (px: number, py: number) => {
            const k = box(w, h);
            const clip = (v: number) => Math.max(0, Math.min(0.9999, v));
            setSpot([clip((px - k.x) / k.s), clip((py - k.y) / k.s)]);
          };
          at(x, y);
          return { move: at };
        }}
        onKey={(k) => {
          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
          if (!d) return false;
          setSpot([Math.max(0, Math.min(G.n - 1, col + d[0]) + 0.5) / G.n, Math.max(0, Math.min(G.n - 1, row + d[1]) + 0.5) / G.n]);
          return true;
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Group" options={GROUPS.map((g) => ({ value: g, label: <MathText>{g}</MathText> }))} value={name} onValueChange={setName} />
        <OptionGroup aria-label="What each square shows" options={RULES} value={rule} onValueChange={setRule} />
        <OptionGroup aria-label="Order of the rows and columns" options={LISTINGS} value={listing} onValueChange={setListing} />
        <DemoCallout>
          <span className="block">
            Under the lens: <em>a</em> = <strong><MathText>{G.names[a]}</MathText></strong>, <em>b</em> = <strong><MathText>{G.names[b]}</MathText></strong>, and {rule === 'product' ? <em>ab</em> : rule === 'commutator' ? <em>aba<sup>−1</sup>b<sup>−1</sup></em> : rule === 'conjugate' ? <em>aba<sup>−1</sup></em> : <>the order of <em>ab</em></>} is{' '}
            <strong>{rule === 'order' ? o[c] : <MathText>{G.names[c]}</MathText>}</strong>.
          </span>
          {rule === 'product' ? (
            <>{count(G.n * G.n)} products. {listing === 'cosets' ? 'Blocks inside blocks are subgroups inside subgroups.' : listing === 'classes' ? 'Elements of one class stand together.' : 'The rows go outwards from e, one step at a time.'}</>
          ) : rule === 'commutator' ? (
            <>White marks the pairs that commute. {cellsUsed === G.n ? 'Every element of this group turns up as a commutator.' : `Only ${cellsUsed} of the ${G.n} elements ever appear.`}</>
          ) : rule === 'conjugate' ? (
            <>Down a column you see one element carried to all of its conjugates{listing === 'classes' ? ', so each band of columns keeps to its own colours' : ''}.</>
          ) : (
            <>Colour gives the order of the product, with white for the identity. This picture is the same whatever the elements are called.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
const STOPS = ['#0f766e', '#2dd4bf', '#fde68a', '#f59e0b', '#e11d48', '#a21caf', '#6366f1', '#38bdf8'];
/** Smooth along the listing, so that neighbours have similar colours. */
export const rainbow = (t: number) => {
  const x = t * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(x));
  return blend(STOPS[i], STOPS[i + 1], x - i);
};
