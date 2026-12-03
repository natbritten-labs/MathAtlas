'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { generateCoxeterTiling } from '@/lib/hyperbolic-geometry/tessellations';
import {
  drawDiskBoundary,
  diskToCanvas,
  colorToCss,
} from '@/lib/hyperbolic-geometry/visualization';
import { RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 240;

// Kaleidoscopic alternating colors
const PALETTE_A = [
  { r: 99, g: 102, b: 241 },   // indigo
  { r: 168, g: 85, b: 247 },   // purple
  { r: 59, g: 130, b: 246 },   // blue
  { r: 139, g: 92, b: 246 },   // violet
];

const PALETTE_B = [
  { r: 199, g: 210, b: 254 },  // indigo light
  { r: 233, g: 213, b: 255 },  // purple light
  { r: 191, g: 219, b: 254 },  // blue light
  { r: 221, g: 214, b: 254 },  // violet light
];

const PQR_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12];

function isHyperbolicTriangleGroup(p: number, q: number, r: number): boolean {
  return 1 / p + 1 / q + 1 / r < 1;
}

export function TriangleGroupVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(3);
  const [q, setQ] = useState(7);
  const [r, setR] = useState(2);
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

    const isValid = isHyperbolicTriangleGroup(p, q, r);

    if (!isValid) {
      ctx.fillStyle = isDark ? '#ef4444' : '#dc2626';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `1/${p} + 1/${q} + 1/${r} = ${(1 / p + 1 / q + 1 / r).toFixed(3)} ≥ 1 (not hyperbolic)`,
        CX,
        CY
      );
      drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');
      return;
    }

    // Generate tiling
    const { triangles, reflectionCount } = generateCoxeterTiling(
      p,
      q,
      r,
      maxDepth
    );

    // Clip to disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.clip();

    // Draw triangles with alternating kaleidoscopic colors
    triangles.forEach((tri, idx) => {
      const count = reflectionCount[idx];
      const isEven = count % 2 === 0;
      const palette = isEven ? PALETTE_A : PALETTE_B;
      const colorIdx = count % palette.length;
      const baseColor = palette[colorIdx];

      // Dim based on depth for visual depth
      const depthFade = Math.max(0.3, 1 - count / (maxDepth * 1.5));
      const color = {
        r: Math.round(baseColor.r * depthFade),
        g: Math.round(baseColor.g * depthFade),
        b: Math.round(baseColor.b * depthFade),
      };

      ctx.beginPath();
      tri.vertices.forEach((v, i) => {
        const cp = diskToCanvas(v, CX, CY, DISK_RADIUS);
        if (i === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
      ctx.closePath();
      ctx.fillStyle = colorToCss(color);
      ctx.fill();
      ctx.strokeStyle = isDark
        ? 'rgba(255,255,255,0.08)'
        : 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    });

    ctx.restore();

    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Info text
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Triangle group (${p}, ${q}, ${r}) | ${triangles.length} triangles | depth ${maxDepth}`,
      12,
      HEIGHT - 12
    );
  }, [p, q, r, maxDepth, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  const isValid = isHyperbolicTriangleGroup(p, q, r);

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
        {['p', 'q', 'r'].map((label) => {
          const value = label === 'p' ? p : label === 'q' ? q : r;
          const setter = label === 'p' ? setP : label === 'q' ? setQ : setR;
          return (
            <div key={label} className="flex items-center gap-2">
              <label className="text-xs font-medium text-foreground/80">
                {label}
              </label>
              <select
                value={value}
                onChange={(e) => setter(parseInt(e.target.value))}
                className="rounded border border-border bg-card text-foreground/80 text-xs px-2 py-1"
              >
                {PQR_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          );
        })}

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-foreground/80">
            Depth
          </label>
          <RangeInput
            min={1}
            max={8}
            step={1}
            value={maxDepth}
            onChange={(e) => setMaxDepth(parseInt(e.target.value))}
            className="w-28"
          />
          <span className="text-xs tabular-nums text-muted-foreground">
            {maxDepth}
          </span>
        </div>

        <span
          className={`text-xs font-medium px-2 py-0.5 rounded ${
            isValid
              ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
              : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
          }`}
        >
          1/{p} + 1/{q} + 1/{r} ={' '}
          {(1 / p + 1 / q + 1 / r).toFixed(3)}
          {isValid ? ' < 1' : ' (not hyperbolic)'}
        </span>
      </div>
    </div>
  );
}
