'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

function gaussianNorm(a: number, b: number): number {
  return a * a + b * b;
}

function isPrimeZ(n: number): boolean {
  if (n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

function isGaussianPrime(a: number, b: number): boolean {
  if (a === 0 && b === 0) return false;
  const norm = gaussianNorm(a, b);
  // Units are not primes
  if (norm === 1) return false;
  // If one component is 0, check if absolute value is a prime congruent to 3 mod 4
  if (a === 0) return Math.abs(b) > 1 && isPrimeZ(Math.abs(b)) && Math.abs(b) % 4 === 3;
  if (b === 0) return Math.abs(a) > 1 && isPrimeZ(Math.abs(a)) && Math.abs(a) % 4 === 3;
  // Otherwise, it's a Gaussian prime iff its norm is a prime in Z
  return isPrimeZ(norm);
}

interface SplitPreset {
  label: string;
  description: string;
  highlight: [number, number][];
}

const SPLIT_PRESETS: SplitPreset[] = [
  { label: '5 = (2+i)(2\u2212i)', description: 'Prime p \u2261 1 (mod 4) splits into conjugate Gaussian primes', highlight: [[2, 1], [2, -1]] },
  { label: '2 = \u2212i(1+i)\u00B2', description: 'The ramified prime: 2 = \u2212i(1+i)\u00B2', highlight: [[1, 1], [0, -1]] },
  { label: '3 stays prime', description: 'Prime p \u2261 3 (mod 4) remains prime (inert) in Z[i]', highlight: [[3, 0], [-3, 0], [0, 3], [0, -3]] },
];

export function GaussianIntegerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [presetIdx, setPresetIdx] = useState<number | null>(null);
  const W = 700;
  const H = 440;
  const RANGE = 5;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    const gridSize = Math.min(W - 180, H - 40);
    const step = gridSize / (2 * RANGE);
    const ox = 90 + gridSize / 2;
    const oy = 20 + gridSize / 2;

    const highlighted = presetIdx !== null ? SPLIT_PRESETS[presetIdx].highlight : [];

    // Grid lines
    ctx.strokeStyle = isDark ? '#1f2937' : '#e5e7eb';
    ctx.lineWidth = 0.5;
    for (let i = -RANGE; i <= RANGE; i++) {
      ctx.beginPath(); ctx.moveTo(ox + i * step, oy - RANGE * step); ctx.lineTo(ox + i * step, oy + RANGE * step); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox - RANGE * step, oy + i * step); ctx.lineTo(ox + RANGE * step, oy + i * step); ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = isDark ? '#4b5563' : '#9ca3af';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ox - RANGE * step, oy); ctx.lineTo(ox + RANGE * step, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy - RANGE * step); ctx.lineTo(ox, oy + RANGE * step); ctx.stroke();

    // Plot lattice points
    for (let a = -RANGE; a <= RANGE; a++) {
      for (let b = -RANGE; b <= RANGE; b++) {
        const px = ox + a * step;
        const py = oy - b * step;
        const isGP = isGaussianPrime(a, b);
        const isUnit = gaussianNorm(a, b) === 1;
        const isSel = selected && selected[0] === a && selected[1] === b;
        const isHL = highlighted.some(([ha, hb]) => ha === a && hb === b);

        let radius = 4;
        let color = isDark ? '#4b5563' : '#d1d5db';

        if (isUnit) {
          color = '#f59e0b';
          radius = 5;
        } else if (isGP) {
          color = '#10b981';
          radius = 6;
        }
        if (isHL) {
          color = '#ec4899';
          radius = 8;
        }
        if (isSel) {
          radius = 8;
          color = '#8b5cf6';
        }

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        if (a === 0 && b === 0) { ctx.font = '9px ui-monospace, monospace'; ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af'; ctx.textAlign = 'left'; ctx.fillText('0', px + 8, py - 4); }
      }
    }

    // Info panel on the right
    const infoX = ox + RANGE * step + 30;
    let infoY = 40;
    ctx.textAlign = 'left';

    if (selected) {
      const [a, b] = selected;
      const norm = gaussianNorm(a, b);
      ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = '#8b5cf6';
      const sign = b >= 0 ? '+' : '\u2212';
      ctx.fillText(`Selected: ${a} ${sign} ${Math.abs(b)}i`, infoX, infoY);
      infoY += 22;
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.fillText(`N(${a}${sign}${Math.abs(b)}i) = ${a}\u00B2+${Math.abs(b)}\u00B2 = ${norm}`, infoX, infoY);
      infoY += 22;
      if (norm === 0) {
        ctx.fillText('Zero element', infoX, infoY);
      } else if (norm === 1) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillText('Unit (norm = 1)', infoX, infoY);
      } else if (isGaussianPrime(a, b)) {
        ctx.fillStyle = '#10b981';
        ctx.fillText('Gaussian prime!', infoX, infoY);
        infoY += 18;
        ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
        ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
        if (a === 0 || b === 0) {
          ctx.fillText('(Inert: p \u2261 3 mod 4)', infoX, infoY);
        } else {
          ctx.fillText(`(Norm ${norm} is prime in Z)`, infoX, infoY);
        }
      } else {
        ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
        ctx.fillText('Not a Gaussian prime', infoX, infoY);
      }
    }

    // Legend
    const legY = H - 80;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    const legend: [string, string][] = [
      ['#10b981', 'Gaussian prime'],
      ['#f59e0b', 'Unit (norm 1)'],
      [isDark ? '#4b5563' : '#d1d5db', 'Composite'],
    ];
    legend.forEach(([col, label], i) => {
      const y = legY + i * 18;
      ctx.beginPath();
      ctx.arc(infoX + 5, y - 3, 5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.fillText(label, infoX + 16, y);
    });
  }, [selected, presetIdx, W, H]);

  useEffect(() => { draw(); }, [draw]);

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

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleX;

    const gridSize = Math.min(W - 180, H - 40);
    const step = gridSize / (2 * RANGE);
    const ox = 90 + gridSize / 2;
    const oy = 20 + gridSize / 2;

    const a = Math.round((mx - ox) / step);
    const b = Math.round((oy - my) / step);
    if (Math.abs(a) <= RANGE && Math.abs(b) <= RANGE) {
      setSelected([a, b]);
      setPresetIdx(null);
    }
  }, [W, H]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full cursor-crosshair" onClick={handleClick} />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          {SPLIT_PRESETS.map((pr, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => { setPresetIdx(i); setSelected(null); }}
              size="default"
              key={pr.label}
            >
              {pr.label}
            </ToggleButton>
          ))}
        </div>
        {presetIdx !== null && (
          <p className="text-xs text-module">{SPLIT_PRESETS[presetIdx].description}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Click any lattice point on Z[i] to see its norm and whether it is a Gaussian prime.
        </p>
      </div>
    </div>
  );
}
