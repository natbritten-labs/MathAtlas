'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import { cantorFunctionPoints } from '@/lib/measure-theory/cantor';

export function DevilsStaircaseDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const pad = 50;
    const plotW = w - 2 * pad;
    const plotH = h - 2 * pad;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      const x = pad + (i / 10) * plotW;
      const y = pad + (i / 10) * plotH;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, pad + plotH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + plotW, y); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + plotH); ctx.lineTo(pad + plotW, pad + plotH);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#888';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', pad + plotW / 2, h - 8);
    ctx.fillText('0', pad, pad + plotH + 16);
    ctx.fillText('1', pad + plotW, pad + plotH + 16);
    ctx.textAlign = 'right';
    ctx.fillText('0', pad - 8, pad + plotH + 4);
    ctx.fillText('1', pad - 8, pad + 4);

    // Diagonal reference (identity function)
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad, pad + plotH);
    ctx.lineTo(pad + plotW, pad);
    ctx.stroke();
    ctx.setLineDash([]);

    // The Cantor function (devil's staircase)
    const points = cantorFunctionPoints(2000);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const px = pad + points[i].x * plotW;
      const py = pad + (1 - points[i].y) * plotH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Title
    ctx.fillStyle = '#f43f5e';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("Devil's Staircase (Cantor Function)", pad + 8, pad + 18);

    // Properties annotation
    ctx.fillStyle = '#888';
    ctx.font = '10px sans-serif';
    ctx.fillText('Continuous, increasing from 0 to 1', pad + 8, pad + 34);
    ctx.fillText("Derivative = 0 almost everywhere", pad + 8, pad + 48);
    ctx.fillText('Constant on each removed interval', pad + 8, pad + 62);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = 400;
    draw();

    const handleResize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = 400;
      draw();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  return (
    <div className={className}>
      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 400 }}
      />
    </div>
  );
}
