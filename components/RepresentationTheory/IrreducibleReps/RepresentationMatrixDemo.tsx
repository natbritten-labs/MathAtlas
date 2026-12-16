'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';
import { interpolateSymmetry } from '@/lib/group-theory/rigid-motion';

const W = 700;
const H = 420;

// Dihedral group D4 acting on the square
// Standard 2D representation: r -> rotation by 90deg, s -> reflection
interface D4Element {
  name: string;
  label: string;
  matrix: [number, number, number, number];
  type: 'rotation' | 'reflection';
}

const D4_ELEMENTS: D4Element[] = [
  { name: 'e', label: 'Identity', matrix: [1, 0, 0, 1], type: 'rotation' },
  { name: 'r', label: 'Rotate 90', matrix: [0, -1, 1, 0], type: 'rotation' },
  { name: 'r²', label: 'Rotate 180', matrix: [-1, 0, 0, -1], type: 'rotation' },
  { name: 'r³', label: 'Rotate 270', matrix: [0, 1, -1, 0], type: 'rotation' },
  { name: 's', label: 'Reflect x', matrix: [1, 0, 0, -1], type: 'reflection' },
  { name: 'rs', label: 'Reflect y=x', matrix: [0, 1, 1, 0], type: 'reflection' },
  { name: 'r²s', label: 'Reflect y', matrix: [-1, 0, 0, 1], type: 'reflection' },
  { name: 'r³s', label: 'Reflect y=-x', matrix: [0, -1, -1, 0], type: 'reflection' },
];

const SQUARE_VERTICES = [
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
];

const BASIS = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
const linear = (t: number) => t;
// r is a quarter-turn anticlockwise, so r³ is shown as 270° the same way.
const MOTION = { turn: 1 as const, ease: linear };

const CORNER_COLORS = ['#f472b6', '#a78bfa', '#22d3ee', '#34d399'];

export function RepresentationMatrixDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [animProgress, setAnimProgress] = useState(1);
  const animRef = useRef<number>(0);
  const startTimeRef = useRef(0);

  const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const el = D4_ELEMENTS[selectedIdx];
    const t = easeInOut(animProgress);
    const mat = el.matrix;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, `D₄ Standard Representation: ${el.name} (${el.label})`, W / 2, 28);

    // --- Left: Square visualization ---
    const cx = 200;
    const cy = 210;
    const scale = 80;

    // Ghost square (original)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    SQUARE_VERTICES.forEach((v, i) => {
      const px = cx + v.x * scale;
      const py = cy - v.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated square
    const targets = SQUARE_VERTICES.map(v => ({
      x: mat[0] * v.x + mat[1] * v.y,
      y: mat[2] * v.x + mat[3] * v.y,
    }));
    const transformed = interpolateSymmetry(SQUARE_VERTICES, targets, t, MOTION).map((v, i) => ({
      x: cx + v.x * scale,
      y: cy - v.y * scale,
      color: CORNER_COLORS[i],
    }));

    // Fill
    ctx.fillStyle = el.type === 'rotation' ? 'rgba(244, 114, 182, 0.06)' : 'rgba(167, 139, 250, 0.06)';
    ctx.beginPath();
    transformed.forEach((v, i) => {
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();

    // Edges with gradient coloring
    for (let e = 0; e < 4; e++) {
      const v1 = transformed[e];
      const v2 = transformed[(e + 1) % 4];
      const grad = ctx.createLinearGradient(v1.x, v1.y, v2.x, v2.y);
      grad.addColorStop(0, v1.color + '90');
      grad.addColorStop(1, v2.color + '90');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.stroke();
    }

    // Corners with glow
    transformed.forEach((v) => {
      ctx.shadowColor = v.color;
      ctx.shadowBlur = t < 1 ? 10 : 5;
      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy);
    ctx.lineTo(cx + 120, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 120);
    ctx.lineTo(cx, cy + 120);
    ctx.stroke();

    // Reflection line for reflections
    if (el.type === 'reflection' && t > 0.3) {
      const alpha = Math.min((t - 0.3) / 0.3, 1);
      // Determine reflection axis from the matrix
      // Eigenvector with eigenvalue +1
      let axisX = 0, axisY = 0;
      if (mat[0] === 1 && mat[3] === -1) { axisX = 1; axisY = 0; }
      else if (mat[0] === -1 && mat[3] === 1) { axisX = 0; axisY = 1; }
      else if (mat[1] === 1 && mat[2] === 1) { axisX = 1; axisY = 1; }
      else { axisX = 1; axisY = -1; }
      const len = Math.sqrt(axisX * axisX + axisY * axisY);
      axisX /= len;
      axisY /= len;

      ctx.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.6})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - axisX * 130, cy + axisY * 130);
      ctx.lineTo(cx + axisX * 130, cy - axisY * 130);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // --- Right: Matrix display ---
    const matCX = 520;
    const matY = 100;
    const cellSize = 65;

    // Matrix brackets
    ctx.strokeStyle = el.type === 'rotation' ? '#f472b6' : '#a78bfa';
    ctx.lineWidth = 2;
    const bx1 = matCX - cellSize - 15;
    const bx2 = matCX + cellSize + 15;
    ctx.beginPath();
    ctx.moveTo(bx1 + 10, matY - 5);
    ctx.lineTo(bx1, matY - 5);
    ctx.lineTo(bx1, matY + cellSize * 2 + 5);
    ctx.lineTo(bx1 + 10, matY + cellSize * 2 + 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx2 - 10, matY - 5);
    ctx.lineTo(bx2, matY - 5);
    ctx.lineTo(bx2, matY + cellSize * 2 + 5);
    ctx.lineTo(bx2 - 10, matY + cellSize * 2 + 5);
    ctx.stroke();

    // Matrix entries
    // The columns are the images of the basis vectors, moved by the same rigid motion.
    const [c1, c2] = interpolateSymmetry(BASIS, [{ x: mat[0], y: mat[2] }, { x: mat[1], y: mat[3] }], t, MOTION);
    const entries = [
      [c1.x, c2.x],
      [c1.y, c2.y],
    ];

    entries.forEach((row, i) => {
      row.forEach((val, j) => {
        const x = matCX + (j - 0.5) * cellSize;
        const y = matY + i * cellSize + cellSize / 2;

        const isPos = val >= 0;
        const intensity = Math.abs(val);
        ctx.fillStyle = isPos
          ? `rgba(244, 114, 182, ${intensity * 0.25})`
          : `rgba(96, 165, 250, ${intensity * 0.25})`;
        ctx.fillRect(x - cellSize / 2 + 2, matY + i * cellSize + 2, cellSize - 4, cellSize - 4);

        ctx.fillStyle = isPos ? '#f472b6' : '#60a5fa';
        if (Math.abs(val) < 0.01) ctx.fillStyle = '#64748b';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(val.toFixed(0), x, y);
      });
    });
    ctx.textBaseline = 'alphabetic';

    // Trace and determinant
    const trace = mat[0] + mat[3];
    const det = mat[0] * mat[3] - mat[1] * mat[2];
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    fillMathText(ctx, `tr = ${trace}  (character)`, matCX, matY + cellSize * 2 + 35);
    fillMathText(ctx, `det = ${det}  (${det === 1 ? 'rotation' : 'reflection'})`, matCX, matY + cellSize * 2 + 55);

    // Type indicator
    ctx.fillStyle = el.type === 'rotation' ? '#f472b6' : '#a78bfa';
    ctx.font = 'bold 12px sans-serif';
    fillMathText(ctx, el.type.toUpperCase(), matCX, matY + cellSize * 2 + 80);

  }, [selectedIdx, animProgress]);

  const triggerAnim = useCallback((idx: number) => {
    setSelectedIdx(idx);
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
        <div className="grid grid-cols-4 gap-2">
          {D4_ELEMENTS.map((el, idx) => (
            <button
              key={el.name}
              onClick={() => triggerAnim(idx)}
              className={`px-2 py-1.5 rounded text-xs font-mono font-medium transition-all ${
                selectedIdx === idx
                  ? el.type === 'rotation'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-purple-600 text-white'
                  : 'bg-secondary text-muted-foreground hover:bg-rose-50 dark:hover:bg-rose-900/20'
              }`}
            >
              <MathText>{el.name}</MathText>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Watch D4 (symmetries of the square) act via its standard 2D representation.
          Rotations have det = 1, reflections have det = -1.
        </p>
      </div>
    </div>
  );
}
