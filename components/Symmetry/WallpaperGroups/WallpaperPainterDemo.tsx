'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

type PainterGroup = 'p1' | 'p4m' | 'p6m' | 'p3m1' | 'cmm';

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  points: StrokePoint[];
  color: string;
  width: number;
}

const GROUPS: { id: PainterGroup; label: string; description: string }[] = [
  { id: 'p1', label: 'p1', description: 'Translation only' },
  { id: 'cmm', label: 'cmm', description: 'Two mirrors + 180\u00b0' },
  { id: 'p4m', label: 'p4m', description: '90\u00b0 + mirrors' },
  { id: 'p3m1', label: 'p3m1', description: '120\u00b0 + mirrors' },
  { id: 'p6m', label: 'p6m', description: '60\u00b0 + mirrors' },
];

const COLORS = [
  '#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#fbbf24',
  '#fb923c', '#f87171', '#818cf8', '#e879f9', '#ffffff',
];

const W = 700;
const H = 500;

function getSymmetryTransforms(group: PainterGroup): { a: number; b: number; c: number; d: number }[] {
  switch (group) {
    case 'p1':
      return [{ a: 1, b: 0, c: 0, d: 1 }];
    case 'cmm':
      return [
        { a: 1, b: 0, c: 0, d: 1 },
        { a: -1, b: 0, c: 0, d: 1 },
        { a: 1, b: 0, c: 0, d: -1 },
        { a: -1, b: 0, c: 0, d: -1 },
      ];
    case 'p4m':
      return [
        { a: 1, b: 0, c: 0, d: 1 },
        { a: 0, b: -1, c: 1, d: 0 },
        { a: -1, b: 0, c: 0, d: -1 },
        { a: 0, b: 1, c: -1, d: 0 },
        { a: -1, b: 0, c: 0, d: 1 },
        { a: 0, b: 1, c: 1, d: 0 },
        { a: 1, b: 0, c: 0, d: -1 },
        { a: 0, b: -1, c: -1, d: 0 },
      ];
    case 'p3m1': {
      const c120 = -0.5;
      const s120 = Math.sqrt(3) / 2;
      return [
        { a: 1, b: 0, c: 0, d: 1 },
        { a: c120, b: -s120, c: s120, d: c120 },
        { a: c120, b: s120, c: -s120, d: c120 },
        { a: -1, b: 0, c: 0, d: 1 },
        { a: -c120, b: s120, c: s120, d: -c120 },
        { a: -c120, b: -s120, c: -s120, d: -c120 },
      ];
    }
    case 'p6m': {
      const c60 = 0.5;
      const s60 = Math.sqrt(3) / 2;
      const c120 = -0.5;
      const s120 = Math.sqrt(3) / 2;
      return [
        { a: 1, b: 0, c: 0, d: 1 },
        { a: c60, b: -s60, c: s60, d: c60 },
        { a: c120, b: -s120, c: s120, d: c120 },
        { a: -1, b: 0, c: 0, d: -1 },
        { a: c120, b: s120, c: -s120, d: c120 },
        { a: c60, b: s60, c: -s60, d: c60 },
        { a: -1, b: 0, c: 0, d: 1 },
        { a: -c60, b: -s60, c: -s60, d: c60 },
        { a: -c120, b: -s120, c: -s120, d: c120 },
        { a: 1, b: 0, c: 0, d: -1 },
        { a: -c120, b: s120, c: s120, d: -c120 },
        { a: -c60, b: s60, c: s60, d: -c60 },
      ];
    }
    default:
      return [{ a: 1, b: 0, c: 0, d: 1 }];
  }
}

function getCellSize(group: PainterGroup): { cellW: number; cellH: number } {
  switch (group) {
    case 'p1': return { cellW: 120, cellH: 120 };
    case 'cmm': return { cellW: 100, cellH: 100 };
    case 'p4m': return { cellW: 100, cellH: 100 };
    case 'p3m1': return { cellW: 120, cellH: 104 };
    case 'p6m': return { cellW: 120, cellH: 104 };
    default: return { cellW: 100, cellH: 100 };
  }
}

function getFundamentalDomain(group: PainterGroup, cellW: number, cellH: number): { x: number; y: number }[] {
  switch (group) {
    case 'p1':
      return [
        { x: 0, y: 0 }, { x: cellW, y: 0 },
        { x: cellW, y: cellH }, { x: 0, y: cellH },
      ];
    case 'cmm':
      return [
        { x: 0, y: 0 }, { x: cellW / 2, y: 0 },
        { x: cellW / 2, y: cellH / 2 }, { x: 0, y: cellH / 2 },
      ];
    case 'p4m':
      return [
        { x: 0, y: 0 }, { x: cellW / 2, y: 0 },
        { x: cellW / 2, y: cellH / 2 },
      ];
    case 'p3m1':
      return [
        { x: 0, y: 0 }, { x: cellW / 2, y: 0 },
        { x: cellW / 4, y: cellH / 3 },
      ];
    case 'p6m':
      return [
        { x: 0, y: 0 }, { x: cellW / 2, y: 0 },
        { x: cellW / 4, y: cellH / 6 },
      ];
    default:
      return [
        { x: 0, y: 0 }, { x: cellW, y: 0 },
        { x: cellW, y: cellH }, { x: 0, y: cellH },
      ];
  }
}

export function WallpaperPainterDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef<StrokePoint[]>([]);

  const [group, setGroup] = useState<PainterGroup>('p4m');
  const [brushColor, setBrushColor] = useState('#22d3ee');
  const [brushSize, setBrushSize] = useState(3);
  const [resetKey, setResetKey] = useState(0);

  const getCenterAndCell = useCallback(() => {
    const { cellW, cellH } = getCellSize(group);
    const cx = W / 2;
    const cy = H / 2;
    return { cx, cy, cellW, cellH };
  }, [group]);

  const drawScene = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Wallpaper Painter', W / 2, 24);

    const { cx, cy, cellW, cellH } = getCenterAndCell();
    const transforms = getSymmetryTransforms(group);

    // How many cells to tile
    const tilesX = Math.ceil(W / cellW) + 2;
    const tilesY = Math.ceil(H / cellH) + 2;

    // Draw all strokes with all symmetry transforms tiled across the canvas
    for (const stroke of strokesRef.current) {
      if (stroke.points.length < 2) continue;

      for (let ty = -tilesY; ty <= tilesY; ty++) {
        for (let tx = -tilesX; tx <= tilesX; tx++) {
          for (const t of transforms) {
            ctx.beginPath();
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            for (let i = 0; i < stroke.points.length; i++) {
              // Relative to center
              const rx = stroke.points[i].x - cx;
              const ry = stroke.points[i].y - cy;
              // Apply symmetry
              const sx = t.a * rx + t.b * ry;
              const sy = t.c * rx + t.d * ry;
              // Translate to tile
              const px = sx + cx + tx * cellW;
              const py = sy + cy + ty * cellH;

              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
        }
      }
    }

    // Draw fundamental domain boundary (dashed)
    const fd = getFundamentalDomain(group, cellW, cellH);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let i = 0; i < fd.length; i++) {
      const px = cx - cellW / 2 + fd[i].x;
      const py = cy - cellH / 2 + fd[i].y;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Label
    ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('fundamental domain', cx - cellW / 2 + 2, cy - cellH / 2 - 4);
  }, [group, getCenterAndCell]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    strokesRef.current = [];
    drawScene(ctx);
  }, [resetKey, group, drawScene]);

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height),
    };
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = true;
    const pos = getCanvasPos(e);
    currentStrokeRef.current = [pos];
  }, [getCanvasPos]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const pos = getCanvasPos(e);
    currentStrokeRef.current.push(pos);

    // Add current stroke temporarily to render
    const tempStroke: Stroke = {
      points: [...currentStrokeRef.current],
      color: brushColor,
      width: brushSize,
    };
    const saved = [...strokesRef.current];
    strokesRef.current = [...saved, tempStroke];

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx);
    ctx.restore();

    strokesRef.current = saved;
  }, [brushColor, brushSize, drawScene, getCanvasPos]);

  useTouchAsMouse(canvasRef, { held: () => isDrawingRef.current });

  const handleMouseUp = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (currentStrokeRef.current.length > 1) {
      strokesRef.current.push({
        points: [...currentStrokeRef.current],
        color: brushColor,
        width: brushSize,
      });
    }
    currentStrokeRef.current = [];

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene(ctx);
    ctx.restore();
  }, [brushColor, brushSize, drawScene]);

  const handleClear = useCallback(() => {
    setResetKey((k) => k + 1);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-crosshair"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          {/* Group selector */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground/80">Group:</label>
            <div className="flex gap-1">
              {GROUPS.map((g) => (
                <ToggleButton
                  pressed={group === g.id}
                  onPressedChange={() => setGroup(g.id)}
                  key={g.id}
                  title={g.description}
                  className="font-mono"
                >
                  {g.label}
                </ToggleButton>
              ))}
            </div>
          </div>

          {/* Clear button */}
          <ActionButton onClick={handleClear} size="default" className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </ActionButton>
        </div>

        <div className="flex items-center gap-6 flex-wrap">
          {/* Color picker */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-foreground/80">Color:</label>
            <div className="flex gap-1">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setBrushColor(c)}
                  className={`w-5 h-5 rounded-full border-2 transition-all ${
                    brushColor === c ? 'border-white scale-125 shadow' : 'border-gray-400 dark:border-gray-600'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>

          {/* Brush size */}
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <span>Brush: {brushSize}px</span>
            <RangeInput
              min={1}
              max={10}
              step={1}
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value))}
              className="w-24"
            />
          </label>
        </div>

        <p className="text-xs text-muted-foreground">
          Draw inside the fundamental domain (dashed outline) to see your strokes replicated by the symmetry group across the canvas.
        </p>
      </div>
    </div>
  );
}
