'use client';

import React, { useRef, useState } from 'react';
import { STYLE, handAt, juggle, peak } from '@/lib/combinatorics/juggling';
import { INK, tint, useCanvas, useSimLoop } from '../shared/kit';

/** Seconds in a beat, and what one unit of the pattern is in metres: half the distance between the hands, and gravity over one beat squared. */
export const BEAT = 0.24;
const ACROSS = 0.29;
export const UP = 9.81 * BEAT * BEAT;
/** How much of the figure shows below the hands, and how much of its room is free above the highest ball. */
export const BELOW = 0.36;
export const roomFor = (highest: number): number => Math.max(0.95, peak(highest) * UP + 0.16) + BELOW;

const SKIN = ['#e2e8f0', '#94a3b8'];
const SHIRT = ['#6366f1', '#312e81'];
/** Lengths of the upper arm and the forearm, in metres. They never stretch. */
const UPPER = 0.235;
const FORE = 0.225;

/** Where the elbow is when an arm of fixed lengths reaches from the shoulder to the hand, bent outwards. */
export function elbowOf(shoulder: readonly [number, number], hand: readonly [number, number], out: number): [number, number] {
  const [dx, dy] = [hand[0] - shoulder[0], hand[1] - shoulder[1]];
  const d = Math.min(Math.hypot(dx, dy), UPPER + FORE - 1e-6);
  const along = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along)) * out;
  const [ux, uy] = [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)];
  return [shoulder[0] + ux * along - uy * off, shoulder[1] + uy * along + ux * off];
}

/** Draws the figure and its balls at time t (in beats), with the hands' level at `level` pixels. */
export function drawJuggler(ctx: CanvasRenderingContext2D, cx: number, level: number, metre: number, throws: readonly number[], t: number) {
  const at = (x: number, y: number): [number, number] => [cx + x * metre, level - y * metre];
  const shade = ([top, low]: string[], from: number, to: number) => {
    const g = ctx.createLinearGradient(0, at(0, from)[1], 0, at(0, to)[1]);
    g.addColorStop(0, top);
    g.addColorStop(1, low);
    return g;
  };
  const balls = juggle(throws, t, STYLE);
  const spot = (b: { x: number; y: number; held: boolean }) => at(b.x * ACROSS, b.held ? b.y * ACROSS + 0.03 : b.y * UP + 0.03);
  const limb = (from: readonly [number, number], to: readonly [number, number], wide: number, narrow: number, fill: string | CanvasGradient) => {
    // A limb that narrows towards its end, round at both.
    const [a, b] = [at(...from), at(...to)];
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(a[0], a[1], wide * metre, turn + Math.PI / 2, turn - Math.PI / 2);
    ctx.arc(b[0], b[1], narrow * metre, turn - Math.PI / 2, turn + Math.PI / 2);
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  // A soft light behind the figure.
  const glow = ctx.createRadialGradient(...at(0, 0.3), 0, ...at(0, 0.3), 0.5 * metre);
  glow.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
  glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 1.2 * metre, level - 1.6 * metre, 2.4 * metre, 2.4 * metre);
  // Trousers, neck and shirt.
  const legs = shade(['#334155', '#0f172a'], -0.16, -0.75);
  for (const s of [-1, 1]) limb([s * 0.075, -0.17], [s * 0.11, -1.0], 0.083, 0.07, legs);
  limb([0, 0.4], [0, 0.5], 0.05, 0.045, SKIN[1]);
  ctx.fillStyle = shade(SHIRT, 0.42, -0.2);
  ctx.beginPath();
  ctx.moveTo(...at(-0.06, 0.425));
  ctx.quadraticCurveTo(...at(-0.24, 0.41), ...at(-0.235, 0.3));
  ctx.bezierCurveTo(...at(-0.2, 0.12), ...at(-0.13, 0.05), ...at(-0.158, -0.2));
  ctx.lineTo(...at(0.158, -0.2));
  ctx.bezierCurveTo(...at(0.13, 0.05), ...at(0.2, 0.12), ...at(0.235, 0.3));
  ctx.quadraticCurveTo(...at(0.24, 0.41), ...at(0.06, 0.425));
  ctx.quadraticCurveTo(...at(0, 0.36), ...at(-0.06, 0.425));
  ctx.fill();
  // The head turns a little after the highest ball.
  const high = balls.reduce<(typeof balls)[number] | null>((m, b) => (!m || (b.held ? 0 : b.y) > (m.held ? 0 : m.y) ? b : m), null);
  const look: [number, number] = high ? [Math.max(-1, Math.min(1, high.x)) * 0.022, high.held ? -0.012 : Math.min(1, high.y * UP) * 0.034] : [0, 0];
  const head = at(look[0] * 0.5, 0.6);
  const r = 0.108 * metre;
  const face = ctx.createRadialGradient(head[0] - r * 0.35, head[1] - r * 0.45, r * 0.1, ...head, r * 1.15);
  face.addColorStop(0, '#f1f5f9');
  face.addColorStop(1, SKIN[1]);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.ellipse(head[0], head[1], r * 0.9, r * 1.08, 0, 0, 2 * Math.PI);
  ctx.fill();
  // Hair, then eyes that follow the ball.
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.ellipse(head[0], head[1] - r * 0.12, r * 0.97, r * 1.06, 0, Math.PI * 1.04, Math.PI * 1.96);
  ctx.quadraticCurveTo(head[0] + r * 0.2, head[1] - r * 0.78, head[0] - r * 0.95, head[1] - r * 0.24);
  ctx.fill();
  ctx.fillStyle = '#1e1b4b';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(head[0] + s * r * 0.34 + look[0] * metre, head[1] + r * 0.12 - look[1] * metre, Math.max(1.2, r * 0.1), 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(head[0] + look[0] * metre, head[1] + r * 0.38 - look[1] * 0.5 * metre, r * 0.26, 0.25, Math.PI - 0.25);
  ctx.stroke();
  for (const side of [0, 1] as const) {
    const [hx, hy] = handAt(throws, side, t);
    const s = side ? -1 : 1;
    const hand: [number, number] = [hx * ACROSS, hy * ACROSS - 0.035];
    const shoulder: [number, number] = [s * 0.19, 0.35];
    const elbow = elbowOf(shoulder, hand, s);
    limb(elbow, hand, 0.04, 0.028, shade(SKIN, elbow[1] + 0.05, hand[1] - 0.05));
    limb(shoulder, elbow, 0.062, 0.05, shade(['#818cf8', '#4338ca'], 0.42, 0.05));
    // An open palm, a little wider than the ball is.
    ctx.fillStyle = SKIN[0];
    ctx.beginPath();
    ctx.ellipse(...at(hand[0], hand[1] + 0.012), 0.056 * metre, 0.03 * metre, 0, 0, Math.PI);
    ctx.ellipse(...at(hand[0], hand[1] + 0.012), 0.056 * metre, 0.012 * metre, 0, Math.PI, 2 * Math.PI);
    ctx.fill();
  }
  // Each ball drags a fading trail of where it has just been.
  const size = Math.max(5, 0.05 * metre);
  for (let j = 9; j > 0; j--) {
    const then = t - j * 0.075;
    if (then < 0) continue;
    ctx.globalAlpha = 0.24 * (1 - j / 10);
    for (const b of juggle(throws, then, STYLE)) {
      if (b.held) continue;
      ctx.fillStyle = tint(b.ball);
      ctx.beginPath();
      ctx.arc(...spot(b), size * (1 - j * 0.06), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const b of balls) drawBall(ctx, ...spot(b), size, b.ball);
  ctx.restore();
}

export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ball: number) {
  ctx.fillStyle = tint(ball);
  ctx.strokeStyle = INK.background;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  // Light from above.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.36, r * 0.34, r * 0.22, -0.6, 0, 2 * Math.PI);
  ctx.fill();
}

/** The figure alone, juggling a pattern whenever `running` is set. */
export function JugglerView({ throws, running, label, className = 'h-72' }: { throws: readonly number[]; running: boolean; label: string; className?: string }) {
  const [t, setT] = useState(2.3);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setT((v) => v + Math.min(dt, 0.1) / BEAT), running, box);
  const ref = useCanvas((ctx, w, h) => {
    const highest = Math.max(...throws, 0);
    const metre = Math.min(h / roomFor(highest), w / 0.95);
    drawJuggler(ctx, w / 2, h - BELOW * metre, metre, throws, t);
  }, [throws, t]);
  return (
    <div ref={box}>
      <canvas ref={ref} className={`block w-full ${className}`} role="img" aria-label={label} />
    </div>
  );
}
