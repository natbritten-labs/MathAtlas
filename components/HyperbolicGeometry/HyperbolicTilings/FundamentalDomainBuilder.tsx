'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  fundamentalTriangle,
  isHyperbolicTiling,
} from '@/lib/hyperbolic-geometry';
import {
  reflectAcrossGeodesic,
  poincareDiskGeodesic,
} from '@/lib/hyperbolic-geometry';
import {
  diskToCanvas,
  canvasToDisk,
  drawDiskBoundary,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint, PoincareDiskGeodesic } from '@/lib/hyperbolic-geometry';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 600;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 270;

// Pixel resolution of the fundamental domain painting buffer
const PAINT_RES = 128;

interface PaintPixel {
  x: number; // column in the paint grid
  y: number; // row in the paint grid
  color: string;
}

export function FundamentalDomainBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isPaintingRef = useRef(false);

  const [p, setP] = useState(5);
  const [q, setQ] = useState(4);
  const [paintColor, setPaintColor] = useState('#6366f1');
  const [brushSize, setBrushSize] = useState(3);
  const [paintPixels, setPaintPixels] = useState<PaintPixel[]>([]);

  const valid = isHyperbolicTiling(p, q);

  // Get the triangle vertices
  const getTriangleInfo = useCallback(() => {
    if (!valid) return null;
    const [center, vertex, edgeMid] = fundamentalTriangle(p, q);
    const edge01 = poincareDiskGeodesic(center, vertex);
    const edge12 = poincareDiskGeodesic(vertex, edgeMid);
    const edge20 = poincareDiskGeodesic(edgeMid, center);
    return { vertices: [center, vertex, edgeMid] as PoincareDiskPoint[], edges: [edge01, edge12, edge20] };
  }, [p, q, valid]);

  // Check if a Poincare disk point is inside the fundamental triangle
  // Uses the sign of cross products (simplified for near-origin triangles)
  const isInsideTriangle = useCallback(
    (pt: PoincareDiskPoint): boolean => {
      const info = getTriangleInfo();
      if (!info) return false;
      const [a, b, c] = info.vertices;

      const sign = (p1: PoincareDiskPoint, p2: PoincareDiskPoint, p3: PoincareDiskPoint) =>
        (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);

      const d1 = sign(pt, a, b);
      const d2 = sign(pt, b, c);
      const d3 = sign(pt, c, a);

      const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
      const hasPos = d1 > 0 || d2 > 0 || d3 > 0;

      return !(hasNeg && hasPos);
    },
    [getTriangleInfo],
  );

  // Convert paint grid coordinates to Poincare disk coordinates
  const paintGridToDisk = useCallback(
    (gx: number, gy: number): PoincareDiskPoint | null => {
      const info = getTriangleInfo();
      if (!info) return null;
      const [a, b, c] = info.vertices;

      // Map grid (0..PAINT_RES) x (0..PAINT_RES) to bounding box of the triangle
      const minX = Math.min(a.x, b.x, c.x);
      const maxX = Math.max(a.x, b.x, c.x);
      const minY = Math.min(a.y, b.y, c.y);
      const maxY = Math.max(a.y, b.y, c.y);

      const px = minX + (gx / PAINT_RES) * (maxX - minX);
      const py = minY + (gy / PAINT_RES) * (maxY - minY);

      return { x: px, y: py };
    },
    [getTriangleInfo],
  );

  // Convert a Poincare disk point to paint grid coords
  const diskToPaintGrid = useCallback(
    (pt: PoincareDiskPoint): { gx: number; gy: number } | null => {
      const info = getTriangleInfo();
      if (!info) return null;
      const [a, b, c] = info.vertices;

      const minX = Math.min(a.x, b.x, c.x);
      const maxX = Math.max(a.x, b.x, c.x);
      const minY = Math.min(a.y, b.y, c.y);
      const maxY = Math.max(a.y, b.y, c.y);

      const gx = Math.round(((pt.x - minX) / (maxX - minX)) * PAINT_RES);
      const gy = Math.round(((pt.y - minY) / (maxY - minY)) * PAINT_RES);

      return { gx, gy };
    },
    [getTriangleInfo],
  );

  // Build a lookup map for painted pixels for fast rendering
  const paintMap = useCallback(() => {
    const map = new Map<string, string>();
    for (const px of paintPixels) {
      map.set(`${px.x},${px.y}`, px.color);
    }
    return map;
  }, [paintPixels]);

  // Reflect a point through the three triangle edges, collecting images
  const reflectPointBFS = useCallback(
    (
      pt: PoincareDiskPoint,
      edges: PoincareDiskGeodesic[],
      maxDepth: number,
    ): PoincareDiskPoint[] => {
      const results: PoincareDiskPoint[] = [pt];
      const visited = new Set<string>();
      const key = (p: PoincareDiskPoint) =>
        `${Math.round(p.x * 500)},${Math.round(p.y * 500)}`;
      visited.add(key(pt));

      const queue: { point: PoincareDiskPoint; depth: number }[] = [
        { point: pt, depth: 0 },
      ];

      while (queue.length > 0) {
        const { point, depth } = queue.shift()!;
        if (depth >= maxDepth) continue;

        for (const edge of edges) {
          const reflected = reflectAcrossGeodesic(point, edge);
          const k = key(reflected);
          if (
            !visited.has(k) &&
            reflected.x * reflected.x + reflected.y * reflected.y < 0.98
          ) {
            visited.add(k);
            results.push(reflected);
            queue.push({ point: reflected, depth: depth + 1 });
          }
        }
      }

      return results;
    },
    [],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    // Background
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Disk fill
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.clip();

    if (!valid) {
      ctx.restore();
      ctx.fillStyle = isDark ? '#ef4444' : '#dc2626';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`{${p},${q}} is not a valid hyperbolic tiling`, CX, CY);
      drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#4338ca' : '#6366f1');
      return;
    }

    const info = getTriangleInfo()!;
    const pxMap = paintMap();

    // Render reflected painted pixels
    if (pxMap.size > 0) {
      const pixelSize = Math.max(1, 3);

      pxMap.forEach((color, key) => {
        const [gxStr, gyStr] = key.split(',');
        const gx = Number(gxStr);
        const gy = Number(gyStr);
        const diskPt = paintGridToDisk(gx, gy);
        if (!diskPt) return;

        // Get all reflected images of this painted pixel
        const images = reflectPointBFS(diskPt, info.edges, 8);

        ctx.fillStyle = color;
        for (const img of images) {
          const cp = diskToCanvas(img, CX, CY, DISK_RADIUS);
          ctx.fillRect(cp.x - pixelSize / 2, cp.y - pixelSize / 2, pixelSize, pixelSize);
        }
      });
    }

    // Draw the fundamental triangle outline
    ctx.strokeStyle = isDark ? '#a5b4fc' : '#4338ca';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    const triVerts = info.vertices;
    ctx.beginPath();
    for (let i = 0; i < triVerts.length; i++) {
      const v = diskToCanvas(triVerts[i], CX, CY, DISK_RADIUS);
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    }
    ctx.closePath();
    ctx.stroke();

    // Fill the triangle with a light overlay so it stands out
    ctx.fillStyle = isDark ? 'rgba(99, 102, 241, 0.15)' : 'rgba(99, 102, 241, 0.1)';
    ctx.fill();

    // Label the triangle vertices
    ctx.font = '12px sans-serif';
    ctx.fillStyle = isDark ? '#c7d2fe' : '#4338ca';
    ctx.textAlign = 'center';
    const cv0 = diskToCanvas(triVerts[0], CX, CY, DISK_RADIUS);
    const cv1 = diskToCanvas(triVerts[1], CX, CY, DISK_RADIUS);
    const cv2 = diskToCanvas(triVerts[2], CX, CY, DISK_RADIUS);
    ctx.fillText(`\u03C0/${p}`, cv0.x - 10, cv0.y + 14);
    ctx.fillText(`\u03C0/${q}`, cv1.x + 14, cv1.y);
    ctx.fillText('\u03C0/2', cv2.x + 14, cv2.y + 10);

    ctx.restore();

    // Disk boundary
    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#4338ca' : '#6366f1');
  }, [p, q, valid, getTriangleInfo, paintMap, paintGridToDisk, reflectPointBFS]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Redraw on color scheme change
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => draw();
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [draw]);

  // Paint handler
  const doPaint = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const cx = (clientX - rect.left) * scaleX;
      const cy = (clientY - rect.top) * scaleY;

      const diskPt = canvasToDisk(cx, cy, CX, CY, DISK_RADIUS);

      if (diskPt.x * diskPt.x + diskPt.y * diskPt.y >= 0.98) return;
      if (!isInsideTriangle(diskPt)) return;

      const grid = diskToPaintGrid(diskPt);
      if (!grid) return;

      const newPixels: PaintPixel[] = [];
      const half = Math.floor(brushSize / 2);
      for (let dx = -half; dx <= half; dx++) {
        for (let dy = -half; dy <= half; dy++) {
          const gx = grid.gx + dx;
          const gy = grid.gy + dy;
          if (gx < 0 || gx >= PAINT_RES || gy < 0 || gy >= PAINT_RES) continue;
          const pt = paintGridToDisk(gx, gy);
          if (pt && isInsideTriangle(pt)) {
            newPixels.push({ x: gx, y: gy, color: paintColor });
          }
        }
      }

      if (newPixels.length > 0) {
        setPaintPixels((prev) => {
          // Overwrite existing pixels at same position
          const map = new Map<string, PaintPixel>();
          for (const px of prev) map.set(`${px.x},${px.y}`, px);
          for (const px of newPixels) map.set(`${px.x},${px.y}`, px);
          return Array.from(map.values());
        });
      }
    },
    [paintColor, brushSize, isInsideTriangle, diskToPaintGrid, paintGridToDisk],
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    isPaintingRef.current = true;
    doPaint(e.clientX, e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPaintingRef.current) {
      doPaint(e.clientX, e.clientY);
    }
  };

  const handleMouseUp = () => {
    isPaintingRef.current = false;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    isPaintingRef.current = true;
    doPaint(e.touches[0].clientX, e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (isPaintingRef.current) {
      doPaint(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchEnd = () => {
    isPaintingRef.current = false;
  };

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ maxWidth: WIDTH }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Paint Color
          </label>
          <input
            type="color"
            value={paintColor}
            onChange={(e) => setPaintColor(e.target.value)}
            className="w-full h-9 rounded-md border border-border cursor-pointer"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Brush Size: {brushSize}
          </label>
          <RangeInput
            min={1}
            max={8}
            step={1}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Tiling: {'{' + p + ',' + q + '}'}
          </label>
          <div className="flex gap-2">
            <select
              value={p}
              onChange={(e) => {
                const newP = Number(e.target.value);
                setP(newP);
                setPaintPixels([]);
                const minQ = Math.max(3, Math.ceil(1 / (0.5 - 1 / newP) + 0.001));
                if (q < minQ) setQ(minQ);
              }}
              className="w-1/2 rounded-md border border-border bg-card text-foreground px-2 py-1.5 text-sm"
            >
              {[3, 4, 5, 6, 7, 8].map((v) => (
                <option key={v} value={v}>p={v}</option>
              ))}
            </select>
            <select
              value={q}
              onChange={(e) => {
                setQ(Number(e.target.value));
                setPaintPixels([]);
              }}
              className="w-1/2 rounded-md border border-border bg-card text-foreground px-2 py-1.5 text-sm"
            >
              {[3, 4, 5, 6, 7, 8, 9, 10].filter((qv) => isHyperbolicTiling(p, qv)).map((v) => (
                <option key={v} value={v}>q={v}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <ActionButton onClick={() => setPaintPixels([])} size="default" className="w-full">
            Clear Painting
          </ActionButton>
        </div>
      </div>

      {/* Quick colors */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Quick colors:</span>
        {[
          '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
          '#f59e0b', '#10b981', '#06b6d4', '#ffffff',
        ].map((c) => (
          <button
            key={c}
            onClick={() => setPaintColor(c)}
            className={`w-6 h-6 rounded-full border-2 transition-all ${
              paintColor === c
                ? 'border-indigo-400 scale-110'
                : 'border-border'
            }`}
            style={{ backgroundColor: c }}
            title={c}
          />
        ))}
      </div>
    </div>
  );
}
