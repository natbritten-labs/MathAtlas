'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { layout, NAT_ORDERS, ordinalText, picOf, type NatOrder, type Tick } from '@/lib/set-theory/well-orders';
import { OMEGA, toNat } from '@/lib/set-theory/ordinals';
import { unpair } from '@/lib/set-theory/countable';
import { INK, SERIES, disc, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawRuler, nearestTick } from './drawRuler';

/**
 * Demo 1, second tab: ℕ rearranged. The same numbers 0, 1, 2, … are put in a different order and
 * drawn on the ruler of that order's type: 0 moved to the end gives ω + 1, evens then odds gives ω·2,
 * remainders mod 3 give ω·3, and pairs (x, y) taken x first give ω². The first ruler is the usual
 * order; a line joins each number to its new place. Every order is still ℕ, so all are countable.
 */

const H = 290;
const MARGIN = 18;
const TOP_Y = 70;
const BOTTOM_Y = 222;
const LINES = 48;

type Id = NatOrder['id'];

const NOTES: Record<Id, string> = {
  usual: '0, 1, 2, … in the usual order: every number has finitely many before it, and the whole order is ω.',
  zeroLast:
    '1, 2, 3, … first and 0 at the very end. 0 now has infinitely many numbers before it and nothing after: a last point, so the type is ω + 1, not ω.',
  evensOdds: 'All the even numbers, then all the odd numbers: two runs of ω one after the other, ω·2. The first odd number, 1, sits at the limit position ω.',
  mod3: 'Multiples of 3, then numbers leaving remainder 1, then remainder 2: three runs, ω·3.',
  pairs:
    'Each number n stands for the pair (x, y) it codes in the Cantor pairing. Ordering the pairs by x first and then by y lines ℕ up as ω runs of ω, one run for each x: ω^2.',
};

export function NaturalOrdersPanel() {
  const [id, setId] = useState<Id>('evensOdds');
  const [selected, setSelected] = useState(1);
  const order = NAT_ORDERS.find((o) => o.id === id)!;
  const topPic = useMemo(() => picOf(OMEGA)!, []);
  const bottomPic = useMemo(() => picOf(order.type)!, [order]);
  const topRef = useRef<Tick[]>([]);
  const bottomRef = useRef<Tick[]>([]);

  const colourOf = (n: number) => SERIES[order.run(n) % SERIES.length];

  const ref = useCanvas(
    (ctx, width) => {
      const x0 = MARGIN;
      const x1 = width - MARGIN;
      const top = layout(topPic, x0, x1, 1.5).ticks;
      const bottom = layout(bottomPic, x0, x1, 1.5).ticks;
      topRef.current = top;
      bottomRef.current = bottom;
      // Where each number sits on each ruler.
      const topX = new Map<number, Tick>();
      top.forEach((t, n) => topX.set(n, t));
      const bottomX = new Map<number, Tick>();
      for (const t of bottom) {
        const n = order.numberAt(t.pos);
        if (n !== null) bottomX.set(n, t);
      }

      label(ctx, 'ℕ in the usual order: ω', x0, 22, INK.a, 'left');
      label(ctx, `ℕ ${order.id === 'usual' ? 'again' : `rearranged: ${order.name}`}, type ${ordinalText(order.type)}`, x0, H - 14, INK.ordinal, 'left');

      // Lines from each number's old place to its new one.
      for (let n = 0; n < LINES; n++) {
        const a = topX.get(n);
        const b = bottomX.get(n);
        if (!a || !b || n === selected) continue;
        ctx.strokeStyle = colourOf(n);
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, TOP_Y + 30);
        ctx.lineTo(b.x, BOTTOM_Y - 44);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const numberLabel = (n: number | null) => (n === null || n > 999 ? null : String(n));
      drawRuler(ctx, { ticks: top, brackets: [] }, x0, x1, {
        y: TOP_Y,
        height: 36,
        colour: (t) => colourOf((toNat(t.pos) ?? 0)),
        labels: true,
        labelText: (t) => numberLabel((toNat(t.pos) ?? 0)),
        labelColour: (t) => colourOf((toNat(t.pos) ?? 0)),
      });
      drawRuler(ctx, { ticks: bottom, brackets: [] }, x0, x1, {
        y: BOTTOM_Y,
        height: 36,
        colour: (t) => {
          const n = order.numberAt(t.pos);
          return n === null ? INK.muted : colourOf(n);
        },
        labels: true,
        labelText: (t) => numberLabel(order.numberAt(t.pos)),
        labelColour: (t) => {
          const n = order.numberAt(t.pos);
          return n === null ? INK.muted : colourOf(n);
        },
      });

      const a = topX.get(selected);
      const b = bottomX.get(selected);
      if (a && b) {
        ctx.strokeStyle = INK.result;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(a.x, TOP_Y + 30);
        ctx.lineTo(b.x, BOTTOM_Y - 44);
        ctx.stroke();
      }
      if (a) disc(ctx, a.x, TOP_Y - 44, 5, INK.result);
      if (b) disc(ctx, b.x, BOTTOM_Y - 44, 5, INK.result);
    },
    [id, selected, order, topPic, bottomPic],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    if (Math.abs(y - TOP_Y) < Math.abs(y - BOTTOM_Y)) {
      const t = nearestTick(topRef.current, x);
      if (t) setSelected(toNat(t.pos) ?? 0);
    } else {
      const t = nearestTick(bottomRef.current, x);
      const n = t ? order.numberAt(t.pos) : null;
      if (n !== null) setSelected(n);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') setSelected((n) => Math.min(999, n + 1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') setSelected((n) => Math.max(0, n - 1));
    else return;
    e.preventDefault();
  };

  const pos = order.position(selected);
  const pairNote = id === 'pairs' ? (() => {
    const [x, y] = unpair(selected);
    return ` (it codes the pair (${x}, ${y}))`;
  })() : '';

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose an order on ℕ"
          options={NAT_ORDERS.map((o) => ({ value: o.id, label: `${o.name}: ${ordinalText(o.type)}` }))}
          value={id}
          onValueChange={setId}
        />
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          className="block w-full cursor-pointer"
          style={{ height: H }}
          role="img"
          aria-label={`The natural numbers in the usual order, and rearranged as ${order.name}, of type ${ordinalText(order.type)}. The number ${selected} sits at position ${ordinalText(pos)}. Tap a number or use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(selected)} label="the selected number" />
          <DemoStat value={<MathText>{ordinalText(pos)}</MathText>} label="its position in this order" />
          <DemoStat value={<MathText>{ordinalText(order.type)}</MathText>} label="the order type" />
          <DemoStat value="ℵ₀" label="how many numbers: the same every time" />
        </div>
        <DemoCallout>{`${NOTES[id]} The number ${selected}${pairNote} sits at position ${ordinalText(pos)}.`}</DemoCallout>
        <Legend>
          <Key colour={SERIES[0]}>first run</Key>
          <Key colour={SERIES[1]}>second run</Key>
          <Key colour={SERIES[2]}>third run</Key>
          <Key colour={INK.result}>the selected number, old place and new</Key>
        </Legend>
        <DemoNote>
          Colours follow the runs of the rearranged order, so you can see on the first ruler where each run’s numbers came from. Lines join the first {LINES}{' '}
          numbers to their new places. Tap a number on either ruler, or focus the picture and use the arrow keys.
        </DemoNote>
      </DemoControls>
    </>
  );
}
