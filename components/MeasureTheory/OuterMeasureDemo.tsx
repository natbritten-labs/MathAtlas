'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Visualize outer measure as the infimum of covers by open intervals.
 * Shows how covering a set with intervals of varying sizes approximates its measure.
 */
export function OuterMeasureDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [epsilon, setEpsilon] = useState(0.15);
  const [setType, setSetType] = useState<'interval' | 'finite' | 'cantor'>('interval');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const pad = 40;
    const plotW = w - 2 * pad;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const toX = (x: number) => pad + x * plotW;

    // Generate the set to measure
    let points: number[] = [];
    let trueMeasure = 0;

    if (setType === 'interval') {
      // [0.2, 0.7]
      for (let i = 0; i <= 100; i++) {
        points.push(0.2 + (i / 100) * 0.5);
      }
      trueMeasure = 0.5;
    } else if (setType === 'finite') {
      // Finite set of 8 points
      points = [0.1, 0.2, 0.35, 0.4, 0.55, 0.7, 0.8, 0.95];
      trueMeasure = 0;
    } else {
      // Cantor-like: many small intervals
      const level = 4;
      let intervals = [{ a: 0.1, b: 0.9 }];
      for (let l = 0; l < level; l++) {
        const next: { a: number; b: number }[] = [];
        for (const iv of intervals) {
          const third = (iv.b - iv.a) / 3;
          next.push({ a: iv.a, b: iv.a + third });
          next.push({ a: iv.b - third, b: iv.b });
        }
        intervals = next;
      }
      for (const iv of intervals) {
        for (let i = 0; i <= 10; i++) {
          points.push(iv.a + (i / 10) * (iv.b - iv.a));
        }
      }
      trueMeasure = 0.8 * Math.pow(2 / 3, level);
    }

    // Draw number line
    const lineY = h / 2;
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, lineY);
    ctx.lineTo(pad + plotW, lineY);
    ctx.stroke();

    // Ticks
    ctx.fillStyle = '#666';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 10; i++) {
      const x = toX(i / 10);
      ctx.beginPath();
      ctx.moveTo(x, lineY - 4);
      ctx.lineTo(x, lineY + 4);
      ctx.stroke();
      ctx.fillText((i / 10).toFixed(1), x, lineY + 16);
    }

    // Draw covering intervals
    let totalCoverLength = 0;
    const covers: { a: number; b: number }[] = [];

    if (setType === 'interval') {
      // Single cover: (0.2 - ε, 0.7 + ε)
      covers.push({ a: Math.max(0, 0.2 - epsilon), b: Math.min(1, 0.7 + epsilon) });
    } else {
      // Cover each point with an interval of width epsilon
      const sortedPoints = [...new Set(points.map(p => Math.round(p * 1000) / 1000))].sort((a, b) => a - b);
      let i = 0;
      while (i < sortedPoints.length) {
        const start = sortedPoints[i] - epsilon / 2;
        let end = sortedPoints[i] + epsilon / 2;
        while (i + 1 < sortedPoints.length && sortedPoints[i + 1] - epsilon / 2 <= end) {
          i++;
          end = sortedPoints[i] + epsilon / 2;
        }
        covers.push({ a: Math.max(0, start), b: Math.min(1, end) });
        i++;
      }
    }

    for (const cover of covers) {
      totalCoverLength += cover.b - cover.a;
      const x1 = toX(cover.a);
      const x2 = toX(cover.b);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.fillRect(x1, lineY - 25, x2 - x1, 50);
      ctx.strokeStyle = '#f43f5e80';
      ctx.lineWidth = 1;
      ctx.strokeRect(x1, lineY - 25, x2 - x1, 50);
    }

    // Draw the set points
    ctx.fillStyle = '#f43f5e';
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(toX(p), lineY, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Info
    ctx.fillStyle = '#f43f5e';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Cover length: ${totalCoverLength.toFixed(4)}`, pad, pad);
    ctx.fillStyle = '#888';
    ctx.fillText(`True measure: ${trueMeasure.toFixed(4)}`, pad, pad + 18);
    ctx.fillText(`ε = ${epsilon.toFixed(3)}`, pad, pad + 36);

    if (setType === 'finite') {
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px sans-serif';
      ctx.fillText('Cover shrinks → 0 as ε → 0 (finite set has measure 0)', pad, h - pad + 10);
    }
  }, [setType, epsilon]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    canvas.width = parent.clientWidth;
    canvas.height = 240;
    draw();

    const handleResize = () => {
      if (!canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = 240;
      draw();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex gap-2">
        {[
          { key: 'interval' as const, label: 'Interval [0.2, 0.7]' },
          { key: 'finite' as const, label: 'Finite set (8 points)' },
          { key: 'cantor' as const, label: 'Cantor-like set' },
        ].map(({ key, label }) => (
          <ToggleButton pressed={setType === key} onPressedChange={() => setSetType(key)} key={key}>
            {label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        className="w-full rounded-lg border border-gray-700"
        style={{ height: 240 }}
      />

      <div>
        <label className="block text-sm text-gray-300 mb-1">
          Cover width (ε): {epsilon.toFixed(3)}
        </label>
        <RangeInput
          min={0.001}
          max={0.3}
          step={0.001}
          value={epsilon}
          onChange={(e) => setEpsilon(Number(e.target.value))}
          className="w-full"
        />
      </div>
    </div>
  );
}
