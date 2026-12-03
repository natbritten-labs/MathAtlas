'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const BALL_COLORS = [
  '#f97316', '#3b82f6', '#10b981', '#a855f7',
  '#ef4444', '#06b6d4', '#f59e0b', '#ec4899',
  '#84cc16', '#f43f5e', '#14b8a6', '#8b5cf6',
  '#fb923c', '#22d3ee', '#fbbf24', '#e879f9',
  '#4ade80', '#f87171', '#2dd4bf', '#c084fc',
];

export function PigeonholeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [numBoxes, setNumBoxes] = useState(4);
  const [balls, setBalls] = useState<number[]>([]);
  const W = 700;
  const H = 380;

  const addBall = useCallback(() => {
    const box = Math.floor(Math.random() * numBoxes);
    setBalls(prev => [...prev, box]);
  }, [numBoxes]);

  const reset = useCallback(() => {
    setBalls([]);
  }, []);

  const handleBoxChange = useCallback((val: number) => {
    setNumBoxes(val);
    setBalls([]);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const boxW = Math.min(70, (W - 40) / numBoxes - 10);
    const boxH = 60;
    const totalW = numBoxes * (boxW + 10) - 10;
    const startX = (W - totalW) / 2;
    const boxY = H - 80;

    // Count balls per box
    const counts: number[] = Array(numBoxes).fill(0);
    balls.forEach(b => { if (b < numBoxes) counts[b]++; });
    const hasCollision = counts.some(c => c >= 2);

    // Draw boxes
    for (let i = 0; i < numBoxes; i++) {
      const x = startX + i * (boxW + 10);
      const isOver = counts[i] >= 2;
      ctx.strokeStyle = isOver ? '#f97316' : '#4b5563';
      ctx.lineWidth = isOver ? 3 : 2;
      ctx.strokeRect(x, boxY, boxW, boxH);
      if (isOver) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.12)';
        ctx.fillRect(x, boxY, boxW, boxH);
      }
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Box ${i + 1}`, x + boxW / 2, boxY + boxH + 16);
    }

    // Draw balls stacked in boxes
    const ballR = Math.min(12, (boxW - 8) / 2);
    for (let i = 0; i < numBoxes; i++) {
      const x = startX + i * (boxW + 10) + boxW / 2;
      let count = 0;
      balls.forEach((b, idx) => {
        if (b !== i) return;
        const y = boxY - 4 - count * (ballR * 2 + 3) - ballR;
        ctx.beginPath();
        ctx.arc(x, y, ballR, 0, Math.PI * 2);
        ctx.fillStyle = BALL_COLORS[idx % BALL_COLORS.length];
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
        count++;
      });
    }

    // Title and status
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Pigeonhole Principle', W / 2, 28);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '13px sans-serif';
    ctx.fillText(
      `${numBoxes} boxes, ${balls.length} ball${balls.length !== 1 ? 's' : ''}`,
      W / 2, 50
    );

    if (hasCollision) {
      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText('Collision detected! A box has 2+ balls.', W / 2, 74);
    } else if (balls.length > 0) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '13px sans-serif';
      ctx.fillText('No collisions yet. Keep adding balls!', W / 2, 74);
    }

    if (balls.length >= numBoxes + 1 || hasCollision) {
      ctx.fillStyle = '#f97316';
      ctx.font = '13px sans-serif';
      ctx.fillText(
        `With ${numBoxes} boxes and ${numBoxes + 1}+ items, at least one box must have 2+ items.`,
        W / 2, H - 10
      );
    }
  }, [numBoxes, balls]);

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
            Boxes:
            <RangeInput min={2} max={8} value={numBoxes} onChange={e => handleBoxChange(Number(e.target.value))} className="w-28" />
            <span className="font-mono font-bold text-orange-500 w-4">{numBoxes}</span>
          </label>
          <ActionButton primary size="default" onClick={addBall}>
            Add Ball
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          If you place more than <em>k</em> items into <em>k</em> boxes, at least one box must contain two or more items.
        </p>
      </div>
    </div>
  );
}
