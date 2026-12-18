'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { allShapes, ordersForShape, shapeKey, shapeOfOrder } from '@/lib/data-structures/catalan';
import { INK } from '../shared/palette';
import { ShapeView } from './ShapeView';

const BATCH = 2000;

/** How many insertion orders build each shape: exact counts against random orders drawn live. */
export function OrdersDemo() {
  const [n, setN] = useState(4);
  const [text, setText] = useState('3 1 4 2');
  const [batches, setBatches] = useState(1);
  const rows = useMemo(
    () =>
      allShapes(n)
        .map((shape) => ({ shape, key: shapeKey(shape), orders: Number(ordersForShape(shape)) }))
        .sort((a, b) => b.orders - a.orders),
    [n],
  );
  const factorial = rows.reduce((s, r) => s + r.orders, 0);
  const counts = useMemo(() => {
    const rng = seededRng(n * 31 + 5);
    const keys = Array.from({ length: n }, (_, i) => i + 1);
    const m = new Map<string, number>();
    for (let t = 0; t < batches * BATCH; t++) {
      const k = shapeKey(shapeOfOrder(shuffled(keys, rng)));
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [n, batches]);
  const order = (text.match(/\d+/g) ?? []).map(Number);
  const valid = order.length === n && new Set(order).size === n && order.every((k) => k >= 1 && k <= n);
  const chosen = valid ? rows.findIndex((r) => r.key === shapeKey(shapeOfOrder(order))) : -1;
  const top = rows[0].orders / factorial;
  const changeN = (v: number) => {
    setN(v);
    setText(shuffled(Array.from({ length: v }, (_, i) => i + 1), seededRng(v)).join(' '));
    setBatches(1);
  };
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <PixelSvg height={210} label={`The share of the ${factorial} insertion orders that build each of the ${rows.length} shapes`}>
          {(w, h) => {
            const bw = (w - 46) / rows.length;
            const Y = (p: number) => h - 24 - (p / (top * 1.15)) * (h - 48);
            const uniform = 1 / rows.length;
            return (
              <g>
                <text x={6} y={14} fontSize={FONT.label} fill={INK.text}>
                  share of insertion orders
                </text>
                {rows.map((r, i) => (
                  <rect key={r.key} x={40 + i * bw + bw * 0.08} y={Y(r.orders / factorial)} width={bw * 0.84} height={h - 24 - Y(r.orders / factorial)} fill={i === chosen ? INK.pointer : INK.item} />
                ))}
                {rows.map((r, i) => (
                  <circle key={r.key} cx={40 + (i + 0.5) * bw} cy={Y((counts.get(r.key) ?? 0) / (batches * BATCH))} r={Math.max(1.6, Math.min(4, bw * 0.35))} fill={INK.current} stroke={INK.background} strokeWidth={0.7} />
                ))}
                <line x1={40} x2={w - 6} y1={Y(uniform)} y2={Y(uniform)} stroke={INK.theory} strokeDasharray="5 4" />
                <line x1={40} x2={w - 6} y1={h - 24} y2={h - 24} stroke={INK.axis} />
                {[0, top / 2, top].map((p) => (
                  <text key={p} x={36} y={Y(p) + 4} textAnchor="end" fontSize={10} fill={INK.dim}>
                    {(p * 100).toFixed(p ? 1 : 0)}%
                  </text>
                ))}
                <text x={40 + (w - 46) / 2} y={h - 7} textAnchor="middle" fontSize={FONT.tick} fill={INK.dim}>
                  the {rows.length} shapes, likeliest first
                </text>
              </g>
            );
          }}
        </PixelSvg>
        {chosen >= 0 && (
          <div className="flex justify-center pb-1">
            <ShapeView shape={rows[chosen].shape} w={150} h={110} r={9} labels colour={INK.pointer} />
          </div>
        )}
      </div>
      <DemoControls>
        <LabeledSlider label="Keys, n" value={n} min={2} max={6} onValueChange={changeN} />
        <TextField label={`An insertion order of 1 to ${n}`} value={text} onChange={setText} error={valid ? null : `use each number from 1 to ${n} once`} numeric />
        <ActionButton onClick={() => setBatches((b) => Math.min(20, b + 1))} disabled={batches >= 20}>
          Draw {BATCH.toLocaleString('en-US')} more random orders
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={chosen >= 0 ? rows[chosen].orders : '–'} label={`orders that build this shape, of ${factorial}`} tone="rose" />
          <DemoStat value={rows[0].orders} label="orders for the commonest shape" />
          <DemoStat value={(batches * BATCH).toLocaleString('en-US')} label="random orders drawn" />
        </div>
        <DemoCallout>
          {chosen < 0
            ? `Type an order of 1 to ${n} to see the tree it builds.`
            : rows[chosen].orders === 1
              ? `Only one of the ${factorial} orders builds this shape: every parent has a single child, so the keys must arrive from the top down.`
              : `The order ${order.join(', ')} builds this shape, and so do ${rows[chosen].orders - 1} other${rows[chosen].orders === 2 ? '' : 's'}: the two subtrees of a node can be interleaved in any way. Its share is ${((rows[chosen].orders / factorial) * 100).toFixed(1)}%, against ${(100 / rows.length).toFixed(1)}% if all ${rows.length} shapes were equally likely.`}
        </DemoCallout>
        <DemoNote>Cyan bars: exact shares, n! divided by the product of all subtree sizes. Yellow dots: shares among the random orders drawn. Dashed: equal shares. Pink: your order’s shape.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
