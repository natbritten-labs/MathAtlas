'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { generateTiling } from '@/lib/hyperbolic-geometry/tessellations';
import {
  drawDiskBoundary,
  drawTileOnCanvas,
} from '@/lib/hyperbolic-geometry/visualization';
import type { Color } from '@/lib/hyperbolic-geometry/types';
import { RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 240;

// Alternating color pairs for a rich visual
const COLOR_PAIRS: [Color, Color][] = [
  [{ r: 99, g: 102, b: 241 }, { r: 199, g: 210, b: 254 }],   // indigo
  [{ r: 168, g: 85, b: 247 }, { r: 233, g: 213, b: 255 }],   // purple
  [{ r: 59, g: 130, b: 246 }, { r: 191, g: 219, b: 254 }],   // blue
];

export function FundamentalDomainPacker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [maxDepth, setMaxDepth] = useState(4);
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

    // Generate {8, 8} tiling (octagonal fundamental domains)
    // The genus-2 fundamental octagon has corner angles 2*pi/8, i.e. 8 octagons
    // meet at each vertex — that is the {8,8} tiling, not {8,3}
    const tiles = generateTiling(8, 8, maxDepth, 3000);

    // Clip to disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.clip();

    // Draw tiles
    tiles.forEach((tile) => {
      // Alternating color based on colorIndex, with depth-based dimming
      const pairIdx = tile.depth % COLOR_PAIRS.length;
      const baseColor = COLOR_PAIRS[pairIdx][tile.colorIndex % 2];

      // Dim with depth
      const depthFade = Math.max(0.4, 1 - tile.depth / (maxDepth * 1.8));
      const color: Color = {
        r: Math.round(baseColor.r * depthFade),
        g: Math.round(baseColor.g * depthFade),
        b: Math.round(baseColor.b * depthFade),
      };

      drawTileOnCanvas(
        ctx,
        tile.vertices,
        CX,
        CY,
        DISK_RADIUS,
        color,
        isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.15)',
        20
      );
    });

    ctx.restore();

    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Highlight the central tile
    if (tiles.length > 0) {
      const central = tiles[0];
      drawTileOnCanvas(
        ctx,
        central.vertices,
        CX,
        CY,
        DISK_RADIUS,
        { r: 251, g: 191, b: 36 }, // amber highlight
        isDark ? '#fbbf24' : '#d97706',
        20
      );
    }

    // Info text
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `{8, 8} tiling | ${tiles.length} octagons | depth ${maxDepth} | central domain highlighted`,
      12,
      HEIGHT - 12
    );
  }, [maxDepth, isDark]);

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
          min={1}
          max={6}
          step={1}
          value={maxDepth}
          onChange={(e) => setMaxDepth(parseInt(e.target.value))}
          className="w-36"
        />
        <span className="text-xs tabular-nums text-muted-foreground">
          {maxDepth}
        </span>

        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-3 rounded-sm bg-amber-400" />
          Central fundamental domain
        </span>
      </div>
    </div>
  );
}
