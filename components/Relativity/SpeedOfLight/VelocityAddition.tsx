'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { relativisticVelocityAddition } from '@/lib/relativity/lorentz';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Velocity Addition -- Canvas showing Galilean vs Einstein velocity addition.
 * Two input velocities v1, v2. Draws number lines with animated bar chart comparing
 * Galilean result (v1+v2, can exceed c) and Einstein result (v1+v2)/(1+v1*v2/c^2).
 * Red line at c showing the speed limit.
 */
export function VelocityAddition() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const animProgressRef = useRef<number>(0);

  const [v1, setV1] = useState(0.6);
  const [v2, setV2] = useState(0.7);

  const WIDTH = 700;
  const HEIGHT = 400;

  const galilean = v1 + v2;
  const einstein = relativisticVelocityAddition(v1, v2);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const progress = Math.min(animProgressRef.current, 1);

    // Clear
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Title
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Velocity Addition: Galilean vs Einstein', WIDTH / 2, 30);

    // --- Number line ---
    const lineY = 100;
    const lineLeft = 60;
    const lineRight = WIDTH - 40;
    const lineWidth = lineRight - lineLeft;
    const maxV = 2.0; // max velocity on scale (in c)

    const vToX = (v: number) => lineLeft + (v / maxV) * lineWidth;

    // Number line base
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lineLeft, lineY);
    ctx.lineTo(lineRight, lineY);
    ctx.stroke();

    // Tick marks and labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    for (let v = 0; v <= maxV; v += 0.25) {
      const x = vToX(v);
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, lineY - 5);
      ctx.lineTo(x, lineY + 5);
      ctx.stroke();
      if (v % 0.5 === 0) {
        ctx.fillText(v.toFixed(1) + 'c', x, lineY + 20);
      }
    }

    // Speed of light line (c = 1.0)
    const cX = vToX(1.0);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 3]);
    ctx.beginPath();
    ctx.moveTo(cX, lineY - 40);
    ctx.lineTo(cX, HEIGHT - 30);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label for c
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('c (speed limit)', cX, lineY - 45);

    // --- Input velocity markers on number line ---
    // v1
    const v1X = vToX(v1 * progress);
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.moveTo(v1X, lineY - 8);
    ctx.lineTo(v1X - 6, lineY - 18);
    ctx.lineTo(v1X + 6, lineY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('v\u2081=' + v1.toFixed(2) + 'c', v1X, lineY - 23);

    // v2
    const v2X = vToX(v2 * progress);
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.moveTo(v2X, lineY - 8);
    ctx.lineTo(v2X - 6, lineY - 18);
    ctx.lineTo(v2X + 6, lineY - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillText('v\u2082=' + v2.toFixed(2) + 'c', v2X, lineY - 23);

    // --- Bar chart comparison ---
    const barAreaTop = 160;
    const barHeight = 40;
    const barGap = 20;
    const barMaxWidth = lineWidth;

    // Helper to draw animated bar
    const drawBar = (
      label: string,
      value: number,
      y: number,
      color: string,
      colorDim: string,
      exceeds: boolean
    ) => {
      const animatedValue = value * progress;
      const barW = Math.min((animatedValue / maxV) * barMaxWidth, barMaxWidth);

      // Bar background
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(lineLeft, y, barMaxWidth, barHeight);

      // Bar fill
      const barGrad = ctx.createLinearGradient(lineLeft, y, lineLeft + barW, y);
      barGrad.addColorStop(0, colorDim);
      barGrad.addColorStop(1, color);
      ctx.fillStyle = barGrad;
      ctx.fillRect(lineLeft, y, barW, barHeight);

      // If exceeds c, draw warning section
      if (exceeds && animatedValue > 1.0) {
        const cBarX = vToX(1.0);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(cBarX, y, barW - (cBarX - lineLeft), barHeight);

        // Striped warning pattern
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.lineWidth = 1;
        for (let sx = cBarX; sx < lineLeft + barW; sx += 8) {
          ctx.beginPath();
          ctx.moveTo(sx, y);
          ctx.lineTo(sx + barHeight * 0.5, y + barHeight);
          ctx.stroke();
        }
      }

      // Bar border
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(lineLeft, y, barW, barHeight);

      // Label
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(label, lineLeft - 8, y + barHeight / 2 + 4);

      // Value
      ctx.fillStyle = color;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      const valueText = animatedValue.toFixed(3) + 'c';
      const valueX = lineLeft + barW + 8;
      if (valueX < WIDTH - 80) {
        ctx.fillText(valueText, valueX, y + barHeight / 2 + 4);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(valueText, lineLeft + barW - 8, y + barHeight / 2 + 4);
      }

      // If exceeds c, add warning
      if (exceeds && animatedValue > 1.0) {
        ctx.fillStyle = '#ef4444';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        const warnX = Math.min(lineLeft + barW + 8, WIDTH - 120);
        ctx.fillText('EXCEEDS c!', warnX + 60, y + barHeight / 2 + 4);
      }
    };

    // Galilean bar
    drawBar(
      'Galilean',
      galilean,
      barAreaTop,
      '#fb923c', // orange
      '#92400e',
      true
    );

    // Einstein bar
    drawBar(
      'Einstein',
      einstein,
      barAreaTop + barHeight + barGap,
      '#f59e0b', // amber
      '#78350f',
      false
    );

    // --- Formulas ---
    const formulaY = barAreaTop + 2 * barHeight + barGap + 40;

    ctx.font = '12px monospace';
    ctx.textAlign = 'center';

    // Galilean formula
    ctx.fillStyle = '#fb923c';
    ctx.fillText(
      `Galilean: v\u2081 + v\u2082 = ${v1.toFixed(2)} + ${v2.toFixed(2)} = ${galilean.toFixed(3)}c`,
      WIDTH / 2,
      formulaY
    );

    // Einstein formula
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(
      `Einstein: (v\u2081 + v\u2082) / (1 + v\u2081v\u2082/c\u00B2) = ${einstein.toFixed(3)}c`,
      WIDTH / 2,
      formulaY + 22
    );

    // Difference
    const diff = galilean - einstein;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px monospace';
    ctx.fillText(
      `Difference: ${diff.toFixed(3)}c  |  Einstein result is always < c`,
      WIDTH / 2,
      formulaY + 50
    );

    // Animate
    if (progress < 1) {
      animProgressRef.current += 0.02;
      animFrameRef.current = requestAnimationFrame(draw);
    }
  }, [v1, v2, galilean, einstein]);

  // Trigger redraw with animation on value change
  useEffect(() => {
    animProgressRef.current = 0;

    const animate = () => {
      draw();
      if (animProgressRef.current < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [v1, v2, draw]);

  return (
    <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-gray-700 space-y-4">
        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-blue-400 mb-1">
              v{'\u2081'}: {v1.toFixed(2)}c
            </label>
            <RangeInput
              min={0}
              max={0.99}
              step={0.01}
              value={v1}
              onChange={(e) => setV1(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-purple-400 mb-1">
              v{'\u2082'}: {v2.toFixed(2)}c
            </label>
            <RangeInput
              min={0}
              max={0.99}
              step={0.01}
              value={v2}
              onChange={(e) => setV2(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Results summary */}
        <div className="flex flex-wrap items-center gap-4 text-sm font-mono">
          <span className="text-orange-400">
            Galilean: {galilean.toFixed(3)}c
            {galilean > 1 ? ' (> c!)' : ''}
          </span>
          <span className="text-amber-400">
            Einstein: {einstein.toFixed(3)}c
          </span>
          <span className="text-gray-500">
            {'\u0394'} = {(galilean - einstein).toFixed(3)}c
          </span>
        </div>
      </div>
    </div>
  );
}
