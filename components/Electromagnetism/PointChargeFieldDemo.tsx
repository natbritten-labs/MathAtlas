'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Charge {
  x: number;
  y: number;
  sign: number; // +1 or -1
}

type Preset = 'single' | 'dipole' | 'quadrupole';

const PRESET_CONFIGS: Record<Preset, Charge[]> = {
  single: [{ x: 0, y: 0, sign: 1 }],
  dipole: [
    { x: -0.8, y: 0, sign: 1 },
    { x: 0.8, y: 0, sign: -1 },
  ],
  quadrupole: [
    { x: -0.8, y: -0.8, sign: 1 },
    { x: 0.8, y: -0.8, sign: -1 },
    { x: -0.8, y: 0.8, sign: -1 },
    { x: 0.8, y: 0.8, sign: 1 },
  ],
};

const W = 700;
const H = 500;
const RANGE = 3;
const LINES_PER_CHARGE = 12;
const STEP = 0.04;
const MAX_STEPS = 600;

export function PointChargeFieldDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [charges, setCharges] = useState<Charge[]>(PRESET_CONFIGS.single);
  const [placingSign, setPlacingSign] = useState<number>(1);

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
      if (r2 < 0.001) return [0, 0];
      const r = Math.sqrt(r2);
      const emag = c.sign / r2;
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

    // Draw field lines from positive charges
    const positives = charges.filter((c) => c.sign > 0);
    const negatives = charges.filter((c) => c.sign < 0);
    const sources = positives.length > 0 ? positives : [];
    const sinks = negatives.length > 0 && positives.length === 0 ? negatives : [];
    const lineStarts = sources.length > 0 ? sources : sinks;
    const direction = sources.length > 0 ? 1 : -1;

    for (const src of lineStarts) {
      for (let i = 0; i < LINES_PER_CHARGE; i++) {
        const angle = (i / LINES_PER_CHARGE) * 2 * Math.PI;
        let lx = src.x + 0.08 * Math.cos(angle);
        let ly = src.y + 0.08 * Math.sin(angle);

        ctx.beginPath();
        const [sx, sy] = toCanvas(lx, ly);
        ctx.moveTo(sx, sy);
        ctx.strokeStyle = 'rgba(168, 130, 255, 0.6)';
        ctx.lineWidth = 1.2;

        for (let s = 0; s < MAX_STEPS; s++) {
          const [ex, ey] = eField(lx, ly, charges);
          const emag = Math.sqrt(ex * ex + ey * ey);
          if (emag < 0.001) break;
          lx += direction * STEP * (ex / emag);
          ly += direction * STEP * (ey / emag);
          if (Math.abs(lx) > RANGE || Math.abs(ly) > RANGE) break;

          let hitSink = false;
          for (const c of charges) {
            if (c.sign * direction < 0) {
              const d2 = (lx - c.x) ** 2 + (ly - c.y) ** 2;
              if (d2 < 0.015) { hitSink = true; break; }
            }
          }

          const [cx2, cy2] = toCanvas(lx, ly);
          ctx.lineTo(cx2, cy2);
          if (hitSink) break;
        }
        ctx.stroke();
      }
    }

    // Draw charges
    for (const c of charges) {
      const [cx, cy] = toCanvas(c.x, c.y);
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, 2 * Math.PI);
      ctx.fillStyle = c.sign > 0 ? '#a855f7' : '#c4b5fd';
      ctx.fill();
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.sign > 0 ? '+' : '\u2212', cx, cy);
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Point Charge Field Lines \u2014 E \u221D 1/r\u00B2 (Coulomb\'s Law)', W / 2, 10);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Click to place charges', W - 10, 10);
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
      setCharges((prev) => [...prev, { x, y, sign: placingSign }]);
    },
    [fromCanvas, placingSign],
  );

  const applyPreset = useCallback((p: Preset) => {
    setCharges(PRESET_CONFIGS[p]);
  }, []);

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
          {([['single', 'Single +'], ['dipole', 'Dipole'], ['quadrupole', 'Quadrupole']] as const).map(([key, label]) => (
            <ActionButton primary size="default" onClick={() => applyPreset(key)} key={key}>
              {label}
            </ActionButton>
          ))}
          <div className="flex-1" />
          <ActionButton onClick={() => setPlacingSign((s) => -s)} size="default">
            Placing: {placingSign > 0 ? '+' : '\u2212'}
          </ActionButton>
          <ActionButton onClick={() => setCharges([])} size="default">
            Clear
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Field lines emanate from positive charges and terminate at negative charges. Toggle the placing sign and click to add charges.
        </p>
      </div>
    </div>
  );
}
