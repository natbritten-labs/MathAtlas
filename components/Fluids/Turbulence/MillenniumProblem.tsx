'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const WIDTH = 700;
const HEIGHT = 350;
const HALF_W = WIDTH / 2;

interface Step {
  title: string;
  equation: string;
  description: string;
}

const STEPS: Step[] = [
  {
    title: 'Given smooth initial conditions...',
    equation: 'v(x, 0) = v\u2080(x) \u2208 C^\u221E',
    description:
      'Start with an infinitely smooth (no sharp corners) initial velocity field v\u2080 that satisfies the incompressibility condition \u2207\u00B7v = 0.',
  },
  {
    title: 'Does the solution remain smooth for all time?',
    equation:
      '\u2202v/\u2202t + (v\u00B7\u2207)v = \u2212\u2207p + \u03BD\u2207\u00B2v',
    description:
      'The Navier-Stokes equations govern the evolution. The question is whether the velocity field can develop a singularity \u2014 a point where the speed or its derivatives blow up to infinity in finite time.',
  },
  {
    title: 'In 2D: YES (proven)',
    equation: 'sup |v(x,t)| < \u221E  for all t > 0',
    description:
      'Ladyzhenskaya (1969) proved that in two dimensions, smooth initial data always produce smooth solutions for all time. The vortex-stretching mechanism that could create singularities does not exist in 2D.',
  },
  {
    title: 'In 3D: UNKNOWN',
    equation: 'sup |\u03C9(x,t)| \u2192 \u221E  ???',
    description:
      'In three dimensions, vortex tubes can stretch and intensify. Whether this stretching can produce an infinite-speed singularity in finite time is unknown. Proving existence and smoothness (or finding a counterexample) is worth $1,000,000.',
  },
];

/**
 * Millennium Prize Problem visualization.
 *
 * Shows 2D (solved) vs 3D (unknown) Navier-Stokes regularity side by side.
 * The 2D side maintains smooth flow; the 3D side develops increasingly
 * sharp gradients (potential blow-up). A step-through explanation walks
 * through the problem statement.
 */
export function MillenniumProblem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [step, setStep] = useState(0);
  const [activeTab, setActiveTab] = useState<'2d' | '3d'>('2d');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Split line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(HALF_W, 0);
    ctx.lineTo(HALF_W, HEIGHT);
    ctx.stroke();

    // Panel labels
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';

    // 2D label
    ctx.fillStyle = activeTab === '2d' ? '#22c55e' : '#475569';
    ctx.fillText('2D \u2014 Solved', HALF_W / 2, 24);
    ctx.font = '10px monospace';
    ctx.fillStyle = activeTab === '2d' ? '#4ade80' : '#64748b';
    ctx.fillText('Global existence proven', HALF_W / 2, 38);

    // 3D label
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = activeTab === '3d' ? '#ef4444' : '#475569';
    ctx.fillText('3D \u2014 Unknown', HALF_W + HALF_W / 2, 24);
    ctx.font = '10px monospace';
    ctx.fillStyle = activeTab === '3d' ? '#f87171' : '#64748b';
    ctx.fillText('$1,000,000 prize', HALF_W + HALF_W / 2, 38);

    // Active panel highlight
    if (activeTab === '2d') {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, HALF_W - 4, HEIGHT - 4);
    } else {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(HALF_W + 2, 2, HALF_W - 4, HEIGHT - 4);
    }

    // === LEFT PANEL: 2D smooth flow ===
    // Draw a smooth, gentle flow field that stays smooth forever
    const gridSize2D = 28;
    const startY2D = 55;
    const area2DW = HALF_W - 20;
    const area2DH = HEIGHT - startY2D - 15;
    const cols2D = Math.floor(area2DW / gridSize2D);
    const rows2D = Math.floor(area2DH / gridSize2D);

    for (let row = 0; row < rows2D; row++) {
      for (let col = 0; col < cols2D; col++) {
        const x = 10 + col * gridSize2D + gridSize2D / 2;
        const y = startY2D + row * gridSize2D + gridSize2D / 2;
        const nx = col / cols2D;
        const ny = row / rows2D;

        // Smooth 2D flow: always remains smooth, gentle oscillations
        const vx2d =
          Math.sin(ny * Math.PI * 2 + t * 0.3) * 0.6 +
          Math.cos((nx + ny) * Math.PI + t * 0.2) * 0.3;
        const vy2d =
          Math.cos(nx * Math.PI * 2 - t * 0.25) * 0.5 +
          Math.sin((nx - ny) * Math.PI + t * 0.15) * 0.25;

        const speed = Math.sqrt(vx2d * vx2d + vy2d * vy2d);
        const angle = Math.atan2(vy2d, vx2d);
        const arrowLen = Math.min(speed * 12, gridSize2D * 0.4);

        // Color based on speed (green palette for 2D solved)
        const intensity = Math.min(speed / 1.2, 1);
        const green = Math.floor(120 + intensity * 135);
        const blue = Math.floor(80 * (1 - intensity));
        const alpha = 0.4 + intensity * 0.4;

        ctx.strokeStyle = `rgba(50, ${green}, ${blue}, ${alpha})`;
        ctx.fillStyle = `rgba(50, ${green}, ${blue}, ${alpha})`;
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        ctx.moveTo(x - Math.cos(angle) * arrowLen * 0.5, y - Math.sin(angle) * arrowLen * 0.5);
        ctx.lineTo(x + Math.cos(angle) * arrowLen * 0.5, y + Math.sin(angle) * arrowLen * 0.5);
        ctx.stroke();

        // Arrowhead
        const tipX = x + Math.cos(angle) * arrowLen * 0.5;
        const tipY = y + Math.sin(angle) * arrowLen * 0.5;
        const headLen = 3;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX - headLen * Math.cos(angle - 0.5),
          tipY - headLen * Math.sin(angle - 0.5)
        );
        ctx.lineTo(
          tipX - headLen * Math.cos(angle + 0.5),
          tipY - headLen * Math.sin(angle + 0.5)
        );
        ctx.closePath();
        ctx.fill();
      }
    }

    // 2D smoothness indicator
    ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('\u2713 Smooth for all t', 10, HEIGHT - 8);

    // === RIGHT PANEL: 3D with potential blow-up ===
    // Show vortex tubes that stretch and intensify over time
    const centerX3D = HALF_W + HALF_W / 2;
    const centerY3D = HEIGHT / 2 + 15;

    // Time-based intensification for the 3D side
    // Cycle the intensity to show the "blow-up" process
    const blowUpCycle = (t * 0.15) % (Math.PI * 2);
    const intensity3D = 0.3 + 0.7 * Math.pow(Math.abs(Math.sin(blowUpCycle)), 2);
    const sharpness = 1 + intensity3D * 4; // gradient sharpness

    // Draw vortex tubes that stretch and intensify
    const tubeCount = 5;
    for (let i = 0; i < tubeCount; i++) {
      const angle0 = (i / tubeCount) * Math.PI * 2 + t * 0.2;
      const radius = 40 + i * 15;

      // As intensity grows, tubes stretch and thin
      const stretchFactor = 1 + intensity3D * 2;
      const thinFactor = 1 / (1 + intensity3D * 1.5);

      ctx.lineWidth = Math.max(0.5, 3 * thinFactor);

      // Color intensifies with blow-up
      const red = Math.floor(150 + intensity3D * 105);
      const green = Math.floor(60 * (1 - intensity3D));
      const alpha = 0.3 + intensity3D * 0.5;

      ctx.strokeStyle = `rgba(${red}, ${green}, 50, ${alpha})`;

      // Draw elongated vortex spiral
      ctx.beginPath();
      const segments = 80;
      for (let j = 0; j <= segments; j++) {
        const frac = j / segments;
        const theta = angle0 + frac * Math.PI * 2 * stretchFactor;
        const r =
          radius * (1 - frac * 0.3) * (0.6 + 0.4 * Math.cos(frac * Math.PI * 4 * sharpness));
        const px = centerX3D + r * Math.cos(theta) * (0.7 + 0.3 * Math.cos(t * 0.5));
        const py = centerY3D + r * Math.sin(theta) * (0.7 + 0.3 * Math.sin(t * 0.5));

        if (j === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Draw a central region showing gradient concentration
    const gradientRadius = 20 + 30 * intensity3D;
    const gradient = ctx.createRadialGradient(
      centerX3D,
      centerY3D,
      0,
      centerX3D,
      centerY3D,
      gradientRadius
    );
    gradient.addColorStop(0, `rgba(255, ${Math.floor(100 * (1 - intensity3D))}, 50, ${0.3 + intensity3D * 0.5})`);
    gradient.addColorStop(0.5, `rgba(200, 50, 30, ${0.1 + intensity3D * 0.2})`);
    gradient.addColorStop(1, 'rgba(100, 20, 20, 0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(centerX3D, centerY3D, gradientRadius, 0, Math.PI * 2);
    ctx.fill();

    // Vorticity magnitude indicator
    const omegaVal = (1 + intensity3D * 50).toFixed(0);
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(239, 68, 68, ${0.5 + intensity3D * 0.5})`;
    ctx.fillText(`|\u03C9| = ${omegaVal}`, centerX3D, centerY3D - gradientRadius - 8);

    // 3D blow-up indicator
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f87171';
    ctx.fillText('? Singularity in finite time?', HALF_W + 10, HEIGHT - 8);

    // Step equation display at bottom of canvas
    if (step >= 0 && step < STEPS.length) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      const eqBoxY = HEIGHT - 55;
      const eqBoxW = WIDTH - 20;
      ctx.fillRect(10, eqBoxY, eqBoxW, 40);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(10, eqBoxY, eqBoxW, 40);

      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      fillMathText(ctx, STEPS[step].equation, WIDTH / 2, eqBoxY + 24);
    }
  }, [step, activeTab]);

  useEffect(() => {
    const loop = () => {
      timeRef.current += 0.016;
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const handlePrevStep = useCallback(() => {
    setStep((s) => Math.max(0, s - 1));
  }, []);

  const handleNextStep = useCallback(() => {
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* Tab selector */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('2d')}
          className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === '2d'
              ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-b-2 border-green-500'
              : 'text-muted-foreground hover:bg-muted/50'
          }`}
        >
          2D &mdash; Solved (Smooth forever)
        </button>
        <button
          onClick={() => setActiveTab('3d')}
          className={`flex-1 px-4 py-2.5 text-sm font-medium transition-colors ${
            activeTab === '3d'
              ? 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border-b-2 border-red-500'
              : 'text-muted-foreground hover:bg-muted/50'
          }`}
        >
          3D &mdash; Unknown (Possible blow-up)
        </button>
      </div>

      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      {/* Step-through explanation */}
      <div className="p-4 border-t border-border space-y-3">
        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-2">
          {STEPS.map((_, i) => (
            <button
              key={i}
              onClick={() => setStep(i)}
              className={`w-7 h-7 rounded-full text-xs font-bold transition-colors ${
                i === step
                  ? 'bg-primary text-primary-foreground'
                  : i < step
                  ? 'bg-blue-200 dark:bg-blue-800 text-module'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {/* Step content */}
        <div className="min-h-[60px]">
          <h4 className="text-sm font-semibold text-foreground mb-1">
            Step {step + 1}: {STEPS[step].title}
          </h4>
          <p className="text-sm text-foreground/80">
            {STEPS[step].description}
          </p>
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center justify-between">
          <ActionButton
            onClick={handlePrevStep}
            size="default"
            disabled={step === 0}
            className="gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Previous
          </ActionButton>
          <span className="text-xs text-muted-foreground font-mono">
            {step + 1} / {STEPS.length}
          </span>
          <ActionButton
            onClick={handleNextStep}
            size="default"
            disabled={step === STEPS.length - 1}
            className="gap-1"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
