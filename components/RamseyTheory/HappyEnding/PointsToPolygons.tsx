'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Points to polygons
// ---------------------------------------------------------------------------
// Drag points around and the demo recomputes, on every pointer move, the
// largest subset that sits in convex position. The search is a brute-force
// sweep over all 2^n subsets — with n capped at 11 that is 2,048 hull
// computations per frame, which a browser does without noticing, and it leaves
// no room for a clever-but-wrong shortcut.
// ---------------------------------------------------------------------------

const W = 620;
const H = 420;
const MARGIN = 26;
const HIT_RADIUS = 18;

const MIN_POINTS = 4;
const MAX_POINTS = 11;

interface Pt {
  x: number;
  y: number;
}

/** ES(n) for the four values anyone knows. */
const ES_KNOWN: Array<{ gon: number; points: number }> = [
  { gon: 3, points: 3 },
  { gon: 4, points: 5 },
  { gon: 5, points: 9 },
  { gon: 6, points: 17 },
];

/** Largest m with ES(m) ≤ n — the convex polygon this many points cannot avoid. */
function guaranteedGon(n: number): number {
  let best = 0;
  for (const entry of ES_KNOWN) if (entry.points <= n) best = entry.gon;
  return best;
}

/**
 * Convex hull of the points listed in `idx`, returned as indices in
 * counter-clockwise screen order. Collinear points are dropped, so a subset
 * whose hull is shorter than the subset is not in convex position — which is
 * exactly the test the demo needs.
 */
function hullOf(points: Pt[], idx: number[]): number[] {
  const sorted = [...idx].sort(
    (a, b) => points[a].x - points[b].x || points[a].y - points[b].y,
  );
  if (sorted.length < 3) return sorted;
  const cross = (o: number, a: number, b: number) =>
    (points[a].x - points[o].x) * (points[b].y - points[o].y) -
    (points[a].y - points[o].y) * (points[b].x - points[o].x);

  const lower: number[] = [];
  for (const i of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], i) <= 0
    )
      lower.pop();
    lower.push(i);
  }
  const upper: number[] = [];
  for (let k = sorted.length - 1; k >= 0; k--) {
    const i = sorted[k];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], i) <= 0
    )
      upper.pop();
    upper.push(i);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function popcount(mask: number): number {
  let m = mask;
  let c = 0;
  while (m) {
    m &= m - 1;
    c++;
  }
  return c;
}

/** The largest subset in convex position, as hull-ordered indices. */
function largestConvexSubset(points: Pt[]): number[] {
  const n = points.length;
  let best: number[] = [];
  for (let mask = 1; mask < 1 << n; mask++) {
    const size = popcount(mask);
    if (size <= best.length || size < 3) continue;
    const idx: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) idx.push(i);
    const hull = hullOf(points, idx);
    if (hull.length === size) best = hull;
  }
  return best;
}

/** How many subsets of the given size sit in convex position. */
function countConvexSubsets(points: Pt[], size: number): number {
  const n = points.length;
  let count = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    if (popcount(mask) !== size) continue;
    const idx: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) idx.push(i);
    if (hullOf(points, idx).length === size) count++;
  }
  return count;
}

/** Area of the thinnest triangle, as a cheap proxy for "in general position". */
function thinnestTriangle(points: Pt[]): number {
  let worst = Infinity;
  const n = points.length;
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++) {
        const area =
          Math.abs(
            (points[b].x - points[a].x) * (points[c].y - points[a].y) -
              (points[b].y - points[a].y) * (points[c].x - points[a].x),
          ) / 2;
        if (area < worst) worst = area;
      }
  return worst === Infinity ? 0 : worst;
}

const FIVE_POINTS: Pt[] = [
  { x: 150, y: 96 },
  { x: 430, y: 76 },
  { x: 520, y: 300 },
  { x: 210, y: 340 },
  { x: 316, y: 208 },
];

/**
 * Eight points with no convex pentagon — two nested quadrilaterals. Sets like
 * this are what make ES(5) ≥ 9, and they are fragile: almost any nudge creates
 * a convex pentagon, which the demo will report the instant it happens.
 */
const PENTAGON_FREE_EIGHT: Pt[] = [
  { x: 46, y: 44 },
  { x: 534, y: 44 },
  { x: 534, y: 336 },
  { x: 46, y: 336 },
  { x: 186, y: 116 },
  { x: 394, y: 116 },
  { x: 394, y: 264 },
  { x: 186, y: 264 },
];

function scatter(count: number, seed: number): Pt[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const out: Pt[] = [];
  let guard = 0;
  while (out.length < count && guard++ < 4000) {
    const candidate = {
      x: MARGIN + 30 + random() * (W - 2 * MARGIN - 60),
      y: MARGIN + 20 + random() * (H - 2 * MARGIN - 40),
    };
    if (out.every((p) => Math.hypot(p.x - candidate.x, p.y - candidate.y) > 54))
      out.push(candidate);
  }
  return out;
}

export function PointsToPolygons() {
  const [points, setPoints] = useState<Pt[]>(FIVE_POINTS);
  const [dragging, setDragging] = useState<number | null>(null);
  const [showAllHull, setShowAllHull] = useState(true);
  const [seed, setSeed] = useState(7);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const best = useMemo(() => largestConvexSubset(points), [points]);
  const fullHull = useMemo(
    () => hullOf(points, [...Array(points.length).keys()]),
    [points],
  );
  const target = Math.max(4, guaranteedGon(points.length));
  const targetCount = useMemo(
    () => countConvexSubsets(points, target),
    [points, target],
  );
  const thin = useMemo(() => thinnestTriangle(points), [points]);
  const degenerate = thin < 90;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#12070c';
    ctx.fillRect(0, 0, W, H);

    // faint grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    const inBest = new Set(best);

    // hull of everything, as context
    if (showAllHull && fullHull.length >= 3) {
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      fullHull.forEach((i, k) => {
        const p = points[i];
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // the largest convex subset
    if (best.length >= 3) {
      ctx.beginPath();
      best.forEach((i, k) => {
        const p = points[i];
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(244,63,94,0.16)';
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // the points
    points.forEach((p, i) => {
      const chosen = inBest.has(i);
      ctx.beginPath();
      ctx.arc(p.x, p.y, chosen ? 8.5 : 6.5, 0, Math.PI * 2);
      ctx.fillStyle = chosen ? '#fda4af' : '#64748b';
      ctx.fill();
      if (chosen) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (i === dragging) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253,164,175,0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    ctx.fillStyle = 'rgba(226,232,240,0.55)';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(
      `${points.length} points · largest convex subset: ${best.length}`,
      14,
      H - 14,
    );
  }, [points, best, fullHull, showAllHull, dragging]);

  useEffect(() => {
    draw();
  }, [draw]);

  const toCanvas = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = toCanvas(e);
    if (!pos) return;
    let hit = -1;
    let bestDistance = HIT_RADIUS;
    for (let i = 0; i < points.length; i++) {
      const d = Math.hypot(points[i].x - pos.x, points[i].y - pos.y);
      if (d < bestDistance) {
        bestDistance = d;
        hit = i;
      }
    }
    if (hit >= 0) {
      canvasRef.current?.setPointerCapture(e.pointerId);
      setDragging(hit);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging === null) return;
    const pos = toCanvas(e);
    if (!pos) return;
    setPoints((prev) =>
      prev.map((p, i) =>
        i === dragging
          ? {
              x: Math.max(MARGIN, Math.min(W - MARGIN, pos.x)),
              y: Math.max(MARGIN, Math.min(H - MARGIN, pos.y)),
            }
          : p,
      ),
    );
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(null);
  };

  // Release any capture still held when the component leaves the page.
  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (canvas?.hasPointerCapture?.(0)) canvas.releasePointerCapture(0);
    };
  }, []);

  const addPoint = () =>
    setPoints((prev) => {
      if (prev.length >= MAX_POINTS) return prev;
      const cx = prev.reduce((s, p) => s + p.x, 0) / Math.max(1, prev.length);
      const cy = prev.reduce((s, p) => s + p.y, 0) / Math.max(1, prev.length);
      const angle = (prev.length * 2.399) % (Math.PI * 2);
      return [
        ...prev,
        {
          x: Math.max(MARGIN, Math.min(W - MARGIN, cx + Math.cos(angle) * 92)),
          y: Math.max(MARGIN, Math.min(H - MARGIN, cy + Math.sin(angle) * 78)),
        },
      ];
    });

  const removePoint = () =>
    setPoints((prev) => (prev.length > MIN_POINTS ? prev.slice(0, -1) : prev));

  const verdict = (() => {
    if (points.length < 5)
      return 'Four points can dodge it: put one inside the triangle formed by the other three and no convex quadrilateral exists.';
    if (best.length >= target)
      return `A convex ${target}-gon is on the board — ${targetCount === 1 ? 'exactly one' : `${targetCount} different subsets`} of size ${target} sit in convex position.`;
    return `No convex ${target}-gon at the moment. With ${points.length} points that is still allowed — ES(${target}) = ${ES_KNOWN.find((e) => e.gon === target)?.points ?? '?'} points is where it becomes impossible.`;
  })();

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-medium text-foreground/80">
          Try to avoid a convex polygon
        </span>
        <span className="font-mono text-sm text-module">
          largest convex subset = {best.length}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="block w-full touch-none select-none cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="img"
        aria-label={`${points.length} draggable points; the largest subset in convex position currently has ${best.length} points`}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={removePoint} disabled={points.length <= MIN_POINTS}>
            − point
          </ActionButton>
          <span className="font-mono text-sm text-foreground w-8 text-center">
            {points.length}
          </span>
          <ActionButton primary onClick={addPoint} disabled={points.length >= MAX_POINTS}>
            + point
          </ActionButton>
          <ActionButton onClick={() => setPoints(FIVE_POINTS)}>
            Five points
          </ActionButton>
          <ActionButton onClick={() => setPoints(PENTAGON_FREE_EIGHT)}>
            Eight, no pentagon
          </ActionButton>
          <ActionButton
            onClick={() => {
              const next = seed + 1;
              setSeed(next);
              setPoints((prev) => scatter(prev.length, next * 2654435761));
            }}
          >
            Scatter
          </ActionButton>
          <label className="flex items-center gap-2 text-xs text-foreground/80 ml-auto">
            <input
              type="checkbox"
              checked={showAllHull}
              onChange={(e) => setShowAllHull(e.target.checked)}
              className="accent-primary"
            />
            Outline the full hull
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Points</div>
            <div className="font-mono text-lg font-semibold text-foreground">
              {points.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Guaranteed convex
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              {guaranteedGon(points.length)}-gon
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Convex {target}-subsets
            </div>
            <div className="font-mono text-lg font-semibold text-orange-600 dark:text-orange-400">
              {targetCount}
            </div>
          </div>
        </div>

        <p className="text-sm text-foreground/80">{verdict}</p>

        {degenerate && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Three of your points are nearly collinear. The theorem assumes{' '}
            <em>general position</em> — no three on a line — so nudge one before
            trusting the count.
          </p>
        )}

        <p className="text-xs text-gray-500">
          Every pointer move re-runs a brute-force sweep over all{' '}
          <span className="font-mono">2{superscriptDigits(points.length)}</span>{' '}
          subsets, keeping the largest whose convex hull uses all of its own
          points. That is the definition of convex position, checked directly
          rather than inferred.
        </p>
      </div>
    </div>
  );
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function superscriptDigits(value: number): string {
  return String(value)
    .split('')
    .map((c) => (c >= '0' && c <= '9' ? SUPERSCRIPTS[Number(c)] : c))
    .join('');
}
