'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const COSET_COLORS = [
  '#10b981', '#8b5cf6', '#f59e0b', '#ec4899',
  '#06b6d4', '#ef4444', '#3b82f6', '#f97316',
];

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

export function CosetBuilderDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(4);
  const [collapsed, setCollapsed] = useState(false);
  const [animProgress, setAnimProgress] = useState(1);
  const animRef = useRef<number>(0);

  const W = 700;
  const H = 480;

  const handleCollapse = useCallback(() => {
    const target = !collapsed;
    setCollapsed(target);
    const start = performance.now();
    const duration = 600;
    const animate = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = t * (2 - t);
      setAnimProgress(target ? eased : 1 - eased);
      if (t < 1) animRef.current = requestAnimationFrame(animate);
    };
    cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(animate);
  }, [collapsed]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.font = 'bold 14px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#d1fae5' : '#065f46';
    ctx.textAlign = 'center';
    ctx.fillText(`Z/(${n}) = Z/${n}Z`, W / 2, 24);

    // Number line / circle
    const minVal = -4;
    const maxVal = 16;
    const cx = W / 2;
    const lineY = 70;
    const spacing = (W - 80) / (maxVal - minVal);
    const circleR = 60;
    const circleCx = cx;
    const circleCy = 110;

    for (let i = minVal; i <= maxVal; i++) {
      const r = mod(i, n);
      const color = COSET_COLORS[r];
      const lineX = 40 + (i - minVal) * spacing;
      const angle = (2 * Math.PI * r) / n - Math.PI / 2;
      const targetX = circleCx + circleR * Math.cos(angle);
      const targetY = circleCy + circleR * Math.sin(angle);
      const x = lineX + (targetX - lineX) * animProgress;
      const y = lineY + (targetY - lineY) * animProgress;
      const dotR = 8 - animProgress * 3;

      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.font = `${10 - animProgress * 2}px ui-monospace, monospace`;
      ctx.fillStyle = isDark ? '#e5e7eb' : '#374151';
      ctx.textAlign = 'center';
      ctx.fillText(String(i), x, y - dotR - 3);
    }

    // Draw circle outline when collapsed
    if (animProgress > 0.3) {
      ctx.globalAlpha = Math.min(1, (animProgress - 0.3) / 0.4);
      ctx.beginPath();
      ctx.arc(circleCx, circleCy, circleR + 14, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#374151' : '#d1d5db';
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let r = 0; r < n; r++) {
        const angle = (2 * Math.PI * r) / n - Math.PI / 2;
        const lx = circleCx + (circleR + 20) * Math.cos(angle);
        const ly = circleCy + (circleR + 20) * Math.sin(angle);
        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.fillStyle = COSET_COLORS[r];
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`[${r}]`, lx, ly);
      }
      ctx.globalAlpha = 1;
    }

    // Number line when not fully collapsed
    if (animProgress < 0.7) {
      ctx.globalAlpha = 1 - animProgress / 0.7;
      ctx.beginPath();
      ctx.moveTo(30, lineY);
      ctx.lineTo(W - 30, lineY);
      ctx.strokeStyle = isDark ? '#4b5563' : '#9ca3af';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Addition table
    const tableTop = 195;
    const cellSize = Math.min(36, (W / 2 - 80) / (n + 1));
    const tableLeft = 30;

    ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#a7f3d0' : '#047857';
    ctx.textAlign = 'left';
    ctx.fillText('Addition in Z/' + n + 'Z', tableLeft, tableTop - 8);

    for (let i = -1; i < n; i++) {
      for (let j = -1; j < n; j++) {
        const x = tableLeft + (j + 1) * cellSize;
        const y = tableTop + (i + 1) * cellSize;
        if (i === -1 && j === -1) {
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
          ctx.textAlign = 'center';
          ctx.fillText('+', x + cellSize / 2, y + cellSize / 2 + 4);
        } else if (i === -1) {
          ctx.fillStyle = COSET_COLORS[j];
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.fillText(String(j), x + cellSize / 2, y + cellSize / 2 + 4);
        } else if (j === -1) {
          ctx.fillStyle = COSET_COLORS[i];
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.fillText(String(i), x + cellSize / 2, y + cellSize / 2 + 4);
        } else {
          const val = mod(i + j, n);
          ctx.fillStyle = COSET_COLORS[val] + '30';
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.font = '10px ui-monospace, monospace';
          ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
          ctx.textAlign = 'center';
          ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2 + 4);
        }
      }
    }

    // Multiplication table
    const mulLeft = W / 2 + 20;
    ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = isDark ? '#a7f3d0' : '#047857';
    ctx.textAlign = 'left';
    ctx.fillText('Multiplication in Z/' + n + 'Z', mulLeft, tableTop - 8);

    for (let i = -1; i < n; i++) {
      for (let j = -1; j < n; j++) {
        const x = mulLeft + (j + 1) * cellSize;
        const y = tableTop + (i + 1) * cellSize;
        if (i === -1 && j === -1) {
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
          ctx.textAlign = 'center';
          ctx.fillText('\u00D7', x + cellSize / 2, y + cellSize / 2 + 4);
        } else if (i === -1) {
          ctx.fillStyle = COSET_COLORS[j];
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.fillText(String(j), x + cellSize / 2, y + cellSize / 2 + 4);
        } else if (j === -1) {
          ctx.fillStyle = COSET_COLORS[i];
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.font = 'bold 10px ui-monospace, monospace';
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.fillText(String(i), x + cellSize / 2, y + cellSize / 2 + 4);
        } else {
          const val = mod(i * j, n);
          ctx.fillStyle = COSET_COLORS[val] + '30';
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
          ctx.font = '10px ui-monospace, monospace';
          ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
          ctx.textAlign = 'center';
          ctx.fillText(String(val), x + cellSize / 2, y + cellSize / 2 + 4);
        }
      }
    }
  }, [n, animProgress, W, H]);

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

  useEffect(() => {
    setCollapsed(false);
    setAnimProgress(0);
  }, [n]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-foreground/80">
            n = {n}
          </label>
          <RangeInput
            min={2}
            max={8}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="flex-1"
          />
          <ActionButton onClick={handleCollapse}>
            {collapsed ? 'Expand' : 'Collapse'}
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Integers are colored by residue class mod {n}. Click Collapse to fold the number line into a circle of {n} elements.
        </p>
      </div>
    </div>
  );
}
