'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Oracle Visualizer.
 * Shows how Grover's oracle marks the target state by flipping its amplitude.
 * Interactive target selection with before/after amplitude bars.
 */

export function OracleVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numQubits, setNumQubits] = useState(3); // 2-4 qubits
  const [target, setTarget] = useState(5); // target state index
  const [showOracle, setShowOracle] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 380;

  const N = 1 << numQubits;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.03;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const amp = 1 / Math.sqrt(N); // uniform superposition amplitude

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText("Grover's Oracle", 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(
      `N = ${N} states (${numQubits} qubits). Target: |${target.toString(2).padStart(numQubits, '0')}⟩ = index ${target}`,
      30, 45
    );

    // ---- Before: Uniform superposition ----
    const secY = 70;
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Before Oracle: Uniform Superposition', 30, secY);

    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText(`Each amplitude = 1/√${N} ≈ ${amp.toFixed(3)}`, 30, secY + 16);

    const barW = Math.min(50, (WIDTH - 80) / N - 4);
    const barMaxH = 80;
    const barY = secY + 30;

    for (let i = 0; i < N; i++) {
      const bx = 30 + i * (barW + 4);
      const isTarget = i === target;
      const h = barMaxH * amp;

      // Bar
      ctx.fillStyle = isTarget ? '#fbbf2444' : '#818cf822';
      ctx.fillRect(bx, barY + barMaxH - h, barW, h);
      ctx.strokeStyle = isTarget ? '#fbbf24' : '#818cf8';
      ctx.lineWidth = isTarget ? 2 : 1;
      ctx.strokeRect(bx, barY + barMaxH - h, barW, h);

      // Label
      ctx.fillStyle = isTarget ? '#fbbf24' : '#475569';
      ctx.font = `${N <= 8 ? '9' : '7'}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`|${i.toString(2).padStart(numQubits, '0')}⟩`, bx + barW / 2, barY + barMaxH + 12);

      if (isTarget) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('TARGET', bx + barW / 2, barY + barMaxH + 24);
      }
    }

    // Zero line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(25, barY + barMaxH);
    ctx.lineTo(WIDTH - 25, barY + barMaxH);
    ctx.stroke();

    // ---- Oracle arrow ----
    const arrowY = barY + barMaxH + 38;
    ctx.fillStyle = showOracle ? '#22d3ee' : '#334155';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';

    const arrowPulse = showOracle ? Math.sin(t * 4) * 0.3 + 0.7 : 0.4;
    ctx.globalAlpha = arrowPulse;
    ctx.fillText('↓  Oracle: flip amplitude of target  ↓', WIDTH / 2, arrowY);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    fillMathText(ctx, 'U_f|x⟩ = (−1)^{f(x)}|x⟩  where f(target)=1, f(others)=0', WIDTH / 2, arrowY + 16);

    // ---- After: Oracle applied ----
    const afterY = arrowY + 35;
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('After Oracle: Target Amplitude Flipped', 30, afterY);

    const afterBarY = afterY + 15;

    for (let i = 0; i < N; i++) {
      const bx = 30 + i * (barW + 4);
      const isTarget = i === target;

      if (showOracle && isTarget) {
        // Flipped amplitude (negative) - draw below zero line
        const h = barMaxH * amp;
        ctx.fillStyle = '#f8717144';
        ctx.fillRect(bx, afterBarY + barMaxH, barW, h);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, afterBarY + barMaxH, barW, h);

        // Minus sign
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('−', bx + barW / 2, afterBarY + barMaxH + h + 14);
      } else {
        const h = barMaxH * amp;
        const dimmed = showOracle ? 1 : 0.4;
        ctx.globalAlpha = dimmed;
        ctx.fillStyle = '#818cf822';
        ctx.fillRect(bx, afterBarY + barMaxH - h, barW, h);
        ctx.strokeStyle = '#818cf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, afterBarY + barMaxH - h, barW, h);
        ctx.globalAlpha = 1;
      }

      // Label
      ctx.fillStyle = isTarget && showOracle ? '#f87171' : '#475569';
      ctx.font = `${N <= 8 ? '9' : '7'}px monospace`;
      ctx.textAlign = 'center';
      if (N <= 16) {
        ctx.fillText(`|${i.toString(2).padStart(numQubits, '0')}⟩`, bx + barW / 2, afterBarY + barMaxH * 2 + 14);
      }
    }

    // Zero line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(25, afterBarY + barMaxH);
    ctx.lineTo(WIDTH - 25, afterBarY + barMaxH);
    ctx.stroke();
    ctx.setLineDash([]);

    // Axis label
    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('0', 22, afterBarY + barMaxH + 3);
    ctx.fillText('+', 22, afterBarY + barMaxH - 30);
    ctx.fillText('−', 22, afterBarY + barMaxH + 30);

    // Note
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'The oracle only flips the sign — probabilities are unchanged! But this phase difference enables interference.',
      WIDTH / 2, HEIGHT - 10
    );
  }, [numQubits, target, showOracle, N]);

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
          {[2, 3, 4].map((n) => (
            <ToggleButton
              pressed={numQubits === n}
              onPressedChange={() => {
                setNumQubits(n);
                setTarget(Math.min(target, (1 << n) - 1));
                setShowOracle(false);
              }}
              key={n}
              className="font-mono"
            >
              {n} ({1 << n} states)
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-4">Target:</span>
          <select
            value={target}
            onChange={(e) => { setTarget(Number(e.target.value)); setShowOracle(false); }}
            className="px-2 py-1 rounded text-xs font-mono bg-secondary text-foreground/80 border border-border"
          >
            {Array.from({ length: N }, (_, i) => (
              <option key={i} value={i}>
                |{i.toString(2).padStart(numQubits, '0')}⟩ (index {i})
              </option>
            ))}
          </select>

          <ToggleButton
            pressed={showOracle}
            onPressedChange={() => setShowOracle(!showOracle)}
            size="default"
            className="font-mono font-bold ml-auto"
          >
            {showOracle ? 'Oracle Applied ✓' : 'Apply Oracle'}
          </ToggleButton>
        </div>
      </div>
    </div>
  );
}
