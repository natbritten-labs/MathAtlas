'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 400;
const DRAW_BOX_X = 10;
const DRAW_BOX_Y = 40;
const DRAW_BOX_SIZE = 80;
const TILE_START_X = 120;
const TILE_Y = 200;
const TILE_SPACING = 85;
const TILE_COPIES = 7;

type Point = { x: number; y: number };
type Stroke = Point[];

const GROUPS = [
  { name: 'p1', label: 'p1 - Translation' },
  { name: 'p11m', label: 'p11m - Horiz. Reflection' },
  { name: 'p11g', label: 'p11g - Glide Reflection' },
  { name: 'p2', label: 'p2 - 180\u00b0 Rotation' },
  { name: 'p2mm', label: 'p2mm - Vert + Horiz Refl.' },
  { name: 'p2mg', label: 'p2mg - Vert Refl + Glide' },
  { name: 'p1m1', label: 'p1m1 - Vert. Reflection' },
];

function drawStrokeOnCanvas(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  offsetX: number,
  offsetY: number,
  scaleX: number = 1,
  scaleY: number = 1,
  rotate: boolean = false,
  color: string = '#00e5ff'
) {
  if (stroke.length < 2) return;
  ctx.save();
  ctx.translate(offsetX, offsetY);
  if (rotate) ctx.rotate(Math.PI);
  ctx.scale(scaleX, scaleY);

  ctx.beginPath();
  ctx.moveTo(stroke[0].x, stroke[0].y);
  for (let i = 1; i < stroke.length; i++) {
    ctx.lineTo(stroke[i].x, stroke[i].y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  offsetX: number,
  offsetY: number,
  scaleX: number = 1,
  scaleY: number = 1,
  rotate: boolean = false,
  color: string = '#00e5ff'
) {
  for (const stroke of strokes) {
    drawStrokeOnCanvas(ctx, stroke, offsetX, offsetY, scaleX, scaleY, rotate, color);
  }
}

export function FriezeBuilderDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Stroke>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(0);

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const isInDrawBox = useCallback((pos: Point) => {
    return (
      pos.x >= DRAW_BOX_X &&
      pos.x <= DRAW_BOX_X + DRAW_BOX_SIZE &&
      pos.y >= DRAW_BOX_Y &&
      pos.y <= DRAW_BOX_Y + DRAW_BOX_SIZE
    );
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    canvas.style.width = `${CANVAS_WIDTH}px`;
    canvas.style.height = `${CANVAS_HEIGHT}px`;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Title
    ctx.font = 'bold 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#e0f7fa';
    ctx.textAlign = 'center';
    ctx.fillText('Frieze Pattern Builder', CANVAS_WIDTH / 2, 25);

    // Draw box
    ctx.strokeStyle = 'rgba(0,230,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(DRAW_BOX_X, DRAW_BOX_Y, DRAW_BOX_SIZE, DRAW_BOX_SIZE);
    ctx.setLineDash([]);

    ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.textAlign = 'center';
    ctx.fillText('Draw here', DRAW_BOX_X + DRAW_BOX_SIZE / 2, DRAW_BOX_Y + DRAW_BOX_SIZE + 14);

    // Draw current strokes in draw box
    const allStrokes = [...strokes, ...(currentStroke.length > 0 ? [currentStroke] : [])];
    for (const stroke of allStrokes) {
      drawStrokeOnCanvas(ctx, stroke, 0, 0, 1, 1, false, '#00e5ff');
    }

    // Selected group label
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillStyle = '#4dd0e1';
    ctx.textAlign = 'left';
    ctx.fillText(`Group: ${GROUPS[selectedGroup].name}`, TILE_START_X, DRAW_BOX_Y + 10);

    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText(GROUPS[selectedGroup].label.split(' - ')[1], TILE_START_X, DRAW_BOX_Y + 26);

    if (allStrokes.length === 0) {
      ctx.font = '14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.textAlign = 'center';
      ctx.fillText('Draw a motif in the box, then see it tiled below', CANVAS_WIDTH / 2, TILE_Y);
      return;
    }

    // Normalize strokes to [0, 1] range relative to draw box
    const normalizedStrokes: Stroke[] = allStrokes.map((stroke) =>
      stroke.map((p) => ({
        x: (p.x - DRAW_BOX_X) / DRAW_BOX_SIZE * 50 - 25,
        y: (p.y - DRAW_BOX_Y) / DRAW_BOX_SIZE * 50 - 25,
      }))
    );

    // Draw frieze strip background
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(TILE_START_X - 10, TILE_Y - 60, CANVAS_WIDTH - TILE_START_X, 120);

    // Draw symmetry elements
    const groupName = GROUPS[selectedGroup].name;

    // Horizontal mirror line for p11m, p2mm
    if (groupName === 'p11m' || groupName === 'p2mm') {
      ctx.strokeStyle = 'rgba(255,200,0,0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(TILE_START_X - 10, TILE_Y);
      ctx.lineTo(CANVAS_WIDTH - 10, TILE_Y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Vertical mirror lines for p2mm, p2mg, p1m1
    if (groupName === 'p2mm' || groupName === 'p2mg' || groupName === 'p1m1') {
      for (let i = 0; i < TILE_COPIES; i++) {
        const mx = TILE_START_X + i * TILE_SPACING;
        ctx.strokeStyle = 'rgba(255,200,0,0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(mx, TILE_Y - 55);
        ctx.lineTo(mx, TILE_Y + 55);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Rotation centers for p2, p2mm, p2mg
    if (['p2', 'p2mm', 'p2mg'].includes(groupName)) {
      for (let i = 0; i < TILE_COPIES; i++) {
        const mx = TILE_START_X + i * TILE_SPACING + (groupName === 'p2' ? TILE_SPACING * 0.5 : 0);
        ctx.beginPath();
        ctx.arc(mx, TILE_Y, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,100,100,0.7)';
        ctx.fill();
      }
    }

    // Glide arrows for p11g, p2mg
    if (['p11g', 'p2mg'].includes(groupName)) {
      ctx.strokeStyle = 'rgba(100,255,100,0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(TILE_START_X - 10, TILE_Y + 35);
      ctx.lineTo(CANVAS_WIDTH - 10, TILE_Y + 35);
      ctx.stroke();
      ctx.setLineDash([]);
      // Arrow heads
      for (let i = 1; i < TILE_COPIES; i++) {
        const ax = TILE_START_X + i * TILE_SPACING - 15;
        ctx.beginPath();
        ctx.moveTo(ax, TILE_Y + 35);
        ctx.lineTo(ax - 6, TILE_Y + 31);
        ctx.lineTo(ax - 6, TILE_Y + 39);
        ctx.closePath();
        ctx.fillStyle = 'rgba(100,255,100,0.4)';
        ctx.fill();
      }
    }

    // Translation arrows
    ctx.strokeStyle = 'rgba(0,230,255,0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i < TILE_COPIES - 1; i++) {
      const ax = TILE_START_X + i * TILE_SPACING + 30;
      ctx.beginPath();
      ctx.moveTo(ax, TILE_Y - 55);
      ctx.lineTo(ax + TILE_SPACING - 30, TILE_Y - 55);
      ctx.stroke();
      // Arrow head
      ctx.beginPath();
      ctx.moveTo(ax + TILE_SPACING - 30, TILE_Y - 55);
      ctx.lineTo(ax + TILE_SPACING - 36, TILE_Y - 59);
      ctx.lineTo(ax + TILE_SPACING - 36, TILE_Y - 51);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0,230,255,0.3)';
      ctx.fill();
    }

    // Tile the motif
    for (let i = 0; i < TILE_COPIES; i++) {
      const tx = TILE_START_X + i * TILE_SPACING;

      switch (selectedGroup) {
        case 0: // p1
          drawStrokes(ctx, normalizedStrokes, tx, TILE_Y);
          break;
        case 1: // p11m
          drawStrokes(ctx, normalizedStrokes, tx, TILE_Y - 20, 1, 1, false, '#00e5ff');
          drawStrokes(ctx, normalizedStrokes, tx, TILE_Y + 20, 1, -1, false, '#4dd0e1');
          break;
        case 2: // p11g
          if (i % 2 === 0) {
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y - 15, 1, 1, false, '#00e5ff');
          } else {
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y + 15, 1, -1, false, '#4dd0e1');
          }
          break;
        case 3: // p2
          if (i % 2 === 0) {
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y, 1, 1, false, '#00e5ff');
          } else {
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y, 1, 1, true, '#4dd0e1');
          }
          break;
        case 4: // p2mm
          drawStrokes(ctx, normalizedStrokes, tx, TILE_Y - 20, 1, 1, false, '#00e5ff');
          drawStrokes(ctx, normalizedStrokes, tx, TILE_Y + 20, 1, -1, false, '#26c6da');
          if (i < TILE_COPIES - 1) {
            const mx = tx + TILE_SPACING * 0.5;
            drawStrokes(ctx, normalizedStrokes, mx, TILE_Y - 20, -1, 1, false, '#4dd0e1');
            drawStrokes(ctx, normalizedStrokes, mx, TILE_Y + 20, -1, -1, false, '#0097a7');
          }
          break;
        case 5: // p2mg
          if (i % 2 === 0) {
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y - 20, 1, 1, false, '#00e5ff');
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y + 20, -1, -1, false, '#26c6da');
          } else {
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y + 20, -1, 1, false, '#4dd0e1');
            drawStrokes(ctx, normalizedStrokes, tx, TILE_Y - 20, 1, -1, false, '#0097a7');
          }
          break;
        case 6: // p1m1 - vertical reflection only
          drawStrokes(ctx, normalizedStrokes, tx - TILE_SPACING * 0.22, TILE_Y, 1, 1, false, '#00e5ff');
          drawStrokes(ctx, normalizedStrokes, tx + TILE_SPACING * 0.22, TILE_Y, -1, 1, false, '#4dd0e1');
          break;
      }
    }

    // Legend
    ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    const legendY = CANVAS_HEIGHT - 50;

    ctx.fillStyle = 'rgba(255,200,0,0.6)';
    ctx.fillText('--- Mirror lines', 20, legendY);
    ctx.fillStyle = 'rgba(100,255,100,0.6)';
    ctx.fillText('--- Glide reflection', 160, legendY);
    ctx.fillStyle = 'rgba(255,100,100,0.7)';
    ctx.beginPath();
    ctx.arc(300, legendY - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,100,100,0.7)';
    ctx.fillText(' Rotation centers', 306, legendY);
    ctx.fillStyle = 'rgba(0,230,255,0.5)';
    ctx.fillText('\u2192 Translation', 450, legendY);
  }, [strokes, currentStroke, selectedGroup]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getCanvasPos(e);
      if (isInDrawBox(pos)) {
        setIsDrawing(true);
        setCurrentStroke([pos]);
      }
    },
    [getCanvasPos, isInDrawBox]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing) return;
      const pos = getCanvasPos(e);
      if (isInDrawBox(pos)) {
        setCurrentStroke((prev) => [...prev, pos]);
      }
    },
    [isDrawing, getCanvasPos, isInDrawBox]
  );

  useTouchAsMouse(canvasRef, { held: () => isDrawing });

  const handleMouseUp = useCallback(() => {
    if (isDrawing && currentStroke.length > 1) {
      setStrokes((prev) => [...prev, currentStroke]);
    }
    setCurrentStroke([]);
    setIsDrawing(false);
  }, [isDrawing, currentStroke]);

  const handleClear = useCallback(() => {
    setStrokes([]);
    setCurrentStroke([]);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full cursor-crosshair"
        style={{ maxWidth: CANVAS_WIDTH }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="border-t border-border bg-muted/50 px-4 py-3 flex flex-wrap items-center gap-3">
        <label className="text-sm text-muted-foreground font-medium">Group:</label>
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(Number(e.target.value))}
          className="text-sm rounded-md border border-border bg-white dark:bg-gray-700 text-foreground px-2 py-1 focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          {GROUPS.map((g, i) => (
            <option key={g.name} value={i}>
              {g.label}
            </option>
          ))}
        </select>
        <ActionButton primary size="default" onClick={handleClear} className="gap-1">
          <RotateCcw className="w-3.5 h-3.5" />
          Clear
        </ActionButton>
        <span className="text-xs text-muted-foreground ml-auto">
          Draw a motif in the dashed box, then select a frieze group
        </span>
      </div>
    </div>
  );
}
