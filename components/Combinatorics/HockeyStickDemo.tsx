'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < Math.min(k, n - k); i++) {
    r = r * (n - i) / (i + 1);
  }
  return Math.round(r);
}

const ROWS = 12;

export function HockeyStickDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selection, setSelection] = useState<{ row: number; col: number }[]>([]);
  const [sumCell, setSumCell] = useState<{ row: number; col: number } | null>(null);
  const W = 700;
  const H = 400;

  const cellSize = 42;
  const startY = 20;

  const getCellCenter = useCallback((row: number, col: number) => {
    const x = W / 2 + (col - row / 2) * cellSize;
    const y = startY + row * (cellSize * 0.85);
    return { x, y };
  }, [W]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const selectedSet = new Set(selection.map(s => `${s.row},${s.col}`));
    const sumKey = sumCell ? `${sumCell.row},${sumCell.col}` : '';

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col <= row; col++) {
        const { x, y } = getCellCenter(row, col);
        const key = `${row},${col}`;
        const isSelected = selectedSet.has(key);
        const isSum = key === sumKey;
        const val = choose(row, col);

        const r = cellSize / 2 - 3;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);

        if (isSum) {
          ctx.fillStyle = '#f97316';
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        } else if (isSelected) {
          ctx.fillStyle = '#f9731680';
          ctx.fill();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        ctx.fillStyle = isSum ? '#000' : (isSelected ? '#fff' : '#e2e8f0');
        ctx.font = `${val > 999 ? 9 : val > 99 ? 10 : 12}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${val}`, x, y);
      }
    }

    // Identity display
    if (selection.length > 0 && sumCell) {
      const r = selection[0].col;
      const startRow = selection[0].row;
      const endRow = selection[selection.length - 1].row;
      ctx.fillStyle = '#f97316';
      ctx.font = '13px monospace';
      ctx.textAlign = 'center';
      const terms = selection.map(s => `C(${s.row},${s.col})`).join(' + ');
      const sumVal = selection.reduce((s, c) => s + choose(c.row, c.col), 0);
      ctx.fillText(`${terms} = C(${sumCell.row},${sumCell.col}) = ${sumVal}`, W / 2, H - 30);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px sans-serif';
      ctx.fillText(
        `Hockey Stick: C(${startRow},${r}) + ... + C(${endRow},${r}) = C(${endRow + 1},${r + 1})`,
        W / 2, H - 10
      );
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click any cell to start a hockey stick selection along a diagonal', W / 2, H - 20);
    }
  }, [selection, sumCell, getCellCenter, W, H]);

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

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleX;

    let closest: { row: number; col: number; dist: number } | null = null;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col <= row; col++) {
        const { x, y } = getCellCenter(row, col);
        const dist = Math.sqrt((mx - x) ** 2 + (my - y) ** 2);
        if (dist < cellSize / 2 && (!closest || dist < closest.dist)) {
          closest = { row, col, dist };
        }
      }
    }

    if (!closest) return;

    // The identity requires the stick to start at C(r,r) on the diagonal edge
    if (selection.length === 0) {
      // Start new selection
      buildHockeyStick(closest.col, closest.col, closest.row);
    } else {
      const r = selection[0].col;
      // If clicking on the same diagonal (same col offset), extend
      if (closest.col === r && closest.row > selection[selection.length - 1].row) {
        buildHockeyStick(r, r, closest.row);
      } else {
        // Start fresh
        buildHockeyStick(closest.col, closest.col, closest.row);
      }
    }
  }, [selection, getCellCenter]);

  const buildHockeyStick = useCallback((startRow: number, col: number, endRow: number) => {
    const sel: { row: number; col: number }[] = [];
    for (let row = startRow; row <= endRow && row < ROWS; row++) {
      sel.push({ row, col });
    }
    setSelection(sel);
    if (endRow + 1 < ROWS) {
      setSumCell({ row: endRow + 1, col: col + 1 });
    } else {
      setSumCell(null);
    }
  }, []);

  const extendSelection = useCallback(() => {
    if (selection.length === 0) return;
    const last = selection[selection.length - 1];
    if (last.row + 1 < ROWS) {
      buildHockeyStick(selection[0].row, selection[0].col, last.row + 1);
    }
  }, [selection, buildHockeyStick]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%', cursor: 'pointer' }}
        className="w-full"
        onClick={handleClick}
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <ActionButton
            onClick={extendSelection}
            size="default"
            disabled={selection.length === 0 || (selection.length > 0 && selection[selection.length - 1].row + 1 >= ROWS)}
          >
            Extend Stick
          </ActionButton>
          <ActionButton onClick={() => { setSelection([]); setSumCell(null); }} size="default">
            Reset
          </ActionButton>
          {selection.length > 0 && (
            <span className="text-sm text-orange-400 font-mono">
              Sum = {selection.reduce((s, c) => s + choose(c.row, c.col), 0)}
              {sumCell ? ` = C(${sumCell.row},${sumCell.col})` : ''}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Click a cell to start, then click further down the same diagonal to extend. The bright cell is the &quot;blade&quot; — the sum.
        </p>
      </div>
    </div>
  );
}
