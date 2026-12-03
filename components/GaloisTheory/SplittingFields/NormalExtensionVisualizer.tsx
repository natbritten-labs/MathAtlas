'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface RootPoint {
  re: number;
  im: number;
  label: string;
  present: boolean; // true = filled circle, false = hollow circle (missing)
}

interface ExtensionExample {
  id: string;
  title: string;
  polynomial: string;
  isNormal: boolean;
  explanation: string;
  roots: RootPoint[];
  fieldName: string;
}

const EXAMPLES: ExtensionExample[] = [
  {
    id: 'sqrt2',
    title: 'Q(√2) / Q',
    polynomial: 'x² - 2',
    isNormal: true,
    explanation:
      'Both roots of x² - 2 lie in Q(√2). Since all roots of the minimal polynomial are present, this is a normal extension.',
    fieldName: 'Q(√2)',
    roots: [
      { re: 1.414, im: 0, label: '√2', present: true },
      { re: -1.414, im: 0, label: '-√2', present: true },
    ],
  },
  {
    id: 'cbrt2',
    title: 'Q(∛2) / Q',
    polynomial: 'x³ - 2',
    isNormal: false,
    explanation:
      'Only the real cube root lies in Q(∛2). The two complex conjugate roots ω·∛2 and ω²∛2 are missing, so this is NOT a normal extension.',
    fieldName: 'Q(∛2)',
    roots: [
      { re: 1.26, im: 0, label: '∛2', present: true },
      { re: -0.63, im: 1.091, label: 'ω·∛2', present: false },
      { re: -0.63, im: -1.091, label: 'ω²∛2', present: false },
    ],
  },
  {
    id: 'sqrt2-sqrt3',
    title: 'Q(√2, √3) / Q',
    polynomial: '(x² - 2)(x² - 3)',
    isNormal: true,
    explanation:
      'All four roots ±√2 and ±√3 are present. This is the splitting field of (x²-2)(x²-3), hence a normal extension.',
    fieldName: 'Q(√2, √3)',
    roots: [
      { re: 1.414, im: 0, label: '√2', present: true },
      { re: -1.414, im: 0, label: '-√2', present: true },
      { re: 1.732, im: 0.4, label: '√3', present: true },
      { re: -1.732, im: 0.4, label: '-√3', present: true },
    ],
  },
  {
    id: 'fourthrt2',
    title: 'Q(fourthrt(2)) / Q',
    polynomial: 'x⁴ - 2',
    isNormal: false,
    explanation:
      'Q(∜2) contains ∜2 and -∜2 but not the complex roots i·∜2 and -i·∜2. Two roots are missing, so not normal.',
    fieldName: 'Q(∜2)',
    roots: [
      { re: 1.189, im: 0, label: '∜2', present: true },
      { re: -1.189, im: 0, label: '-∜2', present: true },
      { re: 0, im: 1.189, label: 'i·∜2', present: false },
      { re: 0, im: -1.189, label: '-i·∜2', present: false },
    ],
  },
];

function drawPlane(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  example: ExtensionExample,
  isDark: boolean
) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const w = rect.width;
  const h = rect.height;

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

  // Normal/Not Normal badge
  const badgeText = example.isNormal ? 'NORMAL' : 'NOT NORMAL';
  const badgeColor = example.isNormal ? '#8b5cf6' : '#ef4444';
  ctx.font = 'bold 11px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = badgeColor;
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, 8, 18);

  // Draw roots
  for (const root of example.roots) {
    const px = cx + root.re * scale;
    const py = cy - root.im * scale;

    if (root.present) {
      // Glow for present roots
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, 18);
      gradient.addColorStop(0, '#8b5cf640');
      gradient.addColorStop(1, '#8b5cf600');
      ctx.beginPath();
      ctx.arc(px, py, 18, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Filled circle
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#8b5cf6';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#e5e7eb' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      // Hollow circle for missing roots
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // X mark through center
      ctx.beginPath();
      ctx.moveTo(px - 4, py - 4);
      ctx.lineTo(px + 4, py + 4);
      ctx.moveTo(px + 4, py - 4);
      ctx.lineTo(px - 4, py + 4);
      ctx.strokeStyle = '#ef444480';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Label
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = root.present
      ? isDark ? '#d1d5db' : '#4b5563'
      : isDark ? '#f87171' : '#dc2626';
    ctx.textAlign = 'center';
    ctx.fillText(root.label, px, py - 14);
  }
}

export function NormalExtensionVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [exampleIdx, setExampleIdx] = useState(0);

  const example = EXAMPLES[exampleIdx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    drawPlane(canvas, ctx, example, isDark);

    const handleResize = () => {
      const c = canvasRef.current;
      if (!c) return;
      const cx = c.getContext('2d');
      if (!cx) return;
      drawPlane(c, cx, example, window.matchMedia('(prefers-color-scheme: dark)').matches);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [example]);

  const normalCount = example.roots.filter((r) => r.present).length;
  const totalCount = example.roots.length;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => setExampleIdx(i)}
              key={ex.id}
            >
              {ex.title}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Minimal polynomial: <span className="font-mono font-semibold text-module">{example.polynomial}</span>
        </p>
      </div>

      <div className="flex flex-col md:flex-row">
        {/* Canvas */}
        <div className="flex-1 min-w-0">
          <canvas
            ref={canvasRef}
            className="w-full"
            style={{ height: 320 }}
          />
        </div>

        {/* Info panel */}
        <div className="w-full md:w-72 border-t md:border-t-0 md:border-l border-border p-4">
          <div className="mb-4">
            <span
              className={`inline-block px-2.5 py-1 text-xs font-semibold rounded-full ${
                example.isNormal
                  ? 'bg-primary/10 text-module'
                  : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
              }`}
            >
              {example.isNormal ? 'Normal Extension' : 'Not Normal'}
            </span>
          </div>

          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Extension Field
          </h4>
          <p className="text-sm font-mono text-module mb-3">
            {example.fieldName}
          </p>

          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Root Status
          </h4>
          <p className="text-sm text-muted-foreground mb-3">
            {normalCount} / {totalCount} roots present in field
          </p>

          <div className="flex items-center gap-4 text-[10px] text-muted-foreground mb-4">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full bg-purple-500" />
              Present
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-full border-2 border-dashed border-red-400" />
              Missing
            </span>
          </div>

          <div className="pt-3 border-t border-border">
            <p className="text-xs text-muted-foreground leading-relaxed">
              {example.explanation}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
