'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

interface PresetFunction {
  label: string;
  f: (x: number) => number;
  range: [number, number];
  description: string;
}

const PRESETS: PresetFunction[] = [
  {
    label: 'x(1-x)(x-2)',
    f: (x) => x * (1 - x) * (x - 2),
    range: [-1, 3],
    description: 'Cubic with three equilibria at x = 0, 1, 2',
  },
  {
    label: 'sin(x)',
    f: (x) => Math.sin(x),
    range: [-4, 4],
    description: 'Periodic equilibria at every multiple of pi',
  },
  {
    label: 'x^2 - 1',
    f: (x) => x * x - 1,
    range: [-2.5, 2.5],
    description: 'Two equilibria: x = -1 (stable), x = 1 (unstable)',
  },
  {
    label: '-x^3 + x',
    f: (x) => -x * x * x + x,
    range: [-1.8, 1.8],
    description: 'Three equilibria with mixed stability',
  },
];

const CANVAS_WIDTH = 700;
const CANVAS_HEIGHT = 450;

export function StabilityExplorerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const particlesRef = useRef<number[]>([]);
  const [presetIndex, setPresetIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(true);

  const preset = PRESETS[presetIndex];

  const initParticles = useCallback((range: [number, number]) => {
    const [lo, hi] = range;
    const count = 8;
    const particles: number[] = [];
    for (let i = 0; i < count; i++) {
      particles.push(lo + ((hi - lo) * (i + 0.5)) / count);
    }
    particlesRef.current = particles;
  }, []);

  useEffect(() => {
    initParticles(preset.range);
  }, [presetIndex, preset.range, initParticles]);

  const findEquilibria = useCallback(
    (f: (x: number) => number, range: [number, number]) => {
      const equilibria: { x: number; type: 'stable' | 'unstable' | 'semi-stable' }[] = [];
      const [lo, hi] = range;
      const steps = 1000;
      const dx = (hi - lo) / steps;

      for (let i = 0; i < steps; i++) {
        const x0 = lo + i * dx;
        const x1 = x0 + dx;
        const f0 = f(x0);
        const f1 = f(x1);

        if (f0 * f1 <= 0 && Math.abs(f0 - f1) > 1e-10) {
          // Bisection to find root
          let a = x0;
          let b = x1;
          for (let j = 0; j < 50; j++) {
            const m = (a + b) / 2;
            if (f(a) * f(m) <= 0) b = m;
            else a = m;
          }
          const root = (a + b) / 2;

          // Classify stability
          const eps = 0.01;
          const fLeft = f(root - eps);
          const fRight = f(root + eps);

          let type: 'stable' | 'unstable' | 'semi-stable';
          if (fLeft > 0 && fRight < 0) {
            type = 'stable';
          } else if (fLeft < 0 && fRight > 0) {
            type = 'unstable';
          } else {
            type = 'semi-stable';
          }

          // Avoid duplicates
          if (!equilibria.some((eq) => Math.abs(eq.x - root) < 0.05)) {
            equilibria.push({ x: root, type });
          }
        }
      }
      return equilibria;
    },
    []
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { f, range } = preset;
    const [lo, hi] = range;
    const w = CANVAS_WIDTH;
    const h = CANVAS_HEIGHT;

    // Layout: top area for f(x) graph, bottom area for phase line
    const graphTop = 30;
    const graphBottom = h * 0.65;
    const phaseY = h * 0.82;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    // Map x to canvas
    const xToPixel = (x: number) => 50 + ((x - lo) / (hi - lo)) * (w - 100);
    // Map f(x) to canvas y in graph region
    const samples: number[] = [];
    const numSamples = 300;
    for (let i = 0; i <= numSamples; i++) {
      const x = lo + ((hi - lo) * i) / numSamples;
      samples.push(f(x));
    }
    const fMax = Math.max(...samples.map(Math.abs), 1);
    const graphMid = (graphTop + graphBottom) / 2;
    const graphHalf = (graphBottom - graphTop) / 2 - 10;
    const fToPixel = (fv: number) => graphMid - (fv / fMax) * graphHalf;

    // Grid lines
    ctx.strokeStyle = 'rgba(100, 150, 200, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const gy = graphTop + ((graphBottom - graphTop) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(50, gy);
      ctx.lineTo(w - 50, gy);
      ctx.stroke();
    }

    // x-axis in graph
    ctx.strokeStyle = 'rgba(100, 150, 200, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(50, graphMid);
    ctx.lineTo(w - 50, graphMid);
    ctx.stroke();

    // Label
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, 'f(x) = ' + preset.label, 55, graphTop + 15);

    // Draw f(x) curve
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= numSamples; i++) {
      const x = lo + ((hi - lo) * i) / numSamples;
      const px = xToPixel(x);
      const py = fToPixel(f(x));
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // Color regions above/below zero
    // f(x) > 0: green tint, f(x) < 0: red tint
    for (let i = 0; i < numSamples; i++) {
      const x0 = lo + ((hi - lo) * i) / numSamples;
      const x1 = lo + ((hi - lo) * (i + 1)) / numSamples;
      const px0 = xToPixel(x0);
      const px1 = xToPixel(x1);
      const fv = f((x0 + x1) / 2);
      if (fv > 0) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
        ctx.fillRect(px0, graphTop, px1 - px0, graphBottom - graphTop);
      } else if (fv < 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
        ctx.fillRect(px0, graphTop, px1 - px0, graphBottom - graphTop);
      }
    }

    // Phase line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, phaseY);
    ctx.lineTo(w - 50, phaseY);
    ctx.stroke();

    // Tick marks on phase line
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    const tickStep = Math.ceil((hi - lo) / 10) || 1;
    for (
      let v = Math.ceil(lo);
      v <= Math.floor(hi);
      v += tickStep > 0 ? tickStep : 1
    ) {
      const px = xToPixel(v);
      ctx.beginPath();
      ctx.moveTo(px, phaseY - 5);
      ctx.lineTo(px, phaseY + 5);
      ctx.stroke();
      ctx.fillText(v.toString(), px, phaseY + 18);
    }

    // Phase line label
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Phase Line', 55, phaseY - 25);

    // Flow arrows on phase line
    const arrowCount = 40;
    for (let i = 0; i <= arrowCount; i++) {
      const x = lo + ((hi - lo) * i) / arrowCount;
      const fv = f(x);
      const px = xToPixel(x);

      // Skip near equilibria
      const equilibria = findEquilibria(f, range);
      const nearEq = equilibria.some((eq) => Math.abs(x - eq.x) < (hi - lo) / 60);
      if (nearEq) continue;

      const arrowLen = 8;
      const dir = fv > 0 ? 1 : fv < 0 ? -1 : 0;
      if (dir === 0) continue;

      ctx.strokeStyle = fv > 0 ? 'rgba(34, 197, 94, 0.6)' : 'rgba(239, 68, 68, 0.6)';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(px - dir * arrowLen, phaseY);
      ctx.lineTo(px + dir * arrowLen, phaseY);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(px + dir * arrowLen, phaseY);
      ctx.lineTo(px + dir * arrowLen - dir * 4, phaseY - 3);
      ctx.lineTo(px + dir * arrowLen - dir * 4, phaseY + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Draw equilibria on both graph and phase line
    const equilibria = findEquilibria(f, range);
    equilibria.forEach((eq) => {
      const px = xToPixel(eq.x);

      // On graph: vertical dashed line
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, graphTop);
      ctx.lineTo(px, phaseY + 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // On phase line: equilibrium point
      const radius = 7;
      if (eq.type === 'stable') {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(px, phaseY, radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (eq.type === 'unstable') {
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, phaseY, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Semi-stable: half filled
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(px, phaseY, radius, -Math.PI / 2, Math.PI / 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, phaseY, radius, Math.PI / 2, (3 * Math.PI) / 2);
        ctx.stroke();
      }

      // Label
      ctx.fillStyle =
        eq.type === 'stable'
          ? '#22d3ee'
          : eq.type === 'unstable'
            ? '#f87171'
            : '#fbbf24';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, eq.type, px, phaseY + 32);
      fillMathText(ctx, `x=${eq.x.toFixed(2)}`, px, phaseY + 44);
    });

    // Draw particles on phase line
    const particles = particlesRef.current;
    particles.forEach((x) => {
      if (x < lo - 1 || x > hi + 1) return;
      const px = xToPixel(x);
      ctx.fillStyle = '#e2e8f0';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(px, phaseY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Legend
    const legendY = h - 20;
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(60, legendY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText('Stable', 70, legendY + 4);

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(150, legendY, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f87171';
    ctx.fillText('Unstable', 160, legendY + 4);

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(250, legendY, 5, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(250, legendY, 5, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('Semi-stable', 260, legendY + 4);

    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(370, legendY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText('Particle', 380, legendY + 4);
  }, [preset, findEquilibria]);

  // Animation loop
  useEffect(() => {
    const { f, range } = preset;
    const [lo, hi] = range;

    const step = () => {
      if (isRunning) {
        const dt = 0.015;
        particlesRef.current = particlesRef.current.map((x) => {
          const newX = x + f(x) * dt;
          // Clamp to range with small margin
          return Math.max(lo - 0.5, Math.min(hi + 0.5, newX));
        });
      }
      draw();
      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [preset, isRunning, draw]);

  const handleReset = () => {
    initParticles(preset.range);
  };

  return (
    <div>
      <div className="flex justify-center mb-4">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="rounded-lg border border-gray-700 max-w-full"
          style={{ maxWidth: CANVAS_WIDTH }}
        />
      </div>

      <div className="rounded-lg border border-gray-700 bg-gray-900/50 p-4 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Select f(x)
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {PRESETS.map((p, i) => (
              <ToggleButton
                pressed={i === presetIndex}
                onPressedChange={() => setPresetIndex(i)}
                tone="blue"
                size="default"
                key={i}
                className="font-mono"
              >
                <MathText>{p.label}</MathText>
              </ToggleButton>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-1"><MathText>{preset.description}</MathText></p>
        </div>

        <div className="flex items-center gap-4">
          <ActionButton primary tone="blue" size="default" onClick={() => setIsRunning(!isRunning)}>
            {isRunning ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset Particles
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
