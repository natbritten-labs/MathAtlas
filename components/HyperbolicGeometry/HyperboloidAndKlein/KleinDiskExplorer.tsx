'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  kleinToPoincareDisk,
  poincareDiskGeodesic,
  drawGeodesicOnCanvas,
  drawDiskBoundary,
  diskToCanvas,
} from '@/lib/hyperbolic-geometry';
import type { KleinPoint, PoincareDiskPoint } from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const WIDTH = 700;
const HEIGHT = 380;
const PADDING = 30;
const GAP = 40;
const DISK_RADIUS = (WIDTH - GAP - PADDING * 2) / 4;
const LEFT_CX = PADDING + DISK_RADIUS;
const LEFT_CY = HEIGHT / 2;
const RIGHT_CX = WIDTH - PADDING - DISK_RADIUS;
const RIGHT_CY = HEIGHT / 2;

const GEODESIC_COLORS = [
  '#818cf8', '#a78bfa', '#c084fc', '#f472b6',
  '#fb923c', '#34d399', '#22d3ee', '#60a5fa',
];

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface StoredGeodesic {
  kleinP: KleinPoint;
  kleinQ: KleinPoint;
  poincareP: PoincareDiskPoint;
  poincareQ: PoincareDiskPoint;
  color: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function KleinDiskExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [geodesics, setGeodesics] = useState<StoredGeodesic[]>([]);
  const [pendingPoint, setPendingPoint] = useState<KleinPoint | null>(null);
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
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bg = isDark ? '#111827' : '#fafafa';
    const diskFill = isDark ? '#1e1b4b' : '#eef2ff';
    const kleinFill = isDark ? '#1a1a2e' : '#f0f4ff';
    const borderColor = isDark ? '#6366f1' : '#4f46e5';
    const textColor = isDark ? '#e2e8f0' : '#374151';
    const subtextColor = isDark ? '#9ca3af' : '#6b7280';

    // Clear
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Klein disk (left) ---
    ctx.save();
    ctx.beginPath();
    ctx.arc(LEFT_CX, LEFT_CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = kleinFill;
    ctx.fill();
    ctx.restore();
    drawDiskBoundary(ctx, LEFT_CX, LEFT_CY, DISK_RADIUS, borderColor);

    // Klein label
    ctx.fillStyle = textColor;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Klein Disk', LEFT_CX, PADDING - 10);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = subtextColor;
    ctx.fillText('straight geodesics, distorted angles', LEFT_CX, HEIGHT - 10);

    // --- Poincare disk (right) ---
    ctx.save();
    ctx.beginPath();
    ctx.arc(RIGHT_CX, RIGHT_CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = diskFill;
    ctx.fill();
    ctx.restore();
    drawDiskBoundary(ctx, RIGHT_CX, RIGHT_CY, DISK_RADIUS, borderColor);

    // Poincare label
    ctx.fillStyle = textColor;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Poincare Disk', RIGHT_CX, PADDING - 10);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = subtextColor;
    ctx.fillText('curved geodesics, preserved angles', RIGHT_CX, HEIGHT - 10);

    // --- Draw stored geodesics ---
    geodesics.forEach((g) => {
      // Klein: straight chord
      const kp1 = kleinToCanvasLeft(g.kleinP);
      const kp2 = kleinToCanvasLeft(g.kleinQ);
      ctx.save();
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(kp1.x, kp1.y);
      ctx.lineTo(kp2.x, kp2.y);
      ctx.stroke();
      ctx.restore();

      // Klein endpoints
      [kp1, kp2].forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = g.color;
        ctx.fill();
      });

      // Poincare: circular arc
      const pGeo = poincareDiskGeodesic(g.poincareP, g.poincareQ);
      ctx.save();
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 2;
      drawGeodesicOnCanvas(ctx, pGeo, RIGHT_CX, RIGHT_CY, DISK_RADIUS);
      ctx.restore();

      // Poincare endpoints
      const pp1 = diskToCanvas(g.poincareP, RIGHT_CX, RIGHT_CY, DISK_RADIUS);
      const pp2 = diskToCanvas(g.poincareQ, RIGHT_CX, RIGHT_CY, DISK_RADIUS);
      [pp1, pp2].forEach((pt) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, 2 * Math.PI);
        ctx.fillStyle = g.color;
        ctx.fill();
      });
    });

    // Draw pending point (in Klein disk)
    if (pendingPoint) {
      const pp = kleinToCanvasLeft(pendingPoint);
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Also show the point in the Poincare disk
      const poincarePt = kleinToPoincareDisk(pendingPoint);
      const ppR = diskToCanvas(poincarePt, RIGHT_CX, RIGHT_CY, DISK_RADIUS);
      ctx.beginPath();
      ctx.arc(ppR.x, ppR.y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = subtextColor;
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('click 2nd point', pp.x + 10, pp.y - 8);
    }

    // Arrow between disks
    const arrowY = HEIGHT / 2;
    const arrowX1 = LEFT_CX + DISK_RADIUS + 8;
    const arrowX2 = RIGHT_CX - DISK_RADIUS - 8;
    ctx.strokeStyle = subtextColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(arrowX1, arrowY);
    ctx.lineTo(arrowX2, arrowY);
    ctx.stroke();
    // Arrowheads
    ctx.beginPath();
    ctx.moveTo(arrowX2, arrowY);
    ctx.lineTo(arrowX2 - 6, arrowY - 4);
    ctx.lineTo(arrowX2 - 6, arrowY + 4);
    ctx.closePath();
    ctx.fillStyle = subtextColor;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(arrowX1, arrowY);
    ctx.lineTo(arrowX1 + 6, arrowY - 4);
    ctx.lineTo(arrowX1 + 6, arrowY + 4);
    ctx.closePath();
    ctx.fill();

    // Instructions
    ctx.fillStyle = subtextColor;
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      pendingPoint
        ? 'Click a second point in the Klein disk to complete the geodesic'
        : 'Click inside the Klein disk (left) to place a point',
      12,
      HEIGHT - 26,
    );
  }, [geodesics, pendingPoint, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  // -----------------------------------------------------------------------
  // Coordinate conversions (Klein model <-> canvas pixels)
  // -----------------------------------------------------------------------

  function kleinToCanvasLeft(k: KleinPoint): { x: number; y: number } {
    return {
      x: LEFT_CX + k.x * DISK_RADIUS,
      y: LEFT_CY - k.y * DISK_RADIUS,
    };
  }

  function canvasLeftToKlein(cx: number, cy: number): KleinPoint {
    return {
      x: (cx - LEFT_CX) / DISK_RADIUS,
      y: -(cy - LEFT_CY) / DISK_RADIUS,
    };
  }

  // -----------------------------------------------------------------------
  // Click handler
  // -----------------------------------------------------------------------

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      // Only accept clicks in the Klein disk
      const dx = px - LEFT_CX;
      const dy = py - LEFT_CY;
      if (dx * dx + dy * dy > DISK_RADIUS * DISK_RADIUS) return;

      const kleinPt = canvasLeftToKlein(px, py);
      const r2 = kleinPt.x * kleinPt.x + kleinPt.y * kleinPt.y;
      if (r2 >= 0.96) return; // small margin inside boundary

      if (!pendingPoint) {
        setPendingPoint(kleinPt);
      } else {
        const poincareP = kleinToPoincareDisk(pendingPoint);
        const poincareQ = kleinToPoincareDisk(kleinPt);
        const color = GEODESIC_COLORS[geodesics.length % GEODESIC_COLORS.length];
        setGeodesics((prev) => [
          ...prev,
          {
            kleinP: pendingPoint,
            kleinQ: kleinPt,
            poincareP,
            poincareQ,
            color,
          },
        ]);
        setPendingPoint(null);
      }
    },
    [pendingPoint, geodesics.length],
  );

  const handleClear = useCallback(() => {
    setGeodesics([]);
    setPendingPoint(null);
  }, []);

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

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
