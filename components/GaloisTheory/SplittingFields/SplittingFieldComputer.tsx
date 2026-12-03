'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface ComplexRoot {
  re: number;
  im: number;
  label: string;
  conjugateGroup: number; // roots in same group are connected by symmetry lines
}

interface SplittingStep {
  adjoinedLabel: string;
  fieldAfter: string;
  degreeAfter: number;
  factorizationBefore: string;
  factorizationAfter: string;
  newRootsCount: number;
}

interface Polynomial {
  id: string;
  display: string;
  degree: number;
  roots: ComplexRoot[];
  steps: SplittingStep[];
  splittingField: string;
  totalDegree: number;
  basisElements: string[];
}

const POLYNOMIALS: Polynomial[] = [
  {
    id: 'x2-3',
    display: 'x² - 3',
    degree: 2,
    roots: [
      { re: 1.732, im: 0, label: '√3', conjugateGroup: 0 },
      { re: -1.732, im: 0, label: '-√3', conjugateGroup: 0 },
    ],
    steps: [
      {
        adjoinedLabel: '√3',
        fieldAfter: 'Q(√3)',
        degreeAfter: 2,
        factorizationBefore: 'x² - 3 (irreducible over Q)',
        factorizationAfter: '(x - √3)(x + √3)',
        newRootsCount: 2,
      },
    ],
    splittingField: 'Q(√3)',
    totalDegree: 2,
    basisElements: ['1', '√3'],
  },
  {
    id: 'x3-2',
    display: 'x³ - 2',
    degree: 3,
    roots: [
      { re: 1.26, im: 0, label: '∛2', conjugateGroup: 0 },
      { re: -0.63, im: 1.091, label: 'ω·∛2', conjugateGroup: 0 },
      { re: -0.63, im: -1.091, label: 'ω²∛2', conjugateGroup: 0 },
    ],
    steps: [
      {
        adjoinedLabel: '∛2',
        fieldAfter: 'Q(∛2)',
        degreeAfter: 3,
        factorizationBefore: 'x³ - 2 (irreducible over Q)',
        factorizationAfter: '(x - ∛2)(x² + ∛2x + ∛4)',
        newRootsCount: 1,
      },
      {
        adjoinedLabel: 'ω (primitive 3rd root of unity)',
        fieldAfter: 'Q(∛2, ω)',
        degreeAfter: 6,
        factorizationBefore: 'x² + ∛2x + ∛4 (irred. over Q(∛2))',
        factorizationAfter: '(x - ∛2)(x - ω·∛2)(x - ω²∛2)',
        newRootsCount: 2,
      },
    ],
    splittingField: 'Q(∛2, ω)',
    totalDegree: 6,
    basisElements: ['1', '∛2', '∛4', 'ω', 'ω·∛2', 'ω·∛4'],
  },
  {
    id: 'x4-2',
    display: 'x⁴ - 2',
    degree: 4,
    roots: [
      { re: 1.189, im: 0, label: '∜2', conjugateGroup: 0 },
      { re: -1.189, im: 0, label: '-∜2', conjugateGroup: 0 },
      { re: 0, im: 1.189, label: 'i·∜2', conjugateGroup: 1 },
      { re: 0, im: -1.189, label: '-i·∜2', conjugateGroup: 1 },
    ],
    steps: [
      {
        adjoinedLabel: '∜2',
        fieldAfter: 'Q(∜2)',
        degreeAfter: 4,
        factorizationBefore: 'x⁴ - 2 (irreducible over Q)',
        factorizationAfter: '(x - ∜2)(x + ∜2)(x² + √2)',
        newRootsCount: 2,
      },
      {
        adjoinedLabel: 'i',
        fieldAfter: 'Q(∜2, i)',
        degreeAfter: 8,
        factorizationBefore: 'x² + √2 (irred. over Q(∜2))',
        factorizationAfter: '(x - ∜2)(x + ∜2)(x - i·∜2)(x + i·∜2)',
        newRootsCount: 2,
      },
    ],
    splittingField: 'Q(∜2, i)',
    totalDegree: 8,
    basisElements: ['1', '∜2', '√2', '∜8', 'i', 'i·∜2', 'i·√2', 'i·∜8'],
  },
  {
    id: 'x4-5x2+6',
    display: 'x⁴ - 5x² + 6',
    degree: 4,
    roots: [
      { re: 1.414, im: 0, label: '√2', conjugateGroup: 0 },
      { re: -1.414, im: 0, label: '-√2', conjugateGroup: 0 },
      { re: 1.732, im: 0, label: '√3', conjugateGroup: 1 },
      { re: -1.732, im: 0, label: '-√3', conjugateGroup: 1 },
    ],
    steps: [
      {
        adjoinedLabel: '√2',
        fieldAfter: 'Q(√2)',
        degreeAfter: 2,
        factorizationBefore: '(x² - 2)(x² - 3) over Q',
        factorizationAfter: '(x - √2)(x + √2)(x² - 3)',
        newRootsCount: 2,
      },
      {
        adjoinedLabel: '√3',
        fieldAfter: 'Q(√2, √3)',
        degreeAfter: 4,
        factorizationBefore: 'x² - 3 (irred. over Q(√2))',
        factorizationAfter: '(x - √2)(x + √2)(x - √3)(x + √3)',
        newRootsCount: 2,
      },
    ],
    splittingField: 'Q(√2, √3)',
    totalDegree: 4,
    basisElements: ['1', '√2', '√3', '√6'],
  },
  {
    id: 'x5-1',
    display: 'x⁵ - 1',
    degree: 5,
    roots: [
      { re: 1, im: 0, label: '1', conjugateGroup: 0 },
      { re: 0.309, im: 0.951, label: 'ζ', conjugateGroup: 1 },
      { re: -0.809, im: 0.588, label: 'ζ²', conjugateGroup: 1 },
      { re: -0.809, im: -0.588, label: 'ζ³', conjugateGroup: 1 },
      { re: 0.309, im: -0.951, label: 'ζ⁴', conjugateGroup: 1 },
    ],
    steps: [
      {
        adjoinedLabel: 'ζ = e^(2πi/5)',
        fieldAfter: 'Q(ζ)',
        degreeAfter: 4,
        factorizationBefore: '(x - 1)(x⁴ + x³ + x² + x + 1) over Q',
        factorizationAfter: '(x - 1)(x - ζ)(x - ζ²)(x - ζ³)(x - ζ⁴)',
        newRootsCount: 4,
      },
    ],
    splittingField: 'Q(ζ₅)',
    totalDegree: 4,
    basisElements: ['1', 'ζ', 'ζ²', 'ζ³'],
  },
];

const CONJUGATE_COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#10b981'];

export function SplittingFieldComputer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [polyIdx, setPolyIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const poly = POLYNOMIALS[polyIdx];
  const maxSteps = poly.steps.length;

  // How many roots are visible
  const visibleRoots = (() => {
    let count = 0;
    for (let s = 0; s < currentStep && s < poly.steps.length; s++) {
      count += poly.steps[s].newRootsCount;
    }
    return count;
  })();

  const handleNext = useCallback(() => {
    if (currentStep < maxSteps) {
      setCurrentStep((s) => s + 1);
    }
  }, [currentStep, maxSteps]);

  const handleReset = useCallback(() => {
    setCurrentStep(0);
  }, []);

  useEffect(() => {
    setCurrentStep(0);
  }, [polyIdx]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function draw() {
      if (!ctx || !canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
      ctx.fillRect(0, 0, w, h);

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

      // Unit circle
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Group roots by conjugateGroup for symmetry lines
      const groupMap = new Map<number, number[]>();
      for (let i = 0; i < visibleRoots && i < poly.roots.length; i++) {
        const root = poly.roots[i];
        if (!groupMap.has(root.conjugateGroup)) {
          groupMap.set(root.conjugateGroup, []);
        }
        groupMap.get(root.conjugateGroup)!.push(i);
      }

      // Draw symmetry lines between conjugate roots
      groupMap.forEach((indices, group) => {
        if (indices.length < 2) return;
        const color = CONJUGATE_COLORS[group % CONJUGATE_COLORS.length];
        ctx.strokeStyle = color + '50';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);

        for (let i = 0; i < indices.length; i++) {
          for (let j = i + 1; j < indices.length; j++) {
            const r1 = poly.roots[indices[i]];
            const r2 = poly.roots[indices[j]];
            ctx.beginPath();
            ctx.moveTo(cx + r1.re * scale, cy - r1.im * scale);
            ctx.lineTo(cx + r2.re * scale, cy - r2.im * scale);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      });

      // Draw visible roots
      for (let i = 0; i < visibleRoots && i < poly.roots.length; i++) {
        const root = poly.roots[i];
        const px = cx + root.re * scale;
        const py = cy - root.im * scale;
        const color = CONJUGATE_COLORS[root.conjugateGroup % CONJUGATE_COLORS.length];

        // Glow
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, 20);
        gradient.addColorStop(0, color + '40');
        gradient.addColorStop(1, color + '00');
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Filled circle
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = isDark ? '#e5e7eb' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#d1d5db' : '#4b5563';
        ctx.textAlign = 'center';
        ctx.fillText(root.label, px, py - 14);
      }

      // Draw not-yet-visible roots as faint outlines
      for (let i = visibleRoots; i < poly.roots.length; i++) {
        const root = poly.roots[i];
        const px = cx + root.re * scale;
        const py = cy - root.im * scale;

        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? '#374151' : '#d1d5db';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      animRef.current = requestAnimationFrame(draw);
    }

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [poly, visibleRoots]);

  const isComplete = currentStep >= maxSteps;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Polynomial selector */}
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {POLYNOMIALS.map((p, i) => (
            <ToggleButton pressed={i === polyIdx} onPressedChange={() => setPolyIdx(i)} key={p.id}>
              {p.display}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Degree {poly.degree} polynomial — select to compute its splitting field step by step
        </p>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Canvas */}
        <div className="flex-1 min-w-0">
          <canvas
            ref={canvasRef}
            className="w-full"
            style={{ height: 340 }}
          />
        </div>

        {/* Step-by-step info */}
        <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-border p-4 overflow-y-auto" style={{ maxHeight: 340 }}>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Factorization Tree
          </h4>

          {/* Steps */}
          <div className="space-y-3">
            {poly.steps.map((s, i) => {
              const isDone = i < currentStep;
              const isCurrent = i === currentStep - 1;
              return (
                <div
                  key={i}
                  className={`rounded-lg border p-3 text-xs transition-colors ${
                    isCurrent
                      ? 'border-purple-400 dark:border-purple-600 bg-primary/10'
                      : isDone
                      ? 'border-border bg-gray-50 dark:bg-gray-700/50'
                      : 'border-border bg-card opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isDone
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-gray-200 dark:bg-gray-600 text-muted-foreground'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="font-semibold text-foreground/80">
                      Adjoin <MathText>{s.adjoinedLabel}</MathText>
                    </span>
                  </div>
                  {isDone && (
                    <>
                      <p className="font-mono text-muted-foreground mb-1 leading-relaxed break-all">
                        {s.factorizationBefore}
                      </p>
                      <p className="font-mono text-module leading-relaxed break-all">
                        {s.factorizationAfter}
                      </p>
                      <p className="text-muted-foreground mt-1">
                        Field: <span className="font-mono text-module">{s.fieldAfter}</span>{' '}
                        (degree {s.degreeAfter})
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Final result */}
          {isComplete && (
            <div className="mt-4 pt-3 border-t border-border">
              <h4 className="text-xs font-semibold text-module uppercase tracking-wide mb-2">
                Result
              </h4>
              <div className="space-y-2 text-xs">
                <p className="text-foreground/80">
                  Splitting field:{' '}
                  <span className="font-mono font-semibold text-module">
                    {poly.splittingField}
                  </span>
                </p>
                <p className="text-foreground/80">
                  Degree over Q:{' '}
                  <span className="font-mono font-semibold">{poly.totalDegree}</span>
                </p>
                <div>
                  <p className="text-muted-foreground mb-1">Basis elements:</p>
                  <div className="flex flex-wrap gap-1">
                    {poly.basisElements.map((b, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 bg-primary/10 text-module rounded font-mono"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="p-4 border-t border-border flex items-center gap-3">
        <ActionButton primary size="default" onClick={handleNext} disabled={isComplete}>
          {currentStep === 0
            ? 'Begin Splitting'
            : isComplete
            ? 'Completely Split'
            : 'Adjoin Next Root'}
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
        <span className="text-xs text-muted-foreground ml-auto">
          Step {currentStep} / {maxSteps}
        </span>
      </div>
    </div>
  );
}
