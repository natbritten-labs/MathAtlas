'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  points: StrokePoint[];
  color: string;
}

/**
 * Interactive Kaleidoscope
 * Users draw freehand on one triangular sector and the drawing is
 * replicated across all sectors via D_n reflection/rotation symmetry.
 */
export function KaleidoscopeDrawDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mirrors, setMirrors] = useState(6);
  const [brushColor, setBrushColor] = useState('#00e5ff');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const currentStrokeRef = useRef<StrokePoint[]>([]);
  const isDrawingRef = useRef(false);
  const animFrameRef = useRef<number>(0);

  const WIDTH = 700;
  const HEIGHT = 500;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Clear
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Draw sector guide lines
    const sectorAngle = Math.PI / mirrors;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    const radius = Math.max(WIDTH, HEIGHT);
    for (let i = 0; i < 2 * mirrors; i++) {
      const angle = i * sectorAngle;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
      ctx.stroke();
    }

    // Draw all strokes with symmetry
    const allStrokes = [...strokes];
    if (currentStrokeRef.current.length > 0) {
      allStrokes.push({ points: currentStrokeRef.current, color: brushColor });
    }

    for (const stroke of allStrokes) {
      if (stroke.points.length < 2) continue;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < mirrors; i++) {
        const rotAngle = (2 * Math.PI * i) / mirrors;

        // Direct rotation
        ctx.strokeStyle = stroke.color;
        ctx.beginPath();
        for (let p = 0; p < stroke.points.length; p++) {
          const dx = stroke.points[p].x - cx;
          const dy = stroke.points[p].y - cy;
          const rx = dx * Math.cos(rotAngle) - dy * Math.sin(rotAngle) + cx;
          const ry = dx * Math.sin(rotAngle) + dy * Math.cos(rotAngle) + cy;
          if (p === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();

        // Reflected (across x-axis then rotated)
        ctx.strokeStyle = stroke.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (let p = 0; p < stroke.points.length; p++) {
          const dx = stroke.points[p].x - cx;
          const dy = -(stroke.points[p].y - cy); // reflect
          const rx = dx * Math.cos(rotAngle) - dy * Math.sin(rotAngle) + cx;
          const ry = dx * Math.sin(rotAngle) + dy * Math.cos(rotAngle) + cy;
          if (p === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }
    }

    // Draw center dot
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }, [strokes, mirrors, brushColor]);

  // Set up DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  // Redraw on state changes
  useEffect(() => {
    draw();
  }, [draw]);

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const pos = getCanvasPos(e);
    currentStrokeRef.current = [pos];

    const animate = () => {
      draw();
      if (isDrawingRef.current) {
        animFrameRef.current = requestAnimationFrame(animate);
      }
    };
    animFrameRef.current = requestAnimationFrame(animate);
  }, [getCanvasPos, draw]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const pos = getCanvasPos(e);
    currentStrokeRef.current.push(pos);
  }, [getCanvasPos]);

  useTouchAsMouse(canvasRef, { held: () => isDrawingRef.current });

  const handleMouseUp = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    cancelAnimationFrame(animFrameRef.current);
    if (currentStrokeRef.current.length > 1) {
      setStrokes(prev => [...prev, { points: [...currentStrokeRef.current], color: brushColor }]);
    }
    currentStrokeRef.current = [];
  }, [brushColor]);

  const handleClear = useCallback(() => {
    setStrokes([]);
    currentStrokeRef.current = [];
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Interactive Kaleidoscope
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Draw on the canvas to create a kaleidoscope pattern with D<sub>{mirrors}</sub> symmetry ({mirrors} mirror lines, {2 * mirrors} symmetries).
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg cursor-crosshair border border-gray-700"
            style={{ width: WIDTH, height: HEIGHT, maxWidth: '100%' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />
        </div>
      </div>

      <div className="border-t border-border bg-muted/50 p-4 rounded-b-lg">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Mirror lines (n):
            </label>
            <RangeInput
              min={3}
              max={12}
              value={mirrors}
              onChange={(e) => setMirrors(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm font-mono text-muted-foreground w-6 text-center">
              {mirrors}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">
              Color:
            </label>
            <input
              type="color"
              value={brushColor}
              onChange={(e) => setBrushColor(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border border-border"
            />
          </div>

          <ActionButton primary size="default" onClick={handleClear}>
            Clear
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
