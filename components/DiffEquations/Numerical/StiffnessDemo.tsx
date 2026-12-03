'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

// Stiff ODE: dy/dt = -lambda*(y - sin(t)) + cos(t)
// Exact solution (for y(0) = 0): y(t) = sin(t) + C*exp(-lambda*t), where C = y0 - sin(0) = y0
// With y(0) = 0, exact is y(t) = sin(t) - sin(0)*exp(-lambda*t) = sin(t) (transient dies fast)
// More precisely: y(t) = sin(t) + (y0 - 0)*exp(-lambda*t)
const LAMBDA = 1000;
const Y0 = 0;

function exactSolution(t: number): number {
  return Math.sin(t) + Y0 * Math.exp(-LAMBDA * t);
}

function fStiff(t: number, y: number): number {
  return -LAMBDA * (y - Math.sin(t)) + Math.cos(t);
}

// Forward Euler
function solveExplicitEuler(
  h: number,
  tEnd: number,
  maxSteps: number,
): { t: number; y: number }[] {
  const pts: { t: number; y: number }[] = [{ t: 0, y: Y0 }];
  let t = 0;
  let y = Y0;
  let steps = 0;
  while (t < tEnd && steps < maxSteps) {
    y = y + h * fStiff(t, y);
    t = t + h;
    steps++;
    pts.push({ t, y });
    // Break if exploding
    if (Math.abs(y) > 1e6) break;
  }
  return pts;
}

// Backward Euler (implicit): y_{n+1} = y_n + h * f(t_{n+1}, y_{n+1})
// y_{n+1} = y_n + h * [-lambda*(y_{n+1} - sin(t_{n+1})) + cos(t_{n+1})]
// y_{n+1} = y_n + h*(-lambda*y_{n+1} + lambda*sin(t_{n+1}) + cos(t_{n+1}))
// y_{n+1} (1 + h*lambda) = y_n + h*(lambda*sin(t_{n+1}) + cos(t_{n+1}))
// y_{n+1} = [y_n + h*(lambda*sin(t_{n+1}) + cos(t_{n+1}))] / (1 + h*lambda)
function solveBackwardEuler(
  h: number,
  tEnd: number,
  maxSteps: number,
): { t: number; y: number }[] {
  const pts: { t: number; y: number }[] = [{ t: 0, y: Y0 }];
  let t = 0;
  let y = Y0;
  let steps = 0;
  while (t < tEnd && steps < maxSteps) {
    const tNext = t + h;
    y = (y + h * (LAMBDA * Math.sin(tNext) + Math.cos(tNext))) / (1 + h * LAMBDA);
    t = tNext;
    steps++;
    pts.push({ t, y });
  }
  return pts;
}

interface PanelData {
  label: string;
  points: { t: number; y: number }[];
  stepCount: number;
  exploded: boolean;
  color: string;
}

export function StiffnessDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [eulerH, setEulerH] = useState(0.003);

  const W = 700;
  const panelH = 200;
  const totalH = panelH * 3 + 50; // 3 panels + gap
  const pad = { top: 25, bottom: 25, left: 55, right: 20 };
  const tEnd = 8;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== W * dpr) {
      canvas.width = W * dpr;
      canvas.height = totalH * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.clearRect(0, 0, W, totalH);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, totalH);

    // Compute the three solutions
    const stableH = 0.0001;
    const eulerLarge = solveExplicitEuler(eulerH, tEnd, 100000);
    const eulerSmall = solveExplicitEuler(stableH, tEnd, 200000);
    const backwardEuler = solveBackwardEuler(eulerH, tEnd, 100000);

    const panels: PanelData[] = [
      {
        label: `Forward Euler (h=${eulerH})`,
        points: eulerLarge,
        stepCount: eulerLarge.length - 1,
        exploded: eulerLarge.length > 0 && Math.abs(eulerLarge[eulerLarge.length - 1].y) > 100,
        color: '#ef4444',
      },
      {
        label: `Forward Euler (h=${stableH})`,
        points: eulerSmall,
        stepCount: eulerSmall.length - 1,
        exploded: false,
        color: '#eab308',
      },
      {
        label: `Backward Euler (h=${eulerH})`,
        points: backwardEuler,
        stepCount: backwardEuler.length - 1,
        exploded: false,
        color: '#22c55e',
      },
    ];

    panels.forEach((panel, idx) => {
      const yOffset = idx * (panelH + 17) + 8;

      // Panel background
      ctx.fillStyle = '#0e0e20';
      ctx.fillRect(0, yOffset, W, panelH);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, yOffset, W, panelH);

      const plotTop = yOffset + pad.top;
      const plotBot = yOffset + panelH - pad.bottom;
      const plotH = plotBot - plotTop;

      const tMin = -0.2;
      const tMax = tEnd + 0.3;
      const yMin = -1.8;
      const yMax = 1.8;

      const toX = (t: number) =>
        pad.left + ((t - tMin) / (tMax - tMin)) * (W - pad.left - pad.right);
      const toY = (y: number) => plotTop + ((yMax - y) / (yMax - yMin)) * plotH;

      // Grid
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      for (let t = 0; t <= tEnd; t += 2) {
        ctx.beginPath();
        ctx.moveTo(toX(t), plotTop);
        ctx.lineTo(toX(t), plotBot);
        ctx.stroke();
      }
      for (let y = -1; y <= 1; y += 1) {
        ctx.beginPath();
        ctx.moveTo(pad.left, toY(y));
        ctx.lineTo(W - pad.right, toY(y));
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(toX(0), plotTop);
      ctx.lineTo(toX(0), plotBot);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad.left, toY(0));
      ctx.lineTo(W - pad.right, toY(0));
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      for (let t = 0; t <= tEnd; t += 2) {
        ctx.fillText(t.toFixed(0), toX(t), plotBot + 12);
      }
      ctx.textAlign = 'right';
      for (let y = -1; y <= 1; y += 1) {
        ctx.fillText(y.toFixed(0), pad.left - 4, toY(y) + 3);
      }

      // Exact solution: y = sin(t)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let t = 0; t <= tEnd; t += 0.02) {
        const ey = exactSolution(t);
        if (t === 0) ctx.moveTo(toX(t), toY(ey));
        else ctx.lineTo(toX(t), toY(ey));
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Method curve
      ctx.strokeStyle = panel.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      let started = false;
      // For large datasets, sample points
      const maxPtsToShow = 3000;
      const skip = Math.max(1, Math.floor(panel.points.length / maxPtsToShow));
      for (let i = 0; i < panel.points.length; i += skip) {
        const p = panel.points[i];
        if (!isFinite(p.y) || p.y < yMin * 5 || p.y > yMax * 5) {
          if (started) {
            ctx.stroke();
            ctx.beginPath();
            started = false;
          }
          continue;
        }
        const cy = Math.max(plotTop - 5, Math.min(plotBot + 5, toY(p.y)));
        if (!started) {
          ctx.moveTo(toX(p.t), cy);
          started = true;
        } else {
          ctx.lineTo(toX(p.t), cy);
        }
      }
      ctx.stroke();

      // Panel title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(panel.label, pad.left + 5, yOffset + 16);

      // Step count
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${panel.stepCount.toLocaleString()} steps`,
        W - pad.right - 5,
        yOffset + 16,
      );

      // Exploded warning
      if (panel.exploded) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('UNSTABLE - Solution exploded!', W / 2, plotTop + plotH / 2);
      }
    });
  }, [eulerH]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: totalH, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[250px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Forward Euler step size: h = {eulerH.toFixed(4)}
              <span className="ml-2 text-xs text-gray-500">
                (stability limit: h &lt; 2/1000 = 0.002)
              </span>
            </label>
            <RangeInput
              min={0.0001}
              max={0.01}
              step={0.0001}
              value={eulerH}
              onChange={(e) => setEulerH(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-red-900/20 border border-red-800/30 rounded p-2">
            <div className="font-medium text-red-400 mb-1">Panel 1: Forward Euler (large h)</div>
            <div className="text-gray-400">
              When h &gt; 2/lambda, the explicit method oscillates and explodes. The solution is
              completely wrong.
            </div>
          </div>
          <div className="bg-yellow-900/20 border border-yellow-800/30 rounded p-2">
            <div className="font-medium text-yellow-400 mb-1">Panel 2: Forward Euler (tiny h)</div>
            <div className="text-gray-400">
              With h small enough, forward Euler is stable but needs thousands of steps. This is
              computationally expensive.
            </div>
          </div>
          <div className="bg-green-900/20 border border-green-800/30 rounded p-2">
            <div className="font-medium text-green-400 mb-1">Panel 3: Backward Euler (large h)</div>
            <div className="text-gray-400">
              The implicit method remains stable even with large steps. It tracks the exact solution
              without exploding.
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Stiff equations have components that decay at vastly different rates. Explicit methods like
          forward Euler require tiny steps (h &lt; 2/lambda) to avoid instability, while implicit methods
          like backward Euler remain stable at any step size.
        </p>
      </div>
    </div>
  );
}
