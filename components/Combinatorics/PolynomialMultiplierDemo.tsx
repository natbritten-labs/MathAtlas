'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

type Preset = { label: string; a: number[]; b: number[] };

const PRESETS: Preset[] = [
  { label: '(1+x)²', a: [1, 1], b: [1, 1] },
  { label: '(1+x)³ = (1+x)²(1+x)', a: [1, 2, 1], b: [1, 1] },
  { label: '(1+x+x²)(1+x)', a: [1, 1, 1], b: [1, 1] },
  { label: '(1+2x)(1+x+x²)', a: [1, 2], b: [1, 1, 1] },
  { label: '(1+x+x²+x³)(1+x)', a: [1, 1, 1, 1], b: [1, 1] },
];

function convolve(a: number[], b: number[]): number[] {
  const result = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      result[i + j] += a[i] * b[j];
    }
  }
  return result;
}

export function PolynomialMultiplierDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [polyA, setPolyA] = useState<number[]>([1, 2, 1]);
  const [polyB, setPolyB] = useState<number[]>([1, 1]);
  const [highlightK, setHighlightK] = useState<number>(-1);
  const W = 700;
  const H = 400;

  const result = convolve(polyA, polyB);
  const maxCoeff = Math.max(...polyA, ...polyB, ...result, 1);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const sectionW = W / 3;
    const barAreaTop = 80;
    const barAreaH = 200;
    const barMaxH = barAreaH - 20;

    const drawBars = (coeffs: number[], offsetX: number, label: string, color: string, highlightPairs?: Set<number>) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, offsetX + sectionW / 2, 30);

      const polyStr = coeffs.map((c, i) => {
        if (i === 0) return `${c}`;
        if (c === 1) return `x${i > 1 ? `^${i}` : ''}`;
        return `${c}x${i > 1 ? `^${i}` : ''}`;
      }).join(' + ');
      ctx.font = '11px monospace';
      ctx.fillStyle = '#94a3b8';
      fillMathText(ctx, polyStr, offsetX + sectionW / 2, 50);

      const barW = Math.min(30, (sectionW - 40) / coeffs.length - 4);
      const totalBarsW = coeffs.length * (barW + 4) - 4;
      const startX = offsetX + (sectionW - totalBarsW) / 2;

      coeffs.forEach((c, i) => {
        const bh = maxCoeff > 0 ? (c / maxCoeff) * barMaxH : 0;
        const x = startX + i * (barW + 4);
        const y = barAreaTop + barAreaH - bh;
        const highlighted = highlightPairs?.has(i);
        ctx.fillStyle = highlighted ? '#f97316' : color;
        ctx.fillRect(x, y, barW, bh);
        ctx.strokeStyle = highlighted ? '#fff' : '#f9731666';
        ctx.lineWidth = highlighted ? 2 : 1;
        ctx.strokeRect(x, y, barW, bh);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${c}`, x + barW / 2, y - 6);
        ctx.fillStyle = '#64748b';
        fillMathText(ctx, `x^${i}`, x + barW / 2, barAreaTop + barAreaH + 16);
      });
    };

    const highlightA = new Set<number>();
    const highlightB = new Set<number>();
    if (highlightK >= 0 && highlightK < result.length) {
      for (let i = 0; i < polyA.length; i++) {
        const j = highlightK - i;
        if (j >= 0 && j < polyB.length) {
          highlightA.add(i);
          highlightB.add(j);
        }
      }
    }

    drawBars(polyA, 0, 'Polynomial A', '#fb923c', highlightA);
    drawBars(polyB, sectionW, 'Polynomial B', '#fdba74', highlightB);

    const highlightC = new Set<number>();
    if (highlightK >= 0) highlightC.add(highlightK);
    drawBars(result, sectionW * 2, 'Product A × B', '#f97316', highlightC);

    // Convolution detail
    const detailY = barAreaTop + barAreaH + 40;
    ctx.fillStyle = '#334155';
    ctx.fillRect(10, detailY, W - 20, H - detailY - 10);

    if (highlightK >= 0 && highlightK < result.length) {
      ctx.fillStyle = '#f97316';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, `Coefficient of x^${highlightK}:`, 24, detailY + 22);

      const terms: string[] = [];
      for (let i = 0; i < polyA.length; i++) {
        const j = highlightK - i;
        if (j >= 0 && j < polyB.length) {
          terms.push(`a${i}·b${j} = ${polyA[i]}×${polyB[j]} = ${polyA[i] * polyB[j]}`);
        }
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px monospace';
      const termsStr = terms.join('  +  ');
      ctx.fillText(termsStr, 24, detailY + 44);
      ctx.fillStyle = '#f97316';
      ctx.fillText(`Sum = ${result[highlightK]}`, 24, detailY + 66);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click a result coefficient index below to see the convolution breakdown', W / 2, detailY + 40);
    }
  }, [polyA, polyB, result, highlightK, maxCoeff, W, H]);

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

  const applyPreset = useCallback((p: Preset) => {
    setPolyA(p.a);
    setPolyB(p.b);
    setHighlightK(-1);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton onClick={() => applyPreset(p)} key={p.label}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground mr-2">Inspect c<sub>k</sub>:</span>
          {result.map((_, k) => (
            <button
              key={k}
              onClick={() => setHighlightK(highlightK === k ? -1 : k)}
              className={`w-8 h-8 text-xs rounded border transition ${
                highlightK === k
                  ? 'bg-primary text-primary-foreground border-orange-400'
                  : 'bg-gray-700 text-gray-300 border-gray-600 hover:border-orange-500'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Polynomial multiplication is convolution: c<sub>k</sub> = Σ a<sub>i</sub> · b<sub>k-i</sub>. Click an index to see contributing pairs.
        </p>
      </div>
    </div>
  );
}
