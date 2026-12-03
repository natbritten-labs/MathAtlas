'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Quantum coin vs classical coin comparison.
 * A classical coin is in a definite state (heads or tails) — we just don't know which.
 * A quantum coin is genuinely in BOTH states simultaneously until measured.
 * Demonstrates the difference between ignorance and superposition.
 */
export function QuantumVsClassical() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [classicalResult, setClassicalResult] = useState<'H' | 'T' | null>(null);
  const [quantumResult, setQuantumResult] = useState<'H' | 'T' | null>(null);
  const [classicalHistory, setClassicalHistory] = useState<('H' | 'T')[]>([]);
  const [quantumHistory, setQuantumHistory] = useState<('H' | 'T')[]>([]);
  const [flipping, setFlipping] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 340;

  const flip = useCallback(() => {
    setFlipping(true);
    setClassicalResult(null);
    setQuantumResult(null);

    // Coin flip animation for 1 second, then reveal
    setTimeout(() => {
      const cResult: 'H' | 'T' = Math.random() < 0.5 ? 'H' : 'T';
      const qResult: 'H' | 'T' = Math.random() < 0.5 ? 'H' : 'T';
      setClassicalResult(cResult);
      setQuantumResult(qResult);
      setClassicalHistory((prev) => [...prev, cResult]);
      setQuantumHistory((prev) => [...prev, qResult]);
      setFlipping(false);
    }, 800);
  }, []);

  const reset = useCallback(() => {
    setClassicalResult(null);
    setQuantumResult(null);
    setClassicalHistory([]);
    setQuantumHistory([]);
    setFlipping(false);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.03;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const halfW = WIDTH / 2;

    // Divider
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    // Headers
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('CLASSICAL COIN', halfW / 2, 25);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('QUANTUM COIN', halfW + halfW / 2, 25);

    ctx.font = '10px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText('"It IS heads or tails — I just', halfW / 2, 42);
    ctx.fillText('don\'t know which"', halfW / 2, 54);
    ctx.fillStyle = '#64748b';
    ctx.fillText('"It is BOTH heads AND tails', halfW + halfW / 2, 42);
    ctx.fillText('until I look"', halfW + halfW / 2, 54);

    const coinY = 130;
    const coinR = 40;

    // ---- Classical coin ----
    const classX = halfW / 2;

    if (flipping) {
      // Spinning animation
      const angle = t * 12;
      const scaleY = Math.abs(Math.cos(angle));
      ctx.save();
      ctx.translate(classX, coinY);
      ctx.scale(1, scaleY);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(0, 0, coinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#7c2d12';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      if (scaleY > 0.3) ctx.fillText('?', 0, 7);
      ctx.restore();
    } else if (classicalResult) {
      // Show definite result
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(classX, coinY, coinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#7c2d12';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(classicalResult, classX, coinY + 8);
    } else {
      // Hidden state - covered coin
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(classX, coinY, coinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', classX, coinY + 7);

      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText('(hidden but definite)', classX, coinY + coinR + 18);
    }

    // ---- Quantum coin ----
    const quantX = halfW + halfW / 2;

    if (flipping) {
      // Quantum shimmer
      const shimmer = Math.sin(t * 8) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(34, 211, 238, ${0.3 + shimmer * 0.3})`;
      ctx.beginPath();
      ctx.arc(quantX, coinY, coinR + 5 + shimmer * 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0891b2';
      ctx.beginPath();
      ctx.arc(quantX, coinY, coinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('H+T', quantX, coinY + 5);
    } else if (quantumResult) {
      // Collapsed result
      ctx.fillStyle = '#0891b2';
      ctx.beginPath();
      ctx.arc(quantX, coinY, coinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(quantumResult, quantX, coinY + 8);
    } else {
      // Superposition state - ghostly double coin
      const shimmer = Math.sin(t * 3) * 0.15 + 0.5;

      // H ghost
      ctx.fillStyle = `rgba(129, 140, 248, ${shimmer})`;
      ctx.beginPath();
      ctx.arc(quantX - 15, coinY, coinR * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${shimmer})`;
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('H', quantX - 15, coinY + 6);

      // T ghost
      ctx.fillStyle = `rgba(34, 211, 238, ${1 - shimmer})`;
      ctx.beginPath();
      ctx.arc(quantX + 15, coinY, coinR * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${1 - shimmer})`;
      ctx.fillText('T', quantX + 15, coinY + 6);

      ctx.fillStyle = '#4ade80';
      ctx.font = '10px monospace';
      ctx.fillText('genuinely both!', quantX, coinY + coinR + 18);
    }

    // ---- History bars ----
    const histY = 220;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';

    // Classical history
    if (classicalHistory.length > 0) {
      const cH = classicalHistory.filter((r) => r === 'H').length;
      const cT = classicalHistory.length - cH;
      const cTotal = classicalHistory.length;

      ctx.fillText(`H: ${cH} (${((cH / cTotal) * 100).toFixed(0)}%)  T: ${cT} (${((cT / cTotal) * 100).toFixed(0)}%)`, classX, histY);

      // Bar
      const barW = 200;
      const barX = classX - barW / 2;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, histY + 8, barW, 20);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(barX, histY + 8, barW * (cH / cTotal), 20);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(barX + barW * (cH / cTotal), histY + 8, barW * (cT / cTotal), 20);

      // Dots
      const maxDots = 30;
      const showC = classicalHistory.slice(-maxDots);
      for (let i = 0; i < showC.length; i++) {
        const dx = classX - (maxDots * 8) / 2 + i * 8;
        ctx.fillStyle = showC[i] === 'H' ? '#f59e0b' : '#b45309';
        ctx.fillRect(dx, histY + 35, 6, 6);
      }
    }

    // Quantum history
    if (quantumHistory.length > 0) {
      const qH = quantumHistory.filter((r) => r === 'H').length;
      const qT = quantumHistory.length - qH;
      const qTotal = quantumHistory.length;

      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`H: ${qH} (${((qH / qTotal) * 100).toFixed(0)}%)  T: ${qT} (${((qT / qTotal) * 100).toFixed(0)}%)`, quantX, histY);

      const barW = 200;
      const barX = quantX - barW / 2;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(barX, histY + 8, barW, 20);
      ctx.fillStyle = '#06b6d4';
      ctx.fillRect(barX, histY + 8, barW * (qH / qTotal), 20);
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(barX + barW * (qH / qTotal), histY + 8, barW * (qT / qTotal), 20);

      const maxDots = 30;
      const showQ = quantumHistory.slice(-maxDots);
      for (let i = 0; i < showQ.length; i++) {
        const dx = quantX - (maxDots * 8) / 2 + i * 8;
        ctx.fillStyle = showQ[i] === 'H' ? '#06b6d4' : '#0891b2';
        ctx.fillRect(dx, histY + 35, 6, 6);
      }
    }

    // Bottom note
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Both produce 50/50 statistics — but the underlying reality is different!', WIDTH / 2, HEIGHT - 15);
  }, [flipping, classicalResult, quantumResult, classicalHistory, quantumHistory]);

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
          <ActionButton primary size="default" onClick={flip} disabled={flipping}>
            {flipping ? 'Flipping...' : 'Flip Both Coins'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              for (let i = 0; i < 50; i++) {
                const cR: 'H' | 'T' = Math.random() < 0.5 ? 'H' : 'T';
                const qR: 'H' | 'T' = Math.random() < 0.5 ? 'H' : 'T';
                setClassicalHistory((p) => [...p, cR]);
                setQuantumHistory((p) => [...p, qR]);
              }
              setClassicalResult(null);
              setQuantumResult(null);
            }}
            size="default"
          >
            Rapid ×50
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
          <span className="ml-auto text-sm font-mono text-gray-500">
            {classicalHistory.length} flips
          </span>
        </div>
      </div>
    </div>
  );
}
