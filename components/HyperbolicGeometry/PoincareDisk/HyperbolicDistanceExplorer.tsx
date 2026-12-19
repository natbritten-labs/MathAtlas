'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskDistance,
  poincareDiskGeodesic,
  drawGeodesicOnCanvas,
  drawDiskBoundary,
  diskToCanvas,
  canvasToDisk,
  poincareDiskMetricFactor,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 550;
const CX = 300;
const CY = HEIGHT / 2;
const DISK_RADIUS = 220;

const PANEL_X = CX + DISK_RADIUS + 40;
const PANEL_W = WIDTH - PANEL_X - 10;

export function HyperbolicDistanceExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pointA, setPointA] = useState<PoincareDiskPoint>({ x: -0.3, y: 0.1 });
  const [pointB, setPointB] = useState<PoincareDiskPoint>({ x: 0.4, y: -0.2 });
  const [dragging, setDragging] = useState<'a' | 'b' | null>(null);
  const [isDark, setIsDark] = useState(false);

  const pointARef = useRef(pointA);
  const pointBRef = useRef(pointB);
  useEffect(() => { pointARef.current = pointA; }, [pointA]);
  useEffect(() => { pointBRef.current = pointB; }, [pointB]);

  // Detect dark mode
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
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const a = pointARef.current;
    const b = pointBRef.current;

    // Clear
    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    // Draw equidistant contours from point A
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.clip();

    const contourDistances = [0.5, 1.0, 1.5, 2.0, 3.0, 4.0, 6.0];
    contourDistances.forEach((hDist) => {
      // Hyperbolic circle of radius hDist centered at a
      // In the disk, a hyp circle centered at the origin with radius r has
      // Euclidean radius tanh(r/2). For non-origin centers, we compute
      // the Euclidean circle parameters.
      const tanhR = Math.tanh(hDist / 2);
      const ar2 = a.x * a.x + a.y * a.y;

      // Mobius transform: the hyp circle centered at a with hyp radius hDist
      // maps under z -> (z-a)/(1-conj(a)*z) to a Euclidean circle of radius tanhR at origin.
      // Inverse map gives us the Euclidean circle.
      // Euclidean center and radius of the image:
      const factor = 1 - ar2 * tanhR * tanhR;
      if (Math.abs(factor) < 1e-12) return;
      const eucCenter: PoincareDiskPoint = {
        x: a.x * (1 - tanhR * tanhR) / factor,
        y: a.y * (1 - tanhR * tanhR) / factor,
      };
      const eucRadius = tanhR * (1 - ar2) / factor;

      const cp = diskToCanvas(eucCenter, CX, CY, DISK_RADIUS);
      const rPx = Math.abs(eucRadius) * DISK_RADIUS;

      const t = Math.min(1, hDist / 6);
      const alpha = 0.15 - t * 0.08;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, rPx, 0, 2 * Math.PI);
      ctx.strokeStyle = isDark
        ? `rgba(129, 140, 248, ${alpha})`
        : `rgba(79, 70, 229, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    ctx.restore();

    // Draw boundary
    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Draw geodesic between A and B
    const geo = poincareDiskGeodesic(a, b);
    ctx.save();
    ctx.strokeStyle = isDark ? '#818cf8' : '#4f46e5';
    ctx.lineWidth = 2.5;
    drawGeodesicOnCanvas(ctx, geo, CX, CY, DISK_RADIUS);
    ctx.restore();

    // Draw Euclidean line (dashed) for comparison
    const pa = diskToCanvas(a, CX, CY, DISK_RADIUS);
    const pb = diskToCanvas(b, CX, CY, DISK_RADIUS);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = isDark ? 'rgba(156, 163, 175, 0.4)' : 'rgba(107, 114, 128, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Draw points
    // Point A (indigo)
    ctx.beginPath();
    ctx.arc(pa.x, pa.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
    ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', pa.x, pa.y);

    // Point B (violet)
    ctx.beginPath();
    ctx.arc(pb.x, pb.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#a78bfa';
    ctx.fill();
    ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('B', pb.x, pb.y);

    // ---- Side Panel ----
    const eucDist = Math.sqrt(
      (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)
    );
    const hypDist = poincareDiskDistance(a, b);
    const metricA = poincareDiskMetricFactor(a);
    const metricB = poincareDiskMetricFactor(b);
    const ratio = hypDist / Math.max(eucDist, 1e-12);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Panel background
    const panelY = 30;
    ctx.fillStyle = isDark ? 'rgba(30, 27, 75, 0.8)' : 'rgba(238, 242, 255, 0.9)';
    ctx.beginPath();
    ctx.roundRect(PANEL_X - 5, panelY - 5, PANEL_W + 10, 260, 8);
    ctx.fill();
    ctx.strokeStyle = isDark ? '#4338ca' : '#c7d2fe';
    ctx.lineWidth = 1;
    ctx.stroke();

    let ly = panelY + 5;
    const lineH = 22;

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = isDark ? '#e0e7ff' : '#312e81';
    ctx.fillText('Distances', PANEL_X + 5, ly);
    ly += lineH + 4;

    ctx.font = '12px monospace';
    ctx.fillStyle = isDark ? '#c7d2fe' : '#4338ca';
    ctx.fillText('Euclidean |p-q|', PANEL_X + 5, ly);
    ly += lineH - 4;
    ctx.fillStyle = isDark ? '#e2e8f0' : '#1e1b4b';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(eucDist.toFixed(4), PANEL_X + 5, ly);
    ly += lineH + 4;

    ctx.font = '12px monospace';
    ctx.fillStyle = isDark ? '#c7d2fe' : '#4338ca';
    ctx.fillText('Hyperbolic d(p,q)', PANEL_X + 5, ly);
    ly += lineH - 4;
    ctx.fillStyle = isDark ? '#e2e8f0' : '#1e1b4b';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(hypDist.toFixed(4), PANEL_X + 5, ly);
    ly += lineH + 4;

    ctx.font = '12px monospace';
    ctx.fillStyle = isDark ? '#c7d2fe' : '#4338ca';
    ctx.fillText('Ratio d/|p-q|', PANEL_X + 5, ly);
    ly += lineH - 4;
    ctx.fillStyle = isDark ? '#e2e8f0' : '#1e1b4b';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(ratio.toFixed(2) + 'x', PANEL_X + 5, ly);
    ly += lineH + 8;

    // Metric factors
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = isDark ? '#e0e7ff' : '#312e81';
    ctx.fillText('Metric Factor', PANEL_X + 5, ly);
    ly += lineH;

    ctx.font = '11px monospace';
    ctx.fillStyle = isDark ? '#a5b4fc' : '#4338ca';
    ctx.fillText(`\u03BB(A) = ${metricA.toFixed(3)}`, PANEL_X + 5, ly);
    ly += lineH - 4;
    ctx.fillText(`\u03BB(B) = ${metricB.toFixed(3)}`, PANEL_X + 5, ly);

    // Legend
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.fillText('Solid arc = geodesic', PANEL_X + 5, HEIGHT - 40);
    ctx.fillText('Dashed line = Euclidean', PANEL_X + 5, HEIGHT - 22);
  }, [isDark]);

  useEffect(() => {
    draw();
  }, [draw, pointA, pointB]);

  const getCanvasPoint = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): PoincareDiskPoint | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      return canvasToDisk(px, py, CX, CY, DISK_RADIUS);
    },
    []
  );

  const clampToDisk = (p: PoincareDiskPoint): PoincareDiskPoint => {
    const r2 = p.x * p.x + p.y * p.y;
    if (r2 < 0.95) return p;
    const scale = Math.sqrt(0.95 / r2);
    return { x: p.x * scale, y: p.y * scale };
  };

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pt = getCanvasPoint(e);
      if (!pt) return;
      const pa = diskToCanvas(pointA, CX, CY, DISK_RADIUS);
      const pb = diskToCanvas(pointB, CX, CY, DISK_RADIUS);
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      const distA = Math.hypot(mx - pa.x, my - pa.y);
      const distB = Math.hypot(mx - pb.x, my - pb.y);

      if (distA < 20) setDragging('a');
      else if (distB < 20) setDragging('b');
    },
    [pointA, pointB, getCanvasPoint]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!dragging) return;
      const pt = getCanvasPoint(e);
      if (!pt) return;
      const clamped = clampToDisk(pt);
      if (dragging === 'a') setPointA(clamped);
      else setPointB(clamped);
    },
    [dragging, getCanvasPoint]
  );

  useTouchAsMouse(canvasRef, { held: () => dragging !== null });

  const handleMouseUp = useCallback(() => {
    setDragging(null);
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-grab active:cursor-grabbing"
          style={{ imageRendering: 'auto' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Drag point A or B inside the disk. Concentric contours show lines of constant
        hyperbolic distance from A. The dashed line shows the Euclidean straight path;
        the solid arc is the hyperbolic geodesic.
      </p>
    </div>
  );
}
