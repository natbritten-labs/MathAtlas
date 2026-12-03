'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const W = 700;
const H = 450;

// Tensor product of S3 representations and their decomposition
interface TensorEntry {
  v1: string;
  v2: string;
  dim1: number;
  dim2: number;
  productDim: number;
  decomposition: string;
  chars: number[]; // character of the tensor product at each conjugacy class
}

const S3_TENSORS: TensorEntry[] = [
  { v1: 'trivial', v2: 'trivial', dim1: 1, dim2: 1, productDim: 1, decomposition: 'trivial', chars: [1, 1, 1] },
  { v1: 'trivial', v2: 'sign', dim1: 1, dim2: 1, productDim: 1, decomposition: 'sign', chars: [1, -1, 1] },
  { v1: 'trivial', v2: 'standard', dim1: 1, dim2: 2, productDim: 2, decomposition: 'standard', chars: [2, 0, -1] },
  { v1: 'sign', v2: 'sign', dim1: 1, dim2: 1, productDim: 1, decomposition: 'trivial', chars: [1, 1, 1] },
  { v1: 'sign', v2: 'standard', dim1: 1, dim2: 2, productDim: 2, decomposition: 'standard', chars: [2, 0, -1] },
  { v1: 'standard', v2: 'standard', dim1: 2, dim2: 2, productDim: 4, decomposition: 'trivial + sign + standard', chars: [4, 0, 1] },
];

const CLASS_LABELS = ['{e}', '(ab)', '(abc)'];
const IRREP_CHARS: Record<string, number[]> = {
  trivial: [1, 1, 1],
  sign: [1, -1, 1],
  standard: [2, 0, -1],
};

const COLORS: Record<string, string> = {
  trivial: '#f472b6',
  sign: '#a78bfa',
  standard: '#22d3ee',
};

export function TensorProductDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(5); // standard x standard

  const entry = S3_TENSORS[selectedIdx];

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
    ctx.fillText('Tensor Product of S₃ Representations', W / 2, 28);

    // Draw V1 and V2 boxes
    const box1X = 80, boxY = 70, boxW = 140, boxH = 100;
    const box2X = 280;

    // V1
    ctx.strokeStyle = COLORS[entry.v1];
    ctx.lineWidth = 2;
    ctx.strokeRect(box1X, boxY, boxW, boxH);
    ctx.fillStyle = COLORS[entry.v1] + '15';
    ctx.fillRect(box1X, boxY, boxW, boxH);
    ctx.fillStyle = COLORS[entry.v1];
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(entry.v1, box1X + boxW / 2, boxY + 35);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(`dim = ${entry.dim1}`, box1X + boxW / 2, boxY + 55);

    // Tensor symbol
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('\u2297', box1X + boxW + 30, boxY + boxH / 2);

    // V2
    ctx.strokeStyle = COLORS[entry.v2];
    ctx.lineWidth = 2;
    ctx.strokeRect(box2X, boxY, boxW, boxH);
    ctx.fillStyle = COLORS[entry.v2] + '15';
    ctx.fillRect(box2X, boxY, boxW, boxH);
    ctx.fillStyle = COLORS[entry.v2];
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(entry.v2, box2X + boxW / 2, boxY + 35);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(`dim = ${entry.dim2}`, box2X + boxW / 2, boxY + 55);

    // Equals sign
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('=', box2X + boxW + 30, boxY + boxH / 2);

    // Result box
    const resX = box2X + boxW + 60;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(resX, boxY, 200, boxH);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.fillRect(resX, boxY, 200, boxH);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px monospace';
    ctx.fillText(`dim = ${entry.productDim}`, resX + 100, boxY + 35);

    // Decomposition
    const parts = entry.decomposition.split(' + ');
    ctx.font = 'bold 12px monospace';
    const partStr = parts.join(' \u2295 ');
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(partStr, resX + 100, boxY + 60);

    // Character computation table
    const tableY = 210;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, 'Character Computation: \u03C7_{V\u2297W}(g) = \u03C7_V(g) \u00B7 \u03C7_W(g)', W / 2, tableY);

    const colW = 130;
    const startX = (W - CLASS_LABELS.length * colW) / 2;
    const headerY = tableY + 25;

    // Headers
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    CLASS_LABELS.forEach((label, j) => {
      ctx.fillText(label, startX + j * colW + colW / 2, headerY);
    });

    // Row: chi_V
    const row1Y = headerY + 25;
    ctx.fillStyle = COLORS[entry.v1];
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    fillMathText(ctx, `\u03C7_${entry.v1}:`, startX - 8, row1Y);
    ctx.textAlign = 'center';
    IRREP_CHARS[entry.v1].forEach((val, j) => {
      ctx.fillText(String(val), startX + j * colW + colW / 2, row1Y);
    });

    // Row: chi_W
    const row2Y = row1Y + 20;
    ctx.fillStyle = COLORS[entry.v2];
    ctx.textAlign = 'right';
    fillMathText(ctx, `\u03C7_${entry.v2}:`, startX - 8, row2Y);
    ctx.textAlign = 'center';
    IRREP_CHARS[entry.v2].forEach((val, j) => {
      ctx.fillText(String(val), startX + j * colW + colW / 2, row2Y);
    });

    // Multiplication line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    const lineY = row2Y + 8;
    CLASS_LABELS.forEach((_, j) => {
      ctx.beginPath();
      ctx.moveTo(startX + j * colW + 20, lineY);
      ctx.lineTo(startX + j * colW + colW - 20, lineY);
      ctx.stroke();
    });

    // Row: product
    const row3Y = lineY + 18;
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    fillMathText(ctx, '\u03C7_{V\u2297W}:', startX - 8, row3Y);
    ctx.textAlign = 'center';
    entry.chars.forEach((val, j) => {
      ctx.fillText(String(val), startX + j * colW + colW / 2, row3Y);
    });

    // Decomposition verification
    const decompY = row3Y + 40;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Decompose by computing inner products with each irreducible character:', W / 2, decompY);

    const verifyY = decompY + 24;
    const colWidth = Math.min(200, (W - 80) / Math.min(parts.length, 3));
    const cols = Math.min(parts.length, 3);
    parts.forEach((part, idx) => {
      const irrepChars = IRREP_CHARS[part];
      if (!irrepChars) return;
      let innerProd = 0;
      const classeSizes = [1, 3, 2];
      for (let k = 0; k < 3; k++) {
        innerProd += classeSizes[k] * entry.chars[k] * irrepChars[k];
      }
      innerProd /= 6;

      const col = idx % cols;
      const row = Math.floor(idx / cols);
      ctx.fillStyle = COLORS[part] || '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, `\u27E8\u03C7, \u03C7_${part}\u27E9 = ${innerProd.toFixed(0)}`,
        W / 2 + (col - (cols - 1) / 2) * colWidth,
        verifyY + row * 18,
      );
    });

  }, [entry]);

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
        <div className="flex items-center gap-2 flex-wrap">
          {S3_TENSORS.map((t, idx) => (
            <ToggleButton
              pressed={selectedIdx === idx}
              onPressedChange={() => setSelectedIdx(idx)}
              key={`${t.v1}-${t.v2}`}
              className="font-mono"
            >
              {t.v1} ⊗ {t.v2}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          The tensor product character is the pointwise product of individual characters.
          Decompose the result by taking inner products with each irreducible character.
        </p>
      </div>
    </div>
  );
}
