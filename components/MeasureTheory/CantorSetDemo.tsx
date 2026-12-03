'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  cantorSetIntervals,
  cantorRemovedIntervals,
  cantorRemovedLength,
  cantorIntervalCount,
  cantorIntervalLength,
} from '@/lib/measure-theory/cantor';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

export function CantorSetDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [level, setLevel] = useState(5);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const pad = 30;
    const plotW = w - 2 * pad;
    const rowH = Math.min(30, (h - 2 * pad) / (level + 2));

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    // Draw each level
    for (let l = 0; l <= level; l++) {
      const intervals = cantorSetIntervals(l);
      const removed = cantorRemovedIntervals(l);
      const y = pad + l * rowH;

      // Draw remaining intervals
      for (const iv of intervals) {
        const x1 = pad + iv.start * plotW;
        const x2 = pad + iv.end * plotW;
        ctx.fillStyle = `hsl(340, 70%, ${50 + l * 3}%)`;
        ctx.fillRect(x1, y, Math.max(1, x2 - x1), rowH - 4);
      }

      // Draw removed intervals (dimmed)
      for (const iv of removed) {
        if (iv.level === l) {
          const x1 = pad + iv.start * plotW;
          const x2 = pad + iv.end * plotW;
          ctx.fillStyle = 'rgba(255, 50, 50, 0.15)';
          ctx.fillRect(x1, y, x2 - x1, rowH - 4);
        }
      }

      // Level label
      ctx.fillStyle = '#666';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      fillMathText(ctx, `n=${l}`, pad - 6, y + rowH / 2 + 3);
    }

    // Axis
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    const axisY = pad + (level + 1) * rowH;
    ctx.beginPath();
    ctx.moveTo(pad, axisY);
    ctx.lineTo(pad + plotW, axisY);
    ctx.stroke();

    ctx.fillStyle = '#888';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('0', pad, axisY + 14);
    ctx.fillText('1', pad + plotW, axisY + 14);
    ctx.fillText('1/3', pad + plotW / 3, axisY + 14);
    ctx.fillText('2/3', pad + 2 * plotW / 3, axisY + 14);
  }, [level]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = 350;
    draw();
  }, [draw]);

  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = 350;
      draw();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 350 }}
      />
      <div className="flex items-center gap-6">
        <div className="flex-1">
          <label className="block text-sm text-gray-300 mb-1">
            Iteration: {level}
          </label>
          <RangeInput
            min={0}
            max={8}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="text-right text-xs text-gray-500 space-y-0.5">
          <div>Intervals: <span className="text-rose-400 font-mono">{cantorIntervalCount(level)}</span></div>
          <div>Each length: <span className="text-rose-400 font-mono">(1/3)<sup>{level}</sup> = <MathText>{cantorIntervalLength(level).toExponential(2)}</MathText></span></div>
          <div>Removed: <span className="text-red-400 font-mono"><MathText>{(cantorRemovedLength(level) * 100).toFixed(1)}</MathText>%</span></div>
        </div>
      </div>
    </div>
  );
}
