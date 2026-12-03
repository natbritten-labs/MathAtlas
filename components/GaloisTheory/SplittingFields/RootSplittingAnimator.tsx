'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface ComplexRoot {
  re: number;
  im: number;
  label: string;
}

interface FactorizationStep {
  adjoinedRoot: string;
  fieldName: string;
  degree: number;
  factorization: string;
}

interface PolynomialPreset {
  id: string;
  title: string;
  latex: string;
  roots: ComplexRoot[];
  steps: FactorizationStep[];
}

const PRESETS: PolynomialPreset[] = [
  {
    id: 'x2-2',
    title: 'x² - 2',
    latex: 'x² - 2',
    roots: [
      { re: 1.414, im: 0, label: '√2' },
      { re: -1.414, im: 0, label: '-√2' },
    ],
    steps: [
      {
        adjoinedRoot: '√2',
        fieldName: 'Q(√2)',
        degree: 2,
        factorization: '(x - √2)(x + √2)',
      },
    ],
  },
  {
    id: 'x3-2',
    title: 'x³ - 2',
    latex: 'x³ - 2',
    roots: [
      { re: 1.26, im: 0, label: '∛2' },
      { re: -0.63, im: 1.091, label: 'ω·∛2' },
      { re: -0.63, im: -1.091, label: 'ω²∛2' },
    ],
    steps: [
      {
        adjoinedRoot: '∛2',
        fieldName: 'Q(∛2)',
        degree: 3,
        factorization: '(x - ∛2)(x² + ∛2x + ∛4)',
      },
      {
        adjoinedRoot: 'ω',
        fieldName: 'Q(∛2, ω)',
        degree: 6,
        factorization: '(x - ∛2)(x - ω·∛2)(x - ω²∛2)',
      },
    ],
  },
  {
    id: 'x4-1',
    title: 'x⁴ - 1',
    latex: 'x⁴ - 1',
    roots: [
      { re: 1, im: 0, label: '1' },
      { re: 0, im: 1, label: 'i' },
      { re: -1, im: 0, label: '-1' },
      { re: 0, im: -1, label: '-i' },
    ],
    steps: [
      {
        adjoinedRoot: 'i',
        fieldName: 'Q(i)',
        degree: 2,
        factorization: '(x - 1)(x + 1)(x - i)(x + i)',
      },
    ],
  },
  {
    id: 'x4-5x2+6',
    title: 'x⁴ - 5x² + 6',
    latex: 'x⁴ - 5x² + 6',
    roots: [
      { re: 1.414, im: 0, label: '√2' },
      { re: -1.414, im: 0, label: '-√2' },
      { re: 1.732, im: 0, label: '√3' },
      { re: -1.732, im: 0, label: '-√3' },
    ],
    steps: [
      {
        adjoinedRoot: '√2',
        fieldName: 'Q(√2)',
        degree: 2,
        factorization: '(x - √2)(x + √2)(x² - 3)',
      },
      {
        adjoinedRoot: '√3',
        fieldName: 'Q(√2, √3)',
        degree: 4,
        factorization: '(x - √2)(x + √2)(x - √3)(x + √3)',
      },
    ],
  },
];

export function RootSplittingAnimator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [presetIdx, setPresetIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [animatingRoot, setAnimatingRoot] = useState<number | null>(null);
  const animProgress = useRef(1);
  const animStart = useRef(0);

  const preset = PRESETS[presetIdx];

  // How many roots are visible at the current step
  const visibleRoots = (() => {
    if (step === 0) return 0;
    // For each step, determine which roots appear
    // Step 1 shows roots for first step, etc.
    if (preset.id === 'x2-2') return step >= 1 ? 2 : 0;
    if (preset.id === 'x3-2') {
      if (step >= 2) return 3;
      if (step >= 1) return 1;
      return 0;
    }
    if (preset.id === 'x4-1') return step >= 1 ? 4 : 0;
    if (preset.id === 'x4-5x2+6') {
      if (step >= 2) return 4;
      if (step >= 1) return 2;
      return 0;
    }
    return Math.min(step, preset.roots.length);
  })();

  const maxSteps = preset.steps.length;

  const handleStep = useCallback(() => {
    if (step < maxSteps) {
      const nextStep = step + 1;
      setStep(nextStep);
      setAnimatingRoot(nextStep);
      animProgress.current = 0;
      animStart.current = performance.now();
    }
  }, [step, maxSteps]);

  const handleReset = useCallback(() => {
    setStep(0);
    setAnimatingRoot(null);
    animProgress.current = 1;
  }, []);

  useEffect(() => {
    setStep(0);
    setAnimatingRoot(null);
    animProgress.current = 1;
  }, [presetIdx]);

  // Canvas drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function draw(now: number) {
      if (!ctx || !canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      // Detect dark mode
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
      ctx.fillRect(0, 0, w, h);

      // Complex plane setup
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) / 5;

      // Axes
      ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();

      // Axis labels
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
      ctx.textAlign = 'center';
      ctx.fillText('Re', w - 16, cy - 6);
      ctx.fillText('Im', cx + 14, 14);

      // Grid marks
      for (let v = -2; v <= 2; v++) {
        if (v === 0) continue;
        const px = cx + v * scale;
        const py = cy - v * scale;
        ctx.fillStyle = isDark ? '#4b5563' : '#d1d5db';
        ctx.fillText(String(v), px, cy + 14);
        ctx.fillText(String(v) + 'i', cx + 14, py + 3);
      }

      // Update animation
      if (animProgress.current < 1) {
        const elapsed = now - animStart.current;
        animProgress.current = Math.min(1, elapsed / 500);
      }

      // Draw unit circle (faint)
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw visible roots
      const roots = preset.roots;
      for (let i = 0; i < roots.length; i++) {
        if (i >= visibleRoots) break;
        const root = roots[i];
        const px = cx + root.re * scale;
        const py = cy - root.im * scale;

        // Determine if this root is newly appearing
        const isNew = animatingRoot !== null && animProgress.current < 1 && i >= visibleRoots - (
          preset.id === 'x3-2' && step === 2 ? 2 :
          preset.id === 'x4-5x2+6' && step === 2 ? 2 :
          preset.id === 'x4-1' ? 4 :
          preset.id === 'x2-2' ? 2 : 1
        );
        const rootAlpha = isNew ? animProgress.current : 1;

        ctx.globalAlpha = rootAlpha;

        // Glow
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, 20);
        gradient.addColorStop(0, '#8b5cf640');
        gradient.addColorStop(1, '#8b5cf600');
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Dot
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#8b5cf6';
        ctx.fill();
        ctx.strokeStyle = isDark ? '#e5e7eb' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#d1d5db' : '#4b5563';
        ctx.textAlign = 'center';
        ctx.fillText(root.label, px, py - 14);

        ctx.globalAlpha = 1;
      }

      animRef.current = requestAnimationFrame(draw);
    }

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [preset, step, visibleRoots, animatingRoot]);

  const currentStepData = step > 0 ? preset.steps[step - 1] : null;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => setPresetIdx(i)}
              key={p.id}
            >
              {p.title}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Polynomial: <span className="font-mono font-semibold text-module">{preset.latex}</span>
        </p>
      </div>

      <div className="flex flex-col md:flex-row">
        {/* Complex plane */}
        <div className="flex-1 min-w-0">
          <canvas
            ref={canvasRef}
            className="w-full"
            style={{ height: 320 }}
          />
        </div>

        {/* Field tower */}
        <div className="w-full md:w-64 border-t md:border-t-0 md:border-l border-border p-4">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Field Tower
          </h4>
          <div className="space-y-0">
            {/* Show tower from top to bottom */}
            {preset.steps
              .slice(0, step)
              .reverse()
              .map((s, i) => (
                <div key={i}>
                  <div className="flex items-center gap-2 py-2">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <span className="text-sm font-mono text-module">
                      {s.fieldName}
                    </span>
                    <span className="text-[10px] text-muted-foreground ml-auto">
                      deg {s.degree}
                    </span>
                  </div>
                  <div className="ml-1 border-l-2 border-primary/30 h-4" />
                </div>
              ))}
            <div className="flex items-center gap-2 py-2">
              <div className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-500" />
              <span className="text-sm font-mono text-muted-foreground">Q</span>
              <span className="text-[10px] text-muted-foreground ml-auto">
                deg 1
              </span>
            </div>
          </div>

          {/* Factorization status */}
          {currentStepData && (
            <div className="mt-4 pt-3 border-t border-border">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Factorization
              </h4>
              <p className="text-xs font-mono text-foreground/80 leading-relaxed break-all">
                {currentStepData.factorization}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border flex items-center gap-3">
        <ActionButton primary size="default" onClick={handleStep} disabled={step >= maxSteps}>
          {step === 0 ? 'Adjoin First Root' : step < maxSteps ? 'Adjoin Next Root' : 'Fully Split'}
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
        <span className="text-xs text-muted-foreground ml-auto">
          Step {step} / {maxSteps}
        </span>
      </div>
    </div>
  );
}
