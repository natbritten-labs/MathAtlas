'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskGeodesic,
  poincareDiskDistance,
  geodesicMidpoint,
  perpendicularBisector,
  drawGeodesicOnCanvas,
  drawDiskBoundary,
  diskToCanvas,
  canvasToDisk,
  hyperbolicCirclePoints,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint, PoincareDiskGeodesic } from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse, type ClientPoint } from '@/hooks/useTouchDrag';

type OperationType = 'geodesic' | 'circle' | 'midpoint' | 'perpendicular-bisector';

interface Construction {
  type: OperationType;
  points: PoincareDiskPoint[];
  geodesic?: PoincareDiskGeodesic;
  circleCenter?: PoincareDiskPoint;
  circleRadius?: number;
  midpoint?: PoincareDiskPoint;
  color: string;
}

const CONSTRUCTION_COLORS = [
  '#818cf8', '#a78bfa', '#c084fc', '#f472b6',
  '#34d399', '#22d3ee', '#fbbf24', '#fb923c',
];

const WIDTH = 700;
const HEIGHT = 550;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 230;

export function HyperbolicCompassAndRuler() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [operation, setOperation] = useState<OperationType>('geodesic');
  const [constructions, setConstructions] = useState<Construction[]>([]);
  const [pendingPoints, setPendingPoints] = useState<PoincareDiskPoint[]>([]);
  const [isDraggingCircle, setIsDraggingCircle] = useState(false);
  const [circlePreviewRadius, setCirclePreviewRadius] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(false);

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

  const drawCircleOnCanvas = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      center: PoincareDiskPoint,
      hypRadius: number,
      strokeColor: string,
      lineWidth: number = 2
    ) => {
      const pts = hyperbolicCirclePoints(center, hypRadius, 120);
      if (pts.length < 2) return;

      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      const first = diskToCanvas(pts[0], CX, CY, DISK_RADIUS);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < pts.length; i++) {
        const p = diskToCanvas(pts[i], CX, CY, DISK_RADIUS);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    // Boundary
    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Draw all constructions
    constructions.forEach((c) => {
      switch (c.type) {
        case 'geodesic':
          if (c.geodesic) {
            ctx.save();
            ctx.strokeStyle = c.color;
            ctx.lineWidth = 2;
            drawGeodesicOnCanvas(ctx, c.geodesic, CX, CY, DISK_RADIUS);
            ctx.restore();
          }
          break;
        case 'circle':
          if (c.circleCenter && c.circleRadius !== undefined) {
            drawCircleOnCanvas(ctx, c.circleCenter, c.circleRadius, c.color, 2);
            // Draw center dot
            const cc = diskToCanvas(c.circleCenter, CX, CY, DISK_RADIUS);
            ctx.beginPath();
            ctx.arc(cc.x, cc.y, 3, 0, 2 * Math.PI);
            ctx.fillStyle = c.color;
            ctx.fill();
          }
          break;
        case 'midpoint':
          if (c.geodesic) {
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = c.color + '80';
            ctx.lineWidth = 1;
            drawGeodesicOnCanvas(ctx, c.geodesic, CX, CY, DISK_RADIUS);
            ctx.setLineDash([]);
            ctx.restore();
          }
          if (c.midpoint) {
            const mp = diskToCanvas(c.midpoint, CX, CY, DISK_RADIUS);
            ctx.beginPath();
            ctx.arc(mp.x, mp.y, 6, 0, 2 * Math.PI);
            ctx.fillStyle = c.color;
            ctx.fill();
            ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
            // Label
            ctx.fillStyle = isDark ? '#e2e8f0' : '#374151';
            ctx.font = '10px monospace';
            ctx.textAlign = 'left';
            ctx.fillText('M', mp.x + 9, mp.y - 4);
          }
          break;
        case 'perpendicular-bisector':
          // Draw original geodesic dashed
          if (c.points.length === 2) {
            const origGeo = poincareDiskGeodesic(c.points[0], c.points[1]);
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = c.color + '60';
            ctx.lineWidth = 1;
            drawGeodesicOnCanvas(ctx, origGeo, CX, CY, DISK_RADIUS);
            ctx.setLineDash([]);
            ctx.restore();
          }
          // Draw perpendicular bisector solid
          if (c.geodesic) {
            ctx.save();
            ctx.strokeStyle = c.color;
            ctx.lineWidth = 2;
            drawGeodesicOnCanvas(ctx, c.geodesic, CX, CY, DISK_RADIUS);
            ctx.restore();
          }
          // Draw midpoint
          if (c.midpoint) {
            const mp = diskToCanvas(c.midpoint, CX, CY, DISK_RADIUS);
            ctx.beginPath();
            ctx.arc(mp.x, mp.y, 4, 0, 2 * Math.PI);
            ctx.fillStyle = c.color;
            ctx.fill();
          }
          break;
      }

      // Draw construction points
      c.points.forEach((pt) => {
        const cp = diskToCanvas(pt, CX, CY, DISK_RADIUS);
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = c.color;
        ctx.fill();
        ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });

    // Draw pending points
    pendingPoints.forEach((pt) => {
      const pp = diskToCanvas(pt, CX, CY, DISK_RADIUS);
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Draw circle preview while dragging
    if (isDraggingCircle && pendingPoints.length === 1 && circlePreviewRadius !== null) {
      drawCircleOnCanvas(
        ctx,
        pendingPoints[0],
        circlePreviewRadius,
        isDark ? 'rgba(251, 191, 36, 0.5)' : 'rgba(245, 158, 11, 0.5)',
        1.5
      );
    }

    // Instructions
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    let instruction = '';
    switch (operation) {
      case 'geodesic':
        instruction = pendingPoints.length === 0
          ? 'Click two points to draw a geodesic'
          : 'Click the second point';
        break;
      case 'circle':
        instruction = pendingPoints.length === 0
          ? 'Click to set the center, then drag to set radius'
          : 'Drag to set the hyperbolic radius, release to finish';
        break;
      case 'midpoint':
        instruction = pendingPoints.length === 0
          ? 'Click two points to find their geodesic midpoint'
          : 'Click the second point';
        break;
      case 'perpendicular-bisector':
        instruction = pendingPoints.length === 0
          ? 'Click two points to draw the perpendicular bisector'
          : 'Click the second point';
        break;
    }
    ctx.fillText(instruction, 12, HEIGHT - 12);
  }, [constructions, pendingPoints, isDark, operation, isDraggingCircle, circlePreviewRadius, drawCircleOnCanvas]);

  useEffect(() => {
    draw();
  }, [draw]);

  const getCanvasPoint = useCallback(
    (e: ClientPoint): PoincareDiskPoint | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const pt = canvasToDisk(px, py, CX, CY, DISK_RADIUS);
      const r2 = pt.x * pt.x + pt.y * pt.y;
      if (r2 >= 0.98) return null;
      return pt;
    },
    []
  );

  const addConstruction = useCallback(
    (points: PoincareDiskPoint[], extraRadius?: number) => {
      const color = CONSTRUCTION_COLORS[constructions.length % CONSTRUCTION_COLORS.length];

      switch (operation) {
        case 'geodesic': {
          const geo = poincareDiskGeodesic(points[0], points[1]);
          setConstructions((prev) => [
            ...prev,
            { type: 'geodesic', points, geodesic: geo, color },
          ]);
          break;
        }
        case 'circle': {
          const hypR = extraRadius ?? poincareDiskDistance(points[0], points[1]);
          setConstructions((prev) => [
            ...prev,
            {
              type: 'circle',
              points: [points[0]],
              circleCenter: points[0],
              circleRadius: hypR,
              color,
            },
          ]);
          break;
        }
        case 'midpoint': {
          const geo = poincareDiskGeodesic(points[0], points[1]);
          const mid = geodesicMidpoint(points[0], points[1]);
          setConstructions((prev) => [
            ...prev,
            { type: 'midpoint', points, geodesic: geo, midpoint: mid, color },
          ]);
          break;
        }
        case 'perpendicular-bisector': {
          const bisector = perpendicularBisector(points[0], points[1]);
          const mid = geodesicMidpoint(points[0], points[1]);
          setConstructions((prev) => [
            ...prev,
            {
              type: 'perpendicular-bisector',
              points,
              geodesic: bisector,
              midpoint: mid,
              color,
            },
          ]);
          break;
        }
      }
    },
    [operation, constructions.length]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pt = getCanvasPoint(e);
      if (!pt) return;

      if (operation === 'circle') {
        if (pendingPoints.length === 0) {
          setPendingPoints([pt]);
          setIsDraggingCircle(true);
          setCirclePreviewRadius(0);
        }
      } else {
        if (pendingPoints.length === 0) {
          setPendingPoints([pt]);
        } else {
          addConstruction([pendingPoints[0], pt]);
          setPendingPoints([]);
        }
      }
    },
    [operation, pendingPoints, getCanvasPoint, addConstruction]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDraggingCircle || pendingPoints.length !== 1) return;
      const pt = getCanvasPoint(e);
      if (!pt) return;
      const hypR = poincareDiskDistance(pendingPoints[0], pt);
      setCirclePreviewRadius(hypR);
    },
    [isDraggingCircle, pendingPoints, getCanvasPoint]
  );

  useTouchAsMouse(canvasRef, { grabs: (at) => operation === 'circle' && getCanvasPoint(at) !== null });

  const handleMouseUp = useCallback(() => {
    if (isDraggingCircle && pendingPoints.length === 1 && circlePreviewRadius !== null) {
      if (circlePreviewRadius > 0.05) {
        addConstruction([pendingPoints[0]], circlePreviewRadius);
      }
      setPendingPoints([]);
      setIsDraggingCircle(false);
      setCirclePreviewRadius(null);
    }
  }, [isDraggingCircle, pendingPoints, circlePreviewRadius, addConstruction]);

  const handleClear = useCallback(() => {
    setConstructions([]);
    setPendingPoints([]);
    setIsDraggingCircle(false);
    setCirclePreviewRadius(null);
  }, []);

  return (
    <div className="w-full space-y-4">
      {/* Operation selector */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-foreground/80">
          Tool:
        </label>
        <select
          value={operation}
          onChange={(e) => {
            setOperation(e.target.value as OperationType);
            setPendingPoints([]);
            setIsDraggingCircle(false);
            setCirclePreviewRadius(null);
          }}
          className="rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="geodesic">Geodesic</option>
          <option value="circle">Circle</option>
          <option value="midpoint">Midpoint</option>
          <option value="perpendicular-bisector">Perpendicular Bisector</option>
        </select>
      </div>

      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton onClick={handleClear}>
          Clear All
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          {constructions.length} construction{constructions.length !== 1 ? 's' : ''}
        </span>
        {pendingPoints.length > 0 && !isDraggingCircle && (
          <ActionButton onClick={() => setPendingPoints([])}>
            Cancel
          </ActionButton>
        )}
      </div>
    </div>
  );
}
