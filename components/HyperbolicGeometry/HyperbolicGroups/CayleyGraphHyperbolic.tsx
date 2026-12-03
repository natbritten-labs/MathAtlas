'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  drawDiskBoundary,
  diskToCanvas,
  colorToCss,
} from '@/lib/hyperbolic-geometry/visualization';
import { poincareDiskGeodesic, samplePoincareDiskGeodesic } from '@/lib/hyperbolic-geometry/geodesics';
import type { PoincareDiskPoint, Color } from '@/lib/hyperbolic-geometry/types';
import { RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 240;

// Colors for each word length level
const DEPTH_COLORS: Color[] = [
  { r: 99, g: 102, b: 241 },   // 0 - indigo
  { r: 168, g: 85, b: 247 },   // 1 - purple
  { r: 236, g: 72, b: 153 },   // 2 - pink
  { r: 251, g: 146, b: 60 },   // 3 - orange
  { r: 52, g: 211, b: 153 },   // 4 - green
  { r: 34, g: 211, b: 238 },   // 5 - cyan
  { r: 96, g: 165, b: 250 },   // 6 - blue
];

/**
 * Apply a Mobius translation sending the origin to `target`.
 * T(z) = (z + target) / (1 + conj(target) * z)
 */
function mobiusTranslate(
  z: PoincareDiskPoint,
  target: PoincareDiskPoint
): PoincareDiskPoint {
  const numRe = z.x + target.x;
  const numIm = z.y + target.y;
  const denomRe = 1 + target.x * z.x + target.y * z.y;
  const denomIm = target.y * z.x - target.x * z.y;
  const denomAbs2 = denomRe * denomRe + denomIm * denomIm;

  if (denomAbs2 < 1e-12) return { x: 0, y: 0 };

  return {
    x: (numRe * denomRe + numIm * denomIm) / denomAbs2,
    y: (numIm * denomRe - numRe * denomIm) / denomAbs2,
  };
}

interface CayleyNode {
  pos: PoincareDiskPoint;
  depth: number;
  parent: number | null; // index of parent
}

/**
 * Generate the Cayley graph of F_2 in the Poincare disk.
 * 4 generators correspond to 4 hyperbolic directions.
 */
function generateCayleyGraph(maxDepth: number): CayleyNode[] {
  // Step size in hyperbolic distance (will map to Poincare disk radius)
  const step = Math.tanh(0.6); // ~0.54 in Poincare disk

  // 4 directions: up, right, down, left in hyperbolic space
  const directions: PoincareDiskPoint[] = [
    { x: 0, y: step },    // up (generator a)
    { x: step, y: 0 },    // right (generator b)
    { x: 0, y: -step },   // down (generator a^-1)
    { x: -step, y: 0 },   // left (generator b^-1)
  ];

  // Inverse direction indices: 0↔2, 1↔3
  const inverseDir = [2, 3, 0, 1];

  const nodes: CayleyNode[] = [{ pos: { x: 0, y: 0 }, depth: 0, parent: null }];

  // BFS with tracking of last direction to avoid backtracking
  const queue: { nodeIdx: number; lastDir: number | null }[] = [
    { nodeIdx: 0, lastDir: null },
  ];

  while (queue.length > 0 && nodes.length < 2000) {
    const { nodeIdx, lastDir } = queue.shift()!;
    const node = nodes[nodeIdx];
    if (node.depth >= maxDepth) continue;

    for (let d = 0; d < 4; d++) {
      // Skip the inverse of the direction we came from (avoid backtracking)
      if (lastDir !== null && d === inverseDir[lastDir]) continue;

      const newPos = mobiusTranslate(node.pos, directions[d]);

      // Only add if inside disk
      if (newPos.x * newPos.x + newPos.y * newPos.y >= 0.98) continue;

      const newIdx = nodes.length;
      nodes.push({
        pos: newPos,
        depth: node.depth + 1,
        parent: nodeIdx,
      });
      queue.push({ nodeIdx: newIdx, lastDir: d });

      if (nodes.length >= 2000) break;
    }
  }

  return nodes;
}

export function CayleyGraphHyperbolic() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [depth, setDepth] = useState(4);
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
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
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

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    // Generate Cayley graph
    const nodes = generateCayleyGraph(depth);

    // Clip to disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.clip();

    // Draw edges as geodesic arcs
    nodes.forEach((node) => {
      if (node.parent === null) return;
      const parentNode = nodes[node.parent];

      const geo = poincareDiskGeodesic(parentNode.pos, node.pos);
      const points = samplePoincareDiskGeodesic(geo, 20);

      const color = DEPTH_COLORS[Math.min(node.depth, DEPTH_COLORS.length - 1)];

      ctx.beginPath();
      points.forEach((pt, i) => {
        const cp = diskToCanvas(pt, CX, CY, DISK_RADIUS);
        if (i === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
      ctx.strokeStyle = colorToCss(color);
      ctx.lineWidth = Math.max(0.5, 2 - node.depth * 0.25);
      ctx.globalAlpha = Math.max(0.3, 1 - node.depth * 0.12);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Draw vertices
    nodes.forEach((node) => {
      const cp = diskToCanvas(node.pos, CX, CY, DISK_RADIUS);
      const color = DEPTH_COLORS[Math.min(node.depth, DEPTH_COLORS.length - 1)];
      const radius = Math.max(1.5, 4 - node.depth * 0.4);

      ctx.beginPath();
      ctx.arc(cp.x, cp.y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = colorToCss(color);
      ctx.fill();
    });

    ctx.restore();

    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Info text
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Cayley graph of F₂ | ${nodes.length} vertices | depth ${depth}`,
      12,
      HEIGHT - 12
    );
  }, [depth, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ imageRendering: 'auto' }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium text-foreground/80">
          Depth
        </label>
        <RangeInput
          min={2}
          max={6}
          step={1}
          value={depth}
          onChange={(e) => setDepth(parseInt(e.target.value))}
          className="w-36"
        />
        <span className="text-xs tabular-nums text-muted-foreground">
          {depth}
        </span>

        <div className="flex items-center gap-2 ml-4">
          {DEPTH_COLORS.slice(0, depth + 1).map((c, i) => (
            <span
              key={i}
              className="flex items-center gap-1 text-xs text-muted-foreground"
            >
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: colorToCss(c) }}
              />
              {i}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
