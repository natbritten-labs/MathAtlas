'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  generateTiling,
  translationToPoint,
  applyMobiusToPoint,
  classifyIsometry,
  complex,
} from '@/lib/hyperbolic-geometry';
import type {
  PoincareDiskPoint,
  HyperbolicTile,
  Matrix2x2,
} from '@/lib/hyperbolic-geometry';
import {
  diskToCanvas,
  canvasToDisk,
  drawDiskBoundary,
  tilingAlternatingColor,
  colorToCss,
} from '@/lib/hyperbolic-geometry/visualization';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 600;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_R = 260;

const TILING_P = 7;
const TILING_Q = 3;
const TILING_DEPTH = 4;
const TILING_MAX = 800;

function drawTileFast(
  ctx: CanvasRenderingContext2D,
  vertices: PoincareDiskPoint[],
  fillColor: string,
  strokeColor: string,
  segments: number = 16,
) {
  if (vertices.length < 3) return;

  ctx.beginPath();
  for (let i = 0; i < vertices.length; i++) {
    const v1 = vertices[i];
    const v2 = vertices[(i + 1) % vertices.length];

    const cross = v1.x * v2.y - v1.y * v2.x;
    const isStraight = Math.abs(cross) < 1e-8;

    if (isStraight) {
      const p = diskToCanvas(v1, CX, CY, DISK_R);
      if (i === 0) ctx.moveTo(p.x, p.y);
      const p2 = diskToCanvas(v2, CX, CY, DISK_R);
      ctx.lineTo(p2.x, p2.y);
    } else {
      const px2py2 = v1.x * v1.x + v1.y * v1.y;
      const qx2qy2 = v2.x * v2.x + v2.y * v2.y;
      const det = 2 * (v1.x * v2.y - v2.x * v1.y);

      if (Math.abs(det) < 1e-12) {
        const p = diskToCanvas(v2, CX, CY, DISK_R);
        if (i === 0) {
          const pStart = diskToCanvas(v1, CX, CY, DISK_R);
          ctx.moveTo(pStart.x, pStart.y);
        }
        ctx.lineTo(p.x, p.y);
        continue;
      }

      const arcCx = (v2.y * (px2py2 + 1) - v1.y * (qx2qy2 + 1)) / det;
      const arcCy = (v1.x * (qx2qy2 + 1) - v2.x * (px2py2 + 1)) / det;
      const r = Math.sqrt(arcCx * arcCx + arcCy * arcCy - 1);

      const a1 = Math.atan2(v1.y - arcCy, v1.x - arcCx);
      const a2 = Math.atan2(v2.y - arcCy, v2.x - arcCx);

      let delta = a2 - a1;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;

      for (let j = i === 0 ? 0 : 1; j <= segments; j++) {
        const t = j / segments;
        const angle = a1 + t * delta;
        const px = arcCx + r * Math.cos(angle);
        const py = arcCy + r * Math.sin(angle);
        const canvasP = diskToCanvas({ x: px, y: py }, CX, CY, DISK_R);
        if (i === 0 && j === 0) {
          ctx.moveTo(canvasP.x, canvasP.y);
        } else {
          ctx.lineTo(canvasP.x, canvasP.y);
        }
      }
    }
  }

  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

export function MobiusTransformPlayground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [handle, setHandle] = useState<PoincareDiskPoint>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const tilesRef = useRef<HyperbolicTile[]>([]);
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

  // Generate base tiling once
  useEffect(() => {
    tilesRef.current = generateTiling(TILING_P, TILING_Q, TILING_DEPTH, TILING_MAX);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgColor = isDark ? '#1f2937' : '#ffffff';
    const textColor = isDark ? '#e5e7eb' : '#1f2937';
    const subTextColor = isDark ? '#9ca3af' : '#6b7280';
    const borderColor = isDark ? '#4b5563' : '#d1d5db';
    const tileStroke = isDark ? '#374151' : '#9ca3af';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Disk background
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fill();
    ctx.restore();

    // Compute Mobius transformation
    const r2 = handle.x * handle.x + handle.y * handle.y;
    const matrix: Matrix2x2 =
      r2 < 0.001 ? {
        a: complex.one(),
        b: complex.zero(),
        c: complex.zero(),
        d: complex.one(),
      } : translationToPoint(handle);

    // Classify
    const classification = classifyIsometry(matrix);

    // Draw transformed tiles
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
    ctx.clip();

    const tiles = tilesRef.current;
    const lightColors = [
      { r: 99, g: 102, b: 241 },
      { r: 199, g: 210, b: 254 },
    ];
    const darkColors = [
      { r: 79, g: 70, b: 229 },
      { r: 55, g: 48, b: 163 },
    ];
    const colors = isDark ? darkColors : lightColors;

    for (const tile of tiles) {
      const transformedVerts = tile.vertices.map((v) =>
        applyMobiusToPoint(matrix, v),
      );
      // Skip tiles that end up outside the disk
      const allInside = transformedVerts.every(
        (v) => v.x * v.x + v.y * v.y < 1.05,
      );
      if (!allInside) continue;

      const color = tilingAlternatingColor(tile.colorIndex, [
        colors[0],
        colors[1],
      ]);
      drawTileFast(ctx, transformedVerts, colorToCss(color), tileStroke);
    }

    ctx.restore();

    // Draw disk boundary
    drawDiskBoundary(ctx, CX, CY, DISK_R, borderColor);

    // Draw fixed points
    for (const fp of classification.fixedPoints) {
      const fpNorm = Math.sqrt(fp.x * fp.x + fp.y * fp.y);
      if (fpNorm > 1.1) continue; // skip if outside disk
      const cp = diskToCanvas(fp, CX, CY, DISK_R);

      // Diamond marker
      ctx.save();
      ctx.translate(cp.x, cp.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = isDark ? '#111827' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();

      // Label
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px monospace';
      ctx.fillText('fixed', cp.x + 10, cp.y - 4);
    }

    // Draw handle point
    const handleCanvas = diskToCanvas(handle, CX, CY, DISK_R);
    ctx.beginPath();
    ctx.arc(handleCanvas.x, handleCanvas.y, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw line from origin to handle
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(CX, CY);
    ctx.lineTo(handleCanvas.x, handleCanvas.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Origin marker
    ctx.beginPath();
    ctx.arc(CX, CY, 3, 0, 2 * Math.PI);
    ctx.fillStyle = subTextColor;
    ctx.fill();

    // Classification label
    ctx.fillStyle = textColor;
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`Type: ${classification.type}`, 14, 24);

    const trAbs = complex.abs(classification.trace);
    ctx.fillStyle = subTextColor;
    ctx.font = '11px monospace';
    ctx.fillText(`|tr| = ${trAbs.toFixed(4)}`, 14, 42);

    if (classification.type === 'elliptic') {
      const angleDeg = (classification.parameter * 180) / Math.PI;
      ctx.fillText(`Rotation: ${angleDeg.toFixed(1)}\u00B0`, 14, 58);
    } else if (classification.type === 'hyperbolic') {
      ctx.fillText(`Distance: ${classification.parameter.toFixed(4)}`, 14, 58);
    }

    ctx.fillText(
      `Handle: (${handle.x.toFixed(3)}, ${handle.y.toFixed(3)})`,
      14,
      HEIGHT - 14,
    );
  }, [handle, isDark]);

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
        // Clamp to inside disk
        const scale = 0.97 / Math.sqrt(r2);
        return { x: p.x * scale, y: p.y * scale };
      }
      return p;
    },
    [],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const p = getMouseDiskPoint(e);
      if (!p) return;
      setIsDragging(true);
      setHandle(p);
    },
    [getMouseDiskPoint],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDragging) return;
      const p = getMouseDiskPoint(e);
      if (!p) return;
      setHandle(p);
    },
    [isDragging, getMouseDiskPoint],
  );

  useTouchAsMouse(canvasRef, { held: () => isDragging });

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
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
        <span className="font-mono text-sm text-module">
          Handle: ({handle.x.toFixed(3)}, {handle.y.toFixed(3)})
        </span>
        <ActionButton onClick={() => setHandle({ x: 0, y: 0 })}>
          Reset
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          Drag the red handle to apply a hyperbolic translation
        </span>
      </div>
    </div>
  );
}
