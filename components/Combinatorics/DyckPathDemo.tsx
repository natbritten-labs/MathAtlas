'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

function catalanNumber(n: number): number {
  let c = 1;
  for (let i = 0; i < n; i++) c = (c * 2 * (2 * i + 1)) / (i + 2);
  return Math.round(c);
}

function generateDyckPaths(n: number): string[] {
  const results: string[] = [];
  const build = (path: string, rights: number, ups: number) => {
    if (rights === n && ups === n) {
      results.push(path);
      return;
    }
    if (rights < n) build(path + 'R', rights + 1, ups);
    if (ups < rights) build(path + 'U', rights, ups + 1);
  };
  build('', 0, 0);
  return results;
}

const PATH_COLORS = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ec4899', '#eab308', '#06b6d4', '#ef4444', '#84cc16', '#f472b6', '#22d3ee', '#fb923c', '#8b5cf6', '#14b8a6'];

export function DyckPathDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(3);
  const [currentPath, setCurrentPath] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const W = 700;
  const H = 450;

  const paths = useMemo(() => generateDyckPaths(n), [n]);
  const catalan = catalanNumber(n);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const pad = { top: 50, bottom: 60, left: 60, right: 60 };
    const gridW = W - pad.left - pad.right;
    const gridH = H - pad.top - pad.bottom;
    const cellW = gridW / n;
    const cellH = gridH / n;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(pad.left + i * cellW, pad.top);
      ctx.lineTo(pad.left + i * cellW, pad.top + gridH);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top + i * cellH);
      ctx.lineTo(pad.left + gridW, pad.top + i * cellH);
      ctx.stroke();
    }

    // Grid labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= n; i++) {
      ctx.fillText(String(i), pad.left + i * cellW, pad.top + gridH + 16);
      ctx.textAlign = 'right';
      ctx.fillText(String(i), pad.left - 8, pad.top + gridH - i * cellH + 4);
      ctx.textAlign = 'center';
    }

    // Diagonal y = x (boundary)
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top + gridH);
    ctx.lineTo(pad.left + gridW, pad.top);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw paths
    const drawPath = (pathStr: string, color: string, lineWidth: number, alpha: number) => {
      ctx.beginPath();
      let x = 0, y = 0;
      ctx.moveTo(pad.left + x * cellW, pad.top + gridH - y * cellH);
      for (const c of pathStr) {
        if (c === 'R') x++;
        else y++;
        ctx.lineTo(pad.left + x * cellW, pad.top + gridH - y * cellH);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.globalAlpha = alpha;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    if (showAll) {
      paths.forEach((p, i) => {
        drawPath(p, PATH_COLORS[i % PATH_COLORS.length], 2, 0.5);
      });
    } else if (paths[currentPath]) {
      drawPath(paths[currentPath], '#f97316', 3, 1);
      // Draw dots at each step
      let x = 0, y = 0;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(pad.left, pad.top + gridH, 4, 0, Math.PI * 2);
      ctx.fill();
      for (const c of paths[currentPath]) {
        if (c === 'R') x++;
        else y++;
        ctx.beginPath();
        ctx.arc(pad.left + x * cellW, pad.top + gridH - y * cellH, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Start/end labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('(0,0)', pad.left, pad.top + gridH + 30);
    ctx.fillText(`(${n},${n})`, pad.left + gridW, pad.top - 8);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Dyck Paths for n = ${n}`, W / 2, 20);

    // Info
    ctx.fillStyle = '#f97316';
    ctx.font = '13px monospace';
    ctx.fillText(`C${n} = ${catalan} paths`, W / 2, H - 35);

    if (!showAll && paths[currentPath]) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText(`Path ${currentPath + 1}/${paths.length}: ${paths[currentPath]}`, W / 2, H - 14);
    }

    // Diagonal label
    ctx.fillStyle = '#ef4444';
    ctx.font = '10px sans-serif';
    ctx.save();
    ctx.translate(pad.left + gridW / 2 + 20, pad.top + gridH / 2 - 20);
    ctx.rotate(-Math.atan(gridH / gridW));
    ctx.fillText('y = x boundary', 0, -8);
    ctx.restore();
  }, [n, currentPath, showAll, paths, catalan]);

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
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Grid size n = {n}
            </label>
            <RangeInput min={2} max={6} value={n} onChange={e => { setN(Number(e.target.value)); setCurrentPath(0); setShowAll(false); }} className="w-full" />
          </div>
          <div className="flex gap-2">
            <ActionButton
              onClick={() => setCurrentPath(p => Math.max(0, p - 1))}
              size="default"
              disabled={showAll || currentPath === 0}
            >
              Prev
            </ActionButton>
            <ActionButton
              onClick={() => setCurrentPath(p => Math.min(paths.length - 1, p + 1))}
              size="default"
              disabled={showAll || currentPath >= paths.length - 1}
            >
              Next
            </ActionButton>
            <ToggleButton
              pressed={showAll}
              onPressedChange={() => setShowAll(s => !s)}
              size="default"
            >
              {showAll ? 'Show One' : 'Show All'}
            </ToggleButton>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Dyck paths use R (right) and U (up) steps from (0,0) to (n,n) without crossing above the diagonal. The count equals the Catalan number C(n).
        </p>
      </div>
    </div>
  );
}
