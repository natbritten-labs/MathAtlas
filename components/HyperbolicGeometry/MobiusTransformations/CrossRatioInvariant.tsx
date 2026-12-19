'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  crossRatio,
  rotationAboutOrigin,
  applyMobiusToPoint,
  complex,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint, Complex } from '@/lib/hyperbolic-geometry';
import {
  diskToCanvas,
  canvasToDisk,
  drawDiskBoundary,
} from '@/lib/hyperbolic-geometry/visualization';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 600;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_R = 250;

const POINT_COLORS = ['#ef4444', '#22c55e', '#3b82f6', '#f59e0b'];
const POINT_LABELS = ['z\u2081', 'z\u2082', 'z\u2083', 'z\u2084'];

const DEFAULT_POINTS: PoincareDiskPoint[] = [
  { x: 0.3, y: 0.4 },
  { x: -0.2, y: 0.3 },
  { x: -0.4, y: -0.2 },
  { x: 0.2, y: -0.5 },
];

function formatComplex(z: Complex): string {
  const re = z.re.toFixed(4);
  const im = z.im >= 0 ? `+${z.im.toFixed(4)}i` : `${z.im.toFixed(4)}i`;
  return `${re}${im}`;
}

export function CrossRatioInvariant() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [basePoints, setBasePoints] = useState<PoincareDiskPoint[]>(DEFAULT_POINTS);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(false);

  // Detect dark mode
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mq.matches || document.documentElement.classList.contains('dark'));
    const handler = () =>
      setIsDark(mq.matches || document.documentElement.classList.contains('dark'));
    mq.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(
        mq.matches || document.documentElement.classList.contains('dark'),
      );
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mq.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // Compute the rotated points and cross-ratios
  const rotationMatrix = rotationAboutOrigin(rotationAngle);
  const displayPoints = basePoints.map((p) =>
    applyMobiusToPoint(rotationMatrix, p),
  );

  const baseComplexPoints = basePoints.map(complex.fromPoint);
  const baseCR = crossRatio(
    baseComplexPoints[0],
    baseComplexPoints[1],
    baseComplexPoints[2],
    baseComplexPoints[3],
  );

  const displayComplexPoints = displayPoints.map(complex.fromPoint);
  const displayCR = crossRatio(
    displayComplexPoints[0],
    displayComplexPoints[1],
    displayComplexPoints[2],
    displayComplexPoints[3],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgColor = isDark ? '#1f2937' : '#ffffff';
    const diskBg = isDark ? '#111827' : '#f9fafb';
    const borderColor = isDark ? '#4b5563' : '#d1d5db';
    const textColor = isDark ? '#e5e7eb' : '#1f2937';
    const subTextColor = isDark ? '#9ca3af' : '#6b7280';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Disk background
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
    ctx.fillStyle = diskBg;
    ctx.fill();
    ctx.restore();

    drawDiskBoundary(ctx, CX, CY, DISK_R, borderColor);

    // Origin
    ctx.beginPath();
    ctx.arc(CX, CY, 2, 0, 2 * Math.PI);
    ctx.fillStyle = subTextColor;
    ctx.fill();

    // Clip to disk for drawing connections
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
    ctx.clip();

    // Draw quadrilateral connecting the 4 points
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const cp = diskToCanvas(displayPoints[i], CX, CY, DISK_R);
      if (i === 0) ctx.moveTo(cp.x, cp.y);
      else ctx.lineTo(cp.x, cp.y);
    }
    ctx.closePath();
    ctx.strokeStyle = isDark
      ? 'rgba(148, 163, 184, 0.3)'
      : 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw diagonals (cross-ratio involves these)
    const cp0 = diskToCanvas(displayPoints[0], CX, CY, DISK_R);
    const cp2 = diskToCanvas(displayPoints[2], CX, CY, DISK_R);
    const cp1 = diskToCanvas(displayPoints[1], CX, CY, DISK_R);
    const cp3 = diskToCanvas(displayPoints[3], CX, CY, DISK_R);

    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = isDark
      ? 'rgba(168, 162, 158, 0.25)'
      : 'rgba(120, 113, 108, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cp0.x, cp0.y);
    ctx.lineTo(cp2.x, cp2.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cp1.x, cp1.y);
    ctx.lineTo(cp3.x, cp3.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();

    // Draw points
    for (let i = 0; i < 4; i++) {
      const cp = diskToCanvas(displayPoints[i], CX, CY, DISK_R);

      // Outer ring for draggable indication
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 10, 0, 2 * Math.PI);
      ctx.strokeStyle = `${POINT_COLORS[i]}40`;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Point
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 7, 0, 2 * Math.PI);
      ctx.fillStyle = POINT_COLORS[i];
      ctx.fill();
      ctx.strokeStyle = bgColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = POINT_COLORS[i];
      ctx.font = 'bold 13px monospace';
      ctx.fillText(POINT_LABELS[i], cp.x + 14, cp.y - 6);
    }

    // Info box
    const boxW = 260;
    const boxH = 100;
    const boxX = 12;
    const boxY = 12;

    ctx.fillStyle = isDark ? 'rgba(17, 24, 39, 0.9)' : 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = textColor;
    ctx.fillText('Cross-Ratio (z\u2081,z\u2082;z\u2083,z\u2084)', boxX + 10, boxY + 18);

    ctx.font = '11px monospace';
    ctx.fillStyle = isDark ? '#a5b4fc' : '#4f46e5';
    ctx.fillText(`Base:    ${formatComplex(baseCR)}`, boxX + 10, boxY + 38);
    ctx.fillText(`Current: ${formatComplex(displayCR)}`, boxX + 10, boxY + 56);

    ctx.fillStyle = isDark ? '#c4b5fd' : '#7c3aed';
    ctx.fillText(
      `|CR| = ${complex.abs(displayCR).toFixed(6)}`,
      boxX + 10,
      boxY + 76,
    );

    // Invariance indicator
    const diff = complex.abs(complex.sub(baseCR, displayCR));
    const isInvariant = diff < 0.001;
    ctx.fillStyle = isInvariant
      ? isDark
        ? '#34d399'
        : '#059669'
      : isDark
        ? '#f87171'
        : '#dc2626';
    ctx.fillText(
      isInvariant ? '\u2713 Invariant' : `\u0394 = ${diff.toFixed(6)}`,
      boxX + 10,
      boxY + 94,
    );

    // Rotation angle label
    ctx.fillStyle = subTextColor;
    ctx.font = '11px monospace';
    const angleDeg = (rotationAngle * 180) / Math.PI;
    ctx.fillText(
      `Rotation: ${angleDeg.toFixed(1)}\u00B0`,
      14,
      HEIGHT - 14,
    );
  }, [basePoints, displayPoints, baseCR, displayCR, rotationAngle, isDark]);

  useEffect(() => {
    draw();
  }, [draw]);

  const getMouseDiskPoint = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): PoincareDiskPoint | null => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const p = canvasToDisk(px, py, CX, CY, DISK_R);
      const r2 = p.x * p.x + p.y * p.y;
      if (r2 >= 0.95) {
        const scale = 0.94 / Math.sqrt(r2);
        return { x: p.x * scale, y: p.y * scale };
      }
      return p;
    },
    [],
  );

  const findNearestPoint = useCallback(
    (mousePoint: PoincareDiskPoint): number | null => {
      const threshold = 0.08; // in disk coordinates
      let minDist = Infinity;
      let nearest: number | null = null;

      for (let i = 0; i < displayPoints.length; i++) {
        const dp = displayPoints[i];
        const dx = mousePoint.x - dp.x;
        const dy = mousePoint.y - dp.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < threshold && dist < minDist) {
          minDist = dist;
          nearest = i;
        }
      }
      return nearest;
    },
    [displayPoints],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const p = getMouseDiskPoint(e);
      if (!p) return;
      const nearest = findNearestPoint(p);
      if (nearest !== null) {
        setDragIndex(nearest);
      }
    },
    [getMouseDiskPoint, findNearestPoint],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (dragIndex === null) return;
      const p = getMouseDiskPoint(e);
      if (!p) return;

      // We need to reverse the rotation to get the base point
      // displayPoint = rotation(basePoint), so basePoint = rotation^{-1}(displayPoint)
      const invRotation = rotationAboutOrigin(-rotationAngle);
      const newBase = applyMobiusToPoint(invRotation, p);

      setBasePoints((prev) => {
        const next = [...prev];
        next[dragIndex] = newBase;
        return next;
      });
    },
    [dragIndex, getMouseDiskPoint, rotationAngle],
  );

  useTouchAsMouse(canvasRef, { held: () => dragIndex !== null });

  const handleMouseUp = useCallback(() => {
    setDragIndex(null);
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-border">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-grab active:cursor-grabbing"
          style={{ imageRendering: 'auto' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <span className="font-mono text-module">
            Rotation: {((rotationAngle * 180) / Math.PI).toFixed(1)}&deg;
          </span>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={rotationAngle}
            onChange={(e) => setRotationAngle(parseFloat(e.target.value))}
            className="w-48"
          />
        </label>
        <ActionButton
          onClick={() => {
            setBasePoints(DEFAULT_POINTS);
            setRotationAngle(0);
          }}
        >
          Reset
        </ActionButton>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs font-mono">
        {displayPoints.map((p, i) => (
          <div
            key={i}
            className="rounded bg-muted/50 px-2 py-1 border border-gray-200 dark:border-gray-700/50"
          >
            <span style={{ color: POINT_COLORS[i] }} className="font-bold">
              {POINT_LABELS[i]}
            </span>
            <br />
            <span className="text-foreground/80">
              ({p.x.toFixed(3)}, {p.y.toFixed(3)})
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 text-xs font-mono text-foreground/80">
        <span>
          CR = {formatComplex(displayCR)}
        </span>
        <span>
          |CR| = {complex.abs(displayCR).toFixed(6)}
        </span>
        <span className="text-muted-foreground">
          Drag points or sweep the rotation slider &mdash; the cross-ratio stays constant
        </span>
      </div>
    </div>
  );
}
