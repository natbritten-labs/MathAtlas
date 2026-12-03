'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 420;

// S4 acting on {1,2,3,4} by permutation
// Show the permutation matrix representation

interface Permutation {
  name: string;
  cycle: string;
  perm: number[]; // where each element goes
}

const PERMUTATIONS: Permutation[] = [
  { name: 'e', cycle: '()', perm: [0, 1, 2, 3] },
  { name: '(12)', cycle: '(1 2)', perm: [1, 0, 2, 3] },
  { name: '(123)', cycle: '(1 2 3)', perm: [1, 2, 0, 3] },
  { name: '(1234)', cycle: '(1 2 3 4)', perm: [1, 2, 3, 0] },
  { name: '(12)(34)', cycle: '(1 2)(3 4)', perm: [1, 0, 3, 2] },
  { name: '(13)(24)', cycle: '(1 3)(2 4)', perm: [2, 3, 0, 1] },
];

const COLORS = ['#f472b6', '#a78bfa', '#22d3ee', '#34d399'];

export function PermutationActionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedPerm, setSelectedPerm] = useState(0);
  const [animProgress, setAnimProgress] = useState(1);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef(0);

  const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const perm = PERMUTATIONS[selectedPerm];
    const t = easeInOut(animProgress);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Permutation Representation: ${perm.cycle}`, W / 2, 28);

    // Left: elements being permuted
    const cx = 180, cy = 200;
    const positions = [
      { x: cx - 60, y: cy - 60 },
      { x: cx + 60, y: cy - 60 },
      { x: cx + 60, y: cy + 60 },
      { x: cx - 60, y: cy + 60 },
    ];

    // Ghost positions (original)
    positions.forEach((pos, i) => {
      ctx.strokeStyle = COLORS[i] + '30';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Animated positions
    positions.forEach((pos, i) => {
      const targetPos = positions[perm.perm[i]];
      const ax = lerp(pos.x, targetPos.x, t);
      const ay = lerp(pos.y, targetPos.y, t);

      ctx.fillStyle = COLORS[i];
      ctx.beginPath();
      ctx.arc(ax, ay, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0a0a1a';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), ax, ay);
    });
    ctx.textBaseline = 'alphabetic';

    // Right: permutation matrix
    const matX = 420;
    const matY = 80;
    const cellSize = 55;
    const n = 4;

    // Labels
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    for (let j = 0; j < n; j++) {
      ctx.fillText(String(j + 1), matX + j * cellSize + cellSize / 2, matY - 8);
      ctx.textAlign = 'right';
      ctx.fillText(String(j + 1), matX - 8, matY + j * cellSize + cellSize / 2 + 4);
      ctx.textAlign = 'center';
    }

    // Matrix cells
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = matX + j * cellSize;
        const y = matY + i * cellSize;

        // Is this a 1 entry?
        const isOne = perm.perm[j] === i;
        const entryVal = lerp(i === j ? 1 : 0, isOne ? 1 : 0, t);

        if (entryVal > 0.1) {
          ctx.fillStyle = COLORS[j] + Math.floor(entryVal * 0.3 * 255).toString(16).padStart(2, '0');
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
        }

        ctx.strokeStyle = entryVal > 0.5 ? COLORS[j] + '80' : '#1e293b';
        ctx.lineWidth = entryVal > 0.5 ? 1.5 : 0.5;
        ctx.strokeRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

        // Value
        ctx.fillStyle = entryVal > 0.5 ? '#e2e8f0' : '#334155';
        ctx.font = 'bold 16px monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(entryVal > 0.5 ? '1' : '0', x + cellSize / 2, y + cellSize / 2);
      }
    }
    ctx.textBaseline = 'alphabetic';

    // Trace
    let trace = 0;
    for (let i = 0; i < n; i++) {
      if (perm.perm[i] === i) trace++;
    }
    ctx.fillStyle = '#fbbf24';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`tr = ${trace} (# of fixed points)`, matX + (n * cellSize) / 2, matY + n * cellSize + 25);

    // Order of permutation
    let order = 1;
    let current = [...perm.perm];
    while (!current.every((v, i) => v === i)) {
      const next = new Array(4);
      for (let i = 0; i < 4; i++) next[i] = current[perm.perm[i]];
      current = next;
      order++;
      if (order > 10) break;
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText(`order = ${order}`, matX + (n * cellSize) / 2, matY + n * cellSize + 45);

    // Bottom description
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Each permutation corresponds to a permutation matrix with exactly one 1 in each row and column',
      W / 2,
      H - 20,
    );

  }, [selectedPerm, animProgress]);

  const triggerAnim = useCallback((idx: number) => {
    setSelectedPerm(idx);
    setAnimProgress(0);
    startTimeRef.current = performance.now();
    cancelAnimationFrame(animRef.current);
    const step = () => {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      const progress = Math.min(elapsed / 0.8, 1);
      setAnimProgress(progress);
      if (progress < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  }, []);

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

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-2 flex-wrap">
          {PERMUTATIONS.map((p, idx) => (
            <ToggleButton
              pressed={selectedPerm === idx}
              onPressedChange={() => triggerAnim(idx)}
              key={p.name}
              className="font-mono"
            >
              {p.cycle}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          The permutation representation sends each permutation to its corresponding permutation matrix.
          The character (trace) counts fixed points.
        </p>
      </div>
    </div>
  );
}
