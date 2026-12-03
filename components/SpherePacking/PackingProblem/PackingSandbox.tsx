'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Packing Sandbox
// ---------------------------------------------------------------------------
// Circles of fixed radius live on a periodic box — leave through the right edge
// and you come back through the left. Drag them anywhere; any overlapping pair
// glows red and the arrangement stops counting. The box is sized so that a
// perfect hexagonal packing of 30 circles fits exactly, hitting π/√12 on the
// nose, which makes the 31st circle impossible to place. Beating the number by
// hand is the point: you cannot.
// ---------------------------------------------------------------------------

const COLS = 5;
const ROWS = 6;
/** Box is 1 wide; this height makes the hexagonal lattice close up on itself. */
const BOX_H = (ROWS * Math.sqrt(3)) / (2 * COLS);
const RADIUS = 1 / (2 * COLS);
const PERFECT_N = COLS * ROWS;
const MAX_N = PERFECT_N + 6;
const CIRCLE_AREA = Math.PI * RADIUS * RADIUS;
const BOX_AREA = BOX_H;
/** A hair of slack, so exactly-tangent circles are not read as overlapping. */
const TOUCH_EPS = 1e-4;

interface Circle {
  x: number;
  y: number;
}

const wrap = (v: number, span: number) => ((v % span) + span) % span;

/** Shortest separation on the torus, in one coordinate. */
function wrapDelta(d: number, span: number): number {
  let v = d % span;
  if (v > span / 2) v -= span;
  if (v < -span / 2) v += span;
  return v;
}

function hexagonalLayout(): Circle[] {
  const out: Circle[] = [];
  const a = 1 / COLS;
  const h = BOX_H / ROWS;
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      out.push({
        x: wrap((i + 0.5 * (j % 2)) * a + a / 2, 1),
        y: (j + 0.5) * h,
      });
    }
  }
  return out;
}

/**
 * Random sequential placement: drop circles in at random and keep the ones that
 * land clear of everything already there. Saturates well short of the optimum,
 * which is exactly the starting point the demo wants.
 */
/** Seeded generator, so the initial layout is identical on server and client. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomLayout(n: number, rng: () => number = Math.random): Circle[] {
  const out: Circle[] = [];
  const minSq = (2 * RADIUS) ** 2;
  let attempts = 0;
  while (out.length < n && attempts < 6000) {
    attempts++;
    const p = { x: rng(), y: rng() * BOX_H };
    let clear = true;
    for (const c of out) {
      const dx = wrapDelta(p.x - c.x, 1);
      const dy = wrapDelta(p.y - c.y, BOX_H);
      if (dx * dx + dy * dy < minSq) {
        clear = false;
        break;
      }
    }
    if (clear) out.push(p);
  }
  return out;
}

/** Indices of circles involved in at least one overlap. */
function overlapping(circles: Circle[]): Set<number> {
  const bad = new Set<number>();
  const minDist = 2 * RADIUS - TOUCH_EPS;
  const minSq = minDist * minDist;
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const dx = wrapDelta(circles[i].x - circles[j].x, 1);
      const dy = wrapDelta(circles[i].y - circles[j].y, BOX_H);
      if (dx * dx + dy * dy < minSq) {
        bad.add(i);
        bad.add(j);
      }
    }
  }
  return bad;
}

/** The emptiest spot found by sampling — where a new circle should go. */
function freestSpot(circles: Circle[]): Circle {
  let best: Circle = { x: Math.random(), y: Math.random() * BOX_H };
  let bestGap = -Infinity;
  for (let t = 0; t < 400; t++) {
    const p = { x: Math.random(), y: Math.random() * BOX_H };
    let gap = Infinity;
    for (const c of circles) {
      const dx = wrapDelta(p.x - c.x, 1);
      const dy = wrapDelta(p.y - c.y, BOX_H);
      gap = Math.min(gap, Math.hypot(dx, dy));
    }
    if (gap > bestGap) {
      bestGap = gap;
      best = p;
    }
  }
  return best;
}

export function PackingSandbox() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const dragRef = useRef<number | null>(null);
  const circlesRef = useRef<Circle[]>([]);
  const badRef = useRef<Set<number>>(new Set());
  const viewRef = useRef({ w: 0, h: 0, scale: 1, ox: 0, oy: 0 });

  const [circles, setCircles] = useState<Circle[]>(() =>
    randomLayout(20, mulberry32(20260806)),
  );
  const [badCount, setBadCount] = useState(0);
  const [best, setBest] = useState(0);
  const [canvasH, setCanvasH] = useState(360);

  const count = circles.length;
  const density = (count * CIRCLE_AREA) / BOX_AREA;
  const valid = badCount === 0;

  // Keep the render loop's copy in step with React state.
  useEffect(() => {
    circlesRef.current = circles;
    const bad = overlapping(circles);
    badRef.current = bad;
    setBadCount(bad.size);
    if (bad.size === 0) {
      const d = (circles.length * CIRCLE_AREA) / BOX_AREA;
      setBest((prev) => (d > prev ? d : prev));
    }
  }, [circles]);

  const commit = useCallback((next: Circle[]) => {
    circlesRef.current = next;
    setCircles(next);
  }, []);

  // ---- pointer handling ---------------------------------------------------

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.ox) / view.scale,
      y: (clientY - rect.top - view.oy) / view.scale,
    };
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const p = toWorld(e.clientX, e.clientY);
      const list = circlesRef.current;
      let hit: number | null = null;
      let bestSq = (RADIUS * 1.35) ** 2;
      for (let i = 0; i < list.length; i++) {
        const dx = wrapDelta(p.x - list[i].x, 1);
        const dy = wrapDelta(p.y - list[i].y, BOX_H);
        const d2 = dx * dx + dy * dy;
        if (d2 < bestSq) {
          bestSq = d2;
          hit = i;
        }
      }
      if (hit === null) return;
      dragRef.current = hit;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [toWorld],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const idx = dragRef.current;
      if (idx === null) return;
      const p = toWorld(e.clientX, e.clientY);
      const next = circlesRef.current.slice();
      next[idx] = { x: wrap(p.x, 1), y: wrap(p.y, BOX_H) };
      commit(next);
    },
    [toWorld, commit],
  );

  const endDrag = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  // ---- rendering ----------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvas || !wrapEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const w = Math.max(160, wrapEl.clientWidth);
      const boxPx = Math.min(w - 24, 400);
      const h = Math.round(boxPx * BOX_H) + 40;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewRef.current = {
        w,
        h,
        scale: boxPx,
        ox: (w - boxPx) / 2,
        oy: 12,
      };
      setCanvasH(h);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const frame = (now: number) => {
      animRef.current = requestAnimationFrame(frame);
      const { w, h, scale, ox, oy } = viewRef.current;
      const boxW = scale;
      const boxH = scale * BOX_H;
      const rPx = scale * RADIUS;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, boxW, boxH);
      ctx.clip();

      ctx.fillStyle = '#0d0d20';
      ctx.fillRect(ox, oy, boxW, boxH);

      const list = circlesRef.current;
      const bad = badRef.current;
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.006);

      for (let i = 0; i < list.length; i++) {
        const isBad = bad.has(i);
        const isDrag = dragRef.current === i;
        for (let kx = -1; kx <= 1; kx++) {
          for (let ky = -1; ky <= 1; ky++) {
            const px = ox + (list[i].x + kx) * scale;
            const py = oy + (list[i].y + ky * BOX_H) * scale;
            if (
              px < ox - rPx ||
              px > ox + boxW + rPx ||
              py < oy - rPx ||
              py > oy + boxH + rPx
            ) {
              continue;
            }
            const ghost = kx !== 0 || ky !== 0;
            ctx.beginPath();
            ctx.arc(px, py, rPx, 0, Math.PI * 2);
            if (isBad) {
              ctx.fillStyle = `rgba(239, 68, 68, ${(ghost ? 0.16 : 0.3) * pulse + 0.1})`;
              ctx.strokeStyle = `rgba(248, 113, 113, ${ghost ? 0.5 : 0.95})`;
            } else if (isDrag) {
              ctx.fillStyle = ghost ? 'rgba(196,181,253,0.2)' : 'rgba(196,181,253,0.4)';
              ctx.strokeStyle = ghost ? 'rgba(221,214,254,0.5)' : '#ddd6fe';
            } else {
              ctx.fillStyle = ghost ? 'rgba(139,92,246,0.12)' : 'rgba(139,92,246,0.28)';
              ctx.strokeStyle = ghost ? 'rgba(167,139,250,0.4)' : 'rgba(167,139,250,0.85)';
            }
            ctx.fill();
            ctx.lineWidth = ghost ? 1 : 1.5;
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // Box edge, dashed to signal that it wraps.
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#4c1d95';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox, oy, boxW, boxH);
      ctx.setLineDash([]);

      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#6b7280';
      ctx.textAlign = 'center';
      ctx.fillText('edges wrap — leave right, return left', ox + boxW / 2, oy + boxH + 15);
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  // ---- controls -----------------------------------------------------------

  const addCircle = () => {
    if (circles.length >= MAX_N) return;
    commit([...circles, freestSpot(circles)]);
  };
  const removeCircle = () => {
    if (circles.length <= 1) return;
    commit(circles.slice(0, -1));
  };
  const reset = () => commit(randomLayout(20));
  const snap = () => commit(hexagonalLayout());

  const barPct = Math.min(100, (density / HEXAGONAL_DENSITY) * 100);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={wrapRef} className="w-full bg-[#0a0a1a]">
        <canvas
          ref={canvasRef}
          className="block w-full touch-none cursor-grab active:cursor-grabbing"
          style={{ height: canvasH }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Circles</div>
            <div className="font-mono text-lg text-foreground">{count}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Density</div>
            <div
              className={`font-mono text-lg font-semibold ${
                valid ? 'text-module' : 'text-red-500 dark:text-red-400'
              }`}
            >
              {(density * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Best valid</div>
            <div className="font-mono text-lg text-emerald-600 dark:text-emerald-400">
              {(best * 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Target</div>
            <div className="font-mono text-lg text-muted-foreground">
              {(HEXAGONAL_DENSITY * 100).toFixed(2)}%
            </div>
          </div>
        </div>

        <div>
          <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-150 ${
                valid ? 'bg-violet-500' : 'bg-red-500'
              }`}
              style={{ width: `${barPct}%` }}
            />
          </div>
          <p
            className={`mt-1.5 text-xs ${
              valid
                ? 'text-muted-foreground'
                : 'text-red-600 dark:text-red-400 font-medium'
            }`}
          >
            {valid
              ? count === PERFECT_N
                ? `All ${PERFECT_N} circles fit — this is π/√12 exactly, and there is no room for a ${PERFECT_N + 1}ˢᵗ.`
                : 'No overlaps. Every circle you fit in raises the density.'
              : `${badCount} circles overlap — this arrangement does not count.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary size="default" onClick={addCircle} disabled={count >= MAX_N}>
            Add circle
          </ActionButton>
          <ActionButton onClick={removeCircle} size="default" disabled={count <= 1}>
            Remove
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
          <ActionButton onClick={snap} size="default">
            Snap to hexagonal
          </ActionButton>
        </div>

        <p className="text-xs text-gray-500">
          The box has no walls: it is a torus, so a circle sliding off one edge reappears on the
          opposite one and the faint ghost copies show its wrapped image. That removes the
          boundary entirely, which means the fraction of the box covered is an honest density
          rather than an artefact of the frame. Every circle has the same radius, so the density
          is just the count &times; πr² over the box area &mdash; the whole game is how many you can
          fit. Thirty is the ceiling.
        </p>
      </div>
    </div>
  );
}
