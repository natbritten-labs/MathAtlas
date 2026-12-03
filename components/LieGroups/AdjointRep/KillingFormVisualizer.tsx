'use client';

import React, { useRef, useEffect, useState } from 'react';

/**
 * Killing Form Visualizer — Show B(e_i, e_j) as a heatmap grid.
 * For so(3): proportional to -2 delta_{ij} (diagonal, negative).
 * For sl(2,R): indefinite form. Dropdown to switch algebras.
 * Annotates whether form is negative-definite (compact), indefinite, or degenerate.
 */
export function KillingFormVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [algebra, setAlgebra] = useState<'so3' | 'sl2r' | 'heis'>('so3');

  const WIDTH = 550;
  const HEIGHT = 380;

  // Killing form matrices B(e_i, e_j) = tr(ad(e_i) ad(e_j))
  const getKillingForm = (alg: string): { matrix: number[][]; labels: string[]; name: string } => {
    if (alg === 'so3') {
      // For so(3): B(e_i, e_j) = -2 delta_{ij}
      return {
        matrix: [
          [-2, 0, 0],
          [0, -2, 0],
          [0, 0, -2],
        ],
        labels: ['e1', 'e2', 'e3'],
        name: 'so(3)',
      };
    } else if (alg === 'sl2r') {
      // For sl(2,R) with basis {H, E, F}: B = 8 * [[1,0,0],[0,0,1/2],[0,1/2,0]]
      // Actually B(H,H) = 8, B(E,F) = B(F,E) = 4, rest 0
      return {
        matrix: [
          [8, 0, 0],
          [0, 0, 4],
          [0, 4, 0],
        ],
        labels: ['H', 'E', 'F'],
        name: 'sl(2,R)',
      };
    } else {
      // Heisenberg algebra (nilpotent): Killing form is identically 0 (degenerate)
      return {
        matrix: [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
        labels: ['X', 'Y', 'Z'],
        name: 'Heisenberg',
      };
    }
  };

  const classifyForm = (matrix: number[][]): { type: string; color: string } => {
    // Compute eigenvalues for 3x3 (use characteristic traits)
    // For our known matrices, classify directly
    const allZero = matrix.every((row) => row.every((v) => v === 0));
    if (allZero) return { type: 'Degenerate (zero)', color: '#fb923c' };

    // Check diagonal dominance for simple classification

    // For proper classification, compute eigenvalues of the symmetric part
    // For our known small matrices, we can be explicit
    const trace = matrix[0][0] + matrix[1][1] + matrix[2][2];

    // Compute determinant
    const det =
      matrix[0][0] * (matrix[1][1] * matrix[2][2] - matrix[1][2] * matrix[2][1]) -
      matrix[0][1] * (matrix[1][0] * matrix[2][2] - matrix[1][2] * matrix[2][0]) +
      matrix[0][2] * (matrix[1][0] * matrix[2][1] - matrix[1][1] * matrix[2][0]);

    // For so(3): all eigenvalues -2 -> negative definite
    // For sl(2,R): eigenvalues are 8, 4, -4 -> indefinite
    // For Heisenberg: all 0 -> degenerate

    if (det === 0 && trace === 0) return { type: 'Degenerate (zero)', color: '#fb923c' };

    // Check if all diagonal entries have same sign and off-diagonal small
    const diag = [matrix[0][0], matrix[1][1], matrix[2][2]];
    if (diag.every((d) => d < 0) && matrix[0][1] === 0 && matrix[0][2] === 0 && matrix[1][2] === 0) {
      return { type: 'Negative-definite (compact)', color: '#4ade80' };
    }

    return { type: 'Indefinite (non-compact)', color: '#60a5fa' };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const { matrix, labels, name } = getKillingForm(algebra);
    const classification = classifyForm(matrix);

    // Find max absolute value for color scaling
    let maxAbs = 0;
    matrix.forEach((row) => row.forEach((v) => { maxAbs = Math.max(maxAbs, Math.abs(v)); }));
    if (maxAbs === 0) maxAbs = 1;

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`Killing Form: ${name}`, 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('B(X,Y) = tr(ad(X) ad(Y))', 14, 42);

      const pulse = 0.85 + 0.15 * Math.sin(time * 1.5);

      // Heatmap grid
      const gridX = 60;
      const gridY = 80;
      const cellSize = 80;
      const n = 3;

      // Column labels
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '13px monospace';
        const labelW = ctx.measureText(labels[j]).width;
        ctx.fillText(labels[j], gridX + j * cellSize + cellSize / 2 - labelW / 2, gridY - 12);
      }

      // Row labels
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.font = '13px monospace';
        ctx.fillText(labels[i], gridX - 30, gridY + i * cellSize + cellSize / 2 + 5);
      }

      // Draw cells
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const val = matrix[i][j];
          const cx = gridX + j * cellSize;
          const cy = gridY + i * cellSize;
          const normalized = val / maxAbs;

          // Cell color
          let r = 20, g = 20, b = 35;
          if (val > 0) {
            const intensity = Math.abs(normalized);
            r = Math.floor(30 + 200 * intensity * pulse);
            g = Math.floor(60 + 100 * intensity * pulse);
            b = Math.floor(120 + 130 * intensity * pulse);
          } else if (val < 0) {
            const intensity = Math.abs(normalized);
            r = Math.floor(180 * intensity * pulse + 30);
            g = Math.floor(30 + 40 * intensity);
            b = Math.floor(50 + 60 * intensity);
          }

          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.fillRect(cx, cy, cellSize - 3, cellSize - 3);

          // Cell glow for non-zero
          if (val !== 0) {
            const glowColor = val > 0
              ? `rgba(96, 165, 250, ${0.15 * pulse})`
              : `rgba(239, 68, 68, ${0.15 * pulse})`;
            ctx.fillStyle = glowColor;
            ctx.fillRect(cx, cy, cellSize - 3, cellSize - 3);
          }

          // Cell border
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx, cy, cellSize - 3, cellSize - 3);

          // Value text
          ctx.fillStyle = val === 0 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.9)';
          ctx.font = 'bold 16px monospace';
          const text = val.toString();
          const tw = ctx.measureText(text).width;
          ctx.fillText(text, cx + (cellSize - 3) / 2 - tw / 2, cy + (cellSize - 3) / 2 + 6);

          // Subscript label
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.font = '9px monospace';
          ctx.fillText(`B(${labels[i]},${labels[j]})`, cx + 4, cy + cellSize - 12);
        }
      }

      // Info panel on the right
      const panelX = gridX + n * cellSize + 30;
      const panelY = gridY;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Properties:', panelX, panelY + 10);

      // Classification
      ctx.fillStyle = classification.color;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(classification.type, panelX, panelY + 32);

      // Additional info
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';

      if (algebra === 'so3') {
        ctx.fillText('B = -2I', panelX, panelY + 58);
        ctx.fillText('Negative-definite', panelX, panelY + 76);
        ctx.fillText('=> SO(3) is compact', panelX, panelY + 94);
        ctx.fillText('Semisimple: det(B) ≠ 0', panelX, panelY + 120);
      } else if (algebra === 'sl2r') {
        ctx.fillText('Has both ± eigenvalues', panelX, panelY + 58);
        ctx.fillText('=> SL(2,R) is non-compact', panelX, panelY + 76);
        ctx.fillText('Semisimple: det(B) ≠ 0', panelX, panelY + 94);
        ctx.fillText('Signature: (1,2) or (2,1)', panelX, panelY + 120);
      } else {
        ctx.fillText('B = 0 (all entries)', panelX, panelY + 58);
        ctx.fillText('Nilpotent algebra', panelX, panelY + 76);
        ctx.fillText('NOT semisimple', panelX, panelY + 94);
      }

      // Color legend
      const legY = HEIGHT - 60;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Color key:', 14, legY);

      ctx.fillStyle = 'rgb(230, 160, 250)';
      ctx.fillRect(14, legY + 8, 20, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('Positive', 40, legY + 18);

      ctx.fillStyle = 'rgb(210, 70, 110)';
      ctx.fillRect(110, legY + 8, 20, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('Negative', 136, legY + 18);

      ctx.fillStyle = 'rgb(20, 20, 35)';
      ctx.fillRect(210, legY + 8, 20, 12);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.strokeRect(210, legY + 8, 20, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText('Zero', 236, legY + 18);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [algebra]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>Algebra:</span>
          <select
            value={algebra}
            onChange={(e) => setAlgebra(e.target.value as 'so3' | 'sl2r' | 'heis')}
            className="bg-gray-800 text-gray-200 rounded px-2 py-1 border border-gray-600"
          >
            <option value="so3">so(3) — compact</option>
            <option value="sl2r">sl(2,R) — non-compact</option>
            <option value="heis">Heisenberg — nilpotent</option>
          </select>
        </label>
        <span className="text-gray-500 text-xs">Killing form determines compactness and semisimplicity</span>
      </div>
    </div>
  );
}
