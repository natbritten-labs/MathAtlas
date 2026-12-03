'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function ZModNTablesDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(6);
  const [mode, setMode] = useState<'mul' | 'add'>('mul');
  const W = 700;
  const H = 460;

  const { zeroDivisors, units } = useMemo(() => {
    const zd = new Set<number>();
    const u = new Set<number>();
    for (let a = 1; a < n; a++) {
      let isUnit = false;
      for (let b = 1; b < n; b++) {
        if ((a * b) % n === 0) zd.add(a);
        if ((a * b) % n === 1) isUnit = true;
      }
      if (isUnit) u.add(a);
    }
    return { zeroDivisors: Array.from(zd).sort((a, b) => a - b), units: Array.from(u).sort((a, b) => a - b) };
  }, [n]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const margin = 50;
    const cellSize = Math.min(40, (Math.min(W, H) - margin * 2) / (n + 1));
    const tableX = (W - (n + 1) * cellSize) / 2;
    const tableY = 30;

    // Header labels
    ctx.font = `${Math.min(14, cellSize * 0.4)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const opSymbol = mode === 'mul' ? '\u00d7' : '+';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(opSymbol, tableX + cellSize / 2, tableY + cellSize / 2);

    for (let i = 0; i < n; i++) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(String(i), tableX + (i + 1) * cellSize + cellSize / 2, tableY + cellSize / 2);
      ctx.fillText(String(i), tableX + cellSize / 2, tableY + (i + 1) * cellSize + cellSize / 2);
    }

    // Table cells
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const val = mode === 'mul' ? (i * j) % n : (i + j) % n;
        const x = tableX + (j + 1) * cellSize;
        const y = tableY + (i + 1) * cellSize;

        // Color by value
        const hue = 150 + (val / n) * 40;
        const lightness = 15 + (val / n) * 25;
        ctx.fillStyle = `hsl(${hue}, 55%, ${lightness}%)`;
        ctx.fillRect(x, y, cellSize, cellSize);

        // Red border for zero-divisor products in mul mode
        if (mode === 'mul' && val === 0 && i > 0 && j > 0) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
        } else {
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x, y, cellSize, cellSize);
        }

        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2);
      }
    }

    // Info section below table
    const infoY = tableY + (n + 1) * cellSize + 20;
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10b981';
    ctx.fillText(`Z/${n}Z  ${mode === 'mul' ? 'Multiplication' : 'Addition'} Table`, tableX, infoY);

    if (mode === 'mul') {
      ctx.fillStyle = '#ef4444';
      ctx.fillText(
        `Zero divisors: ${zeroDivisors.length > 0 ? '{' + zeroDivisors.join(', ') + '}' : 'none'}`,
        tableX, infoY + 22
      );
      ctx.fillStyle = '#34d399';
      ctx.fillText(
        `Units: ${units.length > 0 ? '{' + units.join(', ') + '}' : 'none'}`,
        tableX, infoY + 44
      );
      if (zeroDivisors.length === 0) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`Z/${n}Z is an integral domain (and a field)!`, tableX, infoY + 66);
      }
    }
  }, [n, mode, W, H, zeroDivisors, units]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw, W, H]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            <span className="font-medium">n =</span>
            <RangeInput
              min={2}
              max={8}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              className="w-32"
            />
            <span className="font-mono w-4">{n}</span>
          </label>
          <ActionButton
            primary
            size="default"
            onClick={() => setMode(mode === 'mul' ? 'add' : 'mul')}
          >
            {mode === 'mul' ? 'Show Addition' : 'Show Multiplication'}
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Adjust n to explore different modular arithmetic tables. Red-bordered cells show zero-divisor products.
        </p>
      </div>
    </div>
  );
}
