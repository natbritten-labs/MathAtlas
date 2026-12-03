'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const W = 700;
const H = 400;

// Visualize Sym^2(V) and Alt^2(V) for the standard representation of S3

export function SymmetricAntisymmetricDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showSym, setShowSym] = useState(true);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const V_dim = 2;
    const sym2Dim = (V_dim * (V_dim + 1)) / 2; // 3
    const alt2Dim = (V_dim * (V_dim - 1)) / 2; // 1

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      showSym
        ? `Sym\u00B2(standard) = Symmetric Square (dim ${sym2Dim})`
        : `\u039B\u00B2(standard) = Exterior Square (dim ${alt2Dim})`,
      W / 2,
      28,
    );

    // Draw V tensor V as a 2x2 grid
    const gridX = 100, gridY = 80, cellSize = 100;
    const labels = ['e1', 'e2'];

    // Grid labels
    ctx.fillStyle = '#f472b6';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    labels.forEach((label, i) => {
      ctx.fillText(label, gridX + i * cellSize + cellSize / 2, gridY - 12);
      ctx.fillText(label, gridX - 20, gridY + i * cellSize + cellSize / 2 + 5);
    });

    // Tensor product grid
    for (let i = 0; i < V_dim; i++) {
      for (let j = 0; j < V_dim; j++) {
        const x = gridX + j * cellSize;
        const y = gridY + i * cellSize;

        const isDiag = i === j;
        const isUpperTriangle = i < j;
        const isLowerTriangle = i > j;

        let color = '#334155';
        let alpha = '20';
        if (showSym) {
          // Sym^2 includes diagonal + upper triangle (with mirrored lower)
          if (isDiag || isUpperTriangle) { color = '#f472b6'; alpha = '30'; }
          if (isLowerTriangle) { color = '#f472b6'; alpha = '15'; }
        } else {
          // Lambda^2 includes only strictly upper triangle (with negated lower)
          if (isUpperTriangle) { color = '#a78bfa'; alpha = '30'; }
          if (isLowerTriangle) { color = '#a78bfa'; alpha = '15'; }
        }

        ctx.fillStyle = color + alpha;
        ctx.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

        const mainColor = showSym ? '#f472b6' : '#a78bfa';
        const isHighlighted = showSym ? (isDiag || isUpperTriangle) : isUpperTriangle;
        ctx.strokeStyle = isHighlighted ? mainColor : (isLowerTriangle ? mainColor + '60' : '#334155');
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

        // Tensor label
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '12px monospace';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(`${labels[i]}\u2297${labels[j]}`, x + cellSize / 2, y + cellSize / 2 - 8);

        // Show symmetrization
        if (showSym && i !== j) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '9px monospace';
          if (i < j) {
            ctx.fillText(`\u00BD(${labels[i]}\u2297${labels[j]} + ${labels[j]}\u2297${labels[i]})`, x + cellSize / 2, y + cellSize / 2 + 12);
          }
        }
        if (!showSym && i !== j) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '9px monospace';
          if (i < j) {
            ctx.fillText(`${labels[i]}\u2227${labels[j]}`, x + cellSize / 2, y + cellSize / 2 + 12);
          }
        }
        if (showSym && i === j) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '9px monospace';
          ctx.fillText(`${labels[i]}\u00B2`, x + cellSize / 2, y + cellSize / 2 + 12);
        }

        ctx.textBaseline = 'alphabetic';
      }
    }

    // Right panel: explanation
    const panelX = 380;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';

    if (showSym) {
      ctx.fillText('Symmetric Square Sym\u00B2(V):', panelX, 90);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText('Basis: {e1\u2297e1, e1\u2297e2+e2\u2297e1, e2\u2297e2}', panelX, 115);
      ctx.fillText('dim Sym\u00B2(V) = n(n+1)/2 = 3', panelX, 140);

      ctx.fillStyle = '#f472b6';
      ctx.font = '12px sans-serif';
      ctx.fillText('For S₃ standard (dim 2):', panelX, 175);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText('Sym\u00B2(std) = trivial \u2295 standard', panelX, 200);
      ctx.fillText('\u03C7 at {e}: 3, (ab): 1, (abc): 0', panelX, 225);
    } else {
      ctx.fillText('Exterior Square \u039B\u00B2(V):', panelX, 90);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText('Basis: {e1\u2227e2}', panelX, 115);
      ctx.fillText('dim \u039B\u00B2(V) = n(n-1)/2 = 1', panelX, 140);

      ctx.fillStyle = '#a78bfa';
      ctx.font = '12px sans-serif';
      ctx.fillText('For S₃ standard (dim 2):', panelX, 175);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText('\u039B\u00B2(std) = sign', panelX, 200);
      ctx.fillText('\u03C7 at {e}: 1, (ab): -1, (abc): 1', panelX, 225);
    }

    // Bottom formula
    ctx.fillStyle = '#64748b';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('V \u2297 V = Sym\u00B2(V) \u2295 \u039B\u00B2(V)', W / 2, 320);
    ctx.fillText(`dim: ${V_dim}\u00B2 = ${sym2Dim} + ${alt2Dim} = ${V_dim * V_dim}`, W / 2, 345);

  }, [showSym]);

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
      <div className="p-4 border-t border-border bg-muted/50">
        <div className="flex items-center gap-2">
          <ToggleButton pressed={showSym} onPressedChange={() => setShowSym(true)} size="default">
            Sym²(V)
          </ToggleButton>
          <ToggleButton
            pressed={!showSym}
            onPressedChange={() => setShowSym(false)}
            tone="purple"
            size="default"
          >
            Λ²(V)
          </ToggleButton>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Any tensor product V ⊗ V splits into symmetric and antisymmetric parts.
          The highlighted cells show which tensor basis elements contribute to each part.
        </p>
      </div>
    </div>
  );
}
