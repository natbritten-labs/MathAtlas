'use client';

import React, { useRef, useState } from 'react';
import { STYLE, handAt, juggle, peak } from '@/lib/combinatorics/juggling';
import { INK, line, tint, useCanvas, useSimLoop } from '../shared/kit';

/** Seconds in a beat, and what one unit of the pattern is in metres: half the distance between the hands, and gravity over one beat squared. */
export const BEAT = 0.24;
const ACROSS = 0.29;
export const UP = 9.81 * BEAT * BEAT;
/** The hands are about this far above the ground, in metres. */
const WAIST = 1.02;

/** Metres of height needed to show a pattern from the knees up. */
export const roomFor = (highest: number): number => Math.max(1.55, peak(highest) * UP + 0.62) + 0.5;

/** Draws the figure and its balls at time t (in beats), with the hands' level at `level` pixels. */
export function drawJuggler(ctx: CanvasRenderingContext2D, cx: number, level: number, metre: number, throws: readonly number[], t: number) {
  const at = (x: number, y: number): [number, number] => [cx + x * metre, level - y * metre];
  const skin = '#94a3b8';
  const cloth = '#334155';
  const thick = Math.max(3, metre * 0.075);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Legs, trunk and head.
  for (const s of [-1, 1]) line(ctx, ...at(s * 0.09, -0.08), ...at(s * 0.15, -WAIST), cloth, thick * 1.7);
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(...at(-0.2, 0.36));
  ctx.lineTo(...at(0.2, 0.36));
  ctx.lineTo(...at(0.14, -0.1));
  ctx.lineTo(...at(-0.14, -0.1));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = cloth;
  ctx.lineWidth = thick * 0.8;
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(...at(0, 0.6), 0.115 * metre, 0, 2 * Math.PI);
  ctx.fill();
  for (const side of [0, 1] as const) {
    const [hx, hy] = handAt(throws, side, t);
    const s = side ? -1 : 1;
    const hand = at(hx * ACROSS, hy * ACROSS - 0.03);
    const elbow = at(s * (0.27 + 0.05 * Math.abs(hx)), 0.03);
    const shoulder = at(s * 0.2, 0.34);
    line(ctx, ...shoulder, ...elbow, skin, thick);
    line(ctx, ...elbow, ...hand, skin, thick * 0.85);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(...hand, thick * 0.9, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.lineCap = 'butt';
  const r = Math.max(5, 0.05 * metre);
  for (const b of juggle(throws, t, STYLE)) {
    const [x, y] = at(b.x * ACROSS, b.held ? b.y * ACROSS + 0.03 : b.y * UP + 0.03);
    drawBall(ctx, x, y, r, b.ball);
  }
}

export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ball: number) {
  ctx.fillStyle = tint(ball);
  ctx.strokeStyle = INK.background;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}

/** The figure alone, juggling a pattern whenever `running` is set. */
export function JugglerView({ throws, running, label, className = 'h-72' }: { throws: readonly number[]; running: boolean; label: string; className?: string }) {
  const [t, setT] = useState(2.3);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setT((v) => v + Math.min(dt, 0.1) / BEAT), running, box);
  const ref = useCanvas((ctx, w, h) => {
    const highest = Math.max(...throws, 0);
    const metre = Math.min(h / roomFor(highest), w / 0.95);
    drawJuggler(ctx, w / 2, h - 0.45 * metre, metre, throws, t);
  }, [throws, t]);
  return (
    <div ref={box}>
      <canvas ref={ref} className={`block w-full ${className}`} role="img" aria-label={label} />
    </div>
  );
}
