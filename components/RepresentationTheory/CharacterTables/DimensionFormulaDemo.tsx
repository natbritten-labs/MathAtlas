'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

interface GroupInfo {
  name: string;
  order: number;
  irrepDims: number[];
  irrepNames: string[];
}

const GROUPS: GroupInfo[] = [
  { name: 'Z/2Z', order: 2, irrepDims: [1, 1], irrepNames: ['trivial', 'sign'] },
  { name: 'Z/3Z', order: 3, irrepDims: [1, 1, 1], irrepNames: ['trivial', 'omega', 'ω^2'] },
  { name: 'S₃', order: 6, irrepDims: [1, 1, 2], irrepNames: ['trivial', 'sign', 'standard'] },
  { name: 'Z/2xZ/2', order: 4, irrepDims: [1, 1, 1, 1], irrepNames: ['triv', 'χ1', 'χ2', 'χ3'] },
  { name: 'D₄', order: 8, irrepDims: [1, 1, 1, 1, 2], irrepNames: ['triv', 'sign', 'χ2', 'χ3', 'std'] },
  { name: 'S₄', order: 24, irrepDims: [1, 1, 2, 3, 3], irrepNames: ['triv', 'sign', 'std', 'V', 'V\''] },
  { name: 'A₄', order: 12, irrepDims: [1, 1, 1, 3], irrepNames: ['triv', 'omega', 'ω^2', 'std'] },
  { name: 'Q8', order: 8, irrepDims: [1, 1, 1, 1, 2], irrepNames: ['triv', 'χ1', 'χ2', 'χ3', 'std'] },
];

const W = 700;
const H = 350;

const COLORS = ['#f472b6', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24', '#fb923c', '#f87171', '#818cf8'];

export function DimensionFormulaDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedGroup, setSelectedGroup] = useState(2); // S3

  const group = GROUPS[selectedGroup];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const dims = group.irrepDims;
    const sumSquares = dims.reduce((s, d) => s + d * d, 0);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `Dimension Formula: \u2211 dim(\u03C1_i)^2 = |G|`, W / 2, 28);

    // Draw squares representing dim^2 for each irrep
    const totalArea = group.order;
    const maxSide = 180;
    // Calculate total width needed, then scale down if it overflows
    const baseScale = maxSide / Math.sqrt(totalArea);
    const gap = 24;
    const neededWidth = dims.reduce((sum, d) => sum + d * baseScale + gap, -gap);
    const availableWidth = W - 120;
    const scaleFactor = neededWidth > availableWidth ? availableWidth / neededWidth : 1;
    const scale = baseScale * scaleFactor;

    // Layout: draw squares side by side
    const totalActualWidth = dims.reduce((sum, d) => sum + d * scale + gap, -gap);
    let curX = (W - totalActualWidth) / 2;
    const startY = 70;

    dims.forEach((dim, i) => {
      const side = dim * scale;
      const area = dim * dim;
      const color = COLORS[i % COLORS.length];

      // Draw the dim x dim square grid
      for (let row = 0; row < dim; row++) {
        for (let col = 0; col < dim; col++) {
          const x = curX + col * scale;
          const y = startY + row * scale;

          ctx.fillStyle = color + '40';
          ctx.fillRect(x + 1, y + 1, scale - 2, scale - 2);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 1, y + 1, scale - 2, scale - 2);
        }
      }

      // Label
      ctx.fillStyle = color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, group.irrepNames[i], curX + side / 2, startY + side + 20);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      fillMathText(ctx, `${dim}^2 = ${area}`, curX + side / 2, startY + side + 36);

      curX += side + 24;
    });

    // Equation at bottom
    const eqY = H - 50;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px monospace';
    ctx.textAlign = 'center';

    const parts = dims.map((d) => `${d}\u00B2`).join(' + ');
    const eq = `${parts} = ${sumSquares}`;
    fillMathText(ctx, eq, W / 2, eqY);

    // Verification
    const isCorrect = sumSquares === group.order;
    ctx.fillStyle = isCorrect ? '#34d399' : '#f87171';
    ctx.font = 'bold 14px sans-serif';
    fillMathText(ctx, isCorrect ? `= |${group.name}| = ${group.order}  \u2713` : `\u2260 |${group.name}| = ${group.order}  \u2717`,
      W / 2,
      eqY + 24,
    );
  }, [group]);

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
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-2 flex-wrap">
          {GROUPS.map((g, idx) => (
            <ToggleButton
              pressed={selectedGroup === idx}
              onPressedChange={() => setSelectedGroup(idx)}
              key={g.name}
              className="font-mono"
            >
              <MathText>{g.name}</MathText>
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Each colored square grid represents dim(ρ)<sup>2</sup>. The total area always equals the group order |G|.
        </p>
      </div>
    </div>
  );
}
