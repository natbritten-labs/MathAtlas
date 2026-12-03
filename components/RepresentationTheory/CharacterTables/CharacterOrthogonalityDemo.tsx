'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

const W = 700;
const H = 400;

// S3 character data for visualization
const S3_CHARS = {
  trivial: [1, 1, 1],
  sign: [1, -1, 1],
  standard: [2, 0, -1],
};
const CLASS_SIZES = [1, 3, 2];
const CLASS_LABELS = ['{e}', '(ab)', '(abc)'];
const GROUP_ORDER = 6;

type IrrepName = keyof typeof S3_CHARS;

export function CharacterOrthogonalityDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [irrepA, setIrrepA] = useState<IrrepName>('trivial');
  const [irrepB, setIrrepB] = useState<IrrepName>('standard');
  const animRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const charsA = S3_CHARS[irrepA];
    const charsB = S3_CHARS[irrepB];

    // Compute inner product terms
    const terms = CLASS_SIZES.map((size, i) => ({
      classSize: size,
      charA: charsA[i],
      charB: charsB[i],
      product: size * charsA[i] * charsB[i],
      label: CLASS_LABELS[i],
    }));
    const innerProduct = terms.reduce((sum, t) => sum + t.product, 0) / GROUP_ORDER;

    const barWidth = 120;
    const barMaxH = 150;
    const startX = 100;
    const baseY = 300;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Inner Product: <${irrepA}, ${irrepB}> = (1/${GROUP_ORDER}) \u2211 |C| \u00B7 \u03C7\u2090(g) \u00B7 \u03C7\u1D66(g)`,
      W / 2,
      30,
    );

    // Draw bars for each conjugacy class contribution
    terms.forEach((term, i) => {
      const x = startX + i * (barWidth + 50);
      const normalizedH = (Math.abs(term.product) / GROUP_ORDER) * barMaxH;
      const isPositive = term.product >= 0;

      // Bar
      const gradient = ctx.createLinearGradient(x, baseY, x, baseY - normalizedH);
      if (isPositive) {
        gradient.addColorStop(0, 'rgba(244, 114, 182, 0.6)');
        gradient.addColorStop(1, 'rgba(244, 114, 182, 1)');
      } else {
        gradient.addColorStop(0, 'rgba(96, 165, 250, 0.6)');
        gradient.addColorStop(1, 'rgba(96, 165, 250, 1)');
      }

      ctx.fillStyle = gradient;
      if (isPositive) {
        ctx.fillRect(x, baseY - normalizedH, barWidth, normalizedH);
      } else {
        ctx.fillRect(x, baseY, barWidth, normalizedH);
      }

      // Border
      ctx.strokeStyle = isPositive ? '#f472b6' : '#60a5fa';
      ctx.lineWidth = 1.5;
      if (isPositive) {
        ctx.strokeRect(x, baseY - normalizedH, barWidth, normalizedH);
      } else {
        ctx.strokeRect(x, baseY, barWidth, normalizedH);
      }

      // Class label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(term.label, x + barWidth / 2, baseY + 20);

      // Size label
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(`|C|=${term.classSize}`, x + barWidth / 2, baseY + 34);

      // Product value
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px monospace';
      const valueY = isPositive ? baseY - normalizedH - 10 : baseY + normalizedH + 16;
      ctx.fillText(`${term.classSize}\u00B7${term.charA}\u00B7${term.charB} = ${term.product}`, x + barWidth / 2, valueY);

      // Character values
      ctx.fillStyle = '#f472b6';
      ctx.font = '10px monospace';
      ctx.fillText(`\u03C7\u2090 = ${term.charA}`, x + barWidth / 2, baseY + 50);
      ctx.fillStyle = '#60a5fa';
      ctx.fillText(`\u03C7\u1D66 = ${term.charB}`, x + barWidth / 2, baseY + 64);
    });

    // Baseline
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(60, baseY);
    ctx.lineTo(W - 40, baseY);
    ctx.stroke();

    // Result
    const resultColor = Math.abs(innerProduct) < 0.01 ? '#34d399' : '#fbbf24';
    ctx.fillStyle = resultColor;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `\u27E8${irrepA}, ${irrepB}\u27E9 = ${innerProduct.toFixed(0)}` +
        (irrepA === irrepB ? '  (same irrep \u2192 1)' : '  (different irreps \u2192 0)'),
      W / 2,
      baseY + 90,
    );
  }, [irrepA, irrepB]);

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

  useEffect(() => {
    draw();
    const id = animRef.current;
    return () => cancelAnimationFrame(id);
  }, [draw]);

  const irrepNames = Object.keys(S3_CHARS) as IrrepName[];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              First Character
            </label>
            <select
              value={irrepA}
              onChange={(e) => setIrrepA(e.target.value as IrrepName)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {irrepNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Second Character
            </label>
            <select
              value={irrepB}
              onChange={(e) => setIrrepB(e.target.value as IrrepName)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {irrepNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          The bars show each conjugacy class&apos;s contribution to the inner product for S3.
          Orthogonality means different irreducible characters always sum to zero.
        </p>
      </div>
    </div>
  );
}
