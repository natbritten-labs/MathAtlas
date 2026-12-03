'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Trail { points: { x: number; y: number }[]; minimumIdx: number }
interface Minimum { x: number; y: number; val: number }

function landscape(x: number, y: number): number {
  return 2 + x * x + y * y - Math.cos(3 * Math.PI * x) - Math.cos(3 * Math.PI * y);
}

function gradX(x: number, _y: number): number {
  return 2 * x + 3 * Math.PI * Math.sin(3 * Math.PI * x);
}

function gradY(_x: number, y: number): number {
  return 2 * y + 3 * Math.PI * Math.sin(3 * Math.PI * y);
}

export function LossLandscapeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [trails, setTrails] = useState<Trail[]>([]);
  const W = 700, H = 500;
  const xMin = -2, xMax = 2, yMin = -2, yMax = 2;

  const toCanvasX = useCallback((x: number) => ((x - xMin) / (xMax - xMin)) * W, []);
  const toCanvasY = useCallback((y: number) => ((yMax - y) / (yMax - yMin)) * H, []);
  const fromCanvasX = useCallback((cx: number, rect: DOMRect) => xMin + (cx / rect.width) * (xMax - xMin), []);
  const fromCanvasY = useCallback((cy: number, rect: DOMRect) => yMax - (cy / rect.height) * (yMax - yMin), []);

  const contourImage = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const offscreen = document.createElement('canvas');
    offscreen.width = W;
    offscreen.height = H;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return null;
    const imgData = ctx.createImageData(W, H);
    const maxVal = 8;
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const x = xMin + (px / W) * (xMax - xMin);
        const y = yMax - (py / H) * (yMax - yMin);
        const v = landscape(x, y);
        const t = Math.min(v / maxVal, 1);
        const idx = (py * W + px) * 4;
        imgData.data[idx] = Math.floor(10 + t * 40);
        imgData.data[idx + 1] = Math.floor(10 + (1 - t) * 60);
        imgData.data[idx + 2] = Math.floor(40 + (1 - t) * 180);
        imgData.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    // Draw contour lines
    const levels = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7];
    ctx.strokeStyle = 'rgba(200, 200, 255, 0.15)';
    ctx.lineWidth = 0.8;
    for (const level of levels) {
      for (let py = 1; py < H - 1; py++) {
        for (let px = 1; px < W - 1; px++) {
          const x = xMin + (px / W) * (xMax - xMin);
          const y = yMax - (py / H) * (yMax - yMin);
          const v = landscape(x, y);
          const vr = landscape(x + (xMax - xMin) / W, y);
          const vd = landscape(x, y - (yMax - yMin) / H);
          if ((v - level) * (vr - level) < 0 || (v - level) * (vd - level) < 0) {
            ctx.fillStyle = 'rgba(200, 200, 255, 0.2)';
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }
    return offscreen;
  }, []);

  const distinctMinima = useMemo((): Minimum[] => {
    const mins: Minimum[] = [];
    for (const trail of trails) {
      const last = trail.points[trail.points.length - 1];
      const val = landscape(last.x, last.y);
      const isDuplicate = mins.some(m => Math.hypot(m.x - last.x, m.y - last.y) < 0.15);
      if (!isDuplicate) mins.push({ x: last.x, y: last.y, val });
    }
    return mins;
  }, [trails]);

  const runGD = useCallback((startX: number, startY: number): Trail => {
    const points: { x: number; y: number }[] = [{ x: startX, y: startY }];
    const lr = 0.005;
    let cx = startX, cy = startY;
    for (let i = 0; i < 400; i++) {
      const gx = gradX(cx, cy);
      const gy = gradY(cx, cy);
      cx -= lr * gx;
      cy -= lr * gy;
      cx = Math.max(xMin, Math.min(xMax, cx));
      cy = Math.max(yMin, Math.min(yMax, cy));
      points.push({ x: cx, y: cy });
      if (Math.abs(gx) < 1e-5 && Math.abs(gy) < 1e-5) break;
    }
    const last = points[points.length - 1];
    const minIdx = distinctMinima.findIndex(m => Math.hypot(m.x - last.x, m.y - last.y) < 0.15);
    return { points, minimumIdx: minIdx };
  }, [distinctMinima]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    if (contourImage) ctx.drawImage(contourImage, 0, 0);

    const colors = ['#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6', '#fb923c', '#34d399', '#22d3ee'];
    for (let tIdx = 0; tIdx < trails.length; tIdx++) {
      const trail = trails[tIdx];
      const color = colors[tIdx % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      for (let i = 0; i < trail.points.length; i++) {
        const px = toCanvasX(trail.points[i].x);
        const py = toCanvasY(trail.points[i].y);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Start dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(toCanvasX(trail.points[0].x), toCanvasY(trail.points[0].y), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw found minima
    for (const m of distinctMinima) {
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.arc(toCanvasX(m.x), toCanvasY(m.y), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Loss Landscape Explorer — Click to drop gradient descent balls', W / 2, 20);
    ctx.textAlign = 'right';
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`Found ${distinctMinima.length} distinct minima from ${trails.length} starts`, W - 12, 20);
  }, [trails, distinctMinima, contourImage, toCanvasX, toCanvasY]);

  useEffect(() => { draw(); }, [draw]);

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

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left);
    const my = (e.clientY - rect.top);
    const x = fromCanvasX(mx, rect);
    const y = fromCanvasY(my, rect);
    const trail = runGD(x, y);
    setTrails(prev => [...prev, trail]);
  }, [fromCanvasX, fromCanvasY, runGD]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full cursor-crosshair" onClick={handleClick} />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={() => setTrails([])}>Clear All</ActionButton>
          <span className="text-xs text-muted-foreground">Click different locations to see how gradient descent finds different local minima in a non-convex landscape.</span>
        </div>
      </div>
    </div>
  );
}
