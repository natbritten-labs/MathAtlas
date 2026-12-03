'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const W = 700;
const H = 450;

// Decompose any representation by computing inner products with irreducibles

interface GroupChoice {
  name: string;
  order: number;
  classSizes: number[];
  classLabels: string[];
  irreps: { name: string; chars: number[]; color: string }[];
}

const GROUPS: GroupChoice[] = [
  {
    name: 'S₃',
    order: 6,
    classSizes: [1, 3, 2],
    classLabels: ['{e}', '(ab)', '(abc)'],
    irreps: [
      { name: 'trivial', chars: [1, 1, 1], color: '#f472b6' },
      { name: 'sign', chars: [1, -1, 1], color: '#a78bfa' },
      { name: 'standard', chars: [2, 0, -1], color: '#22d3ee' },
    ],
  },
  {
    name: 'D₄',
    order: 8,
    classSizes: [1, 1, 2, 2, 2],
    classLabels: ['{e}', '{r\u00B2}', '{r,r\u00B3}', '{s,r\u00B2s}', '{rs,r\u00B3s}'],
    irreps: [
      { name: 'triv', chars: [1, 1, 1, 1, 1], color: '#f472b6' },
      { name: 'sign', chars: [1, 1, 1, -1, -1], color: '#a78bfa' },
      { name: '\u03C72', chars: [1, 1, -1, 1, -1], color: '#34d399' },
      { name: '\u03C73', chars: [1, 1, -1, -1, 1], color: '#fbbf24' },
      { name: 'std', chars: [2, -2, 0, 0, 0], color: '#22d3ee' },
    ],
  },
];

interface RepToDecompose {
  name: string;
  chars: number[];
}

const REPS_S3: RepToDecompose[] = [
  { name: 'regular', chars: [6, 0, 0] },
  { name: 'permutation', chars: [3, 1, 0] },
  { name: 'natural (on R\u00B3)', chars: [3, 1, 0] },
  { name: 'sign \u2297 standard', chars: [2, 0, -1] },
];

const REPS_D4: RepToDecompose[] = [
  { name: 'regular', chars: [8, 0, 0, 0, 0] },
  { name: 'perm on vertices', chars: [4, 0, 0, 0, 2] },
];

export function RegularRepDecompositionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [repIdx, setRepIdx] = useState(0);

  const group = GROUPS[groupIdx];
  const reps = groupIdx === 0 ? REPS_S3 : REPS_D4;
  const rep = reps[Math.min(repIdx, reps.length - 1)];

  const multiplicities = group.irreps.map((irrep) => {
    let sum = 0;
    for (let k = 0; k < group.classSizes.length; k++) {
      sum += group.classSizes[k] * rep.chars[k] * irrep.chars[k];
    }
    return Math.round(sum / group.order);
  });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Decomposing "${rep.name}" Representation of ${group.name}`, W / 2, 28);

    // Show character of the representation
    const tableY = 60;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Character of representation to decompose:', W / 2, tableY);

    const colW = Math.min(120, (W - 100) / group.classSizes.length);
    const tableStartX = (W - group.classSizes.length * colW) / 2;

    group.classLabels.forEach((label, j) => {
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText(label, tableStartX + j * colW + colW / 2, tableY + 20);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(String(rep.chars[j]), tableStartX + j * colW + colW / 2, tableY + 40);
    });

    // Computation for each irrep
    const compY = tableY + 70;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, 'Multiplicity = (1/|G|) \u2211 |C| \u00B7 \u03C7(g) \u00B7 \u03C7_i(g)', 40, compY);

    group.irreps.forEach((irrep, i) => {
      const rowY = compY + 30 + i * 50;

      // Name
      ctx.fillStyle = irrep.color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(irrep.name, 40, rowY);

      // Computation
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      const terms = group.classSizes.map((size, k) =>
        `${size}\u00B7${rep.chars[k]}\u00B7${irrep.chars[k]}`,
      );
      ctx.fillText(
        `= (1/${group.order})(${terms.join(' + ')})`,
        120,
        rowY,
      );

      // Result
      const mult = multiplicities[i];
      ctx.fillStyle = mult > 0 ? '#34d399' : '#475569';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`= ${mult}`, W - 40, rowY);

      // Visual bar
      if (mult > 0) {
        const barWidth = mult * 40;
        ctx.fillStyle = irrep.color + '40';
        ctx.fillRect(W - 40 - barWidth - 10, rowY - 12, barWidth, 16);
        ctx.strokeStyle = irrep.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(W - 40 - barWidth - 10, rowY - 12, barWidth, 16);
      }
    });

    // Final decomposition
    const resultY = compY + 30 + group.irreps.length * 50 + 20;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';

    const parts: string[] = [];
    group.irreps.forEach((irrep, i) => {
      if (multiplicities[i] > 0) {
        parts.push(multiplicities[i] > 1 ? `${multiplicities[i]}\u00B7${irrep.name}` : irrep.name);
      }
    });
    ctx.fillText(`${rep.name} = ${parts.join(' \u2295 ')}`, W / 2, resultY);

    // Dimension check
    const dimCheck = group.irreps.reduce((sum, irrep, i) => sum + multiplicities[i] * irrep.chars[0], 0);
    ctx.fillStyle = dimCheck === rep.chars[0] ? '#34d399' : '#f87171';
    ctx.font = '11px monospace';
    ctx.fillText(`dim check: ${dimCheck} = ${rep.chars[0]} \u2713`, W / 2, resultY + 22);

  }, [group, rep, multiplicities]);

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
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Group:</label>
          {GROUPS.map((g, idx) => (
            <ToggleButton
              pressed={groupIdx === idx}
              onPressedChange={() => { setGroupIdx(idx); setRepIdx(0); }}
              key={g.name}
              className="font-mono"
            >
              {g.name}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Decompose:</label>
          {reps.map((r, idx) => (
            <ToggleButton
              pressed={repIdx === idx}
              onPressedChange={() => setRepIdx(idx)}
              key={r.name}
            >
              {r.name}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          The multiplicity of each irreducible is computed via the inner product formula.
          Every representation decomposes uniquely (up to isomorphism) into irreducibles.
        </p>
      </div>
    </div>
  );
}
