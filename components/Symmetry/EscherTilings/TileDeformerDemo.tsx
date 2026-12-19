'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

const WIDTH = 700;
const HEIGHT = 500;

const TILE_COLORS = [
  'rgba(0,229,255,0.35)',
  'rgba(0,188,212,0.30)',
  'rgba(38,198,218,0.35)',
  'rgba(0,151,167,0.30)',
];

interface ControlPoint {
  t: number;      // parameter along edge [0,1]
  offset: number; // perpendicular offset from straight edge
}

const NUM_CONTROL_POINTS = 5;
const TILE_SIZE = 80;

function initControlPoints(): { top: ControlPoint[]; left: ControlPoint[] } {
  const top: ControlPoint[] = [];
  const left: ControlPoint[] = [];
  for (let i = 0; i < NUM_CONTROL_POINTS; i++) {
    const t = (i + 1) / (NUM_CONTROL_POINTS + 1);
    top.push({ t, offset: 0 });
    left.push({ t, offset: 0 });
  }
  return { top, left };
}

function getEdgePoints(
  controlPoints: ControlPoint[],
  x0: number, y0: number,
  x1: number, y1: number,
  perpX: number, perpY: number,
  steps: number = 20
): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];

  // Build spline-like curve through control points
  // Use simple interpolation between control points
  const allT = [{ t: 0, offset: 0 }, ...controlPoints, { t: 1, offset: 0 }];

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    // Find surrounding control points
    let i = 0;
    while (i < allT.length - 1 && allT[i + 1].t < t) i++;
    const a = allT[i];
    const b = allT[Math.min(i + 1, allT.length - 1)];
    const localT = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
    // Smooth interpolation
    const smooth = localT * localT * (3 - 2 * localT);
    const offset = a.offset + (b.offset - a.offset) * smooth;

    const baseX = x0 + (x1 - x0) * t;
    const baseY = y0 + (y1 - y0) * t;
    points.push({
      x: baseX + perpX * offset,
      y: baseY + perpY * offset,
    });
  }
  return points;
}

export function TileDeformerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [controlPoints, setControlPoints] = useState(initControlPoints);
  const [dragging, setDragging] = useState<{ edge: 'top' | 'left'; index: number } | null>(null);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; origOffset: number } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Calculate grid offset to center the tiling
    const cols = Math.ceil(WIDTH / TILE_SIZE) + 2;
    const rows = Math.ceil(HEIGHT / TILE_SIZE) + 2;
    const offsetX = -TILE_SIZE;
    const offsetY = -TILE_SIZE;

    // Draw tiles
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const tileX = offsetX + col * TILE_SIZE;
        const tileY = offsetY + row * TILE_SIZE;
        const colorIdx = (row + col) % 4;

        // Get the four edges of this tile
        // Top edge: from (tileX, tileY) to (tileX+TILE_SIZE, tileY)
        const topEdge = getEdgePoints(
          controlPoints.top,
          tileX, tileY,
          tileX + TILE_SIZE, tileY,
          0, -1 // perpendicular: upward
        );
        // Bottom edge: same deformation as top, shifted down
        const bottomEdge = getEdgePoints(
          controlPoints.top,
          tileX, tileY + TILE_SIZE,
          tileX + TILE_SIZE, tileY + TILE_SIZE,
          0, -1
        );
        // Left edge: from (tileX, tileY) to (tileX, tileY+TILE_SIZE)
        const leftEdge = getEdgePoints(
          controlPoints.left,
          tileX, tileY,
          tileX, tileY + TILE_SIZE,
          -1, 0 // perpendicular: leftward
        );
        // Right edge: same deformation as left, shifted right
        const rightEdge = getEdgePoints(
          controlPoints.left,
          tileX + TILE_SIZE, tileY,
          tileX + TILE_SIZE, tileY + TILE_SIZE,
          -1, 0
        );

        // Build tile outline: top -> right -> bottom(reversed) -> left(reversed)
        ctx.beginPath();
        for (let i = 0; i < topEdge.length; i++) {
          if (i === 0) ctx.moveTo(topEdge[i].x, topEdge[i].y);
          else ctx.lineTo(topEdge[i].x, topEdge[i].y);
        }
        for (let i = 1; i < rightEdge.length; i++) {
          ctx.lineTo(rightEdge[i].x, rightEdge[i].y);
        }
        for (let i = bottomEdge.length - 2; i >= 0; i--) {
          ctx.lineTo(bottomEdge[i].x, bottomEdge[i].y);
        }
        for (let i = leftEdge.length - 2; i > 0; i--) {
          ctx.lineTo(leftEdge[i].x, leftEdge[i].y);
        }
        ctx.closePath();

        ctx.fillStyle = TILE_COLORS[colorIdx];
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,229,255,0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Draw control points for the center tile
    const centerCol = Math.floor(cols / 2);
    const centerRow = Math.floor(rows / 2);
    const cx = offsetX + centerCol * TILE_SIZE;
    const cy = offsetY + centerRow * TILE_SIZE;

    // Top edge control points
    for (let i = 0; i < controlPoints.top.length; i++) {
      const cp = controlPoints.top[i];
      const px = cx + TILE_SIZE * cp.t;
      const py = cy - cp.offset;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = dragging?.edge === 'top' && dragging.index === i
        ? '#ffffff'
        : '#00e5ff';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Left edge control points
    for (let i = 0; i < controlPoints.left.length; i++) {
      const cp = controlPoints.left[i];
      const px = cx - cp.offset;
      const py = cy + TILE_SIZE * cp.t;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = dragging?.edge === 'left' && dragging.index === i
        ? '#ffffff'
        : '#4dd0e1';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Label
    ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'left';
    ctx.fillText('Drag the control points to deform the tile', 12, HEIGHT - 12);

    ctx.restore();
  }, [controlPoints, dragging]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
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
    const pos = getCanvasPos(e);
    const cols = Math.ceil(WIDTH / TILE_SIZE) + 2;
    const rows = Math.ceil(HEIGHT / TILE_SIZE) + 2;
    const centerCol = Math.floor(cols / 2);
    const centerRow = Math.floor(rows / 2);
    const cx = -TILE_SIZE + centerCol * TILE_SIZE;
    const cy = -TILE_SIZE + centerRow * TILE_SIZE;

    // Check top edge control points
    for (let i = 0; i < controlPoints.top.length; i++) {
      const cp = controlPoints.top[i];
      const px = cx + TILE_SIZE * cp.t;
      const py = cy - cp.offset;
      const dist = Math.hypot(pos.x - px, pos.y - py);
      if (dist < 12) {
        setDragging({ edge: 'top', index: i });
        dragStartRef.current = { mouseX: pos.x, mouseY: pos.y, origOffset: cp.offset };
        return;
      }
    }

    // Check left edge control points
    for (let i = 0; i < controlPoints.left.length; i++) {
      const cp = controlPoints.left[i];
      const px = cx - cp.offset;
      const py = cy + TILE_SIZE * cp.t;
      const dist = Math.hypot(pos.x - px, pos.y - py);
      if (dist < 12) {
        setDragging({ edge: 'left', index: i });
        dragStartRef.current = { mouseX: pos.x, mouseY: pos.y, origOffset: cp.offset };
        return;
      }
    }
  }, [controlPoints, getCanvasPos]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const pos = getCanvasPos(e);

    setControlPoints(prev => {
      const next = { top: [...prev.top.map(p => ({ ...p }))], left: [...prev.left.map(p => ({ ...p }))] };
      if (dragging.edge === 'top') {
        // For top edge, offset is perpendicular (vertical), so use dy
        const dy = dragStartRef.current!.mouseY - pos.y;
        next.top[dragging.index].offset = dragStartRef.current!.origOffset + dy;
        // Clamp
        next.top[dragging.index].offset = Math.max(-TILE_SIZE * 0.4, Math.min(TILE_SIZE * 0.4, next.top[dragging.index].offset));
      } else {
        // For left edge, offset is perpendicular (horizontal), so use dx
        const dx = dragStartRef.current!.mouseX - pos.x;
        next.left[dragging.index].offset = dragStartRef.current!.origOffset + dx;
        next.left[dragging.index].offset = Math.max(-TILE_SIZE * 0.4, Math.min(TILE_SIZE * 0.4, next.left[dragging.index].offset));
      }
      return next;
    });
  }, [dragging, getCanvasPos]);

  useTouchAsMouse(canvasRef, { held: () => dragging !== null });

  const handleMouseUp = useCallback(() => {
    setDragging(null);
    dragStartRef.current = null;
  }, []);

  const handleReset = useCallback(() => {
    setControlPoints(initControlPoints());
    setDragging(null);
    dragStartRef.current = null;
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border">
      <div className="p-4">
        <h3 className="text-lg font-bold text-foreground mb-1">
          Tile Deformer
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Drag the control points on the center tile to deform its edges. Opposite edges deform
          identically, creating an Escher-like tessellation via translation symmetry.
        </p>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg cursor-grab border border-gray-700"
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
          <ActionButton primary size="default" onClick={handleReset}>
            Reset to Square
          </ActionButton>
          <p className="text-xs text-muted-foreground">
            Cyan dots: top edge &middot; Teal dots: left edge &middot; Opposite edges mirror automatically
          </p>
        </div>
      </div>
    </div>
  );
}
