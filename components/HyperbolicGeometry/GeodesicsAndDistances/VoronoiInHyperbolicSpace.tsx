'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskDistance,
  drawDiskBoundary,
  diskToCanvas,
  canvasToDisk,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_R = 240;

const SEED_COLORS = [
  [99, 102, 241],   // indigo
  [244, 114, 182],  // pink
  [52, 211, 153],   // emerald
  [251, 191, 36],   // amber
  [34, 211, 238],   // cyan
  [167, 139, 250],  // violet
  [251, 146, 60],   // orange
  [56, 189, 248],   // sky
  [232, 121, 249],  // fuchsia
  [163, 230, 53],   // lime
  [248, 113, 113],  // red
  [96, 165, 250],   // blue
];

// Reduced resolution for Voronoi sampling to keep it real-time
const VORONOI_SCALE = 3; // compute every 3rd pixel
const VORONOI_W = Math.ceil(WIDTH / VORONOI_SCALE);
const VORONOI_H = Math.ceil(HEIGHT / VORONOI_SCALE);

export function VoronoiInHyperbolicSpace() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const [seeds, setSeeds] = useState<PoincareDiskPoint[]>([]);
  const [isDark, setIsDark] = useState(false);
  const draggingRef = useRef<number | null>(null);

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
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // Create offscreen canvas for Voronoi computation
  useEffect(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = VORONOI_W;
    offscreen.height = VORONOI_H;
    offscreenRef.current = offscreen;
  }, []);

  // ----------------------------------------------------------------
  // Voronoi computation
  // ----------------------------------------------------------------
  const computeVoronoi = useCallback(() => {
    const offscreen = offscreenRef.current;
    if (!offscreen || seeds.length === 0) return;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.createImageData(VORONOI_W, VORONOI_H);
    const data = imageData.data;
    const bgColor = isDark ? [17, 24, 39] : [250, 250, 250];

    for (let py = 0; py < VORONOI_H; py++) {
      for (let px = 0; px < VORONOI_W; px++) {
        const canvasX = px * VORONOI_SCALE;
        const canvasY = py * VORONOI_SCALE;
        const diskPt = canvasToDisk(canvasX, canvasY, CX, CY, DISK_R);
        const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
        const idx = (py * VORONOI_W + px) * 4;

        if (r2 >= 0.98) {
          // Outside or on boundary
          data[idx] = bgColor[0];
          data[idx + 1] = bgColor[1];
          data[idx + 2] = bgColor[2];
          data[idx + 3] = 255;
          continue;
        }

        // Find nearest seed by hyperbolic distance
        let minDist = Infinity;
        let closest = 0;
        for (let s = 0; s < seeds.length; s++) {
          const d = poincareDiskDistance(diskPt, seeds[s]);
          if (d < minDist) {
            minDist = d;
            closest = s;
          }
        }

        const baseColor = SEED_COLORS[closest % SEED_COLORS.length];
        // Slight shading based on distance for depth
        const shade = Math.max(0.4, 1 - minDist * 0.08);
        if (isDark) {
          data[idx] = Math.round(baseColor[0] * shade * 0.5);
          data[idx + 1] = Math.round(baseColor[1] * shade * 0.5);
          data[idx + 2] = Math.round(baseColor[2] * shade * 0.5);
        } else {
          // Lighter version for light mode
          const mix = 0.3;
          data[idx] = Math.round(baseColor[0] * mix * shade + 255 * (1 - mix * shade));
          data[idx + 1] = Math.round(baseColor[1] * mix * shade + 255 * (1 - mix * shade));
          data[idx + 2] = Math.round(baseColor[2] * mix * shade + 255 * (1 - mix * shade));
        }
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }, [seeds, isDark]);

  // ----------------------------------------------------------------
  // Main draw
  // ----------------------------------------------------------------
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw Voronoi from offscreen
    if (seeds.length > 0 && offscreenRef.current) {
      computeVoronoi();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreenRef.current, 0, 0, WIDTH, HEIGHT);
    }

    // Disk interior (if no seeds)
    if (seeds.length === 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
      ctx.fill();
      ctx.restore();
    }

    // Boundary
    drawDiskBoundary(ctx, CX, CY, DISK_R, isDark ? '#6366f1' : '#4f46e5');

    // Draw seed points
    seeds.forEach((seed, idx) => {
      const cp = diskToCanvas(seed, CX, CY, DISK_R);
      const color = SEED_COLORS[idx % SEED_COLORS.length];

      // Outer ring
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 8, 0, 2 * Math.PI);
      ctx.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
      ctx.fill();
      ctx.strokeStyle = isDark ? '#111827' : '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner dot
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 3, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#111827' : '#fff';
      ctx.fill();
    });

    // Instructions
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      seeds.length === 0
        ? 'Click inside the disk to place seed points'
        : 'Click to add seeds. Drag existing seeds to reshape cells.',
      10,
      HEIGHT - 10
    );
  }, [seeds, isDark, computeVoronoi]);

  useEffect(() => {
    draw();
  }, [draw]);

  // ----------------------------------------------------------------
  // Interaction
  // ----------------------------------------------------------------
  const getCanvasPos = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { px: 0, py: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      return {
        px: (e.clientX - rect.left) * scaleX,
        py: (e.clientY - rect.top) * scaleY,
      };
    },
    []
  );

  const findSeedAt = useCallback(
    (px: number, py: number): number | null => {
      for (let i = 0; i < seeds.length; i++) {
        const cp = diskToCanvas(seeds[i], CX, CY, DISK_R);
        const dx = px - cp.x;
        const dy = py - cp.y;
        if (dx * dx + dy * dy <= 12 * 12) return i;
      }
      return null;
    },
    [seeds]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { px, py } = getCanvasPos(e);
      const hitIdx = findSeedAt(px, py);
      if (hitIdx !== null) {
        draggingRef.current = hitIdx;
        return;
      }
    },
    [getCanvasPos, findSeedAt]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (draggingRef.current === null) return;
      const { px, py } = getCanvasPos(e);
      const diskPt = canvasToDisk(px, py, CX, CY, DISK_R);
      const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
      if (r2 >= 0.96) return;

      setSeeds((prev) => {
        const next = [...prev];
        next[draggingRef.current!] = diskPt;
        return next;
      });
    },
    [getCanvasPos]
  );

  useTouchAsMouse(canvasRef, { held: () => draggingRef.current !== null });

  const handleMouseUp = useCallback(
    () => {
      if (draggingRef.current !== null) {
        draggingRef.current = null;
        return;
      }
    },
    []
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      // Only add a new seed if we weren't dragging
      if (draggingRef.current !== null) return;
      const { px, py } = getCanvasPos(e);

      // Check if clicking on existing seed
      if (findSeedAt(px, py) !== null) return;

      const diskPt = canvasToDisk(px, py, CX, CY, DISK_R);
      const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
      if (r2 >= 0.96) return;

      setSeeds((prev) => [...prev, diskPt]);
    },
    [getCanvasPos, findSeedAt]
  );

  const handleClear = useCallback(() => {
    setSeeds([]);
    draggingRef.current = null;
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onClick={handleClick}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            draggingRef.current = null;
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton onClick={handleClear}>
          Clear
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          {seeds.length} seed{seeds.length !== 1 ? 's' : ''} placed
        </span>
        {seeds.length > 0 && (
          <div className="flex items-center gap-1 ml-auto">
            {seeds.map((_, i) => (
              <span
                key={i}
                className="inline-block w-3 h-3 rounded-full"
                style={{
                  backgroundColor: `rgb(${SEED_COLORS[i % SEED_COLORS.length].join(',')})`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
