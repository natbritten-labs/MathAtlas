'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface QuarticExample {
  id: string;
  label: string;
  roots: { re: number; im: number }[];
  resolventRoots: { re: number; im: number }[];
  description: string;
}

const EXAMPLES: QuarticExample[] = [
  {
    id: 'x4-1',
    label: 'x⁴ - 1 = 0',
    roots: [
      { re: 1, im: 0 },
      { re: -1, im: 0 },
      { re: 0, im: 1 },
      { re: 0, im: -1 },
    ],
    resolventRoots: [
      { re: 0, im: 0 },
      { re: 0, im: 2 },
      { re: 0, im: -2 },
    ],
    description: 'The 4th roots of unity. Resolvent cubic: y³ + 4y = 0, with roots 0 and ±2i.',
  },
  {
    id: 'x4-5x2+6',
    label: 'x⁴ - 5x² + 6 = 0',
    roots: [
      { re: 1.414, im: 0 },
      { re: -1.414, im: 0 },
      { re: 1.732, im: 0 },
      { re: -1.732, im: 0 },
    ],
    resolventRoots: [
      { re: -5, im: 0 },
      { re: -4.899, im: 0 },
      { re: 4.899, im: 0 },
    ],
    description: 'Factors as (x²-2)(x²-3). Four real roots, all from nested square roots. Resolvent cubic: y³ + 5y² - 24y - 120 = 0, with roots -5 and ±2√6.',
  },
  {
    id: 'x4+1',
    label: 'x⁴ + 1 = 0',
    roots: [
      { re: 0.707, im: 0.707 },
      { re: -0.707, im: 0.707 },
      { re: -0.707, im: -0.707 },
      { re: 0.707, im: -0.707 },
    ],
    resolventRoots: [
      { re: 0, im: 0 },
      { re: 2, im: 0 },
      { re: -2, im: 0 },
    ],
    description: 'Primitive 8th roots of unity. All roots are complex: e^{iπk/4} for k=1,3,5,7. Resolvent cubic: y³ - 4y = 0, with real roots 0 and ±2.',
  },
];

export function QuarticResolventDemo() {
  const [exampleIdx, setExampleIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const example = EXAMPLES[exampleIdx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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

    const midX = w / 2;

    // Left half: quartic roots
    const cx1 = midX / 2;
    const cy1 = h / 2;
    const scale1 = Math.min(midX, h) * 0.22;

    // Right half: resolvent roots
    const cx2 = midX + midX / 2;
    const cy2 = h / 2;
    const scale2 = Math.min(midX, h) * 0.18;

    // Divider
    ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw axes for both planes
    for (const [cx, cy] of [[cx1, cy1], [cx2, cy2]]) {
      ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(cx - 60, cy);
      ctx.lineTo(cx + 60, cy);
      ctx.moveTo(cx, cy - 60);
      ctx.lineTo(cx, cy + 60);
      ctx.stroke();
    }

    // Labels
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8b5cf6';
    ctx.fillText('Quartic Roots', cx1, 18);
    ctx.fillStyle = '#ec4899';
    ctx.fillText('Resolvent Cubic Roots', cx2, 18);

    // Draw quartic roots
    example.roots.forEach((root) => {
      const x = cx1 + root.re * scale1;
      const y = cy1 - root.im * scale1;

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 14);
      gradient.addColorStop(0, '#8b5cf660');
      gradient.addColorStop(1, '#8b5cf600');
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#8b5cf6';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Draw resolvent roots
    example.resolventRoots.forEach((root) => {
      const x = cx2 + root.re * scale2;
      const y = cy2 - root.im * scale2;

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 14);
      gradient.addColorStop(0, '#ec489960');
      gradient.addColorStop(1, '#ec489900');
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ec4899';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Arrow from resolvent to quartic
    ctx.strokeStyle = isDark ? '#6b7280' : '#9ca3af';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(midX - 15, h / 2);
    ctx.lineTo(midX + 15, h / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '9px ui-monospace, monospace';
    ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
    ctx.textAlign = 'center';
    ctx.fillText('resolvent', midX, h / 2 - 8);
  }, [exampleIdx, example]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-2">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => setExampleIdx(i)}
              key={ex.id}
            >
              {ex.label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground"><MathText>{example.description}</MathText></p>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full"
        style={{ height: 260 }}
      />

      <div className="p-4 border-t border-border">
        <p className="text-xs text-foreground/80">
          <strong>Ferrari&apos;s method:</strong> Solve the resolvent cubic (right) to find a value
          that lets you factor the quartic as a product of two quadratics, each solvable by the
          quadratic formula. Degree 4 is the last where this nesting of radicals works.
        </p>
      </div>
    </div>
  );
}
