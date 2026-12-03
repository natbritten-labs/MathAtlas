'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { latticeDensity } from '@/lib/sphere-packing/highdim';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import {
  Basis,
  Vec2,
  MIN_DETERMINANT,
  PRESET_BASES,
  determinant,
  latticePointsInRect,
  len,
  minimumDistance,
  polygonArea,
  scale,
  voronoiCell,
} from './lattice2d';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Voronoi Cells
// ---------------------------------------------------------------------------
// Each lattice point claims the territory closer to it than to any other. For a
// lattice that region is an exact intersection of half-planes — one per nearby
// lattice vector — so no approximate Voronoi machinery is needed. The cells
// tile the plane with no gaps, which turns the density of an infinite packing
// into a ratio between two areas: inscribed circle over cell.
// ---------------------------------------------------------------------------

const VIEW_SPAN = 6.6;
const GRAB_RADIUS_PX = 22;
const MIN_VECTOR_LENGTH = 0.35;
const MAX_VECTOR_LENGTH = 2.6;

type Handle = 1 | 2 | null;

interface View {
  w: number;
  h: number;
  scale: number;
  ox: number;
  oy: number;
}

/** Drop vertices that coincide, so a square cell reports four sides and not six. */
function cleanPolygon(polygon: Vec2[]): Vec2[] {
  if (polygon.length < 3) return polygon;
  const size = Math.sqrt(polygonArea(polygon)) || 1;
  const eps = size * 1e-3;
  const out: Vec2[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = out.length ? out[out.length - 1] : polygon[polygon.length - 1];
    if (Math.hypot(a.x - b.x, a.y - b.y) > eps) out.push(a);
  }
  if (out.length > 2) {
    const first = out[0];
    const last = out[out.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= eps) out.pop();
  }
  return out;
}

export function VoronoiCells() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const viewRef = useRef<View>({ w: 0, h: 0, scale: 60, ox: 0, oy: 0 });
  const dragRef = useRef<Handle>(null);
  const hoverRef = useRef<Handle>(null);

  const [basis, setBasis] = useState<Basis>(() => ({ ...PRESET_BASES.square }));
  const basisRef = useRef<Basis>(basis);
  const [morphTarget, setMorphTarget] = useState<Basis | null>(null);
  const [showWaste, setShowWaste] = useState(true);
  const showWasteRef = useRef(showWaste);
  const [canvasH, setCanvasH] = useState(400);

  useEffect(() => {
    showWasteRef.current = showWaste;
  }, [showWaste]);

  const commit = useCallback((next: Basis) => {
    basisRef.current = next;
    setBasis(next);
  }, []);

  // ---- readouts -----------------------------------------------------------

  const det = Math.abs(determinant(basis));
  const degenerate = det < MIN_DETERMINANT;
  const minDist = degenerate ? 0 : minimumDistance(basis);
  const radius = minDist / 2;
  const circleArea = Math.PI * radius * radius;
  const density = degenerate ? 0 : latticeDensity(2, det, minDist);
  const sides = useMemo(
    () => (degenerate ? 0 : cleanPolygon(voronoiCell(basis)).length),
    [basis, degenerate],
  );
  const atOptimum = Math.abs(density - HEXAGONAL_DENSITY) < 5e-4;

  // ---- morphing between presets ------------------------------------------

  useEffect(() => {
    if (!morphTarget) return;
    let raf = 0;
    const step = () => {
      const b = basisRef.current;
      const t = morphTarget;
      const lerp = (a: number, c: number) => a + (c - a) * 0.14;
      const next: Basis = {
        v1: { x: lerp(b.v1.x, t.v1.x), y: lerp(b.v1.y, t.v1.y) },
        v2: { x: lerp(b.v2.x, t.v2.x), y: lerp(b.v2.y, t.v2.y) },
      };
      const gap =
        Math.hypot(next.v1.x - t.v1.x, next.v1.y - t.v1.y) +
        Math.hypot(next.v2.x - t.v2.x, next.v2.y - t.v2.y);
      if (gap < 1e-3) {
        commit({ v1: { ...t.v1 }, v2: { ...t.v2 } });
        setMorphTarget(null);
        return;
      }
      commit(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [morphTarget, commit]);

  // ---- pointer handling ---------------------------------------------------

  const toWorld = useCallback((clientX: number, clientY: number): Vec2 => {
    const canvas = canvasRef.current;
    const v = viewRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - v.ox) / v.scale,
      y: -(clientY - rect.top - v.oy) / v.scale,
    };
  }, []);

  const pickHandle = useCallback((p: Vec2): Handle => {
    const b = basisRef.current;
    const s = viewRef.current.scale;
    const d1 = Math.hypot(p.x - b.v1.x, p.y - b.v1.y) * s;
    const d2 = Math.hypot(p.x - b.v2.x, p.y - b.v2.y) * s;
    if (d1 > GRAB_RADIUS_PX && d2 > GRAB_RADIUS_PX) return null;
    return d1 <= d2 ? 1 : 2;
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const handle = pickHandle(toWorld(e.clientX, e.clientY));
      if (!handle) return;
      setMorphTarget(null);
      dragRef.current = handle;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [pickHandle, toWorld],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const p = toWorld(e.clientX, e.clientY);
      if (dragRef.current === null) {
        hoverRef.current = pickHandle(p);
        return;
      }
      const l = len(p);
      const clamped =
        l < 1e-6
          ? { x: MIN_VECTOR_LENGTH, y: 0 }
          : scale(p, Math.min(Math.max(l, MIN_VECTOR_LENGTH), MAX_VECTOR_LENGTH) / l);

      const current = basisRef.current;
      const candidate: Basis =
        dragRef.current === 1
          ? { v1: clamped, v2: current.v2 }
          : { v1: current.v1, v2: clamped };
      if (Math.abs(determinant(candidate)) < MIN_DETERMINANT) return;
      commit(candidate);
    },
    [commit, pickHandle, toWorld],
  );

  const endDrag = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const onPointerLeave = useCallback(() => {
    hoverRef.current = null;
  }, []);

  // ---- rendering ----------------------------------------------------------

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapEl = wrapRef.current;
    if (!canvas || !wrapEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const w = Math.max(200, wrapEl.clientWidth);
      const h = Math.round(Math.min(Math.max(w * 0.66, 300), 440));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewRef.current = { w, h, scale: w / VIEW_SPAN, ox: w / 2, oy: h / 2 };
      setCanvasH(h);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const frame = () => {
      animRef.current = requestAnimationFrame(frame);
      const { w, h, scale: s, ox, oy } = viewRef.current;
      const b = basisRef.current;
      const sx = (x: number) => ox + x * s;
      const sy = (y: number) => oy - y * s;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a16';
      ctx.fillRect(0, 0, w, h);

      const d = Math.abs(determinant(b));
      if (d < MIN_DETERMINANT) {
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#fca5a5';
        ctx.textAlign = 'center';
        ctx.fillText('basis collapsed — the vectors are parallel', w / 2, h / 2);
        return;
      }

      const cell = cleanPolygon(voronoiCell(b));
      const r = minimumDistance(b) / 2;
      const rPx = r * s;
      const halfW = w / (2 * s);
      const halfH = h / (2 * s);
      const points = latticePointsInRect(b, halfW, halfH, Math.max(2, r * 2 + 1));

      const tracePath = (centre: Vec2) => {
        ctx.beginPath();
        ctx.moveTo(sx(centre.x + cell[0].x), sy(centre.y + cell[0].y));
        for (let i = 1; i < cell.length; i++) {
          ctx.lineTo(sx(centre.x + cell[i].x), sy(centre.y + cell[i].y));
        }
        ctx.closePath();
      };

      for (const p of points) {
        const isOrigin = p.m === 0 && p.n === 0;
        tracePath(p);
        ctx.fillStyle = showWasteRef.current
          ? isOrigin
            ? 'rgba(251,191,36,0.30)'
            : 'rgba(251,191,36,0.16)'
          : isOrigin
            ? 'rgba(124,58,237,0.22)'
            : 'rgba(124,58,237,0.12)';
        ctx.fill();
        ctx.strokeStyle = isOrigin ? 'rgba(233,213,255,0.95)' : 'rgba(167,139,250,0.55)';
        ctx.lineWidth = isOrigin ? 2 : 1;
        ctx.stroke();
      }

      // Inscribed circles: they touch the cell walls at the midpoints of the
      // contacts, which is why the radius is half the minimum distance.
      for (const p of points) {
        const isOrigin = p.m === 0 && p.n === 0;
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), rPx, 0, Math.PI * 2);
        ctx.fillStyle = isOrigin ? 'rgba(139,92,246,0.55)' : 'rgba(139,92,246,0.4)';
        ctx.fill();
        ctx.strokeStyle = isOrigin ? '#ddd6fe' : 'rgba(196,181,253,0.8)';
        ctx.lineWidth = isOrigin ? 1.8 : 1.1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), 2, 0, Math.PI * 2);
        ctx.fillStyle = '#f5f3ff';
        ctx.fill();
      }

      // Basis arrows, drawn last so they stay readable over the cells.
      const drawArrow = (v: Vec2, color: string, label: string, active: boolean) => {
        const x0 = sx(0);
        const y0 = sy(0);
        const x1 = sx(v.x);
        const y1 = sy(v.y);
        const angle = Math.atan2(y1 - y0, x1 - x0);
        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - 12 * Math.cos(angle - 0.42), y1 - 12 * Math.sin(angle - 0.42));
        ctx.lineTo(x1 - 12 * Math.cos(angle + 0.42), y1 - 12 * Math.sin(angle + 0.42));
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x1, y1, active ? 9 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = active ? color : 'rgba(10,10,22,0.85)';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = 'bold 13px ui-monospace, monospace';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x1 + 20 * Math.cos(angle), y1 + 20 * Math.sin(angle));
      };

      const active = dragRef.current ?? hoverRef.current;
      drawArrow(b.v2, '#f472b6', 'v₂', active === 2);
      drawArrow(b.v1, '#22d3ee', 'v₁', active === 1);

      ctx.font = '11px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`${cell.length}-sided cells`, 12, h - 12);
    };

    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  const wasted = degenerate ? 0 : 1 - density;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-mono text-muted-foreground">
          Voronoi Cells — one cell per lattice point, no gaps
        </span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            sides === 6
              ? 'bg-emerald-600 text-emerald-50'
              : 'bg-violet-600 text-violet-50'
          }`}
        >
          {degenerate ? '—' : `${sides} sides`}
        </span>
      </div>

      <div ref={wrapRef} className="w-full bg-[#0a0a16]">
        <canvas
          ref={canvasRef}
          className="block w-full touch-none cursor-grab active:cursor-grabbing"
          style={{ height: canvasH }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={onPointerLeave}
        />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <div className="text-xs text-muted-foreground">Cell area</div>
            <div className="font-mono text-lg text-foreground">
              {degenerate ? '—' : det.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Circle area</div>
            <div className="font-mono text-lg text-module">
              {degenerate ? '—' : circleArea.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Circle ÷ cell
            </div>
            <div className="font-mono text-lg font-semibold text-module">
              {degenerate ? '—' : `${(density * 100).toFixed(2)}%`}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Wasted</div>
            <div className="font-mono text-lg text-amber-600 dark:text-amber-400">
              {degenerate ? '—' : `${(wasted * 100).toFixed(2)}%`}
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {atOptimum
            ? 'Six sides, and the least wasted corner area any plane-filling cell can manage — 9.31%. The hexagon is the polygon closest to a circle that still tiles.'
            : sides === 4
              ? 'Four sides: the corners of a square reach much further from the centre than the walls do, and every one of those corners is wasted area.'
              : 'Drag toward the hexagonal shape and the corners retreat — the cell gets rounder, and the amber waste shrinks.'}
        </p>

        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMorphTarget({ ...PRESET_BASES.square })} size="default">
            Morph to square
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setMorphTarget({ ...PRESET_BASES.hexagonal })}
          >
            Morph to hexagonal
          </ActionButton>
          <ActionButton onClick={() => setMorphTarget({ ...PRESET_BASES.skewed })} size="default">
            Morph to skew
          </ActionButton>
          <ActionButton onClick={() => setShowWaste((v) => !v)} size="default">
            {showWaste ? 'Hide wasted area' : 'Show wasted area'}
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          A cell wall is the perpendicular bisector of the segment joining two
          neighbouring points, so the number of walls is the number of neighbours close
          enough to matter — four for the square lattice, six for the hexagonal one.
          Because the cells tile the plane exactly, the density of the whole infinite
          packing is settled inside a single cell: circle area over cell area, nothing
          else.
        </p>
      </div>
    </div>
  );
}
