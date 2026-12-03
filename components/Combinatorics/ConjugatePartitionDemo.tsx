'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

function getPartitions(n: number): number[][] {
  const result: number[][] = [];
  const buf: number[] = [];
  function gen(rem: number, max: number) {
    if (rem === 0) { result.push([...buf]); return; }
    for (let i = Math.min(rem, max); i >= 1; i--) { buf.push(i); gen(rem - i, i); buf.pop(); }
  }
  gen(n, n);
  return result;
}

function conjugate(parts: number[]): number[] {
  if (parts.length === 0) return [];
  const conj: number[] = [];
  for (let c = 0; c < parts[0]; c++) {
    let count = 0;
    for (const p of parts) { if (p > c) count++; }
    conj.push(count);
  }
  return conj;
}

function durfeeSize(parts: number[]): number {
  let k = 0;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] >= i + 1) k = i + 1;
    else break;
  }
  return k;
}

function arrEq(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

export function ConjugatePartitionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(6);
  const [pIdx, setPIdx] = useState(0);
  const [showConj, setShowConj] = useState(false);
  const W = 700;
  const H = 400;

  const partitions = useMemo(() => getPartitions(n), [n]);
  const parts = partitions[pIdx] || [n];
  const conj = useMemo(() => conjugate(parts), [parts]);
  const dk = useMemo(() => durfeeSize(parts), [parts]);
  const isSelfConj = useMemo(() => arrEq(parts, conj), [parts, conj]);
  const display = showConj ? conj : parts;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const maxCols = display[0] || 1;
    const maxRows = display.length;
    const cellSize = Math.min(36, (W - 200) / maxCols, (H - 100) / maxRows);
    const offsetX = (W - maxCols * cellSize) / 2;
    const offsetY = (H - maxRows * cellSize) / 2 + 10;

    // Draw grid
    for (let r = 0; r < display.length; r++) {
      for (let c = 0; c < display[r]; c++) {
        const x = offsetX + c * cellSize;
        const y = offsetY + r * cellSize;
        const inDurfee = r < dk && c < dk;
        ctx.fillStyle = inDurfee ? '#ea580c' : '#f97316';
        ctx.globalAlpha = inDurfee ? 0.9 : 0.6;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, cellSize - 2, cellSize - 2, 3);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Durfee square outline
    if (dk > 0) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(offsetX, offsetY, dk * cellSize, dk * cellSize);
      ctx.setLineDash([]);
    }

    // Labels
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const label = showConj ? 'Conjugate Partition' : 'Original Partition';
    ctx.fillText(label, W / 2, 24);

    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText(`(${display.join(', ')})`, W / 2, H - 50);

    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`Durfee square: ${dk}×${dk}`, W / 2, H - 30);

    if (isSelfConj) {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('Self-conjugate partition!', W / 2, H - 10);
    }
  }, [display, dk, showConj, isSelfConj]);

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
        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            n:
            <RangeInput
              min={4}
              max={12}
              value={n}
              onChange={e => { setN(Number(e.target.value)); setPIdx(0); setShowConj(false); }}
              className="w-28"
            />
            <span className="font-mono font-bold text-orange-500 w-5">{n}</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            Partition:
            <ActionButton
              onClick={() => { setPIdx(i => (i - 1 + partitions.length) % partitions.length); setShowConj(false); }}
            >&#9664;</ActionButton>
            <span className="font-mono text-orange-400 text-xs min-w-[60px] text-center">
              ({parts.join(',')})
            </span>
            <ActionButton
              onClick={() => { setPIdx(i => (i + 1) % partitions.length); setShowConj(false); }}
            >&#9654;</ActionButton>
            <span className="text-xs text-gray-500">({pIdx + 1}/{partitions.length})</span>
          </label>
          <ActionButton primary size="default" onClick={() => setShowConj(s => !s)}>
            {showConj ? 'Show Original' : 'Transpose'}
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          The <strong>conjugate</strong> of a partition is obtained by reflecting its Ferrers diagram across the diagonal.
          The <strong>Durfee square</strong> (dashed yellow) is the largest k x k square fitting in the top-left corner.
          ({parts.join(',')}) &rarr; ({conj.join(',')})
        </p>
      </div>
    </div>
  );
}
