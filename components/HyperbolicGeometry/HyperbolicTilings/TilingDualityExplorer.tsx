'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  generateTiling,
  generateDualTiling,
  isHyperbolicTiling,
} from '@/lib/hyperbolic-geometry';
import {
  drawTileOnCanvas,
  drawDiskBoundary,
} from '@/lib/hyperbolic-geometry';
import type { Color } from '@/lib/hyperbolic-geometry';
import { RangeInput } from '@/components/shared/DemoControls';

type ViewMode = 'original' | 'dual' | 'both';

const ORIGINAL_COLORS: [Color, Color] = [
  { r: 99, g: 102, b: 241 },   // indigo-500
  { r: 165, g: 180, b: 252 },  // indigo-300
];

const DUAL_COLORS: [Color, Color] = [
  { r: 139, g: 92, b: 246 },   // violet-500
  { r: 196, g: 181, b: 253 },  // violet-300
];

const WIDTH = 600;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 270;

export function TilingDualityExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(5);
  const [q, setQ] = useState(4);
  const [viewMode, setViewMode] = useState<ViewMode>('original');
  const [maxDepth, setMaxDepth] = useState(4);

  const valid = isHyperbolicTiling(p, q);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Disk fill
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fill();

    if (!valid) {
      ctx.fillStyle = isDark ? '#ef4444' : '#dc2626';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `{${p},${q}} is not a valid hyperbolic tiling`,
        CX,
        CY,
      );
      drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#4338ca' : '#6366f1');
      return;
    }

    // Generate original tiling
    const tiles = generateTiling(p, q, maxDepth, 3000);

    // Draw original tiling
    if (viewMode === 'original' || viewMode === 'both') {
      const alpha = viewMode === 'both' ? 0.6 : 1.0;
      tiles.forEach((tile) => {
        const baseColor = ORIGINAL_COLORS[tile.colorIndex % 2];
        const color: Color = {
          r: Math.round(baseColor.r * alpha + (isDark ? 30 : 249) * (1 - alpha)),
          g: Math.round(baseColor.g * alpha + (isDark ? 24 : 250) * (1 - alpha)),
          b: Math.round(baseColor.b * alpha + (isDark ? 75 : 251) * (1 - alpha)),
        };
        drawTileOnCanvas(
          ctx,
          tile.vertices,
          CX,
          CY,
          DISK_RADIUS,
          color,
          isDark ? '#312e81' : '#4338ca',
        );
      });
    }

    // Draw dual tiling
    if (viewMode === 'dual' || viewMode === 'both') {
      const dualTiles = generateDualTiling(tiles, p, q);
      const alpha = viewMode === 'both' ? 0.5 : 1.0;
      dualTiles.forEach((tile) => {
        const baseColor = DUAL_COLORS[tile.colorIndex % 2];
        const color: Color = {
          r: Math.round(baseColor.r * alpha + (isDark ? 30 : 249) * (1 - alpha)),
          g: Math.round(baseColor.g * alpha + (isDark ? 24 : 250) * (1 - alpha)),
          b: Math.round(baseColor.b * alpha + (isDark ? 75 : 251) * (1 - alpha)),
        };
        drawTileOnCanvas(
          ctx,
          tile.vertices,
          CX,
          CY,
          DISK_RADIUS,
          color,
          isDark ? '#5b21b6' : '#7c3aed',
        );
      });
    }

    // Disk boundary
    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#4338ca' : '#6366f1');
  }, [p, q, viewMode, maxDepth, valid]);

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

  // Dropdown options for p and q
  const pOptions = [3, 4, 5, 6, 7, 8, 9, 10];
  const qOptions = pOptions.filter((qv) => isHyperbolicTiling(p, qv));

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ maxWidth: WIDTH }}
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            p (sides)
          </label>
          <select
            value={p}
            onChange={(e) => {
              const newP = Number(e.target.value);
              setP(newP);
              // Adjust q if needed
              if (!isHyperbolicTiling(newP, q)) {
                const minQ = pOptions.find((qv) => isHyperbolicTiling(newP, qv));
                if (minQ) setQ(minQ);
              }
            }}
            className="w-full rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm"
          >
            {pOptions.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            q (at vertex)
          </label>
          <select
            value={q}
            onChange={(e) => setQ(Number(e.target.value))}
            className="w-full rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm"
          >
            {qOptions.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            View
          </label>
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as ViewMode)}
            className="w-full rounded-md border border-border bg-card text-foreground px-3 py-1.5 text-sm"
          >
            <option value="original">Original {'{' + p + ',' + q + '}'}</option>
            <option value="dual">Dual {'{' + q + ',' + p + '}'}</option>
            <option value="both">Both overlaid</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Depth: {maxDepth}
          </label>
          <RangeInput
            min={2}
            max={6}
            step={1}
            value={maxDepth}
            onChange={(e) => setMaxDepth(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-indigo-500 inline-block" />
          Original {'{' + p + ',' + q + '}'}
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-violet-500 inline-block" />
          Dual {'{' + q + ',' + p + '}'}
        </div>
      </div>
    </div>
  );
}
