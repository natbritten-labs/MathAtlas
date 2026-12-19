'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskGeodesic,
  samplePoincareDiskGeodesic,
  poincareDiskDistance,
  hyperbolicAngleAtVertex,
  drawDiskBoundary,
  diskToCanvas,
  canvasToDisk,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 550;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_R = 220;
const HANDLE_R = 8;

const INITIAL_VERTICES: [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint] = [
  { x: -0.3, y: 0.4 },
  { x: 0.4, y: 0.3 },
  { x: 0.0, y: -0.35 },
];

const EDGE_COLORS = ['#818cf8', '#f472b6', '#34d399'];
const VERTEX_LABELS = ['A', 'B', 'C'];

export function HyperbolicLawOfCosines() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vertices, setVertices] = useState<
    [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint]
  >([...INITIAL_VERTICES]);
  const draggingRef = useRef<number | null>(null);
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
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      mql.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // Computed geometry
  const [A, B, C] = vertices;
  const sideA = poincareDiskDistance(B, C); // opposite A
  const sideB = poincareDiskDistance(A, C); // opposite B
  const sideC = poincareDiskDistance(A, B); // opposite C

  const angleA = hyperbolicAngleAtVertex(B, A, C);
  const angleB = hyperbolicAngleAtVertex(A, B, C);
  const angleC = hyperbolicAngleAtVertex(A, C, B);

  const angleSum = angleA + angleB + angleC;
  const area = Math.PI - angleSum;

  // Law of cosines verification
  const lhsC = Math.cosh(sideC);
  const rhsC =
    Math.cosh(sideA) * Math.cosh(sideB) -
    Math.sinh(sideA) * Math.sinh(sideB) * Math.cos(angleC);

  // ----------------------------------------------------------------
  // Drawing
  // ----------------------------------------------------------------
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_R, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();
    drawDiskBoundary(ctx, CX, CY, DISK_R, isDark ? '#6366f1' : '#4f46e5');

    // Geodesic edges
    const edges: [PoincareDiskPoint, PoincareDiskPoint][] = [
      [A, B],
      [B, C],
      [A, C],
    ];

    // Fill the triangle
    const fillPoints: { x: number; y: number }[] = [];
    edges.forEach(([p, q]) => {
      const geo = poincareDiskGeodesic(p, q);
      const pts = samplePoincareDiskGeodesic(geo, 40);
      pts.forEach((pt) => {
        fillPoints.push(diskToCanvas(pt, CX, CY, DISK_R));
      });
    });
    if (fillPoints.length > 0) {
      ctx.save();
      ctx.beginPath();
      // Build a filled shape from sampled geodesic edges
      const geoAB = samplePoincareDiskGeodesic(poincareDiskGeodesic(A, B), 40);
      const geoBC = samplePoincareDiskGeodesic(poincareDiskGeodesic(B, C), 40);
      const geoCA = samplePoincareDiskGeodesic(poincareDiskGeodesic(C, A), 40);

      const allPts = [...geoAB, ...geoBC.slice(1), ...geoCA.slice(1)];
      allPts.forEach((pt, i) => {
        const cp = diskToCanvas(pt, CX, CY, DISK_R);
        if (i === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
      ctx.closePath();
      ctx.fillStyle = isDark ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.08)';
      ctx.fill();
      ctx.restore();
    }

    // Draw edges
    edges.forEach(([p, q], idx) => {
      const geo = poincareDiskGeodesic(p, q);
      const pts = samplePoincareDiskGeodesic(geo, 60);
      ctx.strokeStyle = EDGE_COLORS[idx];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach((pt, i) => {
        const cp = diskToCanvas(pt, CX, CY, DISK_R);
        if (i === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      });
      ctx.stroke();
    });

    // Angle arcs at each vertex
    const drawAngleArc = (
      vertex: PoincareDiskPoint,
      p1: PoincareDiskPoint,
      p2: PoincareDiskPoint,
      color: string
    ) => {
      const vc = diskToCanvas(vertex, CX, CY, DISK_R);
      const p1c = diskToCanvas(p1, CX, CY, DISK_R);
      const p2c = diskToCanvas(p2, CX, CY, DISK_R);
      const angle1 = Math.atan2(p1c.y - vc.y, p1c.x - vc.x);
      const angle2 = Math.atan2(p2c.y - vc.y, p2c.x - vc.x);
      let delta = angle2 - angle1;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(vc.x, vc.y, 18, angle1, angle1 + delta, delta < 0);
      ctx.stroke();
      ctx.restore();
    };

    drawAngleArc(A, B, C, EDGE_COLORS[0]);
    drawAngleArc(B, A, C, EDGE_COLORS[1]);
    drawAngleArc(C, A, B, EDGE_COLORS[2]);

    // Draw vertices
    vertices.forEach((v, idx) => {
      const cp = diskToCanvas(v, CX, CY, DISK_R);
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, HANDLE_R, 0, 2 * Math.PI);
      ctx.fillStyle = EDGE_COLORS[idx];
      ctx.fill();
      ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = isDark ? '#e2e8f0' : '#1f2937';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(VERTEX_LABELS[idx], cp.x + 12, cp.y - 12);
    });

    // Side-length labels on edges
    const sideLengths = [sideC, sideA, sideB]; // AB, BC, AC
    const sideLabels = ['c', 'a', 'b'];
    edges.forEach(([p, q], idx) => {
      const geo = poincareDiskGeodesic(p, q);
      const midPts = samplePoincareDiskGeodesic(geo, 3);
      const mid = midPts[1]; // midpoint
      const mc = diskToCanvas(mid, CX, CY, DISK_R);
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.font = '11px monospace';
      ctx.fillText(
        `${sideLabels[idx]} = ${sideLengths[idx].toFixed(3)}`,
        mc.x + 8,
        mc.y - 6
      );
    });

    // Instructions
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.fillText('Drag vertices to reshape the triangle', 10, HEIGHT - 10);
  }, [vertices, isDark, A, B, C, sideA, sideB, sideC]);

  useEffect(() => {
    draw();
  }, [draw]);

  // ----------------------------------------------------------------
  // Drag interaction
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

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const { px, py } = getCanvasPos(e);
      for (let i = 0; i < vertices.length; i++) {
        const cp = diskToCanvas(vertices[i], CX, CY, DISK_R);
        const dx = px - cp.x;
        const dy = py - cp.y;
        if (dx * dx + dy * dy <= (HANDLE_R + 4) * (HANDLE_R + 4)) {
          draggingRef.current = i;
          return;
        }
      }
    },
    [vertices, getCanvasPos]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (draggingRef.current === null) return;
      const { px, py } = getCanvasPos(e);
      const diskPt = canvasToDisk(px, py, CX, CY, DISK_R);
      const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
      if (r2 >= 0.95) return; // keep inside disk
      setVertices((prev) => {
        const next = [...prev] as [PoincareDiskPoint, PoincareDiskPoint, PoincareDiskPoint];
        next[draggingRef.current!] = diskPt;
        return next;
      });
    },
    [getCanvasPos]
  );

  useTouchAsMouse(canvasRef, { held: () => draggingRef.current !== null });

  const handleMouseUp = useCallback(() => {
    draggingRef.current = null;
  }, []);

  const handleReset = useCallback(() => {
    setVertices([...INITIAL_VERTICES]);
  }, []);

  // ----------------------------------------------------------------
  // Render
  // ----------------------------------------------------------------
  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Canvas */}
        <div className="flex-1 overflow-hidden rounded-lg border border-border">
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

        {/* Data panel */}
        <div className="lg:w-72 space-y-3">
          {/* Side lengths */}
          <div className="bg-muted/50 rounded-lg p-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Side Lengths
            </h3>
            <table className="w-full text-xs font-mono">
              <tbody>
                {[
                  { label: 'a (B\u2192C)', value: sideA, color: EDGE_COLORS[1] },
                  { label: 'b (A\u2192C)', value: sideB, color: EDGE_COLORS[2] },
                  { label: 'c (A\u2192B)', value: sideC, color: EDGE_COLORS[0] },
                ].map(({ label, value, color }) => (
                  <tr key={label}>
                    <td className="py-0.5">
                      <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ backgroundColor: color }} />
                      <span className="text-foreground/80">{label}</span>
                    </td>
                    <td className="py-0.5 text-right text-foreground">
                      {value.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Angles */}
          <div className="bg-muted/50 rounded-lg p-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Angles (radians)
            </h3>
            <table className="w-full text-xs font-mono">
              <tbody>
                {[
                  { label: 'A', value: angleA, color: EDGE_COLORS[0] },
                  { label: 'B', value: angleB, color: EDGE_COLORS[1] },
                  { label: 'C', value: angleC, color: EDGE_COLORS[2] },
                ].map(({ label, value, color }) => (
                  <tr key={label}>
                    <td className="py-0.5">
                      <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ backgroundColor: color }} />
                      <span className="text-foreground/80">{label}</span>
                    </td>
                    <td className="py-0.5 text-right text-foreground">
                      {value.toFixed(4)}
                    </td>
                    <td className="py-0.5 text-right text-muted-foreground pl-2">
                      ({((value * 180) / Math.PI).toFixed(1)}&deg;)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2 pt-2 border-t border-border text-xs">
              <div className="flex justify-between text-foreground/80">
                <span>A + B + C</span>
                <span className="font-mono">{angleSum.toFixed(4)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>({((angleSum * 180) / Math.PI).toFixed(1)}&deg; &lt; 180&deg;)</span>
              </div>
            </div>
          </div>

          {/* Area */}
          <div className="bg-muted/50 rounded-lg p-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Area (angular deficit)
            </h3>
            <div className="text-sm font-mono text-foreground">
              &pi; &minus; (A+B+C) = {area.toFixed(4)}
            </div>
          </div>

          {/* Law of cosines check */}
          <div className="bg-muted/50 rounded-lg p-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Law of Cosines Check
            </h3>
            <div className="text-[10px] text-muted-foreground mb-1">
              cosh(c) = cosh(a)cosh(b) &minus; sinh(a)sinh(b)cos(C)
            </div>
            <table className="w-full text-xs font-mono">
              <tbody>
                <tr>
                  <td className="py-0.5 text-foreground/80">LHS cosh(c)</td>
                  <td className="py-0.5 text-right text-foreground">
                    {lhsC.toFixed(6)}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-foreground/80">RHS</td>
                  <td className="py-0.5 text-right text-foreground">
                    {rhsC.toFixed(6)}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 text-foreground/80">Error</td>
                  <td className="py-0.5 text-right text-foreground">
                    {Math.abs(lhsC - rhsC).toExponential(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <ActionButton onClick={handleReset} className="w-full">
            Reset Triangle
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
