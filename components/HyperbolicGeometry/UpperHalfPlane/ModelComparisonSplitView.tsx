'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskToUpperHalfPlane,
  upperHalfPlaneToPoincareDisk,
  poincareDiskGeodesic,
  upperHalfPlaneGeodesic,
  samplePoincareDiskGeodesic,
  type PoincareDiskPoint,
  type UpperHalfPlanePoint,
} from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 420;
const HALF_W = WIDTH / 2;
const DIVIDER = 2;

// --- Poincare disk (left) ---
const DISK_CX = HALF_W / 2;
const DISK_CY = HEIGHT / 2;
const DISK_R = Math.min(HALF_W, HEIGHT) / 2 - 20;

// --- Upper half-plane (right) ---
const UHP_X_MIN = -4;
const UHP_X_MAX = 4;
const UHP_Y_MAX = 5;
const UHP_ORIGIN_X = HALF_W + DIVIDER;

function diskToCanvas(p: PoincareDiskPoint): [number, number] {
  return [DISK_CX + p.x * DISK_R, DISK_CY - p.y * DISK_R];
}

function canvasToDisk(cx: number, cy: number): PoincareDiskPoint {
  return {
    x: (cx - DISK_CX) / DISK_R,
    y: -(cy - DISK_CY) / DISK_R,
  };
}

function uhpToCanvas(p: UpperHalfPlanePoint): [number, number] {
  const px =
    UHP_ORIGIN_X +
    ((p.x - UHP_X_MIN) / (UHP_X_MAX - UHP_X_MIN)) * (HALF_W - DIVIDER);
  const py = HEIGHT - (p.y / UHP_Y_MAX) * HEIGHT;
  return [px, py];
}

function canvasToUHP(cx: number, cy: number): UpperHalfPlanePoint {
  const x =
    UHP_X_MIN +
    ((cx - UHP_ORIGIN_X) / (HALF_W - DIVIDER)) * (UHP_X_MAX - UHP_X_MIN);
  const y = ((HEIGHT - cy) / HEIGHT) * UHP_Y_MAX;
  return { x, y: Math.max(0.01, y) };
}

const POINT_COLORS = [
  '#f87171', '#34d399', '#60a5fa', '#fbbf24',
  '#a78bfa', '#f472b6',
];

interface DiskPtPair {
  p: PoincareDiskPoint;
  q: PoincareDiskPoint;
  color: string;
}

export function ModelComparisonSplitView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pairs, setPairs] = useState<DiskPtPair[]>([]);
  const [pendingDisk, setPendingDisk] = useState<PoincareDiskPoint | null>(null);
  const [mouseInfo, setMouseInfo] = useState<{
    disk: PoincareDiskPoint;
    uhp: UpperHalfPlanePoint;
  } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // --- Background ---
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Divider ---
    ctx.fillStyle = '#374151';
    ctx.fillRect(HALF_W - DIVIDER / 2, 0, DIVIDER, HEIGHT);

    // --- Left: Poincare disk ---
    // Disk boundary
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle fill
    ctx.fillStyle = 'rgba(79, 70, 229, 0.04)';
    ctx.fill();

    // Label
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Poincare Disk', DISK_CX, 18);
    ctx.textAlign = 'left';

    // --- Right: Upper half-plane ---
    // Boundary
    const [, uhpBoundaryY] = uhpToCanvas({ x: 0, y: 0 });
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(UHP_ORIGIN_X, uhpBoundaryY);
    ctx.lineTo(WIDTH, uhpBoundaryY);
    ctx.stroke();

    // Label
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Upper Half-Plane', UHP_ORIGIN_X + (HALF_W - DIVIDER) / 2, 18);
    ctx.textAlign = 'left';

    // --- Faint grids for UHP ---
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 0.5;
    for (let yVal = 1; yVal < UHP_Y_MAX; yVal++) {
      const [, gy] = uhpToCanvas({ x: 0, y: yVal });
      ctx.beginPath();
      ctx.moveTo(UHP_ORIGIN_X, gy);
      ctx.lineTo(WIDTH, gy);
      ctx.stroke();
    }

    // --- Draw geodesic pairs ---
    pairs.forEach(({ p, q, color }) => {
      // Left: Poincare disk geodesic
      const diskGeo = poincareDiskGeodesic(p, q);
      const samples = samplePoincareDiskGeodesic(diskGeo, 60);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      samples.forEach((s, i) => {
        const [sx, sy] = diskToCanvas(s);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();

      // Endpoint dots (disk)
      [p, q].forEach((pt) => {
        const [px, py] = diskToCanvas(pt);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      // Right: corresponding UHP geodesic
      const pUHP = poincareDiskToUpperHalfPlane(p);
      const qUHP = poincareDiskToUpperHalfPlane(q);

      // Only draw if both points are in valid UHP range
      if (pUHP.y > 0.001 && qUHP.y > 0.001) {
        const uhpGeo = upperHalfPlaneGeodesic(pUHP, qUHP);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;

        if (uhpGeo.isVertical) {
          const [vx] = uhpToCanvas(pUHP);
          const [, topY] = uhpToCanvas({ x: pUHP.x, y: UHP_Y_MAX });
          const [, botY] = uhpToCanvas({ x: pUHP.x, y: 0.01 });
          ctx.beginPath();
          ctx.moveTo(vx, topY);
          ctx.lineTo(vx, botY);
          ctx.stroke();
        } else {
          const xc = uhpGeo.semicircleCenter!;
          const r = uhpGeo.semicircleRadius;
          const [ccx] = uhpToCanvas({ x: xc, y: 0 });
          const rPixels =
            (r / (UHP_X_MAX - UHP_X_MIN)) * (HALF_W - DIVIDER);

          ctx.beginPath();
          ctx.arc(ccx, uhpBoundaryY, rPixels, -Math.PI, 0, false);
          ctx.stroke();
        }

        // Endpoint dots (UHP)
        [pUHP, qUHP].forEach((pt) => {
          const [px, py] = uhpToCanvas(pt);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    });

    // --- Pending point ---
    if (pendingDisk) {
      const [px, py] = diskToCanvas(pendingDisk);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = POINT_COLORS[pairs.length % POINT_COLORS.length];
      ctx.lineWidth = 2;
      ctx.stroke();

      // Corresponding UHP point
      const uhpPt = poincareDiskToUpperHalfPlane(pendingDisk);
      if (uhpPt.y > 0.001) {
        const [ux, uy] = uhpToCanvas(uhpPt);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(ux, uy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = POINT_COLORS[pairs.length % POINT_COLORS.length];
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // --- Coordinate display ---
    if (mouseInfo) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.beginPath();
      ctx.roundRect(8, HEIGHT - 50, 320, 42, 6);
      ctx.fill();
      ctx.font = '11px monospace';
      ctx.fillStyle = '#818cf8';
      ctx.fillText(
        `Disk: (${mouseInfo.disk.x.toFixed(3)}, ${mouseInfo.disk.y.toFixed(3)})`,
        16,
        HEIGHT - 32,
      );
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(
        `UHP:  (${mouseInfo.uhp.x.toFixed(3)}, ${mouseInfo.uhp.y.toFixed(3)})`,
        16,
        HEIGHT - 16,
      );
    }

    // --- Instructions ---
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(WIDTH - 260, HEIGHT - 34, 252, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(
      pendingDisk ? 'Click second point in either view' : 'Click to place points in either view',
      WIDTH - 252,
      HEIGHT - 16,
    );
  }, [pairs, pendingDisk, mouseInfo]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;

      let diskPt: PoincareDiskPoint;

      if (cx < HALF_W) {
        // Clicked in Poincare disk
        diskPt = canvasToDisk(cx, cy);
        const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
        if (r2 >= 0.95) return; // too close to boundary
      } else {
        // Clicked in UHP
        const uhpPt = canvasToUHP(cx, cy);
        if (uhpPt.y < 0.05) return;
        diskPt = upperHalfPlaneToPoincareDisk(uhpPt);
        const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
        if (r2 >= 0.999) return;
      }

      if (!pendingDisk) {
        setPendingDisk(diskPt);
      } else {
        const color = POINT_COLORS[pairs.length % POINT_COLORS.length];
        setPairs((prev) => [...prev, { p: pendingDisk, q: diskPt, color }]);
        setPendingDisk(null);
      }
    },
    [pendingDisk, pairs.length],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;

      let disk: PoincareDiskPoint;
      let uhp: UpperHalfPlanePoint;

      if (cx < HALF_W) {
        disk = canvasToDisk(cx, cy);
        uhp = poincareDiskToUpperHalfPlane(disk);
      } else {
        uhp = canvasToUHP(cx, cy);
        disk = upperHalfPlaneToPoincareDisk(uhp);
      }

      setMouseInfo({ disk, uhp });
    },
    [],
  );

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onClick={handleClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setMouseInfo(null)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton
          onClick={() => {
            setPairs([]);
            setPendingDisk(null);
          }}
        >
          Clear All
        </ActionButton>
        <ActionButton onClick={() => setPendingDisk(null)}>
          Cancel Point
        </ActionButton>
        <span className="text-xs text-gray-500">
          {pairs.length} geodesic{pairs.length !== 1 ? 's' : ''} &middot;
          Connected by Cayley transform w = i(1+z)/(1-z)
        </span>
      </div>
    </div>
  );
}
