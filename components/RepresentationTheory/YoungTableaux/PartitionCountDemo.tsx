'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const W = 700;
const H = 380;

// All partitions of n for small n
function getPartitions(n: number): number[][] {
  const result: number[][] = [];
  function helper(remaining: number, maxPart: number, current: number[]) {
    if (remaining === 0) {
      result.push([...current]);
      return;
    }
    for (let part = Math.min(remaining, maxPart); part >= 1; part--) {
      current.push(part);
      helper(remaining - part, part, current);
      current.pop();
    }
  }
  helper(n, n, []);
  return result;
}

const BOX_COLORS = [
  '#f472b6', '#a78bfa', '#22d3ee', '#34d399', '#fbbf24',
  '#fb923c', '#f87171', '#818cf8', '#2dd4bf', '#e879f9',
  '#facc15', '#38bdf8', '#4ade80', '#fb7185', '#c084fc',
];

export function PartitionCountDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(5);

  const partitions = getPartitions(n);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`All Partitions of ${n}  (p(${n}) = ${partitions.length})`, W / 2, 28);

    // Draw all partitions as Young diagrams in a grid
    const boxSize = Math.min(18, Math.max(10, 120 / n));
    const padding = 8;
    const cols = Math.ceil(Math.sqrt(partitions.length * 1.5));
    const colWidth = Math.max(n * boxSize + padding * 2, 80);
    const rowHeight = Math.max(n * boxSize + padding * 2 + 16, 80);

    const gridStartX = Math.max(10, (W - cols * colWidth) / 2);
    const gridStartY = 50;

    partitions.forEach((partition, pIdx) => {
      const col = pIdx % cols;
      const row = Math.floor(pIdx / cols);
      const x0 = gridStartX + col * colWidth + padding;
      const y0 = gridStartY + row * rowHeight + padding;
      const color = BOX_COLORS[pIdx % BOX_COLORS.length];

      // Draw Young diagram
      partition.forEach((rowLen, rowIdx) => {
        for (let colIdx = 0; colIdx < rowLen; colIdx++) {
          const x = x0 + colIdx * boxSize;
          const y = y0 + rowIdx * boxSize;
          ctx.fillStyle = color + '40';
          ctx.fillRect(x, y, boxSize - 1, boxSize - 1);
          ctx.strokeStyle = color + '90';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(x, y, boxSize - 1, boxSize - 1);
        }
      });

      // Label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      const labelX = x0 + (partition[0] * boxSize) / 2;
      const labelY = y0 + partition.length * boxSize + 10;
      ctx.fillText(`[${partition.join(',')}]`, labelX, labelY);
    });

    // Bottom: partition count growth
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    const bottomY = H - 20;
    const counts = [1, 1, 2, 3, 5, 7, 11, 15, 22, 30, 42].slice(0, 11);
    const countStr = counts.map((c, i) => `p(${i})=${c}`).join('  ');
    ctx.fillText(countStr, W / 2, bottomY);

  }, [n, partitions]);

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
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">n =</label>
          <RangeInput
            min={1}
            max={8}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="flex-1"
          />
          <span className="text-sm font-mono text-muted-foreground w-8">{n}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          The number of partitions p(n) equals the number of conjugacy classes of Sn,
          which equals the number of irreducible representations.
        </p>
      </div>
    </div>
  );
}
