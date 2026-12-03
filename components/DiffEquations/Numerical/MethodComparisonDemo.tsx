'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

interface MethodResult {
  name: string;
  color: string;
  points: { x: number; y: number }[];
  finalValue: number;
  finalError: number;
  order: string;
}

// dy/dx = -2xy, exact: e^(-x^2), y(0)=1
const f = (x: number, y: number) => -2 * x * y;
const exact = (x: number) => Math.exp(-x * x);

function solveEuler(h: number, xEnd: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: 0, y: 1 }];
  let x = 0;
  let y = 1;
  const n = Math.ceil(xEnd / h);
  for (let i = 0; i < n; i++) {
    const slope = f(x, y);
    y = y + h * slope;
    x = x + h;
    pts.push({ x, y });
  }
  return pts;
}

function solveHeun(h: number, xEnd: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: 0, y: 1 }];
  let x = 0;
  let y = 1;
  const n = Math.ceil(xEnd / h);
  for (let i = 0; i < n; i++) {
    const k1 = f(x, y);
    const yPredict = y + h * k1;
    const k2 = f(x + h, yPredict);
    y = y + (h / 2) * (k1 + k2);
    x = x + h;
    pts.push({ x, y });
  }
  return pts;
}

function solveRK4(h: number, xEnd: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: 0, y: 1 }];
  let x = 0;
  let y = 1;
  const n = Math.ceil(xEnd / h);
  for (let i = 0; i < n; i++) {
    const k1 = f(x, y);
    const k2 = f(x + h / 2, y + (h / 2) * k1);
    const k3 = f(x + h / 2, y + (h / 2) * k2);
    const k4 = f(x + h, y + h * k3);
    y = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    x = x + h;
    pts.push({ x, y });
  }
  return pts;
}

export function MethodComparisonDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stepSize, setStepSize] = useState(0.3);

  const W = 700;
  const H = 400;
  const pad = { top: 35, bottom: 35, left: 50, right: 30 };
  const xEnd = 3;

  const computeMethods = useCallback(
    (h: number): MethodResult[] => {
      const eulerPts = solveEuler(h, xEnd);
      const heunPts = solveHeun(h, xEnd);
      const rk4Pts = solveRK4(h, xEnd);

      const eulerFinal = eulerPts[eulerPts.length - 1];
      const heunFinal = heunPts[heunPts.length - 1];
      const rk4Final = rk4Pts[rk4Pts.length - 1];

      return [
        {
          name: 'Euler',
          color: '#ef4444',
          points: eulerPts,
          finalValue: eulerFinal.y,
          finalError: Math.abs(exact(eulerFinal.x) - eulerFinal.y),
          order: 'O(h)',
        },
        {
          name: 'Heun (Improved Euler)',
          color: '#eab308',
          points: heunPts,
          finalValue: heunFinal.y,
          finalError: Math.abs(exact(heunFinal.x) - heunFinal.y),
          order: 'O(h^2)',
        },
        {
          name: 'RK4',
          color: '#22c55e',
          points: rk4Pts,
          finalValue: rk4Final.y,
          finalError: Math.abs(exact(rk4Final.x) - rk4Final.y),
          order: 'O(h^4)',
        },
      ];
    },
    [],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== W * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const methods = computeMethods(stepSize);

    // Compute y range
    const xMin = -0.2;
    const xMax = xEnd + 0.3;
    let yMin = -0.1;
    let yMax = 1.2;
    for (const m of methods) {
      for (const p of m.points) {
        if (isFinite(p.y)) {
          yMin = Math.min(yMin, p.y - 0.1);
          yMax = Math.max(yMax, p.y + 0.1);
        }
      }
    }

    const toX = (x: number) =>
      pad.left + ((x - xMin) / (xMax - xMin)) * (W - pad.left - pad.right);
    const toY = (y: number) =>
      pad.top + ((yMax - y) / (yMax - yMin)) * (H - pad.top - pad.bottom);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= xEnd; x += 0.5) {
      ctx.beginPath();
      ctx.moveTo(toX(x), pad.top);
      ctx.lineTo(toX(x), H - pad.bottom);
      ctx.stroke();
    }
    for (let y = Math.ceil(yMin * 5) / 5; y <= yMax; y += 0.2) {
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(y));
      ctx.lineTo(W - pad.right, toY(y));
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    if (xMin <= 0 && xMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(toX(0), pad.top);
      ctx.lineTo(toX(0), H - pad.bottom);
      ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(0));
      ctx.lineTo(W - pad.right, toY(0));
      ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= xEnd; x += 1) {
      ctx.fillText(x.toFixed(0), toX(x), H - pad.bottom + 14);
    }
    ctx.textAlign = 'right';
    for (let y = 0; y <= yMax; y += 0.5) {
      if (y >= yMin) ctx.fillText(y.toFixed(1), pad.left - 6, toY(y) + 3);
    }

    // Exact solution
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let x = 0; x <= xEnd; x += 0.02) {
      const ey = exact(x);
      if (x === 0) ctx.moveTo(toX(x), toY(ey));
      else ctx.lineTo(toX(x), toY(ey));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Method curves
    for (const m of methods) {
      // Line
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < m.points.length; i++) {
        const p = m.points[i];
        if (!isFinite(p.y)) break;
        if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
        else ctx.lineTo(toX(p.x), toY(p.y));
      }
      ctx.stroke();

      // Dots
      for (const p of m.points) {
        if (!isFinite(p.y)) break;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(toX(p.x), toY(p.y), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `Method Comparison: dy/dx = -2xy  |  h = ${stepSize.toFixed(2)}`,
      W / 2,
      18,
    );

    // Legend
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    const legendX = pad.left + 10;
    let legendY = pad.top + 14;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('--- Exact (white)', legendX, legendY);
    legendY += 14;
    for (const m of methods) {
      ctx.fillStyle = m.color;
      fillMathText(ctx, `--- ${m.name}`, legendX, legendY);
      legendY += 14;
    }
  }, [stepSize, computeMethods]);

  useEffect(() => {
    draw();
  }, [draw]);

  const methods = computeMethods(stepSize);
  const exactFinal = exact(xEnd);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[250px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Step size h = <MathText>{stepSize.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={0.05}
              max={1.0}
              step={0.05}
              value={stepSize}
              onChange={(e) => setStepSize(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Results table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground border-b border-border">
                <th className="py-1 pr-4">Method</th>
                <th className="py-1 pr-4 font-mono">y(3)</th>
                <th className="py-1 pr-4 font-mono">Error</th>
                <th className="py-1">Order</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-muted-foreground border-b border-border">
                <td className="py-1 pr-4 font-medium">Exact</td>
                <td className="py-1 pr-4 font-mono"><MathText>{exactFinal.toFixed(8)}</MathText></td>
                <td className="py-1 pr-4 font-mono">---</td>
                <td className="py-1">---</td>
              </tr>
              {methods.map((m) => (
                <tr
                  key={m.name}
                  className="border-b border-border"
                  style={{ color: m.color }}
                >
                  <td className="py-1 pr-4 font-medium"><MathText>{m.name}</MathText></td>
                  <td className="py-1 pr-4 font-mono"><MathText>{m.finalValue.toFixed(8)}</MathText></td>
                  <td className="py-1 pr-4 font-mono"><MathText>{m.finalError.toExponential(3)}</MathText></td>
                  <td className="py-1 font-mono"><MathText>{m.order}</MathText></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground">
          Higher-order methods achieve much better accuracy for the same step size. RK4 (4th order) is
          dramatically more accurate than Euler (1st order), especially with larger steps.
        </p>
      </div>
    </div>
  );
}
