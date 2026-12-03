'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const W = 700;
const H = 450;

// Burnside's lemma: count distinct colorings of a necklace
// Using Z/n acting on n beads with k colors

const BEAD_COLORS = ['#f472b6', '#22d3ee', '#34d399', '#fbbf24'];

export function BurnsideCountingDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [numBeads, setNumBeads] = useState(4);
  const [numColors, setNumColors] = useState(2);

  // Compute Burnside's count
  const computeBurnside = useCallback(() => {
    const n = numBeads;
    const k = numColors;
    // For Z/n (rotational symmetry only):
    // # orbits = (1/n) * sum_{d|n} phi(n/d) * k^d
    // Simplified: (1/n) * sum_{r=0}^{n-1} k^gcd(r,n)
    let totalFixed = 0;
    const fixedPerElement: { rotation: number; fixed: number; gcdVal: number }[] = [];

    for (let r = 0; r < n; r++) {
      const g = gcd(r, n);
      const fixed = Math.pow(k, g);
      totalFixed += fixed;
      fixedPerElement.push({ rotation: r, fixed, gcdVal: g });
    }

    return {
      numOrbits: totalFixed / n,
      fixedPerElement,
      totalFixed,
    };
  }, [numBeads, numColors]);

  const result = computeBurnside();

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const n = numBeads;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Burnside's Lemma: Distinct ${numColors}-Color Necklaces with ${n} Beads`, W / 2, 28);

    // Draw the necklace template
    const cx = 160, cy = 170, radius = 70;

    // Ring
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Beads
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      const bx = cx + Math.cos(angle) * radius;
      const by = cy + Math.sin(angle) * radius;

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(bx, by, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), bx, by);
    }
    ctx.textBaseline = 'alphabetic';

    // Colors legend
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Colors:', cx - 60, cy + radius + 40);
    const colorSpacing = Math.min(40, 120 / numColors);
    for (let c = 0; c < numColors; c++) {
      ctx.fillStyle = BEAD_COLORS[c];
      ctx.beginPath();
      ctx.arc(cx - 60 + c * colorSpacing + 55, cy + radius + 36, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right panel: Burnside computation
    const panelX = 320;
    let panelY = 60;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("Burnside's Formula:", panelX, panelY);
    ctx.fillStyle = '#f472b6';
    ctx.font = '12px monospace';
    ctx.fillText('# distinct = (1/|G|) \u2211 |Fix(g)|', panelX, panelY + 20);
    panelY += 50;

    // Table of fixed points per rotation
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    fillMathText(ctx, 'Rotation    gcd(r,n)    |Fix| = k^gcd', panelX, panelY);
    panelY += 6;

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(panelX, panelY);
    ctx.lineTo(panelX + 310, panelY);
    ctx.stroke();
    panelY += 4;

    result.fixedPerElement.forEach((fe) => {
      ctx.fillStyle = fe.rotation === 0 ? '#34d399' : '#94a3b8';
      ctx.font = '11px monospace';
      fillMathText(ctx, `r = ${fe.rotation}`.padEnd(12) +
        `gcd = ${fe.gcdVal}`.padEnd(14) +
        `${numColors}^${fe.gcdVal} = ${fe.fixed}`,
        panelX,
        panelY + 12,
      );
      panelY += 18;
    });

    panelY += 10;
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(panelX, panelY);
    ctx.lineTo(panelX + 310, panelY);
    ctx.stroke();

    // Sum
    panelY += 16;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.fillText(`Total |Fix| = ${result.totalFixed}`, panelX, panelY);

    panelY += 24;
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(
      `# distinct = ${result.totalFixed} / ${n} = ${result.numOrbits}`,
      panelX,
      panelY,
    );

    // Bottom
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `There are ${result.numOrbits} distinct ${numColors}-color necklaces with ${n} beads (up to rotation)`,
      W / 2,
      H - 20,
    );

  }, [numBeads, numColors, result]);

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
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4">
          <div>
            <label className="block text-xs font-medium text-foreground/80 mb-1">Beads</label>
            <RangeInput
              min={2}
              max={8}
              value={numBeads}
              onChange={(e) => setNumBeads(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-xs font-mono text-gray-500 ml-1">{numBeads}</span>
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground/80 mb-1">Colors</label>
            <RangeInput
              min={2}
              max={4}
              value={numColors}
              onChange={(e) => setNumColors(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-xs font-mono text-gray-500 ml-1">{numColors}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Burnside&apos;s lemma counts the number of distinct objects under a group action.
          Here we count necklaces up to rotational symmetry (cyclic group Z/n).
        </p>
      </div>
    </div>
  );
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a;
}
