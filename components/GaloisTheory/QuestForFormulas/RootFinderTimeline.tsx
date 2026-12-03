'use client';

import React, { useState, useRef, useEffect } from 'react';

interface Era {
  id: string;
  year: string;
  title: string;
  subtitle: string;
  degree: number;
  description: string;
  formula: string; // simplified formula description
  color: string;
  roots: { re: number; im: number }[];
}

const ERAS: Era[] = [
  {
    id: 'babylon',
    year: '~2000 BCE',
    title: 'Babylonian Quadratic',
    subtitle: 'ax² + bx + c = 0',
    degree: 2,
    description: 'Babylonian scribes solved quadratic equations on clay tablets using geometric completing-the-square.',
    formula: 'x = (-b ± √(b² - 4ac)) / 2a',
    color: '#f59e0b',
    roots: [
      { re: 1.618, im: 0 },
      { re: -0.618, im: 0 },
    ],
  },
  {
    id: 'cardano',
    year: '1545',
    title: 'Cardano\'s Cubic',
    subtitle: 'x³ + px + q = 0',
    degree: 3,
    description: 'Cardano published the cubic formula in Ars Magna, though credit belongs partly to del Ferro and Tartaglia.',
    formula: 'x = ∛(-q/2 + √(q²/4 + p³/27)) + ∛(-q/2 - √(...))',
    color: '#8b5cf6',
    roots: [
      { re: 1.26, im: 0 },
      { re: -0.63, im: 1.09 },
      { re: -0.63, im: -1.09 },
    ],
  },
  {
    id: 'ferrari',
    year: '1545',
    title: 'Ferrari\'s Quartic',
    subtitle: 'x⁴ + bx³ + cx² + dx + e = 0',
    degree: 4,
    description: 'Ferrari, Cardano\'s student, reduced the quartic to a cubic resolvent -- the last degree solvable by radicals.',
    formula: 'Reduce to cubic resolvent, extract square roots',
    color: '#ec4899',
    roots: [
      { re: 1.0, im: 0.5 },
      { re: 1.0, im: -0.5 },
      { re: -0.8, im: 0.3 },
      { re: -0.8, im: -0.3 },
    ],
  },
  {
    id: 'abel',
    year: '1824',
    title: 'Abel-Ruffini Impossibility',
    subtitle: 'x⁵ + ... = 0',
    degree: 5,
    description: 'Abel proved no general formula in radicals exists for degree ≥ 5. Galois later explained exactly why: S₅ is not solvable.',
    formula: 'No general formula exists!',
    color: '#ef4444',
    roots: [
      { re: 1.17, im: 0 },
      { re: 0.18, im: 1.08 },
      { re: 0.18, im: -1.08 },
      { re: -0.76, im: 0.65 },
      { re: -0.76, im: -0.65 },
    ],
  },
];

export function RootFinderTimeline() {
  const [selectedEra, setSelectedEra] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const era = ERAS[selectedEra];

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

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.25;

    // Draw axes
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
    ctx.textAlign = 'left';
    ctx.fillText('Re', w - 20, cy - 5);
    ctx.fillText('Im', cx + 5, 15);

    // Draw roots
    era.roots.forEach((root) => {
      const x = cx + root.re * scale;
      const y = cy - root.im * scale;

      // Glow
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, 16);
      gradient.addColorStop(0, era.color + '60');
      gradient.addColorStop(1, era.color + '00');
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Dot
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = era.color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Coordinate label
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
      ctx.textAlign = 'center';
      const label = root.im === 0
        ? root.re.toFixed(2)
        : `${root.re.toFixed(1)} ${root.im > 0 ? '+' : ''}${root.im.toFixed(1)}i`;
      ctx.fillText(label, x, y + 18);
    });

    // Title
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = era.color;
    ctx.textAlign = 'center';
    ctx.fillText(`Roots of a degree-${era.degree} polynomial`, cx, 20);
  }, [selectedEra, era]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Timeline bar */}
      <div className="flex border-b border-border overflow-x-auto">
        {ERAS.map((e, i) => (
          <button
            key={e.id}
            onClick={() => setSelectedEra(i)}
            className={`flex-1 min-w-[140px] p-3 text-left transition-colors border-b-2 ${
              i === selectedEra
                ? 'border-current bg-muted'
                : 'border-transparent hover:bg-muted'
            }`}
            style={{ color: i === selectedEra ? e.color : undefined }}
          >
            <div className="text-[10px] text-muted-foreground font-mono">{e.year}</div>
            <div className={`text-xs font-semibold ${i === selectedEra ? '' : 'text-foreground/80'}`}>
              {e.title}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        {/* Info panel */}
        <div className="p-5">
          <h3 className="font-semibold text-foreground mb-1" style={{ color: era.color }}>
            {era.title}
          </h3>
          <p className="text-xs font-mono text-muted-foreground mb-3">{era.subtitle}</p>
          <p className="text-sm text-foreground/80 mb-4">{era.description}</p>
          <div className="bg-muted rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Formula:</p>
            <p className="text-xs font-mono text-foreground/80">{era.formula}</p>
          </div>
        </div>

        {/* Complex plane */}
        <canvas
          ref={canvasRef}
          className="w-full border-t md:border-t-0 md:border-l border-border"
          style={{ height: 260 }}
        />
      </div>
    </div>
  );
}
