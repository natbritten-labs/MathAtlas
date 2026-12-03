'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

const W = 640;
const H = 440;
const BLOB = { cx: 310, cy: 220, rx: 280, ry: 190 };
const HOLE = { x: 305, y: 205, r: 34 };
const HOLE_CLEAR = HOLE.r + 12;

type Pt = { x: number; y: number };
type PointId = 'a' | 'b' | 'c';
type PathId = 'p' | 'q' | 'r';

interface BasicPath {
  id: PathId;
  from: PointId;
  to: PointId;
  bend: number; // signed: which side of the chord the path bulges toward
}

const BASIC_PATHS: BasicPath[] = [
  { id: 'p', from: 'a', to: 'b', bend: 0.5 },
  { id: 'q', from: 'a', to: 'b', bend: -0.5 },
  { id: 'r', from: 'b', to: 'c', bend: 0.45 },
];

interface Step {
  id: PathId;
  inv: boolean;
}

/** Either a composite of basic paths, or a constant path at a point. */
type Expr = { kind: 'steps'; steps: Step[] } | { kind: 'refl'; at: PointId };

const SUP_INV = '⁻¹'; // ⁻¹

function stepEndpoints(step: Step): { from: PointId; to: PointId } {
  const base = BASIC_PATHS.find((b) => b.id === step.id)!;
  return step.inv ? { from: base.to, to: base.from } : { from: base.from, to: base.to };
}

function exprEndpoints(expr: Expr): { from: PointId; to: PointId } {
  if (expr.kind === 'refl') return { from: expr.at, to: expr.at };
  const from = stepEndpoints(expr.steps[0]).from;
  const to = stepEndpoints(expr.steps[expr.steps.length - 1]).to;
  return { from, to };
}

function exprLabel(expr: Expr | null): string {
  if (!expr) return 'click a path chip to select it';
  if (expr.kind === 'refl') return `refl_${expr.at} : ${expr.at} ⇝ ${expr.at}`;
  const body = expr.steps.map((s) => s.id + (s.inv ? SUP_INV : '')).join(' · ');
  const { from, to } = exprEndpoints(expr);
  return `${body} : ${from} ⇝ ${to}`;
}

function quadPoint(p0: Pt, c: Pt, p1: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
  };
}

/**
 * Control point for a basic path. When the hole is punched, the bend is
 * increased on its own side until the curve clears the hole — the path is
 * forced to go around, and p and q go around opposite sides.
 */
function controlFor(p0: Pt, p1: Pt, bend: number, holeOn: boolean): Pt {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mid = { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 };
  let b = bend;
  const ctrl = (bb: number): Pt => ({ x: mid.x + nx * bb * len, y: mid.y + ny * bb * len });
  if (!holeOn) return ctrl(b);
  const sign = b >= 0 ? 1 : -1;
  for (let tries = 0; tries < 30; tries++) {
    const c = ctrl(b);
    let minDist = Infinity;
    for (let i = 0; i <= 28; i++) {
      const pt = quadPoint(p0, c, p1, i / 28);
      minDist = Math.min(minDist, Math.hypot(pt.x - HOLE.x, pt.y - HOLE.y));
    }
    if (minDist > HOLE_CLEAR) break;
    b += sign * 0.07;
  }
  return ctrl(b);
}

function clampToBlob(p: Pt): Pt {
  const u = (p.x - BLOB.cx) / BLOB.rx;
  const v = (p.y - BLOB.cy) / BLOB.ry;
  const m = Math.hypot(u, v);
  let x = p.x;
  let y = p.y;
  if (m > 0.86) {
    const s = 0.86 / m;
    x = BLOB.cx + u * s * BLOB.rx;
    y = BLOB.cy + v * s * BLOB.ry;
  }
  return { x, y };
}

function pushOutOfHole(p: Pt): Pt {
  const dx = p.x - HOLE.x;
  const dy = p.y - HOLE.y;
  const d = Math.hypot(dx, dy);
  if (d >= HOLE_CLEAR + 6) return p;
  const s = (HOLE_CLEAR + 6) / (d || 1e-6);
  return { x: HOLE.x + dx * s, y: HOLE.y + dy * s };
}

/**
 * A blob-shaped space with three draggable points. Paths are proofs of
 * equality: click chips to select and concatenate them, reverse the whole
 * expression, or drop to the constant path refl. A bead walks the current
 * proof. Punching a hole forces p and q around opposite sides — two
 * genuinely different proofs that a equals b.
 */
export function PathPlayground({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<Record<PointId, Pt>>({
    a: { x: 130, y: 260 },
    b: { x: 490, y: 160 },
    c: { x: 360, y: 355 },
  });
  const dragRef = useRef<PointId | null>(null);
  const exprRef = useRef<Expr | null>(null);
  const holeRef = useRef(false);
  const beadRef = useRef(0);

  const [expr, setExprState] = useState<Expr | null>(null);
  const [holeOn, setHoleState] = useState(false);

  const setExpr = useCallback((e: Expr | null) => {
    exprRef.current = e;
    beadRef.current = 0;
    setExprState(e);
  }, []);

  const setHole = useCallback((on: boolean) => {
    holeRef.current = on;
    setHoleState(on);
    if (on) {
      const pts = pointsRef.current;
      (['a', 'b', 'c'] as PointId[]).forEach((id) => {
        pts[id] = pushOutOfHole(pts[id]);
      });
    }
  }, []);

  /** Click a chip: start, concatenate (auto-inverting if needed), or restart. */
  const clickChip = (id: PathId) => {
    const base = BASIC_PATHS.find((b) => b.id === id)!;
    const cur = exprRef.current;
    if (cur && cur.kind === 'steps') {
      const end = exprEndpoints(cur).to;
      if (base.from === end) {
        setExpr({ kind: 'steps', steps: [...cur.steps, { id, inv: false }] });
        return;
      }
      if (base.to === end) {
        setExpr({ kind: 'steps', steps: [...cur.steps, { id, inv: true }] });
        return;
      }
    }
    setExpr({ kind: 'steps', steps: [{ id, inv: false }] });
  };

  const reverse = () => {
    const cur = exprRef.current;
    if (!cur || cur.kind === 'refl') return;
    setExpr({
      kind: 'steps',
      steps: [...cur.steps].reverse().map((s) => ({ id: s.id, inv: !s.inv })),
    });
  };

  const refl = () => {
    const cur = exprRef.current;
    const at = cur ? exprEndpoints(cur).from : 'a';
    setExpr({ kind: 'refl', at });
  };

  // Render + bead animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();

    const geom = () =>
      BASIC_PATHS.map((bp) => {
        const p0 = pointsRef.current[bp.from];
        const p1 = pointsRef.current[bp.to];
        return { bp, p0, p1, c: controlFor(p0, p1, bp.bend, holeRef.current) };
      });

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = geom();
      const cur = exprRef.current;

      // Background + blob
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const th = (i / 96) * Math.PI * 2;
        const wob = 1 + 0.07 * Math.sin(3 * th) + 0.045 * Math.cos(5 * th + 1.2);
        const x = BLOB.cx + BLOB.rx * wob * Math.cos(th);
        const y = BLOB.cy + BLOB.ry * wob * Math.sin(th);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#151538';
      ctx.fill();
      ctx.strokeStyle = '#2d2d5e';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Hole
      if (holeRef.current) {
        ctx.beginPath();
        ctx.arc(HOLE.x, HOLE.y, HOLE.r, 0, Math.PI * 2);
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
        ctx.fillText('hole', HOLE.x, HOLE.y + 4);
      }

      // Which basic paths are in the current expression?
      const active = new Set<PathId>();
      if (cur && cur.kind === 'steps') cur.steps.forEach((s) => active.add(s.id));

      // Basic paths
      for (const { bp, p0, p1, c } of g) {
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(c.x, c.y, p1.x, p1.y);
        if (active.has(bp.id)) {
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 8;
        } else {
          ctx.strokeStyle = '#4c4c85';
          ctx.lineWidth = 1.5;
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Direction arrow + label at midpoint
        const m = quadPoint(p0, c, p1, 0.5);
        const m2 = quadPoint(p0, c, p1, 0.54);
        const ang = Math.atan2(m2.y - m.y, m2.x - m.x);
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4.5);
        ctx.lineTo(-4, 4.5);
        ctx.closePath();
        ctx.fillStyle = active.has(bp.id) ? '#c4b5fd' : '#5c5c95';
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = active.has(bp.id) ? '#e9d5ff' : '#8888bb';
        ctx.font = 'italic 14px monospace';
        ctx.textAlign = 'center';
        const off = bp.bend >= 0 ? 16 : -12;
        fillMathText(ctx, bp.id, m.x, m.y - off);
      }

      // Points
      (['a', 'b', 'c'] as PointId[]).forEach((id) => {
        const pt = pointsRef.current[id];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#c4b5fd';
        ctx.fill();
        ctx.strokeStyle = '#0a0a1a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#f5f3ff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        fillMathText(ctx, id, pt.x, pt.y - 13);
      });

      // Bead
      if (cur) {
        if (cur.kind === 'refl') {
          const pt = pointsRef.current[cur.at];
          beadRef.current += dt;
          const pulse = 4.5 + 1.8 * Math.sin(beadRef.current * 5);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pulse, 0, Math.PI * 2);
          ctx.fillStyle = '#f0abfc';
          ctx.shadowColor = '#e879f9';
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
        } else {
          const n = cur.steps.length;
          beadRef.current = (beadRef.current + dt * 0.55) % 1;
          const T = beadRef.current * n;
          const i = Math.min(n - 1, Math.floor(T));
          const local = T - i;
          const step = cur.steps[i];
          const seg = g.find((s) => s.bp.id === step.id)!;
          const t = step.inv ? 1 - local : local;
          const pt = quadPoint(seg.p0, seg.c, seg.p1, t);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#f0abfc';
          ctx.shadowColor = '#e879f9';
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Dragging
  const toCanvas = (e: React.PointerEvent): Pt => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const p = toCanvas(e);
    let best: PointId | null = null;
    let bestD = 20;
    (['a', 'b', 'c'] as PointId[]).forEach((id) => {
      const q = pointsRef.current[id];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    });
    if (best) {
      dragRef.current = best;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const id = dragRef.current;
    if (!id) return;
    let p = clampToBlob(toCanvas(e));
    if (holeRef.current) p = pushOutOfHole(p);
    pointsRef.current[id] = p;
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2 items-center">
        {BASIC_PATHS.map((bp) => (
          <ActionButton
            onClick={() => clickChip(bp.id)}
            size="default"
            key={bp.id}
            className="font-mono"
          >
            <MathText>{bp.id}</MathText> : <MathText>{bp.from}</MathText> {'⇝'} <MathText>{bp.to}</MathText>
          </ActionButton>
        ))}
        <span className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1 hidden sm:block" />
        <ActionButton primary size="default" onClick={reverse}>
          Reverse
        </ActionButton>
        <ActionButton primary size="default" onClick={refl} className="font-mono">
          refl
        </ActionButton>
        <ActionButton onClick={() => setExpr(null)} size="default">
          Clear
        </ActionButton>
        <label className="flex items-center gap-2 text-sm text-muted-foreground ml-auto">
          <input
            type="checkbox"
            checked={holeOn}
            onChange={(e) => setHole(e.target.checked)}
            className="accent-primary"
          />
          Punch a hole
        </label>
      </div>

      <div className="font-mono text-sm text-module">
        <MathText>{exprLabel(expr)}</MathText>
      </div>

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="w-full max-w-[640px] mx-auto rounded-lg border border-border touch-none cursor-grab"
      />

      <p className="text-xs text-muted-foreground">
        Drag the points a, b, c anywhere in the space. Clicking a path chip selects it;
        clicking another chip that shares an endpoint concatenates it onto the end (reversed
        automatically if it points the wrong way), so two clicks build composites like
        p&nbsp;&middot;&nbsp;q<MathText>{SUP_INV}</MathText>. Reverse flips the whole expression, refl drops to the
        constant path at the start point, and the bead walks the current proof. With the hole
        punched, p and q are forced around opposite sides — two visibly different proofs that
        a equals b.
      </p>
    </div>
  );
}
