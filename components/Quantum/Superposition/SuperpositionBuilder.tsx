'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Interactive qubit state builder.
 * Drag sliders to set α and β in |ψ⟩ = α|0⟩ + β|1⟩.
 * Shows probability bars, the state equation, and a polar representation.
 */
export function SuperpositionBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Parameterize as |ψ⟩ = cos(θ/2)|0⟩ + e^(iφ) sin(θ/2)|1⟩
  const [theta, setTheta] = useState(Math.PI / 3); // polar angle
  const [phi, setPhi] = useState(0); // relative phase

  const WIDTH = 700;
  const HEIGHT = 320;

  const alpha = Math.cos(theta / 2);
  const betaReal = Math.sin(theta / 2) * Math.cos(phi);
  const betaImag = Math.sin(theta / 2) * Math.sin(phi);
  const betaMag = Math.sin(theta / 2);

  const prob0 = alpha * alpha;
  const prob1 = betaMag * betaMag;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- LEFT: State equation ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Qubit State:', 30, 30);

    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#e2e8f0';
    const alphaStr = alpha.toFixed(3);
    const betaRStr = betaReal.toFixed(3);
    const betaIStr = betaImag >= 0 ? `+${betaImag.toFixed(3)}` : betaImag.toFixed(3);

    ctx.fillText(`|ψ⟩ = ${alphaStr}|0⟩`, 30, 58);
    if (Math.abs(betaImag) < 0.001) {
      ctx.fillText(`    + ${betaRStr}|1⟩`, 30, 80);
    } else {
      ctx.fillText(`    + (${betaRStr}${betaIStr}i)|1⟩`, 30, 80);
    }

    // Normalization check
    ctx.fillStyle = '#4ade80';
    ctx.font = '11px monospace';
    ctx.fillText(`|α|² + |β|² = ${(prob0 + prob1).toFixed(4)}`, 30, 110);

    // ---- CENTER: Probability bars ----
    const barX = 280;
    const barW = 160;
    const barH = 40;

    // |0⟩ bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, 40, barW, barH);
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(barX, 40, barW * prob0, barH);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, 40, barW, barH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('|0⟩', barX - 30, 65);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#818cf8';
    ctx.fillText(`${(prob0 * 100).toFixed(1)}%`, barX + barW + 50, 65);

    // |1⟩ bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, 100, barW, barH);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(barX, 100, barW * prob1, barH);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(barX, 100, barW, barH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('|1⟩', barX - 30, 125);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`${(prob1 * 100).toFixed(1)}%`, barX + barW + 50, 125);

    // ---- RIGHT: Polar / amplitude circle ----
    const circX = 580;
    const circY = 160;
    const circR = 80;

    // Background circle
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(circX, circY, circR, 0, Math.PI * 2);
    ctx.stroke();

    // Axes
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(circX - circR - 10, circY);
    ctx.lineTo(circX + circR + 10, circY);
    ctx.moveTo(circX, circY - circR - 10);
    ctx.lineTo(circX, circY + circR + 10);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Re', circX + circR + 15, circY + 4);
    ctx.fillText('Im', circX, circY - circR - 12);

    // Draw α (real, on positive x-axis)
    const ax = circX + alpha * circR;
    const ay = circY;
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(ax, ay, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px monospace';
    ctx.fillText('α', ax, ay - 10);

    // Draw β (complex)
    const bx = circX + betaReal * circR;
    const by = circY - betaImag * circR; // Flip y for screen coords
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(bx, by, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText('β', bx + 10, by - 5);

    // Line from origin to β
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(circX, circY);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);

    // Phase arc
    if (Math.abs(phi) > 0.01) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(circX, circY, 25, 0, -phi, phi > 0);
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px monospace';
      ctx.fillText(`φ=${(phi / Math.PI).toFixed(2)}π`, circX + 30, circY - 28);
    }

    // Labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Amplitude Space', circX, circY + circR + 24);

    // ---- BOTTOM: Visual qubit state ----
    const vizY = 220;

    // |0⟩ circle
    ctx.beginPath();
    ctx.arc(180, vizY, 35, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(129, 140, 248, ${0.1 + prob0 * 0.6})`;
    ctx.fill();
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('|0⟩', 180, vizY + 6);

    // |1⟩ circle
    ctx.beginPath();
    ctx.arc(320, vizY, 35, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.1 + prob1 * 0.6})`;
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('|1⟩', 320, vizY + 6);

    // Superposition indicator
    if (prob0 > 0.01 && prob1 > 0.01) {
      ctx.fillStyle = '#4ade80';
      ctx.font = '11px monospace';
      ctx.fillText('SUPERPOSITION', 250, vizY + 55);
    } else if (prob0 > 0.99) {
      ctx.fillStyle = '#818cf8';
      ctx.font = '11px monospace';
      ctx.fillText('DEFINITE |0⟩', 250, vizY + 55);
    } else {
      ctx.fillStyle = '#22d3ee';
      ctx.font = '11px monospace';
      ctx.fillText('DEFINITE |1⟩', 250, vizY + 55);
    }

    // θ and φ parameter display
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`θ = ${(theta / Math.PI).toFixed(2)}π`, 30, HEIGHT - 15);
    ctx.fillText(`φ = ${(phi / Math.PI).toFixed(2)}π`, 150, HEIGHT - 15);
  }, [theta, phi, alpha, betaReal, betaImag, prob0, prob1]);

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
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              θ (mixing angle): {(theta / Math.PI).toFixed(2)}π
            </label>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={theta}
              onChange={(e) => setTheta(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Pure |0⟩</span>
              <span>Equal mix</span>
              <span>Pure |1⟩</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              φ (relative phase): {(phi / Math.PI).toFixed(2)}π
            </label>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={phi}
              onChange={(e) => setPhi(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>0</span>
              <span>π</span>
              <span>2π</span>
            </div>
          </div>
        </div>

        {/* Preset states */}
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-muted-foreground self-center">Presets:</span>
          <ActionButton onClick={() => { setTheta(0); setPhi(0); }}>
            |0⟩
          </ActionButton>
          <ActionButton onClick={() => { setTheta(Math.PI); setPhi(0); }}>
            |1⟩
          </ActionButton>
          <ActionButton onClick={() => { setTheta(Math.PI / 2); setPhi(0); }}>
            |+⟩
          </ActionButton>
          <ActionButton onClick={() => { setTheta(Math.PI / 2); setPhi(Math.PI); }}>
            |−⟩
          </ActionButton>
          <ActionButton onClick={() => { setTheta(Math.PI / 2); setPhi(Math.PI / 2); }}>
            |i⟩
          </ActionButton>
          <ActionButton onClick={() => { setTheta(Math.PI / 2); setPhi(3 * Math.PI / 2); }}>
            |−i⟩
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
