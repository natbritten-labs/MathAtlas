'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 500;

// Ammann-Beenker tiles: squares and 45-degree rhombi
// Using substitution/inflation approach

interface Tile {
  type: 'square' | 'rhombus';
  vertices: [number, number][];
}

const SQRT2 = Math.sqrt(2);
const PI = Math.PI;

// Directions for 8-fold symmetry: 0, 45, 90, 135 degrees
function dir(k: number): [number, number] {
  const angle = (k * PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

function vecAdd(a: [number, number], b: [number, number]): [number, number] {
  return [a[0] + b[0], a[1] + b[1]];
}

function vecScale(a: [number, number], s: number): [number, number] {
  return [a[0] * s, a[1] * s];
}

function makeSquare(origin: [number, number], size: number, orientation: number): Tile {
  const d0 = dir(orientation);
  const d1 = dir(orientation + 2); // 90 degrees later
  const v0 = origin;
  const v1 = vecAdd(origin, vecScale(d0, size));
  const v2 = vecAdd(v1, vecScale(d1, size));
  const v3 = vecAdd(origin, vecScale(d1, size));
  return { type: 'square', vertices: [v0, v1, v2, v3] };
}

function makeRhombus(origin: [number, number], size: number, orientation: number): Tile {
  // 45-degree rhombus: sides along direction orientation and orientation+1
  const d0 = dir(orientation);
  const d1 = dir(orientation + 1); // 45 degrees later
  const v0 = origin;
  const v1 = vecAdd(origin, vecScale(d0, size));
  const v2 = vecAdd(v1, vecScale(d1, size));
  const v3 = vecAdd(origin, vecScale(d1, size));
  return { type: 'rhombus', vertices: [v0, v1, v2, v3] };
}

// Subdivision rules for Ammann-Beenker tiling
// Scale factor is 1 + sqrt(2) (the silver ratio)
const SILVER = 1 + SQRT2;

function subdivideTile(tile: Tile): Tile[] {
  const result: Tile[] = [];

  if (tile.type === 'square') {
    // A square subdivides into: 2 squares, 4 half-rhombi (or more precisely,
    // 1 central square rotated 45deg + 4 rhombi + 4 corner squares)
    // Simplified approach: decompose based on vertex positions
    const [v0, v1, v2, v3] = tile.vertices;

    // Edge midpoints
    const m01 = vecScale(vecAdd(v0, v1), 0.5);
    const m12 = vecScale(vecAdd(v1, v2), 0.5);
    const m23 = vecScale(vecAdd(v2, v3), 0.5);
    const m30 = vecScale(vecAdd(v3, v0), 0.5);

    // Compute the orientation from the original tile

    // Points along edges at ratio 1/(1+sqrt2) from each vertex
    const t = 1 / SILVER;
    const s = 1 - t;

    const p01a: [number, number] = vecAdd(vecScale(v0, s), vecScale(v1, t));
    const p01b: [number, number] = vecAdd(vecScale(v0, t), vecScale(v1, s));
    const p12a: [number, number] = vecAdd(vecScale(v1, s), vecScale(v2, t));
    const p12b: [number, number] = vecAdd(vecScale(v1, t), vecScale(v2, s));
    const p23a: [number, number] = vecAdd(vecScale(v2, s), vecScale(v3, t));
    const p23b: [number, number] = vecAdd(vecScale(v2, t), vecScale(v3, s));
    const p30a: [number, number] = vecAdd(vecScale(v3, s), vecScale(v0, t));
    const p30b: [number, number] = vecAdd(vecScale(v3, t), vecScale(v0, s));

    // Central square (rotated 45 deg)
    result.push({ type: 'square', vertices: [m01, m12, m23, m30] });

    // 4 corner squares
    result.push({ type: 'square', vertices: [v0, p01a, vecScale(vecAdd(p01a, p30b), 1), p30b] });

    // Simplification: build the subdivision geometrically
    // Corner triangles become rhombi when paired, and remaining shapes are squares
    // For visual correctness, let's use a direct geometric approach:

    // 4 rhombi connecting corners to central square
    result.length = 0; // Reset and use direct approach

    // Central rotated square
    result.push({ type: 'square', vertices: [m01, m12, m23, m30] });

    // 4 corner squares
    result.push({ type: 'square', vertices: [v0, p01a, m01, p30b] });
    result.push({ type: 'square', vertices: [v1, p12a, m12, p01b] });
    result.push({ type: 'square', vertices: [v2, p23a, m23, p12b] });
    result.push({ type: 'square', vertices: [v3, p30a, m30, p23b] });

    // 4 rhombi filling the remaining gaps
    result.push({ type: 'rhombus', vertices: [p01a, p01b, m12, m01] });
    result.push({ type: 'rhombus', vertices: [p12a, p12b, m23, m12] });
    result.push({ type: 'rhombus', vertices: [p23a, p23b, m30, m23] });
    result.push({ type: 'rhombus', vertices: [p30a, p30b, m01, m30] });
  } else {
    // Rhombus subdivides into: 2 rhombi + 1 square (approximately)
    const [v0, v1, v2, v3] = tile.vertices;

    const m01 = vecScale(vecAdd(v0, v1), 0.5);
    const m12 = vecScale(vecAdd(v1, v2), 0.5);
    const m23 = vecScale(vecAdd(v2, v3), 0.5);
    const m30 = vecScale(vecAdd(v3, v0), 0.5);

    const t = 1 / SILVER;
    const s = 1 - t;

    const p01a: [number, number] = vecAdd(vecScale(v0, s), vecScale(v1, t));
    const p01b: [number, number] = vecAdd(vecScale(v0, t), vecScale(v1, s));
    const p12a: [number, number] = vecAdd(vecScale(v1, s), vecScale(v2, t));
    const p12b: [number, number] = vecAdd(vecScale(v1, t), vecScale(v2, s));
    const p23a: [number, number] = vecAdd(vecScale(v2, s), vecScale(v3, t));
    const p23b: [number, number] = vecAdd(vecScale(v2, t), vecScale(v3, s));
    const p30a: [number, number] = vecAdd(vecScale(v3, s), vecScale(v0, t));
    const p30b: [number, number] = vecAdd(vecScale(v3, t), vecScale(v0, s));

    // Central square
    result.push({ type: 'square', vertices: [m01, m12, m23, m30] });

    // 2 rhombi at the acute-angle vertices
    result.push({ type: 'rhombus', vertices: [v0, p01a, m01, p30b] });
    result.push({ type: 'rhombus', vertices: [v2, p23a, m23, p12b] });

    // 2 rhombi at the obtuse-angle vertices
    result.push({ type: 'rhombus', vertices: [v1, p12a, m12, p01b] });
    result.push({ type: 'rhombus', vertices: [v3, p30a, m30, p23b] });

    // Fill remaining with small rhombi
    result.push({ type: 'rhombus', vertices: [p01a, p01b, m12, m01] });
    result.push({ type: 'rhombus', vertices: [p23a, p23b, m30, m23] });
  }

  return result;
}

function createInitialTiling(cx: number, cy: number, radius: number): Tile[] {
  // Start with an octagonal arrangement showing 8-fold symmetry:
  // 8 squares around center + 8 rhombi between them
  const tiles: Tile[] = [];
  const s = radius * 0.38;

  for (let k = 0; k < 8; k++) {
    // Squares radiating outward
    const angle = (k * PI) / 4;
    const ox: [number, number] = [cx + Math.cos(angle) * s * 0.5, cy + Math.sin(angle) * s * 0.5];
    tiles.push(makeSquare(ox, s, k));
  }

  // Rhombi filling between squares
  for (let k = 0; k < 8; k++) {
    const angle = ((k + 0.5) * PI) / 4;
    const dist = s * 0.9;
    const ox: [number, number] = [cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist];
    tiles.push(makeRhombus(ox, s, k));
  }

  return tiles;
}

/**
 * Ammann-Beenker Tiling
 * 8-fold quasicrystalline tiling using squares and 45-degree rhombi,
 * generated via a substitution/inflation method.
 */
export function AmmannBeenkerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(0);
  const tilesRef = useRef<Tile[][]>([]);

  const getTiles = useCallback((targetLevel: number): Tile[] => {
    const cache = tilesRef.current;

    if (cache.length === 0) {
      cache.push(createInitialTiling(WIDTH / 2, HEIGHT / 2, 120));
    }

    while (cache.length <= targetLevel) {
      const prev = cache[cache.length - 1];
      const next: Tile[] = [];
      for (const tile of prev) {
        next.push(...subdivideTile(tile));
      }
      cache.push(next);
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

    const tiles = getTiles(level);

    // Draw tiles
    for (const tile of tiles) {
      const verts = tile.vertices;
      ctx.beginPath();
      ctx.moveTo(verts[0][0], verts[0][1]);
      for (let i = 1; i < verts.length; i++) {
        ctx.lineTo(verts[i][0], verts[i][1]);
      }
      ctx.closePath();

      if (tile.type === 'square') {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.45)'; // cyan
      } else {
        ctx.fillStyle = 'rgba(13, 148, 136, 0.5)'; // teal
      }
      ctx.fill();

      ctx.strokeStyle = 'rgba(165, 243, 252, 0.5)';
      ctx.lineWidth = level >= 3 ? 0.4 : level >= 2 ? 0.7 : 1.2;
      ctx.stroke();
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('Ammann-Beenker Tiling', 16, 24);

    // Legend
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('8-fold rotational symmetry', 16, HEIGHT - 16);

    // Tile type legend
    ctx.fillStyle = 'rgba(34, 211, 238, 0.7)';
    ctx.fillRect(WIDTH - 160, HEIGHT - 40, 12, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Square', WIDTH - 142, HEIGHT - 30);

    ctx.fillStyle = 'rgba(13, 148, 136, 0.7)';
    ctx.fillRect(WIDTH - 160, HEIGHT - 22, 12, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('45\u00B0 Rhombus', WIDTH - 142, HEIGHT - 12);

    ctx.restore();
  }, [level, getTiles]);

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
    setLevel((prev) => Math.min(prev + 1, 4));
  }, []);

  const handleReset = useCallback(() => {
    tilesRef.current = [];
    setLevel(0);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Ammann-Beenker Tiling
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          An aperiodic tiling with 8-fold rotational symmetry, built from squares and 45&deg;
          rhombi. Click Inflate to apply substitution rules and reveal finer structure.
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

          <ActionButton primary size="default" onClick={handleInflate} disabled={level >= 4}>
            Inflate
          </ActionButton>

          <ActionButton primary size="default" onClick={handleReset}>
            Reset
          </ActionButton>

          <span className="text-xs text-gray-500 dark:text-gray-500 ml-auto">
            {getTiles(level).length.toLocaleString()} tiles
          </span>
        </div>
      </div>
    </div>
  );
}
