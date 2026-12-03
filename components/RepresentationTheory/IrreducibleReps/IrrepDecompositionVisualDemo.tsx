'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 450;

// Regular representation of S3 decomposes as: trivial + sign + 2*standard
// We visualize this as a 6D space being split into invariant subspaces

interface SubspaceBlock {
  name: string;
  dim: number;
  multiplicity: number;
  color: string;
}

const DECOMPOSITION: SubspaceBlock[] = [
  { name: 'trivial', dim: 1, multiplicity: 1, color: '#f472b6' },
  { name: 'sign', dim: 1, multiplicity: 1, color: '#a78bfa' },
  { name: 'standard', dim: 2, multiplicity: 2, color: '#22d3ee' },
];

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function IrrepDecompositionVisualDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [decomposed, setDecomposed] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);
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

    const t = easeInOut(animProgress);

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Decomposing the Regular Representation of S₃', W / 2, 30);

    // The 6x6 block starts unified, then splits into blocks
    const blockSize = 45;
    const totalSize = 6 * blockSize;
    const startX = (W - totalSize) / 2;
    const startY = 60;

    // Unified big matrix (fading out)
    const unifiedAlpha = 1 - t;
    if (unifiedAlpha > 0.01) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 6; j++) {
          const x = startX + j * blockSize;
          const y = startY + i * blockSize;
          ctx.fillStyle = `rgba(244, 114, 182, ${0.15 * unifiedAlpha})`;
          ctx.fillRect(x + 1, y + 1, blockSize - 2, blockSize - 2);
          ctx.strokeStyle = `rgba(244, 114, 182, ${0.3 * unifiedAlpha})`;
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x + 1, y + 1, blockSize - 2, blockSize - 2);
        }
      }
    }

    // Decomposed blocks (fading in)
    if (t > 0.01) {
      let blockOffset = 0;
      DECOMPOSITION.forEach((block) => {
        const totalDim = block.dim * block.multiplicity;
        for (let m = 0; m < block.multiplicity; m++) {
          const rowStart = blockOffset + m * block.dim;
          for (let i = 0; i < block.dim; i++) {
            for (let j = 0; j < block.dim; j++) {
              // Target position (block diagonal)
              const targetX = startX + (rowStart + j) * blockSize;
              const targetY = startY + (rowStart + i) * blockSize;

              // Current position (lerp from spread out to block diagonal)
              const x = targetX;
              const y = targetY;

              ctx.fillStyle = hexToRgba(block.color, t * 0.4);
              ctx.fillRect(x + 1, y + 1, blockSize - 2, blockSize - 2);
              ctx.strokeStyle = hexToRgba(block.color, t * 0.9);
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 1, y + 1, blockSize - 2, blockSize - 2);

              // Glow on diagonal entries during animation
              if (i === j && t > 0.5) {
                ctx.shadowColor = block.color;
                ctx.shadowBlur = 6 * t;
                ctx.fillStyle = hexToRgba(block.color, t * 0.15);
                ctx.fillRect(x + 1, y + 1, blockSize - 2, blockSize - 2);
                ctx.shadowBlur = 0;
              }

              // Show entry values in decomposed blocks
              if (t > 0.7) {
                const entryAlpha = (t - 0.7) / 0.3;
                ctx.fillStyle = hexToRgba(block.color, entryAlpha * 0.8);
                ctx.font = 'bold 12px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const val = i === j ? '\u2022' : '0';
                ctx.fillText(val, x + blockSize / 2, y + blockSize / 2);
                ctx.textBaseline = 'alphabetic';
              }
            }
          }
        }

        // Block label
        if (t > 0.5) {
          const labelAlpha = (t - 0.5) / 0.5;
          const labelY = startY + blockOffset * blockSize + (totalDim * blockSize) / 2;
          ctx.fillStyle = hexToRgba(block.color, labelAlpha);
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(
            `${block.name} (dim ${block.dim})${block.multiplicity > 1 ? ` \u00D7${block.multiplicity}` : ''}`,
            startX + totalSize + 20,
            labelY,
          );

          // Bracket
          ctx.strokeStyle = hexToRgba(block.color, labelAlpha * 0.7);
          ctx.lineWidth = 2;
          const bracketX = startX + totalSize + 10;
          const bracketTop = startY + blockOffset * blockSize + 4;
          const bracketBot = startY + (blockOffset + totalDim) * blockSize - 4;
          ctx.beginPath();
          ctx.moveTo(bracketX, bracketTop);
          ctx.lineTo(bracketX + 6, bracketTop);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(bracketX + 6, bracketTop);
          ctx.lineTo(bracketX + 6, bracketBot);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(bracketX, bracketBot);
          ctx.lineTo(bracketX + 6, bracketBot);
          ctx.stroke();
        }

        blockOffset += totalDim;
      });
    }

    // Bottom equation
    const eqY = startY + totalSize + 40;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';

    const regAlpha = lerp(1, 0.5, t);
    const decompAlpha = lerp(0.3, 1, t);

    ctx.globalAlpha = regAlpha;
    ctx.fillText('C[S₃]  =', W / 2 - 160, eqY);
    ctx.globalAlpha = decompAlpha;
    ctx.fillStyle = '#f472b6';
    ctx.fillText('trivial', W / 2 - 80, eqY);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('\u2295', W / 2 - 30, eqY);
    ctx.fillStyle = '#a78bfa';
    ctx.fillText('sign', W / 2, eqY);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('\u2295', W / 2 + 35, eqY);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('standard\u00B2', W / 2 + 90, eqY);
    ctx.globalAlpha = 1;

    // Dimension check
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('1 + 1 + 2\u00B72 = 6 = |S₃|', W / 2, eqY + 25);

  }, [animProgress]);

  const animate = useCallback(() => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const duration = 1.5;
    const progress = Math.min(elapsed / duration, 1);
    setAnimProgress(decomposed ? progress : 1 - progress);
    if (progress < 1) {
      animRef.current = requestAnimationFrame(animate);
    }
  }, [decomposed]);

  const toggleDecomposition = useCallback(() => {
    setDecomposed((prev) => !prev);
    startTimeRef.current = performance.now();
    cancelAnimationFrame(animRef.current);
    animRef.current = requestAnimationFrame(animate);
  }, [animate]);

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
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50">
        <ActionButton primary size="default" onClick={toggleDecomposition}>
          {decomposed ? 'Reassemble' : 'Decompose into Irreducibles'}
        </ActionButton>
        <p className="text-xs text-muted-foreground mt-2">
          The regular representation (where G acts on itself) decomposes into a direct sum of
          irreducibles, each appearing with multiplicity equal to its dimension.
        </p>
      </div>
    </div>
  );
}
