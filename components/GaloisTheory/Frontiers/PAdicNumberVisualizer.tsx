'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/* ------------------------------------------------------------------ */
/*  Color palettes per residue class                                   */
/* ------------------------------------------------------------------ */

const PALETTES: Record<number, string[]> = {
  2: ['#a78bfa', '#f472b6'],
  3: ['#a78bfa', '#34d399', '#f472b6'],
  5: ['#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#60a5fa'],
  7: ['#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#60a5fa', '#f87171', '#a3e635'],
};

/* ------------------------------------------------------------------ */
/*  Recursive disc layout                                              */
/* ------------------------------------------------------------------ */

interface Disc {
  cx: number;
  cy: number;
  r: number;
  residue: number;
  depth: number;
  label: string;
  children: Disc[];
}

function buildDiscs(
  cx: number,
  cy: number,
  r: number,
  p: number,
  maxDepth: number,
  depth: number,
  parentLabel: string
): Disc[] {
  if (depth > maxDepth) return [];
  const childR = r / (p + 0.6);
  const discs: Disc[] = [];
  for (let k = 0; k < p; k++) {
    const angle = (2 * Math.PI * k) / p - Math.PI / 2;
    const offset = r - childR - 2;
    const childCx = cx + offset * Math.cos(angle);
    const childCy = cy + offset * Math.sin(angle);
    const label = parentLabel ? `${parentLabel},${k}` : `${k}`;
    const children = buildDiscs(childCx, childCy, childR, p, maxDepth, depth + 1, label);
    discs.push({
      cx: childCx,
      cy: childCy,
      r: childR,
      residue: k,
      depth,
      label,
      children,
    });
  }
  return discs;
}

function flattenDiscs(discs: Disc[]): Disc[] {
  const result: Disc[] = [];
  for (const d of discs) {
    result.push(d);
    result.push(...flattenDiscs(d.children));
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export function PAdicNumberVisualizer() {
  const [prime, setPrime] = useState(3);
  const [maxDepth, setMaxDepth] = useState(3);
  const [zoomDisc, setZoomDisc] = useState<Disc | null>(null);
  const [hoveredDisc, setHoveredDisc] = useState<Disc | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const palette = PALETTES[prime];

  const drawDiscs = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      ctx.fillStyle = isDark ? '#1f2937' : '#f9fafb';
      ctx.fillRect(0, 0, w, h);

      const centerX = w / 2;
      const centerY = h / 2;
      const baseR = Math.min(w, h) / 2 - 10;

      let rootDiscs: Disc[];
      if (zoomDisc) {
        rootDiscs = buildDiscs(centerX, centerY, baseR, prime, maxDepth, zoomDisc.depth + 1, zoomDisc.label);
        // Draw the zoomed-in parent disc outline
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseR, 0, Math.PI * 2);
        const parentColor = palette[zoomDisc.residue % palette.length];
        ctx.strokeStyle = parentColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        rootDiscs = buildDiscs(centerX, centerY, baseR, prime, maxDepth, 0, '');
      }

      // Draw outer boundary
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseR, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? '#6b7280' : '#d1d5db';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Flatten and draw deepest first
      const all = flattenDiscs(rootDiscs);
      all.sort((a, b) => a.depth - b.depth);

      for (const disc of all) {
        const color = palette[disc.residue % palette.length];
        const alpha = 0.15 + 0.2 * (1 - disc.depth / (maxDepth + 1));

        ctx.beginPath();
        ctx.arc(disc.cx, disc.cy, disc.r, 0, Math.PI * 2);

        // Parse hex to rgb for alpha
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = disc.depth === 0 ? 2 : 1;
        ctx.stroke();

        // Label on depth-0 discs
        if (disc.depth === 0 || (zoomDisc && disc.depth === zoomDisc.depth + 1)) {
          ctx.font = `bold ${Math.max(10, disc.r / 3)}px ui-monospace, monospace`;
          ctx.fillStyle = isDark ? '#e5e7eb' : '#1f2937';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${disc.residue}`, disc.cx, disc.cy);
        }
      }

      // Store flat list for hit testing
      return all;
    },
    [prime, maxDepth, zoomDisc, palette]
  );

  const allDiscsRef = useRef<Disc[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    allDiscsRef.current = drawDiscs(ctx, rect.width, rect.height);
  }, [drawDiscs]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Find the deepest disc containing the click
    let best: Disc | null = null;
    for (const d of allDiscsRef.current) {
      const dx = mx - d.cx;
      const dy = my - d.cy;
      if (dx * dx + dy * dy <= d.r * d.r) {
        if (!best || d.depth > best.depth) best = d;
      }
    }
    if (best && best.depth === 0) {
      setZoomDisc(best);
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let best: Disc | null = null;
    for (const d of allDiscsRef.current) {
      const dx = mx - d.cx;
      const dy = my - d.cy;
      if (dx * dx + dy * dy <= d.r * d.r) {
        if (!best || d.depth > best.depth) best = d;
      }
    }
    setHoveredDisc(best);
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-1">
          p-adic Number Visualizer
        </h3>
        <p className="text-xs text-muted-foreground">
          Fractal structure of the p-adic integers. Each residue class mod p<sup>k</sup>{' '}
          nests inside its parent class mod p<sup>k-1</sup>.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Canvas */}
        <div className="flex-1 p-4">
          <canvas
            ref={canvasRef}
            className="w-full rounded-lg cursor-pointer"
            style={{ height: 380 }}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMove}
          />
          {hoveredDisc && (
            <div className="mt-2 text-xs text-muted-foreground font-mono text-center">
              Residue path: ({hoveredDisc.label}) &mdash; depth {hoveredDisc.depth}
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="lg:w-64 p-4 border-t lg:border-t-0 lg:border-l border-border space-y-4">
          {/* Prime selector */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Prime p
            </h4>
            <div className="flex gap-2">
              {[2, 3, 5, 7].map((p) => (
                <ToggleButton
                  pressed={prime === p}
                  onPressedChange={() => {
                    setPrime(p);
                    setZoomDisc(null);
                    setMaxDepth(p <= 3 ? 3 : 2);
                  }}
                  key={p}
                >
                  {p}
                </ToggleButton>
              ))}
            </div>
          </div>

          {/* Depth selector */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Recursion Depth
            </h4>
            <div className="flex gap-2">
              {[2, 3, 4].map((d) => (
                <ToggleButton
                  pressed={maxDepth === d}
                  onPressedChange={() => setMaxDepth(d)}
                  key={d}
                >
                  {d}
                </ToggleButton>
              ))}
            </div>
          </div>

          {/* Zoom control */}
          {zoomDisc && (
            <ActionButton onClick={() => setZoomDisc(null)} className="w-full">
              Zoom Out
            </ActionButton>
          )}

          {/* Explanation */}
          <div className="bg-primary/10 rounded-lg p-3">
            <h4 className="text-xs font-semibold text-module mb-1">
              p-adic Metric
            </h4>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Two p-adic integers are &quot;close&quot; when they agree modulo p<sup>k</sup>{' '}
              for large k. Visually, this means they lie in the same nested
              sub-disc at deeper and deeper levels. The p-adic absolute value
              |x|<sub>p</sub> is small precisely when p divides x to a high power.
            </p>
          </div>

          {/* Color legend */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Residue Colors
            </h4>
            <div className="flex flex-wrap gap-2">
              {palette.map((c, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-3 rounded-full border border-border"
                    style={{ backgroundColor: c }}
                  />
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {i}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
