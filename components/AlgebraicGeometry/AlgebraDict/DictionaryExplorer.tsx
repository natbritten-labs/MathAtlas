'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';

interface DictEntry {
  key: string;
  algebra: string;
  geometry: string;
  example: string;
  /** Draw function: renders the geometric side on a canvas */
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.strokeStyle = '#1a1a2e';
  ctx.lineWidth = 1;
  const cx = w / 2, cy = h / 2, scale = 50;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(cx + i * scale, 0); ctx.lineTo(cx + i * scale, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, cy + i * scale); ctx.lineTo(w, cy + i * scale); ctx.stroke();
  }
  ctx.strokeStyle = '#334155';
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
}

const ENTRIES: DictEntry[] = [
  {
    key: 'ideal-variety',
    algebra: 'Ideal I = (x² + y² − 1)',
    geometry: 'Variety V(I) = unit circle',
    example: 'The generators of I are the equations; their common zero set is the variety.',
    draw: (ctx, w, h) => {
      drawGrid(ctx, w, h);
      const cx = w / 2, cy = h / 2, r = 80;
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#8b5cf680';
      ctx.font = '12px monospace';
      ctx.fillText('V(x² + y² − 1)', cx + r + 8, cy);
    },
  },
  {
    key: 'bigger-smaller',
    algebra: 'I = (x² + y² − 1) ⊂ J = (x² + y² − 1, y − x)',
    geometry: 'V(I) = circle ⊃ V(J) = {two points}',
    example: 'Bigger ideal → more equations → smaller variety. J adds y = x, cutting the circle to 2 points.',
    draw: (ctx, w, h) => {
      drawGrid(ctx, w, h);
      const cx = w / 2, cy = h / 2, r = 80;
      // Circle (faint)
      ctx.strokeStyle = '#8b5cf640';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      // Line y = x (faint)
      ctx.strokeStyle = '#22d3ee40';
      ctx.beginPath();
      ctx.moveTo(cx - 120, cy + 120);
      ctx.lineTo(cx + 120, cy - 120);
      ctx.stroke();
      // Intersection points
      const d = r / Math.sqrt(2);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(cx + d, cy - d, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - d, cy + d, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f9731680';
      ctx.font = '11px monospace';
      ctx.fillText('V(J) = two points', cx + d + 10, cy - d - 8);
    },
  },
  {
    key: 'prime-irreducible',
    algebra: 'Prime: (y − x²)  |  Not prime: (xy)',
    geometry: 'Irreducible: parabola  |  Reducible: two axes',
    example: 'xy ∈ (xy) but x ∉ (xy) and y ∉ (xy), so (xy) is not prime. V(xy) = V(x) ∪ V(y).',
    draw: (ctx, w, h) => {
      drawGrid(ctx, w, h);
      const cx = w / 2, cy = h / 2, scale = 50;
      // Left half: parabola (irreducible)
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let t = -2; t <= 2; t += 0.02) {
        const x = cx / 2 + t * scale * 0.6;
        const y = cy - t * t * scale * 0.6;
        if (t === -2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#10b98180';
      ctx.font = '10px monospace';
      ctx.fillText('irreducible', cx / 2 - 30, cy + 60);

      // Right half: two axes (reducible)
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      // x-axis piece
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(w - 20, cy);
      ctx.stroke();
      // y-axis piece
      ctx.beginPath();
      ctx.moveTo(cx + cx / 2, 20);
      ctx.lineTo(cx + cx / 2, h - 20);
      ctx.stroke();
      ctx.fillStyle = '#ef444480';
      ctx.font = '10px monospace';
      ctx.fillText('reducible', cx + cx / 2 + 10, cy + 60);

      // Divider
      ctx.strokeStyle = '#33415580';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
      ctx.setLineDash([]);
    },
  },
  {
    key: 'maximal-point',
    algebra: 'Maximal ideal m = (x − 2, y − 3)',
    geometry: 'Point (2, 3) ∈ A²',
    example: 'Every point corresponds to a maximal ideal. The quotient k[x,y]/m ≅ k is a field.',
    draw: (ctx, w, h) => {
      drawGrid(ctx, w, h);
      const cx = w / 2, cy = h / 2, scale = 50;
      // Point (2, 3)
      const px = cx + 2 * scale;
      const py = cy - 3 * scale;
      // Glow
      const grad = ctx.createRadialGradient(px, py, 0, px, py, 20);
      grad.addColorStop(0, '#8b5cf680');
      grad.addColorStop(1, '#8b5cf600');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill();
      // Point
      ctx.fillStyle = '#8b5cf6';
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
      // Label
      ctx.fillStyle = '#c4b5fd';
      ctx.font = '12px monospace';
      ctx.fillText('(2, 3)', px + 10, py - 8);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText('m = (x−2, y−3)', px + 10, py + 8);
    },
  },
  {
    key: 'quotient-coordinate',
    algebra: 'k[x, y] / (y − x²) ≅ k[t]',
    geometry: 'The parabola is isomorphic to the affine line',
    example: 'In the quotient, y = x² so every polynomial in x, y reduces to a polynomial in x alone.',
    draw: (ctx, w, h) => {
      drawGrid(ctx, w, h);
      const cx = w / 2, cy = h / 2, scale = 50;
      // Parabola
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let t = -2.5; t <= 2.5; t += 0.02) {
        const x = cx + t * scale;
        const y = cy - t * t * scale * 0.4;
        if (t === -2.5) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      // Arrow showing isomorphism to A¹
      ctx.strokeStyle = '#22d3ee80';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(cx - 120, cy + 40); ctx.lineTo(cx + 120, cy + 40); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#22d3ee80';
      ctx.font = '10px monospace';
      ctx.fillText('≅ A¹ (via t ↦ (t, t²))', cx - 50, cy + 55);
    },
  },
  {
    key: 'morphism-pullback',
    algebra: 'φ*: k[W] → k[V]  (pullback)',
    geometry: 'φ: V → W  (map of varieties)',
    example: 'The map φ: line → parabola, t ↦ (t, t²) induces φ*: k[x,y]/(y−x²) → k[t] sending x ↦ t, y ↦ t².',
    draw: (ctx, w, h) => {
      drawGrid(ctx, w, h);
      const cx = w / 2, cy = h / 2, scale = 40;
      // V = line (left)
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx / 3, cy + 80);
      ctx.lineTo(cx / 3, cy - 80);
      ctx.stroke();
      ctx.fillStyle = '#22d3ee80';
      ctx.font = '11px monospace';
      ctx.fillText('V = A¹', cx / 3 - 20, cy + 100);

      // W = parabola (right)
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let t = -2; t <= 2; t += 0.02) {
        const x = cx + cx / 3 + t * scale * 0.7;
        const y = cy - t * t * scale * 0.5;
        if (t === -2) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#8b5cf680';
      ctx.font = '11px monospace';
      ctx.fillText('W = parabola', cx + cx / 3 - 30, cy + 100);

      // Arrow φ: V → W
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      const arrowY = cy - 110;
      ctx.beginPath();
      ctx.moveTo(cx / 3 + 20, arrowY);
      ctx.lineTo(cx + cx / 3 - 40, arrowY);
      ctx.stroke();
      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(cx + cx / 3 - 40, arrowY);
      ctx.lineTo(cx + cx / 3 - 50, arrowY - 5);
      ctx.moveTo(cx + cx / 3 - 40, arrowY);
      ctx.lineTo(cx + cx / 3 - 50, arrowY + 5);
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.font = '12px monospace';
      ctx.fillText('φ: t ↦ (t, t²)', cx / 2, arrowY - 8);
    },
  },
];

export function DictionaryExplorer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selected, setSelected] = useState(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    ENTRIES[selected].draw(ctx, w, h);
  }, [selected]);

  useEffect(() => {
    draw();
  }, [draw]);

  const entry = ENTRIES[selected];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Entry selector */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {ENTRIES.map((e, i) => (
          <button
            key={e.key}
            onClick={() => setSelected(i)}
            className={`p-3 rounded-lg text-left text-xs transition-all border ${
              selected === i
                ? 'border-violet-500 bg-primary/10'
                : 'border-border bg-card hover:border-violet-300 dark:hover:border-violet-700'
            }`}
          >
            <div className="font-medium text-module mb-0.5 truncate">
              {e.algebra.split('|')[0].trim()}
            </div>
            <div className="text-muted-foreground truncate">
              ↔ {e.geometry.split('|')[0].trim()}
            </div>
          </button>
        ))}
      </div>

      {/* Split view: algebra left, geometry right */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-primary/10 rounded-lg p-5 border border-primary/30">
          <div className="text-[10px] font-mono text-violet-500 dark:text-violet-400 mb-2 uppercase tracking-wider">
            Algebra
          </div>
          <div className="font-mono text-sm text-violet-800 dark:text-violet-200 mb-3">
            {entry.algebra}
          </div>
          <p className="text-xs text-module leading-relaxed">
            {entry.example}
          </p>
        </div>

        <div>
          <div className="text-[10px] font-mono text-purple-500 dark:text-purple-400 mb-2 uppercase tracking-wider">
            Geometry
          </div>
          <canvas
            ref={canvasRef}
            width={400}
            height={300}
            className="w-full rounded-lg border border-border"
          />
          <div className="font-mono text-sm text-purple-700 dark:text-purple-300 mt-2">
            {entry.geometry}
          </div>
        </div>
      </div>
    </div>
  );
}
