'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface FieldPreset {
  label: string;
  p: number;
  n: number;
  irred: number[]; // coefficients [a0, a1, ..., an] for a0 + a1*x + ... + an*x^n
  irredLabel: string;
}

const PRESETS: FieldPreset[] = [
  { label: 'GF(4)', p: 2, n: 2, irred: [1, 1, 1], irredLabel: 'x\u00B2+x+1' },
  { label: 'GF(8)', p: 2, n: 3, irred: [1, 1, 0, 1], irredLabel: 'x\u00B3+x+1' },
  { label: 'GF(9)', p: 3, n: 2, irred: [1, 0, 1], irredLabel: 'x\u00B2+1' },
  { label: 'GF(27)', p: 3, n: 3, irred: [1, 2, 0, 1], irredLabel: 'x\u00B3+2x+1' },
];

const SUPERSCRIPTS = ['\u2070', '\u00B9', '\u00B2', '\u00B3', '\u2074', '\u2075', '\u2076', '\u2077', '\u2078', '\u2079'];

function toSuperscript(n: number): string {
  return String(n).split('').map((d) => SUPERSCRIPTS[parseInt(d)]).join('');
}

function polyToString(coeffs: number[], p: number): string {
  if (coeffs.every((c) => c === 0)) return '0';
  const parts: string[] = [];
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const c = ((coeffs[i] % p) + p) % p;
    if (c === 0) continue;
    if (i === 0) parts.push(String(c));
    else if (i === 1) parts.push(c === 1 ? 'x' : `${c}x`);
    else parts.push(c === 1 ? `x${toSuperscript(i)}` : `${c}x${toSuperscript(i)}`);
  }
  return parts.length === 0 ? '0' : parts.join('+');
}

function polyMul(a: number[], b: number[], p: number, irred: number[]): number[] {
  const n = irred.length - 1;
  const product = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      product[i + j] = (product[i + j] + a[i] * b[j]) % p;
    }
  }
  // Reduce modulo irreducible
  for (let i = product.length - 1; i >= n; i--) {
    const coeff = ((product[i] % p) + p) % p;
    if (coeff === 0) continue;
    for (let j = 0; j <= n; j++) {
      product[i - n + j] = (product[i - n + j] - coeff * irred[j] % p + p * p) % p;
    }
    product[i] = 0;
  }
  const result = product.slice(0, n).map((c) => ((c % p) + p) % p);
  return result;
}

function generateElements(p: number, n: number): number[][] {
  const elements: number[][] = [];
  const total = Math.pow(p, n);
  for (let i = 0; i < total; i++) {
    const coeffs: number[] = [];
    let val = i;
    for (let j = 0; j < n; j++) {
      coeffs.push(val % p);
      val = Math.floor(val / p);
    }
    elements.push(coeffs);
  }
  return elements;
}

export function GFpnConstructorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = PRESETS[presetIdx];
  const W = 700;
  const H = 440;

  const elements = useMemo(() => generateElements(preset.p, preset.n), [preset.p, preset.n]);

  const mulTable = useMemo(() => {
    const size = elements.length;
    const table: number[][] = [];
    for (let i = 0; i < size; i++) {
      table[i] = [];
      for (let j = 0; j < size; j++) {
        const prod = polyMul(elements[i], elements[j], preset.p, preset.irred);
        const idx = elements.findIndex((e) => e.every((c, k) => c === prod[k]));
        table[i][j] = idx;
      }
    }
    return table;
  }, [elements, preset.p, preset.irred]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    const q = elements.length;
    const cellSize = Math.min(22, Math.floor(340 / q));
    const tableX = 20;
    const tableY = 50;

    // Title
    ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'left';
    ctx.fillText(`${preset.label} = F${preset.p}[x] / (${preset.irredLabel})`, tableX, 28);

    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.fillText(`${q} elements, multiplication table:`, tableX, 44);

    // Draw multiplication table
    for (let i = 0; i < q; i++) {
      for (let j = 0; j < q; j++) {
        const val = mulTable[i][j];
        const x = tableX + (j + 1) * cellSize;
        const y = tableY + (i + 1) * cellSize;
        const hue = (val / q) * 150 + 120;
        const sat = val === 0 ? 10 : 55;
        ctx.fillStyle = `hsl(${hue}, ${sat}%, ${isDark ? 22 : 82}%)`;
        ctx.fillRect(x, y, cellSize - 1, cellSize - 1);

        if (cellSize >= 14) {
          ctx.font = `${Math.min(10, cellSize * 0.5)}px ui-monospace, monospace`;
          ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2);
        }
      }
    }

    // Element listing on the right
    const listX = tableX + (q + 2) * cellSize + 30;
    ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#10b981';
    ctx.textAlign = 'left';
    ctx.fillText('Elements:', listX, tableY);

    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i < Math.min(q, 28); i++) {
      const y = tableY + 18 + i * 14;
      if (y > H - 30) break;
      const label = polyToString(elements[i], preset.p);
      // Check inverse exists (for nonzero)
      let hasInverse = false;
      if (i > 0) {
        hasInverse = mulTable[i].some((v) => v === 1);
      }
      ctx.fillStyle = i === 0
        ? (isDark ? '#6b7280' : '#9ca3af')
        : hasInverse
          ? (isDark ? '#d1d5db' : '#374151')
          : '#ef4444';
      ctx.fillText(`${i}: ${label}${i > 0 && hasInverse ? ' \u2713' : ''}`, listX, y);
    }

    // Note about inverses
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#6ee7b1' : '#059669';
    const noteY = Math.min(tableY + 18 + Math.min(q, 28) * 14 + 10, H - 10);
    ctx.fillText('Every nonzero element has a multiplicative inverse \u2713', listX, noteY);
  }, [elements, mulTable, preset, W, H]);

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
          {PRESETS.map((pr, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => setPresetIdx(i)}
              size="default"
              key={pr.label}
            >
              {pr.label} via {pr.irredLabel}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Elements are polynomials of degree &lt; {preset.n} with coefficients in GF({preset.p}).
          Cell colors encode the product index. Every nonzero element has a multiplicative inverse.
        </p>
      </div>
    </div>
  );
}
