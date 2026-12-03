'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface CurveOption {
  name: string;
  degree: number;
  f: (x: number, y: number) => number;
}

const CURVE_OPTIONS: CurveOption[] = [
  { name: 'Line: y - x', degree: 1, f: (x, y) => y - x },
  { name: 'Line: y - 0.5', degree: 1, f: (_x, y) => y - 0.5 },
  { name: 'Line: x + y - 1', degree: 1, f: (x, y) => x + y - 1 },
  { name: 'Circle: x\u00b2+y\u00b2-1', degree: 2, f: (x, y) => x * x + y * y - 1 },
  { name: 'Ellipse: x\u00b2+4y\u00b2-4', degree: 2, f: (x, y) => x * x + 4 * y * y - 4 },
  { name: 'Parabola: y-x\u00b2', degree: 2, f: (x, y) => y - x * x },
  { name: 'Cubic: y\u00b2-x\u00b3+x', degree: 3, f: (x, y) => y * y - x * x * x + x },
  { name: 'Cubic: y-x\u00b3', degree: 3, f: (x, y) => y - x * x * x },
  { name: 'Folium: x\u00b3+y\u00b3-3xy', degree: 3, f: (x, y) => x * x * x + y * y * y - 3 * x * y },
];

const CANVAS_W = 600;
const CANVAS_H = 450;

export function IntersectionCounter({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [curve1Idx, setCurve1Idx] = useState(3); // circle
  const [curve2Idx, setCurve2Idx] = useState(0); // line y=x

  const xMin = -3, xMax = 3;
  const yMin = -2.25, yMax = 2.25;

  const toScreen = useCallback((px: number, py: number): [number, number] => {
    const sx = ((px - xMin) / (xMax - xMin)) * CANVAS_W;
    const sy = CANVAS_H - ((py - yMin) / (yMax - yMin)) * CANVAS_H;
    return [sx, sy];
  }, [xMin, xMax, yMin, yMax]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const c1 = CURVE_OPTIONS[curve1Idx];
    const c2 = CURVE_OPTIONS[curve2Idx];

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin); gx <= xMax; gx++) {
      const [sx] = toScreen(gx, 0);
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, CANVAS_H); ctx.stroke();
    }
    for (let gy = Math.ceil(yMin); gy <= yMax; gy++) {
      const [, sy] = toScreen(0, gy);
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(CANVAS_W, sy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const [, axisY] = toScreen(0, 0);
    ctx.beginPath(); ctx.moveTo(0, axisY); ctx.lineTo(CANVAS_W, axisY); ctx.stroke();
    const [axisX] = toScreen(0, 0);
    ctx.beginPath(); ctx.moveTo(axisX, 0); ctx.lineTo(axisX, CANVAS_H); ctx.stroke();

    // Marching squares helper
    const gridRes = 350;
    const dx = (xMax - xMin) / gridRes;
    const dy = (yMax - yMin) / gridRes;

    const drawContour = (f: (x: number, y: number) => number, color: string) => {
      const vals: number[][] = [];
      for (let i = 0; i <= gridRes; i++) {
        vals[i] = [];
        for (let j = 0; j <= gridRes; j++) {
          vals[i][j] = f(xMin + i * dx, yMin + j * dy);
        }
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;

      for (let i = 0; i < gridRes; i++) {
        for (let j = 0; j < gridRes; j++) {
          const v00 = vals[i][j];
          const v10 = vals[i + 1][j];
          const v01 = vals[i][j + 1];
          const v11 = vals[i + 1][j + 1];

          const sx0 = (i / gridRes) * CANVAS_W;
          const sx1 = ((i + 1) / gridRes) * CANVAS_W;
          const sy0 = CANVAS_H - (j / gridRes) * CANVAS_H;
          const sy1 = CANVAS_H - ((j + 1) / gridRes) * CANVAS_H;

          const lerp = (a: number, b: number, va: number, vb: number) => {
            if (Math.abs(va - vb) < 1e-12) return (a + b) / 2;
            return a + (b - a) * (-va / (vb - va));
          };

          const bottom = { x: lerp(sx0, sx1, v00, v10), y: sy0 };
          const top = { x: lerp(sx0, sx1, v01, v11), y: sy1 };
          const left = { x: sx0, y: lerp(sy0, sy1, v00, v01) };
          const right = { x: sx1, y: lerp(sy0, sy1, v10, v11) };

          const idx =
            (v00 > 0 ? 1 : 0) |
            (v10 > 0 ? 2 : 0) |
            (v01 > 0 ? 4 : 0) |
            (v11 > 0 ? 8 : 0);

          const segments: { x: number; y: number }[][] = [];
          switch (idx) {
            case 1: case 14: segments.push([bottom, left]); break;
            case 2: case 13: segments.push([bottom, right]); break;
            case 3: case 12: segments.push([left, right]); break;
            case 4: case 11: segments.push([left, top]); break;
            case 5: case 10: {
              const center = (v00 + v10 + v01 + v11) / 4;
              if ((idx === 5 && center > 0) || (idx === 10 && center <= 0)) {
                segments.push([bottom, right], [left, top]);
              } else {
                segments.push([bottom, left], [right, top]);
              }
              break;
            }
            case 6: case 9: segments.push([bottom, top]); break;
            case 7: case 8: segments.push([right, top]); break;
            default: break;
          }

          for (const seg of segments) {
            ctx.beginPath();
            ctx.moveTo(seg[0].x, seg[0].y);
            ctx.lineTo(seg[1].x, seg[1].y);
            ctx.stroke();
          }
        }
      }
      ctx.shadowBlur = 0;
    };

    // Draw both curves
    drawContour(c1.f, '#8b5cf6'); // violet
    drawContour(c2.f, '#22d3ee'); // cyan

    // Find approximate intersection points
    const intersections: { x: number; y: number }[] = [];
    const threshold = 0.08;
    const searchRes = 500;
    const sdx = (xMax - xMin) / searchRes;
    const sdy = (yMax - yMin) / searchRes;

    for (let i = 0; i < searchRes; i++) {
      for (let j = 0; j < searchRes; j++) {
        const px = xMin + (i + 0.5) * sdx;
        const py = yMin + (j + 0.5) * sdy;
        const v1 = c1.f(px, py);
        const v2 = c2.f(px, py);

        if (Math.abs(v1) < threshold && Math.abs(v2) < threshold) {
          // Newton-like refinement
          let rx = px, ry = py;
          for (let iter = 0; iter < 10; iter++) {
            const h = 1e-6;
            const f1 = c1.f(rx, ry);
            const f2 = c2.f(rx, ry);
            const f1x = (c1.f(rx + h, ry) - f1) / h;
            const f1y = (c1.f(rx, ry + h) - f1) / h;
            const f2x = (c2.f(rx + h, ry) - f2) / h;
            const f2y = (c2.f(rx, ry + h) - f2) / h;
            const det = f1x * f2y - f1y * f2x;
            if (Math.abs(det) < 1e-12) break;
            rx -= (f1 * f2y - f2 * f1y) / det;
            ry -= (f2 * f1x - f1 * f2x) / det;
          }

          if (rx >= xMin && rx <= xMax && ry >= yMin && ry <= yMax) {
            // Check not a duplicate
            const isDup = intersections.some(
              (p) => Math.abs(p.x - rx) < 0.15 && Math.abs(p.y - ry) < 0.15
            );
            if (!isDup && Math.abs(c1.f(rx, ry)) < 0.05 && Math.abs(c2.f(rx, ry)) < 0.05) {
              intersections.push({ x: rx, y: ry });
            }
          }
        }
      }
    }

    // Draw intersection points
    for (const pt of intersections) {
      const [sx, sy] = toScreen(pt.x, pt.y);
      // Glow
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 12);
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - 12, sy - 12, 24, 24);
      // Dot
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f97316';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Counter display
    const expected = c1.degree * c2.degree;
    const visible = intersections.length;

    ctx.fillStyle = '#0a0a1acc';
    ctx.fillRect(CANVAS_W - 260, 8, 252, 44);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(CANVAS_W - 260, 8, 252, 44);

    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#f97316';
    ctx.fillText(`Expected: ${c1.degree}\u00d7${c2.degree} = ${expected}`, CANVAS_W - 250, 28);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Visible (real affine): ${visible}`, CANVAS_W - 250, 46);
  }, [curve1Idx, curve2Idx, toScreen, xMin, xMax, yMin, yMax]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Curve 1 (violet)
          </label>
          <select
            value={curve1Idx}
            onChange={(e) => setCurve1Idx(Number(e.target.value))}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
          >
            {CURVE_OPTIONS.map((c, i) => (
              <option key={i} value={i}>{c.name} (deg {c.degree})</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[180px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Curve 2 (cyan)
          </label>
          <select
            value={curve2Idx}
            onChange={(e) => setCurve2Idx(Number(e.target.value))}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
          >
            {CURVE_OPTIONS.map((c, i) => (
              <option key={i} value={i}>{c.name} (deg {c.degree})</option>
            ))}
          </select>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-lg border border-border"
      />

      <div className="flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-violet-500" />
          <span className="text-muted-foreground">Curve 1</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
          <span className="text-muted-foreground">Curve 2</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-orange-500" />
          <span className="text-muted-foreground">Intersections</span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        B&eacute;zout&apos;s theorem predicts d<sub>1</sub>&times;d<sub>2</sub> intersections in projective space over an algebraically closed field. The visible count may be fewer because some intersections are complex, at infinity, or have multiplicity &gt; 1.
      </p>
    </div>
  );
}
