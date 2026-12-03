'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { fillMathText } from '@/lib/math-text';

const W = 700;
const H = 380;

// dim Hom_G(V_i, V_j) = delta_{ij} for irreducibles
// For S3: Hom(trivial, trivial)=1, Hom(trivial, sign)=0, etc.

const S3_IRREPS = ['trivial', 'sign', 'standard'];

const HOM_DIMS: number[][] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

export function EndomorphismSpaceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredI, setHoveredI] = useState<number | null>(null);
  const [hoveredJ, setHoveredJ] = useState<number | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, 'dim Hom_G(V_i, V_j) for S₃ Irreducibles', W / 2, 28);

    const cellSize = 80;
    const startX = (W - S3_IRREPS.length * cellSize) / 2;
    const startY = 80;
    // Column headers
    ctx.fillStyle = '#a78bfa';
    ctx.font = '12px monospace';
    S3_IRREPS.forEach((name, j) => {
      const x = startX + j * cellSize + cellSize / 2;
      ctx.fillText(name, x, startY - 10);
    });

    // Row headers and cells
    S3_IRREPS.forEach((name, i) => {
      ctx.fillStyle = '#f472b6';
      ctx.font = '12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(name, startX - 10, startY + i * cellSize + cellSize / 2 + 4);
      ctx.textAlign = 'center';

      S3_IRREPS.forEach((_, j) => {
        const x = startX + j * cellSize;
        const y = startY + i * cellSize;
        const val = HOM_DIMS[i][j];
        const isHovered = hoveredI === i && hoveredJ === j;
        const isDiag = i === j;

        // Cell background
        if (isDiag) {
          ctx.fillStyle = isHovered ? 'rgba(52, 211, 153, 0.3)' : 'rgba(52, 211, 153, 0.12)';
        } else {
          ctx.fillStyle = isHovered ? 'rgba(100, 116, 139, 0.3)' : 'rgba(30, 41, 59, 0.5)';
        }
        ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

        // Cell border
        ctx.strokeStyle = isDiag
          ? (isHovered ? '#34d399' : '#34d39960')
          : (isHovered ? '#64748b' : '#1e293b');
        ctx.lineWidth = isHovered ? 2 : 1;
        ctx.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

        // Value
        ctx.fillStyle = isDiag ? '#34d399' : '#475569';
        ctx.font = `bold ${isHovered ? 24 : 20}px monospace`;
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2);
      });
    });
    ctx.textBaseline = 'alphabetic';

    // Description for hovered cell
    const descY = startY + S3_IRREPS.length * cellSize + 22;
    if (hoveredI !== null && hoveredJ !== null) {
      const val = HOM_DIMS[hoveredI][hoveredJ];
      ctx.fillStyle = val === 1 ? '#34d399' : '#f87171';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      fillMathText(ctx, `Hom_G(${S3_IRREPS[hoveredI]}, ${S3_IRREPS[hoveredJ]}) = ${val}` +
          (val === 1 ? '  (isomorphic irreps)' : '  (no nonzero intertwiners)'),
        W / 2,
        descY,
      );
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Hover over a cell to see the Hom space dimension', W / 2, descY);
    }

    // Bottom note
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      'By Schur\'s lemma, this matrix is always the identity matrix for irreducible representations',
      W / 2,
      H - 10,
    );

  }, [hoveredI, hoveredJ]);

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

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (W / rect.width);
    const cy = (e.clientY - rect.top) * (H / rect.height);

    const cellSize = 80;
    const startX = (W - S3_IRREPS.length * cellSize) / 2;
    const startY = 80;

    const col = Math.floor((cx - startX) / cellSize);
    const row = Math.floor((cy - startY) / cellSize);

    if (row >= 0 && row < S3_IRREPS.length && col >= 0 && col < S3_IRREPS.length) {
      setHoveredI(row);
      setHoveredJ(col);
    } else {
      setHoveredI(null);
      setHoveredJ(null);
    }
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-pointer"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { setHoveredI(null); setHoveredJ(null); }}
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          The space of intertwiners Hom<sub>G</sub>(V<sub>i</sub>, V<sub>j</sub>) between irreducible representations is 1-dimensional
          when V<sub>i</sub> and V<sub>j</sub> are isomorphic, and 0-dimensional otherwise. This is a direct consequence of Schur&apos;s Lemma.
        </p>
      </div>
    </div>
  );
}
