'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

interface SeparablePreset {
  label: string;
  original: string;
  separated: string;
  integrated: string;
  solution: string;
  g: (x: number) => number;
  h: (y: number) => number;
  solutionCurves: (x: number, C: number) => number | null;
  constants: number[];
}

const PRESETS: SeparablePreset[] = [
  {
    label: 'dy/dx = xy',
    original: 'dy/dx = x \u00B7 y',
    separated: '(1/y) dy = x dx',
    integrated: 'ln|y| = x\u00B2/2 + C',
    solution: 'y = C \u00B7 e^(x\u00B2/2)',
    g: (x) => x,
    h: (y) => y,
    solutionCurves: (x, C) => C * Math.exp((x * x) / 2),
    constants: [-2, -1, -0.5, 0.5, 1, 2],
  },
  {
    label: 'dy/dx = y/x',
    original: 'dy/dx = y / x',
    separated: '(1/y) dy = (1/x) dx',
    integrated: 'ln|y| = ln|x| + C',
    solution: 'y = C \u00B7 x',
    g: (x) => (Math.abs(x) < 0.01 ? NaN : 1 / x),
    h: (y) => y,
    solutionCurves: (x, C) => C * x,
    constants: [-3, -2, -1, -0.5, 0.5, 1, 2, 3],
  },
  {
    label: 'dy/dx = x \u00B7 y\u00B2',
    original: 'dy/dx = x \u00B7 y\u00B2',
    separated: '(1/y\u00B2) dy = x dx',
    integrated: '-1/y = x\u00B2/2 + C',
    solution: 'y = -2 / (x\u00B2 + C)',
    g: (x) => x,
    h: (y) => y * y,
    solutionCurves: (x, C) => {
      const denom = x * x + C;
      if (Math.abs(denom) < 0.05) return null;
      return -2 / denom;
    },
    constants: [-4, -2, -1, 1, 2, 4],
  },
];

export function SeparableEquationDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIndex, setPresetIndex] = useState(0);
  const [step, setStep] = useState(0);
  const progressRef = useRef(0);

  const W = 700;
  const H = 400;

  const preset = PRESETS[presetIndex];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Layout: left side for formulas, right side for plot
    const plotX = 280;
    const plotW = W - plotX - 20;
    const plotY = 30;
    const plotH = H - 60;

    const xRange = [-4, 4];
    const yRange = [-4, 4];

    const toX = (x: number) => plotX + ((x - xRange[0]) / (xRange[1] - xRange[0])) * plotW;
    const toY = (y: number) => plotY + ((yRange[1] - y) / (yRange[1] - yRange[0])) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let x = Math.ceil(xRange[0]); x <= xRange[1]; x++) {
      ctx.beginPath();
      ctx.moveTo(toX(x), plotY);
      ctx.lineTo(toX(x), plotY + plotH);
      ctx.stroke();
    }
    for (let y = Math.ceil(yRange[0]); y <= yRange[1]; y++) {
      ctx.beginPath();
      ctx.moveTo(plotX, toY(y));
      ctx.lineTo(plotX + plotW, toY(y));
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(0), plotY);
    ctx.lineTo(toX(0), plotY + plotH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(plotX, toY(0));
    ctx.lineTo(plotX + plotW, toY(0));
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let x = Math.ceil(xRange[0]); x <= xRange[1]; x++) {
      if (x === 0) continue;
      ctx.fillText(String(x), toX(x), plotY + plotH + 14);
    }
    ctx.textAlign = 'right';
    for (let y = Math.ceil(yRange[0]); y <= yRange[1]; y++) {
      if (y === 0) continue;
      ctx.fillText(String(y), toX(xRange[0]) - 4, toY(y) + 3);
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', plotX + plotW / 2, plotY + plotH + 26);

    // Draw solution family
    const colors = ['#22d3ee', '#38bdf8', '#7dd3fc', '#67e8f9', '#a5f3fc', '#06b6d4'];
    const progress = progressRef.current;

    preset.constants.forEach((C, idx) => {
      const color = colors[idx % colors.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = step >= 3 ? Math.min(1, progress) : 0.15;
      ctx.beginPath();
      let started = false;
      const dx = 0.02;
      for (let x = xRange[0]; x <= xRange[1]; x += dx) {
        const y = preset.solutionCurves(x, C);
        if (y === null || !isFinite(y) || y < yRange[0] - 1 || y > yRange[1] + 1) {
          if (started) {
            ctx.stroke();
            ctx.beginPath();
            started = false;
          }
          continue;
        }
        const cx = toX(x);
        const cy = toY(y);
        if (!started) {
          ctx.moveTo(cx, cy);
          started = true;
        } else {
          ctx.lineTo(cx, cy);
        }
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Formula steps on the left
    const stepY = 60;
    const lineH = 60;

    const steps = [
      { label: 'Original equation', text: preset.original },
      { label: 'Separate variables', text: preset.separated },
      { label: 'Integrate both sides', text: preset.integrated },
      { label: 'General solution', text: preset.solution },
    ];

    steps.forEach((s, i) => {
      const y = stepY + i * lineH;
      const active = i <= step;
      const current = i === step;

      // Step number circle
      ctx.fillStyle = active ? '#0ea5e9' : '#1e293b';
      ctx.beginPath();
      ctx.arc(30, y, 12, 0, Math.PI * 2);
      ctx.fill();
      if (current) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = active ? '#ffffff' : '#475569';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), 30, y + 4);

      // Connecting line
      if (i < steps.length - 1) {
        ctx.strokeStyle = i < step ? '#0ea5e9' : '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(30, y + 14);
        ctx.lineTo(30, y + lineH - 14);
        ctx.stroke();

        // Arrow
        if (i < step) {
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.moveTo(26, y + lineH - 18);
          ctx.lineTo(34, y + lineH - 18);
          ctx.lineTo(30, y + lineH - 13);
          ctx.fill();
        }
      }

      // Label
      ctx.fillStyle = active ? '#94a3b8' : '#334155';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, s.label, 50, y - 6);

      // Formula
      ctx.fillStyle = active ? '#e2e8f0' : '#475569';
      ctx.font = current ? 'bold 14px monospace' : '13px monospace';
      fillMathText(ctx, s.text, 50, y + 12);
    });

    // Plot title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Solution Family', plotX + plotW / 2, plotY - 10);
  }, [presetIndex, step, preset]);

  // Animation for curve fade-in
  useEffect(() => {
    if (step >= 3) {
      progressRef.current = 0;
      let frame: number;
      const animate = () => {
        progressRef.current = Math.min(1, progressRef.current + 0.03);
        draw();
        if (progressRef.current < 1) {
          frame = requestAnimationFrame(animate);
        }
      };
      frame = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(frame);
    } else {
      progressRef.current = 0;
      draw();
    }
  }, [step, draw]);

  // Canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Equation
            </label>
            <select
              value={presetIndex}
              onChange={(e) => {
                setPresetIndex(Number(e.target.value));
                setStep(0);
              }}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <ActionButton
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              size="default"
              disabled={step === 0}
            >
              Back
            </ActionButton>
            <span className="text-sm text-muted-foreground min-w-[60px] text-center">
              Step {step + 1} / 4
            </span>
            <ActionButton
              primary
              tone="blue"
              size="default"
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              disabled={step === 3}
            >
              Next
            </ActionButton>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Step through the separation of variables process. The solution curves on the right
          appear when you reach the final step.
        </p>
      </div>
    </div>
  );
}
