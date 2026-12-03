'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { latticeDensity } from '@/lib/sphere-packing/highdim';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';
import {
  Basis,
  Vec2,
  MIN_DETERMINANT,
  PRESET_BASES,
  add,
  combine,
  descendTowardHexagonal,
  determinant,
  jitter,
  kissingNumber,
  latticePointsInRect,
  len,
  minimumDistance,
  reduceBasis,
  scale,
} from './lattice2d';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Lattice Builder
// ---------------------------------------------------------------------------
// Two draggable vectors generate an infinite lattice; spheres of half the
// minimum distance are drawn at every point. The four readouts are the whole
// subject in miniature — determinant, minimum distance, density, kissing
// number — and none of them can be improved by describing the same lattice
// differently, which is what the Shear basis button is there to prove.
// ---------------------------------------------------------------------------

/** How many world units fit across the canvas. */
const VIEW_SPAN = 6.4;
/** Pixels within which a pointer grabs an arrow tip. */
const GRAB_RADIUS_PX = 22;
const MIN_VECTOR_LENGTH = 0.3;
const MAX_VECTOR_LENGTH = 3.1;
const MAX_OPTIMISE_STEPS = 600;

type Handle = 1 | 2 | null;

interface View {
  w: number;
  h: number;
  scale: number;
  ox: number;
  oy: number;
}

export function LatticeBuilder() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const viewRef = useRef<View>({ w: 0, h: 0, scale: 60, ox: 0, oy: 0 });
  const dragRef = useRef<Handle>(null);
  const hoverRef = useRef<Handle>(null);

  const [basis, setBasis] = useState<Basis>(() => ({ ...PRESET_BASES.square }));
  const basisRef = useRef<Basis>(basis);
  const [optimising, setOptimising] = useState(false);
  const [shearCount, setShearCount] = useState(0);
  const [canvasH, setCanvasH] = useState(400);

  const commit = useCallback((next: Basis) => {
    basisRef.current = next;
    setBasis(next);
  }, []);

  // ---- readouts -----------------------------------------------------------

  const det = Math.abs(determinant(basis));
  const degenerate = det < MIN_DETERMINANT;
  const minDist = degenerate ? 0 : minimumDistance(basis);
  const density = degenerate || minDist <= 0 ? 0 : latticeDensity(2, det, minDist);
  const kissing = degenerate ? 0 : kissingNumber(basis);
  const atOptimum = Math.abs(density - HEXAGONAL_DENSITY) < 5e-4;

  // ---- gradient ascent ----------------------------------------------------

  useEffect(() => {
    if (!optimising) return;
    let raf = 0;
    let steps = 0;

    const tick = () => {
      const next = descendTowardHexagonal(basisRef.current);
      steps += 1;
      if (!next || steps > MAX_OPTIMISE_STEPS) {
        setOptimising(false);
        return;
      }
      commit(next);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [optimising, commit]);

  const startOptimise = () => {
    if (optimising) {
      setOptimising(false);
      return;
    }
    // A whisper of noise, because the square lattice sits on a symmetry point
    // where the gradient vanishes without being a minimum.
    commit(jitter(basisRef.current, 0.02));
    setOptimising(true);
  };

  const applyPreset = (name: keyof typeof PRESET_BASES) => {
    setOptimising(false);
    setShearCount(0);
    commit({ v1: { ...PRESET_BASES[name].v1 }, v2: { ...PRESET_BASES[name].v2 } });
  };

  const shearBasis = () => {
    setOptimising(false);
    const b = basisRef.current;
    const next = { v1: add(b.v1, b.v2), v2: { ...b.v2 } };
    if (len(next.v1) > 9) return;
    setShearCount((c) => c + 1);
    commit(next);
  };

  const reduce = () => {
    setOptimising(false);
    commit(reduceBasis(basisRef.current));
  };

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

  const pickHandle = useCallback(
    (p: Vec2): Handle => {
      const b = basisRef.current;
      const s = viewRef.current.scale;
      const d1 = Math.hypot(p.x - b.v1.x, p.y - b.v1.y) * s;
      const d2 = Math.hypot(p.x - b.v2.x, p.y - b.v2.y) * s;
      if (d1 > GRAB_RADIUS_PX && d2 > GRAB_RADIUS_PX) return null;
      return d1 <= d2 ? 1 : 2;
    },
    [],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (optimising) return;
      const handle = pickHandle(toWorld(e.clientX, e.clientY));
      if (!handle) return;
      dragRef.current = handle;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.preventDefault();
    },
    [optimising, pickHandle, toWorld],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const p = toWorld(e.clientX, e.clientY);
      if (dragRef.current === null) {
        hoverRef.current = optimising ? null : pickHandle(p);
        return;
      }

      // Clamp the dragged vector's length, then refuse any move that would
      // flatten the lattice onto a line.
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
    [commit, optimising, pickHandle, toWorld],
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
      const previous = viewRef.current.w > 0 ? viewRef.current.scale : w / VIEW_SPAN;
      viewRef.current = { w, h, scale: previous, ox: w / 2, oy: h / 2 };
      setCanvasH(h);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapEl);

    const frame = () => {
      animRef.current = requestAnimationFrame(frame);
      const { w, h } = viewRef.current;
      const b = basisRef.current;

      // Zoom so the whole fundamental cell stays on screen. Shearing the basis
      // stretches the cell enormously, and the point of that button is lost if
      // the arrows walk off the canvas.
      let extentX = 1.7;
      let extentY = 1.25;
      for (const c of [b.v1, b.v2, add(b.v1, b.v2)]) {
        extentX = Math.max(extentX, Math.abs(c.x));
        extentY = Math.max(extentY, Math.abs(c.y));
      }
      const target = Math.max(
        14,
        Math.min(w / (2 * extentX * 1.35), h / (2 * extentY * 1.35)),
      );
      const s = viewRef.current.scale + (target - viewRef.current.scale) * 0.12;
      const ox = w / 2;
      const oy = h / 2;
      viewRef.current = { w, h, scale: s, ox, oy };

      const sx = (x: number) => ox + x * s;
      const sy = (y: number) => oy - y * s;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a0a16';
      ctx.fillRect(0, 0, w, h);

      // Axes
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, sy(0));
      ctx.lineTo(w, sy(0));
      ctx.moveTo(sx(0), 0);
      ctx.lineTo(sx(0), h);
      ctx.stroke();

      const d = Math.abs(determinant(b));
      const collapsed = d < MIN_DETERMINANT;
      const minD = collapsed ? 0 : minimumDistance(b);
      const r = minD / 2;

      const halfW = w / (2 * s);
      const halfH = h / (2 * s);
      const points = latticePointsInRect(b, halfW, halfH, r + 0.2);

      // Fundamental parallelogram
      const cell: Vec2[] = [
        { x: 0, y: 0 },
        b.v1,
        add(b.v1, b.v2),
        b.v2,
      ];
      ctx.beginPath();
      ctx.moveTo(sx(cell[0].x), sy(cell[0].y));
      for (let i = 1; i < cell.length; i++) ctx.lineTo(sx(cell[i].x), sy(cell[i].y));
      ctx.closePath();
      ctx.fillStyle = 'rgba(139,92,246,0.16)';
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(167,139,250,0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Spheres at every lattice point
      const rPx = r * s;
      for (const p of points) {
        const isOrigin = p.m === 0 && p.n === 0;
        if (rPx > 0.6) {
          ctx.beginPath();
          ctx.arc(sx(p.x), sy(p.y), rPx, 0, Math.PI * 2);
          ctx.fillStyle = isOrigin ? 'rgba(167,139,250,0.4)' : 'rgba(139,92,246,0.26)';
          ctx.fill();
          ctx.strokeStyle = isOrigin ? 'rgba(221,214,254,0.95)' : 'rgba(167,139,250,0.7)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), 2.2, 0, Math.PI * 2);
        ctx.fillStyle = isOrigin ? '#f5f3ff' : '#c4b5fd';
        ctx.fill();
      }

      // Contacts: the neighbours sitting at exactly the minimum distance
      if (!collapsed && minD > 0) {
        const reduced = reduceBasis(b);
        const ceiling = minD * 1.005;
        ctx.strokeStyle = 'rgba(52,211,153,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let m = -2; m <= 2; m++) {
          for (let n = -2; n <= 2; n++) {
            if (m === 0 && n === 0) continue;
            const v = combine(reduced, m, n);
            if (len(v) <= ceiling) {
              ctx.moveTo(sx(0), sy(0));
              ctx.lineTo(sx(v.x), sy(v.y));
            }
          }
        }
        ctx.stroke();
      }

      // Basis arrows
      const drawArrow = (v: Vec2, color: string, label: string, active: boolean) => {
        const x0 = sx(0);
        const y0 = sy(0);
        const x1 = sx(v.x);
        const y1 = sy(v.y);
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const headLen = 13;

        ctx.strokeStyle = color;
        ctx.lineWidth = active ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(
          x1 - headLen * Math.cos(angle - 0.42),
          y1 - headLen * Math.sin(angle - 0.42),
        );
        ctx.lineTo(
          x1 - headLen * Math.cos(angle + 0.42),
          y1 - headLen * Math.sin(angle + 0.42),
        );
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
        const off = 20;
        ctx.fillText(label, x1 + off * Math.cos(angle), y1 + off * Math.sin(angle));
      };

      const active = dragRef.current ?? hoverRef.current;
      drawArrow(b.v2, '#f472b6', 'v₂', active === 2);
      drawArrow(b.v1, '#22d3ee', 'v₁', active === 1);

      if (collapsed) {
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#fca5a5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('basis collapsed — the vectors are parallel', w / 2, h - 14);
      } else {
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillStyle = 'rgba(148,163,184,0.75)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('drag either arrowhead', 12, h - 12);
      }
    };

    animRef.current = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animRef.current);
      observer.disconnect();
    };
  }, []);

  const barPct = Math.min(100, (density / HEXAGONAL_DENSITY) * 100);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/50">
        <span className="text-sm font-mono text-muted-foreground">
          Lattice Builder — L = &#123; m·v₁ + n·v₂ &#125;
        </span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            atOptimum
              ? 'bg-emerald-600 text-emerald-50'
              : 'bg-violet-600 text-violet-50'
          }`}
        >
          {atOptimum ? 'optimal' : `${(density * 100).toFixed(2)}%`}
        </span>
      </div>

      <div ref={wrapRef} className="w-full bg-[#0a0a16]">
        <canvas
          ref={canvasRef}
          className={`block w-full touch-none ${
            optimising ? 'cursor-progress' : 'cursor-grab active:cursor-grabbing'
          }`}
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
            <div className="text-xs text-muted-foreground">
              Determinant
            </div>
            <div className="font-mono text-lg text-foreground">
              {degenerate ? '—' : det.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Minimum distance
            </div>
            <div className="font-mono text-lg text-emerald-600 dark:text-emerald-400">
              {degenerate ? '—' : minDist.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Density</div>
            <div className="font-mono text-lg font-semibold text-module">
              {degenerate ? '—' : `${(density * 100).toFixed(2)}%`}
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              Kissing number
            </div>
            <div className="font-mono text-lg text-cyan-600 dark:text-cyan-400">
              {degenerate ? '—' : kissing}
            </div>
          </div>
        </div>

        <div>
          <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-100 ${
                atOptimum ? 'bg-emerald-500' : 'bg-violet-500'
              }`}
              style={{ width: `${barPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            {atOptimum
              ? 'π/√12 ≈ 90.69% with six contacts — this is the hexagonal lattice, and nothing in the plane does better.'
              : `${(density * 100).toFixed(2)}% of the target π/√12 ≈ 90.69%. Every basis you can reach with two vectors gives a lattice; only one shape is optimal.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ToggleButton
            pressed={optimising}
            onPressedChange={() => startOptimise()}
            tone="rose"
            size="default"
          >
            {optimising ? 'Stop' : 'Optimise'}
          </ToggleButton>
          <ActionButton onClick={() => applyPreset('square')} size="default">
            Square
          </ActionButton>
          <ActionButton onClick={() => applyPreset('hexagonal')} size="default">
            Hexagonal
          </ActionButton>
          <ActionButton onClick={() => applyPreset('skewed')} size="default">
            Bad skew
          </ActionButton>
          <ActionButton onClick={shearBasis} size="default">
            Shear basis (v₁ → v₁ + v₂)
          </ActionButton>
          <ActionButton onClick={reduce} size="default">
            Reduce basis
          </ActionButton>
        </div>

        {shearCount > 0 && (
          <p className="text-xs text-module">
            Basis rewritten {shearCount} {shearCount === 1 ? 'time' : 'times'} — the
            arrows have moved, the dashed cell has stretched, and all four readouts
            above are unchanged to the last digit. Press Reduce basis to get the short
            description back.
          </p>
        )}

        <p className="text-xs text-muted-foreground">
          The dashed parallelogram is the fundamental cell: exactly one lattice point
          per cell, so its area — the determinant — is the area each sphere gets to
          itself. Green segments mark the contacts at the minimum distance, and the
          discs have radius half that distance, the largest that never overlap.
          Density is πr² over the cell area, and it is capped at π/√12.
        </p>
      </div>
    </div>
  );
}
