'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

// ---------------------------------------------------------------------------
// Entropy–Area Tiling
// ---------------------------------------------------------------------------
// Bekenstein–Hawking: a black hole's entropy is S = A/4 in Planck units —
// as if the horizon were tiled into Planck-sized cells, with roughly one
// unit of entropy for every four cells. The disk shown is a 2D cross-section
// (the tiling is schematic); the readouts use the real 4D formulas.
// ---------------------------------------------------------------------------

const CELL_PX = 10;

export function EntropyAreaTiling() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mass, setMass] = useState(5);
  const [visibleCells, setVisibleCells] = useState(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 420;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    // Schwarzschild radius r_s = 2M (Planck units), scaled for display
    const rs = 2 * mass;
    const rPx = rs * 9;

    // Photon-ring glow
    const glow = ctx.createRadialGradient(cx, cy, rPx * 0.85, cx, cy, rPx * 1.5);
    glow.addColorStop(0, 'rgba(129, 140, 248, 0.35)');
    glow.addColorStop(1, 'rgba(129, 140, 248, 0)');
    ctx.beginPath();
    ctx.arc(cx, cy, rPx * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Black hole disk
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.fillStyle = '#000000';
    ctx.fill();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Planck-cell tiling clipped to the horizon disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
    ctx.clip();

    let count = 0;
    const nCells = Math.ceil(rPx / CELL_PX) + 1;
    for (let ix = -nCells; ix < nCells; ix++) {
      for (let iy = -nCells; iy < nCells; iy++) {
        const x0 = cx + ix * CELL_PX;
        const y0 = cy + iy * CELL_PX;
        const mx = x0 + CELL_PX / 2 - cx;
        const my = y0 + CELL_PX / 2 - cy;
        if (mx * mx + my * my > rPx * rPx) continue;
        count++;
        // Highlight one cell in every 2x2 block: ~1 bit per 4 cells
        const isBitCell = ((ix % 2) + 2) % 2 === 0 && ((iy % 2) + 2) % 2 === 0;
        if (isBitCell) {
          ctx.fillStyle = 'rgba(129, 140, 248, 0.28)';
          ctx.fillRect(x0 + 1, y0 + 1, CELL_PX - 2, CELL_PX - 2);
        }
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.30)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x0, y0, CELL_PX, CELL_PX);
      }
    }
    ctx.restore();
    setVisibleCells(count);

    // Labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    fillMathText(ctx, `r_s = 2M = ${rs.toFixed(0)} Planck lengths`, cx, cy + rPx + 22);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('each cell ≈ one Planck area — one unit of entropy per four cells', cx, 22);
  }, [mass]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [draw]);

  // Real 4D formulas in Planck units
  const rs = 2 * mass;
  const area = 4 * Math.PI * rs * rs; // A = 4 pi r_s^2 = 16 pi M^2
  const entropy = area / 4;
  const bits = entropy / Math.LN2;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 420 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Black hole mass: {mass.toFixed(1)} (Planck masses)
          </label>
          <RangeInput
            min={1}
            max={10}
            step={0.1}
            value={mass}
            onChange={(e) => setMass(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">Horizon area A = 16&pi;M&sup2;</span>
            <span className="text-foreground">{area.toFixed(0)} &#8467;&#7529;&sup2;</span>
          </div>
          <div>
            <span className="text-gray-500 block">Entropy S = A/4</span>
            <span className="text-indigo-500 dark:text-indigo-400">{entropy.toFixed(0)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">&asymp; bits of information</span>
            <span className="text-foreground">{bits.toFixed(0)}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Cells drawn (2D schematic)</span>
            <span className="text-muted-foreground">{visibleCells}</span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Doubling the mass doubles the radius but <strong>quadruples</strong> the entropy —
          try it. The readouts use the genuine 4D formulas (A = 16&pi;M&sup2;, S = A/4 in
          Planck units); the flat tiled disk is a schematic cross-section of the spherical
          horizon. The puzzle: in classical general relativity a black hole is featureless
          (&quot;no hair&quot;), so what are the ~e<sup>S</sup> microscopic states this
          entropy is counting? String theory&apos;s answer is the next demo.
        </p>
      </div>
    </div>
  );
}
