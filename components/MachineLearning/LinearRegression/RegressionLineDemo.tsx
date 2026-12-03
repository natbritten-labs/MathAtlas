'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ols2D } from '@/lib/machine-learning/regression';
import { ActionButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;

// World-space bounds for the scatter plot
const X_MIN = -5;
const X_MAX = 5;
const Y_MIN = -4;
const Y_MAX = 6;

interface Point {
  x: number;
  y: number;
}

const INITIAL_POINTS: Point[] = [
  { x: -4.0, y: -2.5 },
  { x: -3.0, y: -1.0 },
  { x: -2.0, y: -0.6 },
  { x: -1.0, y: 0.4 },
  { x: 0.0, y: 1.2 },
  { x: 1.0, y: 2.0 },
  { x: 2.0, y: 2.4 },
  { x: 3.0, y: 3.6 },
  { x: 4.0, y: 4.8 },
];

function worldToScreen(x: number, y: number): [number, number] {
  const sx = ((x - X_MIN) / (X_MAX - X_MIN)) * CANVAS_W;
  const sy = ((Y_MAX - y) / (Y_MAX - Y_MIN)) * CANVAS_H;
  return [sx, sy];
}

function screenToWorld(sx: number, sy: number): [number, number] {
  const x = X_MIN + (sx / CANVAS_W) * (X_MAX - X_MIN);
  const y = Y_MAX - (sy / CANVAS_H) * (Y_MAX - Y_MIN);
  return [x, y];
}

export function RegressionLineDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<Point[]>(INITIAL_POINTS);
  const [showResiduals, setShowResiduals] = useState(true);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

  const fit = useMemo(() => ols2D(points), [points]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = Math.ceil(X_MIN); gx <= Math.floor(X_MAX); gx++) {
      const [sx] = worldToScreen(gx, 0);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, CANVAS_H);
    }
    for (let gy = Math.ceil(Y_MIN); gy <= Math.floor(Y_MAX); gy++) {
      const [, sy] = worldToScreen(0, gy);
      ctx.moveTo(0, sy);
      ctx.lineTo(CANVAS_W, sy);
    }
    ctx.stroke();

    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const [, sy0] = worldToScreen(0, 0);
    const [sx0] = worldToScreen(0, 0);
    ctx.moveTo(0, sy0);
    ctx.lineTo(CANVAS_W, sy0);
    ctx.moveTo(sx0, 0);
    ctx.lineTo(sx0, CANVAS_H);
    ctx.stroke();

    // Residual segments
    if (showResiduals) {
      ctx.strokeStyle = 'rgba(244,114,182,0.7)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const yhat = fit.yhat[i];
        const [sx, syPoint] = worldToScreen(p.x, p.y);
        const [, syLine] = worldToScreen(p.x, yhat);
        ctx.moveTo(sx, syPoint);
        ctx.lineTo(sx, syLine);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Regression line
    const xLeft = X_MIN;
    const xRight = X_MAX;
    const yLeft = fit.intercept + fit.slope * xLeft;
    const yRight = fit.intercept + fit.slope * xRight;
    const [sxL, syL] = worldToScreen(xLeft, yLeft);
    const [sxR, syR] = worldToScreen(xRight, yRight);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sxL, syL);
    ctx.lineTo(sxR, syR);
    ctx.stroke();

    // Data points
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const [sx, sy] = worldToScreen(p.x, p.y);
      const isDragging = i === draggingIndex;
      ctx.fillStyle = isDragging ? '#fbbf24' : '#60a5fa';
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, isDragging ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Equation overlay
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(8, 8, 230, 60);
    ctx.fillStyle = '#fff';
    ctx.font = '13px ui-monospace, monospace';
    const slopeStr = fit.slope >= 0 ? `+ ${fit.slope.toFixed(3)}` : `- ${Math.abs(fit.slope).toFixed(3)}`;
    ctx.fillText(`y = ${fit.intercept.toFixed(3)} ${slopeStr} x`, 16, 28);
    ctx.fillText(`SSE = ${fit.sse.toFixed(3)}`, 16, 50);
  }, [points, fit, showResiduals, draggingIndex]);

  useEffect(() => {
    draw();
  }, [draw]);

  const findHitPoint = (sx: number, sy: number): number | null => {
    for (let i = 0; i < points.length; i++) {
      const [px, py] = worldToScreen(points[i].x, points[i].y);
      const dx = sx - px;
      const dy = sy - py;
      if (dx * dx + dy * dy < 14 * 14) return i;
    }
    return null;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const hit = findHitPoint(sx, sy);
    if (hit !== null) {
      canvas.setPointerCapture(e.pointerId);
      setDraggingIndex(hit);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingIndex === null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const [wx, wy] = screenToWorld(sx, sy);
    setPoints((prev) =>
      prev.map((p, i) =>
        i === draggingIndex
          ? {
              x: Math.max(X_MIN + 0.1, Math.min(X_MAX - 0.1, wx)),
              y: Math.max(Y_MIN + 0.1, Math.min(Y_MAX - 0.1, wy)),
            }
          : p
      )
    );
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDraggingIndex(null);
  };

  const reset = () => setPoints(INITIAL_POINTS);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Drag any blue point. The green line is the OLS fit; pink dashes are
        residuals (vertical distance from each point to the line). The line
        minimizes the sum of squared residuals.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-grab active:cursor-grabbing touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <ActionButton onClick={reset} size="default">
          Reset points
        </ActionButton>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <input
            type="checkbox"
            checked={showResiduals}
            onChange={(e) => setShowResiduals(e.target.checked)}
            className="accent-primary"
          />
          Show residuals
        </label>
        <span className="ml-auto text-xs text-gray-400 font-mono">
          n = {points.length}
        </span>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The OLS solution comes from the normal equations Xᵀ X β = Xᵀ y. Drag a
        point far from the trend and watch the line tilt — outliers swing the
        slope hard because the loss is quadratic in the residuals.
      </p>
    </div>
  );
}
