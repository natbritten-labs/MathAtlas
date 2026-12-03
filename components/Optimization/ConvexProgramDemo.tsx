'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 600;
const H = 450;
const PAD = 50;

function evalConvex(x: number, y: number): number {
  return 2 * (x - 3) * (x - 3) + 3 * (y - 2.5) * (y - 2.5);
}

function evalNonConvex(x: number, y: number): number {
  return Math.sin(x * 1.2) * Math.cos(y * 1.2) + 0.05 * ((x - 3) * (x - 3) + (y - 3) * (y - 3));
}

const CONVEX_REGION = [
  { x: 1, y: 1 },
  { x: 5.5, y: 0.5 },
  { x: 6, y: 3 },
  { x: 4, y: 5.5 },
  { x: 1.5, y: 4 },
];

const NON_CONVEX_REGION = [
  { x: 0.5, y: 0.5 },
  { x: 3, y: 0.5 },
  { x: 5.5, y: 1 },
  { x: 6, y: 3 },
  { x: 5, y: 5 },
  { x: 2.5, y: 3.5 },
  { x: 1.5, y: 5.5 },
  { x: 0.5, y: 3 },
];

function pointInPolygon(px: number, py: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function findMinima(
  evalFn: (x: number, y: number) => number,
  region: { x: number; y: number }[],
): { x: number; y: number; val: number }[] {
  const results: { x: number; y: number; val: number }[] = [];
  const step = 0.05;
  for (let x = 0; x <= 7; x += step) {
    for (let y = 0; y <= 6; y += step) {
      if (!pointInPolygon(x, y, region)) continue;
      const v = evalFn(x, y);
      const isLocal =
        evalFn(x + step, y) >= v &&
        evalFn(x - step, y) >= v &&
        evalFn(x, y + step) >= v &&
        evalFn(x, y - step) >= v;
      if (isLocal) {
        const tooClose = results.some(
          (r) => Math.hypot(r.x - x, r.y - y) < 0.6,
        );
        if (!tooClose) results.push({ x, y, val: v });
      }
    }
  }
  results.sort((a, b) => a.val - b.val);
  return results;
}

export function ConvexProgramDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<'convex' | 'nonconvex'>('convex');

  const toX = useCallback((x: number) => PAD + (x / 7) * (W - 2 * PAD), []);
  const toY = useCallback((y: number) => H - PAD - (y / 6) * (H - 2 * PAD), []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const evalFn = mode === 'convex' ? evalConvex : evalNonConvex;
    const region = mode === 'convex' ? CONVEX_REGION : NON_CONVEX_REGION;

    // Contour plot
    const step = 3;
    for (let px = PAD; px < W - PAD; px += step) {
      for (let py = PAD; py < H - PAD; py += step) {
        const mx = ((px - PAD) / (W - 2 * PAD)) * 7;
        const my = ((H - PAD - py) / (H - 2 * PAD)) * 6;
        const v = evalFn(mx, my);
        const inRegion = pointInPolygon(mx, my, region);
        const norm = mode === 'convex'
          ? Math.min(v / 40, 1)
          : (Math.sin(v * 3) + 1) / 2;
        const r = Math.floor(30 + norm * 60);
        const g = Math.floor(30 + norm * 40);
        const b = Math.floor(80 + norm * 120);
        const alpha = inRegion ? 0.8 : 0.2;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fillRect(px, py, step, step);
      }
    }

    // Draw contour lines
    const levels = mode === 'convex' ? [2, 5, 10, 18, 28, 40] : [-0.8, -0.4, 0, 0.4, 0.8, 1.2];
    ctx.strokeStyle = 'rgba(129, 140, 248, 0.3)';
    ctx.lineWidth = 0.8;
    for (const level of levels) {
      for (let px = PAD; px < W - PAD - step; px += step) {
        for (let py = PAD; py < H - PAD - step; py += step) {
          const mx = ((px - PAD) / (W - 2 * PAD)) * 7;
          const my = ((H - PAD - py) / (H - 2 * PAD)) * 6;
          const v = evalFn(mx, my);
          const vr = evalFn(mx + (step / (W - 2 * PAD)) * 7, my);
          if ((v - level) * (vr - level) < 0) {
            ctx.beginPath();
            ctx.arc(px, py, 1, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    // Feasible region border
    ctx.beginPath();
    ctx.moveTo(toX(region[0].x), toY(region[0].y));
    for (let i = 1; i < region.length; i++) {
      ctx.lineTo(toX(region[i].x), toY(region[i].y));
    }
    ctx.closePath();
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Minima
    const minima = findMinima(evalFn, region);
    if (minima.length > 0) {
      // Global minimum
      const gm = minima[0];
      ctx.beginPath();
      ctx.arc(toX(gm.x), toY(gm.y), 8, 0, Math.PI * 2);
      ctx.fillStyle = '#22c55e';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Global', toX(gm.x), toY(gm.y) - 14);

      // Other local minima
      for (let i = 1; i < minima.length; i++) {
        const lm = minima[i];
        ctx.beginPath();
        ctx.arc(toX(lm.x), toY(lm.y), 6, 0, Math.PI * 2);
        ctx.fillStyle = '#f97316';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.font = '9px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('Local', toX(lm.x), toY(lm.y) - 11);
      }
    }

    // Label
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'left';
    if (mode === 'convex') {
      ctx.fillStyle = '#4ade80';
      ctx.fillText('Any local minimum is global \u2713', PAD + 4, 24);
    } else {
      ctx.fillStyle = '#fb923c';
      ctx.fillText('Local \u2260 Global \u2717', PAD + 4, 24);
    }

    // Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'right';
    ctx.fillText('Feasible region in indigo', W - PAD, 24);
  }, [mode, toX, toY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-foreground/80">Mode:</span>
          <ToggleButton
            pressed={mode === 'convex'}
            onPressedChange={() => setMode('convex')}
            size="default"
          >
            Convex
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'nonconvex'}
            onPressedChange={() => setMode('nonconvex')}
            size="default"
          >
            Non-Convex
          </ToggleButton>
        </div>
        <p className="text-xs text-muted-foreground">
          {mode === 'convex'
            ? 'Convex feasible region with convex objective. The single optimum is both local and global.'
            : 'Non-convex region with non-convex objective. Multiple local minima exist; only one is the global minimum.'}
        </p>
      </div>
    </div>
  );
}
