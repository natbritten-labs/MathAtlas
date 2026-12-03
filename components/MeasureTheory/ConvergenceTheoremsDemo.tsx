'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { mctSequence, fatouSequence, dctSequence } from '@/lib/measure-theory/convergence';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

type TheoremType = 'mct' | 'fatou' | 'dct';

const THEOREM_INFO: Record<TheoremType, { name: string; statement: string }> = {
  mct: {
    name: 'Monotone Convergence Theorem',
    statement: 'If 0 ≤ f₁ ≤ f₂ ≤ ... and fₙ → f pointwise, then ∫fₙ → ∫f.',
  },
  fatou: {
    name: "Fatou's Lemma",
    statement: '∫(lim inf fₙ) ≤ lim inf(∫fₙ). Inequality can be strict!',
  },
  dct: {
    name: 'Dominated Convergence Theorem',
    statement: 'If fₙ → f and |fₙ| ≤ g with ∫g < ∞, then ∫fₙ → ∫f.',
  },
};

export function ConvergenceTheoremsDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [theorem, setTheorem] = useState<TheoremType>('mct');
  const [visibleN, setVisibleN] = useState(3);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const pad = 50;
    const plotW = w - 2 * pad;
    const plotH = h - 2 * pad;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const nTerms = 8;
    let data;
    if (theorem === 'mct') {
      data = mctSequence('increasing', nTerms);
    } else if (theorem === 'fatou') {
      data = fatouSequence(nTerms);
    } else {
      data = dctSequence(nTerms);
    }

    const { points, integrals, limitIntegral } = data;

    // Find plot range
    let yMax = 0;
    for (const pt of points) {
      for (let n = 0; n < Math.min(visibleN, nTerms); n++) {
        if (pt.values[n] > yMax) yMax = pt.values[n];
      }
      if (pt.limit > yMax) yMax = pt.limit;
    }
    yMax = Math.max(yMax * 1.1, 0.1);

    const xMax = points[points.length - 1].x;

    const toX = (x: number) => pad + (x / xMax) * plotW;
    const toY = (y: number) => pad + plotH - (y / yMax) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      const gx = pad + (i / 10) * plotW;
      const gy = pad + (i / 10) * plotH;
      ctx.beginPath(); ctx.moveTo(gx, pad); ctx.lineTo(gx, pad + plotH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, gy); ctx.lineTo(pad + plotW, gy); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, pad); ctx.lineTo(pad, pad + plotH); ctx.lineTo(pad + plotW, pad + plotH);
    ctx.stroke();

    // Draw function sequence
    const colors = [
      '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
    ];

    for (let n = 0; n < Math.min(visibleN, nTerms); n++) {
      ctx.strokeStyle = colors[n % colors.length];
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = n === Math.min(visibleN, nTerms) - 1 ? 1 : 0.4;
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const px = toX(points[i].x);
        const py = toY(points[i].values[n]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Limit function (dashed)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const px = toX(points[i].x);
      const py = toY(points[i].limit);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Legend
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    for (let n = 0; n < Math.min(visibleN, nTerms); n++) {
      ctx.fillStyle = colors[n % colors.length];
      fillMathText(ctx, `f${n + 1}  ∫=${integrals[n].toFixed(3)}`, pad + 8, pad + 14 + n * 13);
    }
    ctx.fillStyle = '#fff';
    fillMathText(ctx, `limit  ∫=${limitIntegral.toFixed(3)}`,
      pad + 8, pad + 14 + Math.min(visibleN, nTerms) * 13);

    // Axis labels
    ctx.fillStyle = '#888';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('x', pad + plotW / 2, h - 8);
  }, [theorem, visibleN]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = 420;
    draw();

    const handleResize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = 420;
      draw();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  const info = THEOREM_INFO[theorem];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex gap-2">
        {(Object.entries(THEOREM_INFO) as [TheoremType, typeof THEOREM_INFO[TheoremType]][]).map(([key, val]) => (
          <ToggleButton
            pressed={theorem === key}
            onPressedChange={() => { setTheorem(key); setVisibleN(3); }}
            key={key}
          >
            <MathText>{val.name}</MathText>
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 420 }}
      />

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-300 mb-1">
            Show f₁ through f<sub>{visibleN}</sub>
          </label>
          <RangeInput
            min={1}
            max={8}
            value={visibleN}
            onChange={(e) => setVisibleN(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="bg-rose-900/20 border border-rose-800 rounded-lg p-3">
        <p className="text-sm font-medium text-rose-300"><MathText>{info.name}</MathText></p>
        <p className="text-xs text-gray-400 mt-1"><MathText>{info.statement}</MathText></p>
      </div>
    </div>
  );
}
