'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { interpolateSymmetry } from '@/lib/group-theory/rigid-motion';

const W = 700;
const H = 500;

interface Point { x: number; y: number }

// S3 acting on a triangle: 6 elements
const TRIANGLE_VERTICES: Point[] = [
  { x: 0, y: -1 },
  { x: Math.sin(2 * Math.PI / 3), y: -Math.cos(2 * Math.PI / 3) },
  { x: -Math.sin(2 * Math.PI / 3), y: -Math.cos(2 * Math.PI / 3) },
];

const BASIS: Point[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
const LINEAR = { ease: (t: number) => t };

const VERTEX_COLORS = ['#f472b6', '#a78bfa', '#22d3ee'];
const VERTEX_LABELS = ['1', '2', '3'];

interface S3Element {
  name: string;
  permutation: number[]; // where each vertex goes
  matrix2d: [number, number, number, number]; // 2x2 matrix for standard rep
  character: { trivial: number; sign: number; standard: number };
}

const S3_ELEMENTS: S3Element[] = [
  {
    name: 'e (identity)',
    permutation: [0, 1, 2],
    matrix2d: [1, 0, 0, 1],
    character: { trivial: 1, sign: 1, standard: 2 },
  },
  {
    name: '(12) swap',
    permutation: [1, 0, 2],
    matrix2d: [0.5, -Math.sqrt(3) / 2, -Math.sqrt(3) / 2, -0.5],
    character: { trivial: 1, sign: -1, standard: 0 },
  },
  {
    name: '(13) swap',
    permutation: [2, 1, 0],
    matrix2d: [0.5, Math.sqrt(3) / 2, Math.sqrt(3) / 2, -0.5],
    character: { trivial: 1, sign: -1, standard: 0 },
  },
  {
    name: '(23) swap',
    permutation: [0, 2, 1],
    matrix2d: [-1, 0, 0, 1],
    character: { trivial: 1, sign: -1, standard: 0 },
  },
  {
    name: '(123) rotate',
    permutation: [1, 2, 0],
    matrix2d: [-0.5, -Math.sqrt(3) / 2, Math.sqrt(3) / 2, -0.5],
    character: { trivial: 1, sign: 1, standard: -1 },
  },
  {
    name: '(132) rotate',
    permutation: [2, 0, 1],
    matrix2d: [-0.5, Math.sqrt(3) / 2, -Math.sqrt(3) / 2, -0.5],
    character: { trivial: 1, sign: 1, standard: -1 },
  },
];

type RepType = 'trivial' | 'sign' | 'standard';

export function SymmetryActionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedElement, setSelectedElement] = useState(0);
  const [animProgress, setAnimProgress] = useState(1); // 0 to 1
  const [repType, setRepType] = useState<RepType>('standard');
  const animRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const el = S3_ELEMENTS[selectedElement];
    const t = easeInOut(animProgress);

    // --- Left panel: Triangle visualization ---
    const cx1 = 175;
    const cy1 = 220;
    const scale = 100;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Group Action on Triangle', cx1, 40);

    // Draw ghost triangle (original positions)
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    TRIANGLE_VERTICES.forEach((v, i) => {
      const px = cx1 + v.x * scale;
      const py = cy1 + v.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Ghost vertex dots
    TRIANGLE_VERTICES.forEach((v, i) => {
      const px = cx1 + v.x * scale;
      const py = cy1 + v.y * scale;
      ctx.fillStyle = VERTEX_COLORS[i] + '30';
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw animated triangle
    const targets = el.permutation.map(j => TRIANGLE_VERTICES[j]);
    const animatedVertices = interpolateSymmetry(TRIANGLE_VERTICES, targets, t, LINEAR).map((v, i) => ({
      x: cx1 + v.x * scale,
      y: cy1 + v.y * scale,
      color: VERTEX_COLORS[i],
      label: VERTEX_LABELS[i],
    }));

    // Triangle fill with gradient
    ctx.fillStyle = 'rgba(244, 114, 182, 0.06)';
    ctx.beginPath();
    animatedVertices.forEach((v, i) => {
      if (i === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();

    // Triangle edges with gradient
    for (let e = 0; e < 3; e++) {
      const v1 = animatedVertices[e];
      const v2 = animatedVertices[(e + 1) % 3];
      const grad = ctx.createLinearGradient(v1.x, v1.y, v2.x, v2.y);
      grad.addColorStop(0, v1.color + '80');
      grad.addColorStop(1, v2.color + '80');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(v1.x, v1.y);
      ctx.lineTo(v2.x, v2.y);
      ctx.stroke();
    }

    // Motion trail particles during animation
    if (t > 0 && t < 1) {
      for (let s = 0; s < 5; s++) {
        const trailT = Math.max(0, t - s * 0.04);
        interpolateSymmetry(TRIANGLE_VERTICES, targets, trailT, LINEAR).forEach((p, i) => {
          const tx = cx1 + p.x * scale;
          const ty = cy1 + p.y * scale;
          const alpha = (1 - s / 5) * 0.3;
          ctx.fillStyle = VERTEX_COLORS[i] + Math.floor(alpha * 255).toString(16).padStart(2, '0');
          ctx.beginPath();
          ctx.arc(tx, ty, 4 - s * 0.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // Vertices with glow
    animatedVertices.forEach((v) => {
      // Outer glow
      ctx.shadowColor = v.color;
      ctx.shadowBlur = t < 1 ? 12 : 6;
      ctx.fillStyle = v.color;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Inner circle
      ctx.fillStyle = '#0a0a1a';
      ctx.beginPath();
      ctx.arc(v.x, v.y, 8, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = v.color;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(v.label, v.x, v.y);
    });
    ctx.textBaseline = 'alphabetic';

    // Element name
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(el.name, cx1, cy1 + scale + 50);

    // --- Right panel: Matrix representation ---
    const cx2 = 500;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';

    if (repType === 'standard') {
      ctx.fillText('Standard Representation (2D)', cx2, 40);

      // Draw 2x2 matrix
      const matX = cx2 - 60;
      const matY = 100;
      const cellSize = 60;

      // Matrix brackets
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(matX - 10, matY - 5);
      ctx.lineTo(matX - 20, matY - 5);
      ctx.lineTo(matX - 20, matY + cellSize * 2 + 5);
      ctx.lineTo(matX - 10, matY + cellSize * 2 + 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(matX + cellSize * 2 + 10, matY - 5);
      ctx.lineTo(matX + cellSize * 2 + 20, matY - 5);
      ctx.lineTo(matX + cellSize * 2 + 20, matY + cellSize * 2 + 5);
      ctx.lineTo(matX + cellSize * 2 + 10, matY + cellSize * 2 + 5);
      ctx.stroke();

      // Matrix entries with animation
      const mat = el.matrix2d;
      // The columns are the images of the basis vectors, moved by the same rigid motion.
      const [c1, c2] = interpolateSymmetry(BASIS, [{ x: mat[0], y: mat[2] }, { x: mat[1], y: mat[3] }], t, LINEAR);
      const entries = [
        [c1.x, c2.x],
        [c1.y, c2.y],
      ];

      entries.forEach((row, i) => {
        row.forEach((val, j) => {
          const x = matX + j * cellSize + cellSize / 2;
          const y = matY + i * cellSize + cellSize / 2;

          // Cell background
          const intensity = Math.abs(val);
          const isPos = val >= 0;
          ctx.fillStyle = isPos
            ? `rgba(244, 114, 182, ${intensity * 0.3})`
            : `rgba(96, 165, 250, ${intensity * 0.3})`;
          ctx.fillRect(matX + j * cellSize + 2, matY + i * cellSize + 2, cellSize - 4, cellSize - 4);

          // Value
          ctx.fillStyle = isPos ? '#f472b6' : '#60a5fa';
          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val.toFixed(2), x, y);
        });
      });
      ctx.textBaseline = 'alphabetic';

      // Draw basis vectors being transformed
      const vecBaseY = 340;
      const vecScale = 60;

      // e1 vector
      const e1x = c1.x;
      const e1y = c1.y;
      drawArrow(ctx, cx2 - 80, vecBaseY, cx2 - 80 + e1x * vecScale, vecBaseY - e1y * vecScale, '#f472b6');
      ctx.fillStyle = '#f472b6';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('e1', cx2 - 80 + e1x * vecScale + 10, vecBaseY - e1y * vecScale);

      // e2 vector
      const e2x = c2.x;
      const e2y = c2.y;
      drawArrow(ctx, cx2 + 80, vecBaseY, cx2 + 80 + e2x * vecScale, vecBaseY - e2y * vecScale, '#a78bfa');
      ctx.fillStyle = '#a78bfa';
      ctx.fillText('e2', cx2 + 80 + e2x * vecScale + 10, vecBaseY - e2y * vecScale);

      // Origin dots
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(cx2 - 80, vecBaseY, 3, 0, Math.PI * 2);
      ctx.arc(cx2 + 80, vecBaseY, 3, 0, Math.PI * 2);
      ctx.fill();

      // Trace = character
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`tr(M) = ${mat[0].toFixed(2)} + ${mat[3].toFixed(2)} = ${(mat[0] + mat[3]).toFixed(0)}`, cx2, vecBaseY + 50);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '13px sans-serif';
      ctx.fillText(`character \u03C7 = ${el.character.standard}`, cx2, vecBaseY + 70);

    } else if (repType === 'trivial') {
      ctx.fillText('Trivial Representation (1D)', cx2, 40);

      // Just a single "1" for every element
      ctx.fillStyle = '#f472b6';
      ctx.font = 'bold 48px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('1', cx2, 180);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px sans-serif';
      ctx.fillText('Every group element maps to the identity', cx2, 230);
      ctx.fillText('\u03C1(g) = 1 for all g', cx2, 250);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '13px sans-serif';
      ctx.fillText(`character \u03C7 = ${el.character.trivial}`, cx2, 290);

    } else {
      ctx.fillText('Sign Representation (1D)', cx2, 40);

      const signVal = el.character.sign;
      const displayVal = lerp(1, signVal, t);

      ctx.fillStyle = displayVal >= 0 ? '#f472b6' : '#60a5fa';
      ctx.font = 'bold 48px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(displayVal.toFixed(1), cx2, 180);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px sans-serif';
      ctx.fillText('Even permutations \u2192 +1, Odd permutations \u2192 -1', cx2, 230);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '13px sans-serif';
      ctx.fillText(`character \u03C7 = ${signVal}`, cx2, 270);
    }

    // Divider
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(350, 50);
    ctx.lineTo(350, H - 30);
    ctx.stroke();

  }, [selectedElement, animProgress, repType]);

  const animate = useCallback(() => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const duration = 0.8;
    const progress = Math.min(elapsed / duration, 1);
    setAnimProgress(progress);
    if (progress < 1) {
      animRef.current = requestAnimationFrame(animate);
    }
  }, []);

  const triggerAnimation = useCallback((idx: number) => {
    setSelectedElement(idx);
    setAnimProgress(0);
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
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Representation:</label>
          {(['trivial', 'sign', 'standard'] as RepType[]).map((r) => (
            <ToggleButton
              pressed={repType === r}
              onPressedChange={() => { setRepType(r); triggerAnimation(selectedElement); }}
              key={r}
            >
              {r}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-sm font-medium text-foreground/80">Apply:</label>
          {S3_ELEMENTS.map((el, idx) => (
            <ToggleButton
              pressed={selectedElement === idx}
              onPressedChange={() => triggerAnimation(idx)}
              key={el.name}
              className="font-mono"
            >
              {el.name.split(' ')[0]}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Left: watch S3 permute triangle vertices. Right: the corresponding matrix representation.
          The trace of the matrix is the character value.
        </p>
      </div>
    </div>
  );
}

function drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
  const headLen = 8;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const angle = Math.atan2(dy, dx);

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}
