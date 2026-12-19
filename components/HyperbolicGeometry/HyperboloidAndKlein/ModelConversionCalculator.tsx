'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskToUpperHalfPlane,
  poincareDiskToKlein,
  poincareDiskToHyperboloid,
  diskToCanvas,
  canvasToDisk,
  drawDiskBoundary,
} from '@/lib/hyperbolic-geometry';
import type {
  PoincareDiskPoint,
} from '@/lib/hyperbolic-geometry';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

const QUAD_SIZE = 240;
const CANVAS_W = QUAD_SIZE * 2 + 60;
const CANVAS_H = QUAD_SIZE * 2 + 60;
const QUAD_RADIUS = (QUAD_SIZE - 30) / 2;

// Quadrant centers
const Q_POINCARE = { cx: QUAD_SIZE / 2 + 15, cy: QUAD_SIZE / 2 + 15 };
const Q_KLEIN = { cx: QUAD_SIZE + 45 + QUAD_SIZE / 2, cy: QUAD_SIZE / 2 + 15 };
const Q_UHP = { cx: QUAD_SIZE / 2 + 15, cy: QUAD_SIZE + 45 + QUAD_SIZE / 2 };
const Q_HYPERBOLOID = { cx: QUAD_SIZE + 45 + QUAD_SIZE / 2, cy: QUAD_SIZE + 45 + QUAD_SIZE / 2 };

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ModelConversionCalculator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [poincarePoint, setPoincarePoint] = useState<PoincareDiskPoint>({ x: 0.3, y: 0.25 });
  const [isDragging, setIsDragging] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // Derived coordinates
  const uhpPoint = poincareDiskToUpperHalfPlane(poincarePoint);
  const kleinPoint = poincareDiskToKlein(poincarePoint);
  const hyperboloidPoint = poincareDiskToHyperboloid(poincarePoint);

  // Dark mode detection
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    const handler = () => {
      setIsDark(mql.matches || document.documentElement.classList.contains('dark'));
    };
    mql.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = isDark ? '#111827' : '#fafafa';
    const quadBg = isDark ? '#1e1b4b' : '#eef2ff';
    const uhpBg = isDark ? '#1a1a2e' : '#f0f4ff';
    const borderColor = isDark ? '#6366f1' : '#4f46e5';
    const textColor = isDark ? '#e2e8f0' : '#374151';
    const subtextColor = isDark ? '#9ca3af' : '#6b7280';
    const pointColor = '#f59e0b';
    const gridColor = isDark ? 'rgba(99,102,241,0.15)' : 'rgba(79,70,229,0.1)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // --- Poincare Disk (top-left) ---
    drawQuadLabel(ctx, Q_POINCARE.cx, 8, 'Poincare Disk', textColor);
    ctx.save();
    ctx.beginPath();
    ctx.arc(Q_POINCARE.cx, Q_POINCARE.cy, QUAD_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = quadBg;
    ctx.fill();
    ctx.restore();
    drawDiskBoundary(ctx, Q_POINCARE.cx, Q_POINCARE.cy, QUAD_RADIUS, borderColor);
    drawGrid(ctx, Q_POINCARE.cx, Q_POINCARE.cy, QUAD_RADIUS, gridColor, 'disk');
    // Draw point
    const ppCanvas = diskToCanvas(poincarePoint, Q_POINCARE.cx, Q_POINCARE.cy, QUAD_RADIUS);
    drawPoint(ctx, ppCanvas.x, ppCanvas.y, pointColor);
    drawCoordLabel(ctx, Q_POINCARE.cx, Q_POINCARE.cy + QUAD_RADIUS + 14,
      `(${poincarePoint.x.toFixed(3)}, ${poincarePoint.y.toFixed(3)})`, subtextColor);

    // --- Klein Disk (top-right) ---
    drawQuadLabel(ctx, Q_KLEIN.cx, 8, 'Klein Disk', textColor);
    ctx.save();
    ctx.beginPath();
    ctx.arc(Q_KLEIN.cx, Q_KLEIN.cy, QUAD_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = quadBg;
    ctx.fill();
    ctx.restore();
    drawDiskBoundary(ctx, Q_KLEIN.cx, Q_KLEIN.cy, QUAD_RADIUS, borderColor);
    drawGrid(ctx, Q_KLEIN.cx, Q_KLEIN.cy, QUAD_RADIUS, gridColor, 'disk');
    // Draw Klein point
    const kCanvas = {
      x: Q_KLEIN.cx + kleinPoint.x * QUAD_RADIUS,
      y: Q_KLEIN.cy - kleinPoint.y * QUAD_RADIUS,
    };
    drawPoint(ctx, kCanvas.x, kCanvas.y, pointColor);
    drawCoordLabel(ctx, Q_KLEIN.cx, Q_KLEIN.cy + QUAD_RADIUS + 14,
      `(${kleinPoint.x.toFixed(3)}, ${kleinPoint.y.toFixed(3)})`, subtextColor);

    // --- Upper Half-Plane (bottom-left) ---
    drawQuadLabel(ctx, Q_UHP.cx, QUAD_SIZE + 38, 'Upper Half-Plane', textColor);
    const uhpLeft = Q_UHP.cx - QUAD_RADIUS;
    const uhpTop = Q_UHP.cy - QUAD_RADIUS;
    const uhpW = QUAD_RADIUS * 2;
    const uhpH = QUAD_RADIUS * 2;
    ctx.save();
    ctx.fillStyle = uhpBg;
    ctx.fillRect(uhpLeft, uhpTop, uhpW, uhpH);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(uhpLeft, uhpTop, uhpW, uhpH);
    ctx.restore();
    drawGrid(ctx, Q_UHP.cx, Q_UHP.cy, QUAD_RADIUS, gridColor, 'uhp');
    // Draw boundary line (x-axis at bottom)
    ctx.save();
    ctx.strokeStyle = isDark ? '#ef4444' : '#dc2626';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(uhpLeft, uhpTop + uhpH);
    ctx.lineTo(uhpLeft + uhpW, uhpTop + uhpH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // Map UHP point into the rectangle. Use a viewport: x in [-4, 4], y in [0, 8]
    const uhpViewX = [-4, 4];
    const uhpViewY = [0, 8];
    const uhpCanvasX = uhpLeft + ((uhpPoint.x - uhpViewX[0]) / (uhpViewX[1] - uhpViewX[0])) * uhpW;
    const uhpCanvasY = uhpTop + uhpH - ((uhpPoint.y - uhpViewY[0]) / (uhpViewY[1] - uhpViewY[0])) * uhpH;
    if (uhpPoint.y > 0 && uhpCanvasX >= uhpLeft && uhpCanvasX <= uhpLeft + uhpW &&
        uhpCanvasY >= uhpTop && uhpCanvasY <= uhpTop + uhpH) {
      drawPoint(ctx, uhpCanvasX, uhpCanvasY, pointColor);
    }
    drawCoordLabel(ctx, Q_UHP.cx, Q_UHP.cy + QUAD_RADIUS + 14,
      `(${uhpPoint.x.toFixed(3)}, ${uhpPoint.y.toFixed(3)})`, subtextColor);

    // --- Hyperboloid (bottom-right) -- Schematic 2D projection ---
    drawQuadLabel(ctx, Q_HYPERBOLOID.cx, QUAD_SIZE + 38, 'Hyperboloid', textColor);
    const hLeft = Q_HYPERBOLOID.cx - QUAD_RADIUS;
    const hTop = Q_HYPERBOLOID.cy - QUAD_RADIUS;
    const hW = QUAD_RADIUS * 2;
    const hH = QUAD_RADIUS * 2;
    ctx.save();
    ctx.fillStyle = uhpBg;
    ctx.fillRect(hLeft, hTop, hW, hH);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(hLeft, hTop, hW, hH);
    ctx.restore();
    // Draw a schematic hyperboloid curve (side view: t vs x, with y projected out)
    ctx.save();
    ctx.strokeStyle = isDark ? '#818cf8' : '#6366f1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const hViewX = [-3, 3];
    const hViewT = [0.5, 5];
    for (let i = 0; i <= 100; i++) {
      const xv = hViewX[0] + (i / 100) * (hViewX[1] - hViewX[0]);
      const tv = Math.sqrt(1 + xv * xv); // t = sqrt(1 + x^2) for y=0 slice
      const cx = hLeft + ((xv - hViewX[0]) / (hViewX[1] - hViewX[0])) * hW;
      const cy = hTop + hH - ((tv - hViewT[0]) / (hViewT[1] - hViewT[0])) * hH;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.restore();
    // Draw axis labels
    ctx.fillStyle = subtextColor;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', hLeft + hW, hTop + hH + 12);
    ctx.fillText('t', hLeft - 12, hTop);
    // Plot the hyperboloid point (projected: show x vs t, ignoring y component)
    const hpx = hLeft + ((hyperboloidPoint.x - hViewX[0]) / (hViewX[1] - hViewX[0])) * hW;
    const hpy = hTop + hH - ((hyperboloidPoint.t - hViewT[0]) / (hViewT[1] - hViewT[0])) * hH;
    if (hpx >= hLeft && hpx <= hLeft + hW && hpy >= hTop && hpy <= hTop + hH) {
      drawPoint(ctx, hpx, hpy, pointColor);
    }
    drawCoordLabel(ctx, Q_HYPERBOLOID.cx, Q_HYPERBOLOID.cy + QUAD_RADIUS + 14,
      `(${hyperboloidPoint.x.toFixed(3)}, ${hyperboloidPoint.y.toFixed(3)}, ${hyperboloidPoint.t.toFixed(3)})`,
      subtextColor);

    // --- Conversion formulas in center ---
    ctx.fillStyle = subtextColor;
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    const midX = CANVAS_W / 2;
    const midY = CANVAS_H / 2;
    ctx.fillText('k = 2p / (1 + |p|²)', midX, midY - 12);
    ctx.fillText('w = i(1+z) / (1-z)', midX, midY + 2);
    ctx.fillText('H = (2p, 1+|p|²) / (1-|p|²)', midX, midY + 16);

    // Drag instruction
    ctx.fillStyle = subtextColor;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Drag the point in the Poincare disk (top-left) to update all models', 12, CANVAS_H - 6);
  }, [poincarePoint, kleinPoint, uhpPoint, hyperboloidPoint, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  // -----------------------------------------------------------------------
  // Canvas helper functions
  // -----------------------------------------------------------------------

  function drawQuadLabel(
    ctx: CanvasRenderingContext2D, cx: number, y: number,
    label: string, color: string,
  ) {
    ctx.fillStyle = color;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, y);
  }

  function drawCoordLabel(
    ctx: CanvasRenderingContext2D, cx: number, y: number,
    label: string, color: string,
  ) {
    ctx.fillStyle = color;
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, y);
  }

  function drawPoint(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
    // Glow
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = color + '40';
    ctx.fill();
    ctx.restore();
    // Core
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawGrid(
    ctx: CanvasRenderingContext2D,
    cx: number, cy: number, radius: number,
    color: string, mode: 'disk' | 'uhp',
  ) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.5;
    if (mode === 'disk') {
      // Concentric rings
      for (let r = 0.25; r < 1; r += 0.25) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * radius, 0, 2 * Math.PI);
        ctx.stroke();
      }
      // Cross lines
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();
    } else {
      // Horizontal lines
      const uhpLeft = cx - radius;
      const uhpTop = cy - radius;
      const uhpW = radius * 2;
      const uhpH = radius * 2;
      for (let i = 1; i <= 3; i++) {
        const y = uhpTop + uhpH - (i / 4) * uhpH;
        ctx.beginPath();
        ctx.moveTo(uhpLeft, y);
        ctx.lineTo(uhpLeft + uhpW, y);
        ctx.stroke();
      }
      // Vertical lines
      for (let i = 1; i <= 3; i++) {
        const x = uhpLeft + (i / 4) * uhpW;
        ctx.beginPath();
        ctx.moveTo(x, uhpTop);
        ctx.lineTo(x, uhpTop + uhpH);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // -----------------------------------------------------------------------
  // Mouse interaction (drag in Poincare disk quadrant)
  // -----------------------------------------------------------------------

  const getCanvasCoords = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const isInPoincareDiskQuad = useCallback((cx: number, cy: number): boolean => {
    const dx = cx - Q_POINCARE.cx;
    const dy = cy - Q_POINCARE.cy;
    return dx * dx + dy * dy < QUAD_RADIUS * QUAD_RADIUS;
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const coords = getCanvasCoords(e);
    if (!coords) return;
    if (isInPoincareDiskQuad(coords.x, coords.y)) {
      setIsDragging(true);
      const pt = canvasToDisk(coords.x, coords.y, Q_POINCARE.cx, Q_POINCARE.cy, QUAD_RADIUS);
      const r2 = pt.x * pt.x + pt.y * pt.y;
      if (r2 < 0.95) {
        setPoincarePoint(pt);
      }
    }
  }, [getCanvasCoords, isInPoincareDiskQuad]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const coords = getCanvasCoords(e);
    if (!coords) return;
    const pt = canvasToDisk(coords.x, coords.y, Q_POINCARE.cx, Q_POINCARE.cy, QUAD_RADIUS);
    const r2 = pt.x * pt.x + pt.y * pt.y;
    if (r2 < 0.95) {
      setPoincarePoint(pt);
    }
  }, [isDragging, getCanvasCoords]);

  useTouchAsMouse(canvasRef, { held: () => isDragging });

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full cursor-grab active:cursor-grabbing"
          style={{ imageRendering: 'auto' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      {/* Conversion formulas as text */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-muted/50 rounded-lg p-3">
          <h4 className="text-xs font-semibold text-module mb-1">
            Poincare &rarr; Klein
          </h4>
          <p className="text-xs text-foreground/80 font-mono">
            k = 2p / (1 + |p|&sup2;)
          </p>
        </div>
        <div className="bg-muted/50 rounded-lg p-3">
          <h4 className="text-xs font-semibold text-module mb-1">
            Poincare &rarr; Half-Plane
          </h4>
          <p className="text-xs text-foreground/80 font-mono">
            w = i(1 + z) / (1 &minus; z)
          </p>
        </div>
        <div className="bg-muted/50 rounded-lg p-3">
          <h4 className="text-xs font-semibold text-module mb-1">
            Poincare &rarr; Hyperboloid
          </h4>
          <p className="text-xs text-foreground/80 font-mono">
            (x, y, t) = (2p, 1+|p|&sup2;) / (1&minus;|p|&sup2;)
          </p>
        </div>
      </div>
    </div>
  );
}
