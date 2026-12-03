'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const PHI = (1 + Math.sqrt(5)) / 2;

interface Triangle {
  type: 0 | 1;
  a: [number, number];
  b: [number, number];
  c: [number, number];
}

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

function createWheel(cx: number, cy: number, radius: number): Triangle[] {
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

function extractVertices(triangles: Triangle[]): [number, number][] {
  const seen = new Set<string>();
  const verts: [number, number][] = [];

  for (const tri of triangles) {
    for (const p of [tri.a, tri.b, tri.c]) {
      const key = `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
      if (!seen.has(key)) {
        seen.add(key);
        verts.push(p);
      }
    }
  }
  return verts;
}

function computeDiffraction(
  vertices: [number, number][],
  gridSize: number,
  kRange: number
): Float64Array {
  const intensities = new Float64Array(gridSize * gridSize);
  const step = (2 * kRange) / gridSize;

  // Center the vertices around origin
  let mx = 0, my = 0;
  for (const [x, y] of vertices) { mx += x; my += y; }
  mx /= vertices.length;
  my /= vertices.length;

  const centeredVerts = vertices.map(([x, y]) => [x - mx, y - my] as [number, number]);

  for (let iy = 0; iy < gridSize; iy++) {
    const ky = -kRange + iy * step;
    for (let ix = 0; ix < gridSize; ix++) {
      const kx = -kRange + ix * step;

      let realPart = 0;
      let imagPart = 0;

      for (const [x, y] of centeredVerts) {
        const phase = kx * x + ky * y;
        realPart += Math.cos(phase);
        imagPart += Math.sin(phase);
      }

      intensities[iy * gridSize + ix] = realPart * realPart + imagPart * imagPart;
    }
  }

  return intensities;
}

/**
 * Diffraction Pattern
 * Shows a Penrose tiling and its Fourier transform revealing 10-fold symmetry.
 */
export function PenroseDiffractionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [kRange, setKRange] = useState(1.5);
  const [computing, setComputing] = useState(false);
  const diffractionRef = useRef<Float64Array | null>(null);
  const verticesRef = useRef<[number, number][]>([]);

  const WIDTH = 700;
  const HEIGHT = 400;
  const HALF_W = WIDTH / 2;
  const DIFF_GRID = 128;

  // Build tiling vertices once
  const ensureVertices = useCallback(() => {
    if (verticesRef.current.length > 0) return;

    let tris = createWheel(0, 0, 100);
    for (let i = 0; i < 4; i++) {
      tris = subdivide(tris);
    }
    verticesRef.current = extractVertices(tris);
  }, []);

  const computeAndDraw = useCallback(() => {
    ensureVertices();

    setComputing(true);

    // Use setTimeout to let the UI update with the "computing" state
    setTimeout(() => {
      diffractionRef.current = computeDiffraction(
        verticesRef.current,
        DIFF_GRID,
        kRange
      );
      setComputing(false);
    }, 10);
  }, [kRange, ensureVertices]);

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

    // Divider line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(HALF_W, 0);
    ctx.lineTo(HALF_W, HEIGHT);
    ctx.stroke();

    // LEFT: draw the Penrose tiling vertices
    ensureVertices();
    const verts = verticesRef.current;
    const tilingCx = HALF_W / 2;
    const tilingCy = HEIGHT / 2;
    const tilingScale = 1.4;

    // Find bounding box for centering
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of verts) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const vmx = (minX + maxX) / 2;
    const vmy = (minY + maxY) / 2;

    ctx.fillStyle = 'rgba(34, 211, 238, 0.8)';
    for (const [x, y] of verts) {
      const sx = tilingCx + (x - vmx) * tilingScale;
      const sy = tilingCy + (y - vmy) * tilingScale;
      if (sx > 5 && sx < HALF_W - 5 && sy > 5 && sy < HEIGHT - 5) {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Label
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Vertex positions', tilingCx, HEIGHT - 12);

    // RIGHT: draw the diffraction pattern
    const diffData = diffractionRef.current;
    if (diffData) {
      const diffCx = HALF_W + HALF_W / 2;
      const diffCy = HEIGHT / 2;
      const drawSize = Math.min(HALF_W - 40, HEIGHT - 40);
      const cellSize = drawSize / DIFF_GRID;

      // Find max intensity (skip DC peak at center)
      let maxI = 0;
      const centerIdx = Math.floor(DIFF_GRID / 2) * DIFF_GRID + Math.floor(DIFF_GRID / 2);
      for (let i = 0; i < diffData.length; i++) {
        if (i !== centerIdx && diffData[i] > maxI) {
          maxI = diffData[i];
        }
      }

      const startX = diffCx - drawSize / 2;
      const startY = diffCy - drawSize / 2;

      for (let iy = 0; iy < DIFF_GRID; iy++) {
        for (let ix = 0; ix < DIFF_GRID; ix++) {
          const idx = iy * DIFF_GRID + ix;
          let intensity = diffData[idx];
          if (idx === centerIdx) intensity = maxI; // clamp DC peak

          // Non-linear mapping for better visibility
          const normalized = Math.pow(intensity / maxI, 0.35);
          const brightness = Math.min(255, Math.floor(normalized * 255));

          if (brightness > 5) {
            // Color: white-cyan for bright spots
            const r = Math.floor(brightness * 0.7);
            const g = Math.floor(brightness * 0.95);
            const b = brightness;
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            ctx.fillRect(
              startX + ix * cellSize,
              startY + iy * cellSize,
              Math.ceil(cellSize),
              Math.ceil(cellSize)
            );
          }
        }
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Diffraction pattern (10-fold symmetry)', diffCx, HEIGHT - 12);
    } else if (computing) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Computing Fourier transform...', HALF_W + HALF_W / 2, HEIGHT / 2);
    }

    ctx.restore();
  }, [ensureVertices, computing]);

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

  // Initial compute
  useEffect(() => {
    computeAndDraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redraw when computing state changes (diffraction result is ready)
  useEffect(() => {
    draw();
  }, [draw, computing]);

  const handleRecompute = useCallback(() => {
    diffractionRef.current = null;
    computeAndDraw();
  }, [computeAndDraw]);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Diffraction Pattern
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          The Fourier transform of Penrose tiling vertex positions reveals sharp Bragg peaks
          with 10-fold rotational symmetry &mdash; the hallmark of quasicrystals discovered
          by Dan Shechtman in 1982.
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
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              k-range:
            </label>
            <RangeInput
              min={0.5}
              max={4.0}
              step={0.1}
              value={kRange}
              onChange={(e) => setKRange(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm font-mono text-muted-foreground w-10">
              {kRange.toFixed(1)}
            </span>
          </div>

          <ActionButton primary size="default" onClick={handleRecompute} disabled={computing}>
            {computing ? 'Computing...' : 'Recompute'}
          </ActionButton>

          <span className="text-xs text-gray-500 dark:text-gray-500 ml-auto">
            {verticesRef.current.length.toLocaleString()} vertices | {DIFF_GRID}&times;{DIFF_GRID} grid
          </span>
        </div>
      </div>
    </div>
  );
}
