'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse, type ClientPoint } from '@/hooks/useTouchDrag';

type FlowPreset = 'single-vortex' | 'two-vortices' | 'source-vortex';

interface PresetOption {
  value: FlowPreset;
  label: string;
}

const PRESETS: PresetOption[] = [
  { value: 'single-vortex', label: 'Single Vortex' },
  { value: 'two-vortices', label: 'Two Vortices' },
  { value: 'source-vortex', label: 'Source + Vortex' },
];

interface Point {
  x: number;
  y: number;
}

/**
 * Velocity field for circulation calculator presets.
 * Coordinates in field space (origin at center, scale ~1).
 */
function velocityField(
  preset: FlowPreset,
  x: number,
  y: number
): [number, number] {
  const eps = 0.01;
  switch (preset) {
    case 'single-vortex': {
      const r2 = x * x + y * y + eps;
      const gamma = 1.0;
      return [(-y / r2) * gamma, (x / r2) * gamma];
    }
    case 'two-vortices': {
      // Two vortices at (-0.7, 0) and (0.7, 0)
      const cx1 = -0.7, cy1 = 0;
      const cx2 = 0.7, cy2 = 0;
      const dx1 = x - cx1, dy1 = y - cy1;
      const dx2 = x - cx2, dy2 = y - cy2;
      const r1sq = dx1 * dx1 + dy1 * dy1 + eps;
      const r2sq = dx2 * dx2 + dy2 * dy2 + eps;
      const g1 = 1.0, g2 = -0.6;
      return [
        (-dy1 / r1sq) * g1 + (-dy2 / r2sq) * g2,
        (dx1 / r1sq) * g1 + (dx2 / r2sq) * g2,
      ];
    }
    case 'source-vortex': {
      // Source at origin + vortex at origin
      const r2 = x * x + y * y + eps;
      const gammaVortex = 1.0;
      const qSource = 0.4;
      return [
        (-y / r2) * gammaVortex + (x / r2) * qSource,
        (x / r2) * gammaVortex + (y / r2) * qSource,
      ];
    }
  }
}

/**
 * Numerically compute circulation around a closed polygon:
 * Gamma = integral of v . dl around the contour
 */
function computeCirculation(
  preset: FlowPreset,
  points: Point[],
  fieldScale: number,
  centerX: number,
  centerY: number
): number {
  if (points.length < 3) return 0;

  const SAMPLES_PER_EDGE = Math.max(50, Math.floor(200 / points.length));
  let circulation = 0;

  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];

    for (let s = 0; s < SAMPLES_PER_EDGE; s++) {
      const t = s / SAMPLES_PER_EDGE;
      // Point along the edge
      const px = p1.x + (p2.x - p1.x) * t;
      const py = p1.y + (p2.y - p1.y) * t;

      // Convert to field coordinates
      const fx = (px - centerX) / fieldScale;
      const fy = (centerY - py) / fieldScale;

      const [vx, vy] = velocityField(preset, fx, fy);

      // dl in pixel space
      const dlx = (p2.x - p1.x) / SAMPLES_PER_EDGE;
      const dly = (p2.y - p1.y) / SAMPLES_PER_EDGE;

      // Convert dl to field space
      const dlxField = dlx / fieldScale;
      const dlyField = -dly / fieldScale; // y is inverted

      // v . dl
      circulation += vx * dlxField + vy * dlyField;
    }
  }

  return circulation;
}

export function CirculationCalculator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [preset, setPreset] = useState<FlowPreset>('single-vortex');
  const [points, setPoints] = useState<Point[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isDraggingContour, setIsDraggingContour] = useState(false);
  const dragOffsetRef = useRef<Point[]>([]);
  const [circulation, setCirculation] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 450;
  const FIELD_SCALE = 150;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  // Recompute circulation whenever points or preset change
  useEffect(() => {
    if (points.length >= 3) {
      const gamma = computeCirculation(preset, points, FIELD_SCALE, CX, CY);
      setCirculation(gamma);
    } else {
      setCirculation(0);
    }
  }, [points, preset, CX, CY]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // --- Background: dark ---
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- Draw velocity field arrows ---
    const spacing = 35;
    const cols = Math.floor(WIDTH / spacing);
    const rows = Math.floor(HEIGHT / spacing);

    let maxSpeed = 0.01;
    const arrows: { px: number; py: number; vx: number; vy: number; speed: number }[] = [];

    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const px = c * spacing + spacing / 2;
        const py = r * spacing + spacing / 2;
        const fx = (px - CX) / FIELD_SCALE;
        const fy = (CY - py) / FIELD_SCALE;
        const [vx, vy] = velocityField(preset, fx, fy);
        const speed = Math.sqrt(vx * vx + vy * vy);
        if (speed > maxSpeed && speed < 50) maxSpeed = speed;
        arrows.push({ px, py, vx, vy, speed });
      }
    }

    const maxLen = spacing * 0.75;
    for (const { px, py, vx, vy, speed } of arrows) {
      if (speed < 1e-6) continue;
      const len = Math.min((speed / maxSpeed) * maxLen, maxLen);
      const angle = Math.atan2(-vy, vx);
      const t = Math.min(speed / maxSpeed, 1);

      const cr = Math.round(40 + t * 100);
      const cg = Math.round(80 + t * 80);
      const cb = Math.round(120 + t * 100);

      const ex = px + Math.cos(angle) * len * 0.5;
      const ey = py + Math.sin(angle) * len * 0.5;
      const sx = px - Math.cos(angle) * len * 0.5;
      const sy = py - Math.sin(angle) * len * 0.5;

      ctx.strokeStyle = `rgba(${cr},${cg},${cb},0.6)`;
      ctx.fillStyle = `rgba(${cr},${cg},${cb},0.6)`;
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      const headLen = Math.min(len * 0.3, 4);
      const headAngle = 0.45;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - Math.cos(angle - headAngle) * headLen,
        ey - Math.sin(angle - headAngle) * headLen
      );
      ctx.lineTo(
        ex - Math.cos(angle + headAngle) * headLen,
        ey - Math.sin(angle + headAngle) * headLen
      );
      ctx.closePath();
      ctx.fill();
    }

    // --- Draw vortex centers ---
    ctx.fillStyle = 'rgba(255, 200, 50, 0.8)';
    if (preset === 'single-vortex' || preset === 'source-vortex') {
      ctx.beginPath();
      ctx.arc(CX, CY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 200, 50, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (preset === 'two-vortices') {
      const v1x = CX + (-0.7) * FIELD_SCALE;
      const v1y = CY;
      const v2x = CX + 0.7 * FIELD_SCALE;
      const v2y = CY;
      ctx.beginPath();
      ctx.arc(v1x, v1y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(v2x, v2y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 200, 50, 0.9)';
      ctx.fillText('\u0393=+1.0', v1x, v1y - 10);
      ctx.fillText('\u0393=-0.6', v2x, v2y - 10);
    }

    // --- Draw polygon contour ---
    if (points.length >= 1) {
      // Draw edges
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);

      if (points.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        if (points.length >= 3) {
          ctx.closePath();

          // Fill polygon with semi-transparent green
          ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
          ctx.fill();
        }
        ctx.strokeStyle = '#22c55e';
        ctx.stroke();

        // Draw direction arrows along edges
        if (points.length >= 3) {
          ctx.fillStyle = '#22c55e';
          for (let i = 0; i < points.length; i++) {
            const p1 = points[i];
            const p2 = points[(i + 1) % points.length];
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2;
            const edgeAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

            // Small arrowhead at midpoint
            const aLen = 6;
            ctx.beginPath();
            ctx.moveTo(
              mx + Math.cos(edgeAngle) * aLen,
              my + Math.sin(edgeAngle) * aLen
            );
            ctx.lineTo(
              mx - Math.cos(edgeAngle - 0.6) * aLen,
              my - Math.sin(edgeAngle - 0.6) * aLen
            );
            ctx.lineTo(
              mx - Math.cos(edgeAngle + 0.6) * aLen,
              my - Math.sin(edgeAngle + 0.6) * aLen
            );
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Draw vertices
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#4ade80' : '#22c55e';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // --- Circulation display ---
    if (points.length >= 3) {
      const displayGamma = circulation;

      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(WIDTH - 200, 10, 190, 50);
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)';
      ctx.lineWidth = 1;
      ctx.strokeRect(WIDTH - 200, 10, 190, 50);

      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#22c55e';
      ctx.fillText('Circulation \u0393 =', WIDTH - 190, 30);

      ctx.font = 'bold 18px ui-monospace, monospace';
      ctx.fillStyle = Math.abs(displayGamma) > 0.1 ? '#4ade80' : '#94a3b8';
      ctx.fillText(displayGamma.toFixed(3), WIDTH - 190, 52);
    }

    // --- Instructions ---
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(8, HEIGHT - 30, 260, 22);
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(
      points.length < 3
        ? 'Click to place contour points (need \u22653)'
        : 'Drag points to reshape \u2022 Drag interior to move',
      14,
      HEIGHT - 14
    );

    animRef.current = requestAnimationFrame(draw);
  }, [preset, points, circulation, CX, CY]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  /**
   * Check if a point is inside the polygon (ray casting).
   */
  const isInsidePolygon = useCallback((px: number, py: number, poly: Point[]): boolean => {
    if (poly.length < 3) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect =
        yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }, []);

  const getCanvasCoords = useCallback(
    (e: ClientPoint): Point => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { x, y } = getCanvasCoords(e);

      // Check if clicking on an existing vertex
      for (let i = 0; i < points.length; i++) {
        const dx = points[i].x - x;
        const dy = points[i].y - y;
        if (dx * dx + dy * dy < 144) {
          // within 12px
          setDragIndex(i);
          return;
        }
      }

      // Check if clicking inside polygon (drag entire contour)
      if (points.length >= 3 && isInsidePolygon(x, y, points)) {
        setIsDraggingContour(true);
        dragOffsetRef.current = points.map((p) => ({
          x: p.x - x,
          y: p.y - y,
        }));
        return;
      }

      // Add new point
      setPoints((prev) => [...prev, { x, y }]);
    },
    [points, getCanvasCoords, isInsidePolygon]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (dragIndex !== null) {
        const { x, y } = getCanvasCoords(e);
        setPoints((prev) => {
          const newPts = [...prev];
          newPts[dragIndex] = { x, y };
          return newPts;
        });
      } else if (isDraggingContour) {
        const { x, y } = getCanvasCoords(e);
        const offsets = dragOffsetRef.current;
        setPoints(
          offsets.map((off) => ({
            x: x + off.x,
            y: y + off.y,
          }))
        );
      }
    },
    [dragIndex, isDraggingContour, getCanvasCoords]
  );

  useTouchAsMouse(canvasRef, {
    grabs: (at) => {
      const { x, y } = getCanvasCoords(at);
      return points.some((p) => Math.hypot(p.x - x, p.y - y) < 12) || (points.length >= 3 && isInsidePolygon(x, y, points));
    },
  });

  const handleMouseUp = useCallback(() => {
    setDragIndex(null);
    setIsDraggingContour(false);
  }, []);

  const handleClear = useCallback(() => {
    setPoints([]);
    setCirculation(0);
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden border border-border bg-gray-900">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ aspectRatio: `${WIDTH}/${HEIGHT}` }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>

      <div className="flex flex-wrap gap-4 items-center bg-card rounded-xl border border-border p-4">
        {/* Preset selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground font-medium">
            Flow Field
          </label>
          <div className="relative">
            <select
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value as FlowPreset);
                handleClear();
              }}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-secondary text-sm text-foreground border-none cursor-pointer focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        {/* Clear button */}
        <ActionButton onClick={handleClear} size="default" className="gap-1.5">
          <Trash2 className="w-3.5 h-3.5" />
          Clear Contour
        </ActionButton>

        {/* Circulation readout */}
        <div className="ml-auto text-right">
          <span className="text-xs text-muted-foreground block">
            Circulation
          </span>
          <span className="font-mono text-lg font-bold text-green-600 dark:text-green-400">
            {points.length >= 3 ? `\u0393 = ${circulation.toFixed(3)}` : '\u0393 = ---'}
          </span>
        </div>
      </div>
    </div>
  );
}
