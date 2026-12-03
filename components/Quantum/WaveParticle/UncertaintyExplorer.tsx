'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Interactive Heisenberg Uncertainty Principle demonstration.
 * Two linked Gaussian distributions — position and momentum.
 * As Δx shrinks, Δp must grow (and vice versa), always satisfying Δx·Δp ≥ ℏ/2.
 */
export function UncertaintyExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sigmaX, setSigmaX] = useState(0.15); // Position uncertainty

  const WIDTH = 700;
  const HEIGHT = 300;

  const HBAR = 0.5; // ℏ/2 in our units — the fundamental limit
  const sigmaP = HBAR / (2 * sigmaX); // Momentum uncertainty from HUP

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const halfW = WIDTH / 2;
    const plotH = HEIGHT - 60;
    const baseY = HEIGHT - 40;

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(halfW, 10);
    ctx.lineTo(halfW, HEIGHT - 10);
    ctx.stroke();

    // ---- POSITION DISTRIBUTION (left) ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Position (Δx)', halfW / 2, 20);

    // Draw Gaussian
    const posPoints = 200;
    ctx.beginPath();
    ctx.moveTo(20, baseY);
    for (let i = 0; i <= posPoints; i++) {
      const xNorm = (i / posPoints) * 2 - 1; // [-1, 1]
      const gauss = Math.exp(-(xNorm * xNorm) / (2 * sigmaX * sigmaX));
      const px = 20 + (i / posPoints) * (halfW - 40);
      const py = baseY - gauss * (plotH - 20);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(halfW - 20, baseY);
    ctx.closePath();

    ctx.fillStyle = 'rgba(129, 140, 248, 0.2)';
    ctx.fill();
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Δx bracket
    const dxLeft = halfW / 2 - sigmaX * (halfW - 40) / 2;
    const dxRight = halfW / 2 + sigmaX * (halfW - 40) / 2;
    const bracketY = baseY + 15;

    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dxLeft, bracketY - 4);
    ctx.lineTo(dxLeft, bracketY);
    ctx.lineTo(dxRight, bracketY);
    ctx.lineTo(dxRight, bracketY - 4);
    ctx.stroke();

    ctx.fillStyle = '#818cf8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Δx = ${sigmaX.toFixed(3)}`, halfW / 2, bracketY + 14);

    // ---- MOMENTUM DISTRIBUTION (right) ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Momentum (Δp)', halfW + halfW / 2, 20);

    // Draw Gaussian
    ctx.beginPath();
    ctx.moveTo(halfW + 20, baseY);
    const sigPClamp = Math.min(sigmaP, 2); // Clamp for display
    for (let i = 0; i <= posPoints; i++) {
      const xNorm = (i / posPoints) * 2 - 1;
      const gauss = Math.exp(-(xNorm * xNorm) / (2 * sigPClamp * sigPClamp));
      const px = halfW + 20 + (i / posPoints) * (halfW - 40);
      const py = baseY - gauss * (plotH - 20);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(WIDTH - 20, baseY);
    ctx.closePath();

    ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Δp bracket
    const dpLeft = halfW + halfW / 2 - sigPClamp * (halfW - 40) / 2;
    const dpRight = halfW + halfW / 2 + sigPClamp * (halfW - 40) / 2;

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.max(halfW + 10, dpLeft), bracketY - 4);
    ctx.lineTo(Math.max(halfW + 10, dpLeft), bracketY);
    ctx.lineTo(Math.min(WIDTH - 10, dpRight), bracketY);
    ctx.lineTo(Math.min(WIDTH - 10, dpRight), bracketY - 4);
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Δp = ${sigmaP.toFixed(3)}`, halfW + halfW / 2, bracketY + 14);

    // Central inequality display
    const product = sigmaX * sigmaP;
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = product >= HBAR / 2 - 0.001 ? '#4ade80' : '#f87171';
    ctx.fillText(`Δx · Δp = ${product.toFixed(4)} ≥ ℏ/2 = ${(HBAR / 2).toFixed(4)}`, WIDTH / 2, baseY - plotH + 15);
  }, [sigmaX, sigmaP]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Position Uncertainty (Δx): {sigmaX.toFixed(3)}
          </label>
          <RangeInput
            min={0.03}
            max={0.5}
            step={0.005}
            value={sigmaX}
            onChange={(e) => setSigmaX(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>Very precise position</span>
            <span>Very uncertain position</span>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Drag the slider to localize the particle&apos;s position. The more precisely you
          know <strong>where</strong> a particle is (narrow Δx), the less you can know about
          its <strong>momentum</strong> (wide Δp) — and vice versa. This isn&apos;t a limitation
          of measurement; it&apos;s a fundamental feature of nature.
        </p>
      </div>
    </div>
  );
}
