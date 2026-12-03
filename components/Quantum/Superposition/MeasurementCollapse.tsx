'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Interactive measurement collapse demo.
 * Shows a qubit in superposition — click "Measure" and watch it collapse
 * to |0⟩ or |1⟩ with animated transition. Tracks measurement history.
 */
export function MeasurementCollapse() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const collapseTimeRef = useRef(0);

  const [theta, setTheta] = useState(Math.PI / 3);
  const [measured, setMeasured] = useState<null | 0 | 1>(null);
  const [collapsing, setCollapsing] = useState(false);
  const [history, setHistory] = useState<(0 | 1)[]>([]);

  const WIDTH = 700;
  const HEIGHT = 300;

  const prob0 = Math.cos(theta / 2) ** 2;
  const prob1 = Math.sin(theta / 2) ** 2;

  const measure = useCallback(() => {
    const result: 0 | 1 = Math.random() < prob0 ? 0 : 1;
    setMeasured(result);
    setCollapsing(true);
    collapseTimeRef.current = 0;
    setHistory((prev) => [...prev, result]);
  }, [prob0]);

  const resetState = useCallback(() => {
    setMeasured(null);
    setCollapsing(false);
    collapseTimeRef.current = 0;
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    resetState();
  }, [resetState]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const centerX = 200;
    const centerY = 140;

    // Animation progress
    let collapseProgress = 0;
    if (collapsing) {
      collapseTimeRef.current += 0.04;
      collapseProgress = Math.min(1, collapseTimeRef.current);
      if (collapseProgress >= 1) {
        setCollapsing(false);
      }
    }

    // Easing function
    const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const p = ease(collapseProgress);

    // Current displayed probabilities (animate toward collapsed state)
    let dispProb0 = prob0;
    let dispProb1 = prob1;

    if (measured !== null) {
      dispProb0 = prob0 + (measured === 0 ? 1 - prob0 : -prob0) * p;
      dispProb1 = prob1 + (measured === 1 ? 1 - prob1 : -prob1) * p;
    }

    // ---- Superposition cloud / collapsed state ----
    const radius = 60;

    if (measured === null || collapsing) {
      // Fuzzy superposition cloud
      const cloudOpacity = 1 - p * 0.8;
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2 + Date.now() * 0.001;
        const r = radius * (0.5 + 0.5 * Math.sin(angle * 3 + i)) * cloudOpacity;
        const cx = centerX + Math.cos(angle) * r * 0.6;
        const cy = centerY + Math.sin(angle) * r * 0.4;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 15);
        grad.addColorStop(0, `rgba(129, 140, 248, ${0.15 * cloudOpacity})`);
        grad.addColorStop(0.5, `rgba(34, 211, 238, ${0.08 * cloudOpacity})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - 15, cy - 15, 30, 30);
      }
    }

    if (measured !== null) {
      // Collapsed state indicator
      const stateColor = measured === 0 ? '#818cf8' : '#22d3ee';
      const stateLabel = measured === 0 ? '|0⟩' : '|1⟩';

      ctx.globalAlpha = p;
      ctx.fillStyle = stateColor;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 40, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(stateLabel, centerX, centerY + 8);
      ctx.globalAlpha = 1;

      // Collapse flash
      if (collapsing && p < 0.3) {
        const flash = 1 - p / 0.3;
        ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.3})`;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 80 * (1 + flash), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // State label above
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    if (measured === null) {
      ctx.fillText('Superposition', centerX, 40);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`|ψ⟩ = ${Math.cos(theta / 2).toFixed(2)}|0⟩ + ${Math.sin(theta / 2).toFixed(2)}|1⟩`, centerX, 60);
    } else {
      ctx.fillText(collapsing ? 'Collapsing...' : 'Collapsed!', centerX, 40);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`Result: ${measured === 0 ? '|0⟩' : '|1⟩'}`, centerX, 60);
    }

    // ---- Probability bars ----
    const barX = 420;
    const barW = 200;
    const barH = 30;

    // |0⟩
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, 60, barW, barH);
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(barX, 60, barW * dispProb0, barH);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, 60, barW, barH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('|0⟩', barX - 28, 80);
    ctx.textAlign = 'right';
    ctx.fillText(`${(dispProb0 * 100).toFixed(1)}%`, barX + barW + 48, 80);

    // |1⟩
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(barX, 110, barW, barH);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(barX, 110, barW * dispProb1, barH);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(barX, 110, barW, barH);

    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.fillText('|1⟩', barX - 28, 130);
    ctx.textAlign = 'right';
    ctx.fillText(`${(dispProb1 * 100).toFixed(1)}%`, barX + barW + 48, 130);

    // ---- Measurement history ----
    const histY = 200;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Measurement History (${history.length}):`, 30, histY);

    // Draw history dots
    const maxShow = 60;
    const showHistory = history.slice(-maxShow);
    for (let i = 0; i < showHistory.length; i++) {
      const hx = 30 + (i % 30) * 20;
      const hy = histY + 15 + Math.floor(i / 30) * 20;
      ctx.fillStyle = showHistory[i] === 0 ? '#818cf8' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(hx + 6, hy + 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${showHistory[i]}`, hx + 6, hy + 9);
    }

    // Statistics
    if (history.length > 0) {
      const zeros = history.filter((h) => h === 0).length;
      const ones = history.length - zeros;
      ctx.fillStyle = '#64748b';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `0: ${zeros} (${((zeros / history.length) * 100).toFixed(1)}%)  1: ${ones} (${((ones / history.length) * 100).toFixed(1)}%)`,
        WIDTH - 30,
        histY
      );
    }
  }, [theta, measured, collapsing, prob0, prob1, history]);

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

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary size="default" onClick={measure} disabled={collapsing}>
            Measure!
          </ActionButton>
          <ActionButton onClick={resetState} size="default">
            Prepare New State
          </ActionButton>
          <ActionButton onClick={clearHistory} size="default">
            Clear History
          </ActionButton>

          {/* Rapid fire */}
          <ActionButton
            onClick={() => {
              for (let i = 0; i < 20; i++) {
                const result: 0 | 1 = Math.random() < prob0 ? 0 : 1;
                setHistory((prev) => [...prev, result]);
              }
              setMeasured(null);
            }}
            size="default"
            className="ml-auto"
          >
            Rapid Fire ×20
          </ActionButton>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            P(|0⟩) = {(prob0 * 100).toFixed(1)}% — Mixing angle θ
          </label>
          <RangeInput
            min={0}
            max={Math.PI}
            step={0.01}
            value={theta}
            onChange={(e) => {
              setTheta(Number(e.target.value));
              resetState();
            }}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>Always |0⟩</span>
            <span>50/50</span>
            <span>Always |1⟩</span>
          </div>
        </div>
      </div>
    </div>
  );
}
