'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskGeodesic,
  drawGeodesicOnCanvas,
  drawDiskBoundary,
  diskToCanvas,
  canvasToDisk,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint, PoincareDiskGeodesic } from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';

interface StoredGeodesic {
  p: PoincareDiskPoint;
  q: PoincareDiskPoint;
  geodesic: PoincareDiskGeodesic;
  color: string;
}

const GEODESIC_COLORS = [
  '#818cf8', '#a78bfa', '#c084fc', '#f472b6',
  '#fb923c', '#34d399', '#22d3ee', '#60a5fa',
];

const WIDTH = 700;
const HEIGHT = 550;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 220;

export function PoincareDiskGeodesicDrawer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [geodesics, setGeodesics] = useState<StoredGeodesic[]>([]);
  const [pendingPoint, setPendingPoint] = useState<PoincareDiskPoint | null>(null);
  const [isDark, setIsDark] = useState(false);

  // Detect dark mode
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

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    // Draw boundary
    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    // Draw all geodesics
    geodesics.forEach((g) => {
      ctx.save();
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 2;
      drawGeodesicOnCanvas(ctx, g.geodesic, CX, CY, DISK_RADIUS);
      ctx.restore();

      // Draw endpoints as small circles
      const p1 = diskToCanvas(g.p, CX, CY, DISK_RADIUS);
      const p2 = diskToCanvas(g.q, CX, CY, DISK_RADIUS);
      [p1, p2].forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = g.color;
        ctx.fill();
        ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });

    // Draw pending point
    if (pendingPoint) {
      const pp = diskToCanvas(pendingPoint, CX, CY, DISK_RADIUS);
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = isDark ? '#e2e8f0' : '#374151';
      ctx.font = '12px monospace';
      ctx.fillText('click 2nd point', pp.x + 10, pp.y - 8);
    }

    // Instructions
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.fillText(
      pendingPoint
        ? 'Click a second point to complete the geodesic'
        : 'Click inside the disk to place a point',
      12,
      HEIGHT - 12
    );
  }, [geodesics, pendingPoint, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      const diskPt = canvasToDisk(px, py, CX, CY, DISK_RADIUS);

      // Check if point is inside the disk (with small margin)
      const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
      if (r2 >= 0.98) return;

      if (!pendingPoint) {
        setPendingPoint(diskPt);
      } else {
        // Compute geodesic between pending and new point
        const geo = poincareDiskGeodesic(pendingPoint, diskPt);
        const color = GEODESIC_COLORS[geodesics.length % GEODESIC_COLORS.length];
        setGeodesics((prev) => [
          ...prev,
          { p: pendingPoint, q: diskPt, geodesic: geo, color },
        ]);
        setPendingPoint(null);
      }
    },
    [pendingPoint, geodesics.length]
  );

  const handleClear = useCallback(() => {
    setGeodesics([]);
    setPendingPoint(null);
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
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton onClick={handleClear}>
          Clear
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          {geodesics.length} geodesic{geodesics.length !== 1 ? 's' : ''} drawn
        </span>
        {pendingPoint && (
          <ActionButton onClick={() => setPendingPoint(null)}>
            Cancel Pending Point
          </ActionButton>
        )}
      </div>
    </div>
  );
}
