'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const W = 560;
const H = 400;
const N = 120; // samples along each parametric path
const CARRY_MS = 2600;

type Preset = 'loop' | 'path';
type Pt = { x: number; y: number };

function quad(p0: Pt, c: Pt, p1: Pt, t: number): Pt {
  const s = 1 - t;
  return {
    x: s * s * p0.x + 2 * s * t * c.x + t * t * p1.x,
    y: s * s * p0.y + 2 * s * t * c.y + t * t * p1.y,
  };
}

function samplePath(p0: Pt, c: Pt, p1: Pt): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= N; i++) pts.push(quad(p0, c, p1, i / N));
  return pts;
}

/** Unit normal at sample i of a polyline. */
function normalAt(pts: Pt[], i: number): Pt {
  const a = pts[Math.max(0, i - 1)];
  const b = pts[Math.min(pts.length - 1, i + 1)];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: -dy / len, y: dx / len };
}

// Preset "loop": a loop q at a, a path p from a to x. Transporting q along p
// in the family x ↦ (x = x) drags the basepoint and trails the two strands
// of p behind it — the conjugate p⁻¹ · q · p.
const A: Pt = { x: 150, y: 258 };
const X: Pt = { x: 428, y: 148 };
const P_CTRL: Pt = { x: 300, y: 338 };
const LOOP_C: Pt = { x: 112, y: 190 };

// Preset "path": a path q from a to y. Transporting q along p : y = z in the
// family x ↦ (a = x) extends its free end — post-composition, q · p.
const A2: Pt = { x: 110, y: 150 };
const Y2: Pt = { x: 290, y: 250 };
const Z2: Pt = { x: 468, y: 140 };
const Q_CTRL: Pt = { x: 140, y: 290 };
const P2_CTRL: Pt = { x: 430, y: 310 };

const PRESETS: Record<
  Preset,
  { label: string; family: string; formula: string; blurb: string }
> = {
  loop: {
    label: 'A loop: q : a = a',
    family: 'x ↦ (x = x)',
    formula: 'p⁻¹ · q · p',
    blurb:
      'Drag the white basepoint along p (or press Carry). The loop cannot let go of a — it trails behind, connected by the two strands of p, and arrives at x as the conjugate.',
  },
  path: {
    label: 'A path: q : a = y',
    family: 'x ↦ (a = x)',
    formula: 'q · p',
    blurb:
      'Now q is a path from a with a free end at y. Drag the white endpoint along p (or press Carry): the fixed end stays at a, so transport simply appends p — post-composition.',
  },
};

/**
 * Change of basepoint as transport, on a 2D canvas. In the family of loop
 * types x ↦ (x = x), dragging the basepoint of a loop q along a path p trails
 * the loop behind on the two strands of p, arriving as p⁻¹ · q · p. In the
 * family x ↦ (a = x), dragging the free end of a path q along p appends it:
 * q · p. The expression readout updates live as you drag.
 */
export function BasepointDrag({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tRef = useRef(0);
  const presetRef = useRef<Preset>('loop');
  const draggingRef = useRef(false);
  const carryStartRef = useRef<{ time: number; from: number } | null>(null);

  const [preset, setPreset] = useState<Preset>('loop');
  const [t, setT] = useState(0); // displayed progress along p
  const [carrying, setCarrying] = useState(false);

  const pathP = useRef(samplePath(A, P_CTRL, X)).current;
  const pathQ2 = useRef(samplePath(A2, Q_CTRL, Y2)).current;
  const pathP2 = useRef(samplePath(Y2, P2_CTRL, Z2)).current;

  const selectPreset = useCallback((pr: Preset) => {
    presetRef.current = pr;
    tRef.current = 0;
    carryStartRef.current = null;
    setPreset(pr);
    setT(0);
    setCarrying(false);
  }, []);

  // Render + animation loop; palette re-read every frame keeps it dark-mode aware
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const strokePolyline = (pts: Pt[], from: number, to: number, offset = 0) => {
      if (to <= from) return;
      ctx.beginPath();
      for (let i = from; i <= to; i++) {
        const n = normalAt(pts, i);
        // Taper the offset at both ends so the strands meet their endpoints
        const edge = Math.min(1, (Math.min(i - from, to - i) / 6) * 1.0);
        const px = pts[i].x + n.x * offset * edge;
        const py = pts[i].y + n.y * offset * edge;
        if (i === from) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    const dot = (p: Pt, r: number, fill: string, stroke?: string) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    const draw = () => {
      // Advance an automatic carry, if one is running
      const carry = carryStartRef.current;
      if (carry) {
        const u = Math.min((performance.now() - carry.time) / CARRY_MS, 1);
        const eased = u * u * (3 - 2 * u);
        tRef.current = carry.from + (1 - carry.from) * eased;
        setT(tRef.current);
        if (u >= 1) {
          carryStartRef.current = null;
          setCarrying(false);
        }
      }

      const dark = document.documentElement.classList.contains('dark');
      const pal = dark
        ? {
            bg: '#0a0a1a',
            blob: '#10102a',
            blobEdge: '#2b2b4d',
            guide: '#3f3f60',
            strand: '#a78bfa',
            q: '#22d3ee',
            label: '#8b8bb5',
            point: '#c4b5fd',
            handle: '#ffffff',
          }
        : {
            bg: '#faf9ff',
            blob: '#f1eeff',
            blobEdge: '#ddd6fe',
            guide: '#c4c0d8',
            strand: '#7c3aed',
            q: '#0891b2',
            label: '#6b6b8f',
            point: '#7c3aed',
            handle: '#312e81',
          };

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      // The ambient blob (the space our points live in)
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, 252, 176, 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.blob;
      ctx.fill();
      ctx.strokeStyle = pal.blobEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '13px monospace';
      const tv = tRef.current;
      const iCur = Math.round(tv * N);

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      if (presetRef.current === 'loop') {
        // Guide: the path p, faint and dashed
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = pal.guide;
        ctx.lineWidth = 1.5;
        strokePolyline(pathP, 0, N);
        ctx.setLineDash([]);

        const base = pathP[iCur];
        const loopR = Math.hypot(A.x - LOOP_C.x, A.y - LOOP_C.y);
        const ang0 = Math.atan2(A.y - LOOP_C.y, A.x - LOOP_C.x);

        // The loop q, still anchored at a
        ctx.beginPath();
        ctx.arc(LOOP_C.x, LOOP_C.y, loopR, ang0, ang0 + Math.PI * 2);
        ctx.strokeStyle = pal.q;
        ctx.lineWidth = 3;
        ctx.stroke();

        // The two trailing strands of p between the basepoint and a
        if (iCur > 0) {
          ctx.strokeStyle = pal.strand;
          ctx.lineWidth = 3;
          strokePolyline(pathP, 0, iCur, 6);
          strokePolyline(pathP, 0, iCur, -6);
        }

        // Labels
        ctx.fillStyle = pal.q;
        ctx.fillText('q', LOOP_C.x - loopR - 18, LOOP_C.y + 4);
        if (iCur > N * 0.18) {
          const mid = pathP[Math.round(iCur / 2)];
          const n = normalAt(pathP, Math.round(iCur / 2));
          ctx.fillStyle = pal.strand;
          ctx.fillText('p⁻¹', mid.x + n.x * 22, mid.y + n.y * 22);
          ctx.fillText('p', mid.x - n.x * 22, mid.y - n.y * 22);
        }
        ctx.fillStyle = pal.label;
        ctx.fillText('a', A.x - 16, A.y + 16);
        ctx.fillText('x', X.x + 10, X.y - 8);

        // Points: a, x, and the dragged basepoint
        dot(A, 4.5, pal.point);
        dot(X, 4.5, pal.point);
        dot(base, 7.5, pal.handle, pal.strand);
      } else {
        // Guide: the path p from y onward
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = pal.guide;
        ctx.lineWidth = 1.5;
        strokePolyline(pathP2, 0, N);
        ctx.setLineDash([]);

        // q, always fully present, fixed end at a
        ctx.strokeStyle = pal.q;
        ctx.lineWidth = 3;
        strokePolyline(pathQ2, 0, N);

        // The appended stretch of p traveled so far
        if (iCur > 0) {
          ctx.strokeStyle = pal.strand;
          ctx.lineWidth = 3;
          strokePolyline(pathP2, 0, iCur);
        }

        const end = pathP2[iCur];
        const qMid = pathQ2[Math.round(N * 0.5)];
        ctx.fillStyle = pal.q;
        ctx.fillText('q', qMid.x - 22, qMid.y + 14);
        if (iCur > N * 0.18) {
          const mid = pathP2[Math.round(iCur / 2)];
          ctx.fillStyle = pal.strand;
          ctx.fillText('p', mid.x + 8, mid.y + 18);
        }
        ctx.fillStyle = pal.label;
        ctx.fillText('a', A2.x - 18, A2.y + 4);
        ctx.fillText('y', Y2.x - 4, Y2.y + 22);
        ctx.fillText('z', Z2.x + 10, Z2.y - 6);

        dot(A2, 4.5, pal.point);
        dot(Y2, 3.5, pal.point);
        dot(Z2, 4.5, pal.point);
        dot(end, 7.5, pal.handle, pal.strand);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [pathP, pathP2, pathQ2]);

  // Dragging the handle along the active path
  const canvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const activePath = () => (presetRef.current === 'loop' ? pathP : pathP2);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = canvasPoint(e);
    const handle = activePath()[Math.round(tRef.current * N)];
    if (Math.hypot(p.x - handle.x, p.y - handle.y) < 26) {
      draggingRef.current = true;
      carryStartRef.current = null;
      setCarrying(false);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const p = canvasPoint(e);
    const pts = activePath();
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i <= N; i++) {
      const d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    tRef.current = best / N;
    setT(tRef.current);
  };
  const onPointerUp = () => {
    draggingRef.current = false;
  };

  const carry = () => {
    if (tRef.current >= 1) tRef.current = 0;
    carryStartRef.current = { time: performance.now(), from: tRef.current };
    setCarrying(true);
  };
  const reset = () => {
    tRef.current = 0;
    carryStartRef.current = null;
    setT(0);
    setCarrying(false);
  };

  const info = PRESETS[preset];
  const pct = Math.round(t * 100);
  const expression =
    t === 0 ? 'q' : preset === 'loop' ? (t >= 1 ? 'p⁻¹ · q · p' : 'p⁻¹ · q · p  (in progress)') : t >= 1 ? 'q · p' : 'q · p  (in progress)';
  const status =
    t === 0
      ? `Nothing transported yet: the ${preset === 'loop' ? 'loop is still based at a' : 'path still ends at y'}.`
      : t >= 1
        ? preset === 'loop'
          ? 'Arrived at x. The loop still has to reach back to a along p, go around q, and return — that is exactly conjugation.'
          : 'Arrived at z. The fixed end never moved, so transport just tacked p onto the free end.'
        : `${pct}% of the way along p.`;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        {(Object.keys(PRESETS) as Preset[]).map((pr) => (
          <ToggleButton
            pressed={preset === pr}
            onPressedChange={() => selectPreset(pr)}
            size="default"
            key={pr}
          >
            {PRESETS[pr].label}
          </ToggleButton>
        ))}
        <div className="ml-auto flex gap-2">
          <ActionButton primary size="default" onClick={carry} disabled={carrying}>
            {carrying ? 'Carrying…' : 'Carry along p'}
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="w-full max-w-[560px] mx-auto rounded-lg border border-border cursor-grab active:cursor-grabbing touch-none"
      />

      <div className="rounded-md px-4 py-3 border bg-primary/10 border-violet-200 dark:border-violet-900">
        <div className="font-mono text-sm text-module">
          transport<sup>{info.family}</sup>(p, q) = {expression}
        </div>
        <p aria-live="polite" className="text-sm text-foreground/80 mt-1">
          {status}
        </p>
      </div>

      <p className="text-xs text-muted-foreground">{info.blurb}</p>
    </div>
  );
}
