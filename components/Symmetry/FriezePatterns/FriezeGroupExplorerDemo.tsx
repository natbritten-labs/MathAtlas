'use client';

import React, { useRef, useEffect, useCallback } from 'react';

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 500;

const STRIP_COLORS = [
  '#00e5ff', // cyan
  '#00bcd4', // teal
  '#26c6da', // light teal
  '#0097a7', // dark teal
  '#4dd0e1', // soft cyan
  '#00acc1', // medium teal
  '#80deea', // pale cyan
];

const GROUP_LABELS = [
  { name: 'p1', desc: 'Translation only' },
  { name: 'p11m', desc: 'Horizontal reflection' },
  { name: 'p11g', desc: 'Glide reflection' },
  { name: 'p2', desc: '180\u00b0 rotation' },
  { name: 'p2mm', desc: 'Vertical & horizontal reflection' },
  { name: 'p2mg', desc: 'Vertical reflection + glide' },
  { name: 'p1m1', desc: 'Vertical reflection only' },
];

function drawMotif(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  flipX: boolean = false,
  flipY: boolean = false,
  rotate180: boolean = false
) {
  ctx.save();
  ctx.translate(x, y);
  if (rotate180) ctx.rotate(Math.PI);
  if (flipX) ctx.scale(-1, 1);
  if (flipY) ctx.scale(1, -1);

  // Draw an F-like flag shape
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, size * 0.5);
  ctx.lineTo(-size * 0.3, -size * 0.5);
  ctx.lineTo(size * 0.4, -size * 0.5);
  ctx.lineTo(size * 0.4, -size * 0.2);
  ctx.lineTo(-size * 0.05, -size * 0.2);
  ctx.lineTo(-size * 0.05, -size * 0.0);
  ctx.lineTo(size * 0.25, 0);
  ctx.lineTo(size * 0.25, size * 0.2);
  ctx.lineTo(-size * 0.05, size * 0.2);
  ctx.lineTo(-size * 0.05, size * 0.5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawFriezeStrip(
  ctx: CanvasRenderingContext2D,
  groupIndex: number,
  y: number,
  stripHeight: number,
  color: string
) {
  const copies = 8;
  const spacing = 65;
  const startX = 140;
  const motifSize = stripHeight * 0.45;

  for (let i = 0; i < copies; i++) {
    const mx = startX + i * spacing;
    const my = y;

    switch (groupIndex) {
      case 0: // p1 - translation only
        drawMotif(ctx, mx, my, motifSize, color);
        break;
      case 1: // p11m - horizontal reflection
        drawMotif(ctx, mx, my - motifSize * 0.35, motifSize * 0.8, color);
        drawMotif(ctx, mx, my + motifSize * 0.35, motifSize * 0.8, color, false, true);
        break;
      case 2: // p11g - glide reflection
        if (i % 2 === 0) {
          drawMotif(ctx, mx, my - motifSize * 0.3, motifSize * 0.8, color);
        } else {
          drawMotif(ctx, mx, my + motifSize * 0.3, motifSize * 0.8, color, false, true);
        }
        break;
      case 3: // p2 - 180 rotation
        if (i % 2 === 0) {
          drawMotif(ctx, mx, my, motifSize, color);
        } else {
          drawMotif(ctx, mx, my, motifSize, color, false, false, true);
        }
        break;
      case 4: // p2mm - vertical & horizontal reflection
        drawMotif(ctx, mx, my - motifSize * 0.3, motifSize * 0.7, color);
        drawMotif(ctx, mx, my + motifSize * 0.3, motifSize * 0.7, color, false, true);
        if (i < copies - 1) {
          const mx2 = mx + spacing * 0.5;
          drawMotif(ctx, mx2, my - motifSize * 0.3, motifSize * 0.7, color, true);
          drawMotif(ctx, mx2, my + motifSize * 0.3, motifSize * 0.7, color, true, true);
        }
        break;
      case 5: // p2mg - vertical reflection + glide
        if (i % 2 === 0) {
          drawMotif(ctx, mx, my - motifSize * 0.3, motifSize * 0.7, color);
          drawMotif(ctx, mx, my + motifSize * 0.3, motifSize * 0.7, color, true, true);
        } else {
          drawMotif(ctx, mx, my + motifSize * 0.3, motifSize * 0.7, color, true);
          drawMotif(ctx, mx, my - motifSize * 0.3, motifSize * 0.7, color, false, true);
        }
        break;
      case 6: // p1m1 - vertical reflection only
        drawMotif(ctx, mx - spacing * 0.18, my, motifSize * 0.8, color);
        drawMotif(ctx, mx + spacing * 0.18, my, motifSize * 0.8, color, true);
        break;
    }
  }
}

export function FriezeGroupExplorerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    ctx.fillText('The Seven Frieze Groups', CANVAS_WIDTH / 2, 30);

    const stripHeight = 58;
    const startY = 55;
    const gap = 5;

    for (let i = 0; i < 7; i++) {
      const y = startY + i * (stripHeight + gap);

      // Strip background
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, y - stripHeight / 2 + stripHeight * 0.5 - 2, CANVAS_WIDTH, stripHeight);

      // Strip border line
      ctx.strokeStyle = 'rgba(0,230,255,0.1)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(0, y - stripHeight / 2 + stripHeight * 0.5 - 2, CANVAS_WIDTH, stripHeight);

      const centerY = y + stripHeight * 0.5;

      // Label
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillStyle = STRIP_COLORS[i];
      ctx.textAlign = 'left';
      ctx.fillText(GROUP_LABELS[i].name, 8, centerY - 6);

      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(GROUP_LABELS[i].desc, 8, centerY + 8);

      // Draw the frieze strip
      drawFriezeStrip(ctx, i, centerY, stripHeight, STRIP_COLORS[i]);
    }
  }, []);

  useEffect(() => {
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full cursor-default"
        style={{ maxWidth: CANVAS_WIDTH }}
      />
      <div className="border-t border-border bg-muted/50 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          Every repeating border pattern belongs to exactly one of these seven frieze groups,
          classified by their symmetry operations: translations, reflections, glide reflections, and 180° rotations.
        </p>
      </div>
    </div>
  );
}
