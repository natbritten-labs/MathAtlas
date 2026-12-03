'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const PRIMES = [2, 3, 5, 7] as const;

function mod(a: number, p: number): number {
  return ((a % p) + p) % p;
}

function findPrimitive(p: number): number {
  if (p === 2) return 1;
  for (let g = 2; g < p; g++) {
    const seen = new Set<number>();
    let val = 1;
    for (let i = 0; i < p - 1; i++) {
      val = mod(val * g, p);
      seen.add(val);
    }
    if (seen.size === p - 1) return g;
  }
  return 1;
}

export function GFpCalculatorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState<number>(5);
  const [showMul, setShowMul] = useState(true);
  const W = 700;
  const H = 420;

  const primitive = findPrimitive(p);

  const powers = useCallback(() => {
    const result: number[] = [];
    let val = 1;
    for (let i = 1; i <= p - 1; i++) {
      val = mod(val * primitive, p);
      result.push(val);
    }
    return result;
  }, [p, primitive]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    const elements = Array.from({ length: p }, (_, i) => i);
    const cellSize = Math.min(36, 260 / p);
    const tableX = 30;
    const tableY = 50;

    // Title
    ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'left';
    fillMathText(ctx, `GF(${p}) = Z/${p}Z  —  ${showMul ? 'Multiplication' : 'Addition'} Table`, tableX, 30);

    // Draw table
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < p; j++) {
        const val = showMul ? mod(i * j, p) : mod(i + j, p);
        const x = tableX + (j + 1) * cellSize;
        const y = tableY + (i + 1) * cellSize;

        const hue = (val / p) * 150 + 120;
        const saturation = val === 0 ? 10 : 60;
        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${isDark ? 25 : 85}%)`;
        ctx.fillRect(x, y, cellSize - 1, cellSize - 1);

        ctx.font = `bold ${Math.min(14, cellSize * 0.5)}px ui-monospace, monospace`;
        ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2);
      }
    }

    // Row/column headers
    ctx.font = `bold ${Math.min(13, cellSize * 0.45)}px ui-monospace, monospace`;
    ctx.fillStyle = '#10b981';
    for (let i = 0; i < p; i++) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(elements[i]), tableX + (i + 1) * cellSize + cellSize / 2, tableY + cellSize / 2);
      ctx.fillText(String(elements[i]), tableX + cellSize / 2, tableY + (i + 1) * cellSize + cellSize / 2);
    }

    // Operator label
    ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
    fillMathText(ctx, showMul ? '×' : '+', tableX + cellSize / 2, tableY + cellSize / 2);

    // Power table on the right
    const ptX = tableX + (p + 2) * cellSize + 40;
    const ptY = 50;

    ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'left';
    fillMathText(ctx, `Primitive element: g = ${primitive}`, ptX, ptY - 20);

    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
    const pw = powers();
    for (let i = 0; i < pw.length; i++) {
      const y = ptY + 10 + i * 24;
      if (y > H - 20) break;
      const exp = i + 1;
      const label = exp === p - 1
        ? `g^${exp} = ${pw[i]}  (= 1 mod ${p})`
        : `g^${exp} = ${pw[i]}`;
      ctx.fillStyle = pw[i] === primitive ? '#10b981' : (isDark ? '#d1d5db' : '#374151');
      ctx.font = pw[i] === primitive ? 'bold 12px ui-monospace, monospace' : '12px ui-monospace, monospace';
      fillMathText(ctx, label, ptX, y);
    }

    // GF(p)* label
    ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    const starY = ptY + 10 + pw.length * 24 + 20;
    if (starY < H - 10) {
      fillMathText(ctx, `GF(${p})* = {1, ..., ${p - 1}} is cyclic of order ${p - 1}`, ptX, starY);
    }
  }, [p, showMul, powers]);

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
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          <span className="text-sm font-medium text-muted-foreground self-center">p =</span>
          {PRIMES.map((prime) => (
            <ToggleButton
              pressed={p === prime}
              onPressedChange={() => setP(prime)}
              size="default"
              key={prime}
            >
              {prime}
            </ToggleButton>
          ))}
          <div className="ml-4 border-l border-border pl-4 flex gap-2">
            <ToggleButton
              pressed={!showMul}
              onPressedChange={() => setShowMul(false)}
              size="default"
            >
              Addition
            </ToggleButton>
            <ToggleButton pressed={showMul} onPressedChange={() => setShowMul(true)} size="default">
              Multiplication
            </ToggleButton>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          The primitive element <span className="font-mono font-semibold text-module">g = {primitive}</span> generates
          all {p - 1} nonzero elements by repeated multiplication.
        </p>
      </div>
    </div>
  );
}
