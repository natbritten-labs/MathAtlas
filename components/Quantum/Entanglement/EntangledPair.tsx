'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Two entangled qubits visualization.
 * Measure one qubit and instantly see the other collapse.
 * Demonstrates perfect correlations of the |Φ+⟩ Bell state.
 */
export function EntangledPair() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [measuredA, setMeasuredA] = useState<0 | 1 | null>(null);
  const [measuredB, setMeasuredB] = useState<0 | 1 | null>(null);
  const [history, setHistory] = useState<{ a: 0 | 1; b: 0 | 1 }[]>([]);
  const [bellState, setBellState] = useState<'Φ+' | 'Φ-' | 'Ψ+' | 'Ψ-'>('Φ+');

  const WIDTH = 700;
  const HEIGHT = 380;

  const measureA = useCallback(() => {
    const resultA: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    let resultB: 0 | 1;

    // Bell state correlations in the Z basis: the relative phase (±) is
    // invisible here — Φ states always agree, Ψ states always disagree
    if (bellState === 'Φ+' || bellState === 'Φ-') {
      resultB = resultA;
    } else {
      resultB = resultA === 0 ? 1 : 0;
    }

    setMeasuredA(resultA);
    setMeasuredB(resultB);
    setHistory((prev) => [...prev, { a: resultA, b: resultB }]);
  }, [bellState]);

  const measureB = useCallback(() => {
    const resultB: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    let resultA: 0 | 1;

    if (bellState === 'Φ+' || bellState === 'Φ-') {
      resultA = resultB;
    } else {
      resultA = resultB === 0 ? 1 : 0;
    }

    setMeasuredA(resultA);
    setMeasuredB(resultB);
    setHistory((prev) => [...prev, { a: resultA, b: resultB }]);
  }, [bellState]);

  const reset = useCallback(() => {
    setMeasuredA(null);
    setMeasuredB(null);
  }, []);

  const clearAll = useCallback(() => {
    setMeasuredA(null);
    setMeasuredB(null);
    setHistory([]);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const halfW = WIDTH / 2;
    const qubitY = 130;
    const qubitR = 55;
    const qubitAx = 150;
    const qubitBx = WIDTH - 150;

    // ---- Entanglement link ----
    if (measuredA === null) {
      // Wavy entanglement connection
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = qubitAx + qubitR + 10; x < qubitBx - qubitR - 10; x += 2) {
        const progress = (x - qubitAx - qubitR) / (qubitBx - qubitAx - 2 * qubitR);
        const wave = Math.sin(progress * 6 + t * 3) * 12 * Math.sin(progress * Math.PI);
        if (x === qubitAx + qubitR + 10) ctx.moveTo(x, qubitY + wave);
        else ctx.lineTo(x, qubitY + wave);
      }
      ctx.stroke();

      ctx.fillStyle = '#4ade80';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ENTANGLED', halfW, qubitY - 20);
    } else {
      // Broken link
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(qubitAx + qubitR + 10, qubitY);
      ctx.lineTo(qubitBx - qubitR - 10, qubitY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('COLLAPSED', halfW, qubitY - 20);
    }

    // ---- Qubit A ----
    const drawQubit = (cx: number, label: string, measured: 0 | 1 | null, isA: boolean) => {
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Qubit ${label}`, cx, qubitY - qubitR - 15);

      if (measured === null) {
        // Superposition cloud
        const shimmer = Math.sin(t * 2 + (isA ? 0 : Math.PI)) * 0.3 + 0.5;

        // |0⟩ ghost
        ctx.fillStyle = `rgba(129, 140, 248, ${shimmer * 0.4})`;
        ctx.beginPath();
        ctx.arc(cx - 12, qubitY - 8, qubitR * 0.7, 0, Math.PI * 2);
        ctx.fill();

        // |1⟩ ghost
        ctx.fillStyle = `rgba(34, 211, 238, ${(1 - shimmer) * 0.4})`;
        ctx.beginPath();
        ctx.arc(cx + 12, qubitY + 8, qubitR * 0.7, 0, Math.PI * 2);
        ctx.fill();

        // Outer ring
        ctx.strokeStyle = `rgba(74, 222, 128, ${0.3 + shimmer * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, qubitY, qubitR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '16px monospace';
        ctx.fillText('?', cx, qubitY + 6);
      } else {
        // Collapsed state
        const color = measured === 0 ? '#818cf8' : '#22d3ee';
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, qubitY, qubitR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(`|${measured}⟩`, cx, qubitY + 10);
      }

      // Location labels
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(isA ? 'Alice (here)' : 'Bob (far away)', cx, qubitY + qubitR + 20);
    };

    drawQubit(qubitAx, 'A', measuredA, true);
    drawQubit(qubitBx, 'B', measuredB, false);

    // ---- Bell state display ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';

    const stateText: Record<string, string> = {
      'Φ+': '|Φ⁺⟩ = (|00⟩ + |11⟩) / √2',
      'Φ-': '|Φ⁻⟩ = (|00⟩ − |11⟩) / √2',
      'Ψ+': '|Ψ⁺⟩ = (|01⟩ + |10⟩) / √2',
      'Ψ-': '|Ψ⁻⟩ = (|01⟩ − |10⟩) / √2',
    };

    ctx.fillText(stateText[bellState], halfW, 30);

    const corrText: Record<string, string> = {
      'Φ+': 'Same outcomes: both 0 or both 1',
      'Φ-': 'Same outcomes: both 0 or both 1',
      'Ψ+': 'Opposite outcomes: one 0, one 1',
      'Ψ-': 'Opposite outcomes: one 0, one 1',
    };

    ctx.fillStyle = '#4ade80';
    ctx.font = '10px monospace';
    ctx.fillText(corrText[bellState], halfW, 48);

    // ---- Measurement history ----
    const histY = 230;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`History (${history.length} trials):`, 30, histY);

    // Show last N results as paired dots
    const maxShow = 25;
    const showHist = history.slice(-maxShow);
    for (let i = 0; i < showHist.length; i++) {
      const hx = 30 + i * 25;
      const hy = histY + 15;

      // Qubit A result
      ctx.fillStyle = showHist[i].a === 0 ? '#818cf8' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(hx + 6, hy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${showHist[i].a}`, hx + 6, hy + 3);

      // Qubit B result
      ctx.fillStyle = showHist[i].b === 0 ? '#818cf8' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(hx + 6, hy + 18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(`${showHist[i].b}`, hx + 6, hy + 21);

      // Correlation indicator
      const correlated = (bellState === 'Φ+' || bellState === 'Φ-')
        ? showHist[i].a === showHist[i].b
        : showHist[i].a !== showHist[i].b;
      ctx.fillStyle = correlated ? '#4ade80' : '#f87171';
      ctx.fillText(correlated ? '✓' : '✗', hx + 6, hy + 38);
    }

    if (showHist.length > 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('A:', 10, histY + 18);
      ctx.fillText('B:', 10, histY + 36);
    }

    // Statistics
    if (history.length > 0) {
      const same = history.filter((h) => h.a === h.b).length;
      const diff = history.length - same;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `Same: ${same} (${((same / history.length) * 100).toFixed(0)}%)  Opposite: ${diff} (${((diff / history.length) * 100).toFixed(0)}%)`,
        WIDTH - 30,
        histY
      );

      // Correlation percentage bar
      const barX = WIDTH - 250;
      const barW = 200;
      const barY = histY + 50;

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, barY, barW, 14);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(barX, barY, barW * (same / history.length), 14);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('correlation', barX, barY + 26);
    }

    // Distance label
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('← could be light-years apart →', halfW, HEIGHT - 15);
  }, [measuredA, measuredB, bellState, history]);

  // Animation loop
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
          <ActionButton onClick={measureA} size="default" disabled={measuredA !== null}>
            Measure A (Alice)
          </ActionButton>
          <ActionButton onClick={measureB} size="default" disabled={measuredB !== null}>
            Measure B (Bob)
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            New Pair
          </ActionButton>
          <ActionButton
            onClick={() => {
              for (let i = 0; i < 30; i++) {
                const a: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
                let b: 0 | 1;
                if (bellState === 'Φ+') b = a;
                else if (bellState === 'Φ-') b = a === 0 ? 1 : 0;
                else if (bellState === 'Ψ+') b = a === 0 ? 1 : 0;
                else b = a;
                setHistory((prev) => [...prev, { a, b }]);
              }
            }}
            size="default"
          >
            Rapid ×30
          </ActionButton>
          <ActionButton onClick={clearAll} size="default" className="ml-auto">
            Clear History
          </ActionButton>
        </div>

        {/* Bell state selector */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Bell State:</span>
          {(['Φ+', 'Φ-', 'Ψ+', 'Ψ-'] as const).map((bs) => (
            <ToggleButton
              pressed={bellState === bs}
              onPressedChange={() => { setBellState(bs); clearAll(); }}
              size="default"
              key={bs}
              className="font-mono"
            >
              |{bs}⟩
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
