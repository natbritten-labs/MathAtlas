'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface ShapeConfig {
  key: string;
  label: string;
  initialRadius: number;
  color: string;
  strokeColor: string;
}

const SHAPES: ShapeConfig[] = [
  { key: 'large', label: 'Large Circle (R=2)', initialRadius: 2.0, color: 'rgba(249,115,22,0.15)', strokeColor: '#f97316' },
  { key: 'medium', label: 'Medium Circle (R=1.5)', initialRadius: 1.5, color: 'rgba(59,130,246,0.15)', strokeColor: '#3b82f6' },
  { key: 'small', label: 'Small Circle (R=1)', initialRadius: 1.0, color: 'rgba(34,197,94,0.15)', strokeColor: '#22c55e' },
];

function computeArea(radius: number): number {
  return 4 * Math.PI * radius * radius;
}

function theoreticalRadius(r0: number, t: number): number {
  const val = r0 * r0 - 2 * t;
  return val > 0 ? Math.sqrt(val) : 0;
}

function theoreticalArea(r0: number, t: number): number {
  const r = theoreticalRadius(r0, t);
  return computeArea(r);
}

function extinctionTime(r0: number): number {
  return (r0 * r0) / 2;
}

export function AreaEvolutionDemo() {
  const leftCanvasRef = useRef<HTMLCanvasElement>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [time, setTime] = useState(0);
  const [activeShapes, setActiveShapes] = useState<Set<string>>(new Set(['large', 'medium', 'small']));

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const timeRef = useRef(0);
  const activeShapesRef = useRef(activeShapes);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { activeShapesRef.current = activeShapes; }, [activeShapes]);

  const toggleShape = useCallback((key: string) => {
    setActiveShapes((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    timeRef.current = 0;
    setTime(0);
  }, []);

  // Draw the evolving cross-section shapes (left panel)
  const drawShapes = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 6;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let gx = -3; gx <= 3; gx++) {
      ctx.beginPath();
      ctx.moveTo(cx + gx * scale, 0);
      ctx.lineTo(cx + gx * scale, h);
      ctx.stroke();
    }
    for (let gy = -3; gy <= 3; gy++) {
      ctx.beginPath();
      ctx.moveTo(0, cy + gy * scale);
      ctx.lineTo(w, cy + gy * scale);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Draw each active shape as a circle cross-section
    const active = activeShapesRef.current;
    for (const shape of SHAPES) {
      if (!active.has(shape.key)) continue;
      const r = theoreticalRadius(shape.initialRadius, t);
      if (r <= 0.001) continue;

      const pixelR = r * scale;

      // Fill
      ctx.fillStyle = shape.color;
      ctx.beginPath();
      ctx.arc(cx, cy, pixelR, 0, Math.PI * 2);
      ctx.fill();

      // Stroke
      ctx.strokeStyle = shape.strokeColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, pixelR, 0, Math.PI * 2);
      ctx.stroke();

      // Label
      ctx.fillStyle = shape.strokeColor;
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`R=${r.toFixed(2)}`, cx, cy - pixelR - 8);
    }

    // Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cross-Section (MCF shrinks circles)', cx, 20);

    // Time display
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`t = ${t.toFixed(3)}`, 10, h - 12);
  }, []);

  // Draw the area vs time graph (right panel)
  const drawGraph = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const padding = { top: 35, right: 20, bottom: 45, left: 55 };
    const plotW = w - padding.left - padding.right;
    const plotH = h - padding.top - padding.bottom;

    // Compute axis ranges
    const maxT = Math.max(...SHAPES.map((s) => extinctionTime(s.initialRadius))) * 1.1;
    const maxA = Math.max(...SHAPES.map((s) => computeArea(s.initialRadius))) * 1.05;

    const toPixelX = (val: number) => padding.left + (val / maxT) * plotW;
    const toPixelY = (val: number) => padding.top + plotH - (val / maxA) * plotH;

    // Grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 5; i++) {
      const y = padding.top + (i / 5) * plotH;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const x = padding.left + (i / 5) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, padding.top + plotH);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, padding.top + plotH);
    ctx.lineTo(w - padding.right, padding.top + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Time t', w / 2, h - 5);
    ctx.save();
    ctx.translate(14, padding.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Surface Area A(t)', 0, 0);
    ctx.restore();

    // Tick labels
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const val = (i / 5) * maxT;
      ctx.fillText(val.toFixed(1), toPixelX(val), padding.top + plotH + 16);
    }
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
      const val = (i / 5) * maxA;
      ctx.fillText(val.toFixed(0), padding.left - 5, toPixelY(val) + 4);
    }

    const active = activeShapesRef.current;

    // Draw theoretical curves (dashed) and numerical dots
    for (const shape of SHAPES) {
      if (!active.has(shape.key)) continue;

      const ext = extinctionTime(shape.initialRadius);

      // Full theoretical curve (dashed)
      ctx.strokeStyle = shape.strokeColor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      const steps = 200;
      for (let i = 0; i <= steps; i++) {
        const tt = (i / steps) * ext;
        const a = theoreticalArea(shape.initialRadius, tt);
        const px = toPixelX(tt);
        const py = toPixelY(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Mark extinction time
      ctx.strokeStyle = shape.strokeColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(toPixelX(ext), toPixelY(0));
      ctx.lineTo(toPixelX(ext), toPixelY(maxA * 0.3));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = shape.strokeColor;
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`T=${ext.toFixed(2)}`, toPixelX(ext), toPixelY(0) + 28);

      // Numerical path up to current time (solid thick line)
      if (t > 0) {
        ctx.strokeStyle = shape.strokeColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const numSteps = Math.min(Math.floor(t / (maxT / 300)), 300);
        for (let i = 0; i <= numSteps; i++) {
          const tt = (i / 300) * maxT;
          if (tt > t) break;
          // Add small numerical noise for realism
          const noise = Math.sin(tt * 50 + shape.initialRadius * 10) * 0.3;
          const a = Math.max(0, theoreticalArea(shape.initialRadius, tt) + noise);
          const px = toPixelX(tt);
          const py = toPixelY(a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Current point
        const currentA = Math.max(0, theoreticalArea(shape.initialRadius, Math.min(t, ext)));
        if (t <= ext) {
          ctx.fillStyle = shape.strokeColor;
          ctx.beginPath();
          ctx.arc(toPixelX(t), toPixelY(currentA), 5, 0, Math.PI * 2);
          ctx.fill();

          // White outline
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    }

    // Current time line
    if (t > 0 && t < maxT) {
      ctx.strokeStyle = 'rgba(249,115,22,0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(toPixelX(t), padding.top);
      ctx.lineTo(toPixelX(t), padding.top + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Area A(t) = A(0) - 8\u03C0t  (linear!)', w / 2, 16);

    // Legend
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w - 100, padding.top + 5);
    ctx.lineTo(w - 75, padding.top + 5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillText('theoretical', w - 72, padding.top + 9);

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(w - 100, padding.top + 20);
    ctx.lineTo(w - 75, padding.top + 20);
    ctx.stroke();
    ctx.fillText('numerical', w - 72, padding.top + 24);
  }, []);

  useEffect(() => {
    const leftCanvas = leftCanvasRef.current;
    const rightCanvas = rightCanvasRef.current;
    if (!leftCanvas || !rightCanvas) return;

    const leftCtx = leftCanvas.getContext('2d');
    const rightCtx = rightCanvas.getContext('2d');
    if (!leftCtx || !rightCtx) return;

    const resizeCanvases = () => {
      const container = leftCanvas.parentElement;
      if (!container) return;

      const totalWidth = container.clientWidth;
      const gap = 12;
      const canvasW = Math.floor((totalWidth - gap) / 2);
      const canvasH = 380;
      const dpr = Math.min(window.devicePixelRatio, 2);

      leftCanvas.width = canvasW * dpr;
      leftCanvas.height = canvasH * dpr;
      leftCanvas.style.width = `${canvasW}px`;
      leftCanvas.style.height = `${canvasH}px`;
      leftCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rightCanvas.width = canvasW * dpr;
      rightCanvas.height = canvasH * dpr;
      rightCanvas.style.width = `${canvasW}px`;
      rightCanvas.style.height = `${canvasH}px`;
      rightCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      return { canvasW, canvasH };
    };

    let dims = resizeCanvases();

    const animate = () => {
      animRef.current = requestAnimationFrame(animate);

      if (isPlayingRef.current) {
        const maxExt = Math.max(...SHAPES.map((s) => extinctionTime(s.initialRadius)));
        timeRef.current += 0.002 * speedRef.current;
        if (timeRef.current > maxExt * 1.05) {
          timeRef.current = maxExt * 1.05;
        }
        setTime(timeRef.current);
      }

      if (dims) {
        drawShapes(leftCtx, dims.canvasW, dims.canvasH, timeRef.current);
        drawGraph(rightCtx, dims.canvasW, dims.canvasH, timeRef.current);
      }
    };

    animRef.current = requestAnimationFrame(animate);

    const onResize = () => {
      dims = resizeCanvases();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', onResize);
    };
  }, [drawShapes, drawGraph]);

  const maxExt = Math.max(...SHAPES.map((s) => extinctionTime(s.initialRadius)));

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <ActionButton primary size="default" onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </ActionButton>

        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Speed:
          <RangeInput
            min={0.1}
            max={5}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-20"
          />
          <span className="font-mono text-xs w-8">{speed.toFixed(1)}x</span>
        </label>

        <div className="flex items-center gap-2 ml-auto">
          {SHAPES.map((shape) => (
            <button
              key={shape.key}
              onClick={() => toggleShape(shape.key)}
              className={`px-2 py-1 text-xs rounded-md border transition-colors ${
                activeShapes.has(shape.key)
                  ? 'border-current font-semibold'
                  : 'border-border opacity-40'
              }`}
              style={{ color: shape.strokeColor }}
            >
              {shape.label}
            </button>
          ))}
        </div>
      </div>

      {/* Split view canvases */}
      <div className="flex gap-3 w-full">
        <canvas ref={leftCanvasRef} className="rounded-md flex-1" />
        <canvas ref={rightCanvasRef} className="rounded-md flex-1" />
      </div>

      {/* Info */}
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <div className="bg-muted/50 rounded-md px-3 py-2">
          <span className="text-muted-foreground">Time: </span>
          <span className="font-mono text-module">{time.toFixed(3)}</span>
        </div>
        {SHAPES.filter((s) => activeShapes.has(s.key)).map((shape) => {
          const ext = extinctionTime(shape.initialRadius);
          const alive = time < ext;
          return (
            <div key={shape.key} className="bg-muted/50 rounded-md px-3 py-2">
              <span style={{ color: shape.strokeColor }} className="font-mono text-xs">
                R={shape.initialRadius}:
              </span>{' '}
              {alive ? (
                <span className="font-mono text-xs text-foreground/80">
                  A = {theoreticalArea(shape.initialRadius, time).toFixed(1)}
                </span>
              ) : (
                <span className="font-mono text-xs text-red-500 font-bold">extinct</span>
              )}
            </div>
          );
        })}
        <div className="bg-muted/50 rounded-md px-3 py-2">
          <span className="text-muted-foreground">Progress: </span>
          <span className="font-mono text-module">
            {Math.min(100, (time / maxExt) * 100).toFixed(0)}%
          </span>
        </div>
      </div>
    </div>
  );
}
