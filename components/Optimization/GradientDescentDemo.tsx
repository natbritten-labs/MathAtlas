'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  f: (x: number, y: number) => number;
  gx: (x: number, y: number) => number;
  gy: (x: number, y: number) => number;
  range: number;
}

const PRESETS: Preset[] = [
  {
    label: 'Bowl',
    f: (x, y) => x * x + y * y,
    gx: (x) => 2 * x,
    gy: (_x, y) => 2 * y,
    range: 3,
  },
  {
    label: 'Elongated',
    f: (x, y) => x * x + 10 * y * y,
    gx: (x) => 2 * x,
    gy: (_x, y) => 20 * y,
    range: 3,
  },
  {
    label: 'Rosenbrock',
    f: (x, y) => 100 * (y - x * x) * (y - x * x) + (1 - x) * (1 - x),
    gx: (x, y) => -400 * x * (y - x * x) - 2 * (1 - x),
    gy: (x, y) => 200 * (y - x * x),
    range: 2.5,
  },
];

interface TrailPoint {
  x: number;
  y: number;
  fVal: number;
}

export function GradientDescentDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [presetIndex, setPresetIndex] = useState(0);
  const [lr, setLr] = useState(0.05);
  const [trail, setTrail] = useState<TrailPoint[]>([]);
  const [running, setRunning] = useState(false);
  const trailRef = useRef<TrailPoint[]>([]);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 40, right: 20 };
  const preset = PRESETS[presetIndex];

  const toCanvasX = useCallback(
    (x: number) => pad.left + ((x + preset.range) / (2 * preset.range)) * (W - pad.left - pad.right),
    [preset.range],
  );
  const toCanvasY = useCallback(
    (y: number) => pad.top + ((preset.range - y) / (2 * preset.range)) * (H - pad.top - pad.bottom),
    [preset.range],
  );

  const drawContours = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      if (!ctx) return;
      const pw = W - pad.left - pad.right;
      const ph = H - pad.top - pad.bottom;
      const step = 4;
      let maxF = 0;
      for (let px = 0; px < pw; px += step) {
        for (let py = 0; py < ph; py += step) {
          const x = -preset.range + (px / pw) * 2 * preset.range;
          const y = preset.range - (py / ph) * 2 * preset.range;
          const v = preset.f(x, y);
          if (isFinite(v) && v > maxF) maxF = Math.min(v, 500);
        }
      }
      if (maxF === 0) maxF = 1;

      for (let px = 0; px < pw; px += step) {
        for (let py = 0; py < ph; py += step) {
          const x = -preset.range + (px / pw) * 2 * preset.range;
          const y = preset.range - (py / ph) * 2 * preset.range;
          const v = Math.min(preset.f(x, y), maxF);
          const t = Math.pow(v / maxF, 0.4);
          const r = Math.floor(10 + t * 50);
          const g = Math.floor(10 + t * 20);
          const b = Math.floor(26 + t * 80);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(pad.left + px, pad.top + py, step, step);
        }
      }

      // Contour lines
      const levels = 12;
      for (let l = 1; l <= levels; l++) {
        const threshold = (l / levels) * maxF;
        const t = l / levels;
        ctx.strokeStyle = `rgba(${99 + Math.floor(t * 60)}, ${102 + Math.floor(t * 50)}, ${241}, ${0.3 + t * 0.3})`;
        ctx.lineWidth = 0.8;
        for (let px = 0; px < pw - step; px += step) {
          for (let py = 0; py < ph - step; py += step) {
            const x0 = -preset.range + (px / pw) * 2 * preset.range;
            const y0 = preset.range - (py / ph) * 2 * preset.range;
            const x1 = -preset.range + ((px + step) / pw) * 2 * preset.range;
            const y1 = preset.range - ((py + step) / ph) * 2 * preset.range;
            const v00 = preset.f(x0, y0);
            const v10 = preset.f(x1, y0);
            const v01 = preset.f(x0, y1);
            const crossH = (v00 < threshold) !== (v10 < threshold);
            const crossV = (v00 < threshold) !== (v01 < threshold);
            if (crossH || crossV) {
              ctx.beginPath();
              ctx.arc(pad.left + px + step / 2, pad.top + py + step / 2, 0.8, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }
      }
    },
    [preset],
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

    drawContours(ctx);

    const currentTrail = trailRef.current;
    if (currentTrail.length > 1) {
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toCanvasX(currentTrail[0].x), toCanvasY(currentTrail[0].y));
      for (let i = 1; i < currentTrail.length; i++) {
        ctx.lineTo(toCanvasX(currentTrail[i].x), toCanvasY(currentTrail[i].y));
      }
      ctx.stroke();
    }

    for (let i = 0; i < currentTrail.length; i++) {
      const p = currentTrail[i];
      const alpha = 0.3 + 0.7 * (i / Math.max(currentTrail.length - 1, 1));
      ctx.fillStyle = `rgba(129, 140, 248, ${alpha})`;
      ctx.beginPath();
      ctx.arc(toCanvasX(p.x), toCanvasY(p.y), i === currentTrail.length - 1 ? 5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Gradient Descent: ${preset.label}`, W / 2, 18);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Click to set starting point', W - pad.right - 4, 18);
  }, [preset, drawContours, toCanvasX, toCanvasY]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!running || trailRef.current.length === 0) return;
    const step = () => {
      const t = trailRef.current;
      const last = t[t.length - 1];
      const gx = preset.gx(last.x, last.y);
      const gy = preset.gy(last.x, last.y);
      const nx = last.x - lr * gx;
      const ny = last.y - lr * gy;
      if (!isFinite(nx) || !isFinite(ny) || Math.abs(nx) > 100 || Math.abs(ny) > 100) {
        setRunning(false);
        return;
      }
      const newPt = { x: nx, y: ny, fVal: preset.f(nx, ny) };
      trailRef.current = [...t, newPt];
      setTrail(trailRef.current);
      draw();
      if (t.length > 500 || (gx * gx + gy * gy < 1e-10)) {
        setRunning(false);
        return;
      }
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [running, lr, preset, draw]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      cancelAnimationFrame(animRef.current);
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const x = -preset.range + ((cx - pad.left) / (W - pad.left - pad.right)) * 2 * preset.range;
      const y = preset.range - ((cy - pad.top) / (H - pad.top - pad.bottom)) * 2 * preset.range;
      const start = { x, y, fVal: preset.f(x, y) };
      trailRef.current = [start];
      setTrail([start]);
      setRunning(true);
    },
    [preset, draw],
  );

  const last = trail.length > 0 ? trail[trail.length - 1] : null;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-crosshair"
        onClick={handleClick}
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex gap-2">
            {PRESETS.map((p, i) => (
              <ToggleButton
                pressed={i === presetIndex}
                onPressedChange={() => {
                  cancelAnimationFrame(animRef.current);
                  setPresetIndex(i);
                  trailRef.current = [];
                  setTrail([]);
                  setRunning(false);
                }}
                size="default"
                key={p.label}
              >
                {p.label}
              </ToggleButton>
            ))}
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Learning rate: {lr.toFixed(3)}
            </label>
            <RangeInput
              min={0.001}
              max={0.5}
              step={0.001}
              value={lr}
              onChange={(e) => setLr(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <div className="flex gap-6 text-sm text-muted-foreground font-mono">
          <span>Iterations: {Math.max(0, trail.length - 1)}</span>
          {last && <span>f(x,y) = {last.fVal.toFixed(4)}</span>}
        </div>
        <p className="text-xs text-muted-foreground">
          Click anywhere on the contour plot to set a starting point. Gradient descent will animate
          toward the minimum. Adjust the learning rate to see its effect on convergence.
        </p>
      </div>
    </div>
  );
}
