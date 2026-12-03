'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const COLORS = [
  '#f97316', '#3b82f6', '#10b981', '#a855f7',
  '#ef4444', '#06b6d4', '#f59e0b', '#ec4899',
];

export function ProductSumRuleDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [setA, setSetA] = useState(3);
  const [setB, setSetB] = useState(4);
  const W = 700;
  const H = 420;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const midX = W / 2;

    // --- Product Rule (left side) ---
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Product Rule', midX / 2, 24);

    const gridLeft = 30;
    const gridTop = 40;
    const cellMax = Math.min(
      (midX - 60) / setB,
      (H / 2 - 60) / setA,
      40
    );
    const cellSize = Math.max(cellMax, 12);
    const gap = 2;

    for (let r = 0; r < setA; r++) {
      for (let c = 0; c < setB; c++) {
        const x = gridLeft + c * (cellSize + gap);
        const y = gridTop + r * (cellSize + gap);
        ctx.fillStyle = COLORS[r % COLORS.length];
        ctx.globalAlpha = 0.75 + 0.25 * ((c % 2 === 0) ? 1 : 0);
        ctx.beginPath();
        ctx.roundRect(x, y, cellSize, cellSize, 3);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    const gridH = setA * (cellSize + gap) - gap;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`|A| = ${setA} rows`, gridLeft, gridTop + gridH + 22);
    ctx.fillText(`|B| = ${setB} cols`, gridLeft, gridTop + gridH + 40);

    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`|A| × |B| = ${setA} × ${setB} = ${setA * setB}`, gridLeft, gridTop + gridH + 64);

    // --- Sum Rule (right side) ---
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sum Rule (Disjoint Sets)', midX + midX / 2, 24);

    const sumTop = 50;
    const circR = Math.min(16, (H / 2 - 80) / Math.max(setA, setB) * 0.45);
    const spacing = circR * 2.5;

    // Group A
    const groupAx = midX + 60;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Set A', groupAx, sumTop - 6);
    for (let i = 0; i < setA; i++) {
      ctx.beginPath();
      ctx.arc(groupAx, sumTop + 10 + i * spacing, circR, 0, Math.PI * 2);
      ctx.fillStyle = '#3b82f6';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`a${i + 1}`, groupAx, sumTop + 14 + i * spacing);
    }

    // Group B
    const groupBx = midX + 180;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Set B', groupBx, sumTop - 6);
    for (let i = 0; i < setB; i++) {
      ctx.beginPath();
      ctx.arc(groupBx, sumTop + 10 + i * spacing, circR, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(`b${i + 1}`, groupBx, sumTop + 14 + i * spacing);
    }

    const sumBottom = sumTop + 10 + Math.max(setA, setB) * spacing + 20;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`|A| = ${setA}, |B| = ${setB}`, midX + 40, sumBottom);

    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`|A ∪ B| = ${setA} + ${setB} = ${setA + setB}`, midX + 40, sumBottom + 24);

    // Divider
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(midX, 10);
    ctx.lineTo(midX, H - 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [setA, setB]);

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
        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            |A| size:
            <RangeInput min={1} max={8} value={setA} onChange={e => setSetA(Number(e.target.value))} className="w-28" />
            <span className="font-mono font-bold text-orange-500 w-4">{setA}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            |B| size:
            <RangeInput min={1} max={8} value={setB} onChange={e => setSetB(Number(e.target.value))} className="w-28" />
            <span className="font-mono font-bold text-orange-500 w-4">{setB}</span>
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          <strong>Product rule:</strong> If task 1 has |A| choices and task 2 has |B| choices, doing both = |A| x |B|.{' '}
          <strong>Sum rule:</strong> If choosing from disjoint sets A or B, total choices = |A| + |B|.
        </p>
      </div>
    </div>
  );
}
