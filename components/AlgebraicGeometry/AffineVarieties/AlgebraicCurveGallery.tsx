'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface CurvePreset {
  name: string;
  label: string;
  f: (x: number, y: number) => number;
}

const PRESETS: CurvePreset[] = [
  {
    name: 'circle',
    label: 'Circle: x\u00b2 + y\u00b2 - 1 = 0',
    f: (x, y) => x * x + y * y - 1,
  },
  {
    name: 'ellipse',
    label: 'Ellipse: x\u00b2 + 4y\u00b2 - 4 = 0',
    f: (x, y) => x * x + 4 * y * y - 4,
  },
  {
    name: 'lemniscate',
    label: 'Lemniscate: (x\u00b2+y\u00b2)\u00b2 - 2(x\u00b2-y\u00b2) = 0',
    f: (x, y) => {
      const r2 = x * x + y * y;
      return r2 * r2 - 2 * (x * x - y * y);
    },
  },
  {
    name: 'folium',
    label: 'Folium of Descartes: x\u00b3 + y\u00b3 - 3xy = 0',
    f: (x, y) => x * x * x + y * y * y - 3 * x * y,
  },
  {
    name: 'cubic',
    label: 'Cubic: y\u00b2 - x\u00b3 + x = 0',
    f: (x, y) => y * y - x * x * x + x,
  },
];

const CANVAS_W = 600;
const CANVAS_H = 500;

export function AlgebraicCurveGallery({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);

  const xMin = -3, xMax = 3;
  const yMin = -2.5, yMax = 2.5;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const preset = PRESETS[presetIdx];
    const f = preset.f;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin); gx <= xMax; gx++) {
      const sx = ((gx - xMin) / (xMax - xMin)) * CANVAS_W;
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, CANVAS_H); ctx.stroke();
    }
    for (let gy = Math.ceil(yMin); gy <= yMax; gy++) {
      const sy = CANVAS_H - ((gy - yMin) / (yMax - yMin)) * CANVAS_H;
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(CANVAS_W, sy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const axisY = CANVAS_H - ((0 - yMin) / (yMax - yMin)) * CANVAS_H;
    ctx.beginPath(); ctx.moveTo(0, axisY); ctx.lineTo(CANVAS_W, axisY); ctx.stroke();
    const axisX = ((0 - xMin) / (xMax - xMin)) * CANVAS_W;
    ctx.beginPath(); ctx.moveTo(axisX, 0); ctx.lineTo(axisX, CANVAS_H); ctx.stroke();

    // Marching squares for zero contour
    const gridRes = 400;
    const dx = (xMax - xMin) / gridRes;
    const dy = (yMax - yMin) / gridRes;

    // Evaluate f on grid
    const vals: number[][] = [];
    for (let i = 0; i <= gridRes; i++) {
      vals[i] = [];
      for (let j = 0; j <= gridRes; j++) {
        const px = xMin + i * dx;
        const py = yMin + j * dy;
        vals[i][j] = f(px, py);
      }
    }

    // Draw contour segments using marching squares
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#8b5cf6';
    ctx.shadowBlur = 8;

    for (let i = 0; i < gridRes; i++) {
      for (let j = 0; j < gridRes; j++) {
        const v00 = vals[i][j];
        const v10 = vals[i + 1][j];
        const v01 = vals[i][j + 1];
        const v11 = vals[i + 1][j + 1];

        // Cell corners in screen coords
        const sx0 = (i / gridRes) * CANVAS_W;
        const sx1 = ((i + 1) / gridRes) * CANVAS_W;
        const sy0 = CANVAS_H - (j / gridRes) * CANVAS_H;
        const sy1 = CANVAS_H - ((j + 1) / gridRes) * CANVAS_H;

        // Linear interpolation helper
        const lerp = (a: number, b: number, va: number, vb: number) => {
          if (Math.abs(va - vb) < 1e-12) return (a + b) / 2;
          return a + (b - a) * (-va / (vb - va));
        };

        // Edge midpoints (where contour crosses)
        const bottom = { x: lerp(sx0, sx1, v00, v10), y: sy0 }; // bottom edge
        const top = { x: lerp(sx0, sx1, v01, v11), y: sy1 };    // top edge
        const left = { x: sx0, y: lerp(sy0, sy1, v00, v01) };    // left edge
        const right = { x: sx1, y: lerp(sy0, sy1, v10, v11) };   // right edge

        // Classification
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
            // Ambiguous: use center value to decide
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
          default: break; // 0 and 15: no contour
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

    // Label
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText(preset.label, 12, 24);
  }, [presetIdx, xMin, xMax, yMin, yMax]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Curve Preset
          </label>
          <select
            value={presetIdx}
            onChange={(e) => setPresetIdx(Number(e.target.value))}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
          >
            {PRESETS.map((p, i) => (
              <option key={i} value={i}>{p.label}</option>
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

      <p className="text-xs text-muted-foreground">
        The zero locus V(f) is rendered using marching squares on a fine grid. Select a preset to explore different plane algebraic curves.
      </p>
    </div>
  );
}
