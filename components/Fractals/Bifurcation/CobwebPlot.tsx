'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { generateCobwebData, generateParabolaPoints } from '@/lib/fractals/bifurcation';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

export function CobwebPlot() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);

  const [r, setR] = useState(3.2);
  const [x0, setX0] = useState(0.1);
  const [iterations, setIterations] = useState(50);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationStep, setAnimationStep] = useState(0);

  const size = 500;

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const padding = 40;
    const plotSize = size - 2 * padding;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, size, size);

    // Helper to convert coordinates
    const toPixel = (x: number, y: number): [number, number] => [
      padding + x * plotSize,
      size - padding - y * plotSize,
    ];

    // Draw grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const [x1, y1] = toPixel(i / 10, 0);
      const [x2, y2] = toPixel(i / 10, 1);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const [x3, y3] = toPixel(0, i / 10);
      const [x4, y4] = toPixel(1, i / 10);
      ctx.beginPath();
      ctx.moveTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.stroke();
    }

    // Draw axes
    ctx.strokeStyle = '#4b5563';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const [ax1, ay1] = toPixel(0, 0);
    const [ax2, ay2] = toPixel(1, 0);
    ctx.moveTo(ax1, ay1);
    ctx.lineTo(ax2, ay2);
    ctx.stroke();

    ctx.beginPath();
    const [bx1, by1] = toPixel(0, 0);
    const [bx2, by2] = toPixel(0, 1);
    ctx.moveTo(bx1, by1);
    ctx.lineTo(bx2, by2);
    ctx.stroke();

    // Draw diagonal y = x
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const [d1x, d1y] = toPixel(0, 0);
    const [d2x, d2y] = toPixel(1, 1);
    ctx.moveTo(d1x, d1y);
    ctx.lineTo(d2x, d2y);
    ctx.stroke();

    // Draw parabola f(x) = rx(1-x)
    const parabola = generateParabolaPoints(r, 100);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < parabola.length; i++) {
      const [px, py] = toPixel(parabola[i][0], Math.min(1, parabola[i][1]));
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Draw cobweb
    const maxSteps = isAnimating ? animationStep : iterations * 2 + 1;
    const cobweb = generateCobwebData(r, x0, iterations);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    for (let i = 0; i < Math.min(cobweb.length, maxSteps); i++) {
      const [px, py] = toPixel(
        Math.max(0, Math.min(1, cobweb[i][0])),
        Math.max(0, Math.min(1, cobweb[i][1]))
      );

      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Draw current point
    if (cobweb.length > 0) {
      const currentIdx = Math.min(maxSteps - 1, cobweb.length - 1);
      if (currentIdx >= 0) {
        const [cx, cy] = toPixel(
          Math.max(0, Math.min(1, cobweb[currentIdx][0])),
          Math.max(0, Math.min(1, cobweb[currentIdx][1]))
        );

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw starting point
    const [sx, sy] = toPixel(x0, 0);
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';

    // X axis labels
    for (let i = 0; i <= 10; i += 2) {
      const [lx, ly] = toPixel(i / 10, 0);
      ctx.fillText((i / 10).toFixed(1), lx, ly + 15);
    }

    // Y axis labels
    ctx.textAlign = 'right';
    for (let i = 2; i <= 10; i += 2) {
      const [lx, ly] = toPixel(0, i / 10);
      ctx.fillText((i / 10).toFixed(1), lx - 5, ly + 4);
    }

    // Legend
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10b981';
    ctx.fillText('f(x) = rx(1-x)', padding + 10, padding + 20);
    ctx.fillStyle = '#6366f1';
    ctx.fillText('y = x', padding + 10, padding + 35);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('Cobweb', padding + 10, padding + 50);
  }, [r, x0, iterations, isAnimating, animationStep]);

  useEffect(() => {
    render();
  }, [render]);

  useEffect(() => {
    if (!isAnimating) return;

    const maxSteps = iterations * 2 + 1;

    if (animationStep >= maxSteps) {
      setIsAnimating(false);
      return;
    }

    animationRef.current = requestAnimationFrame(() => {
      setTimeout(() => {
        setAnimationStep((s) => s + 1);
      }, 100);
    });

    return () => cancelAnimationFrame(animationRef.current);
  }, [isAnimating, animationStep, iterations]);

  const startAnimation = () => {
    setAnimationStep(0);
    setIsAnimating(true);
  };

  const resetAnimation = () => {
    setIsAnimating(false);
    setAnimationStep(0);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="w-full"
        style={{ maxWidth: size }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Parameters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              r = {r.toFixed(2)}
            </label>
            <RangeInput
              min={0.5}
              max={4}
              step={0.01}
              value={r}
              onChange={(e) => {
                setR(Number(e.target.value));
                resetAnimation();
              }}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              x₀ = {x0.toFixed(2)}
            </label>
            <RangeInput
              min={0.01}
              max={0.99}
              step={0.01}
              value={x0}
              onChange={(e) => {
                setX0(Number(e.target.value));
                resetAnimation();
              }}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Iterations: {iterations}
            </label>
            <RangeInput
              min={5}
              max={100}
              step={5}
              value={iterations}
              onChange={(e) => {
                setIterations(Number(e.target.value));
                resetAnimation();
              }}
              className="w-full"
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={isAnimating ? resetAnimation : startAnimation}
            className={`px-4 py-2 rounded-md font-medium transition-colors ${
              isAnimating
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            {isAnimating ? 'Stop' : 'Animate'}
          </button>

          <ActionButton onClick={resetAnimation} size="default">
            Reset
          </ActionButton>
        </div>

        <p className="text-sm text-muted-foreground">
          The <strong>cobweb plot</strong> shows how iteration works: go up to
          the parabola, then across to the diagonal, then up again. Try r = 3.2
          for a stable period-2 orbit, or r = 3.8 for chaos.
        </p>
      </div>
    </div>
  );
}
