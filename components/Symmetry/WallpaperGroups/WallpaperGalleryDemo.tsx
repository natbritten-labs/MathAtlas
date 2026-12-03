'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const WALLPAPER_GROUPS = [
  'p1', 'p2', 'pm', 'pg', 'cm',
  'pmm', 'pmg', 'pgg', 'cmm', 'p4',
  'p4m', 'p4g', 'p3', 'p3m1', 'p31m',
  'p6', 'p6m',
] as const;

type WallpaperGroup = (typeof WALLPAPER_GROUPS)[number];

interface MotifPoint {
  x: number;
  y: number;
}

// A simple comma/P-shaped asymmetric motif as a set of points for drawing
function getMotifPath(): MotifPoint[] {
  return [
    { x: 0, y: -6 },
    { x: 4, y: -5 },
    { x: 5, y: -2 },
    { x: 3, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 4 },
    { x: -1, y: 6 },
    { x: -2, y: 4 },
    { x: -1, y: 0 },
    { x: -3, y: -1 },
    { x: -2, y: -4 },
  ];
}

interface Transform {
  a: number; b: number; c: number; d: number; tx: number; ty: number;
}

function getGroupTransforms(group: WallpaperGroup, cellW: number, cellH: number): Transform[] {
  const identity: Transform = { a: 1, b: 0, c: 0, d: 1, tx: 0, ty: 0 };
  const rot180: Transform = { a: -1, b: 0, c: 0, d: -1, tx: cellW, ty: cellH };
  const mirrorX: Transform = { a: -1, b: 0, c: 0, d: 1, tx: cellW, ty: 0 };
  const mirrorY: Transform = { a: 1, b: 0, c: 0, d: -1, tx: 0, ty: cellH };
  const glideX: Transform = { a: -1, b: 0, c: 0, d: 1, tx: cellW, ty: cellH / 2 };
  const glideY: Transform = { a: 1, b: 0, c: 0, d: -1, tx: cellW / 2, ty: cellH };
  const rot90: Transform = { a: 0, b: -1, c: 1, d: 0, tx: 0, ty: cellW };
  const rot90b: Transform = { a: 0, b: 1, c: -1, d: 0, tx: cellH, ty: 0 };
  const rot270: Transform = { a: 0, b: 1, c: -1, d: 0, tx: cellW, ty: 0 };

  switch (group) {
    case 'p1':
      return [identity];
    case 'p2':
      return [identity, rot180];
    case 'pm':
      return [identity, mirrorX];
    case 'pg':
      return [identity, glideX];
    case 'cm':
      return [identity, mirrorX, { ...identity, tx: cellW / 2, ty: cellH / 2 }, { a: -1, b: 0, c: 0, d: 1, tx: cellW / 2 + cellW, ty: cellH / 2 }];
    case 'pmm':
      return [identity, mirrorX, mirrorY, rot180];
    case 'pmg':
      return [identity, mirrorX, glideY, { a: -1, b: 0, c: 0, d: -1, tx: cellW + cellW / 2, ty: cellH }];
    case 'pgg':
      return [identity, rot180, glideX, glideY];
    case 'cmm':
      return [identity, rot180, mirrorX, mirrorY];
    case 'p4':
      return [identity, rot90, rot180, rot270];
    case 'p4m':
      return [identity, rot90, rot180, rot270, mirrorX, mirrorY,
        { a: 0, b: 1, c: 1, d: 0, tx: 0, ty: 0 },
        { a: 0, b: -1, c: -1, d: 0, tx: cellW, ty: cellH }];
    case 'p4g':
      return [identity, rot90b, rot180, rot270, mirrorX, mirrorY, glideX, glideY];
    case 'p3': {
      const cos120 = -0.5;
      const sin120 = Math.sqrt(3) / 2;
      return [
        identity,
        { a: cos120, b: -sin120, c: sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        { a: cos120, b: sin120, c: -sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
      ];
    }
    case 'p3m1': {
      const cos120 = -0.5;
      const sin120 = Math.sqrt(3) / 2;
      return [
        identity,
        { a: cos120, b: -sin120, c: sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        { a: cos120, b: sin120, c: -sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        mirrorX,
      ];
    }
    case 'p31m': {
      const cos120 = -0.5;
      const sin120 = Math.sqrt(3) / 2;
      return [
        identity,
        { a: cos120, b: -sin120, c: sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        { a: cos120, b: sin120, c: -sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        mirrorY,
      ];
    }
    case 'p6': {
      const cos60 = 0.5;
      const sin60 = Math.sqrt(3) / 2;
      const cos120 = -0.5;
      const sin120 = Math.sqrt(3) / 2;
      return [
        identity,
        { a: cos60, b: -sin60, c: sin60, d: cos60, tx: cellW / 2, ty: cellH / 2 },
        { a: cos120, b: -sin120, c: sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        rot180,
        { a: cos120, b: sin120, c: -sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        { a: cos60, b: sin60, c: -sin60, d: cos60, tx: cellW / 2, ty: cellH / 2 },
      ];
    }
    case 'p6m': {
      const cos60 = 0.5;
      const sin60 = Math.sqrt(3) / 2;
      const cos120 = -0.5;
      const sin120 = Math.sqrt(3) / 2;
      return [
        identity,
        { a: cos60, b: -sin60, c: sin60, d: cos60, tx: cellW / 2, ty: cellH / 2 },
        { a: cos120, b: -sin120, c: sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        rot180,
        { a: cos120, b: sin120, c: -sin120, d: cos120, tx: cellW / 2, ty: cellH / 2 },
        { a: cos60, b: sin60, c: -sin60, d: cos60, tx: cellW / 2, ty: cellH / 2 },
        mirrorX,
        mirrorY,
      ];
    }
    default:
      return [identity];
  }
}

function drawMotifTransformed(
  ctx: CanvasRenderingContext2D,
  motif: MotifPoint[],
  transform: Transform,
  offsetX: number,
  offsetY: number,
  color: string,
  scale: number,
) {
  ctx.beginPath();
  for (let i = 0; i < motif.length; i++) {
    const px = motif[i].x * scale;
    const py = motif[i].y * scale;
    const tx = transform.a * px + transform.b * py + transform.tx + offsetX;
    const ty = transform.c * px + transform.d * py + transform.ty + offsetY;
    if (i === 0) ctx.moveTo(tx, ty);
    else ctx.lineTo(tx, ty);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

const GROUP_COLORS: Record<WallpaperGroup, string> = {
  p1: '#22d3ee', p2: '#34d399', pm: '#a78bfa', pg: '#f472b6',
  cm: '#fbbf24', pmm: '#f87171', pmg: '#60a5fa', pgg: '#4ade80',
  cmm: '#c084fc', p4: '#fb923c', p4m: '#38bdf8', p4g: '#a3e635',
  p3: '#e879f9', p3m1: '#2dd4bf', p31m: '#facc15', p6: '#818cf8',
  p6m: '#fb7185',
};

const GROUP_DESCRIPTIONS: Record<WallpaperGroup, string> = {
  p1: 'Translation only',
  p2: '180\u00b0 rotation',
  pm: 'Mirror reflection',
  pg: 'Glide reflection',
  cm: 'Mirror + glide',
  pmm: 'Two mirrors',
  pmg: 'Mirror + glide',
  pgg: 'Two glide reflections',
  cmm: 'Two mirrors + rotation',
  p4: '90\u00b0 rotation',
  p4m: '90\u00b0 + mirrors',
  p4g: '90\u00b0 + glides',
  p3: '120\u00b0 rotation',
  p3m1: '120\u00b0 + mirrors (type 1)',
  p31m: '120\u00b0 + mirrors (type 2)',
  p6: '60\u00b0 rotation',
  p6m: '60\u00b0 + mirrors',
};

const W = 700;
const H = 600;
const COLS = 4;
const TILE_W = 150;
const TILE_H = 100;
const LABEL_H = 20;
const GAP_X = (W - COLS * TILE_W) / (COLS + 1);
const ROWS = 5;
const GAP_Y = (H - ROWS * (TILE_H + LABEL_H)) / (ROWS + 1);

export function WallpaperGalleryDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedGroup, setSelectedGroup] = useState<WallpaperGroup | null>(null);

  const getTileRect = useCallback((index: number) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    const x = GAP_X + col * (TILE_W + GAP_X);
    const y = GAP_Y + row * (TILE_H + LABEL_H + GAP_Y);
    return { x, y, w: TILE_W, h: TILE_H };
  }, []);

  const drawTilePattern = useCallback((
    ctx: CanvasRenderingContext2D,
    group: WallpaperGroup,
    x: number,
    y: number,
    w: number,
    h: number,
    motifScale: number,
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const cellW = w / 3;
    const cellH = h / 3;
    const motif = getMotifPath();
    const transforms = getGroupTransforms(group, cellW, cellH);
    const color = GROUP_COLORS[group];

    for (let row = -1; row < 4; row++) {
      for (let col = -1; col < 5; col++) {
        const ox = x + col * cellW + cellW / 4;
        const oy = y + row * cellH + cellH / 4;
        for (const t of transforms) {
          drawMotifTransformed(ctx, motif, t, ox, oy, color, motifScale);
        }
      }
    }

    ctx.restore();
  }, []);

  const drawGallery = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('The 17 Wallpaper Groups', W / 2, 28);

    for (let i = 0; i < WALLPAPER_GROUPS.length; i++) {
      const group = WALLPAPER_GROUPS[i];
      const { x, y, w, h } = getTileRect(i);

      // Tile background
      ctx.fillStyle = '#111827';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = selectedGroup === group ? '#22d3ee' : '#1e293b';
      ctx.lineWidth = selectedGroup === group ? 2 : 1;
      ctx.strokeRect(x, y, w, h);

      // Draw pattern
      drawTilePattern(ctx, group, x, y, w, h, 0.6);

      // Label
      ctx.fillStyle = GROUP_COLORS[group];
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(group, x + w / 2, y + h + 14);
    }
  }, [selectedGroup, getTileRect, drawTilePattern]);

  const drawDetailView = useCallback((ctx: CanvasRenderingContext2D, group: WallpaperGroup) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Wallpaper Group: ${group}`, W / 2, 30);

    // Description
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.fillText(GROUP_DESCRIPTIONS[group], W / 2, 52);

    // Large pattern area
    const px = 50;
    const py = 70;
    const pw = W - 100;
    const ph = H - 140;

    ctx.fillStyle = '#111827';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, pw, ph);

    // Draw pattern
    drawTilePattern(ctx, group, px, py, pw, ph, 1.5);

    // Fundamental domain highlight
    const fdW = pw / 3;
    const fdH = ph / 3;
    const fdX = px + pw / 4;
    const fdY = py + ph / 4;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(fdX, fdY, fdW, fdH);
    ctx.setLineDash([]);

    // Fundamental domain label
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Fundamental Domain', fdX, fdY - 6);

    // Back instruction
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click anywhere to return to gallery', W / 2, H - 16);
  }, [drawTilePattern]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    if (selectedGroup) {
      drawDetailView(ctx, selectedGroup);
    } else {
      drawGallery(ctx);
    }
  }, [selectedGroup, drawGallery, drawDetailView]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (selectedGroup) {
      setSelectedGroup(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    for (let i = 0; i < WALLPAPER_GROUPS.length; i++) {
      const { x, y, w, h } = getTileRect(i);
      if (mx >= x && mx <= x + w && my >= y && my <= y + h) {
        setSelectedGroup(WALLPAPER_GROUPS[i]);
        return;
      }
    }
  }, [selectedGroup, getTileRect]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-pointer"
        onClick={handleClick}
      />

      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-4 flex-wrap">
          {selectedGroup ? (
            <ActionButton
              primary
              size="default"
              onClick={() => setSelectedGroup(null)}
              className="gap-1.5"
            >
              Back to Gallery
            </ActionButton>
          ) : (
            <p className="text-sm text-muted-foreground">
              Click any tile to view the wallpaper group in detail. Each of the 17 groups represents a distinct way to tile the plane using symmetry operations.
            </p>
          )}
        </div>
        {selectedGroup && (
          <p className="mt-2 text-sm text-muted-foreground">
            <strong className="text-module">{selectedGroup}</strong>: {GROUP_DESCRIPTIONS[selectedGroup]}. The dashed yellow outline marks the fundamental domain.
          </p>
        )}
      </div>
    </div>
  );
}
