'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Amplitude Amplification step-by-step.
 * Shows how Grover iterations progressively amplify the target amplitude.
 * Geometric visualization: rotation in the |w⟩, |s'⟩ plane.
 */

export function AmplitudeAmplification() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numQubits, setNumQubits] = useState(3);
  const [iteration, setIteration] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 420;

  const N = 1 << numQubits;
  const optimalIters = Math.round(Math.PI / 4 * Math.sqrt(N));


  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Current angle after k iterations
    const angle0 = Math.asin(1 / Math.sqrt(N)); // initial angle
    const currentAngle = (2 * iteration + 1) * angle0;
    const targetProb = Math.sin(currentAngle) ** 2;

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Amplitude Amplification', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(
      `N=${N} states · Iteration ${iteration}/${optimalIters} optimal · P(target) = ${(targetProb * 100).toFixed(1)}%`,
      30, 45
    );

    // ---- Amplitude bar chart ----
    const barY = 60;
    const barMaxH = 100;
    const barW = Math.min(40, (WIDTH / 2 - 60) / N - 2);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Amplitudes:', 30, barY);

    const zeroLine = barY + 15 + barMaxH;

    for (let i = 0; i < N; i++) {
      const bx = 30 + i * (barW + 2);
      const isTarget = i === 0; // target = |000...0⟩ for simplicity
      const amp = isTarget ? Math.sin(currentAngle) : Math.cos(currentAngle) / Math.sqrt(N - 1);
      const h = barMaxH * Math.abs(amp);
      const positive = amp >= 0;

      if (positive) {
        ctx.fillStyle = isTarget ? '#fbbf2455' : '#818cf822';
        ctx.fillRect(bx, zeroLine - h, barW, h);
        ctx.strokeStyle = isTarget ? '#fbbf24' : '#818cf8';
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.strokeRect(bx, zeroLine - h, barW, h);
      } else {
        ctx.fillStyle = isTarget ? '#f8717144' : '#818cf822';
        ctx.fillRect(bx, zeroLine, barW, h);
        ctx.strokeStyle = isTarget ? '#f87171' : '#818cf8';
        ctx.lineWidth = isTarget ? 2 : 1;
        ctx.strokeRect(bx, zeroLine, barW, h);
      }
    }

    // Zero line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(25, zeroLine);
    ctx.lineTo(30 + N * (barW + 2), zeroLine);
    ctx.stroke();

    // Legend
    ctx.fillStyle = '#fbbf24';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('■ target', 30, zeroLine + barMaxH + 18);
    ctx.fillStyle = '#818cf8';
    ctx.fillText('■ non-target', 90, zeroLine + barMaxH + 18);

    // ---- Geometric visualization ----
    const geoX = 420;
    const geoY = 55;
    const geoR = 130;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Geometric View:', geoX - geoR - 10, geoY);

    // Axes
    const cx = geoX + 40;
    const cy = geoY + geoR + 20;

    // |s'⟩ axis (horizontal)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + geoR + 20, cy);
    ctx.stroke();

    ctx.fillStyle = '#818cf8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText("|s'⟩", cx + geoR + 25, cy + 4);

    // |w⟩ axis (vertical)
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - geoR - 20);
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.fillText('|w⟩', cx - 4, cy - geoR - 25);

    // Quarter circle guide
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, geoR, -Math.PI / 2, 0);
    ctx.stroke();

    // Initial state vector |s⟩
    const initAngle = angle0;
    ctx.strokeStyle = '#47556988';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + geoR * Math.cos(initAngle), cy - geoR * Math.sin(initAngle));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    const isX = cx + (geoR + 10) * Math.cos(initAngle);
    const isY = cy - (geoR + 10) * Math.sin(initAngle);
    ctx.fillText('|s⟩ (initial)', isX, isY);

    // Current state vector
    const stateX = cx + geoR * Math.cos(currentAngle);
    const stateY = cy - geoR * Math.sin(currentAngle);

    // Arc showing rotation
    if (iteration > 0) {
      ctx.strokeStyle = '#22d3ee44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, geoR * 0.6, -currentAngle, -initAngle);
      ctx.stroke();

      // Angle label
      const midAngle = (initAngle + currentAngle) / 2;
      ctx.fillStyle = '#22d3ee';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${iteration}×θ`,
        cx + geoR * 0.45 * Math.cos(midAngle),
        cy - geoR * 0.45 * Math.sin(midAngle)
      );
    }

    // State vector arrow
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(stateX, stateY);
    ctx.stroke();

    // Arrowhead
    const arrowAngle = Math.atan2(cy - stateY, stateX - cx);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(stateX, stateY);
    ctx.lineTo(
      stateX - 10 * Math.cos(arrowAngle - 0.3),
      stateY + 10 * Math.sin(arrowAngle - 0.3)
    );
    ctx.lineTo(
      stateX - 10 * Math.cos(arrowAngle + 0.3),
      stateY + 10 * Math.sin(arrowAngle + 0.3)
    );
    ctx.fill();

    // State dot
    const pulse = Math.sin(t * 3) * 3 + 7;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(stateX, stateY, pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, `|ψ_${iteration}⟩`, stateX + 12, stateY - 5);

    // Optimal target (π/2 = vertical)
    ctx.fillStyle = '#4ade8066';
    ctx.beginPath();
    ctx.arc(cx, cy - geoR, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('100%', cx + 12, cy - geoR + 3);

    // ---- Probability meter ----
    const meterY = HEIGHT - 100;
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('P(finding target):', 30, meterY);

    const meterW = WIDTH - 60;
    const meterH = 28;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(30, meterY + 8, meterW, meterH);

    // Fill
    ctx.fillStyle = targetProb > 0.9 ? '#4ade80' : '#22d3ee';
    ctx.fillRect(30, meterY + 8, meterW * targetProb, meterH);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, meterY + 8, meterW, meterH);

    // Percentage
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${(targetProb * 100).toFixed(1)}%`, 30 + meterW / 2, meterY + 26);

    // Classical comparison
    const classicalProb = 1 / N;
    const classX = 30 + meterW * classicalProb;
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(classX, meterY + 6);
    ctx.lineTo(classX, meterY + 8 + meterH + 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f87171';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`random: ${(classicalProb * 100).toFixed(1)}%`, classX, meterY + 8 + meterH + 16);

    // ---- Explanation ----
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';

    if (iteration === 0) {
      ctx.fillText('Start: all states equally likely. Each Grover iteration rotates toward |w⟩.', WIDTH / 2, HEIGHT - 10);
    } else if (iteration >= optimalIters) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`Optimal! After ${optimalIters} iterations, P(target) ≈ ${(targetProb * 100).toFixed(1)}%. More iterations would overshoot!`, WIDTH / 2, HEIGHT - 10);
    } else {
      ctx.fillText(`After ${iteration} iteration${iteration > 1 ? 's' : ''}: amplitude amplified. ${optimalIters - iteration} more to optimal.`, WIDTH / 2, HEIGHT - 10);
    }
  }, [iteration, N, optimalIters]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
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

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">Qubits:</span>
          {[2, 3, 4, 5].map((n) => (
            <ToggleButton
              pressed={numQubits === n}
              onPressedChange={() => { setNumQubits(n); setIteration(0); }}
              key={n}
              className="font-mono"
            >
              {n} ({1 << n} states)
            </ToggleButton>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <ActionButton onClick={() => setIteration(0)} size="default" disabled={iteration === 0}>
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => setIteration((i) => Math.max(0, i - 1))}
            size="default"
            disabled={iteration === 0}
          >
            ← Back
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setIteration((i) => i + 1)}
            disabled={iteration >= optimalIters + 2}
          >
            Iterate →
          </ActionButton>
          <ActionButton onClick={() => setIteration(optimalIters)} size="default">
            Jump to Optimal
          </ActionButton>
          <span className="text-sm font-mono text-gray-500 ml-auto">
            {iteration} / {optimalIters} optimal
          </span>
        </div>
      </div>
    </div>
  );
}
