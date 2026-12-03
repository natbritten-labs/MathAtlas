'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

// Robinson triangle: type 0 = thin (gnomon), type 1 = thick (golden triangle)
interface Triangle {
  type: 0 | 1;
  a: [number, number];
  b: [number, number];
  c: [number, number];
}

const PHI = (1 + Math.sqrt(5)) / 2;

function subdivide(triangles: Triangle[]): Triangle[] {
  const result: Triangle[] = [];

  for (const tri of triangles) {
    const [ax, ay] = tri.a;
    const [bx, by] = tri.b;
    const [cx, cy] = tri.c;

    if (tri.type === 1) {
      const t = 1 / PHI;
      const px = ax + t * (cx - ax);
      const py = ay + t * (cy - ay);

      result.push({ type: 1, a: [bx, by], b: [px, py], c: [ax, ay] });
      result.push({ type: 0, a: [px, py], b: [cx, cy], c: [bx, by] });
    } else {
      const t = 1 / PHI;
      const qx = ax + t * (bx - ax);
      const qy = ay + t * (by - ay);
      const rx = bx + t * (cx - bx);
      const ry = by + t * (cy - by);

      result.push({ type: 0, a: [rx, ry], b: [cx, cy], c: [ax, ay] });
      result.push({ type: 1, a: [qx, qy], b: [rx, ry], c: [bx, by] });
      result.push({ type: 0, a: [rx, ry], b: [qx, qy], c: [ax, ay] });
    }
  }

  return result;
}

function createDecagonWheel(cx: number, cy: number, radius: number): Triangle[] {
  const triangles: Triangle[] = [];

  for (let i = 0; i < 10; i++) {
    const angle1 = (2 * Math.PI * i) / 10 - Math.PI / 2;
    const angle2 = (2 * Math.PI * (i + 1)) / 10 - Math.PI / 2;

    const bx = cx + radius * Math.cos(angle1);
    const by = cy + radius * Math.sin(angle1);
    const ex = cx + radius * Math.cos(angle2);
    const ey = cy + radius * Math.sin(angle2);

    if (i % 2 === 0) {
      triangles.push({ type: 1, a: [cx, cy], b: [bx, by], c: [ex, ey] });
    } else {
      triangles.push({ type: 1, a: [cx, cy], b: [ex, ey], c: [bx, by] });
    }
  }

  return triangles;
}

function drawMatchingArc(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  side: 'left' | 'right'
) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 2) return;

  const offset = len * 0.2;
  const nx = side === 'left' ? -dy / len : dy / len;
  const ny = side === 'left' ? dx / len : -dx / len;

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx + nx * offset, my + ny * offset, x2, y2);
  ctx.stroke();
}

/**
 * Penrose Rhombus Tiling
 * Interactive P3 tiling with optional matching rule arcs.
 */
export function PenroseRhombDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(0);
  const [showArcs, setShowArcs] = useState(false);
  const trianglesRef = useRef<Triangle[][]>([]);

  const WIDTH = 700;
  const HEIGHT = 500;

  const getTriangles = useCallback((targetLevel: number): Triangle[] => {
    const cache = trianglesRef.current;

    if (cache.length === 0) {
      cache.push(createDecagonWheel(WIDTH / 2, HEIGHT / 2, 220));
    }

    while (cache.length <= targetLevel) {
      cache.push(subdivide(cache[cache.length - 1]));
    }

    return cache[targetLevel];
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const triangles = getTriangles(level);

    // Draw filled triangles as rhombi (each pair of adjacent same-type triangles forms a rhombus)
    for (const tri of triangles) {
      ctx.beginPath();
      ctx.moveTo(tri.a[0], tri.a[1]);
      ctx.lineTo(tri.b[0], tri.b[1]);
      ctx.lineTo(tri.c[0], tri.c[1]);
      ctx.closePath();

      if (tri.type === 1) {
        // Thick rhombus half -> amber/gold
        ctx.fillStyle = 'rgba(251, 191, 36, 0.45)'; // amber-400
      } else {
        // Thin rhombus half -> purple
        ctx.fillStyle = 'rgba(168, 85, 247, 0.45)'; // purple-500
      }
      ctx.fill();
    }

    // Draw edges
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 0.6;
    for (const tri of triangles) {
      // Draw only the two slant edges (a-b, a-c) to show rhombus outlines
      // The base edge (b-c) is the internal diagonal of the rhombus
      ctx.beginPath();
      ctx.moveTo(tri.a[0], tri.a[1]);
      ctx.lineTo(tri.b[0], tri.b[1]);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(tri.a[0], tri.a[1]);
      ctx.lineTo(tri.c[0], tri.c[1]);
      ctx.stroke();
    }

    // Draw base (rhombus diagonal) edges very faintly
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 0.4;
    for (const tri of triangles) {
      ctx.beginPath();
      ctx.moveTo(tri.b[0], tri.b[1]);
      ctx.lineTo(tri.c[0], tri.c[1]);
      ctx.stroke();
    }

    // Matching rule arcs
    if (showArcs && level <= 4) {
      for (const tri of triangles) {
        if (tri.type === 1) {
          // Thick: red arc on A-B edge, blue arc on A-C edge
          drawMatchingArc(ctx, tri.a[0], tri.a[1], tri.b[0], tri.b[1], 'rgba(239, 68, 68, 0.7)', 'left');
          drawMatchingArc(ctx, tri.a[0], tri.a[1], tri.c[0], tri.c[1], 'rgba(59, 130, 246, 0.7)', 'right');
        } else {
          // Thin: green arc on A-B, yellow arc on A-C
          drawMatchingArc(ctx, tri.a[0], tri.a[1], tri.b[0], tri.b[1], 'rgba(34, 197, 94, 0.7)', 'left');
          drawMatchingArc(ctx, tri.a[0], tri.a[1], tri.c[0], tri.c[1], 'rgba(234, 179, 8, 0.7)', 'right');
        }
      }
    }

    ctx.restore();
  }, [level, showArcs, getTriangles]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleInflate = useCallback(() => {
    setLevel((prev) => Math.min(prev + 1, 6));
  }, []);

  const handleDeflate = useCallback(() => {
    setLevel((prev) => Math.max(prev - 1, 0));
  }, []);

  const handleReset = useCallback(() => {
    trianglesRef.current = [];
    setLevel(0);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Penrose Rhombus Tiling
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          The P3 Penrose tiling uses thick (72&deg;) and thin (36&deg;) rhombi.
          Toggle the matching-rule arcs to see the constraints that enforce aperiodicity.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm font-medium text-foreground/80">
            Level:{' '}
            <span className="font-mono text-cyan-400">{level}</span>
          </span>

          <ActionButton primary size="default" onClick={handleDeflate} disabled={level <= 0}>
            Deflate
          </ActionButton>

          <ActionButton primary size="default" onClick={handleInflate} disabled={level >= 6}>
            Inflate
          </ActionButton>

          <ActionButton primary size="default" onClick={handleReset}>
            Reset
          </ActionButton>

          <label className="flex items-center gap-2 text-sm text-foreground/80 cursor-pointer">
            <input
              type="checkbox"
              checked={showArcs}
              onChange={(e) => setShowArcs(e.target.checked)}
              className="accent-primary"
            />
            Matching arcs
          </label>

          <span className="text-xs text-gray-500 dark:text-gray-500 ml-auto">
            {getTriangles(level).length.toLocaleString()} half-tiles
          </span>
        </div>
      </div>
    </div>
  );
}
