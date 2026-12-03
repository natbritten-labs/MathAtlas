'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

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
  const norm = gaussianNorm(a, b);
  if (norm <= 1) return false;
  if (a === 0) return isPrimeZ(Math.abs(b)) && Math.abs(b) % 4 === 3;
  if (b === 0) return isPrimeZ(Math.abs(a)) && Math.abs(a) % 4 === 3;
  return isPrimeZ(norm);
}

function factorInteger(n: number): number[] {
  if (n <= 1) return [];
  const factors: number[] = [];
  let rem = n;
  for (let d = 2; d * d <= rem; d++) {
    while (rem % d === 0) { factors.push(d); rem /= d; }
  }
  if (rem > 1) factors.push(rem);
  return factors;
}

function formatGaussian(a: number, b: number): string {
  if (a === 0 && b === 0) return '0';
  if (b === 0) return String(a);
  if (a === 0) return b === 1 ? 'i' : b === -1 ? '\u2212i' : `${b}i`;
  const sign = b > 0 ? '+' : '\u2212';
  const bAbs = Math.abs(b);
  return `${a}${sign}${bAbs === 1 ? '' : bAbs}i`;
}

export function NormDivisibilityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const W = 700;
  const H = 420;

  const norm = useMemo(() => gaussianNorm(a, b), [a, b]);
  const isUnit = norm === 1;
  const isGP = useMemo(() => isGaussianPrime(a, b), [a, b]);
  const normFactors = useMemo(() => factorInteger(norm), [norm]);

  // Multiplicativity example: (a+bi) * (1+i)
  const mulExample = useMemo(() => {
    const c = 1, d = 1;
    const prodA = a * c - b * d;
    const prodB = a * d + b * c;
    return {
      alpha: [a, b] as [number, number],
      beta: [c, d] as [number, number],
      product: [prodA, prodB] as [number, number],
      nAlpha: gaussianNorm(a, b),
      nBeta: gaussianNorm(c, d),
      nProduct: gaussianNorm(prodA, prodB),
    };
  }, [a, b]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#111827' : '#f9fafb';
    ctx.fillRect(0, 0, W, H);

    // Complex plane on the left
    const RANGE = 7;
    const gridSize = 280;
    const step = gridSize / (2 * RANGE);
    const ox = 30 + gridSize / 2;
    const oy = 20 + gridSize / 2;

    // Grid
    ctx.strokeStyle = isDark ? '#1f2937' : '#e5e7eb';
    ctx.lineWidth = 0.5;
    for (let i = -RANGE; i <= RANGE; i++) {
      ctx.beginPath(); ctx.moveTo(ox + i * step, oy - RANGE * step); ctx.lineTo(ox + i * step, oy + RANGE * step); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox - RANGE * step, oy + i * step); ctx.lineTo(ox + RANGE * step, oy + i * step); ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = isDark ? '#4b5563' : '#9ca3af'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ox - RANGE * step, oy); ctx.lineTo(ox + RANGE * step, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, oy - RANGE * step); ctx.lineTo(ox, oy + RANGE * step); ctx.stroke();

    // Norm circle
    if (norm > 0 && norm <= RANGE * RANGE) {
      const r = Math.sqrt(norm) * step;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#10b98140';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Selected point
    if (Math.abs(a) <= RANGE && Math.abs(b) <= RANGE) {
      const px = ox + a * step;
      const py = oy - b * step;

      // Line from origin
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(px, py);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = isGP ? '#10b981' : isUnit ? '#f59e0b' : '#8b5cf6';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Info panel
    const infoX = gridSize + 80;
    let infoY = 35;
    ctx.textAlign = 'left';

    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillStyle = '#10b981';
    ctx.fillText(formatGaussian(a, b), infoX, infoY);
    infoY += 30;

    ctx.font = '13px ui-monospace, monospace';
    ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
    ctx.fillText(`N(${formatGaussian(a, b)}) = ${a}\u00B2 + ${b}\u00B2 = ${norm}`, infoX, infoY);
    infoY += 28;

    // Classification
    ctx.font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
    if (norm === 0) {
      ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
      ctx.fillText('Zero element', infoX, infoY);
    } else if (isUnit) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('Unit (norm = 1)', infoX, infoY);
    } else if (isGP) {
      ctx.fillStyle = '#10b981';
      ctx.fillText('Gaussian prime', infoX, infoY);
      infoY += 20;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
      if (a === 0 || b === 0) {
        ctx.fillText('Inert rational prime (p \u2261 3 mod 4)', infoX, infoY);
      } else {
        ctx.fillText(`Norm ${norm} is prime in Z`, infoX, infoY);
      }
    } else {
      ctx.fillStyle = isDark ? '#9ca3af' : '#6b7280';
      ctx.fillText('Not a Gaussian prime', infoX, infoY);
      if (normFactors.length > 0 && norm > 1) {
        infoY += 20;
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
        ctx.fillText(`Norm factors: ${norm} = ${normFactors.join(' \u00D7 ')}`, infoX, infoY);
      }
    }

    // Multiplicativity example
    infoY = 200;
    ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = '#10b981';
    ctx.fillText('Multiplicativity: N(\u03B1\u03B2) = N(\u03B1)\u00B7N(\u03B2)', infoX, infoY);
    infoY += 24;

    const ex = mulExample;
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
    const lines = [
      `\u03B1 = ${formatGaussian(...ex.alpha)}`, `\u03B2 = ${formatGaussian(...ex.beta)} (= 1+i)`,
      `\u03B1\u03B2 = ${formatGaussian(...ex.product)}`, '',
      `N(\u03B1) = ${ex.nAlpha}`, `N(\u03B2) = ${ex.nBeta}`, `N(\u03B1\u03B2) = ${ex.nProduct}`,
    ];
    lines.forEach((line) => { if (line) ctx.fillText(line, infoX, infoY); infoY += 18; });
    const check = ex.nAlpha * ex.nBeta === ex.nProduct;
    ctx.fillStyle = check ? '#10b981' : '#ef4444';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(`${ex.nAlpha} \u00D7 ${ex.nBeta} = ${ex.nAlpha * ex.nBeta} ${check ? '= ' : '\u2260 '}${ex.nProduct} ${check ? '\u2713' : '\u2717'}`, infoX, infoY);

    // Dashed circle label
    if (norm > 0 && norm <= RANGE * RANGE) {
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = '#10b98180';
      ctx.textAlign = 'center';
      ctx.fillText(`|z|=\u221A${norm}`, ox, oy - Math.sqrt(norm) * step - 6);
    }
  }, [a, b, norm, isUnit, isGP, normFactors, mulExample, W, H]);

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

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="space-y-2">
          <label className="flex items-center gap-3 text-sm text-foreground/80">
            <span className="w-16 font-mono">a = {a}</span>
            <RangeInput
              min={-6}
              max={6}
              value={a}
              onChange={(e) => setA(Number(e.target.value))}
              className="flex-1"
            />
          </label>
          <label className="flex items-center gap-3 text-sm text-foreground/80">
            <span className="w-16 font-mono">b = {b}</span>
            <RangeInput
              min={-6}
              max={6}
              value={b}
              onChange={(e) => setB(Number(e.target.value))}
              className="flex-1"
            />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          Adjust sliders to explore Gaussian integers <span className="font-mono">{formatGaussian(a, b)}</span>.
          The dashed circle has radius <span className="font-mono">{'\u221A'}N = {'\u221A'}{norm}</span>.
          The norm is multiplicative: N(αβ) = N(α)·N(β).
        </p>
      </div>
    </div>
  );
}
