'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { simpleApproximation, integrateSimple, riemannSum, TEST_FUNCTIONS } from '@/lib/measure-theory/integration';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

export function LebesgueVsRiemannDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedFn, setSelectedFn] = useState(0);
  const [nPartitions, setNPartitions] = useState(8);
  const [mode, setMode] = useState<'riemann' | 'lebesgue'>('riemann');

  const testFn = TEST_FUNCTIONS[selectedFn];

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

    const [a, b] = testFn.domain;
    const f = testFn.f;

    // Sample function for range
    const samples: number[] = [];
    for (let i = 0; i <= 300; i++) {
      samples.push(f(a + (i / 300) * (b - a)));
    }
    const yMin = Math.min(0, ...samples);
    const yMax = Math.max(0, ...samples) * 1.1 || 1;
    const yRange = yMax - yMin;

    const toX = (x: number) => pad + ((x - a) / (b - a)) * plotW;
    const toY = (y: number) => pad + plotH - ((y - yMin) / yRange) * plotH;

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

    // Zero line
    if (yMin < 0) {
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, toY(0));
      ctx.lineTo(pad + plotW, toY(0));
      ctx.stroke();
    }

    if (mode === 'riemann') {
      // Riemann sum rectangles (vertical slicing)
      const { rectangles, sum } = riemannSum(f, a, b, nPartitions);
      for (const rect of rectangles) {
        const rx = toX(rect.x);
        const rw = toX(rect.x + rect.width) - rx;
        const ry = toY(Math.max(0, rect.height));
        const rh = Math.abs(toY(rect.height) - toY(0));

        ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = '#3b82f680';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx, ry, rw, rh);
      }

      // Integral value
      ctx.fillStyle = '#3b82f6';
      ctx.font = '12px monospace';
      ctx.textAlign = 'left';
      fillMathText(ctx, `Riemann sum (${nPartitions} partitions): ${sum.toFixed(4)}`, pad + 8, pad + 18);
    } else {
      // Lebesgue approximation (horizontal slicing)
      const sf = simpleApproximation(f, a, b, nPartitions);
      for (const step of sf.steps) {
        const sx = toX(step.a);
        const sw = toX(step.b) - sx;
        const sy = toY(Math.max(0, step.value));
        const sh = Math.abs(toY(step.value) - toY(0));

        ctx.fillStyle = 'rgba(244, 63, 94, 0.3)';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.strokeStyle = '#f43f5e80';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, sy, sw, sh);

        // Horizontal level line
        ctx.strokeStyle = '#f43f5e40';
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(pad, toY(step.value));
        ctx.lineTo(pad + plotW, toY(step.value));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const integral = integrateSimple(sf);
      ctx.fillStyle = '#f43f5e';
      ctx.font = '12px monospace';
      ctx.textAlign = 'left';
      fillMathText(ctx, `Lebesgue approx (${nPartitions} levels): ${integral.toFixed(4)}`, pad + 8, pad + 18);
    }

    // Function curve
    ctx.strokeStyle = mode === 'riemann' ? '#60a5fa' : '#fb7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 300; i++) {
      const x = a + (i / 300) * (b - a);
      const px = toX(x);
      const py = toY(f(x));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#888';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(a.toString(), pad, pad + plotH + 16);
    ctx.fillText(b.toString(), pad + plotW, pad + plotH + 16);

    if (testFn.exactIntegral !== null) {
      fillMathText(ctx, `Exact: ${testFn.exactIntegral.toFixed(4)}`, pad + plotW / 2, pad + plotH + 16);
    }
  }, [testFn, nPartitions, mode]);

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

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex gap-2">
        <ToggleButton
          pressed={mode === 'riemann'}
          onPressedChange={() => setMode('riemann')}
          tone="blue"
        >
          Riemann (vertical)
        </ToggleButton>
        <ToggleButton pressed={mode === 'lebesgue'} onPressedChange={() => setMode('lebesgue')}>
          Lebesgue (horizontal)
        </ToggleButton>
      </div>

      <div className="flex flex-wrap gap-2">
        {TEST_FUNCTIONS.map((tf, i) => (
          <ToggleButton
            pressed={selectedFn === i}
            onPressedChange={() => setSelectedFn(i)}
            key={tf.name}
          >
            <MathText>{tf.name}</MathText>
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
            Partitions: {nPartitions}
          </label>
          <RangeInput
            min={2}
            max={40}
            value={nPartitions}
            onChange={(e) => setNPartitions(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="text-xs text-gray-500 max-w-[200px]">
          <MathText>{testFn.description}</MathText>
        </div>
      </div>
    </div>
  );
}
