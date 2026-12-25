'use client';

import React, { useEffect, useRef } from 'react';
import { INK, label, mark, useStill } from './kit';
import { Space } from './Space';

/** Where a square table of n rows sits in a canvas, leaving room for headings. */
export function tableBox(w: number, h: number, n: number, headings: boolean) {
  const head = headings ? 30 : 0;
  const side = Math.min(w - 16 - head, h - 14 - head);
  return { x: (w - side + head) / 2, y: (h - side + head) / 2, u: side / n, side };
}

/**
 * A multiplication table as a picture. `order` says which element stands in each row and column, and
 * the rows and columns glide to their places when it changes.
 */
export function TableView({
  n, order, cell, names, height = 430, label: aria, onTap, over, chosen,
}: {
  n: number;
  order: readonly number[];
  /** Colour, and perhaps a word, for row element a and column element b. */
  cell: (a: number, b: number) => { colour: string; text?: string; faint?: boolean };
  names?: readonly string[];
  height?: number;
  label: string;
  onTap?: (a: number, b: number) => void;
  over?: (ctx: CanvasRenderingContext2D, box: { x: number; y: number; u: number; side: number }) => void;
  chosen?: readonly [number, number] | null;
}) {
  const still = useStill();
  const at = useRef<Float64Array>(new Float64Array(0));
  const goal = useRef<Float64Array>(new Float64Array(0));
  if (goal.current.length !== n) {
    goal.current = new Float64Array(n);
    at.current = new Float64Array(n);
    order.forEach((e, i) => (at.current[e] = goal.current[e] = i));
  }
  useEffect(() => {
    order.forEach((e, i) => (goal.current[e] = i));
    if (still) at.current.set(goal.current);
  }, [order, still]);
  const headings = !!names && n <= 24;
  const longest = Math.max(1, ...(names ?? []).map((t) => t.replace(/[_^{}]/g, '').length));
  return (
    <Space
      still
      height={height}
      label={aria}
      frame={(dt) => {
        let moving = false;
        for (let e = 0; e < n; e++) {
          const d = goal.current[e] - at.current[e];
          if (Math.abs(d) < 0.004) {
            if (d) moving = true;
            at.current[e] = goal.current[e];
            continue;
          }
          at.current[e] += d * Math.min(1, 5 * dt);
          moving = true;
        }
        return moving;
      }}
      draw={(ctx, { width: w, height: h }) => {
        const box = tableBox(w, h, n, headings);
        const { x, y, u } = box;
        const p = at.current;
        const gap = u > 14 ? 1.5 : u > 6 ? 0.5 : 0;
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
          const c = cell(a, b);
          ctx.globalAlpha = c.faint ? 0.18 : 1;
          ctx.fillStyle = c.colour;
          // Without a gap, spread each square a little so that no seams show.
          ctx.fillRect(x + p[b] * u + gap / 2, y + p[a] * u + gap / 2, u - gap + (gap ? 0 : 0.6), u - gap + (gap ? 0 : 0.6));
          ctx.globalAlpha = 1;
          const px = Math.min(15, (u - 4) / (longest * 0.56));
          if (c.text && px >= 7) mark(ctx, c.text, x + (p[b] + 0.5) * u, y + (p[a] + 0.5) * u + 0.5, px);
        }
        // Headings that would run into each other are left out: along the top first, then down the side.
        const across = Math.min(13, u / (longest * 0.56));
        const down = Math.min(12, u * 0.8, (x - 8) / (longest * 0.56));
        if (headings) for (let e = 0; e < n; e++) {
          if (across >= 7) label(ctx, names![e], x + (p[e] + 0.5) * u, y - 11, INK.text, 'center', `${across.toFixed(1)}px ui-sans-serif, system-ui, sans-serif`);
          if (down >= 7) label(ctx, names![e], x - 6, y + (p[e] + 0.5) * u, INK.text, 'right', `${down.toFixed(1)}px ui-sans-serif, system-ui, sans-serif`);
        }
        if (chosen) {
          ctx.strokeStyle = INK.home;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + p[chosen[1]] * u, y + p[chosen[0]] * u, u, u);
        }
        over?.(ctx, box);
      }}
      onTap={onTap && ((px, py, { width: w, height: h }) => {
        const { x, y, u } = tableBox(w, h, n, headings);
        const [c, r] = [Math.floor((px - x) / u), Math.floor((py - y) / u)];
        if (c >= 0 && r >= 0 && c < n && r < n) onTap(order[r], order[c]);
      })}
    />
  );
}
