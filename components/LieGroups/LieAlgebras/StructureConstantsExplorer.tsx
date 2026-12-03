'use client';

import React, { useRef, useEffect, useState } from 'react';
import { fillMathText } from '@/lib/math-text';

/**
 * Structure Constants Explorer — a 3D "cube" of structure constants c^k_{ij}
 * rendered as a grid with color intensity. Dropdown to select algebra:
 * so(3), su(2), sl(2,R). Hover cells to see bracket computation.
 * Verifies Jacobi identity.
 */
export function StructureConstantsExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [algebra, setAlgebra] = useState<'so3' | 'su2' | 'sl2r'>('so3');
  const [hoveredCell, setHoveredCell] = useState<{ i: number; j: number; k: number } | null>(null);
  const [, setMousePos] = useState({ x: 0, y: 0 });

  const WIDTH = 550;
  const HEIGHT = 400;

  // Structure constants for each algebra (3-dimensional)
  // c^k_{ij} means [e_i, e_j] = sum_k c^k_{ij} e_k
  const getConstants = (alg: string): number[][][] => {
    // c[i][j][k] = c^k_{ij}
    const c = Array.from({ length: 3 }, () =>
      Array.from({ length: 3 }, () => Array(3).fill(0))
    );

    if (alg === 'so3' || alg === 'su2') {
      // [e1,e2] = e3, [e2,e3] = e1, [e3,e1] = e2
      // Levi-Civita symbol (for su(2), same structure constants)
      c[0][1][2] = 1;  c[1][0][2] = -1;
      c[1][2][0] = 1;  c[2][1][0] = -1;
      c[2][0][1] = 1;  c[0][2][1] = -1;
    } else if (alg === 'sl2r') {
      // Basis: H, E, F with [H,E]=2E, [H,F]=-2F, [E,F]=H
      // e0=H, e1=E, e2=F
      c[0][1][1] = 2;   c[1][0][1] = -2;  // [H,E]=2E
      c[0][2][2] = -2;  c[2][0][2] = 2;   // [H,F]=-2F
      c[1][2][0] = 1;   c[2][1][0] = -1;  // [E,F]=H
    }
    return c;
  };

  const basisLabels = (alg: string): string[] => {
    if (alg === 'so3') return ['e₁', 'e₂', 'e₃'];
    if (alg === 'su2') return ['e₁', 'e₂', 'e₃'];
    return ['H', 'E', 'F'];
  };

  // The indices of the structure constants: c^1_{ij} for e₁, c^H_{ij} for H.
  const indexLabels = (alg: string): string[] => {
    if (alg === 'so3' || alg === 'su2') return ['1', '2', '3'];
    return ['H', 'E', 'F'];
  };

  const algebraNames: Record<string, string> = {
    so3: 'so(3)',
    su2: 'su(2)',
    sl2r: 'sl(2,R)',
  };

  // Verify Jacobi identity: [X,[Y,Z]] + [Y,[Z,X]] + [Z,[X,Y]] = 0
  const verifyJacobi = (c: number[][][]): number => {
    let maxErr = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 3; k++) {
          for (let m = 0; m < 3; m++) {
            // [[e_i, [e_j, e_k]]]_m + cyclic
            let val = 0;
            for (let p = 0; p < 3; p++) {
              val += c[i][p][m] * c[j][k][p]; // [e_i, [e_j,e_k]]
              val += c[j][p][m] * c[k][i][p]; // [e_j, [e_k,e_i]]
              val += c[k][p][m] * c[i][j][p]; // [e_k, [e_i,e_j]]
            }
            maxErr = Math.max(maxErr, Math.abs(val));
          }
        }
      }
    }
    return maxErr;
  };

  const getCanvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getCanvasPos(e);
    setMousePos(pos);

    // Check if hovering over any cell in any of the 3 grids
    const gridStartX = 30;
    const gridStartY = 96;
    const cellSize = 44;
    const gridGap = 150;

    let found = false;
    for (let k = 0; k < 3; k++) {
      const gx = gridStartX + k * gridGap;
      const gy = gridStartY;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const cx = gx + j * cellSize;
          const cy = gy + i * cellSize;
          if (pos.x >= cx && pos.x < cx + cellSize && pos.y >= cy && pos.y < cy + cellSize) {
            setHoveredCell({ i, j, k });
            found = true;
          }
        }
      }
    }
    if (!found) setHoveredCell(null);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const constants = getConstants(algebra);
    const labels = basisLabels(algebra);
    const indices = indexLabels(algebra);
    const jacobiErr = verifyJacobi(constants);

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`Structure Constants: ${algebraNames[algebra]}`, 14, 24);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      fillMathText(ctx, '[e_i, e_j] = Σ_k c^k_{ij} e_k', 14, 42);

      // Draw 3 grids side by side, one for each k
      const gridStartX = 30;
      const gridStartY = 96;
      const cellSize = 44;
      const gridGap = 155;

      const pulse = 0.8 + 0.2 * Math.sin(time * 1.5);

      for (let k = 0; k < 3; k++) {
        const gx = gridStartX + k * gridGap;
        const gy = gridStartY;

        // Grid label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '12px monospace';
        fillMathText(ctx, `c^${indices[k]}_{ij}`, gx + cellSize * 0.8, gy - 10);

        // Row and column labels
        for (let n = 0; n < 3; n++) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          ctx.font = '10px monospace';
          ctx.fillText(labels[n], gx + n * cellSize + cellSize / 2 - 5, gy - 24);
          ctx.fillText(labels[n], gx - 22, gy + n * cellSize + cellSize / 2 + 3);
        }

        // i/j labels
        if (k === 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.font = '10px monospace';
          ctx.fillText('j ->', gx + cellSize * 0.5, gy - 36);
          ctx.save();
          ctx.translate(gx - 34, gy + cellSize * 1.2);
          ctx.rotate(-Math.PI / 2);
          ctx.fillText('i ->', 0, 0);
          ctx.restore();
        }

        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            const val = constants[i][j][k];
            const cx = gx + j * cellSize;
            const cy = gy + i * cellSize;

            // Cell background based on value
            let r = 10, g = 10, b = 26;
            if (val > 0) {
              const intensity = Math.min(1, Math.abs(val) / 2);
              r = Math.floor(30 + 70 * intensity);
              g = Math.floor(80 + 140 * intensity);
              b = Math.floor(50 + 80 * intensity);
            } else if (val < 0) {
              const intensity = Math.min(1, Math.abs(val) / 2);
              r = Math.floor(80 + 160 * intensity);
              g = Math.floor(30 + 30 * intensity);
              b = Math.floor(40 + 50 * intensity);
            }

            // Highlight hovered cell
            const isHovered = hoveredCell && hoveredCell.i === i && hoveredCell.j === j && hoveredCell.k === k;
            if (isHovered) {
              r = Math.min(255, r + 40);
              g = Math.min(255, g + 40);
              b = Math.min(255, b + 40);
            }

            ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            ctx.fillRect(cx, cy, cellSize - 2, cellSize - 2);

            // Cell border
            ctx.strokeStyle = isHovered
              ? `rgba(244, 63, 94, ${0.8 * pulse})`
              : 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = isHovered ? 2 : 0.5;
            ctx.strokeRect(cx, cy, cellSize - 2, cellSize - 2);

            // Value text
            ctx.fillStyle = val === 0
              ? 'rgba(255, 255, 255, 0.2)'
              : 'rgba(255, 255, 255, 0.9)';
            ctx.font = 'bold 14px monospace';
            const text = val === 0 ? '0' : (val > 0 ? `+${val}` : `${val}`);
            const textWidth = ctx.measureText(text).width;
            ctx.fillText(text, cx + (cellSize - 2) / 2 - textWidth / 2, cy + (cellSize - 2) / 2 + 5);
          }
        }
      }

      // Hover info panel
      if (hoveredCell) {
        const { i, j, k } = hoveredCell;
        const val = constants[i][j][k];
        const panelX = 30;
        const panelY = gridStartY + 3 * cellSize + 30;

        ctx.fillStyle = 'rgba(30, 30, 50, 0.9)';
        ctx.fillRect(panelX - 5, panelY - 16, 490, 60);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(panelX - 5, panelY - 16, 490, 60);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.font = '12px monospace';
        fillMathText(ctx, `c^${indices[k]}_{${indices[i]},${indices[j]}} = ${val}`, panelX, panelY);

        // Show the bracket
        let bracketResult = '';
        const terms: string[] = [];
        for (let m = 0; m < 3; m++) {
          if (constants[i][j][m] !== 0) {
            terms.push(`${constants[i][j][m] > 0 ? '+' : ''}${constants[i][j][m]}${labels[m]}`);
          }
        }
        bracketResult = terms.length > 0 ? terms.join(' ') : '0';
        ctx.fillText(`[${labels[i]}, ${labels[j]}] = ${bracketResult}`, panelX, panelY + 20);

        // Antisymmetry check
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '11px monospace';
        fillMathText(ctx, `(antisymmetry: c^${indices[k]}_{${indices[j]},${indices[i]}} = ${constants[j][i][k]})`, panelX, panelY + 38);
      }

      // Jacobi identity verification
      const jacobiY = HEIGHT - 20;
      const jacobiOk = jacobiErr < 0.001;
      ctx.fillStyle = jacobiOk ? 'rgba(74, 222, 128, 0.7)' : 'rgba(239, 68, 68, 0.7)';
      ctx.font = '11px monospace';
      ctx.fillText(
        `Jacobi identity: ${jacobiOk ? 'VERIFIED' : 'FAILED'} (max error = ${jacobiErr.toFixed(6)})`,
        14, jacobiY
      );

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [algebra, hoveredCell]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredCell(null)}
      />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex items-center gap-2">
          <span>Algebra:</span>
          <select
            value={algebra}
            onChange={(e) => setAlgebra(e.target.value as 'so3' | 'su2' | 'sl2r')}
            className="bg-gray-800 text-gray-200 rounded px-2 py-1 border border-gray-600"
          >
            <option value="so3">so(3)</option>
            <option value="su2">su(2)</option>
            <option value="sl2r">sl(2,R)</option>
          </select>
        </label>
        <span className="text-gray-500 text-xs">Hover cells for bracket details</span>
      </div>
    </div>
  );
}
