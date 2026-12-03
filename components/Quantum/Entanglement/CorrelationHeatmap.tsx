'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Measurement correlation heatmap.
 * Alice and Bob each choose a measurement angle.
 * The heatmap shows the probability of getting same/different results
 * as a function of the angle difference. Quantum correlations are sinusoidal
 * (cos² law) — stronger than any classical model allows.
 */
export function CorrelationHeatmap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [aliceAngle, setAliceAngle] = useState(0);
  const [bobAngle, setBobAngle] = useState(Math.PI / 4);

  const WIDTH = 700;
  const HEIGHT = 360;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Left: Heatmap ----
    const hmX = 50;
    const hmY = 40;
    const hmW = 300;
    const hmH = 250;
    const steps = 60;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText("Correlation: P(same) for |Φ⁺⟩", hmX + hmW / 2, 25);

    // Draw heatmap
    const cellW = hmW / steps;
    const cellH = hmH / steps;

    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < steps; j++) {
        const aAngle = (i / steps) * Math.PI;
        const bAngle = (j / steps) * Math.PI;
        const diff = aAngle - bAngle;

        // P(same) = cos²(diff/2) for |Φ+⟩
        const pSame = Math.cos(diff / 2) ** 2;

        // Color: blue (0) → white (0.5) → red (1)
        let r, g, b;
        if (pSame < 0.5) {
          const t = pSame * 2;
          r = Math.floor(30 + t * 200);
          g = Math.floor(30 + t * 150);
          b = Math.floor(220 - t * 120);
        } else {
          const t = (pSame - 0.5) * 2;
          r = Math.floor(230 + t * 25);
          g = Math.floor(180 - t * 130);
          b = Math.floor(100 - t * 80);
        }

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(hmX + i * cellW, hmY + (steps - 1 - j) * cellH, cellW + 1, cellH + 1);
      }
    }

    // Current position crosshair
    const curI = (aliceAngle / Math.PI) * hmW;
    const curJ = hmH - (bobAngle / Math.PI) * hmH;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(hmX + curI, hmY);
    ctx.lineTo(hmX + curI, hmY + hmH);
    ctx.moveTo(hmX, hmY + curJ);
    ctx.lineTo(hmX + hmW, hmY + curJ);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshair dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(hmX + curI, hmY + curJ, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    fillMathText(ctx, "Alice's angle (θ_A)", hmX + hmW / 2, hmY + hmH + 18);
    ctx.fillText('0', hmX, hmY + hmH + 18);
    ctx.fillText('π', hmX + hmW, hmY + hmH + 18);

    ctx.save();
    ctx.translate(hmX - 15, hmY + hmH / 2);
    ctx.rotate(-Math.PI / 2);
    fillMathText(ctx, "Bob's angle (θ_B)", 0, 0);
    ctx.restore();

    ctx.fillText('0', hmX - 8, hmY + hmH + 5);
    ctx.fillText('π', hmX - 8, hmY + 5);

    // Color scale
    const scaleX = hmX;
    const scaleY = hmY + hmH + 30;
    for (let i = 0; i < 100; i++) {
      const pSame = i / 100;
      let r, g, b;
      if (pSame < 0.5) {
        const t = pSame * 2;
        r = Math.floor(30 + t * 200);
        g = Math.floor(30 + t * 150);
        b = Math.floor(220 - t * 120);
      } else {
        const t = (pSame - 0.5) * 2;
        r = Math.floor(230 + t * 25);
        g = Math.floor(180 - t * 130);
        b = Math.floor(100 - t * 80);
      }
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(scaleX + i * 3, scaleY, 3, 10);
    }
    ctx.fillStyle = '#64748b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('0% same', scaleX, scaleY + 20);
    ctx.textAlign = 'right';
    ctx.fillText('100% same', scaleX + 300, scaleY + 20);

    // ---- Right: Current measurement ----
    const infoX = 400;

    // Angle difference
    const angleDiff = aliceAngle - bobAngle;
    const pSame = Math.cos(angleDiff / 2) ** 2;
    const pDiff = 1 - pSame;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Current Settings:', infoX, 50);

    ctx.fillStyle = '#818cf8';
    ctx.font = '12px monospace';
    fillMathText(ctx, `Alice: θ_A = ${((aliceAngle / Math.PI) * 180).toFixed(0)}°`, infoX, 75);

    ctx.fillStyle = '#22d3ee';
    fillMathText(ctx, `Bob:   θ_B = ${((bobAngle / Math.PI) * 180).toFixed(0)}°`, infoX, 95);

    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`Δθ = ${((Math.abs(angleDiff) / Math.PI) * 180).toFixed(0)}°`, infoX, 120);

    // Probability bars
    const barX = infoX;
    const barW = 230;
    const barH = 30;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText('P(same outcome):', barX, 150);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, 155, barW, barH);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(barX, 155, barW * pSame, barH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${(pSame * 100).toFixed(1)}%`, barX + barW / 2, 175);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('P(different outcome):', barX, 205);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, 210, barW, barH);
    ctx.fillStyle = '#f87171';
    ctx.fillRect(barX, 210, barW * pDiff, barH);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${(pDiff * 100).toFixed(1)}%`, barX + barW / 2, 230);

    // Formula
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('P(same) = cos²(Δθ/2)', barX, 265);
    ctx.fillText('This is the quantum cos² law.', barX, 280);
    ctx.fillText('No classical model can reproduce', barX, 300);
    ctx.fillText('these correlations for ALL angles.', barX, 315);

    // Cos² curve
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText('cos²(Δθ/2):', barX, 340);

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const angle = (i / 200) * Math.PI;
      const p = Math.cos(angle / 2) ** 2;
      const px = barX + 85 + i * 0.7;
      const py = 345 - p * 20;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Mark current position on curve
    const curveX = barX + 85 + (Math.abs(angleDiff) / Math.PI) * 200 * 0.7;
    const curveY = 345 - pSame * 20;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(curveX, curveY, 3, 0, Math.PI * 2);
    ctx.fill();
  }, [aliceAngle, bobAngle]);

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-indigo-400 mb-1">
              Alice&apos;s angle: {((aliceAngle / Math.PI) * 180).toFixed(0)}°
            </label>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={aliceAngle}
              onChange={(e) => setAliceAngle(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-cyan-400 mb-1">
              Bob&apos;s angle: {((bobAngle / Math.PI) * 180).toFixed(0)}°
            </label>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={bobAngle}
              onChange={(e) => setBobAngle(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-gray-500 self-center">Presets:</span>
          <ActionButton onClick={() => { setAliceAngle(0); setBobAngle(0); }}>
            Same (100%)
          </ActionButton>
          <ActionButton onClick={() => { setAliceAngle(0); setBobAngle(Math.PI / 4); }}>
            45° (85%)
          </ActionButton>
          <ActionButton onClick={() => { setAliceAngle(0); setBobAngle(Math.PI / 2); }}>
            90° (50%)
          </ActionButton>
          <ActionButton onClick={() => { setAliceAngle(0); setBobAngle(Math.PI); }}>
            Opposite (0%)
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
