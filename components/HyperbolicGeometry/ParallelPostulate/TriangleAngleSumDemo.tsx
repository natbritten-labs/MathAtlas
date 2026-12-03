'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskGeodesic,
  samplePoincareDiskGeodesic,
} from '@/lib/hyperbolic-geometry/geodesics';
import {
  hyperbolicAngleAtVertex,
} from '@/lib/hyperbolic-geometry/metrics';
import {
  diskToCanvas,
  canvasToDisk,
  drawDiskBoundary,
  drawGeodesicOnCanvas,
} from '@/lib/hyperbolic-geometry/visualization';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry/types';

/**
 * TriangleAngleSumDemo -- Poincare disk demo where users drag 3 vertices
 * of a hyperbolic triangle. Geodesic edges (circular arcs) connect the vertices.
 * Interior angles are measured in real time and displayed.
 * Angular sum and deficit (pi - sum) are shown alongside a Euclidean comparison.
 */
export function TriangleAngleSumDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vertices, setVertices] = useState<[PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint]>([
    { x: 0.0, y: 0.5 },
    { x: -0.45, y: -0.3 },
    { x: 0.45, y: -0.3 },
  ]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [angles, setAngles] = useState<[number, number, number]>([0, 0, 0]);
  const [angleSum, setAngleSum] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 400;
  const DISK_CX = 250;
  const DISK_CY = 200;
  const DISK_R = 165;

  // Euclidean comparison panel
  const EU_CX = 545;
  const EU_CY = 200;

  const clampToDisk = useCallback((p: PoincareDiskPoint): PoincareDiskPoint => {
    const r = Math.sqrt(p.x * p.x + p.y * p.y);
    if (r >= 0.95) {
      const scale = 0.95 / r;
      return { x: p.x * scale, y: p.y * scale };
    }
    return p;
  }, []);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const [A, B, C] = vertices;

    // Compute angles
    const angleA = hyperbolicAngleAtVertex(B, A, C);
    const angleB = hyperbolicAngleAtVertex(A, B, C);
    const angleC = hyperbolicAngleAtVertex(A, C, B);
    const sum = angleA + angleB + angleC;
    const deficit = Math.PI - sum;

    setAngles([angleA, angleB, angleC]);
    setAngleSum(sum);

    // Clear
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ========== Hyperbolic triangle (Poincare disk) ==========

    // Disk background
    const diskGrad = ctx.createRadialGradient(DISK_CX, DISK_CY, 0, DISK_CX, DISK_CY, DISK_R);
    diskGrad.addColorStop(0, 'rgba(99, 102, 241, 0.05)');
    diskGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = diskGrad;
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, Math.PI * 2);
    ctx.fill();

    // Boundary
    drawDiskBoundary(ctx, DISK_CX, DISK_CY, DISK_R, '#4f46e5');

    // Clip to disk for geodesics
    ctx.save();
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R - 1, 0, Math.PI * 2);
    ctx.clip();

    // Compute and draw geodesic edges
    const geoAB = poincareDiskGeodesic(A, B);
    const geoBC = poincareDiskGeodesic(B, C);
    const geoCA = poincareDiskGeodesic(C, A);

    // Fill triangle with translucent color
    const samplesAB = samplePoincareDiskGeodesic(geoAB, 40);
    const samplesBC = samplePoincareDiskGeodesic(geoBC, 40);
    const samplesCA = samplePoincareDiskGeodesic(geoCA, 40);

    ctx.beginPath();
    const allSamples = [...samplesAB, ...samplesBC, ...samplesCA];
    for (let i = 0; i < allSamples.length; i++) {
      const pt = diskToCanvas(allSamples[i], DISK_CX, DISK_CY, DISK_R);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(99, 102, 241, 0.12)';
    ctx.fill();

    // Draw edges
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    drawGeodesicOnCanvas(ctx, geoAB, DISK_CX, DISK_CY, DISK_R);
    drawGeodesicOnCanvas(ctx, geoBC, DISK_CX, DISK_CY, DISK_R);
    drawGeodesicOnCanvas(ctx, geoCA, DISK_CX, DISK_CY, DISK_R);

    ctx.restore();

    // Draw angle arcs at each vertex
    const drawAngleArc = (
      vertex: PoincareDiskPoint,
      neighbor1: PoincareDiskPoint,
      neighbor2: PoincareDiskPoint,
      angle: number
    ) => {
      const vCanvas = diskToCanvas(vertex, DISK_CX, DISK_CY, DISK_R);
      const n1Canvas = diskToCanvas(neighbor1, DISK_CX, DISK_CY, DISK_R);
      const n2Canvas = diskToCanvas(neighbor2, DISK_CX, DISK_CY, DISK_R);

      const dir1 = Math.atan2(n1Canvas.y - vCanvas.y, n1Canvas.x - vCanvas.x);
      const dir2 = Math.atan2(n2Canvas.y - vCanvas.y, n2Canvas.x - vCanvas.x);

      const start = dir1;
      const end = dir2;
      let sweep = end - start;
      if (sweep > Math.PI) sweep -= 2 * Math.PI;
      if (sweep < -Math.PI) sweep += 2 * Math.PI;

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(vCanvas.x, vCanvas.y, 18, start, start + sweep, sweep < 0);
      ctx.stroke();

      // Label
      const labelAngle = start + sweep / 2;
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `${((angle * 180) / Math.PI).toFixed(1)}\u00b0`,
        vCanvas.x + 30 * Math.cos(labelAngle),
        vCanvas.y + 30 * Math.sin(labelAngle)
      );
    };

    drawAngleArc(A, B, C, angleA);
    drawAngleArc(B, C, A, angleB);
    drawAngleArc(C, A, B, angleC);

    // Draw vertices
    const drawVertex = (
      p: PoincareDiskPoint,
      label: string,
      offsetX: number,
      offsetY: number
    ) => {
      const pc = diskToCanvas(p, DISK_CX, DISK_CY, DISK_R);

      // Glow
      const grad = ctx.createRadialGradient(pc.x, pc.y, 0, pc.x, pc.y, 12);
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.4)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, 12, 0, Math.PI * 2);
      ctx.fill();

      // Point
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, 2, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, pc.x + offsetX, pc.y + offsetY);
    };

    drawVertex(A, 'A', 0, -15);
    drawVertex(B, 'B', -15, 10);
    drawVertex(C, 'C', 15, 10);

    // Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Hyperbolic Triangle', DISK_CX, 22);

    // ========== Euclidean comparison ==========
    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(430, 30);
    ctx.lineTo(430, HEIGHT - 30);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Euclidean Triangle', EU_CX, 22);

    // Draw a simple Euclidean triangle
    const euA = { x: EU_CX, y: EU_CY - 75 };
    const euB = { x: EU_CX - 70, y: EU_CY + 55 };
    const euC = { x: EU_CX + 70, y: EU_CY + 55 };

    // Fill
    ctx.beginPath();
    ctx.moveTo(euA.x, euA.y);
    ctx.lineTo(euB.x, euB.y);
    ctx.lineTo(euC.x, euC.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(34, 197, 94, 0.1)';
    ctx.fill();

    // Edges
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(euA.x, euA.y);
    ctx.lineTo(euB.x, euB.y);
    ctx.lineTo(euC.x, euC.y);
    ctx.closePath();
    ctx.stroke();

    // Euclidean angle labels
    ctx.fillStyle = '#86efac';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('60\u00b0', euA.x, euA.y - 12);
    ctx.fillText('60\u00b0', euB.x - 20, euB.y + 15);
    ctx.fillText('60\u00b0', euC.x + 20, euC.y + 15);

    // Sum
    ctx.fillStyle = '#4ade80';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('\u03a3 = 180\u00b0 always', EU_CX, EU_CY + 95);

    // ========== Measurements panel ==========
    ctx.fillStyle = 'rgba(99, 102, 241, 0.08)';
    ctx.fillRect(0, HEIGHT - 65, WIDTH, 65);

    ctx.fillStyle = '#a5b4fc';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Angle Sum', 20, HEIGHT - 42);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    const sumDeg = (sum * 180) / Math.PI;
    const deficitDeg = (deficit * 180) / Math.PI;
    ctx.fillText(
      `\u03b1 + \u03b2 + \u03b3 = ${sumDeg.toFixed(1)}\u00b0`,
      20,
      HEIGHT - 22
    );

    ctx.fillStyle = '#f87171';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Angular deficit: ${deficitDeg.toFixed(1)}\u00b0`,
      350,
      HEIGHT - 22
    );

    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right';
    ctx.font = '10px monospace';
    ctx.fillText(
      `Area = deficit = ${deficit.toFixed(4)} rad`,
      WIDTH - 20,
      HEIGHT - 22
    );

    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.fillText('(Gauss-Bonnet theorem)', WIDTH - 20, HEIGHT - 42);
  }, [vertices]);

  useEffect(() => {
    drawScene();
  }, [drawScene]);

  // Mouse interaction
  const getMouseDiskPoint = useCallback(
    (e: React.MouseEvent): PoincareDiskPoint | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;
      return canvasToDisk(mx, my, DISK_CX, DISK_CY, DISK_R);
    },
    []
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const p = getMouseDiskPoint(e);
      if (!p) return;

      // Find closest vertex
      let closest = -1;
      let minDist = Infinity;
      vertices.forEach((v, i) => {
        const dx = p.x - v.x;
        const dy = p.y - v.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < minDist && d < 0.15) {
          minDist = d;
          closest = i;
        }
      });

      if (closest >= 0) {
        setDragging(closest);
      }
    },
    [vertices, getMouseDiskPoint]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragging === null) return;
      const p = getMouseDiskPoint(e);
      if (!p) return;

      const clamped = clampToDisk(p);
      setVertices((prev) => {
        const next = [...prev] as [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint];
        next[dragging] = clamped;
        return next;
      });
    },
    [dragging, getMouseDiskPoint, clampToDisk]
  );

  const handleMouseUp = useCallback(() => {
    setDragging(null);
  }, []);

  // Touch interaction
  const getTouchDiskPoint = useCallback(
    (touch: React.Touch): PoincareDiskPoint | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const mx = (touch.clientX - rect.left) * scaleX;
      const my = (touch.clientY - rect.top) * scaleY;
      return canvasToDisk(mx, my, DISK_CX, DISK_CY, DISK_R);
    },
    []
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      const p = getTouchDiskPoint(e.touches[0]);
      if (!p) return;

      let closest = -1;
      let minDist = Infinity;
      vertices.forEach((v, i) => {
        const dx = p.x - v.x;
        const dy = p.y - v.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < minDist && d < 0.2) {
          minDist = d;
          closest = i;
        }
      });

      if (closest >= 0) {
        setDragging(closest);
      }
    },
    [vertices, getTouchDiskPoint]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      if (dragging === null) return;
      const p = getTouchDiskPoint(e.touches[0]);
      if (!p) return;

      const clamped = clampToDisk(p);
      setVertices((prev) => {
        const next = [...prev] as [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint];
        next[dragging] = clamped;
        return next;
      });
    },
    [dragging, getTouchDiskPoint, clampToDisk]
  );

  const handleTouchEnd = useCallback(() => {
    setDragging(null);
  }, []);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full h-[400px] cursor-grab active:cursor-grabbing"
        style={{ maxWidth: WIDTH }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />

      <div className="p-4 border-t border-gray-700 space-y-3">
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-indigo-400">
            Angle A: {((angles[0] * 180) / Math.PI).toFixed(1)}&deg;
          </span>
          <span className="text-indigo-400">
            Angle B: {((angles[1] * 180) / Math.PI).toFixed(1)}&deg;
          </span>
          <span className="text-indigo-400">
            Angle C: {((angles[2] * 180) / Math.PI).toFixed(1)}&deg;
          </span>
          <span className="text-gray-500">|</span>
          <span className="text-amber-400">
            Sum: {((angleSum * 180) / Math.PI).toFixed(1)}&deg;
          </span>
          <span className="text-red-400">
            Deficit: {(((Math.PI - angleSum) * 180) / Math.PI).toFixed(1)}&deg;
          </span>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> the vertices A, B, C
          inside the Poincar&eacute; disk. The angle sum is always less than 180&deg;,
          and the deficit equals the triangle&apos;s hyperbolic area.
        </p>
      </div>
    </div>
  );
}
