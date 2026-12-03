'use client';

import { useRef } from 'react';
import { useAnimationFrame } from '@/components/Calculus/shared/plot';
import type { SugarAgent, Sugarscape } from '@/lib/economics/emergent-economies/sugarscape';

/**
 * Drawing for the Sugarscape demos. The landscape is painted one pixel per
 * cell into a small offscreen canvas and scaled up without smoothing, so the
 * terraces stay crisp; agents are dots that glide from their old cell to
 * their new one between steps.
 */

const BASE = [10, 11, 28];
const SUGAR_RGB = [250, 204, 21];
const SPICE_RGB = [248, 113, 113];

/** A painter that keeps its own offscreen canvas between frames. */
export function makeLandscapePainter() {
  let off: HTMLCanvasElement | null = null;
  let image: ImageData | null = null;
  return (ctx: CanvasRenderingContext2D, s: Sugarscape, x: number, y: number, side: number) => {
    const n = s.options.size;
    if (!off || off.width !== n) {
      off = document.createElement('canvas');
      off.width = n;
      off.height = n;
      image = null;
    }
    const octx = off.getContext('2d');
    if (!octx) return;
    image ??= octx.createImageData(n, n);
    const d = image.data;
    for (let i = 0; i < n * n; i++) {
      // brightness follows what is there now, capped by what the cell can hold
      const su = s.sugar[i] / 4;
      const sp = s.spice[i] / 4;
      const cap = Math.max(s.sugarCapacity[i], s.spiceCapacity[i]) / 4;
      for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.min(255, BASE[c] + cap * 14 + su * 0.62 * SUGAR_RGB[c] + sp * 0.62 * SPICE_RGB[c]);
      d[i * 4 + 3] = 255;
    }
    octx.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, x, y, side, side);
    ctx.imageSmoothingEnabled = true;
  };
}

/** Screen position of an agent `t` of the way through its last move (no gliding across the wrap). */
export function agentPos(a: SugarAgent, n: number, x: number, y: number, side: number, t: number): [number, number] {
  const cell = side / n;
  let ax = a.x;
  let ay = a.y;
  if (t < 1 && Math.abs(a.x - a.px) <= n / 2 && Math.abs(a.y - a.py) <= n / 2) {
    const e = t * t * (3 - 2 * t);
    ax = a.px + (a.x - a.px) * e;
    ay = a.py + (a.y - a.py) * e;
  }
  return [x + (ax + 0.5) * cell, y + (ay + 0.5) * cell];
}

/** Agents as dots, batched by colour. Newborns fade in over their first few steps. */
export function drawAgents(
  ctx: CanvasRenderingContext2D,
  s: Sugarscape,
  x: number,
  y: number,
  side: number,
  t: number,
  color: (a: SugarAgent) => string
) {
  const n = s.options.size;
  const r = Math.max(1.2, (side / n) * 0.4);
  const groups = new Map<string, Path2D>();
  for (const a of s.agents) {
    const [px, py] = agentPos(a, n, x, y, side, a.age <= 1 ? 1 : t);
    const c = color(a);
    let p = groups.get(c);
    if (!p) groups.set(c, (p = new Path2D()));
    p.moveTo(px + r, py);
    p.arc(px, py, r, 0, Math.PI * 2);
  }
  ctx.lineWidth = 0.75;
  ctx.strokeStyle = 'rgba(5, 5, 16, 0.85)';
  for (const [c, p] of groups) {
    ctx.fillStyle = c;
    ctx.fill(p);
    ctx.stroke(p);
  }
}

/** Vision 1…6, dim blue to bright cyan-white: the far-sighted shine. */
export const VISION_COLORS = ['#1e40af', '#2563eb', '#0891b2', '#22d3ee', '#67e8f9', '#ecfeff'];
/** Metabolism, low to high: green (frugal) to red (hungry). */
export const METABOLISM_COLORS = ['#34d399', '#a3e635', '#facc15', '#fb923c', '#f87171', '#f43f5e', '#e11d48', '#be123c'];

/**
 * Advance a simulation at `rate` steps per second while `running`, calling
 * `onStep` for each step and `onFrame(t)` every frame, where t (0…1) is how
 * far the agents are through their latest move. Fast rates skip the gliding.
 */
export function useStepLoop(running: boolean, rate: number, onStep: () => void, onFrame: (t: number, dt: number) => void) {
  const acc = useRef(0);
  useAnimationFrame((dt) => {
    acc.current += dt * rate;
    let n = 0;
    while (acc.current >= 1 && n < 6) {
      onStep();
      acc.current -= 1;
      n++;
    }
    if (n === 6) acc.current = 0;
    onFrame(rate >= 20 ? 1 : acc.current, dt);
  }, running);
}
