'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  drawDiskBoundary,
  diskToCanvas,
  colorToCss,
} from '@/lib/hyperbolic-geometry/visualization';
import type { PoincareDiskPoint, Color } from '@/lib/hyperbolic-geometry/types';
import { RangeInput } from '@/components/shared/DemoControls';

const CANVAS_WIDTH = 420;
const CANVAS_HEIGHT = 420;
const GRAPH_WIDTH = 280;
const GRAPH_HEIGHT = 420;
const CX = CANVAS_WIDTH / 2;
const CY = CANVAS_HEIGHT / 2;
const DISK_RADIUS = 170;

// Sphere colors by distance
const SPHERE_COLORS: Color[] = [
  { r: 99, g: 102, b: 241 },
  { r: 139, g: 92, b: 246 },
  { r: 236, g: 72, b: 153 },
  { r: 251, g: 146, b: 60 },
  { r: 52, g: 211, b: 153 },
  { r: 34, g: 211, b: 238 },
  { r: 96, g: 165, b: 250 },
  { r: 167, g: 139, b: 250 },
];

/**
 * Mobius translation: send origin to target.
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
  parent: number | null;
}

function generateCayleyGraph(maxDepth: number): CayleyNode[] {
  const step = Math.tanh(0.55);
  const directions: PoincareDiskPoint[] = [
    { x: 0, y: step },
    { x: step, y: 0 },
    { x: 0, y: -step },
    { x: -step, y: 0 },
  ];
  const inverseDir = [2, 3, 0, 1];

  const nodes: CayleyNode[] = [{ pos: { x: 0, y: 0 }, depth: 0, parent: null }];
  const queue: { nodeIdx: number; lastDir: number | null }[] = [
    { nodeIdx: 0, lastDir: null },
  ];

  while (queue.length > 0 && nodes.length < 3000) {
    const { nodeIdx, lastDir } = queue.shift()!;
    const node = nodes[nodeIdx];
    if (node.depth >= maxDepth) continue;

    for (let d = 0; d < 4; d++) {
      if (lastDir !== null && d === inverseDir[lastDir]) continue;
      const newPos = mobiusTranslate(node.pos, directions[d]);
      if (newPos.x * newPos.x + newPos.y * newPos.y >= 0.98) continue;

      const newIdx = nodes.length;
      nodes.push({ pos: newPos, depth: node.depth + 1, parent: nodeIdx });
      queue.push({ nodeIdx: newIdx, lastDir: d });
      if (nodes.length >= 3000) break;
    }
  }

  return nodes;
}

export function WordMetricExplorer() {
  const cayleyCanvasRef = useRef<HTMLCanvasElement>(null);
  const graphCanvasRef = useRef<HTMLCanvasElement>(null);
  const [maxDepth, setMaxDepth] = useState(5);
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
    // Generate the graph data
    const nodes = generateCayleyGraph(maxDepth);

    // Count elements at each distance
    const sphereSizes: number[] = new Array(maxDepth + 1).fill(0);
    nodes.forEach((n) => {
      if (n.depth <= maxDepth) sphereSizes[n.depth]++;
    });

    // ====== Draw Cayley graph ======
    const cayleyCanvas = cayleyCanvasRef.current;
    if (cayleyCanvas) {
      const ctx = cayleyCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = isDark ? '#111827' : '#fafafa';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
        ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
        ctx.fill();
        ctx.restore();

        // Clip
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
        ctx.clip();

        // Draw edges
        nodes.forEach((node) => {
          if (node.parent === null) return;
          const parentNode = nodes[node.parent];
          const fromC = diskToCanvas(parentNode.pos, CX, CY, DISK_RADIUS);
          const toC = diskToCanvas(node.pos, CX, CY, DISK_RADIUS);
          const color = SPHERE_COLORS[Math.min(node.depth, SPHERE_COLORS.length - 1)];

          ctx.beginPath();
          ctx.moveTo(fromC.x, fromC.y);
          ctx.lineTo(toC.x, toC.y);
          ctx.strokeStyle = colorToCss(color);
          ctx.lineWidth = Math.max(0.5, 1.5 - node.depth * 0.15);
          ctx.globalAlpha = Math.max(0.25, 1 - node.depth * 0.12);
          ctx.stroke();
          ctx.globalAlpha = 1;
        });

        // Draw vertices colored by word distance
        nodes.forEach((node) => {
          const cp = diskToCanvas(node.pos, CX, CY, DISK_RADIUS);
          const color = SPHERE_COLORS[Math.min(node.depth, SPHERE_COLORS.length - 1)];
          const r = Math.max(1, 3.5 - node.depth * 0.35);

          ctx.beginPath();
          ctx.arc(cp.x, cp.y, r, 0, 2 * Math.PI);
          ctx.fillStyle = colorToCss(color);
          ctx.fill();
        });

        ctx.restore();
        drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

        // Title
        ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Cayley graph colored by word distance', CX, CANVAS_HEIGHT - 8);
      }
    }

    // ====== Draw growth graph ======
    const graphCanvas = graphCanvasRef.current;
    if (graphCanvas) {
      const ctx = graphCanvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = isDark ? '#111827' : '#fafafa';
      ctx.fillRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);

      const pad = { top: 30, right: 20, bottom: 40, left: 55 };
      const plotW = GRAPH_WIDTH - pad.left - pad.right;
      const plotH = GRAPH_HEIGHT - pad.top - pad.bottom;

      // Axes
      ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top);
      ctx.lineTo(pad.left, pad.top + plotH);
      ctx.lineTo(pad.left + plotW, pad.top + plotH);
      ctx.stroke();

      const maxCount = Math.max(...sphereSizes, 1);

      // Exponential growth reference line: 4 * 3^(n-1) for F_2
      const expValues = sphereSizes.map((_, n) =>
        n === 0 ? 1 : 4 * Math.pow(3, n - 1)
      );
      const maxExp = Math.max(...expValues.slice(0, maxDepth + 1));
      const yMax = Math.max(maxCount, maxExp) * 1.1;

      // Polynomial growth reference: (2n+1)^2 for Z^2
      const polyValues = sphereSizes.map((_, n) =>
        n === 0 ? 1 : 4 * n
      );

      // Grid lines
      ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
      ctx.lineWidth = 0.5;
      for (let i = 1; i <= 4; i++) {
        const y = pad.top + plotH - (plotH * i) / 4;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
        ctx.font = '9px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          Math.round((yMax * i) / 4).toString(),
          pad.left - 5,
          y + 3
        );
      }

      // Draw polynomial growth line (dashed)
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = isDark ? '#6b7280' : '#9ca3af';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let n = 0; n <= maxDepth; n++) {
        const x = pad.left + (n / maxDepth) * plotW;
        const y = pad.top + plotH - (polyValues[n] / yMax) * plotH;
        if (n === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Draw exponential reference (dotted)
      ctx.save();
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = isDark ? '#f472b6' : '#ec4899';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let n = 0; n <= maxDepth; n++) {
        const x = pad.left + (n / maxDepth) * plotW;
        const val = Math.min(expValues[n], yMax);
        const y = pad.top + plotH - (val / yMax) * plotH;
        if (n === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Draw actual sphere sizes as bars
      const barWidth = Math.max(4, (plotW / (maxDepth + 1)) * 0.6);
      for (let n = 0; n <= maxDepth; n++) {
        const x = pad.left + (n / maxDepth) * plotW - barWidth / 2;
        const barH = (sphereSizes[n] / yMax) * plotH;
        const y = pad.top + plotH - barH;
        const color = SPHERE_COLORS[Math.min(n, SPHERE_COLORS.length - 1)];

        ctx.fillStyle = colorToCss(color);
        ctx.fillRect(x, y, barWidth, barH);

        // Label
        ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          sphereSizes[n].toString(),
          x + barWidth / 2,
          y - 4
        );

        // X-axis label
        ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
        ctx.fillText(
          n.toString(),
          pad.left + (n / maxDepth) * plotW,
          pad.top + plotH + 14
        );
      }

      // Axis labels
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Word distance n', pad.left + plotW / 2, GRAPH_HEIGHT - 4);

      ctx.save();
      ctx.translate(12, pad.top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText('Sphere size |S(n)|', 0, 0);
      ctx.restore();

      // Title
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Growth rate comparison', GRAPH_WIDTH / 2, 16);

      // Legend
      const legendY = pad.top + 10;
      ctx.font = '9px sans-serif';

      ctx.fillStyle = isDark ? '#f472b6' : '#ec4899';
      ctx.textAlign = 'left';
      ctx.fillText('--- exponential (hyperbolic)', pad.left + 5, legendY);

      ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
      ctx.fillText('--- polynomial (Euclidean)', pad.left + 5, legendY + 14);
    }
  }, [maxDepth, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative overflow-hidden rounded-lg border border-border flex-1">
          <canvas
            ref={cayleyCanvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full"
            style={{ imageRendering: 'auto' }}
          />
        </div>
        <div className="relative overflow-hidden rounded-lg border border-border md:w-72">
          <canvas
            ref={graphCanvasRef}
            width={GRAPH_WIDTH}
            height={GRAPH_HEIGHT}
            className="w-full"
            style={{ imageRendering: 'auto' }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs font-medium text-foreground/80">
          Max Distance
        </label>
        <RangeInput
          min={2}
          max={7}
          step={1}
          value={maxDepth}
          onChange={(e) => setMaxDepth(parseInt(e.target.value))}
          className="w-36"
        />
        <span className="text-xs tabular-nums text-muted-foreground">
          {maxDepth}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Left: Cayley graph of F<sub>2</sub> with vertices colored by word
        distance. Right: the number of group elements at each distance n. The
        bars grow exponentially (~3<sup>n</sup>), matching the pink reference
        curve. The grey line shows polynomial growth for comparison (e.g.,
        Z<sup>2</sup>).
      </p>
    </div>
  );
}
