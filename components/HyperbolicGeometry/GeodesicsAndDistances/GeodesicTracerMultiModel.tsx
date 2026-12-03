'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskGeodesic,
  samplePoincareDiskGeodesic,
  poincareDiskToUpperHalfPlane,
  poincareDiskToKlein,
  poincareDiskToHyperboloid,
  canvasToDisk,
  diskToCanvas,
  drawDiskBoundary,
} from '@/lib/hyperbolic-geometry';
import type {
  PoincareDiskPoint,
  PoincareDiskGeodesic as GeodesicType,
} from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';

const CANVAS_W = 800;
const CANVAS_H = 800;
const HALF = CANVAS_W / 2;
const PANEL_SIZE = HALF;
const DISK_R = PANEL_SIZE * 0.38;
const PANEL_CX = PANEL_SIZE / 2;
const PANEL_CY = PANEL_SIZE / 2;
const NUM_SEGMENTS = 8;
const SAMPLES_PER_SEGMENT = 20;
const TOTAL_SAMPLES = NUM_SEGMENTS * SAMPLES_PER_SEGMENT + 1;

const SEGMENT_COLORS = [
  '#818cf8', '#a78bfa', '#c084fc', '#f472b6',
  '#fb923c', '#facc15', '#34d399', '#22d3ee',
];

interface GeodesicEntry {
  p: PoincareDiskPoint;
  q: PoincareDiskPoint;
  geodesic: GeodesicType;
  poincarePoints: PoincareDiskPoint[];
}

export function GeodesicTracerMultiModel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [geodesics, setGeodesics] = useState<GeodesicEntry[]>([]);
  const [pendingPoint, setPendingPoint] = useState<PoincareDiskPoint | null>(null);
  const [isDark, setIsDark] = useState(false);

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

  // ----------------------------------------------------------------
  // Drawing helpers for each panel
  // ----------------------------------------------------------------

  const drawPoincareDisk = useCallback(
    (ctx: CanvasRenderingContext2D, ox: number, oy: number) => {
      // Background
      ctx.save();
      ctx.beginPath();
      ctx.arc(ox + PANEL_CX, oy + PANEL_CY, DISK_R, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
      ctx.fill();
      ctx.restore();
      drawDiskBoundary(ctx, ox + PANEL_CX, oy + PANEL_CY, DISK_R, isDark ? '#6366f1' : '#4f46e5');

      geodesics.forEach((entry) => {
        drawSegmentedCurve(ctx, entry.poincarePoints, (pt) =>
          diskToCanvas(pt, ox + PANEL_CX, oy + PANEL_CY, DISK_R)
        );
        // Endpoints
        const pp = diskToCanvas(entry.p, ox + PANEL_CX, oy + PANEL_CY, DISK_R);
        const pq = diskToCanvas(entry.q, ox + PANEL_CX, oy + PANEL_CY, DISK_R);
        drawDot(ctx, pp.x, pp.y, 4, '#f472b6');
        drawDot(ctx, pq.x, pq.y, 4, '#f472b6');
      });

      if (pendingPoint) {
        const pp = diskToCanvas(pendingPoint, ox + PANEL_CX, oy + PANEL_CY, DISK_R);
        drawDot(ctx, pp.x, pp.y, 6, '#fbbf24');
      }
    },
    [geodesics, pendingPoint, isDark]
  );

  const drawUpperHalfPlane = useCallback(
    (ctx: CanvasRenderingContext2D, ox: number, oy: number) => {
      // Viewport: map uhp region x in [-4,4], y in (0,8] into panel
      const margin = 12;
      const pw = PANEL_SIZE - 2 * margin;
      const ph = PANEL_SIZE - 2 * margin;
      const xMin = -4, xMax = 4, yMin = 0, yMax = 8;

      const toCanvas = (uhp: { x: number; y: number }) => ({
        x: ox + margin + ((uhp.x - xMin) / (xMax - xMin)) * pw,
        y: oy + margin + ((yMax - uhp.y) / (yMax - yMin)) * ph,
      });

      // x-axis line
      ctx.strokeStyle = isDark ? '#6366f1' : '#4f46e5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const left = toCanvas({ x: xMin, y: 0 });
      const right = toCanvas({ x: xMax, y: 0 });
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();

      geodesics.forEach((entry) => {
        const uhpPoints = entry.poincarePoints.map((pt) => {
          const u = poincareDiskToUpperHalfPlane(pt);
          return { x: u.x, y: u.y };
        });
        drawSegmentedCurve(ctx, uhpPoints, toCanvas);
      });
    },
    [geodesics, isDark]
  );

  const drawKleinDisk = useCallback(
    (ctx: CanvasRenderingContext2D, ox: number, oy: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(ox + PANEL_CX, oy + PANEL_CY, DISK_R, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#1a1a2e' : '#f0f0ff';
      ctx.fill();
      ctx.restore();
      drawDiskBoundary(ctx, ox + PANEL_CX, oy + PANEL_CY, DISK_R, isDark ? '#6366f1' : '#4f46e5');

      geodesics.forEach((entry) => {
        const kleinPoints = entry.poincarePoints.map((pt) => poincareDiskToKlein(pt));
        drawSegmentedCurve(ctx, kleinPoints, (pt) =>
          diskToCanvas(pt, ox + PANEL_CX, oy + PANEL_CY, DISK_R)
        );
      });
    },
    [geodesics, isDark]
  );

  const drawHyperboloid = useCallback(
    (ctx: CanvasRenderingContext2D, ox: number, oy: number) => {
      // Project hyperboloid (x, y, t) to 2D via (x, t) with some scaling
      const margin = 20;
      const pw = PANEL_SIZE - 2 * margin;
      const ph = PANEL_SIZE - 2 * margin;
      const xScale = 3, tMin = 1, tMax = 6;

      const toCanvas = (hp: { x: number; y: number; t: number }) => ({
        x: ox + PANEL_CX + (hp.x / xScale) * (pw / 2),
        y: oy + margin + ((tMax - hp.t) / (tMax - tMin)) * ph,
      });

      // Draw hyperboloid boundary curve (t = sqrt(1 + x^2 + y^2), y=0 slice)
      ctx.strokeStyle = isDark ? '#4338ca' : '#a5b4fc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const hx = ((i / 100) * 2 - 1) * xScale;
        const ht = Math.sqrt(1 + hx * hx);
        const cp = toCanvas({ x: hx, y: 0, t: ht });
        if (i === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      }
      ctx.stroke();

      geodesics.forEach((entry) => {
        const hPoints = entry.poincarePoints.map((pt) => poincareDiskToHyperboloid(pt));
        drawSegmentedCurve(ctx, hPoints, toCanvas);
      });
    },
    [geodesics, isDark]
  );

  // ----------------------------------------------------------------
  // Generic segmented curve drawer
  // ----------------------------------------------------------------

  const drawSegmentedCurve = useCallback(
    <T,>(
      ctx: CanvasRenderingContext2D,
      points: T[],
      toCanvas: (pt: T) => { x: number; y: number }
    ) => {
      for (let seg = 0; seg < NUM_SEGMENTS; seg++) {
        ctx.strokeStyle = SEGMENT_COLORS[seg % SEGMENT_COLORS.length];
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const start = seg * SAMPLES_PER_SEGMENT;
        const end = Math.min((seg + 1) * SAMPLES_PER_SEGMENT, points.length - 1);
        for (let i = start; i <= end; i++) {
          const cp = toCanvas(points[i]);
          if (i === start) ctx.moveTo(cp.x, cp.y);
          else ctx.lineTo(cp.x, cp.y);
        }
        ctx.stroke();
      }
    },
    []
  );

  // ----------------------------------------------------------------
  // Main draw
  // ----------------------------------------------------------------

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = isDark ? '#111827' : '#fafafa';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Panel borders
    const borderColor = isDark ? '#374151' : '#d1d5db';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, HALF, HALF);
    ctx.strokeRect(HALF, 0, HALF, HALF);
    ctx.strokeRect(0, HALF, HALF, HALF);
    ctx.strokeRect(HALF, HALF, HALF, HALF);

    // Panel labels
    const labelColor = isDark ? '#9ca3af' : '#6b7280';
    ctx.fillStyle = labelColor;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Poincare Disk', 10, 18);
    ctx.fillText('Upper Half-Plane', HALF + 10, 18);
    ctx.fillText('Klein Disk', 10, HALF + 18);
    ctx.fillText('Hyperboloid (x,t)', HALF + 10, HALF + 18);

    // Draw each panel
    drawPoincareDisk(ctx, 0, 0);
    drawUpperHalfPlane(ctx, HALF, 0);
    drawKleinDisk(ctx, 0, HALF);
    drawHyperboloid(ctx, HALF, HALF);

    // Instruction text
    ctx.fillStyle = labelColor;
    ctx.font = '11px sans-serif';
    ctx.fillText(
      pendingPoint
        ? 'Click a second point in the Poincare disk to complete the geodesic'
        : 'Click inside the Poincare disk (top-left) to place a point',
      10,
      CANVAS_H - 8
    );
  }, [isDark, pendingPoint, drawPoincareDisk, drawUpperHalfPlane, drawKleinDisk, drawHyperboloid]);

  useEffect(() => {
    draw();
  }, [draw]);

  // ----------------------------------------------------------------
  // Interaction
  // ----------------------------------------------------------------

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = CANVAS_W / rect.width;
      const scaleY = CANVAS_H / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      // Only accept clicks in the Poincare disk panel (top-left quadrant)
      if (px > HALF || py > HALF) return;

      const diskPt = canvasToDisk(px, py, PANEL_CX, PANEL_CY, DISK_R);
      const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
      if (r2 >= 0.96) return;

      if (!pendingPoint) {
        setPendingPoint(diskPt);
      } else {
        const geo = poincareDiskGeodesic(pendingPoint, diskPt);
        const poincarePoints = samplePoincareDiskGeodesic(geo, TOTAL_SAMPLES);
        setGeodesics((prev) => [
          ...prev,
          { p: pendingPoint, q: diskPt, geodesic: geo, poincarePoints },
        ]);
        setPendingPoint(null);
      }
    },
    [pendingPoint]
  );

  const handleClear = useCallback(() => {
    setGeodesics([]);
    setPendingPoint(null);
  }, []);

  // ----------------------------------------------------------------
  // Render
  // ----------------------------------------------------------------

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onClick={handleClick}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <ActionButton onClick={handleClear}>
          Clear
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          {geodesics.length} geodesic{geodesics.length !== 1 ? 's' : ''} drawn
        </span>
        {pendingPoint && (
          <ActionButton onClick={() => setPendingPoint(null)}>
            Cancel Point
          </ActionButton>
        )}
        <div className="flex items-center gap-1 ml-auto">
          {SEGMENT_COLORS.map((c, i) => (
            <span
              key={i}
              className="inline-block w-3 h-3 rounded-sm"
              style={{ backgroundColor: c }}
              title={`Segment ${i + 1}`}
            />
          ))}
          <span className="text-xs text-muted-foreground ml-1">
            equal hyperbolic intervals
          </span>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------
// Utility
// ----------------------------------------------------------------

function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string
) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
}
