'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Phase Estimation visualization.
 * Shows how QFT enables extracting eigenvalue phases from unitary operators.
 * This is the key subroutine in Shor's algorithm and many quantum algorithms.
 */

export function PhaseEstimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numBits, setNumBits] = useState(3); // precision bits
  const [truePhase, setTruePhase] = useState(0.375); // φ = 3/8

  const WIDTH = 700;
  const HEIGHT = 420;

  const N = 1 << numBits;

  // QPE output: probability of measuring each state
  const computeOutput = useCallback((): number[] => {
    const probs: number[] = [];
    for (let k = 0; k < N; k++) {
      // |1/N · Σ_j e^{2πi(φ - k/N)j}|²
      // = sin²(Nπ(φ - k/N)) / (N² sin²(π(φ - k/N)))
      const delta = truePhase - k / N;
      if (Math.abs(delta) < 1e-10 || Math.abs(delta - 1) < 1e-10 || Math.abs(delta + 1) < 1e-10) {
        probs.push(1);
      } else {
        const num = Math.sin(N * Math.PI * delta) ** 2;
        const den = N * N * Math.sin(Math.PI * delta) ** 2;
        probs.push(num / den);
      }
    }
    return probs;
  }, [N, truePhase]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const probs = computeOutput();
    const bestK = probs.indexOf(Math.max(...probs));
    const estimatedPhase = bestK / N;

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Quantum Phase Estimation', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(
      `True phase φ = ${truePhase.toFixed(4)} · ${numBits} precision bits · N = ${N}`,
      30, 45
    );

    // ---- Circuit schematic ----
    const circY = 65;
    const wireGap = 22;
    const startX = 50;
    const endX = WIDTH - 40;

    // Counting register (top)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    for (let i = 0; i < numBits; i++) {
      const wy = circY + i * wireGap;
      ctx.fillText('|0⟩', startX - 5, wy + 3);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, wy);
      ctx.lineTo(endX, wy);
      ctx.stroke();
    }

    // Target register (bottom)
    const targY = circY + numBits * wireGap + 10;
    ctx.fillText('|u⟩', startX - 5, targY + 3);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(startX, targY);
    ctx.lineTo(endX, targY);
    ctx.stroke();

    // Label
    ctx.fillStyle = '#475569';
    ctx.font = '8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('counting', endX + 5, circY + 3);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('eigenstate', endX + 5, targY + 3);

    // Hadamards
    const hX = startX + 30;
    for (let i = 0; i < numBits; i++) {
      const wy = circY + i * wireGap;
      ctx.fillStyle = '#fbbf2433';
      ctx.fillRect(hX - 10, wy - 9, 20, 18);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.strokeRect(hX - 10, wy - 9, 20, 18);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('H', hX, wy + 3);
    }

    // Controlled-U gates
    const cuStartX = hX + 40;
    const cuGap = Math.min(50, (endX - cuStartX - 120) / numBits);
    for (let i = 0; i < numBits; i++) {
      const cx = cuStartX + i * cuGap;
      const controlY = circY + i * wireGap;
      const power = 1 << (numBits - 1 - i);

      // Control dot
      ctx.fillStyle = '#a78bfa';
      ctx.beginPath();
      ctx.arc(cx, controlY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Vertical line
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, controlY);
      ctx.lineTo(cx, targY);
      ctx.stroke();

      // U^2^k box
      ctx.fillStyle = '#a78bfa22';
      ctx.fillRect(cx - 14, targY - 10, 28, 20);
      ctx.strokeStyle = '#a78bfa';
      ctx.strokeRect(cx - 14, targY - 10, 28, 20);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, `U^${power}`, cx, targY + 3);
    }

    // QFT† block
    const qftX = endX - 70;
    const qftTop = circY - 8;
    const qftBot = circY + (numBits - 1) * wireGap + 8;
    ctx.fillStyle = '#22d3ee22';
    ctx.fillRect(qftX, qftTop, 50, qftBot - qftTop);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(qftX, qftTop, 50, qftBot - qftTop);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('QFT†', qftX + 25, (qftTop + qftBot) / 2 + 4);

    // Measurement
    for (let i = 0; i < numBits; i++) {
      const mx = endX - 10;
      const my = circY + i * wireGap;
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mx, my + 1, 6, Math.PI, 2 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx, my + 1);
      ctx.lineTo(mx + 4, my - 5);
      ctx.stroke();
    }

    // ---- Output distribution ----
    const outY = targY + 30;
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Measurement Probability Distribution:', 30, outY);

    const barW = Math.min(60, (WIDTH - 80) / N - 4);
    const barMaxH = 80;
    const barStartY = outY + 15;

    for (let k = 0; k < N; k++) {
      const bx = 30 + k * (barW + 4);
      const prob = probs[k];
      const h = barMaxH * prob;
      const isBest = k === bestK;

      ctx.fillStyle = isBest ? '#4ade8044' : '#818cf822';
      ctx.fillRect(bx, barStartY + barMaxH - h, barW, h);
      ctx.strokeStyle = isBest ? '#4ade80' : '#818cf8';
      ctx.lineWidth = isBest ? 2 : 1;
      ctx.strokeRect(bx, barStartY + barMaxH - h, barW, h);

      // Probability
      if (prob > 0.02) {
        ctx.fillStyle = isBest ? '#4ade80' : '#94a3b8';
        ctx.font = '8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${(prob * 100).toFixed(0)}%`, bx + barW / 2, barStartY + barMaxH - h - 4);
      }

      // Label
      ctx.fillStyle = isBest ? '#4ade80' : '#475569';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${k}/${N}`, bx + barW / 2, barStartY + barMaxH + 12);

      if (isBest) {
        const pulse = Math.sin(t * 3) * 0.3 + 0.7;
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - 2, barStartY + barMaxH - h - 2, barW + 4, h + 4);
        ctx.globalAlpha = 1;
      }
    }

    // True phase marker
    const truePhaseX = 30 + truePhase * N * (barW + 4);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(truePhaseX, barStartY - 5);
    ctx.lineTo(truePhaseX, barStartY + barMaxH + 5);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`φ=${truePhase}`, truePhaseX, barStartY - 10);

    // ---- Result ----
    const resY = barStartY + barMaxH + 28;
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Estimated: ${bestK}/${N} = ${estimatedPhase.toFixed(4)}`, 30, resY);

    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`True: ${truePhase.toFixed(4)}`, 250, resY);

    const error = Math.abs(estimatedPhase - truePhase);
    ctx.fillStyle = error < 0.01 ? '#4ade80' : '#94a3b8';
    ctx.fillText(`Error: ${error.toFixed(4)}`, 420, resY);

    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `More precision bits → narrower peaks → better phase estimate. ${numBits} bits gives precision 1/${N}.`,
      WIDTH / 2, HEIGHT - 10
    );
  }, [numBits, truePhase, N, computeOutput]);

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
          <span className="text-sm text-muted-foreground">Precision bits:</span>
          {[2, 3, 4, 5].map((n) => (
            <ToggleButton
              pressed={numBits === n}
              onPressedChange={() => setNumBits(n)}
              key={n}
              className="font-mono"
            >
              {n} (1/{1 << n} precision)
            </ToggleButton>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">True phase φ:</span>
          {[0.25, 0.375, 0.3, 0.125, 0.5, 0.7].map((p) => (
            <ToggleButton
              pressed={Math.abs(truePhase - p) < 0.001}
              onPressedChange={() => setTruePhase(p)}
              tone="amber"
              key={p}
              className="font-mono"
            >
              {p}
            </ToggleButton>
          ))}
          <RangeInput
            min={0}
            max={0.99}
            step={0.01}
            value={truePhase}
            onChange={(e) => setTruePhase(Number(e.target.value))}
            className="w-32 ml-auto"
          />
          <span className="text-xs font-mono text-gray-500">{truePhase.toFixed(3)}</span>
        </div>
      </div>
    </div>
  );
}
