'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  poincareDiskGeodesic,
  hyperbolicAngleAtVertex,
} from '@/lib/hyperbolic-geometry';
import {
  drawDiskBoundary,
  drawGeodesicOnCanvas,
  diskToCanvas,
  canvasToDisk,
} from '@/lib/hyperbolic-geometry/visualization';
import type { PoincareDiskPoint } from '@/lib/hyperbolic-geometry/types';
import { ActionButton } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 600;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const DISK_RADIUS = 230;

interface PolygonData {
  vertices: PoincareDiskPoint[];
  angles: number[];
  angleSum: number;
  area: number;
}

function computePolygonData(vertices: PoincareDiskPoint[]): PolygonData | null {
  const n = vertices.length;
  if (n < 3) return null;

  const angles: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = vertices[(i - 1 + n) % n];
    const curr = vertices[i];
    const next = vertices[(i + 1) % n];
    const angle = hyperbolicAngleAtVertex(prev, curr, next);
    angles.push(angle);
  }

  const angleSum = angles.reduce((s, a) => s + a, 0);
  const area = Math.PI * (n - 2) - angleSum;

  return { vertices, angles, angleSum, area };
}

export function GaussBonnetHyperbolic() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vertices, setVertices] = useState<PoincareDiskPoint[]>([]);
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
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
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

    ctx.fillStyle = isDark ? '#111827' : '#fafafa';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Fill disk interior
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, DISK_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = isDark ? '#1e1b4b' : '#eef2ff';
    ctx.fill();
    ctx.restore();

    drawDiskBoundary(ctx, CX, CY, DISK_RADIUS, isDark ? '#6366f1' : '#4f46e5');

    const n = vertices.length;

    // Draw geodesic edges if we have at least 2 vertices
    if (n >= 2) {
      for (let i = 0; i < n; i++) {
        const nextIdx = (i + 1) % n;
        // Draw edge: if we have 3+, connect as polygon; if 2, just one edge
        if (n < 3 && i === n - 1) break;

        const geo = poincareDiskGeodesic(vertices[i], vertices[nextIdx]);
        ctx.save();
        ctx.strokeStyle = isDark ? '#818cf8' : '#6366f1';
        ctx.lineWidth = 2;
        drawGeodesicOnCanvas(ctx, geo, CX, CY, DISK_RADIUS);
        ctx.restore();
      }
    }

    // Draw polygon fill if 3+ vertices
    if (n >= 3) {
      // Approximate polygon fill using line segments
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const geo = poincareDiskGeodesic(vertices[i], vertices[(i + 1) % n]);
        // Sample points along each edge
        const segments = 30;
        for (let s = 0; s <= segments; s++) {
          const t = s / segments;
          let px: number, py: number;

          if (geo.arcCenter === null) {
            px = vertices[i].x + t * (vertices[(i + 1) % n].x - vertices[i].x);
            py = vertices[i].y + t * (vertices[(i + 1) % n].y - vertices[i].y);
          } else {
            const startAngle = geo.arcAngles[0];
            const endAngle = geo.arcAngles[1];
            let delta = endAngle - startAngle;
            if (delta > Math.PI) delta -= 2 * Math.PI;
            if (delta < -Math.PI) delta += 2 * Math.PI;
            const angle = startAngle + t * delta;
            px = geo.arcCenter.x + geo.arcRadius * Math.cos(angle);
            py = geo.arcCenter.y + geo.arcRadius * Math.sin(angle);
          }

          const cp = diskToCanvas({ x: px, y: py }, CX, CY, DISK_RADIUS);
          if (i === 0 && s === 0) ctx.moveTo(cp.x, cp.y);
          else ctx.lineTo(cp.x, cp.y);
        }
      }
      ctx.closePath();
      ctx.fillStyle = isDark
        ? 'rgba(99, 102, 241, 0.15)'
        : 'rgba(99, 102, 241, 0.1)';
      ctx.fill();
      ctx.restore();
    }

    // Draw vertices
    vertices.forEach((v, i) => {
      const cp = diskToCanvas(v, CX, CY, DISK_RADIUS);
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = '#818cf8';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#1e1b4b' : '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Vertex label
      ctx.fillStyle = isDark ? '#e2e8f0' : '#374151';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`v${i + 1}`, cp.x + 8, cp.y - 4);
    });

    // Draw angle arcs and values if 3+ vertices
    const polyData = computePolygonData(vertices);
    if (polyData) {
      polyData.angles.forEach((_, i) => {
        const cp = diskToCanvas(vertices[i], CX, CY, DISK_RADIUS);
        const prev = diskToCanvas(
          vertices[(i - 1 + n) % n],
          CX,
          CY,
          DISK_RADIUS
        );
        const next = diskToCanvas(vertices[(i + 1) % n], CX, CY, DISK_RADIUS);

        // Draw a small arc showing the angle
        const a1 = Math.atan2(prev.y - cp.y, prev.x - cp.x);
        const a2 = Math.atan2(next.y - cp.y, next.x - cp.x);

        ctx.save();
        ctx.strokeStyle = isDark ? '#fbbf24' : '#d97706';
        ctx.lineWidth = 1.5;
        ctx.beginPath();

        let delta = a2 - a1;
        if (delta > Math.PI) delta -= 2 * Math.PI;
        if (delta < -Math.PI) delta += 2 * Math.PI;

        ctx.arc(cp.x, cp.y, 15, a1, a1 + delta, delta < 0);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Instructions
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(
      n < 3
        ? `Click inside the disk to add vertices (${n}/3 minimum)`
        : 'Click to add more vertices. The polygon auto-closes.',
      12,
      HEIGHT - 12
    );
  }, [vertices, isDark]);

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
      const r2 = diskPt.x * diskPt.x + diskPt.y * diskPt.y;
      if (r2 >= 0.95) return;

      setVertices((prev) => [...prev, diskPt]);
    },
    []
  );

  const polyData = computePolygonData(vertices);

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

      {/* Math display */}
      {polyData && (
        <div className="rounded-lg bg-muted/50 p-4 space-y-2 font-mono text-sm">
          <div className="text-foreground">
            <strong>n = {vertices.length}</strong> sides
          </div>
          <div className="text-foreground/80">
            Angles:{' '}
            {polyData.angles
              .map((a) => `${((a * 180) / Math.PI).toFixed(1)}`)
              .join(' + ')}{' '}
            = {((polyData.angleSum * 180) / Math.PI).toFixed(1)}
          </div>
          <div className="text-foreground/80">
            Euclidean angle sum would be:{' '}
            {((vertices.length - 2) * 180).toFixed(0)}
          </div>
          <div className="text-module font-semibold">
            Area = &pi;({vertices.length} &minus; 2) &minus; &Sigma;&alpha;
            <sub>i</sub> = {polyData.area.toFixed(4)}
          </div>
          <div className="text-foreground/80">
            Angular deficit = {((Math.PI * (vertices.length - 2) - polyData.angleSum) * 180 / Math.PI).toFixed(1)}
          </div>
          <div className="text-muted-foreground text-xs pt-1 border-t border-border">
            Gauss&ndash;Bonnet for a geodesic polygon: &int; K dA + &Sigma;
            (exterior angles) = 2&pi;&chi;. With K = &minus;1 and &chi; = 1
            this rearranges to Area = &pi;(n &minus; 2) &minus; &Sigma;
            (interior angles) ={' '}
            {polyData.area.toFixed(4)}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <ActionButton onClick={() => setVertices([])}>
          Clear
        </ActionButton>
        <span className="text-xs text-muted-foreground">
          {vertices.length} vertex{vertices.length !== 1 ? 'es' : ''}
        </span>
        {vertices.length > 0 && (
          <ActionButton onClick={() => setVertices((prev) => prev.slice(0, -1))}>
            Undo Last
          </ActionButton>
        )}
      </div>
    </div>
  );
}
