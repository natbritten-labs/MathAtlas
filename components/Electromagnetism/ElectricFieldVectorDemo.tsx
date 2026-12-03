'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

interface Charge {
  x: number;
  y: number;
  q: number;
}

type Preset = 'single' | 'dipole' | 'twoPositive';

const PRESET_CONFIGS: Record<Preset, { label: string; charges: Charge[] }> = {
  single: { label: 'Single +', charges: [{ x: 0, y: 0, q: 1 }] },
  dipole: {
    label: 'Dipole',
    charges: [
      { x: -1, y: 0, q: 1 },
      { x: 1, y: 0, q: -1 },
    ],
  },
  twoPositive: {
    label: 'Two Positives',
    charges: [
      { x: -1, y: 0, q: 1 },
      { x: 1, y: 0, q: 1 },
    ],
  },
};

const W = 700;
const H = 500;
const RANGE = 3;
const GRID_STEP = 0.3;

export function ElectricFieldVectorDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [charges, setCharges] = useState<Charge[]>(PRESET_CONFIGS.single.charges);
  const [activePreset, setActivePreset] = useState<Preset>('single');

  const toCanvas = useCallback((x: number, y: number): [number, number] => {
    return [((x + RANGE) / (2 * RANGE)) * W, ((RANGE - y) / (2 * RANGE)) * H];
  }, []);

  const fromCanvas = useCallback((cx: number, cy: number): [number, number] => {
    return [(cx / W) * 2 * RANGE - RANGE, RANGE - (cy / H) * 2 * RANGE];
  }, []);

  const eField = useCallback((px: number, py: number, chargeList: Charge[]): [number, number] => {
    let ex = 0;
    let ey = 0;
    for (const c of chargeList) {
      const dx = px - c.x;
      const dy = py - c.y;
      const r2 = dx * dx + dy * dy;
      if (r2 < 0.01) return [0, 0];
      const r = Math.sqrt(r2);
      const emag = c.q / r2;
      ex += emag * (dx / r);
      ey += emag * (dy / r);
    }
    return [ex, ey];
  }, []);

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

    // Draw grid of arrows
    const maxArrowLen = 18;
    for (let gx = -RANGE + GRID_STEP / 2; gx <= RANGE; gx += GRID_STEP) {
      for (let gy = -RANGE + GRID_STEP / 2; gy <= RANGE; gy += GRID_STEP) {
        const [ex, ey] = eField(gx, gy, charges);
        const emag = Math.sqrt(ex * ex + ey * ey);
        if (emag < 0.001) continue;

        const cappedMag = Math.min(emag, 8);
        const normLen = cappedMag / 8;
        const arrowLen = 4 + normLen * maxArrowLen;

        const angle = Math.atan2(-ey, ex); // canvas y is flipped
        const [cx, cy] = toCanvas(gx, gy);

        // Color by magnitude: dark purple -> bright purple/white
        const r = Math.floor(100 + normLen * 155);
        const g = Math.floor(50 + normLen * 140);
        const b = Math.floor(160 + normLen * 95);
        ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.lineWidth = 1 + normLen * 1.2;

        // Draw arrow shaft
        const tipX = cx + Math.cos(angle) * arrowLen;
        const tipY = cy + Math.sin(angle) * arrowLen;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Arrowhead
        const headLen = 4 + normLen * 3;
        const headAngle = 0.45;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX - headLen * Math.cos(angle - headAngle),
          tipY - headLen * Math.sin(angle - headAngle),
        );
        ctx.lineTo(
          tipX - headLen * Math.cos(angle + headAngle),
          tipY - headLen * Math.sin(angle + headAngle),
        );
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw charges
    for (const c of charges) {
      const [cx, cy] = toCanvas(c.x, c.y);
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, 2 * Math.PI);
      ctx.fillStyle = c.q > 0 ? '#a855f7' : '#c4b5fd';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.q > 0 ? '+' : '\u2212', cx, cy);
    }

    // Title and legend
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    fillMathText(ctx, 'Electric Field Vector Plot \u2014 E_total = \u03A3 E_i (superposition)', W / 2, 10);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Arrow brightness \u221D |E|', W - 10, 10);
  }, [charges, toCanvas, eField]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const [x, y] = fromCanvas(cx, cy);

      // If clicking near an existing charge, remove it
      const hitIdx = charges.findIndex((c) => (c.x - x) ** 2 + (c.y - y) ** 2 < 0.15);
      if (hitIdx >= 0) {
        setCharges((prev) => prev.filter((_, i) => i !== hitIdx));
      } else {
        setCharges((prev) => [...prev, { x, y, q: 1 }]);
      }
    },
    [fromCanvas, charges],
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full cursor-crosshair"
        onClick={handleClick}
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">Presets:</span>
          {(Object.entries(PRESET_CONFIGS) as [Preset, { label: string; charges: Charge[] }][]).map(
            ([key, cfg]) => (
              <ToggleButton
                pressed={activePreset === key}
                onPressedChange={() => {
                  setCharges(cfg.charges);
                  setActivePreset(key);
                }}
                size="default"
                key={key}
              >
                {cfg.label}
              </ToggleButton>
            ),
          )}
          <div className="flex-1" />
          <ActionButton onClick={() => setCharges([])} size="default">
            Clear
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Click to add a positive charge. Click an existing charge to remove it. Arrow length and brightness indicate field strength.
        </p>
      </div>
    </div>
  );
}
