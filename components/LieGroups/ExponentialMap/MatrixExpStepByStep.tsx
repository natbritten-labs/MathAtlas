'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Matrix Exponential Step by Step — Taylor series visualization.
 * exp(X) = I + X + X²/2! + X³/3! + ...
 * Each partial sum transforms a 2D grid; spectral coloring by order.
 * Default X is a skew-symmetric 2×2 rotation generator.
 */
export function MatrixExpStepByStep() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [numTerms, setNumTerms] = useState(4);
  const [theta, setTheta] = useState(1.0);

  const WIDTH = 600;
  const HEIGHT = 420;

  // Spectral colors for each order
  const spectralColors = [
    '#ff4444', // 0: red (identity)
    '#ff8800', // 1: orange
    '#ffcc00', // 2: yellow
    '#44cc44', // 3: green
    '#2288ff', // 4: blue
    '#8844ff', // 5: indigo
    '#cc44ff', // 6: violet
    '#ff44aa', // 7: rose
    '#44ffcc', // 8: teal
    '#ffaa44', // 9: amber
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Matrix X = [[0, -θ], [θ, 0]] (skew-symmetric, generates rotation)
    // X^n follows a pattern:
    // X^0 = I, X^1 = X, X^2 = -θ²I, X^3 = -θ³X/θ = -θ²X, etc.
    // Partial sum of exp(X) converges to [[cos θ, -sin θ], [sin θ, cos θ]]

    const computePartialSum = (terms: number, th: number): [number, number, number, number] => {
      // exp([[0, -θ], [θ, 0]]) = [[cos θ, -sin θ], [sin θ, cos θ]]
      // Taylor: Σ X^n/n!
      // We'll compute term by term
      let a = 0, b = 0, c = 0, d = 0; // [[a, b], [c, d]]

      for (let n = 0; n < terms; n++) {
        const factorial = factorialOf(n);
        // X^n for skew-symmetric:
        // n=0: I = [[1,0],[0,1]]
        // n=1: [[0,-θ],[θ,0]]
        // n=2: [[-θ²,0],[0,-θ²]]
        // n=3: [[0,θ³],[-θ³,0]]
        // n=4: [[θ⁴,0],[0,θ⁴]]
        // Pattern: depends on n mod 4
        const thN = Math.pow(th, n);
        const coeff = thN / factorial;
        switch (n % 4) {
          case 0: a += coeff; d += coeff; break;     // +I * θ^n/n!
          case 1: b += -coeff; c += coeff; break;     // +X * θ^(n-1)/n! * θ
          case 2: a += -coeff; d += -coeff; break;    // -I * θ^n/n!
          case 3: b += coeff; c += -coeff; break;     // -X * ...
        }
      }
      return [a, b, c, d];
    };

    const factorialOf = (n: number): number => {
      let r = 1;
      for (let i = 2; i <= n; i++) r *= i;
      return r;
    };

    const transformPoint = (x: number, y: number, mat: [number, number, number, number]): [number, number] => {
      return [mat[0] * x + mat[1] * y, mat[2] * x + mat[3] * y];
    };

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // --- Left side: Grid transformation visualization ---
      const gridCX = WIDTH * 0.35;
      const gridCY = HEIGHT * 0.45;
      const gridScale = 50;

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('Matrix Exponential — Taylor Series', 14, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '12px monospace';
      ctx.fillText('exp(X) = I + X + X²/2! + X³/3! + ...', 14, 44);

      // Show the original grid (faint)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(gridCX + i * gridScale, gridCY - 3 * gridScale);
        ctx.lineTo(gridCX + i * gridScale, gridCY + 3 * gridScale);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gridCX - 3 * gridScale, gridCY + i * gridScale);
        ctx.lineTo(gridCX + 3 * gridScale, gridCY + i * gridScale);
        ctx.stroke();
      }

      // Draw transformed grids for each partial sum up to numTerms
      // We show each intermediate sum in its spectral color
      for (let k = 1; k <= numTerms; k++) {
        const mat = computePartialSum(k, theta);
        const color = spectralColors[k - 1] || '#ffffff';
        const alpha = k === numTerms ? 0.6 : 0.15;

        // Convert hex to rgba
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.lineWidth = k === numTerms ? 2 : 1;

        // Draw grid lines
        for (let i = -3; i <= 3; i++) {
          // Vertical lines
          ctx.beginPath();
          for (let j = -3; j <= 3; j++) {
            const [tx, ty] = transformPoint(i / 3, j / 3, mat);
            const px = gridCX + tx * gridScale * 3;
            const py = gridCY - ty * gridScale * 3;
            if (j === -3) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Horizontal lines
          ctx.beginPath();
          for (let j = -3; j <= 3; j++) {
            const [tx, ty] = transformPoint(j / 3, i / 3, mat);
            const px = gridCX + tx * gridScale * 3;
            const py = gridCY - ty * gridScale * 3;
            if (j === -3) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Draw the unit square transformed
        if (k === numTerms) {
          const corners: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.15)`;
          ctx.beginPath();
          for (let ci = 0; ci < corners.length; ci++) {
            const [tx, ty] = transformPoint(corners[ci][0], corners[ci][1], mat);
            const px = gridCX + tx * gridScale * 1.5;
            const py = gridCY - ty * gridScale * 1.5;
            if (ci === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      // Draw unit circle (exact exp result is a rotation)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(gridCX, gridCY, gridScale * 1.5, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);

      // Show (1,0) mapped to (cos θ, sin θ)
      const finalMat = computePartialSum(numTerms, theta);
      const [fx, fy] = transformPoint(1, 0, finalMat);
      const fpx = gridCX + fx * gridScale * 1.5;
      const fpy = gridCY - fy * gridScale * 1.5;

      // Exact target
      const exactX = gridCX + Math.cos(theta) * gridScale * 1.5;
      const exactY = gridCY - Math.sin(theta) * gridScale * 1.5;

      // Exact target (faint)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(exactX, exactY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '9px monospace';
      ctx.fillText('exact', exactX + 8, exactY - 2);

      // Partial sum result
      const lastColor = spectralColors[numTerms - 1] || '#fff';
      ctx.fillStyle = lastColor;
      ctx.beginPath();
      ctx.arc(fpx, fpy, 5, 0, 2 * Math.PI);
      ctx.fill();

      // --- Right side: Term breakdown and matrix entries ---
      const rightX = WIDTH * 0.62;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '12px monospace';
      ctx.fillText('X = [[0, -θ], [θ, 0]]', rightX, 80);
      fillMathText(ctx, `θ = ${theta.toFixed(2)}`, rightX, 100);

      // Show each term
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('Terms:', rightX, 130);

      for (let n = 0; n < Math.min(numTerms, 10); n++) {
        const color = spectralColors[n];
        ctx.fillStyle = color;
        ctx.font = '11px monospace';

        let termLabel = '';
        const thN = Math.pow(theta, n);
        const fact = factorialOf(n);
        const coeff = thN / fact;

        switch (n) {
          case 0: termLabel = `n=0: I            (${coeff.toFixed(4)})`; break;
          case 1: termLabel = `n=1: X/1!         (${coeff.toFixed(4)})`; break;
          case 2: termLabel = `n=2: X²/2!        (${coeff.toFixed(4)})`; break;
          case 3: termLabel = `n=3: X³/3!        (${coeff.toFixed(4)})`; break;
          default: termLabel = `n=${n}: X^${n}/${n}!       (${coeff.toFixed(4)})`; break;
        }
        fillMathText(ctx, termLabel, rightX, 150 + n * 18);
      }

      // Show partial sum matrix
      const partialY = 160 + Math.min(numTerms, 10) * 18 + 10;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px monospace';
      ctx.fillText('Partial sum:', rightX, partialY);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = '13px monospace';
      fillMathText(ctx, `[${finalMat[0].toFixed(4)}, ${finalMat[1].toFixed(4)}]`, rightX, partialY + 20);
      fillMathText(ctx, `[${finalMat[2].toFixed(4)}, ${finalMat[3].toFixed(4)}]`, rightX, partialY + 38);

      // Show exact answer
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      ctx.fillText('Exact (rotation):', rightX, partialY + 62);
      fillMathText(ctx, `[${Math.cos(theta).toFixed(4)}, ${(-Math.sin(theta)).toFixed(4)}]`, rightX, partialY + 80);
      fillMathText(ctx, `[${Math.sin(theta).toFixed(4)},  ${Math.cos(theta).toFixed(4)}]`, rightX, partialY + 96);

      // Error
      const errA = Math.abs(finalMat[0] - Math.cos(theta));
      const errB = Math.abs(finalMat[1] - (-Math.sin(theta)));
      const maxErr = Math.max(errA, errB);
      ctx.fillStyle = maxErr < 0.001 ? 'rgba(74, 222, 128, 0.6)' : 'rgba(244, 63, 94, 0.6)';
      fillMathText(ctx, `Max error: ${maxErr.toExponential(2)}`, rightX, partialY + 120);

      // Color legend (small, bottom-right)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Color = partial sum order', rightX, HEIGHT - 15);

      // Pulsing highlight on the current highest-order term
      const pulseAlpha = 0.3 + 0.2 * Math.sin(time * 3);
      const pcol = spectralColors[numTerms - 1] || '#fff';
      const pr = parseInt(pcol.slice(1, 3), 16);
      const pg = parseInt(pcol.slice(3, 5), 16);
      const pb = parseInt(pcol.slice(5, 7), 16);
      ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${pulseAlpha})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(rightX - 5, 150 + (numTerms - 1) * 18 - 12, 230, 18);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [numTerms, theta]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 grid grid-cols-2 gap-4 text-sm">
        <label className="text-gray-300">
          <span className="block mb-1">Taylor terms: {numTerms}</span>
          <RangeInput
            min={1}
            max={10}
            step={1}
            value={numTerms}
            onChange={(e) => setNumTerms(parseInt(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">θ = {theta.toFixed(2)} rad ({(theta * 180 / Math.PI).toFixed(0)}°)</span>
          <RangeInput
            min={0.1}
            max={4.0}
            step={0.05}
            value={theta}
            onChange={(e) => setTheta(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
      </div>
    </div>
  );
}
