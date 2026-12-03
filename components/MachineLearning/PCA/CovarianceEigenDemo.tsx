'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  covariance2,
  eig2Symmetric,
  mean2,
  type Vec2,
} from '@/lib/machine-learning/pca';
import { ActionButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;
const POINT_RADIUS = 7;
const HIT_RADIUS = 14;

// World bounds [xMin, xMax, yMin, yMax]
const BOUNDS: [number, number, number, number] = [-10, 10, -7.5, 7.5];

const PRESETS: Record<string, Vec2[]> = {
  cigar: gen('cigar'),
  ring: gen('ring'),
  cross: gen('cross'),
  blob: gen('blob'),
};

function gen(kind: string): Vec2[] {
  const out: Vec2[] = [];
  const N = 24;
  // Deterministic-ish pseudo-random — we just want a starting layout the user can drag.
  let seed = kind.charCodeAt(0) * 7919;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const g = () => {
    const u = Math.max(1e-9, rng());
    const v = Math.max(1e-9, rng());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  if (kind === 'cigar') {
    const c = Math.cos(0.5);
    const s = Math.sin(0.5);
    for (let i = 0; i < N; i++) {
      const x = 4.5 * g();
      const y = 0.7 * g();
      out.push([c * x - s * y, s * x + c * y]);
    }
  } else if (kind === 'ring') {
    for (let i = 0; i < N; i++) {
      const t = (i / N) * 2 * Math.PI + 0.2 * g();
      const r = 4 + 0.4 * g();
      out.push([r * Math.cos(t), r * Math.sin(t)]);
    }
  } else if (kind === 'cross') {
    for (let i = 0; i < N / 2; i++) out.push([4.5 * g(), 0.5 * g()]);
    for (let i = 0; i < N / 2; i++) out.push([0.5 * g(), 3.5 * g()]);
  } else {
    for (let i = 0; i < N; i++) out.push([3 * g(), 2.5 * g()]);
  }
  return out;
}

function worldToScreen(p: Vec2): [number, number] {
  const [xMin, xMax, yMin, yMax] = BOUNDS;
  const sx = ((p[0] - xMin) / (xMax - xMin)) * CANVAS_W;
  const sy = ((yMax - p[1]) / (yMax - yMin)) * CANVAS_H;
  return [sx, sy];
}

function screenToWorld(sx: number, sy: number): Vec2 {
  const [xMin, xMax, yMin, yMax] = BOUNDS;
  const x = xMin + (sx / CANVAS_W) * (xMax - xMin);
  const y = yMax - (sy / CANVAS_H) * (yMax - yMin);
  return [x, y];
}

export function CovarianceEigenDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<Vec2[]>(PRESETS.cigar);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const cov = useMemo(() => covariance2(points), [points]);
  const { values, vectors } = useMemo(() => eig2Symmetric(cov), [cov]);
  const center = useMemo(() => mean2(points), [points]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid lines
    ctx.strokeStyle = 'rgba(56,189,248,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -10; x <= 10; x += 1) {
      const [sx] = worldToScreen([x, 0]);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, CANVAS_H);
    }
    for (let y = -7; y <= 7; y += 1) {
      const [, sy] = worldToScreen([0, y]);
      ctx.moveTo(0, sy);
      ctx.lineTo(CANVAS_W, sy);
    }
    ctx.stroke();

    // Axes (origin)
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1;
    const [ox, oy] = worldToScreen([0, 0]);
    ctx.beginPath();
    ctx.moveTo(0, oy);
    ctx.lineTo(CANVAS_W, oy);
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, CANVAS_H);
    ctx.stroke();

    // Centroid marker
    const [cx, cy] = worldToScreen(center);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Principal axes — drawn in world space, length ∝ √variance (i.e. std-dev)
    // so each arrow extends one sigma along that PC.
    const colors = ['#2dd4bf', '#a78bfa']; // teal for PC1, violet for PC2
    for (let k = 0; k < 2; k++) {
      const sigma = Math.sqrt(Math.max(0, values[k]));
      const v = vectors[k];
      // Arrow goes ±2σ for visibility
      const scale = 2 * sigma;
      const tipW: Vec2 = [center[0] + v[0] * scale, center[1] + v[1] * scale];
      const tailW: Vec2 = [center[0] - v[0] * scale, center[1] - v[1] * scale];
      const [tipSx, tipSy] = worldToScreen(tipW);
      const [tailSx, tailSy] = worldToScreen(tailW);

      ctx.strokeStyle = colors[k];
      ctx.lineWidth = k === 0 ? 3 : 2.4;
      ctx.beginPath();
      ctx.moveTo(tailSx, tailSy);
      ctx.lineTo(tipSx, tipSy);
      ctx.stroke();

      // Arrowhead at the positive end
      const ang = Math.atan2(tipSy - tailSy, tipSx - tailSx);
      const head = 8;
      ctx.fillStyle = colors[k];
      ctx.beginPath();
      ctx.moveTo(tipSx, tipSy);
      ctx.lineTo(
        tipSx - head * Math.cos(ang - 0.45),
        tipSy - head * Math.sin(ang - 0.45)
      );
      ctx.lineTo(
        tipSx - head * Math.cos(ang + 0.45),
        tipSy - head * Math.sin(ang + 0.45)
      );
      ctx.closePath();
      ctx.fill();

      // Label
      ctx.fillStyle = colors[k];
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`PC${k + 1} (σ=${sigma.toFixed(2)})`, tipSx + 6, tipSy - 6);
    }

    // Data points
    for (let i = 0; i < points.length; i++) {
      const [sx, sy] = worldToScreen(points[i]);
      ctx.fillStyle = i === dragIdx ? '#fde68a' : '#5eead4';
      ctx.strokeStyle = 'rgba(15,23,42,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, POINT_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Hint label
    ctx.fillStyle = 'rgba(226,232,240,0.55)';
    ctx.font = '11px ui-sans-serif, system-ui';
    ctx.fillText('drag any point to reshape the cloud', 12, CANVAS_H - 10);
  }, [points, center, vectors, values, dragIdx]);

  useEffect(() => {
    draw();
  }, [draw]);

  function findHit(sx: number, sy: number): number | null {
    for (let i = 0; i < points.length; i++) {
      const [px, py] = worldToScreen(points[i]);
      if (Math.hypot(sx - px, sy - py) <= HIT_RADIUS) return i;
    }
    return null;
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const hit = findHit(sx, sy);
    if (hit !== null) setDragIdx(hit);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragIdx === null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const w = screenToWorld(sx, sy);
    setPoints((prev) => {
      const next = prev.slice();
      next[dragIdx] = w;
      return next;
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragIdx(null);
  };

  const totalVar = values[0] + values[1];
  const ratios: [number, number] = totalVar > 1e-9
    ? [values[0] / totalVar, values[1] / totalVar]
    : [0, 0];
  const angle = (Math.atan2(vectors[0][1], vectors[0][0]) * 180) / Math.PI;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => (
          <ActionButton onClick={() => setPoints(PRESETS[k])} key={k}>
            {k}
          </ActionButton>
        ))}
        <ActionButton
          primary
          tone="teal"
          onClick={() => setPoints(gen('blob'))}
          className="ml-auto"
        >
          Random reshuffle
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-grab touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400 mb-1.5">covariance Σ = (1/n) Xᵀ X</div>
          <div className="font-mono text-gray-200 grid grid-cols-2 gap-x-4">
            <span>{cov[0][0].toFixed(2)}</span>
            <span>{cov[0][1].toFixed(2)}</span>
            <span>{cov[1][0].toFixed(2)}</span>
            <span>{cov[1][1].toFixed(2)}</span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md p-3">
          <div className="text-gray-400 mb-1.5">eigenvalues (variance per PC)</div>
          <div className="font-mono text-gray-200 space-y-0.5">
            <div>
              <span className="text-teal-400">λ₁ = {values[0].toFixed(3)}</span>
              <span className="text-gray-500"> ({(ratios[0] * 100).toFixed(1)}% of variance)</span>
            </div>
            <div>
              <span className="text-violet-400">λ₂ = {values[1].toFixed(3)}</span>
              <span className="text-gray-500"> ({(ratios[1] * 100).toFixed(1)}% of variance)</span>
            </div>
            <div className="text-gray-400 pt-1">
              PC1 angle: <span className="text-gray-200">{angle.toFixed(1)}°</span>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The teal arrow is the first principal component — the direction of maximum variance.
        It is the unit eigenvector of Σ with the larger eigenvalue. The violet arrow is PC2,
        always orthogonal because Σ is symmetric. Arrow length is ±2σ along that axis. Drag a
        point to deform the cloud and watch how Σ, its eigenvalues, and the principal axes update
        in real time.
      </p>
    </div>
  );
}
