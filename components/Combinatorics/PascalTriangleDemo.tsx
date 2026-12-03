'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

type HighlightMode = 'none' | 'odd-even' | 'mod3' | 'mod5' | 'mod7' | 'diagonal';

export function PascalTriangleDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rows, setRows] = useState(8);
  const [mode, setMode] = useState<HighlightMode>('none');
  const [diagonalIndex, setDiagonalIndex] = useState(0);

  const W = 700;
  const H = 500;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const cellR = Math.min(22, Math.max(12, 240 / rows));
    const gapX = cellR * 2.4;
    const gapY = cellR * 2.2;
    const startY = 40;

    const modColors: Record<number, string[]> = {
      3: ['#0a0a1a', '#f97316', '#3b82f6'],
      5: ['#0a0a1a', '#f97316', '#3b82f6', '#10b981', '#a855f7'],
      7: ['#0a0a1a', '#f97316', '#3b82f6', '#10b981', '#a855f7', '#ec4899', '#eab308'],
    };

    for (let n = 0; n < rows; n++) {
      const rowWidth = n * gapX;
      const startX = W / 2 - rowWidth / 2;

      for (let k = 0; k <= n; k++) {
        const val = choose(n, k);
        const cx = startX + k * gapX;
        const cy = startY + n * gapY;

        let fillColor = '#1e293b';
        let textColor = '#e2e8f0';
        let highlight = false;

        if (mode === 'odd-even') {
          fillColor = val % 2 === 1 ? '#f97316' : '#1a1a2e';
          textColor = val % 2 === 1 ? '#0a0a1a' : '#475569';
          highlight = val % 2 === 1;
        } else if (mode.startsWith('mod')) {
          const p = parseInt(mode.slice(3));
          const remainder = val % p;
          fillColor = modColors[p]?.[remainder] ?? '#1e293b';
          textColor = remainder === 0 ? '#475569' : '#fff';
          highlight = remainder !== 0;
        } else if (mode === 'diagonal') {
          if (k === diagonalIndex && n >= diagonalIndex) {
            fillColor = '#f97316';
            textColor = '#0a0a1a';
            highlight = true;
          }
        }

        ctx.beginPath();
        ctx.arc(cx, cy, cellR, 0, Math.PI * 2);
        ctx.fillStyle = fillColor;
        ctx.fill();
        ctx.strokeStyle = highlight ? '#fb923c' : '#334155';
        ctx.lineWidth = highlight ? 2 : 1;
        ctx.stroke();

        const fontSize = val > 999 ? 8 : val > 99 ? 9 : val > 9 ? 10 : 12;
        ctx.fillStyle = textColor;
        ctx.font = `${fontSize}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), cx, cy);
      }
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Pascal's Triangle — ${rows} rows`, W / 2, 18);

    // Mode info
    let info = '';
    if (mode === 'odd-even') info = 'Orange = odd numbers (Sierpinski triangle pattern)';
    else if (mode === 'mod3') info = 'Colored by remainder mod 3';
    else if (mode === 'mod5') info = 'Colored by remainder mod 5';
    else if (mode === 'mod7') info = 'Colored by remainder mod 7';
    else if (mode === 'diagonal') {
      const names = ['Ones (1,1,1,...)', 'Counting (1,2,3,...)', 'Triangular (1,3,6,...)', 'Tetrahedral (1,4,10,...)', 'Pentatope (1,5,15,...)'];
      info = `Diagonal ${diagonalIndex}: ${names[Math.min(diagonalIndex, names.length - 1)]}`;
    }
    if (info) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.fillText(info, W / 2, H - 10);
    }
  }, [rows, mode, diagonalIndex]);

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
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Rows: {rows}
            </label>
            <RangeInput min={1} max={15} value={rows} onChange={e => setRows(Number(e.target.value))} className="w-full" />
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          {([['none', 'None'], ['odd-even', 'Odd/Even'], ['mod3', 'Mod 3'], ['mod5', 'Mod 5'], ['mod7', 'Mod 7'], ['diagonal', 'Diagonals']] as [HighlightMode, string][]).map(([m, label]) => (
            <ToggleButton
              pressed={mode === m}
              onPressedChange={() => setMode(m)}
              size="default"
              key={m}
            >
              {label}
            </ToggleButton>
          ))}
        </div>

        {mode === 'diagonal' && (
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Diagonal: {diagonalIndex}
            </label>
            <RangeInput min={0} max={Math.min(rows - 1, 4)} value={diagonalIndex} onChange={e => setDiagonalIndex(Number(e.target.value))} className="w-full" />
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Each entry C(n,k) equals the sum of the two entries above it. Toggle highlight modes to reveal hidden patterns.
        </p>
      </div>
    </div>
  );
}
