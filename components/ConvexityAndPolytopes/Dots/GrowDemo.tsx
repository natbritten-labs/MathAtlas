'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { borderDots, dotsOf, through, twiceArea, type Fraction } from '@/lib/polytopes/dots';
import { hull2, type P2 } from '@/lib/polytopes/flat';
import { Callout, chart, clamp, disc, frame2, Grip, INK, Key, LabeledSlider, Legend, Pair, Panel, polygon, Stage } from '../shared/kit';

const SETS: { name: string; shape: P2[] }[] = [
  { name: 'Kite', shape: [[0, 0], [2, 1], [1, 3], [0, 2]] },
  { name: 'Square', shape: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  { name: 'Triangle', shape: [[0, 0], [3, 0], [1, 2]] },
  { name: 'House', shape: [[0, 0], [2, 0], [2, 2], [1, 3], [0, 2]] },
];
const MOST = 6;
/** A polynomial in t as text, highest power first. */
export const polynomial = (p: readonly Fraction[], powers = ['', 't', 't²', 't³']) => p.map((f, i) => ({ ...f, i })).reverse().filter((f) => f.top !== 0).map((f, k) => {
  const size = Math.abs(f.top);
  const number = f.bottom === 1 ? (size === 1 && f.i ? '' : String(size)) : `${size}/${f.bottom}`;
  return `${f.top < 0 ? (k ? ' − ' : '−') : k ? ' + ' : ''}${number}${number.includes('/') && f.i ? '·' : ''}${powers[f.i]}`;
}).join('');
/** Blow a shape up and count: the counts follow a polynomial, and running it backwards counts the inside. */
export function GrowDemo() {
  const [shape, setShape] = useState<P2[]>(SETS[0].shape);
  const [t, setT] = useState(3);
  const [mode, setMode] = useState<'all' | 'inner'>('all');
  const K = useMemo(() => hull2(shape), [shape]);
  const counts = useMemo(() => Array.from({ length: MOST + 1 }, (_, k) => {
    if (k === 0) return { all: 1, inner: 0 };
    const d = dotsOf(K.map(([x, y]): P2 => [k * x, k * y]));
    return { all: d.inside.length + d.border.length, inner: d.inside.length };
  }), [K]);
  const law = useMemo(() => through(counts.slice(0, 3).map((c) => c.all)), [counts]);
  const at = (x: number) => law.reduce((s, f, i) => s + (f.top / f.bottom) * x ** i, 0);
  const big = useMemo(() => K.map(([x, y]): P2 => [t * x, t * y]), [K, t]);
  const dots = useMemo(() => dotsOf(big), [big]);
  const move = (i: number, [x, y]: P2) => {
    const next = shape.map((p, j): P2 => (j === i ? [clamp(Math.round(x), 0, 3), clamp(Math.round(y), 0, 3)] : p));
    if (twiceArea(hull2(next)) > 0) setShape(next);
  };
  const small = (w: number, h: number) => frame2(w, h, 1.95, [1.5, 1.5]);
  const top = Math.max(at(MOST), at(-MOST));
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((s) => top / s <= 6)!;
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The shape: drag its corners" tone={INK.shape}>
          <Stage
            label="A small polygon with whole-number corners"
            height={(w) => Math.min(300, Math.max(210, w * 0.65))}
            draw={(ctx, w, h) => {
              const f = small(w, h);
              polygon(ctx, f, K, INK.shapeSoft, INK.shape, 2.6);
              for (let x = 0; x <= 3; x++) for (let y = 0; y <= 3; y++) disc(ctx, f.X(x), f.Y(y), 3, INK.mute);
            }}
            overlay={(w, h) => {
              const f = small(w, h);
              return shape.map((p, i) => <Grip key={i} x={f.X(p[0])} y={f.Y(p[1])} size={24} colour={INK.shape} name={`Corner ${i + 1}`} value={`${p[0]}, ${p[1]}`} onMove={(a, b) => move(i, f.at(a, b))} onNudge={(dx, dy) => move(i, [p[0] + Math.sign(dx), p[1] + Math.sign(dy)])} />);
            }}
          />
        </Panel>
        <Panel title={`The same, ${t} times as large`} tone={INK.answer}>
          <Stage
            label={`The polygon blown up ${t} times, with its dots`}
            height={(w) => Math.min(300, Math.max(260, w * 0.75))}
            draw={(ctx, w, h) => {
              const [xs, ys] = [big.map((p) => p[0]), big.map((p) => p[1])];
              const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
              const f = frame2(w, h, Math.max((x1 - x0) * Math.min(1, h / w), y1 - y0) * 0.58 + 0.3, [(x0 + x1) / 2, (y0 + y1) / 2]);
              polygon(ctx, f, big, INK.shapeSoft, INK.shape, 2);
              const r = clamp(f.k * 0.2, 1.8, 7);
              for (const [x, y] of dots.inside) disc(ctx, f.X(x), f.Y(y), r, INK.answer);
              for (const [x, y] of dots.border) {
                if (mode === 'all') disc(ctx, f.X(x), f.Y(y), r, INK.partner);
                else {
                  ctx.strokeStyle = INK.mute;
                  ctx.lineWidth = 1.2;
                  ctx.beginPath();
                  ctx.arc(f.X(x), f.Y(y), r, 0, 2 * Math.PI);
                  ctx.stroke();
                }
              }
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label="The number of dots against the size, with the polynomial through the points, for sizes below zero too"
        height={(w) => Math.min(340, Math.max(240, w * 0.45))}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [-MOST - 0.3, MOST + 0.3], y: [-0.06 * top, top * 1.05], xTicks: [-6, -4, -2, 0, 2, 4, 6], yTicks: Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step), xText: (v) => String(v).replace('-', '−'), yName: 'dots', xName: 'size t' });
          c.curve(Array.from({ length: 121 }, (_, i): [number, number] => {
            const x = -MOST - 0.3 + (i * (2 * MOST + 0.6)) / 120;
            return [x, at(x)];
          }), INK.law, 1.8, [6, 5]);
          c.upright(0, INK.mute);
          counts.forEach((v, k) => {
            c.dot(k, v.all, INK.partner, 4);
            if (k) c.dot(-k, v.inner, INK.answer, 4);
          });
          c.dot(mode === 'all' ? t : -t, mode === 'all' ? counts[t].all : counts[t].inner, INK.law, 6.5);
        }}
      />
      <DemoControls>
        <LabeledSlider label="Size t" value={t} min={1} max={MOST} onValueChange={setT} />
        <OptionGroup aria-label="Count" value={mode} onValueChange={setMode} options={[{ value: 'all', label: 'Count all dots' }, { value: 'inner', label: 'Only those strictly inside' }]} />
        <div className="flex flex-wrap gap-2">
          {SETS.map((s) => <ActionButton key={s.name} onClick={() => setShape(s.shape)}>{s.name}</ActionButton>)}
        </div>
        <Legend>
          <Key colour={INK.partner} dot>all dots, counted at sizes 0 to {MOST}</Key>
          <Key colour={INK.answer} dot>dots inside, put at −t</Key>
          <Key colour={INK.law} dashed>the polynomial through the first three</Key>
        </Legend>
        <p className="overflow-x-auto rounded-lg bg-slate-900/60 px-3 py-2 text-center font-mono text-sm text-rose-300">L(t) = {polynomial(law)}</p>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={at(mode === 'all' ? t : -t)} label={`${mode === 'all' ? 'dots at size ' : 'its value at −'}${t}, from the polynomial`} />
          <DemoStat value={mode === 'all' ? counts[t].all : counts[t].inner} label={mode === 'all' ? `dots at size ${t}, counted` : `dots strictly inside at size ${t}, counted`} />
        </div>
        <Callout>
          {mode === 'all'
            ? `Three counts fix the polynomial, and it then foretells every other size: at t = ${t} it says ${at(t)}. The first coefficient is the area, ${twiceArea(K) / 2}. The second is half the number of dots on the border, ${borderDots(K)}/2.`
            : `Put −${t} into the same polynomial and out comes ${at(-t)}, the number of dots strictly inside. A size below zero has turned out to mean something.`}
        </Callout>
        <DemoNote>The shape is the hull of its corners. The dots were all counted one by one; the dashed curve uses only the first three counts.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
