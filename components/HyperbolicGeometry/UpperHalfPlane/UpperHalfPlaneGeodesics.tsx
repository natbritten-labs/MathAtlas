'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  upperHalfPlaneGeodesic,
  type UpperHalfPlanePoint,
  type UpperHalfPlaneGeodesic as UHPGeodesicType,
} from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 450;

/** Map upper half-plane coords to canvas pixels.
 *  viewBox: xMin..xMax horizontally, 0..yMax vertically.
 *  y increases upward in math; canvas y increases downward. */
const VIEW_X_MIN = -5;
const VIEW_X_MAX = 5;
const VIEW_Y_MAX = 5;

function toCanvas(p: UpperHalfPlanePoint): [number, number] {
  const px = ((p.x - VIEW_X_MIN) / (VIEW_X_MAX - VIEW_X_MIN)) * WIDTH;
  const py = HEIGHT - (p.y / VIEW_Y_MAX) * HEIGHT;
  return [px, py];
}

function fromCanvas(cx: number, cy: number): UpperHalfPlanePoint {
  const x = VIEW_X_MIN + (cx / WIDTH) * (VIEW_X_MAX - VIEW_X_MIN);
  const y = ((HEIGHT - cy) / HEIGHT) * VIEW_Y_MAX;
  return { x, y: Math.max(0.01, y) };
}

const GEODESIC_COLORS = [
  '#f87171', '#34d399', '#60a5fa', '#fbbf24',
  '#a78bfa', '#f472b6', '#2dd4bf', '#fb923c',
];

interface PlacedGeodesic {
  geo: UHPGeodesicType;
  color: string;
}

export function UpperHalfPlaneGeodesics() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pendingPoint, setPendingPoint] = useState<UpperHalfPlanePoint | null>(null);
  const [geodesics, setGeodesics] = useState<PlacedGeodesic[]>([]);
  const [mousePos, setMousePos] = useState<UpperHalfPlanePoint | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // --- Background: metric distortion gradient ---
    // Darker/denser near y=0 where ds = |dz|/y is large
    for (let row = 0; row < HEIGHT; row++) {
      const y = ((HEIGHT - row) / HEIGHT) * VIEW_Y_MAX;
      const metricFactor = Math.min(1, 0.15 / Math.max(y, 0.01));
      // Dark background with purple tint increasing near boundary
      const r = Math.round(17 + 30 * metricFactor);
      const g = Math.round(24 + 10 * metricFactor);
      const b = Math.round(39 + 60 * metricFactor);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, row, WIDTH, 1);
    }

    // --- Draw the x-axis boundary ---
    const [, boundaryY] = toCanvas({ x: 0, y: 0 });
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, boundaryY);
    ctx.lineTo(WIDTH, boundaryY);
    ctx.stroke();

    // Boundary label
    ctx.fillStyle = '#818cf8';
    ctx.font = '11px monospace';
    ctx.fillText('y = 0  (boundary at infinity)', 8, boundaryY - 6);

    // --- Faint horizontal guide lines ---
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 0.5;
    for (let yVal = 1; yVal < VIEW_Y_MAX; yVal++) {
      const [, gy] = toCanvas({ x: 0, y: yVal });
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(WIDTH, gy);
      ctx.stroke();
    }

    // --- Faint vertical guide lines ---
    for (let xVal = Math.ceil(VIEW_X_MIN); xVal <= VIEW_X_MAX; xVal++) {
      const [gx] = toCanvas({ x: xVal, y: 0 });
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, boundaryY);
      ctx.stroke();
    }

    // --- Draw geodesics ---
    geodesics.forEach(({ geo, color }) => {
      drawGeodesic(ctx, geo, color);
    });

    // --- Preview: pending geodesic from pending point to mouse ---
    if (pendingPoint && mousePos) {
      const previewGeo = upperHalfPlaneGeodesic(pendingPoint, mousePos);
      ctx.setLineDash([4, 4]);
      drawGeodesic(ctx, previewGeo, 'rgba(255,255,255,0.5)');
      ctx.setLineDash([]);
    }

    // --- Draw pending point ---
    if (pendingPoint) {
      const [px, py] = toCanvas(pendingPoint);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = GEODESIC_COLORS[geodesics.length % GEODESIC_COLORS.length];
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // --- Instructions overlay ---
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(WIDTH - 220, 8, 212, 36, 6);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    if (pendingPoint) {
      ctx.fillText('Click second point for geodesic', WIDTH - 212, 30);
    } else {
      ctx.fillText('Click to place first point', WIDTH - 212, 30);
    }

    // --- Mouse position display ---
    if (mousePos) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(8, 8, 180, 36, 6);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px monospace';
      ctx.fillText(`x: ${mousePos.x.toFixed(2)}  y: ${mousePos.y.toFixed(2)}`, 16, 22);
      ctx.fillStyle = '#818cf8';
      ctx.fillText(`ds = |dz|/${mousePos.y.toFixed(2)}`, 16, 36);
    }
  }, [geodesics, pendingPoint, mousePos]);

  useEffect(() => {
    draw();
  }, [draw]);

  function drawGeodesic(
    ctx: CanvasRenderingContext2D,
    geo: UHPGeodesicType,
    color: string
  ) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    if (geo.isVertical) {
      // Vertical line from y close to 0 up to yMax
      const [px] = toCanvas(geo.startPoint);
      const [, topY] = toCanvas({ x: geo.startPoint.x, y: VIEW_Y_MAX });
      const [, bottomY] = toCanvas({ x: geo.startPoint.x, y: 0.001 });
      ctx.beginPath();
      ctx.moveTo(px, topY);
      ctx.lineTo(px, bottomY);
      ctx.stroke();
    } else {
      // Semicircle centered on x-axis
      const xc = geo.semicircleCenter!;
      const r = geo.semicircleRadius;

      // Convert center and radius to canvas coords
      const [ccx] = toCanvas({ x: xc, y: 0 });
      const rPixels = (r / (VIEW_X_MAX - VIEW_X_MIN)) * WIDTH;

      // Draw the full semicircle (upper half) for the geodesic
      ctx.beginPath();
      ctx.arc(ccx, HEIGHT, rPixels, -Math.PI, 0, false);
      ctx.stroke();
    }

    // Draw endpoint dots
    [geo.startPoint, geo.endPoint].forEach((pt) => {
      const [px, py] = toCanvas(pt);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const pt = fromCanvas(cx, cy);

      if (pt.y < 0.05) return; // don't place on boundary

      if (!pendingPoint) {
        setPendingPoint(pt);
      } else {
        const geo = upperHalfPlaneGeodesic(pendingPoint, pt);
        const color = GEODESIC_COLORS[geodesics.length % GEODESIC_COLORS.length];
        setGeodesics((prev) => [...prev, { geo, color }]);
        setPendingPoint(null);
      }
    },
    [pendingPoint, geodesics.length],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      setMousePos(fromCanvas(cx, cy));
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
          onMouseLeave={() => setMousePos(null)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton
          onClick={() => {
            setGeodesics([]);
            setPendingPoint(null);
          }}
        >
          Clear All
        </ActionButton>
        <ActionButton onClick={() => setPendingPoint(null)}>
          Cancel Point
        </ActionButton>
        <span className="text-xs text-gray-500">
          {geodesics.length} geodesic{geodesics.length !== 1 ? 's' : ''} drawn
        </span>
      </div>
    </div>
  );
}
