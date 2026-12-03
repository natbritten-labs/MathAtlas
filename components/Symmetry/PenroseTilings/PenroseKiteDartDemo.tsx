'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

// Robinson triangle representation
// type 0 = golden gnomon (thin/half-dart), type 1 = golden triangle (thick/half-kite)
interface Triangle {
  type: 0 | 1;
  a: [number, number]; // apex
  b: [number, number]; // base left
  c: [number, number]; // base right
}

const PHI = (1 + Math.sqrt(5)) / 2;

function subdivide(triangles: Triangle[]): Triangle[] {
  const result: Triangle[] = [];

  for (const tri of triangles) {
    const [ax, ay] = tri.a;
    const [bx, by] = tri.b;
    const [cx, cy] = tri.c;

    if (tri.type === 1) {
      // Golden triangle (half-kite) -> 1 golden triangle + 1 golden gnomon
      // Point P on edge AC such that AP/AC = 1/phi
      const t = 1 / PHI;
      const px = ax + t * (cx - ax);
      const py = ay + t * (cy - ay);

      result.push({ type: 1, a: [bx, by], b: [px, py], c: [ax, ay] });
      result.push({ type: 0, a: [px, py], b: [cx, cy], c: [bx, by] });
    } else {
      // Golden gnomon (half-dart) -> 1 golden triangle + 1 golden gnomon
      // Point Q on edge AB such that AQ/AB = 1/phi
      const t = 1 / PHI;
      const qx = ax + t * (bx - ax);
      const qy = ay + t * (by - ay);
      // Point R on edge AB such that... actually for gnomon:
      // Point R on edge BC such that BR/BC = 1/phi
      const rx = bx + t * (cx - bx);
      const ry = by + t * (cy - by);

      result.push({ type: 0, a: [rx, ry], b: [cx, cy], c: [ax, ay] });
      result.push({ type: 1, a: [qx, qy], b: [rx, ry], c: [bx, by] });
      result.push({ type: 0, a: [rx, ry], b: [qx, qy], c: [ax, ay] });
    }
  }

  return result;
}

function createSunWheel(cx: number, cy: number, radius: number): Triangle[] {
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

/**
 * Penrose Kite & Dart Tiling
 * Interactive P2 tiling via Robinson triangle subdivision.
 */
export function PenroseKiteDartDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(0);
  const trianglesRef = useRef<Triangle[][]>([]);

  const WIDTH = 700;
  const HEIGHT = 500;

  // Initialize the sun wheel and precompute levels
  const getTriangles = useCallback((targetLevel: number): Triangle[] => {
    const cache = trianglesRef.current;

    if (cache.length === 0) {
      cache.push(createSunWheel(WIDTH / 2, HEIGHT / 2, 220));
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

    // Clear
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const triangles = getTriangles(level);

    // Draw triangles, pairing them visually
    for (const tri of triangles) {
      ctx.beginPath();
      ctx.moveTo(tri.a[0], tri.a[1]);
      ctx.lineTo(tri.b[0], tri.b[1]);
      ctx.lineTo(tri.c[0], tri.c[1]);
      ctx.closePath();

      if (tri.type === 1) {
        // Golden triangle (half-kite) -> cyan
        ctx.fillStyle = 'rgba(34, 211, 238, 0.55)'; // cyan-400
      } else {
        // Golden gnomon (half-dart) -> teal
        ctx.fillStyle = 'rgba(13, 148, 136, 0.55)'; // teal-600
      }
      ctx.fill();

      ctx.strokeStyle = 'rgba(165, 243, 252, 0.35)'; // cyan-200
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Draw tile edges more prominently (only the shared base edges of paired triangles)
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.5)';
    ctx.lineWidth = 0.8;
    for (const tri of triangles) {
      ctx.beginPath();
      ctx.moveTo(tri.b[0], tri.b[1]);
      ctx.lineTo(tri.c[0], tri.c[1]);
      ctx.stroke();
    }

    ctx.restore();
  }, [level, getTriangles]);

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

  // Redraw on state changes
  useEffect(() => {
    draw();
  }, [draw]);

  const handleInflate = useCallback(() => {
    setLevel((prev) => Math.min(prev + 1, 6));
  }, []);

  const handleReset = useCallback(() => {
    trianglesRef.current = [];
    setLevel(0);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Penrose Kite &amp; Dart Tiling
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Start with a &ldquo;sun&rdquo; of 10 golden triangles and inflate to reveal the
          aperiodic Penrose P2 tiling. Cyan tiles are half-kites, teal tiles are half-darts.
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
            Inflation level:{' '}
            <span className="font-mono text-cyan-400">{level}</span>
          </span>

          <ActionButton primary size="default" onClick={handleInflate} disabled={level >= 6}>
            Inflate
          </ActionButton>

          <ActionButton primary size="default" onClick={handleReset}>
            Reset
          </ActionButton>

          <span className="text-xs text-gray-500 dark:text-gray-500 ml-auto">
            {getTriangles(level).length.toLocaleString()} triangles
          </span>
        </div>
      </div>
    </div>
  );
}
