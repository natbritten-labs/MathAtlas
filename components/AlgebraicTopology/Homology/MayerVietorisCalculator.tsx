'use client';

import React, { useState, useRef, useEffect } from 'react';
import { RotateCcw, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface SequenceNode {
  group: string;
  label: string;
  description: string;
}

interface MapArrow {
  label: string;
  description: string;
}

interface MVDecomposition {
  name: string;
  subtitle: string;
  result: string;
  uLabel: string;
  vLabel: string;
  uvLabel: string;
  nodes: SequenceNode[];
  arrows: MapArrow[];
  drawDecomposition: (ctx: CanvasRenderingContext2D, w: number, h: number, step: number) => void;
}

const DECOMPOSITIONS: MVDecomposition[] = [
  {
    name: 'S\u00B9 = U \u222A V',
    subtitle: 'Circle as two overlapping arcs',
    result: 'H\u2081(S\u00B9) = \u2124',
    uLabel: 'U (top arc)',
    vLabel: 'V (bottom arc)',
    uvLabel: 'U \u2229 V (two points)',
    nodes: [
      { group: '0', label: 'H\u2081(U\u2229V)', description: 'H\u2081 of two points = 0' },
      { group: '0', label: 'H\u2081(U)\u2295H\u2081(V)', description: 'Arcs are contractible, so H\u2081 vanishes' },
      { group: '', label: '', description: '' },
      { group: '\u2124\u00B2', label: 'H\u2080(U\u2229V)', description: 'Two points: \u2124 \u2295 \u2124' },
      { group: '\u2124\u00B2', label: 'H\u2080(U)\u2295H\u2080(V)', description: 'Each arc has one component' },
      { group: '\u2124', label: 'H\u2080(S\u00B9)', description: 'Circle is connected' },
    ],
    arrows: [
      { label: '', description: '' },
      { label: '\u2202', description: 'Connecting homomorphism' },
      { label: '', description: '' },
      { label: 'i*', description: 'Inclusion-induced map' },
      { label: 'j*', description: 'Difference map' },
    ],
    drawDecomposition: (ctx, w, h, step) => {
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.28;

      // Full circle outline (faint)
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // U - top arc
      if (step >= 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.font = 'italic 14px serif';
        ctx.fillStyle = '#3b82f6';
        ctx.textAlign = 'center';
        ctx.fillText('U', cx, cy - r - 14);
      }

      // V - bottom arc
      if (step >= 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.15, Math.PI * 0.85);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.font = 'italic 14px serif';
        ctx.fillStyle = '#10b981';
        ctx.textAlign = 'center';
        ctx.fillText('V', cx, cy + r + 22);
      }

      // Intersection points
      if (step >= 2) {
        const px1 = cx + r * Math.cos(-Math.PI * 0.15);
        const py1 = cy + r * Math.sin(-Math.PI * 0.15);
        const px2 = cx + r * Math.cos(-Math.PI * 0.85);
        const py2 = cy + r * Math.sin(-Math.PI * 0.85);

        ctx.beginPath();
        ctx.arc(px1, py1, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px2, py2, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '11px sans-serif';
        ctx.fillStyle = '#e11d48';
        ctx.textAlign = 'center';
        ctx.fillText('U \u2229 V', cx, cy + 6);
      }

      // Result label
      if (step >= 5) {
        ctx.font = 'bold 14px serif';
        ctx.fillStyle = '#e11d48';
        ctx.textAlign = 'center';
        ctx.fillText('H\u2081(S\u00B9) = \u2124', cx, h - 20);
      }
    },
  },
  {
    name: 'S\u00B2 = U \u222A V',
    subtitle: 'Sphere as two hemispheres',
    result: 'H\u2082(S\u00B2) = \u2124',
    uLabel: 'U (north hemisphere)',
    vLabel: 'V (south hemisphere)',
    uvLabel: 'U \u2229 V \u2243 S\u00B9',
    nodes: [
      { group: '\u2124', label: 'H\u2081(U\u2229V)', description: 'H\u2081(S\u00B9) = \u2124' },
      { group: '0', label: 'H\u2081(U)\u2295H\u2081(V)', description: 'Hemispheres are contractible' },
      { group: '0', label: 'H\u2081(S\u00B2)', description: 'No 1-holes in sphere' },
      { group: '\u2124', label: 'H\u2080(U\u2229V)', description: 'Equator is connected' },
      { group: '\u2124\u00B2', label: 'H\u2080(U)\u2295H\u2080(V)', description: 'Two connected hemispheres' },
      { group: '\u2124', label: 'H\u2080(S\u00B2)', description: 'Sphere is connected' },
    ],
    arrows: [
      { label: 'i*', description: 'Inclusion' },
      { label: 'j*', description: 'Difference' },
      { label: '\u2202', description: 'Connecting homomorphism' },
      { label: 'i*', description: 'Inclusion' },
      { label: 'j*', description: 'Difference' },
    ],
    drawDecomposition: (ctx, w, h, step) => {
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.26;

      // Sphere outline
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // North hemisphere (U)
      if (step >= 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI, Math.PI * 2);
        ctx.lineTo(cx + r, cy);
        ctx.ellipse(cx, cy, r, r * 0.25, 0, 0, Math.PI);
        ctx.closePath();
        ctx.fillStyle = 'rgba(59, 130, 246, 0.15)';
        ctx.fill();
        ctx.font = 'italic 14px serif';
        ctx.fillStyle = '#3b82f6';
        ctx.textAlign = 'center';
        ctx.fillText('U', cx, cy - r * 0.5);
      }

      // South hemisphere (V)
      if (step >= 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI);
        ctx.lineTo(cx - r, cy);
        ctx.ellipse(cx, cy, r, r * 0.25, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.fill();
        ctx.font = 'italic 14px serif';
        ctx.fillStyle = '#10b981';
        ctx.textAlign = 'center';
        ctx.fillText('V', cx, cy + r * 0.6);
      }

      // Equator (intersection)
      if (step >= 2) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * 0.25, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.font = '11px sans-serif';
        ctx.fillStyle = '#e11d48';
        ctx.textAlign = 'left';
        ctx.fillText('U\u2229V \u2243 S\u00B9', cx + r + 8, cy + 4);
      }

      if (step >= 5) {
        ctx.font = 'bold 14px serif';
        ctx.fillStyle = '#e11d48';
        ctx.textAlign = 'center';
        ctx.fillText('H\u2082(S\u00B2) = \u2124', cx, h - 20);
      }
    },
  },
  {
    name: 'T\u00B2 = A \u222A B',
    subtitle: 'Torus as two cylinders',
    result: 'H\u2081(T\u00B2) = \u2124 \u2295 \u2124',
    uLabel: 'A (cylinder)',
    vLabel: 'B (cylinder)',
    uvLabel: 'A \u2229 B \u2243 S\u00B9 \u2294 S\u00B9',
    nodes: [
      { group: '\u2124\u00B2', label: 'H\u2081(A\u2229B)', description: 'Two circles: \u2124 \u2295 \u2124' },
      { group: '\u2124\u00B2', label: 'H\u2081(A)\u2295H\u2081(B)', description: 'Each cylinder \u2243 S\u00B9' },
      { group: '\u2124\u00B2', label: 'H\u2081(T\u00B2)', description: 'Two independent generators' },
      { group: '\u2124\u00B2', label: 'H\u2080(A\u2229B)', description: 'Two components' },
      { group: '\u2124\u00B2', label: 'H\u2080(A)\u2295H\u2080(B)', description: 'Two connected cylinders' },
      { group: '\u2124', label: 'H\u2080(T\u00B2)', description: 'Torus is connected' },
    ],
    arrows: [
      { label: 'i*', description: 'Inclusion' },
      { label: 'j*', description: 'Difference' },
      { label: '\u2202', description: 'Connecting homomorphism' },
      { label: 'i*', description: 'Inclusion' },
      { label: 'j*', description: 'Difference' },
    ],
    drawDecomposition: (ctx, w, h, step) => {
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.22;
      const rr = R * 0.4;

      // Torus outline
      ctx.beginPath();
      ctx.ellipse(cx, cy, R + rr, (R + rr) * 0.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Cylinder A (top half)
      if (step >= 0) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, R + rr, (R + rr) * 0.5, 0, Math.PI, Math.PI * 2);
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.font = 'italic 14px serif';
        ctx.fillStyle = '#3b82f6';
        ctx.textAlign = 'center';
        ctx.fillText('A', cx, cy - (R + rr) * 0.5 - 12);
      }

      // Cylinder B (bottom half)
      if (step >= 1) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, R + rr, (R + rr) * 0.5, 0, 0, Math.PI);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.font = 'italic 14px serif';
        ctx.fillStyle = '#10b981';
        ctx.textAlign = 'center';
        ctx.fillText('B', cx, cy + (R + rr) * 0.5 + 20);
      }

      // Intersection circles
      if (step >= 2) {
        // Left intersection
        ctx.beginPath();
        ctx.arc(cx - (R + rr), cy, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();
        // Right intersection
        ctx.beginPath();
        ctx.arc(cx + (R + rr), cy, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();

        ctx.font = '11px sans-serif';
        ctx.fillStyle = '#e11d48';
        ctx.textAlign = 'center';
        ctx.fillText('A\u2229B \u2243 S\u00B9 \u2294 S\u00B9', cx, cy + 6);
      }

      // Inner hole hint
      ctx.beginPath();
      ctx.ellipse(cx, cy, R - rr, (R - rr) * 0.4, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (step >= 5) {
        ctx.font = 'bold 14px serif';
        ctx.fillStyle = '#e11d48';
        ctx.textAlign = 'center';
        ctx.fillText('H\u2081(T\u00B2) = \u2124 \u2295 \u2124', cx, h - 20);
      }
    },
  },
];

/**
 * Demo 3: Mayer-Vietoris Calculator
 * Step through the exact sequence to see how decomposition computes homology.
 */
export function MayerVietorisCalculator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [decompIdx, setDecompIdx] = useState(0);
  const [step, setStep] = useState(0);

  const decomp = DECOMPOSITIONS[decompIdx];
  const maxSteps = decomp.nodes.length;

  // Draw the decomposition
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    decomp.drawDecomposition(ctx, canvas.width, canvas.height, step);
  }, [decomp, step]);

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <select
          value={decompIdx}
          onChange={(e) => {
            setDecompIdx(Number(e.target.value));
            setStep(0);
          }}
          className="px-3 py-1.5 text-xs bg-secondary rounded-lg border-0 font-medium"
        >
          {DECOMPOSITIONS.map((d, i) => (
            <option key={i} value={i}>{d.name}</option>
          ))}
        </select>
        <ActionButton onClick={() => setStep(Math.max(0, step - 1))} disabled={step <= 0}>
          Back
        </ActionButton>
        <ActionButton
          primary
          onClick={() => setStep(Math.min(maxSteps - 1, step + 1))}
          disabled={step >= maxSteps - 1}
          className="gap-1"
        >
          Step <ChevronRight className="w-3 h-3" />
        </ActionButton>
        <ActionButton onClick={() => setStep(0)} className="gap-1">
          <RotateCcw className="w-3 h-3" />
          Reset
        </ActionButton>
        <span className="text-xs text-muted-foreground ml-auto">
          Step {step + 1} / {maxSteps}
        </span>
      </div>

      {/* Decomposition visualization */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={500}
          height={300}
          className="w-full"
        />
      </div>

      {/* Exact sequence diagram */}
      <div className="mt-4 bg-card rounded-lg p-4 shadow-sm overflow-x-auto">
        <div className="text-xs text-muted-foreground mb-3 font-medium">
          Mayer-Vietoris Exact Sequence
        </div>
        <div className="flex items-center gap-1 min-w-[600px]">
          <span className="text-xs text-gray-400 font-mono">&hellip;</span>
          <ChevronRight className="w-3 h-3 text-gray-400 flex-shrink-0" />
          {decomp.nodes.map((node, i) => (
            <React.Fragment key={i}>
              <div
                className={`flex-shrink-0 px-2.5 py-1.5 rounded-lg border-2 text-center min-w-[70px] transition-all duration-300 ${
                  i <= step
                    ? 'border-primary/30 bg-primary/10'
                    : 'border-border bg-muted/50 opacity-40'
                } ${i === step ? 'ring-2 ring-rose-400 dark:ring-rose-600' : ''}`}
              >
                <div className="font-mono text-xs font-bold text-module">
                  {node.group || '?'}
                </div>
                <div className="text-[9px] text-muted-foreground mt-0.5 whitespace-nowrap">
                  {node.label}
                </div>
              </div>
              {i < decomp.nodes.length - 1 && (
                <div className="flex-shrink-0 flex flex-col items-center mx-0.5">
                  <ChevronRight className={`w-3.5 h-3.5 transition-colors ${
                    i < step
                      ? 'text-rose-400 dark:text-rose-500'
                      : 'text-gray-300 dark:text-gray-600'
                  }`} />
                  {decomp.arrows[i] && decomp.arrows[i].label && (
                    <span className={`text-[8px] font-mono transition-colors ${
                      i < step
                        ? 'text-rose-500 dark:text-rose-400'
                        : 'text-gray-400 dark:text-gray-600'
                    }`}>
                      {decomp.arrows[i].label}
                    </span>
                  )}
                </div>
              )}
            </React.Fragment>
          ))}
          <ChevronRight className="w-3 h-3 text-gray-400 flex-shrink-0" />
          <span className="text-xs text-gray-400 font-mono">&hellip;</span>
        </div>
      </div>

      {/* Step description */}
      <div className="mt-3 bg-card rounded-lg p-4 shadow-sm">
        <div className="text-xs text-muted-foreground mb-1">
          Current position
        </div>
        <div className="font-mono text-sm font-semibold text-module">
          {decomp.nodes[step].label}: {decomp.nodes[step].group}
        </div>
        <div className="text-sm text-muted-foreground mt-1">
          {decomp.nodes[step].description}
        </div>
        {step === maxSteps - 1 && (
          <div className="mt-2 text-sm font-semibold text-module">
            Result: {decomp.result}
          </div>
        )}

        {/* Exactness explanation */}
        {step > 0 && step < maxSteps - 1 && decomp.arrows[step - 1]?.label && decomp.arrows[step]?.label && (
          <div className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs text-muted-foreground">
              <strong>Exactness here:</strong> image of{' '}
              <span className="font-mono">{decomp.arrows[step - 1].label}</span> equals kernel of{' '}
              <span className="font-mono">{decomp.arrows[step].label}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
