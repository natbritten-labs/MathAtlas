'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface AlgebraicElement {
  id: string;
  label: string;
  minPoly: string;
  polyCoeffs: string;
  degree: number;
  conjugates: { re: number; im: number; label: string }[];
  explanation: string;
}

const ELEMENTS: AlgebraicElement[] = [
  {
    id: 'sqrt2',
    label: '√2',
    minPoly: 'x² - 2',
    polyCoeffs: 'x² - 2',
    degree: 2,
    conjugates: [
      { re: Math.SQRT2, im: 0, label: '√2' },
      { re: -Math.SQRT2, im: 0, label: '-√2' },
    ],
    explanation:
      '√2 satisfies x² - 2 = 0, which is irreducible over Q by Eisenstein at p=2. The conjugate is -√2, obtained by the automorphism √2 → -√2.',
  },
  {
    id: 'sqrt2+sqrt3',
    label: '√2 + √3',
    minPoly: 'x⁴ - 10x² + 1',
    polyCoeffs: 'x⁴ - 10x² + 1',
    degree: 4,
    conjugates: [
      { re: Math.SQRT2 + Math.sqrt(3), im: 0, label: '√2+√3' },
      { re: Math.SQRT2 - Math.sqrt(3), im: 0, label: '√2-√3' },
      { re: -Math.SQRT2 + Math.sqrt(3), im: 0, label: '-√2+√3' },
      { re: -Math.SQRT2 - Math.sqrt(3), im: 0, label: '-√2-√3' },
    ],
    explanation:
      'Let a = √2+√3. Then a² = 5+2√6, so (a²-5)² = 24, giving a⁴-10a²+1 = 0. This is irreducible over Q, so the minimal polynomial has degree 4. The four conjugates come from independently choosing signs of √2 and √3.',
  },
  {
    id: 'cbrt2',
    label: '∛2',
    minPoly: 'x³ - 2',
    polyCoeffs: 'x³ - 2',
    degree: 3,
    conjugates: [
      { re: Math.cbrt(2), im: 0, label: '∛2' },
      {
        re: Math.cbrt(2) * Math.cos((2 * Math.PI) / 3),
        im: Math.cbrt(2) * Math.sin((2 * Math.PI) / 3),
        label: '∛2·ω',
      },
      {
        re: Math.cbrt(2) * Math.cos((4 * Math.PI) / 3),
        im: Math.cbrt(2) * Math.sin((4 * Math.PI) / 3),
        label: '∛2·ω²',
      },
    ],
    explanation:
      '∛2 satisfies x³ - 2 = 0, irreducible by Eisenstein at p=2. The three roots are ∛2, ∛2·ω, and ∛2·ω², where ω = e^(2πi/3) is a primitive cube root of unity. Two conjugates are complex.',
  },
  {
    id: 'i',
    label: 'i',
    minPoly: 'x² + 1',
    polyCoeffs: 'x² + 1',
    degree: 2,
    conjugates: [
      { re: 0, im: 1, label: 'i' },
      { re: 0, im: -1, label: '-i' },
    ],
    explanation:
      'The imaginary unit i satisfies x² + 1 = 0, which is irreducible over Q since it has no rational roots. The conjugate is -i, obtained by complex conjugation.',
  },
  {
    id: 'φ',
    label: '(1+√5)/2  (golden ratio)',
    minPoly: 'x² - x - 1',
    polyCoeffs: 'x² - x - 1',
    degree: 2,
    conjugates: [
      { re: (1 + Math.sqrt(5)) / 2, im: 0, label: '(1+√5)/2' },
      { re: (1 - Math.sqrt(5)) / 2, im: 0, label: '(1-√5)/2' },
    ],
    explanation:
      'The golden ratio φ = (1+√5)/2 satisfies x² - x - 1 = 0 (irreducible by the rational root test). Its conjugate is (1-√5)/2, which is approximately -0.618.',
  },
];

export function MinimalPolynomialFinder() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const element = ELEMENTS[selectedIdx];

  const drawRoots = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Determine scale from conjugates
    const allCoords = element.conjugates.flatMap((c) => [Math.abs(c.re), Math.abs(c.im)]);
    const maxCoord = Math.max(...allCoords, 1) * 1.4;

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 2 / maxCoord;

    const toX = (re: number) => cx + re * scale;
    const toY = (im: number) => cy - im * scale;

    // Background
    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
    ctx.lineWidth = 1;

    // Axes
    ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Re', w - 20, cy - 6);
    ctx.textAlign = 'center';
    ctx.fillText('Im', cx + 12, 12);

    // Tick marks
    ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
    ctx.font = '9px monospace';
    const tickStep = maxCoord > 3 ? 2 : 1;
    for (let t = -Math.floor(maxCoord); t <= Math.floor(maxCoord); t += tickStep) {
      if (t === 0) continue;
      // Re axis
      const tx = toX(t);
      if (tx > 10 && tx < w - 10) {
        ctx.beginPath();
        ctx.moveTo(tx, cy - 3);
        ctx.lineTo(tx, cy + 3);
        ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(`${t}`, tx, cy + 14);
      }
      // Im axis
      const ty = toY(t);
      if (ty > 10 && ty < h - 10) {
        ctx.beginPath();
        ctx.moveTo(cx - 3, ty);
        ctx.lineTo(cx + 3, ty);
        ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillText(`${t}i`, cx + 6, ty + 3);
      }
    }

    // Unit circle (faint)
    ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw conjugate roots
    element.conjugates.forEach((root, idx) => {
      const rx = toX(root.re);
      const ry = toY(root.im);

      // Dot
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fillStyle = idx === 0
        ? (isDark ? '#a78bfa' : '#7c3aed')
        : (isDark ? '#c084fc' : '#9333ea');
      ctx.fill();
      ctx.strokeStyle = isDark ? '#e9d5ff' : '#581c87';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = isDark ? '#e9d5ff' : '#581c87';
      ctx.font = '10px monospace';
      ctx.textAlign = root.re >= 0 ? 'left' : 'right';
      const labelOffsetX = root.re >= 0 ? 10 : -10;
      const labelOffsetY = root.im >= 0 ? -8 : 14;
      ctx.fillText(root.label, rx + labelOffsetX, ry + labelOffsetY);
    });
  }, [element]);

  useEffect(() => {
    drawRoots();
    const handleResize = () => drawRoots();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawRoots]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <p className="text-xs text-muted-foreground mb-3">
          Select an algebraic element to see its minimal polynomial over Q, its degree, and all conjugate roots plotted on the complex plane.
        </p>
        <div className="flex flex-wrap gap-2">
          {ELEMENTS.map((el, i) => (
            <ToggleButton
              pressed={i === selectedIdx}
              onPressedChange={() => setSelectedIdx(i)}
              key={el.id}
            >
              {el.label}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Polynomial info */}
        <div className="bg-muted rounded-lg p-3">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1">
                Minimal polynomial over Q
              </p>
              <p className="text-lg font-mono font-semibold text-module">
                {element.minPoly}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-muted-foreground mb-1">
                Degree
              </p>
              <p className="text-lg font-mono font-semibold text-module">
                {element.degree}
              </p>
            </div>
          </div>
        </div>

        {/* Conjugates list */}
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">
            Conjugate roots ({element.conjugates.length} total)
          </p>
          <div className="flex flex-wrap gap-2">
            {element.conjugates.map((root, i) => (
              <span
                key={i}
                className={`px-3 py-1.5 text-xs font-mono rounded-lg ${
                  i === 0
                    ? 'bg-primary/10 text-module font-medium'
                    : 'bg-secondary text-muted-foreground'
                }`}
              >
                {root.label}
              </span>
            ))}
          </div>
        </div>

        {/* Complex plane canvas */}
        <div className="border border-border rounded-lg overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full"
            style={{ height: '280px' }}
          />
        </div>

        {/* Explanation */}
        <div className="bg-muted rounded-lg p-3">
          <p className="text-xs font-semibold text-muted-foreground mb-1">
            Why these conjugates?
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            <MathText>{element.explanation}</MathText>
          </p>
        </div>
      </div>
    </div>
  );
}
