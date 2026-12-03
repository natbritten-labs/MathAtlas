'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 640;
const H = 440;
const CX = 320;
const CY = 220;
const PUNCTURE_R = 13;
const CLEAR = PUNCTURE_R + 9;
const HANDLE_COUNT = 28;
const HANDLE_HIT = 16;
const MARGIN = 12;
const TWO_PI = Math.PI * 2;

type Pt = { x: number; y: number };
type Mode = 'draw' | 'edit';
type PresetW = 0 | 1 | 2 | -1;

/**
 * Signed total angle swept around the puncture by the polyline. Screen y
 * points down, so the sum is negated to make counterclockwise-on-screen
 * positive (matching the helix demo's convention: counterclockwise = succ).
 */
function angleSum(pts: Pt[], closed: boolean): number {
  const n = pts.length;
  if (n < 2) return 0;
  let total = 0;
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const a1 = Math.atan2(a.y - CY, a.x - CX);
    const a2 = Math.atan2(b.y - CY, b.x - CX);
    let d = a2 - a1;
    if (d > Math.PI) d -= TWO_PI;
    if (d < -Math.PI) d += TWO_PI;
    total += d;
  }
  return -total;
}

function windingOf(pts: Pt[]): number {
  if (pts.length < 3) return 0;
  return Math.round(angleSum(pts, true) / TWO_PI);
}

/** Distance from point c to the segment ab. */
function segDist(a: Pt, b: Pt, c: Pt): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  const t =
    len2 === 0
      ? 0
      : Math.max(0, Math.min(1, ((c.x - a.x) * vx + (c.y - a.y) * vy) / len2));
  return Math.hypot(a.x + t * vx - c.x, a.y + t * vy - c.y);
}

function pushOutOfPuncture(p: Pt): Pt {
  const dx = p.x - CX;
  const dy = p.y - CY;
  const d = Math.hypot(dx, dy);
  if (d >= CLEAR) return p;
  const s = CLEAR / (d || 1e-6);
  return { x: CX + dx * s, y: CY + dy * s };
}

function clampCanvas(p: Pt): Pt {
  return {
    x: Math.max(MARGIN, Math.min(W - MARGIN, p.x)),
    y: Math.max(MARGIN, Math.min(H - MARGIN, p.y)),
  };
}

function presetPoints(w: PresetW): Pt[] {
  const pts: Pt[] = [];
  for (let k = 0; k < HANDLE_COUNT; k++) {
    const t = (k / HANDLE_COUNT) * TWO_PI;
    if (w === 0) {
      // A loop that never encloses the puncture
      pts.push({ x: CX + 158 + 82 * Math.cos(-t), y: CY + 82 * Math.sin(-t) });
    } else if (w === 1 || w === -1) {
      const r = 138 + 16 * Math.cos(3 * t);
      const th = w === 1 ? -t : t;
      pts.push({ x: CX + r * Math.cos(th), y: CY + r * Math.sin(th) });
    } else {
      // Winding 2: two passes at different radii so the strands stay visible
      const u = 2 * t;
      const r = 118 + 44 * Math.cos(t);
      pts.push({ x: CX + r * Math.cos(-u), y: CY + r * Math.sin(-u) });
    }
  }
  return pts;
}

/** Resample a freehand stroke to evenly spaced handles on the closed curve. */
function resampleClosed(stroke: Pt[], n: number): Pt[] {
  const cum: number[] = [0];
  let total = 0;
  for (let i = 0; i < stroke.length; i++) {
    const a = stroke[i];
    const b = stroke[(i + 1) % stroke.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    cum.push(total);
  }
  const out: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    let i = 0;
    while (i < stroke.length - 1 && cum[i + 1] < target) i++;
    const a = stroke[i];
    const b = stroke[(i + 1) % stroke.length];
    const seg = cum[i + 1] - cum[i] || 1;
    const t = (target - cum[i]) / seg;
    out.push(
      pushOutOfPuncture({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    );
  }
  return out;
}

/**
 * The punctured plane as a laboratory for homotopy invariance. Draw a closed
 * loop freehand (or load a preset), watch the winding number around the
 * puncture computed live by angle-sum, then deform the loop by its handles:
 * no deformation ever changes the integer, and any drag that would cross the
 * puncture is blocked and flagged "not a homotopy."
 */
export function WindingInvariance({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<Pt[]>(presetPoints(1));
  const modeRef = useRef<Mode>('edit');
  const drawingRef = useRef(false);
  const dragIdxRef = useRef<number | null>(null);
  const windingRef = useRef(1);
  const blockedAtRef = useRef(-1e9);
  const blockedTimerRef = useRef<number | null>(null);

  const [mode, setModeState] = useState<Mode>('edit');
  const [winding, setWindingState] = useState(1);
  const [blocked, setBlocked] = useState(false);

  const setMode = useCallback((m: Mode) => {
    modeRef.current = m;
    setModeState(m);
  }, []);

  const setWinding = useCallback((w: number) => {
    if (windingRef.current === w) return;
    windingRef.current = w;
    setWindingState(w);
  }, []);

  const flagBlocked = useCallback(() => {
    blockedAtRef.current = performance.now();
    setBlocked(true);
    if (blockedTimerRef.current !== null) {
      window.clearTimeout(blockedTimerRef.current);
    }
    blockedTimerRef.current = window.setTimeout(() => {
      setBlocked(false);
      blockedTimerRef.current = null;
    }, 1400);
  }, []);

  const loadPreset = useCallback(
    (w: PresetW) => {
      pointsRef.current = presetPoints(w);
      drawingRef.current = false;
      dragIdxRef.current = null;
      setMode('edit');
      setWinding(w);
    },
    [setMode, setWinding]
  );

  const startDrawMode = useCallback(() => {
    pointsRef.current = [];
    drawingRef.current = false;
    dragIdxRef.current = null;
    setMode('draw');
    setWinding(0);
  }, [setMode, setWinding]);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const mid = (a: Pt, b: Pt): Pt => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    });

    const draw = (now: number) => {
      const pts = pointsRef.current;

      // Background: the plane, with a faint dot grid
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1b1b3a';
      for (let gx = 40; gx < W; gx += 40) {
        for (let gy = 40; gy < H; gy += 40) {
          ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
      }

      // Reference ray from the puncture (where the helix demo counted crossings)
      ctx.beginPath();
      ctx.moveTo(CX + CLEAR, CY);
      ctx.lineTo(W - 8, CY);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#26264d';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);

      // The curve
      if (pts.length >= 2) {
        if (modeRef.current === 'edit') {
          const n = pts.length;
          ctx.beginPath();
          const m0 = mid(pts[n - 1], pts[0]);
          ctx.moveTo(m0.x, m0.y);
          for (let i = 0; i < n; i++) {
            const m1 = mid(pts[i], pts[(i + 1) % n]);
            ctx.quadraticCurveTo(pts[i].x, pts[i].y, m1.x, m1.y);
          }
          ctx.closePath();
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 8;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Direction arrows
          for (const i of [0, Math.floor(n / 3), Math.floor((2 * n) / 3)]) {
            const a = pts[i];
            const b = pts[(i + 1) % n];
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(-4, -5);
            ctx.lineTo(-4, 5);
            ctx.closePath();
            ctx.fillStyle = '#c4b5fd';
            ctx.fill();
            ctx.restore();
          }

          // Handles
          for (let i = 0; i < n; i++) {
            ctx.beginPath();
            ctx.arc(pts[i].x, pts[i].y, i === dragIdxRef.current ? 6.5 : 4.5, 0, TWO_PI);
            ctx.fillStyle = i === dragIdxRef.current ? '#fbbf24' : '#c4b5fd';
            ctx.fill();
            ctx.strokeStyle = '#0a0a1a';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        } else {
          // Freehand stroke in progress
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 8;
          ctx.stroke();
          ctx.shadowBlur = 0;
          // Dashed closing chord
          ctx.beginPath();
          ctx.moveTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
          ctx.lineTo(pts[0].x, pts[0].y);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(139, 92, 246, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (modeRef.current === 'draw') {
        ctx.fillStyle = '#5c5c95';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('press and drag to draw a closed loop', CX, 48);
      }

      // The puncture
      ctx.beginPath();
      ctx.arc(CX, CY, PUNCTURE_R, 0, TWO_PI);
      ctx.fillStyle = '#0a0a1a';
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f472b6';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('puncture', CX, CY + PUNCTURE_R + 16);

      // Blocked flash: a rose shockwave off the puncture
      const since = now - blockedAtRef.current;
      if (since < 900) {
        const f = since / 900;
        ctx.beginPath();
        ctx.arc(CX, CY, CLEAR + f * 16, 0, TWO_PI);
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.9 * (1 - f)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Continuous angle-sum readout
      if (pts.length >= 2) {
        const sum = angleSum(pts, !drawingRef.current);
        ctx.fillStyle = '#8888bb';
        ctx.font = '12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `angle sum = ${(sum / Math.PI).toFixed(2)}·π`,
          14,
          22
        );
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Clear the blocked-message timer on unmount
  useEffect(() => {
    return () => {
      if (blockedTimerRef.current !== null) {
        window.clearTimeout(blockedTimerRef.current);
      }
    };
  }, []);

  const toCanvas = (e: React.PointerEvent): Pt => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const p = toCanvas(e);
    if (modeRef.current === 'draw') {
      drawingRef.current = true;
      pointsRef.current = [pushOutOfPuncture(clampCanvas(p))];
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }
    let best: number | null = null;
    let bestD = HANDLE_HIT;
    pointsRef.current.forEach((q, i) => {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best !== null) {
      dragIdxRef.current = best;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (drawingRef.current) {
      const p = pushOutOfPuncture(clampCanvas(toCanvas(e)));
      const pts = pointsRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 3) {
        pts.push(p);
        setWinding(windingOf(pts));
      }
      return;
    }
    const i = dragIdxRef.current;
    if (i === null) return;
    const pts = pointsRef.current;
    const p = clampCanvas(toCanvas(e));
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const next = pts[(i + 1) % pts.length];
    const legal =
      Math.hypot(p.x - CX, p.y - CY) >= CLEAR &&
      segDist(prev, p, { x: CX, y: CY }) >= CLEAR &&
      segDist(p, next, { x: CX, y: CY }) >= CLEAR;
    if (legal) {
      pts[i] = p;
      setWinding(windingOf(pts));
    } else {
      flagBlocked();
    }
  };

  const onPointerUp = () => {
    if (drawingRef.current) {
      drawingRef.current = false;
      const stroke = pointsRef.current;
      let perimeter = 0;
      for (let i = 0; i < stroke.length; i++) {
        const a = stroke[i];
        const b = stroke[(i + 1) % stroke.length];
        perimeter += Math.hypot(b.x - a.x, b.y - a.y);
      }
      if (stroke.length >= 8 && perimeter >= 140) {
        pointsRef.current = resampleClosed(stroke, HANDLE_COUNT);
        setMode('edit');
        setWinding(windingOf(pointsRef.current));
      } else {
        pointsRef.current = [];
        setWinding(0);
      }
      return;
    }
    dragIdxRef.current = null;
  };

  const presets: { w: PresetW; label: string }[] = [
    { w: 0, label: 'winding 0' },
    { w: 1, label: 'winding 1' },
    { w: 2, label: 'winding 2' },
    { w: -1, label: 'winding −1' },
  ];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        {presets.map(({ w, label }) => (
          <ActionButton
            onClick={() => loadPreset(w)}
            size="default"
            key={label}
            className="font-mono"
          >
            {label}
          </ActionButton>
        ))}
        <span className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1 hidden sm:block" />
        <ActionButton primary size="default" onClick={startDrawMode}>
          {mode === 'draw' ? 'Drawing…' : 'Draw your own'}
        </ActionButton>
      </div>

      <div className="flex flex-wrap gap-4 items-stretch">
        <div className="flex-1 min-w-[220px] rounded-md border p-4 flex items-center gap-4 bg-primary/10 border-violet-200 dark:border-violet-900">
          <div className="font-mono text-sm text-muted-foreground">
            winding(&gamma;) =
          </div>
          <div className="text-4xl font-bold tabular-nums text-module">
            {winding}
          </div>
          <div className="text-xs text-muted-foreground">
            net signed turns around the puncture &mdash; total swept angle over 2&pi;
          </div>
        </div>
        {blocked && (
          <div className="flex-1 min-w-[240px] rounded-md border p-4 bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900">
            <div className="text-sm font-semibold text-rose-700 dark:text-rose-300">
              Not a homotopy
            </div>
            <p className="text-xs text-foreground/80 mt-1">
              That move would drag the loop across the puncture. Deformations
              must stay inside the punctured plane &mdash; which is exactly why
              the integer can never change.
            </p>
          </div>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className={`w-full max-w-[640px] mx-auto rounded-lg border border-border touch-none ${
          mode === 'draw' ? 'cursor-crosshair' : 'cursor-grab'
        }`}
      />

      <p className="text-xs text-muted-foreground">
        Load a preset or draw a closed loop freehand around (or away from) the
        puncture; the winding number is computed live as the total angle the
        curve sweeps around the hole, divided by 2&pi;. Then grab any handle and
        deform the loop as wildly as you like &mdash; the integer never moves,
        and any edit that would cross the puncture is refused. Two loops in the
        punctured plane are homotopic exactly when their winding numbers agree:
        the integer is a complete invariant.
      </p>
    </div>
  );
}
