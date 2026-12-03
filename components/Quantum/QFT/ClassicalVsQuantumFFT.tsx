'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { fillMathText } from '@/lib/math-text';

/**
 * Classical FFT vs Quantum QFT scaling comparison.
 * Shows how QFT achieves exponential speedup over classical DFT,
 * and compares to FFT.
 */

export function ClassicalVsQuantumFFT() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [hoverN, setHoverN] = useState<number | null>(null);

  const WIDTH = 700;
  const HEIGHT = 400;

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
    ctx.fillText('Classical DFT vs FFT vs Quantum QFT', 30, 25);

    // ---- Complexity table ----
    const tableX = 30;
    const tableY = 50;
    const colW = 160;
    const rowH = 28;

    const headers = ['Algorithm', 'Operations', 'N=1024'];
    const rows = [
      { name: 'Naive DFT', ops: 'O(N²)', val: (1024 * 1024).toLocaleString(), color: '#f87171' },
      { name: 'FFT (Cooley-Tukey)', ops: 'O(N log N)', val: (1024 * 10).toLocaleString(), color: '#fbbf24' },
      { name: 'Quantum QFT', ops: 'O(log² N)', val: '100', color: '#22d3ee' },
    ];

    // Headers
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 10px monospace';
    headers.forEach((h, i) => {
      ctx.textAlign = i === 0 ? 'left' : 'center';
      ctx.fillText(h, tableX + i * colW + (i > 0 ? colW / 2 : 0), tableY);
    });

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, tableY + 6);
    ctx.lineTo(tableX + colW * 3, tableY + 6);
    ctx.stroke();

    rows.forEach((row, i) => {
      const ry = tableY + 16 + i * rowH;

      ctx.fillStyle = row.color;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(row.name, tableX, ry + 4);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(row.ops, tableX + colW + colW / 2, ry + 4);
      ctx.fillText(row.val, tableX + colW * 2 + colW / 2, ry + 4);
    });

    // ---- Scaling chart ----
    const chartX = 50;
    const chartY = 155;
    const chartW = WIDTH - 100;
    const chartH = 160;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(chartX, chartY, chartW, chartH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(chartX, chartY, chartW, chartH);

    // Log scale on Y axis
    const maxLogOps = 7; // 10^7
    const nValues = [4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];

    // Grid lines
    for (let e = 1; e <= maxLogOps; e++) {
      const y = chartY + chartH - (e / maxLogOps) * chartH;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(chartX, y);
      ctx.lineTo(chartX + chartW, y);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '8px monospace';
      ctx.textAlign = 'right';
      fillMathText(ctx, `10^${e}`, chartX - 5, y + 3);
    }

    // X axis labels
    const xStep = chartW / (nValues.length - 1);
    nValues.forEach((n, i) => {
      const x = chartX + i * xStep;
      ctx.fillStyle = '#334155';
      ctx.font = '7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${n}`, x, chartY + chartH + 12);
    });

    // DFT: O(N²)
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    nValues.forEach((n, i) => {
      const x = chartX + i * xStep;
      const ops = n * n;
      const logOps = Math.log10(ops);
      const y = chartY + chartH - (Math.min(logOps, maxLogOps) / maxLogOps) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // FFT: O(N log N)
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    nValues.forEach((n, i) => {
      const x = chartX + i * xStep;
      const ops = n * Math.log2(n);
      const logOps = Math.log10(ops);
      const y = chartY + chartH - (Math.min(logOps, maxLogOps) / maxLogOps) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // QFT: O(log²N)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    nValues.forEach((n, i) => {
      const x = chartX + i * xStep;
      const ops = Math.log2(n) ** 2;
      const logOps = Math.log10(Math.max(1, ops));
      const y = chartY + chartH - (Math.min(logOps, maxLogOps) / maxLogOps) * chartH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Hover line
    if (hoverN !== null) {
      const idx = nValues.indexOf(hoverN);
      if (idx >= 0) {
        const x = chartX + idx * xStep;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, chartY);
        ctx.lineTo(x, chartY + chartH);
        ctx.stroke();
        ctx.setLineDash([]);

        // Values
        const dft = hoverN * hoverN;
        const fft = hoverN * Math.log2(hoverN);
        const qft = Math.log2(hoverN) ** 2;

        ctx.font = '10px monospace';
        ctx.textAlign = 'left';

        ctx.fillStyle = '#f87171';
        ctx.fillText(`DFT: ${Math.round(dft).toLocaleString()}`, x + 8, chartY + 20);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`FFT: ${Math.round(fft).toLocaleString()}`, x + 8, chartY + 35);
        ctx.fillStyle = '#22d3ee';
        ctx.fillText(`QFT: ${Math.round(qft)}`, x + 8, chartY + 50);
      }
    }

    // Legend
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f87171';
    ctx.fillText('— DFT  O(N²)', chartX + 10, chartY + chartH - 10);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('— FFT  O(N log N)', chartX + 140, chartY + chartH - 10);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('— QFT  O(log² N)', chartX + 310, chartY + chartH - 10);

    // Axis labels
    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N (number of points / dimension)', chartX + chartW / 2, chartY + chartH + 24);

    ctx.save();
    ctx.translate(chartX - 28, chartY + chartH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Operations (log scale)', 0, 0);
    ctx.restore();

    // ---- The catch ----
    const noteY = chartY + chartH + 42;

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('⚠ Important Caveat:', 30, noteY);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    const note1 = 'QFT is exponentially faster, but you can\'t directly read out the Fourier coefficients!';
    const note2 = 'Measurement collapses to one basis state. The power comes from using QFT as a';
    const note3 = 'subroutine inside algorithms like phase estimation and Shor\'s.';
    ctx.fillText(note1, 30, noteY + 16);
    ctx.fillText(note2, 30, noteY + 30);
    ctx.fillText(note3, 30, noteY + 44);
  }, [hoverN]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const x = (e.clientX - rect.left) * scaleX;

    const chartX = 50;
    const chartW = WIDTH - 100;
    const nValues = [4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096];
    const xStep = chartW / (nValues.length - 1);

    const idx = Math.round((x - chartX) / xStep);
    if (idx >= 0 && idx < nValues.length) {
      setHoverN(nValues[idx]);
    } else {
      setHoverN(null);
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
        onMouseLeave={() => setHoverN(null)}
      />

      <div className="p-4 border-t border-border">
        <p className="text-xs text-muted-foreground">
          Hover over the chart to see exact operation counts. The QFT line is barely visible because
          it grows so slowly — that&apos;s the exponential quantum advantage! But remember: QFT alone
          doesn&apos;t let you read the transform; its power comes from being embedded in larger algorithms.
        </p>
      </div>
    </div>
  );
}
