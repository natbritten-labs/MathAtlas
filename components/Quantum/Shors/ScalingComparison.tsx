'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { fillMathText } from '@/lib/math-text';

/**
 * Scaling Comparison: Classical vs Quantum factoring.
 * Shows exponential vs polynomial scaling and real-world implications.
 */

export function ScalingComparison() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hoverBits, setHoverBits] = useState<number | null>(null);

  const WIDTH = 700;
  const HEIGHT = 420;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Factoring: Classical vs Quantum Scaling', 30, 25);

    // ---- Comparison table ----
    const tableY = 50;
    const bitSizes = [10, 50, 100, 512, 1024, 2048, 4096];

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';

    const cols = [70, 170, 330, 520, 640];
    ctx.fillText('Bits', cols[0], tableY);
    ctx.fillText('Digits', cols[1], tableY);
    ctx.fillText('Classical (GNFS)', cols[2], tableY);
    ctx.fillText("Shor's", cols[3], tableY);
    ctx.fillText('Speedup', cols[4], tableY);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(30, tableY + 6);
    ctx.lineTo(WIDTH - 30, tableY + 6);
    ctx.stroke();

    bitSizes.forEach((bits, i) => {
      const ry = tableY + 16 + i * 22;
      const digits = Math.ceil(bits * Math.log10(2));
      const isHovered = hoverBits === bits;

      if (isHovered) {
        ctx.fillStyle = '#22d3ee11';
        ctx.fillRect(30, ry - 8, WIDTH - 60, 20);
      }

      // Classical: GNFS ~ exp(1.9 * n^(1/3) * (log n)^(2/3)) where n = bits
      const classicalLog = 1.9 * Math.pow(bits, 1 / 3) * Math.pow(Math.log(bits), 2 / 3);
      const classicalOps = Math.pow(10, classicalLog / Math.log(10));

      // Quantum: Shor's ~ O(n^3) where n = bits
      const quantumOps = Math.pow(bits, 3);

      const formatOps = (ops: number): string => {
        if (ops < 1e6) return Math.round(ops).toLocaleString();
        const exp = Math.floor(Math.log10(ops));
        return `~10^${exp}`;
      };

      const formatTime = (ops: number): string => {
        const ghzOps = 1e9; // operations per second
        const seconds = ops / ghzOps;
        if (seconds < 1) return '< 1 sec';
        if (seconds < 60) return `${Math.round(seconds)} sec`;
        if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
        if (seconds < 86400) return `${Math.round(seconds / 3600)} hr`;
        if (seconds < 3.15e7) return `${Math.round(seconds / 86400)} days`;
        if (seconds < 3.15e10) return `${Math.round(seconds / 3.15e7)} yr`;
        const yrExp = Math.floor(Math.log10(seconds / 3.15e7));
        return `10^${yrExp} yr`;
      };

      ctx.font = '10px monospace';
      ctx.textAlign = 'center';

      ctx.fillStyle = isHovered ? '#e2e8f0' : '#94a3b8';
      fillMathText(ctx, `${bits}`, cols[0], ry + 4);
      fillMathText(ctx, `~${digits}`, cols[1], ry + 4);

      ctx.fillStyle = classicalOps > 1e20 ? '#f87171' : '#fbbf24';
      fillMathText(ctx, `${formatOps(classicalOps)} (${formatTime(classicalOps)})`, cols[2], ry + 4);

      ctx.fillStyle = '#22d3ee';
      fillMathText(ctx, `${formatOps(quantumOps)} (${formatTime(quantumOps)})`, cols[3], ry + 4);

      const speedup = Math.log10(classicalOps) - Math.log10(quantumOps);
      ctx.fillStyle = speedup > 5 ? '#4ade80' : '#94a3b8';
      fillMathText(ctx, `10^${speedup.toFixed(0)}×`, cols[4], ry + 4);
    });

    // ---- Scaling chart ----
    const chartX = 50;
    const chartY = 220;
    const chartW = WIDTH - 100;
    const chartH = 130;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(chartX, chartY, chartW, chartH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(chartX, chartY, chartW, chartH);

    const maxBits = 4096;
    const maxLogOps = 40; // log10 of ops

    // Grid
    for (let e = 5; e <= maxLogOps; e += 5) {
      const y = chartY + chartH - (e / maxLogOps) * chartH;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(chartX, y);
      ctx.lineTo(chartX + chartW, y);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '7px monospace';
      ctx.textAlign = 'right';
      fillMathText(ctx, `10^${e}`, chartX - 4, y + 3);
    }

    // Classical: GNFS
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let b = 10; b <= maxBits; b += 10) {
      const x = chartX + (b / maxBits) * chartW;
      const logOps = (1.9 * Math.pow(b, 1 / 3) * Math.pow(Math.log(b), 2 / 3)) / Math.log(10);
      const y = chartY + chartH - (Math.min(logOps, maxLogOps) / maxLogOps) * chartH;
      if (b === 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Quantum: Shor O(n^3)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let b = 10; b <= maxBits; b += 10) {
      const x = chartX + (b / maxBits) * chartW;
      const logOps = 3 * Math.log10(b);
      const y = chartY + chartH - (Math.min(logOps, maxLogOps) / maxLogOps) * chartH;
      if (b === 10) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // RSA-2048 marker
    const rsaX = chartX + (2048 / maxBits) * chartW;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(rsaX, chartY);
    ctx.lineTo(rsaX, chartY + chartH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RSA-2048', rsaX, chartY - 4);

    // Age of universe line
    const universeLogOps = 30;
    const universeY = chartY + chartH - (universeLogOps / maxLogOps) * chartH;
    ctx.strokeStyle = '#f5920b55';
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(chartX, universeY);
    ctx.lineTo(chartX + chartW, universeY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '8px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('age of universe', chartX + chartW, universeY - 4);

    // Legend
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f87171';
    ctx.fillText('— Classical (GNFS) sub-exponential', chartX + 10, chartY + 14);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText("— Quantum (Shor's) polynomial O(n³)", chartX + 10, chartY + 28);

    // Axis labels
    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Key size (bits)', chartX + chartW / 2, chartY + chartH + 14);

    // ---- Bottom note ----
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Above the "age of universe" line = classically intractable. Shor\'s stays far below.',
      WIDTH / 2, HEIGHT - 25
    );
    ctx.fillText(
      'This is why quantum computing threatens current public-key cryptography.',
      WIDTH / 2, HEIGHT - 10
    );
  }, [hoverBits]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleY = HEIGHT / rect.height;
    const y = (e.clientY - rect.top) * scaleY;

    const tableY = 50;
    const bitSizes = [10, 50, 100, 512, 1024, 2048, 4096];
    const idx = Math.floor((y - tableY - 10) / 22);
    if (idx >= 0 && idx < bitSizes.length) {
      setHoverBits(bitSizes[idx]);
    } else {
      setHoverBits(null);
    }
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
        onMouseMove={handleMove}
        onMouseLeave={() => setHoverBits(null)}
      />

      <div className="p-4 border-t border-border">
        <p className="text-xs text-muted-foreground">
          Classical GNFS (General Number Field Sieve) has sub-exponential complexity ~exp(n<sup>1/3</sup>).
          Shor&apos;s algorithm has polynomial complexity O(n³). The gap grows dramatically with key size.
          Hover over table rows for details.
        </p>
      </div>
    </div>
  );
}
