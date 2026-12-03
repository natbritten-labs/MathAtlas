'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { lengthContraction } from '@/lib/relativity/lorentz';
import { gamma } from '@/lib/relativity/constants';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 400;
const ROD_HEIGHT = 36;
const L0_PIXELS = 260; // rest length in pixels

export function LengthContractionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);
  const [beta, setBeta] = useState(0.6);
  const [playing, setPlaying] = useState(true);

  const draw = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const g = gamma(beta);
      const L0 = 1; // proper length in natural units
      const L = lengthContraction(L0, beta);
      const contractionPct = ((1 - L / L0) * 100);
      const contractedPixels = L0_PIXELS / g;

      // Background
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('Length Contraction', 20, 28);

      // --- Rest frame rod (stationary, top) ---
      const restY = 100;
      const restX = (WIDTH - L0_PIXELS) / 2;

      ctx.fillStyle = '#374151';
      ctx.font = '12px monospace';
      ctx.fillText('Rest Frame (S)', 20, restY - 20);

      // Rod
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(restX, restY, L0_PIXELS, ROD_HEIGHT, 4);
      ctx.fill();

      // Label on rod
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`L\u2080 = ${L0.toFixed(2)}`, restX + L0_PIXELS / 2, restY + ROD_HEIGHT / 2 + 5);
      ctx.textAlign = 'left';

      // Dimension arrows for rest rod
      const arrowY = restY + ROD_HEIGHT + 18;
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(restX, arrowY);
      ctx.lineTo(restX + L0_PIXELS, arrowY);
      ctx.stroke();
      // end caps
      for (const x of [restX, restX + L0_PIXELS]) {
        ctx.beginPath();
        ctx.moveTo(x, arrowY - 5);
        ctx.lineTo(x, arrowY + 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('L\u2080', restX + L0_PIXELS / 2, arrowY + 16);
      ctx.textAlign = 'left';

      // --- Moving frame rod (animating, bottom) ---
      const moveY = 230;
      const speed = beta * 150; // pixels per second
      const travelRange = WIDTH + L0_PIXELS + 40;
      const xOffset = ((t * speed) % travelRange) - L0_PIXELS - 20;

      ctx.fillStyle = '#374151';
      ctx.font = '12px monospace';
      ctx.fillText(`Moving Frame (S\u2032)  \u2014  v = ${beta.toFixed(2)}c`, 20, moveY - 20);

      // Ghost outline (L0 for comparison)
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.roundRect(xOffset, moveY, L0_PIXELS, ROD_HEIGHT, 4);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ghost label
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('L\u2080 (ghost)', xOffset + L0_PIXELS / 2, moveY - 5);
      ctx.textAlign = 'left';

      // Contracted rod
      const contractedX = xOffset;
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(contractedX, moveY, contractedPixels, ROD_HEIGHT, 4);
      ctx.fill();

      // Label on contracted rod
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      if (contractedPixels > 60) {
        ctx.fillText(`L = ${L.toFixed(3)}`, contractedX + contractedPixels / 2, moveY + ROD_HEIGHT / 2 + 5);
      }
      ctx.textAlign = 'left';

      // Dimension arrows for contracted rod
      const mArrowY = moveY + ROD_HEIGHT + 18;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(contractedX, mArrowY);
      ctx.lineTo(contractedX + contractedPixels, mArrowY);
      ctx.stroke();
      for (const x of [contractedX, contractedX + contractedPixels]) {
        ctx.beginPath();
        ctx.moveTo(x, mArrowY - 5);
        ctx.lineTo(x, mArrowY + 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#d97706';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('L', contractedX + contractedPixels / 2, mArrowY + 16);
      ctx.textAlign = 'left';

      // --- Stats overlay ---
      const statsX = WIDTH - 230;
      const statsY = 16;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(statsX, statsY, 214, 108, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = '12px monospace';
      const lines = [
        { label: 'L\u2080', value: L0.toFixed(4), color: '#f59e0b' },
        { label: 'L = L\u2080/\u03B3', value: L.toFixed(4), color: '#d97706' },
        { label: '\u03B3', value: g.toFixed(4), color: '#fbbf24' },
        { label: 'v/c (\u03B2)', value: beta.toFixed(4), color: '#fbbf24' },
        { label: 'Contraction', value: `${contractionPct.toFixed(1)}%`, color: '#ef4444' },
      ];
      lines.forEach((ln, i) => {
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(ln.label, statsX + 10, statsY + 22 + i * 18);
        ctx.fillStyle = ln.color;
        ctx.textAlign = 'right';
        ctx.fillText(ln.value, statsX + 204, statsY + 22 + i * 18);
        ctx.textAlign = 'left';
      });

      // --- Formula ---
      ctx.fillStyle = '#64748b';
      ctx.font = '12px monospace';
      ctx.fillText('L = L\u2080 / \u03B3 = L\u2080 \u00B7 \u221A(1 \u2212 v\u00B2/c\u00B2)', 20, HEIGHT - 16);
    },
    [beta],
  );

  useEffect(() => {
    if (!playing) {
      draw(timeRef.current);
      return;
    }

    let lastTs: number | null = null;

    const loop = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      timeRef.current += dt;
      draw(timeRef.current);
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, playing]);

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ imageRendering: 'auto' }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <span className="font-mono text-amber-400">v = {beta.toFixed(2)}c</span>
          <RangeInput
            min={0}
            max={0.99}
            step={0.01}
            value={beta}
            onChange={(e) => setBeta(parseFloat(e.target.value))}
            className="w-44"
          />
        </label>
        <ActionButton onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <ActionButton
          onClick={() => {
            setBeta(0.6);
            timeRef.current = 0;
          }}
        >
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
