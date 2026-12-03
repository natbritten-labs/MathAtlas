'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { normVsP, holderDemo, minkowskiDemo, LP_FUNCTIONS } from '@/lib/measure-theory/lp-spaces';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

export function LpNormDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedFn, setSelectedFn] = useState(0);
  const [pValue, setPValue] = useState(2);

  const fn = LP_FUNCTIONS[selectedFn];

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

    // Compute norm vs p
    const pValues = [];
    for (let p = 0.5; p <= 10; p += 0.1) pValues.push(p);
    const norms = normVsP(fn.f, fn.domain[0], fn.domain[1], pValues);

    const maxNorm = Math.max(...norms.map(n => n.norm), 0.1) * 1.1;
    const maxP = 10;

    const toX = (p: number) => pad + (p / maxP) * plotW;
    const toY = (n: number) => pad + plotH - (n / maxNorm) * plotH;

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

    // Labels
    ctx.fillStyle = '#888';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('p', pad + plotW / 2, h - 8);
    ctx.save();
    ctx.translate(14, pad + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    fillMathText(ctx, '||f||_p', 0, 0);
    ctx.restore();

    // Norm curve
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (const { p, norm } of norms) {
      if (!isFinite(norm) || norm > maxNorm * 2) {
        started = false;
        continue;
      }
      const px = toX(p);
      const py = toY(norm);
      if (!started) { ctx.moveTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current p indicator
    const currentNorm = norms.find(n => Math.abs(n.p - pValue) < 0.15);
    if (currentNorm && isFinite(currentNorm.norm)) {
      const cx = toX(currentNorm.p);
      const cy = toY(currentNorm.norm);

      // Vertical line
      ctx.strokeStyle = '#fbbf2480';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, pad + plotH);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dot
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();

      // Value
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      fillMathText(ctx, `||f||_${pValue.toFixed(1)} = ${currentNorm.norm.toFixed(3)}`, cx + 10, cy - 6);
    }

    // p axis ticks
    ctx.fillStyle = '#888';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (const p of [1, 2, 3, 5, 10]) {
      ctx.fillText(p.toString(), toX(p), pad + plotH + 14);
    }
  }, [fn, pValue]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = 380;
    draw();

    const handleResize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = 380;
      draw();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {LP_FUNCTIONS.map((f, i) => (
          <ToggleButton
            pressed={selectedFn === i}
            onPressedChange={() => setSelectedFn(i)}
            key={f.name}
          >
            <MathText>{f.name}</MathText>
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 380 }}
      />

      <div className="flex items-center gap-4">
        <div className="flex-1">
          <label className="block text-sm text-gray-300 mb-1">p = <MathText>{pValue.toFixed(1)}</MathText></label>
          <RangeInput
            min={0.5}
            max={10}
            step={0.1}
            value={pValue}
            onChange={(e) => setPValue(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="text-xs text-gray-500 max-w-[200px]">
          <MathText>{fn.description}</MathText>
        </div>
      </div>
    </div>
  );
}

export function InequalitiesDemo({ className = '' }: { className?: string }) {
  const [p, setP] = useState(2);
  const q = p / (p - 1);

  const f = (x: number) => Math.sin(Math.PI * x) + 1.5;
  const g = (x: number) => Math.cos(Math.PI * x / 2) + 1;

  const holder = holderDemo(f, g, 0, 1, p);
  const minkowski = minkowskiDemo(f, g, 0, 1, p);

  return (
    <div className={`space-y-4 ${className}`}>
      <div>
        <label className="block text-sm text-gray-300 mb-1">
          p = <MathText>{p.toFixed(1)}</MathText> (conjugate q = <MathText>{isFinite(q) ? q.toFixed(2) : '∞'}</MathText>)
        </label>
        <RangeInput
          min={1.1}
          max={10}
          step={0.1}
          value={p}
          onChange={(e) => setP(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-rose-400 mb-2">Hölder&apos;s Inequality</h4>
          <p className="text-xs text-gray-400 mb-2">∫|fg| ≤ ||f||<sub>p</sub> · ||g||<sub>q</sub></p>
          <div className="font-mono text-sm space-y-1">
            <div className="text-gray-300">LHS: ∫|fg| = <MathText>{holder.lhs.toFixed(4)}</MathText></div>
            <div className="text-gray-300">RHS: ||f||<sub>p</sub>·||g||<sub>q</sub> = <MathText>{holder.rhs.toFixed(4)}</MathText></div>
            <div className={holder.holds ? 'text-emerald-400' : 'text-red-400'}>
              {holder.holds ? '✓ Inequality holds' : '✗ Violated!'}
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-sm font-medium text-rose-400 mb-2">Minkowski&apos;s Inequality</h4>
          <p className="text-xs text-gray-400 mb-2">||f+g||<sub>p</sub> ≤ ||f||<sub>p</sub> + ||g||<sub>p</sub></p>
          <div className="font-mono text-sm space-y-1">
            <div className="text-gray-300">LHS: ||f+g||<sub>p</sub> = <MathText>{minkowski.lhs.toFixed(4)}</MathText></div>
            <div className="text-gray-300">RHS: ||f||<sub>p</sub> + ||g||<sub>p</sub> = <MathText>{minkowski.rhs.toFixed(4)}</MathText></div>
            <div className={minkowski.holds ? 'text-emerald-400' : 'text-red-400'}>
              {minkowski.holds ? '✓ Triangle inequality holds' : '✗ Violated!'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
