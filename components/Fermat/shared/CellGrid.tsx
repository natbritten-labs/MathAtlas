'use client';

import React, { useEffect, useRef } from 'react';
import { useWidth } from './Kit';
import { INK } from './palette';

/**
 * A square grid of coloured cells on a canvas, x to the right and y upwards, for tables with thousands
 * of entries. Clicking or tapping picks a cell; the demo pairs it with sliders for the keyboard.
 */
export function CellGrid({
  from = 1,
  count,
  colour,
  picked,
  onPick,
  label,
  max = 420,
  axes = ['x', 'y'],
}: {
  /** Value of the first row and column. */
  from?: number;
  count: number;
  colour: (x: number, y: number) => string | null;
  picked?: { x: number; y: number };
  onPick?: (x: number, y: number) => void;
  label: string;
  max?: number;
  axes?: readonly [string, string];
}) {
  const [ref, width] = useWidth<HTMLDivElement>(360);
  const canvas = useRef<HTMLCanvasElement>(null);
  const side = Math.max(160, Math.min(max, width));
  const cell = side / count;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(side * dpr);
    el.height = Math.round(side * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, side, side);
    const gap = cell > 7 ? 1 : 0;
    for (let i = 0; i < count; i++)
      for (let j = 0; j < count; j++) {
        const c = colour(from + i, from + j);
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(i * cell, side - (j + 1) * cell, cell - gap + (gap ? 0 : 0.4), cell - gap + (gap ? 0 : 0.4));
      }
    if (picked) {
      ctx.strokeStyle = INK.picked;
      ctx.lineWidth = 2;
      const pad = Math.max(0, 5 - cell / 2);
      ctx.strokeRect((picked.x - from) * cell - pad, side - (picked.y - from + 1) * cell - pad, cell + 2 * pad, cell + 2 * pad);
    }
  }, [cell, colour, count, from, picked, side]);

  return (
    <div ref={ref} className="w-full">
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        className="mx-auto block rounded"
        style={{ width: side, height: side, cursor: onPick ? 'pointer' : undefined }}
        onClick={(e) => {
          if (!onPick) return;
          const box = e.currentTarget.getBoundingClientRect();
          if (!box.width) return;
          const clamp = (v: number) => Math.max(0, Math.min(count - 1, Math.floor(v)));
          onPick(from + clamp(((e.clientX - box.left) / box.width) * count), from + clamp((1 - (e.clientY - box.top) / box.height) * count));
        }}
      />
      <div className="mx-auto mt-1 flex justify-between text-[11px]" style={{ width: side, color: INK.dim }}>
        <span>{axes[0]} = {from}</span>
        <span>
          {axes[0]} →, {axes[1]} ↑
        </span>
        <span>{from + count - 1}</span>
      </div>
    </div>
  );
}
