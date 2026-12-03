'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Why the Hexagon Wins
// ---------------------------------------------------------------------------
// Zoom in on one circle and give each circle the territory closer to it than to
// anyone else — its Voronoi cell. Density becomes a local quantity: π over the
// cell's area. Four neighbours on a square give a cell of area 4; six on a
// hexagon give 2√3 ≈ 3.4641, and nothing that tiles the plane does better.
// Drag the neighbours anywhere and the area only goes up.
// ---------------------------------------------------------------------------

const CANVAS_H = 400;
const VIEW = 4.2;
const MAX_NEIGHBOUR_DIST = 3.6;
const CLIP = 6;
/** Area of the regular hexagon circumscribing a unit circle. */
const HEX_CELL_AREA = 2 * Math.sqrt(3);
const SQUARE_CELL_AREA = 4;

interface Pt {
  x: number;
  y: number;
}

interface Neighbour {
  angle: number;
  dist: number;
}

/** Deterministic jitter, so the perturb slider is reproducible. */
const ANGLE_SEED = [0.62, -0.85, 0.31, 0.94, -0.47, -0.72, 0.55, -0.28];
const DIST_SEED = [0.34, 0.81, 0.12, 0.66, 0.93, 0.25, 0.48, 0.71];

function ring(k: number): Neighbour[] {
  return Array.from({ length: k }, (_, i) => ({
    angle: (2 * Math.PI * i) / k,
    dist: 2,
  }));
}

function perturbedRing(k: number, t: number): Neighbour[] {
  return ring(k).map((n, i) => ({
    angle: n.angle + t * 0.42 * ANGLE_SEED[i % ANGLE_SEED.length],
    dist: 2 + t * 1.1 * DIST_SEED[i % DIST_SEED.length],
  }));
}

/** Keep the half-plane nx·x + ny·y ≤ c. */
function clipHalfPlane(poly: Pt[], nx: number, ny: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = nx * a.x + ny * a.y - c;
    const db = nx * b.x + ny * b.y - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
  }
  return out;
}

function voronoiCell(neighbours: Neighbour[]): Pt[] {
  let poly: Pt[] = [
    { x: -CLIP, y: -CLIP },
    { x: CLIP, y: -CLIP },
    { x: CLIP, y: CLIP },
    { x: -CLIP, y: CLIP },
  ];
  for (const n of neighbours) {
    poly = clipHalfPlane(poly, Math.cos(n.angle), Math.sin(n.angle), n.dist / 2);
    if (poly.length === 0) break;
  }
  return poly;
}

function polygonArea(poly: Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

function isUnbounded(poly: Pt[]): boolean {
  return poly.some((p) => Math.abs(p.x) > CLIP - 1e-6 || Math.abs(p.y) > CLIP - 1e-6);
}

function regularHexagon(): Pt[] {
  const R = 2 / Math.sqrt(3);
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 6) + (i * Math.PI) / 3;
    return { x: R * Math.cos(a), y: R * Math.sin(a) };
  });
}

export function WhyHexagonWins() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const viewRef = useRef({ w: 0, h: CANVAS_H, scale: 40, cx: 0, cy: 0 });
  const dragRef = useRef<number | null>(null);
  const neighboursRef = useRef<Neighbour[]>(ring(6));
  const showIdealRef = useRef(true);
  const dirtyRef = useRef(true);

  const [neighbours, setNeighbours] = useState<Neighbour[]>(() => ring(6));
  const [perturb, setPerturb] = useState(0);
  const [showIdeal, setShowIdeal] = useState(true);
  const [custom, setCustom] = useState(false);

  useEffect(() => {
    neighboursRef.current = neighbours;
    dirtyRef.current = true;
  }, [neighbours]);

  useEffect(() => {
    showIdealRef.current = showIdeal;
    dirtyRef.current = true;
  }, [showIdeal]);

  const cell = useMemo(() => voronoiCell(neighbours), [neighbours]);
  const area = useMemo(() => polygonArea(cell), [cell]);
  const unbounded = useMemo(() => isUnbounded(cell), [cell]);
  const localDensity = unbounded ? 0 : Math.PI / area;

  const setRing = useCallback((k: number, t: number) => {
    setPerturb(t);
    setCustom(false);
    setNeighbours(perturbedRing(k, t));
  }, []);

  // ---- pointer ------------------------------------------------------------

  const toWorld = useCallback((clientX: number, clientY: number): Pt => {
    const canvas = canvasRef.current;
    const v = viewRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - v.cx) / v.scale,
      y: -(clientY - rect.top - v.cy) / v.scale,
    };
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const p = toWorld(e.clientX, e.clientY);
      const list = neighboursRef.current;
      let hit: number | null = null;
      let bestSq = 0.8 * 0.8;
      for (let i = 0; i < list.length; i++) {
        const nx = list[i].dist * Math.cos(list[i].angle);
        const ny = list[i].dist * Math.sin(list[i].angle);
        const d2 = (p.x - nx) ** 2 + (p.y - ny) ** 2;
        if (d2 < bestSq) {
          bestSq = d2;
          hit = i;
        }
      }
      if (hit === null) return;
      dragRef.current = hit;
      dirtyRef.current = true;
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
      const dist = Math.min(MAX_NEIGHBOUR_DIST, Math.max(2, Math.hypot(p.x, p.y)));
      const angle = Math.atan2(p.y, p.x);
      const next = neighboursRef.current.slice();
      next[idx] = { angle, dist };
      neighboursRef.current = next;
      setNeighbours(next);
      setCustom(true);
    },
    [toWorld],
  );

  const endDrag = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    dirtyRef.current = true;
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(CANVAS_H * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${CANVAS_H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewRef.current = {
        w,
        h: CANVAS_H,
        scale: (0.47 * Math.min(w, CANVAS_H)) / VIEW,
        cx: w / 2,
        cy: CANVAS_H / 2,
      };
      dirtyRef.current = true;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const frame = () => {
      animRef.current = requestAnimationFrame(frame);
      if (!dirtyRef.current) return;
      dirtyRef.current = false;

      const { w, h, scale, cx, cy } = viewRef.current;
      const P = (p: Pt) => ({ x: cx + p.x * scale, y: cy - p.y * scale });

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      const list = neighboursRef.current;
      const poly = voronoiCell(list);

      const cellPath = new Path2D();
      if (poly.length >= 3) {
        poly.forEach((p, i) => {
          const q = P(p);
          if (i === 0) cellPath.moveTo(q.x, q.y);
          else cellPath.lineTo(q.x, q.y);
        });
        cellPath.closePath();
        // The cell's area, all of which is "spent" on one circle.
        ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        ctx.fill(cellPath);
      }

      // Neighbour circles and the spokes to them.
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      for (const n of list) {
        const q = P({ x: n.dist * Math.cos(n.angle), y: n.dist * Math.sin(n.angle) });
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      for (let i = 0; i < list.length; i++) {
        const n = list[i];
        const q = P({ x: n.dist * Math.cos(n.angle), y: n.dist * Math.sin(n.angle) });
        ctx.beginPath();
        ctx.arc(q.x, q.y, scale, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
        ctx.fill();
        ctx.strokeStyle =
          dragRef.current === i ? '#ddd6fe' : 'rgba(167, 139, 250, 0.55)';
        ctx.lineWidth = dragRef.current === i ? 2 : 1.25;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(q.x, q.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = dragRef.current === i ? '#f5f3ff' : '#a78bfa';
        ctx.fill();
      }

      // The ideal hexagonal cell, for comparison.
      if (showIdealRef.current) {
        const hex = regularHexagon();
        ctx.beginPath();
        hex.forEach((p, i) => {
          const q = P(p);
          if (i === 0) ctx.moveTo(q.x, q.y);
          else ctx.lineTo(q.x, q.y);
        });
        ctx.closePath();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // The cell outline last, so it reads clearly over everything.
      if (poly.length >= 3) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.25;
        ctx.stroke(cellPath);
      }

      // The central circle, filling whatever the cell allows.
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.6)';
      ctx.fill();
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('Voronoi cell', 12, 20);
      ctx.fillStyle = '#6b7280';
      ctx.fillText('everything closer to this circle than to any other', 12, 35);
      if (showIdealRef.current) {
        ctx.fillStyle = '#34d399';
        ctx.fillText('dashed green: the smallest cell any packing can have', 12, h - 12);
      }
    };
    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  const excess = area - HEX_CELL_AREA;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div ref={wrapRef} className="w-full bg-[#0a0a1a]">
        <canvas
          ref={canvasRef}
          className="block w-full touch-none cursor-grab active:cursor-grabbing"
          style={{ height: CANVAS_H }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Cell area</div>
            <div className="font-mono text-lg text-foreground">
              {unbounded ? '∞' : area.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Wasted</div>
            <div className="font-mono text-lg text-amber-600 dark:text-amber-400">
              {unbounded ? '∞' : (area - Math.PI).toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Local density</div>
            <div className="font-mono text-lg font-semibold text-module">
              {unbounded ? '—' : `${(localDensity * 100).toFixed(2)}%`}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Above the minimum</div>
            <div className="font-mono text-lg text-foreground">
              {unbounded ? '∞' : `+${Math.max(0, excess).toFixed(4)}`}
            </div>
          </div>
        </div>

        <p
          className={`text-xs ${
            unbounded
              ? 'text-amber-600 dark:text-amber-400'
              : excess < 1e-6
                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                : 'text-muted-foreground'
          }`}
        >
          {unbounded
            ? 'The neighbours do not surround the circle, so its cell runs off to infinity — a packing with gaps this large has density zero in that direction.'
            : excess < 1e-6
              ? `This is the regular hexagon: area 2√3 = ${HEX_CELL_AREA.toFixed(4)}, local density π/√12 = ${(HEXAGONAL_DENSITY * 100).toFixed(2)}%. Nothing beats it.`
              : `${(((area - HEX_CELL_AREA) / HEX_CELL_AREA) * 100).toFixed(1)}% more area than the hexagon, holding the same single circle.`}
        </p>

        <div className="flex flex-wrap gap-2">
          {(
            [
              [4, 'Square: 4 neighbours'],
              [6, 'Hexagonal: 6 neighbours'],
              [5, '5 neighbours'],
              [7, '7 neighbours'],
            ] as const
          ).map(([k, label]) => {
            const active = !custom && perturb === 0 && neighbours.length === k;
            return (
              <ToggleButton
                pressed={active}
                onPressedChange={() => setRing(k, 0)}
                size="default"
                key={k}
              >
                {label}
              </ToggleButton>
            );
          })}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Perturb the ring: {(perturb * 100).toFixed(0)}%
            {custom && (
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                (overridden by dragging)
              </span>
            )}
          </label>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={perturb}
            onChange={(e) => setRing(neighbours.length, Number(e.target.value))}
            className="w-full"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
          <input
            type="checkbox"
            checked={showIdeal}
            onChange={(e) => setShowIdeal(e.target.checked)}
            className="rounded accent-primary"
          />
          Show the ideal hexagonal cell
        </label>

        <p className="text-xs text-gray-500">
          Give every circle the ground that is closer to it than to any other and the plane is
          carved into cells, one per circle, with no gaps and no overlaps. Density is then a
          local average: each cell contributes π over its own area. Four neighbours at distance
          2 give a square of area {SQUARE_CELL_AREA} and π/4; six give a hexagon of area 2√3 and
          π/√12. Drag any neighbour, or perturb the whole ring &mdash; the cell area rises and
          never falls, because among all polygons that tile the plane and contain a unit circle,
          the regular hexagon is the smallest.
        </p>
      </div>
    </div>
  );
}
