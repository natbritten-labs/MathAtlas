'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { BURN, moments, regions, startWalk, stepWalk, type Evidence, type Model, type Walk } from '@/lib/cosmology/fits';
import { useRunning, useSimLoop, type chart } from './kit';

export const MOST = 24000;
type Range = readonly [index: number, a: number, b: number];
const [NX, NY] = [84, 72];

/** A random walk through universes that runs while it is on screen, and what it has found so far. */
export function useWalk(model: Model, evidence: Evidence, across: Range, up: Range, box: RefObject<Element | null>) {
  const [running, setRunning] = useRunning();
  const [seed, setSeed] = useState(1);
  const [count, setCount] = useState(0);
  const key = `${model}|${evidence.supernovae}|${evidence.rulers}|${evidence.cmb}|${seed}`;
  const walk = useRef<{ key: string; w: Walk } | null>(null);
  const get = useCallback(() => {
    if (walk.current?.key !== key) walk.current = { key, w: startWalk(model, evidence, seed) };
    return walk.current.w;
    // The key holds all that matters about the evidence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const push = useCallback((n: number) => {
    const w = get();
    stepWalk(w, Math.min(n, MOST - w.tried));
    setCount(w.tried);
  }, [get]);
  // Something to see at once, and something to see at all when motion is not wanted.
  useEffect(() => {
    let left = running ? 1 : 20;
    let timer: ReturnType<typeof setTimeout>;
    // In portions, so that a slow phone can answer in between.
    const go = () => {
      push(running ? 120 : 300);
      if (--left > 0) timer = setTimeout(go, 0);
    };
    timer = setTimeout(go, 30);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useSimLoop(() => {
    const w = get();
    if (w.tried >= MOST) return setRunning(false);
    // Slowly at first, so that single steps can be followed.
    push(w.tried < 400 ? 3 : w.tried < 1500 ? 14 : 90);
  }, running, box);
  const w = walk.current?.key === key ? walk.current.w : null;
  const settled = !!w && w.tried > BURN + 800;
  // Contours need not be redrawn for every step.
  const stage = Math.floor(count / 600);
  const found = useMemo(() => {
    if (!w || !settled) return null;
    const { mean, cov } = moments(w.trail, BURN);
    return { grid: regions(w.trail, BURN, across, up, NX, NY), mean, spread: [0, 1, 2].map((i) => Math.sqrt(cov[4 * i])) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, settled, stage]);
  return {
    walk: w, count, found, running,
    toggle: () => {
      if (!running && count >= MOST) setSeed((s) => s + 1);
      setRunning(!running);
    },
    again: () => {
      setSeed((s) => s + 1);
      setRunning(true);
    },
  };
}
/** Draw the regions with 68% and 95% of the walk, the points themselves and where it is now. */
export function drawWalk(ctx: CanvasRenderingContext2D, c: ReturnType<typeof chart>, s: ReturnType<typeof useWalk>, across: Range, up: Range, rgb = '34, 211, 238') {
  const { walk, found } = s;
  if (!walk) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(c.left, c.top, c.right - c.left, c.bottom - c.top);
  ctx.clip();
  const X = (v: number) => c.left + ((v - across[1]) / (across[2] - across[1])) * (c.right - c.left);
  const Y = (v: number) => c.bottom - ((v - up[1]) / (up[2] - up[1])) * (c.bottom - c.top);
  if (found) {
    const [dx, dy] = [(c.right - c.left) / NX, (c.bottom - c.top) / NY];
    for (let y = 0; y < NY; y++)
      for (let x = 0; x < NX; x++) {
        const g = found.grid[x + NX * y];
        if (!g) continue;
        ctx.fillStyle = `rgba(${rgb}, ${g === 2 ? 0.55 : 0.24})`;
        ctx.fillRect(c.left + x * dx, c.bottom - (y + 1) * dy, dx + 0.4, dy + 0.4);
      }
  } else {
    ctx.fillStyle = `rgba(${rgb}, 0.6)`;
    for (let i = 0; i < walk.trail.length; i += 3) ctx.fillRect(X(walk.trail[i + across[0]]) - 1, Y(walk.trail[i + up[0]]) - 1, 2, 2);
  }
  // The last steps as a path.
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const n = walk.trail.length;
  for (let i = Math.max(0, n - 3 * 26); i < n; i += 3) ctx.lineTo(X(walk.trail[i + across[0]]), Y(walk.trail[i + up[0]]));
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(X(walk.at[across[0]]), Y(walk.at[up[0]]), 4, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
