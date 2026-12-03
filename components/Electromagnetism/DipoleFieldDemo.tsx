'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const W = 700;
const H = 500;
const RANGE = 4;
const LINES_PER_CHARGE = 14;
const STEP = 0.04;
const MAX_STEPS = 800;

export function DipoleFieldDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [separation, setSeparation] = useState(2);

  const toCanvas = useCallback((x: number, y: number): [number, number] => {
    return [((x + RANGE) / (2 * RANGE)) * W, ((RANGE - y) / (2 * RANGE)) * H];
  }, []);

  const eField = useCallback(
    (px: number, py: number): [number, number] => {
      let ex = 0;
      let ey = 0;
      const half = separation / 2;
      const charges = [
        { x: -half, y: 0, q: 1 },
        { x: half, y: 0, q: -1 },
      ];
      for (const c of charges) {
        const dx = px - c.x;
        const dy = py - c.y;
        const r2 = dx * dx + dy * dy;
        if (r2 < 0.001) return [0, 0];
        const r = Math.sqrt(r2);
        const emag = c.q / r2;
        ex += emag * (dx / r);
        ey += emag * (dy / r);
      }
      return [ex, ey];
    },
    [separation],
  );

  const eMagnitude = useCallback(
    (px: number, py: number): number => {
      const [ex, ey] = eField(px, py);
      return Math.sqrt(ex * ex + ey * ey);
    },
    [eField],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Heatmap background
    const cellSize = 6;
    for (let px = 0; px < W; px += cellSize) {
      for (let py = 0; py < H; py += cellSize) {
        const x = (px / W) * 2 * RANGE - RANGE;
        const y = RANGE - (py / H) * 2 * RANGE;
        const mag = eMagnitude(x, y);
        const norm = Math.min(mag / 4, 1);
        const r = Math.floor(norm * 120);
        const g = Math.floor(norm * 40);
        const b = Math.floor(30 + norm * 130);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(px, py, cellSize, cellSize);
      }
    }

    // Field lines from positive charge
    const half = separation / 2;
    const posCharge = { x: -half, y: 0 };
    const negCharge = { x: half, y: 0 };

    ctx.lineWidth = 1.3;
    for (let i = 0; i < LINES_PER_CHARGE; i++) {
      const angle = (i / LINES_PER_CHARGE) * 2 * Math.PI;
      let lx = posCharge.x + 0.1 * Math.cos(angle);
      let ly = posCharge.y + 0.1 * Math.sin(angle);

      ctx.beginPath();
      const [sx, sy] = toCanvas(lx, ly);
      ctx.moveTo(sx, sy);
      ctx.strokeStyle = 'rgba(200, 180, 255, 0.7)';

      for (let s = 0; s < MAX_STEPS; s++) {
        const [ex, ey] = eField(lx, ly);
        const emag = Math.sqrt(ex * ex + ey * ey);
        if (emag < 0.0005) break;
        lx += STEP * (ex / emag);
        ly += STEP * (ey / emag);
        if (Math.abs(lx) > RANGE || Math.abs(ly) > RANGE) break;
        const d2 = (lx - negCharge.x) ** 2 + (ly - negCharge.y) ** 2;
        const [cx2, cy2] = toCanvas(lx, ly);
        ctx.lineTo(cx2, cy2);
        if (d2 < 0.015) break;
      }
      ctx.stroke();
    }

    // Draw charges
    for (const c of [
      { ...posCharge, label: '+', color: '#a855f7' },
      { ...negCharge, label: '\u2212', color: '#c4b5fd' },
    ]) {
      const [cx, cy] = toCanvas(c.x, c.y);
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, 2 * Math.PI);
      ctx.fillStyle = c.color;
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.label, cx, cy);
    }

    // Info text
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Dipole Field Explorer', W / 2, 10);

    ctx.fillStyle = '#c4b5fd';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`p = q \u00B7 d = 1.0 \u00D7 ${separation.toFixed(1)} = ${separation.toFixed(1)}`, 14, H - 40);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.fillText('Far field: E \u221D 1/r\u00B3', 14, H - 22);
  }, [separation, toCanvas, eField, eMagnitude]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-foreground/80 whitespace-nowrap">
            Separation d:
          </label>
          <RangeInput
            min={0.5}
            max={4}
            step={0.1}
            value={separation}
            onChange={(e) => setSeparation(Number(e.target.value))}
            className="flex-1"
          />
          <span className="text-sm font-mono text-purple-400 w-10 text-right">
            {separation.toFixed(1)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Adjust the charge separation to see how the dipole field changes. The background heatmap shows field magnitude. At large distances the field falls off as 1/r&#179; rather than 1/r&#178;.
        </p>
      </div>
    </div>
  );
}
