'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface IrredPoly {
  label: string;
  coeffs: number[]; // coefficients in ascending degree order, mod 2
  degree: number;
}

const PRESETS: IrredPoly[] = [
  { label: 'x\u00B2+x+1', coeffs: [1, 1, 1], degree: 2 },
  { label: 'x\u00B3+x+1', coeffs: [1, 1, 0, 1], degree: 3 },
  { label: 'x\u00B3+x\u00B2+1', coeffs: [1, 0, 1, 1], degree: 3 },
  { label: 'x\u2074+x+1', coeffs: [1, 1, 0, 0, 1], degree: 4 },
];

function polyToString(c: number[]): string {
  const terms: string[] = [];
  for (let i = c.length - 1; i >= 0; i--) {
    if (c[i] === 0) continue;
    if (i === 0) terms.push('1');
    else if (i === 1) terms.push('x');
    else terms.push(`x${superscript(i)}`);
  }
  return terms.length === 0 ? '0' : terms.join('+');
}

function superscript(n: number): string {
  const sup: Record<string, string> = { '0': '\u2070', '1': '\u00B9', '2': '\u00B2', '3': '\u00B3', '4': '\u2074' };
  return String(n).split('').map(d => sup[d] || d).join('');
}

function polyMulMod2(a: number[], b: number[], modPoly: number[]): number[] {
  const deg = modPoly.length - 1;
  const product = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      product[i + j] ^= a[i] & b[j];
    }
  }
  // Reduce mod modPoly
  for (let i = product.length - 1; i >= deg; i--) {
    if (product[i] === 1) {
      for (let j = 0; j < modPoly.length; j++) {
        product[i - deg + j] ^= modPoly[j];
      }
    }
  }
  const result = product.slice(0, deg);
  while (result.length < deg) result.push(0);
  return result;
}

function intToPoly(val: number, deg: number): number[] {
  const c: number[] = [];
  for (let i = 0; i < deg; i++) {
    c.push((val >> i) & 1);
  }
  return c;
}

export function PolynomialQuotientDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = PRESETS[presetIdx];
  const W = 700;
  const H = 460;

  const elements = useMemo(() => {
    const count = 1 << preset.degree;
    return Array.from({ length: count }, (_, i) => intToPoly(i, preset.degree));
  }, [preset]);

  const mulTable = useMemo(() => {
    const count = elements.length;
    const table: number[][] = [];
    for (let i = 0; i < count; i++) {
      table[i] = [];
      for (let j = 0; j < count; j++) {
        const product = polyMulMod2(elements[i], elements[j], preset.coeffs);
        let val = 0;
        for (let k = 0; k < product.length; k++) val |= product[k] << k;
        table[i][j] = val;
      }
    }
    return table;
  }, [elements, preset]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    const count = elements.length;
    const labels = elements.map(e => polyToString(e));

    // Title
    ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#a7f3d0' : '#065f46';
    ctx.textAlign = 'center';
    ctx.fillText(`F\u2082[x] / (${preset.label})  =  GF(${count})`, W / 2, 22);

    // Coset representatives
    ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
    ctx.textAlign = 'left';
    ctx.fillText('Elements:', 16, 48);
    ctx.font = '10px ui-monospace, monospace';
    const elemPerRow = Math.min(count, 8);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / elemPerRow);
      const col = i % elemPerRow;
      const x = 16 + col * 82;
      const y = 62 + row * 16;
      ctx.fillStyle = isDark ? '#a7f3d0' : '#047857';
      ctx.fillText(labels[i], x, y);
    }

    // Multiplication table as colored grid
    const topPad = 62 + Math.ceil(count / 8) * 16 + 16;
    const maxCellSize = Math.floor(Math.min((W - 80) / (count + 1), (H - topPad - 30) / (count + 1)));
    const cellSize = Math.max(14, Math.min(maxCellSize, 38));
    const tableLeft = Math.max(10, (W - (count + 1) * cellSize) / 2);

    // Generate hue for each element
    const hues = elements.map((_, i) => (i * 360) / count);

    // Header row
    ctx.font = `${Math.min(9, cellSize - 4)}px ui-monospace, monospace`;
    for (let j = 0; j < count; j++) {
      const x = tableLeft + (j + 1) * cellSize;
      const y = topPad;
      ctx.save();
      ctx.translate(x + cellSize / 2, y + cellSize / 2);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[j].length > 5 ? String(j) : labels[j], 0, 0);
      ctx.restore();
    }

    // Header column + cells
    for (let i = 0; i < count; i++) {
      const y = topPad + (i + 1) * cellSize;
      // Row label
      ctx.font = `${Math.min(9, cellSize - 4)}px ui-monospace, monospace`;
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i].length > 5 ? String(i) : labels[i], tableLeft - 3, y + cellSize / 2);

      for (let j = 0; j < count; j++) {
        const x = tableLeft + (j + 1) * cellSize;
        const val = mulTable[i][j];
        const hue = hues[val];
        ctx.fillStyle = `hsla(${hue}, 70%, ${isDark ? 30 : 70}%, 0.7)`;
        ctx.fillRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);

        if (cellSize >= 20) {
          ctx.font = `${Math.min(8, cellSize - 6)}px ui-monospace, monospace`;
          ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2);
        }
      }
    }

    // Operator label
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.textAlign = 'center';
    ctx.fillText('\u00D7', tableLeft + cellSize / 2, topPad + cellSize / 2);

    // Inverse check
    const nonzero = elements.slice(1);
    const allInvertible = nonzero.every((_, i) => {
      const row = mulTable[i + 1];
      return row.some(v => v === 1);
    });

    ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    if (allInvertible) {
      ctx.fillStyle = isDark ? '#a7f3d0' : '#047857';
      ctx.fillText('Every nonzero element has a multiplicative inverse -- this is a field!', 16, H - 12);
    }
  }, [preset, elements, mulTable, W, H]);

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
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => setPresetIdx(i)}
              key={p.label}
              className="font-mono"
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Quotient ring F{'\u2082'}[x] / ({preset.label}) builds GF({elements.length}).
          The colored grid shows the multiplication table.
        </p>
      </div>
    </div>
  );
}
