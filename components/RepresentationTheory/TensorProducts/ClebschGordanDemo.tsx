'use client';

import React, { useRef, useEffect, useCallback } from 'react';

const W = 700;
const H = 380;

// Clebsch-Gordan: complete decomposition table for S3
// V_i x V_j = sum of V_k

const IRREPS = ['trivial', 'sign', 'standard'];
const DIMS = [1, 1, 2];
const COLORS: Record<string, string> = {
  trivial: '#f472b6',
  sign: '#a78bfa',
  standard: '#22d3ee',
};

// Decomposition table
const DECOMP: string[][] = [
  ['trivial', 'sign', 'standard'],
  ['sign', 'trivial', 'standard'],
  ['standard', 'standard', 'trivial + sign + standard'],
];

export function ClebschGordanDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    ctx.fillText('Multiplication Table of S₃ Representations', W / 2, 28);
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.fillText('(Clebsch-Gordan decomposition)', W / 2, 46);

    const cellW = 180;
    const cellH = 70;
    const headerW = 80;
    const headerH = 40;
    const startX = (W - headerW - IRREPS.length * cellW) / 2 + headerW;
    const startY = 70 + headerH;

    // Tensor symbol
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('\u2297', startX - headerW / 2, startY - headerH / 2 + 5);

    // Column headers
    IRREPS.forEach((name, j) => {
      const x = startX + j * cellW + cellW / 2;
      ctx.fillStyle = COLORS[name];
      ctx.font = 'bold 12px monospace';
      ctx.fillText(name, x, startY - headerH / 2 + 5);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(`dim ${DIMS[j]}`, x, startY - headerH / 2 + 20);
    });

    // Row headers and cells
    IRREPS.forEach((rowName, i) => {
      // Row header
      ctx.fillStyle = COLORS[rowName];
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(rowName, startX - 10, startY + i * cellH + cellH / 2 + 5);

      ctx.textAlign = 'center';

      IRREPS.forEach((_, j) => {
        const x = startX + j * cellW;
        const y = startY + i * cellH;
        const decomp = DECOMP[i][j];

        // Cell background
        ctx.fillStyle = 'rgba(30, 41, 59, 0.5)';
        ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4);

        // Decomposition with colors
        const parts = decomp.split(' + ');
        const totalWidth = parts.reduce((sum, part) => sum + ctx.measureText(part).width + (sum > 0 ? 20 : 0), 0);
        let partX = x + cellW / 2 - totalWidth / 4;

        ctx.font = '12px monospace';
        parts.forEach((part, pIdx) => {
          if (pIdx > 0) {
            ctx.fillStyle = '#64748b';
            ctx.fillText('\u2295', partX, y + cellH / 2 + 4);
            partX += 18;
          }
          ctx.fillStyle = COLORS[part] || '#e2e8f0';
          ctx.fillText(part, partX + ctx.measureText(part).width / 2, y + cellH / 2 + 4);
          partX += ctx.measureText(part).width + 4;
        });

        // Dimension check
        const dimParts = parts.map((p) => DIMS[IRREPS.indexOf(p)] || 0);
        ctx.fillStyle = '#475569';
        ctx.font = '9px monospace';
        ctx.fillText(
          `${DIMS[i]}\u00B7${DIMS[j]} = ${DIMS[i] * DIMS[j]} = ${dimParts.join('+')}`,
          x + cellW / 2,
          y + cellH / 2 + 22,
        );
      });
    });

    // Bottom note
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'This table is commutative and the trivial representation is the identity element',
      W / 2,
      H - 20,
    );

  }, []);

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
        <p className="text-xs text-muted-foreground">
          The representation ring of S3 with multiplication given by tensor product.
          Each tensor product decomposes uniquely into a direct sum of irreducibles.
        </p>
      </div>
    </div>
  );
}
