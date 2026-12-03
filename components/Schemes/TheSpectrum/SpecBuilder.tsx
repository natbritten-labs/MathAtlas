'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

interface RingPreset {
  key: string;
  label: string;
  ring: string;
  points: { label: string; type: 'generic' | 'height1' | 'closed'; x: number; y: number }[];
  description: string;
}

const PRESETS: RingPreset[] = [
  {
    key: 'Z',
    label: 'Z',
    ring: 'Z (the integers)',
    points: [
      { label: '(0)', type: 'generic', x: 0.5, y: 0.2 },
      { label: '(2)', type: 'closed', x: 0.15, y: 0.7 },
      { label: '(3)', type: 'closed', x: 0.3, y: 0.7 },
      { label: '(5)', type: 'closed', x: 0.45, y: 0.7 },
      { label: '(7)', type: 'closed', x: 0.6, y: 0.7 },
      { label: '(11)', type: 'closed', x: 0.75, y: 0.7 },
      { label: '···', type: 'closed', x: 0.88, y: 0.7 },
    ],
    description: 'One closed point per prime, plus the generic point (0). Spec(Z) is the "arithmetic line."',
  },
  {
    key: 'kx',
    label: 'k[x]',
    ring: 'k[x] (polynomials in one variable)',
    points: [
      { label: '(0)', type: 'generic', x: 0.5, y: 0.2 },
      { label: '(x)', type: 'closed', x: 0.15, y: 0.7 },
      { label: '(x-1)', type: 'closed', x: 0.3, y: 0.7 },
      { label: '(x-2)', type: 'closed', x: 0.45, y: 0.7 },
      { label: '(x-3)', type: 'closed', x: 0.6, y: 0.7 },
      { label: '(x+1)', type: 'closed', x: 0.75, y: 0.7 },
      { label: '···', type: 'closed', x: 0.88, y: 0.7 },
    ],
    description: 'The affine line with a generic point. Closed points = maximal ideals = "ordinary points." The generic point sees everything.',
  },
  {
    key: 'Z6',
    label: 'Z/6Z',
    ring: 'Z/6Z',
    points: [
      { label: '(2̄)', type: 'closed', x: 0.35, y: 0.5 },
      { label: '(3̄)', type: 'closed', x: 0.65, y: 0.5 },
    ],
    description: 'Only two points! Z/6Z ≅ Z/2Z × Z/3Z by CRT, and Spec reflects this: two isolated closed points.',
  },
  {
    key: 'kxy',
    label: 'k[x,y]',
    ring: 'k[x, y] (polynomials in two variables)',
    points: [
      { label: '(0)', type: 'generic', x: 0.5, y: 0.15 },
      { label: '(y-x²)', type: 'height1', x: 0.2, y: 0.45 },
      { label: '(x)', type: 'height1', x: 0.4, y: 0.45 },
      { label: '(y)', type: 'height1', x: 0.6, y: 0.45 },
      { label: '(x+y)', type: 'height1', x: 0.8, y: 0.45 },
      { label: '(x,y)', type: 'closed', x: 0.25, y: 0.78 },
      { label: '(x-1,y)', type: 'closed', x: 0.45, y: 0.78 },
      { label: '(x,y-1)', type: 'closed', x: 0.65, y: 0.78 },
      { label: '···', type: 'closed', x: 0.82, y: 0.78 },
    ],
    description: 'Three levels: the generic point (0), height-1 primes (irreducible curves), and maximal ideals (points). This is the affine plane as a scheme.',
  },
  {
    key: 'kx_x2',
    label: 'k[x]/(x²)',
    ring: 'k[ε]/(ε²) — the dual numbers',
    points: [
      { label: '(ε̄)', type: 'closed', x: 0.5, y: 0.5 },
    ],
    description: 'Just ONE point — but it\'s a "fat point." The nilpotent ε remembers a tangent direction. Spec(k[ε]/(ε²)) = a point with infinitesimal fuzz.',
  },
  {
    key: 'kxy_xy',
    label: 'k[x,y]/(xy)',
    ring: 'k[x, y]/(xy)',
    points: [
      { label: '(x̄)', type: 'generic', x: 0.3, y: 0.4 },
      { label: '(ȳ)', type: 'generic', x: 0.7, y: 0.4 },
      { label: '(x̄,ȳ)', type: 'closed', x: 0.5, y: 0.7 },
      { label: '(x̄-a)', type: 'closed', x: 0.15, y: 0.7 },
      { label: '(ȳ-b)', type: 'closed', x: 0.85, y: 0.7 },
    ],
    description: 'The coordinate axes V(xy) = V(x) ∪ V(y). Two irreducible components meeting at the origin — (x̄) and (ȳ) are the minimal (height 0) primes, one generic point per component. Reducible variety, non-integral ring.',
  },
];

const TYPE_COLORS: Record<string, { fill: string; stroke: string }> = {
  generic: { fill: '#fb718560', stroke: '#fb7185' },
  height1: { fill: '#a78bfa80', stroke: '#a78bfa' },
  closed: { fill: '#f43f5e', stroke: '#f43f5e80' },
};

export function SpecBuilder({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState('Z');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const preset = PRESETS.find(p => p.key === selected) || PRESETS[0];

    // Draw level labels
    const hasGeneric = preset.points.some(p => p.type === 'generic');
    const hasHeight1 = preset.points.some(p => p.type === 'height1');

    ctx.fillStyle = '#334155';
    ctx.font = '9px monospace';
    if (hasGeneric) ctx.fillText('generic (ht 0)', 10, preset.points.find(p => p.type === 'generic')!.y * h + 4);
    if (hasHeight1) ctx.fillText('height 1', 10, preset.points.find(p => p.type === 'height1')!.y * h + 4);
    ctx.fillText('closed (maximal)', 10, preset.points.find(p => p.type === 'closed')!.y * h + 4);

    // Draw specialization lines (generic → height1 → closed)
    ctx.strokeStyle = '#33415530';
    ctx.lineWidth = 0.8;
    for (const p of preset.points) {
      if (p.type === 'generic') {
        for (const q of preset.points) {
          if (q.type !== 'generic' && q.label !== '···') {
            ctx.beginPath();
            ctx.moveTo(p.x * w, p.y * h + 12);
            ctx.lineTo(q.x * w, q.y * h - 12);
            ctx.stroke();
          }
        }
      }
      if (p.type === 'height1') {
        for (const q of preset.points) {
          if (q.type === 'closed' && q.label !== '···') {
            ctx.beginPath();
            ctx.moveTo(p.x * w, p.y * h + 12);
            ctx.lineTo(q.x * w, q.y * h - 12);
            ctx.stroke();
          }
        }
      }
    }

    // Draw points
    for (const p of preset.points) {
      const px = p.x * w;
      const py = p.y * h;
      const colors = TYPE_COLORS[p.type];

      if (p.label === '···') {
        ctx.fillStyle = '#475569';
        ctx.font = '16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('···', px, py + 5);
        ctx.textAlign = 'left';
        continue;
      }

      // Glow for generic/height1
      if (p.type === 'generic') {
        const grad = ctx.createRadialGradient(px, py, 0, px, py, 25);
        grad.addColorStop(0, '#fb718520');
        grad.addColorStop(1, '#fb718500');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Point
      const radius = p.type === 'generic' ? 10 : p.type === 'height1' ? 7 : 6;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = colors.fill;
      ctx.fill();
      ctx.strokeStyle = colors.stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = colors.stroke;
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, p.label, px, py + radius + 16);
      ctx.textAlign = 'left';
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    fillMathText(ctx, `Spec(${preset.label})`, w - 130, 24);
  }, [selected]);

  useEffect(() => {
    draw();
  }, [draw]);

  const preset = PRESETS.find(p => p.key === selected) || PRESETS[0];

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={selected === p.key}
            onPressedChange={() => setSelected(p.key)}
            size="default"
            key={p.key}
            className="font-mono"
          >
            <MathText>{p.label}</MathText>
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={600}
        height={350}
        className="w-full rounded-lg border border-border"
      />

      <div className="bg-muted/50 rounded-md p-4">
        <div className="font-mono text-sm text-module mb-1">
          R = <MathText>{preset.ring}</MathText>
        </div>
        <p className="text-xs text-muted-foreground"><MathText>{preset.description}</MathText></p>
      </div>

      <div className="flex gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#fb718560', border: '1px solid #fb7185' }} />
          <span className="text-muted-foreground">Generic point (ht 0)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: '#a78bfa80', border: '1px solid #a78bfa' }} />
          <span className="text-muted-foreground">Height-1 prime</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500" />
          <span className="text-muted-foreground">Closed point (maximal)</span>
        </div>
      </div>
    </div>
  );
}
